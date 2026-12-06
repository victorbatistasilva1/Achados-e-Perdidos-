import type { NextFunction, Request, Response } from 'express';

interface RegistroRateLimit {
  tentativas: number[];
}

export interface OpcoesRateLimit {
  janelaMs: number;
  maxTentativas: number;
  mensagem: string;
  obterChave?: (req: Request) => string;
}

/**
 * Limitador de taxa por janela deslizante em memória para proteger endpoints
 * sensíveis contra força bruta e enumeração automatizada.
 */
export function criarRateLimiter(opcoes: OpcoesRateLimit) {
  const registros = new Map<string, RegistroRateLimit>();
  let ultimaLimpeza = Date.now();

  return function middlewareRateLimit(
    req: Request,
    res: Response,
    next: NextFunction
  ): void {
    const agora = Date.now();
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

    const ip = req.ip || req.socket.remoteAddress || 'desconhecido';
    const extra = opcoes.obterChave ? opcoes.obterChave(req) : '';
    const chave = extra ? `${ip}:${extra}` : ip;

    const atual = registros.get(chave) || { tentativas: [] };
    atual.tentativas = atual.tentativas.filter((ts) => ts > limiteInicio);

    if (atual.tentativas.length >= opcoes.maxTentativas) {
      const maisAntiga = atual.tentativas[0] || agora;
      const retrySegundos = Math.max(
        1,
        Math.ceil((maisAntiga + opcoes.janelaMs - agora) / 1000)
      );
      res.setHeader('Retry-After', String(retrySegundos));
      res.status(429).json({
        erro: opcoes.mensagem,
      });
      return;
    }

    atual.tentativas.push(agora);
    registros.set(chave, atual);
    next();
  };
}
