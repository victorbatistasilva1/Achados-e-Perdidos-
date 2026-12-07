import type { NextFunction, Request, Response } from 'express';
import { hashSha256Hex } from './crypto.ts';
import { obterPgPoolSeConfigurado } from './store.ts';

interface RegistroRateLimit {
  tentativas: number[];
}

export interface OpcoesRateLimit {
  janelaMs: number;
  maxTentativas: number;
  mensagem: string;
  obterChave?: (req: Request) => string;
  prefixo?: string;
  desabilitarExterno?: boolean;
}

function obterConfigUpstash(): { url: string; token: string } | null {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url || !token) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    return { url, token };
  } catch {
    return null;
  }
}

export function obterModoRateLimit(
  desabilitarExterno = false
): 'upstash-redis' | 'postgres' | 'memoria' {
  if (desabilitarExterno) return 'memoria';
  if (obterConfigUpstash()) return 'upstash-redis';
  if (obterPgPoolSeConfigurado(false)) return 'postgres';
  return 'memoria';
}

async function verificarUpstashRedis(
  chave: string,
  janelaMs: number,
  maxTentativas: number,
  agora: number
): Promise<{ bloqueado: boolean; retrySegundos: number } | null> {
  const cfg = obterConfigUpstash();
  if (!cfg) return null;

  const limiteInicio = agora - janelaMs;
  const redisKey = `sigap:rl:${hashSha256Hex(chave)}`;
  const membro = `${agora}:${Math.random().toString(36).slice(2, 10)}`;

  // Lua atômico: remove expirados, conta janela atual e só grava nova tentativa se permitido
  const script = `
    redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', ARGV[1])
    local count = redis.call('ZCARD', KEYS[1])
    if count >= tonumber(ARGV[2]) then
      local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
      local oldestTs = tonumber(oldest[2]) or tonumber(ARGV[3])
      return {1, oldestTs}
    end
    redis.call('ZADD', KEYS[1], ARGV[3], ARGV[4])
    redis.call('PEXPIRE', KEYS[1], ARGV[5])
    return {0, tonumber(ARGV[3])}
  `;

  try {
    const resp = await fetch(`${cfg.url}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        'EVAL',
        script,
        1,
        redisKey,
        String(limiteInicio),
        String(maxTentativas),
        String(agora),
        membro,
        String(janelaMs),
      ]),
      signal: AbortSignal.timeout(2500),
    });

    if (!resp.ok) return null;
    const data = (await resp.json()) as { result?: [number, number] };
    if (!Array.isArray(data.result)) return null;

    const bloqueado = Number(data.result[0]) === 1;
    const maisAntiga = Number(data.result[1]) || agora;
    const retrySegundos = Math.max(
      1,
      Math.ceil((maisAntiga + janelaMs - agora) / 1000)
    );
    return { bloqueado, retrySegundos };
  } catch {
    return null;
  }
}

async function verificarPostgresRateLimit(
  chave: string,
  janelaMs: number,
  maxTentativas: number,
  agora: number
): Promise<{ bloqueado: boolean; retrySegundos: number } | null> {
  const pool = obterPgPoolSeConfigurado(false);
  if (!pool) return null;

  const chaveHash = hashSha256Hex(chave);
  const limiteInicio = agora - janelaMs;
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const atualRes = await client.query<{ timestamps: unknown }>(
      'SELECT timestamps FROM sigap_rate_limits WHERE chave = $1 FOR UPDATE',
      [chaveHash]
    );

    let tentativas: number[] = [];
    if (atualRes.rowCount && Array.isArray(atualRes.rows[0]?.timestamps)) {
      tentativas = (atualRes.rows[0].timestamps as unknown[])
        .map((n) => Number(n))
        .filter((n) => Number.isFinite(n) && n > limiteInicio);
    }

    if (tentativas.length >= maxTentativas) {
      const maisAntiga = tentativas[0] || agora;
      const retrySegundos = Math.max(
        1,
        Math.ceil((maisAntiga + janelaMs - agora) / 1000)
      );
      await client.query(
        'UPDATE sigap_rate_limits SET timestamps = $2::jsonb, atualizado_em = NOW() WHERE chave = $1',
        [chaveHash, JSON.stringify(tentativas)]
      );
      await client.query('COMMIT');
      return { bloqueado: true, retrySegundos };
    }

    tentativas.push(agora);
    await client.query(
      `INSERT INTO sigap_rate_limits (chave, timestamps, atualizado_em)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (chave) DO UPDATE SET
         timestamps = EXCLUDED.timestamps,
         atualizado_em = NOW()`,
      [chaveHash, JSON.stringify(tentativas)]
    );
    await client.query('COMMIT');
    return { bloqueado: false, retrySegundos: 0 };
  } catch {
    await client.query('ROLLBACK').catch(() => undefined);
    return null;
  } finally {
    client.release();
  }
}

/**
 * Limitador de taxa por janela deslizante compatível com serverless:
 * prioriza Upstash Redis REST, depois PostgreSQL (sigap_rate_limits) e,
 * em último caso (desenvolvimento local/testes), janela deslizante em memória.
 */
export function criarRateLimiter(opcoes: OpcoesRateLimit) {
  const registros = new Map<string, RegistroRateLimit>();
  let ultimaLimpeza = Date.now();

  function verificarMemoria(
    chave: string,
    agora: number
  ): { bloqueado: boolean; retrySegundos: number } {
    const limiteInicio = agora - opcoes.janelaMs;

    if (agora - ultimaLimpeza > opcoes.janelaMs) {
      for (const [k, v] of registros.entries()) {
        const recentes = v.tentativas.filter((ts) => ts > limiteInicio);
        if (recentes.length === 0) {
          registros.delete(k);
        } else {
          v.tentativas = recentes;
        }
      }
      ultimaLimpeza = agora;
    }

    const atual = registros.get(chave) || { tentativas: [] };
    atual.tentativas = atual.tentativas.filter((ts) => ts > limiteInicio);

    if (atual.tentativas.length >= opcoes.maxTentativas) {
      const maisAntiga = atual.tentativas[0] || agora;
      const retrySegundos = Math.max(
        1,
        Math.ceil((maisAntiga + opcoes.janelaMs - agora) / 1000)
      );
      return { bloqueado: true, retrySegundos };
    }

    atual.tentativas.push(agora);
    registros.set(chave, atual);
    return { bloqueado: false, retrySegundos: 0 };
  }

  return function middlewareRateLimit(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const agora = Date.now();
    const ip = req.ip || req.socket.remoteAddress || 'desconhecido';
    const extra = opcoes.obterChave ? opcoes.obterChave(req) : '';
    const prefixo = opcoes.prefixo ? `${opcoes.prefixo}:` : '';
    const chave = extra ? `${prefixo}${ip}:${extra}` : `${prefixo}${ip}`;

    const modo = obterModoRateLimit(Boolean(opcoes.desabilitarExterno));

    if (modo === 'memoria') {
      const resultado = verificarMemoria(chave, agora);
      if (resultado.bloqueado) {
        res.setHeader('Retry-After', String(resultado.retrySegundos));
        res.status(429).json({ erro: opcoes.mensagem });
        return;
      }
      next();
      return;
    }

    void (async () => {
      let resultado: { bloqueado: boolean; retrySegundos: number } | null = null;
      if (modo === 'upstash-redis') {
        resultado = await verificarUpstashRedis(
          chave,
          opcoes.janelaMs,
          opcoes.maxTentativas,
          agora
        );
      }
      if (!resultado && obterPgPoolSeConfigurado(Boolean(opcoes.desabilitarExterno))) {
        resultado = await verificarPostgresRateLimit(
          chave,
          opcoes.janelaMs,
          opcoes.maxTentativas,
          agora
        );
      }
      if (!resultado) {
        resultado = verificarMemoria(chave, agora);
      }

      if (resultado.bloqueado) {
        res.setHeader('Retry-After', String(resultado.retrySegundos));
        res.status(429).json({ erro: opcoes.mensagem });
        return;
      }
      next();
    })().catch(next);
  };
}
