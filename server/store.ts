import fs from 'node:fs';
import path from 'node:path';
import pg, { type Pool, type PoolClient } from 'pg';
import { gerarHashSenhaServidor, hashSha256Hex } from './crypto.ts';
import {
  CAMPUS_ID,
  sanitizarTexto,
  validarEmail,
  validarFotoObrigatoriaServidor,
  type AlteracaoCampoObjetoServidor,
  type AlegacaoServidor,
  type ItemAchadoServidor,
  type LocalAchado,
  type PerfilUsuario,
  type SituacaoAlegacaoServidor,
  type StatusItem,
  type TipoDono,
  type TipoEncontradoPor,
  type Turno,
} from './validation.ts';

const { Pool: PgPool } = pg;

export interface UsuarioArmazenado {
  id: string;
  uid: string;
  nome: string;
  funcao?: string;
  email: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  arquivado: boolean;
  pendenteAprovacao: boolean;
  acessoValidoAte: string | null;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
  arquivadoEm?: string;
  arquivadoPor?: string;
  senhaHash: string;
  termosAceitosEm?: string;
  versaoTermosAceitos?: string;
}

export interface ResetTokenArmazenado {
  tokenHash: string;
  uid: string;
  email: string;
  tipo: 'ativacao' | 'redefinicao';
  expiraEm: number;
  usado: boolean;
}

export interface SessaoArmazenada {
  tokenHash: string;
  uid: string;
  criadoEm: number;
  expiraEm: number;
  revogada: boolean;
}

export interface EventoAuditoriaServidor {
  id: string;
  criadoEm: string;
  acao: string;
  atorUid: string;
  atorEmail: string;
  atorPerfil: string;
  alvoTipo: string;
  alvoId: string;
  detalhes: string;
  alteracoes?: AlteracaoCampoObjetoServidor[];
}

export type TipoDireitoLgpdServidor =
  | 'confirmacao_acesso'
  | 'correcao'
  | 'eliminacao_anonimizacao'
  | 'revogacao_consentimento'
  | 'informacoes_compartilhamento'
  | 'outro';

export type StatusSolicitacaoLgpdServidor = 'pendente' | 'em_analise' | 'atendida';

export interface SolicitacaoLgpdServidor {
  id: string;
  protocolo: string;
  nome: string;
  emailContato: string;
  identificadorOpcional?: string;
  tipoDireito: TipoDireitoLgpdServidor;
  detalhes: string;
  status: StatusSolicitacaoLgpdServidor;
  observacaoResposta?: string;
  respondidoPor?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface EstadoBancoSigap {
  usuarios: UsuarioArmazenado[];
  itens: ItemAchadoServidor[];
  alegacoes: AlegacaoServidor[];
  contadorItens: number;
  resetTokens: ResetTokenArmazenado[];
  sessoes: SessaoArmazenada[];
  auditLogs: EventoAuditoriaServidor[];
  lgpdRequests: SolicitacaoLgpdServidor[];
  contadorLgpd: number;
}

export class ErroBancoSigap extends Error {
  readonly status: number;

  constructor(mensagem: string, status = 503) {
    super(mensagem);
    this.name = 'ErroBancoSigap';
    this.status = status;
  }
}

export interface OpcoesStoreSigap {
  storePath?: string;
  serverless?: boolean;
}

const PG_ADVISORY_LOCK_KEY = 74829103;

const globalPg = globalThis as typeof globalThis & {
  __sigapPgPool?: Pool;
  __sigapPgDatabaseUrl?: string;
  __sigapPgInitPromise?: Promise<void>;
};

export function obterPgPoolSeConfigurado(usarArquivoExplicito = false): Pool | null {
  if (usarArquivoExplicito) return null;
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (!databaseUrl) return null;

  try {
    new URL(databaseUrl);
  } catch {
    return null;
  }

  if (globalPg.__sigapPgPool && globalPg.__sigapPgDatabaseUrl === databaseUrl) {
    return globalPg.__sigapPgPool;
  }

  const ehLocalDb =
    databaseUrl.includes('localhost') ||
    databaseUrl.includes('127.0.0.1') ||
    databaseUrl.includes('sslmode=disable');

  const pool = new PgPool({
    connectionString: databaseUrl,
    max: 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 5000,
    ...(ehLocalDb ? {} : { ssl: { rejectUnauthorized: false } }),
  });

  pool.on('error', (err) => {
    console.error('[SIGAP] Erro inesperado no pool PostgreSQL:', err.message);
  });

  globalPg.__sigapPgPool = pool;
  globalPg.__sigapPgDatabaseUrl = databaseUrl;
  globalPg.__sigapPgInitPromise = undefined;
  return pool;
}

function criarItensIniciais(): ItemAchadoServidor[] {
  return [
    {
      id: 'seed-sig-0001',
      codigo: 'SIG-0001',
      nome: 'Casaco cinza do IFRN',
      descricao: 'Casaco de moletom cinza com brasão do IFRN no peito.',
      local: 'Sala de aula',
      sala: 'D3',
      turno: 'Noturno',
      dataAchado: '2026-12-02',
      status: 'devolvido',
      campus: CAMPUS_ID,
      encontradoPor: 'Carlos Lima',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241045120',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-02T21:15:00.000Z',
      donoNome: 'Maria Souza',
      donoTipo: 'Aluno',
      donoMatricula: '20241012345',
      devolvidoEm: '2026-12-03T14:20:00.000Z',
      devolvidoPor: 'Secretaria Acadêmica',
    },
    {
      id: 'seed-sig-0002',
      codigo: 'SIG-0002',
      nome: 'Calculadora científica Casio fx-82',
      descricao: 'Modelo preto sem capa protetora, deixada sobre a mesa de estudos.',
      local: 'Biblioteca',
      sala: '',
      turno: 'Vespertino',
      dataAchado: '2026-12-03',
      status: 'aguardando',
      campus: CAMPUS_ID,
      encontradoPor: 'Ana Beatriz',
      encontradoPorTipo: 'Servidor',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-03T16:40:00.000Z',
    },
    {
      id: 'seed-sig-0003',
      codigo: 'SIG-0003',
      nome: 'Garrafa térmica azul com adesivo de coqueiro',
      descricao: 'Garrafa metálica azul de 500 ml com tampa preta.',
      local: 'Pátio',
      sala: '',
      turno: 'Matutino',
      dataAchado: '2026-12-04',
      status: 'aguardando',
      campus: CAMPUS_ID,
      encontradoPor: 'Lucas Ferreira',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20251038410',
      registradoPor: 'Secretaria Acadêmica',
      criadoEm: '2026-12-04T09:10:00.000Z',
    },
  ];
}

function criarEstadoVazio(): EstadoBancoSigap {
  return {
    usuarios: [],
    itens: [],
    alegacoes: [],
    contadorItens: 0,
    resetTokens: [],
    sessoes: [],
    auditLogs: [],
    lgpdRequests: [],
    contadorLgpd: 0,
  };
}

function clonarEstado(estado: EstadoBancoSigap): EstadoBancoSigap {
  return JSON.parse(JSON.stringify(estado)) as EstadoBancoSigap;
}

function podarRetencaoEstado(estado: EstadoBancoSigap): void {
  const agora = Date.now();
  estado.sessoes = estado.sessoes.filter((s) => !s.revogada && s.expiraEm > agora);
  estado.resetTokens = estado.resetTokens.filter((t) => !t.usado && t.expiraEm > agora);
  // Histórico de alterações de objetos (alvoTipo === 'item') é permanente e nunca podado.
  if (estado.auditLogs.length > 2000) {
    let eventosOperacionaisMantidos = 0;
    estado.auditLogs = estado.auditLogs.filter((ev) => {
      if (ev.alvoTipo === 'item') return true;
      if (eventosOperacionaisMantidos < 2000) {
        eventosOperacionaisMantidos += 1;
        return true;
      }
      return false;
    });
  }
  if (!Array.isArray(estado.alegacoes)) {
    estado.alegacoes = [];
  }
  if (estado.alegacoes.length > 1000) {
    estado.alegacoes = estado.alegacoes.slice(0, 1000);
  }
  if (!Array.isArray(estado.lgpdRequests)) {
    estado.lgpdRequests = [];
  }
  if (estado.lgpdRequests.length > 500) {
    estado.lgpdRequests = estado.lgpdRequests.slice(0, 500);
  }
}

function mapearAuditLogRowPg(r: Record<string, unknown>): EventoAuditoriaServidor {
  let alteracoes: AlteracaoCampoObjetoServidor[] | undefined;
  if (typeof r.alteracoes_json === 'string' && r.alteracoes_json.trim()) {
    try {
      const parsed = JSON.parse(r.alteracoes_json) as unknown;
      if (Array.isArray(parsed)) {
        alteracoes = parsed as AlteracaoCampoObjetoServidor[];
      }
    } catch {
      // ignora JSON inválido legado
    }
  }
  return {
    id: String(r.id),
    criadoEm: String(r.criado_em),
    acao: String(r.acao),
    atorUid: String(r.ator_uid),
    atorEmail: String(r.ator_email),
    atorPerfil: String(r.ator_perfil),
    alvoTipo: String(r.alvo_tipo),
    alvoId: String(r.alvo_id),
    detalhes: String(r.detalhes),
    ...(alteracoes ? { alteracoes } : {}),
  };
}

export class StoreSigap {
  private readonly arquivo: string;
  private readonly usarArquivoExplicito: boolean;
  private readonly serverless: boolean;
  private estado: EstadoBancoSigap;
  private arquivoCarregado = false;
  private fila: Promise<unknown> = Promise.resolve();

  constructor(opcoes?: string | OpcoesStoreSigap) {
    const opts: OpcoesStoreSigap =
      typeof opcoes === 'string' ? { storePath: opcoes } : opcoes || {};

    this.usarArquivoExplicito = Boolean(opts.storePath);
    this.serverless = Boolean(opts.serverless || process.env.VERCEL);
    this.arquivo =
      opts.storePath ||
      path.resolve(process.cwd(), '.sigap-data', 'sigap-store.json');
    this.estado = criarEstadoVazio();
  }

  private obterPool(): Pool | null {
    return obterPgPoolSeConfigurado(this.usarArquivoExplicito);
  }

  private garantirArquivoLocalCarregado(): void {
    if (this.serverless || this.arquivoCarregado) return;
    this.estado = this.carregarOuInicializarArquivo();
    this.arquivoCarregado = true;
  }

  usaPostgres(): boolean {
    return Boolean(this.obterPool());
  }

  async inicializar(): Promise<void> {
    const pool = this.obterPool();
    if (!pool) {
      if (this.serverless) {
        return;
      }
      this.garantirArquivoLocalCarregado();
      return;
    }

    if (!globalPg.__sigapPgInitPromise) {
      globalPg.__sigapPgInitPromise = this.garantirSchemaESeedPg(pool).catch((err) => {
        globalPg.__sigapPgInitPromise = undefined;
        throw err;
      });
    }
    await globalPg.__sigapPgInitPromise;
    this.estado = await this.carregarEstadoPg(pool);
  }

  private async garantirSchemaESeedPg(pool: Pool): Promise<void> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query('SELECT pg_advisory_xact_lock($1)', [PG_ADVISORY_LOCK_KEY]);

      await client.query(`
        CREATE TABLE IF NOT EXISTS sigap_usuarios (
          uid TEXT PRIMARY KEY,
          id TEXT NOT NULL,
          nome TEXT NOT NULL,
          funcao TEXT,
          email TEXT NOT NULL DEFAULT '',
          matricula TEXT,
          cpf TEXT,
          identificador_login TEXT,
          perfil TEXT NOT NULL,
          ativo BOOLEAN NOT NULL DEFAULT TRUE,
          arquivado BOOLEAN NOT NULL DEFAULT FALSE,
          pendente_aprovacao BOOLEAN NOT NULL DEFAULT FALSE,
          acesso_valido_ate TEXT,
          criado_por TEXT NOT NULL,
          criado_em TEXT NOT NULL,
          atualizado_em TEXT NOT NULL,
          arquivado_em TEXT,
          arquivado_por TEXT,
          senha_hash TEXT NOT NULL,
          termos_aceitos_em TEXT,
          versao_termos_aceitos TEXT
        );

        ALTER TABLE sigap_usuarios ADD COLUMN IF NOT EXISTS funcao TEXT;

        CREATE TABLE IF NOT EXISTS sigap_itens (
          id TEXT PRIMARY KEY,
          codigo TEXT UNIQUE NOT NULL,
          nome TEXT NOT NULL,
          descricao TEXT NOT NULL DEFAULT '',
          local TEXT NOT NULL,
          local_outro TEXT,
          sala TEXT NOT NULL DEFAULT '',
          turno TEXT NOT NULL,
          data_achado TEXT NOT NULL,
          status TEXT NOT NULL,
          foto_url TEXT,
          campus TEXT NOT NULL,
          encontrado_por TEXT,
          encontrado_por_tipo TEXT,
          encontrado_por_matricula TEXT,
          registrado_por TEXT NOT NULL,
          registrado_por_uid TEXT,
          criado_em TEXT NOT NULL,
          dono_nome TEXT,
          dono_tipo TEXT,
          dono_matricula TEXT,
          dono_cpf TEXT,
          dono_contato TEXT,
          devolvido_em TEXT,
          devolvido_por TEXT,
          devolvido_por_uid TEXT,
          baixado_em TEXT,
          baixado_por TEXT
        );

        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS baixado_em TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS baixado_por TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_em TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_por TEXT;
        ALTER TABLE sigap_itens ADD COLUMN IF NOT EXISTS atualizado_por_uid TEXT;

        CREATE TABLE IF NOT EXISTS sigap_sessoes (
          token_hash TEXT PRIMARY KEY,
          uid TEXT NOT NULL,
          criado_em BIGINT NOT NULL,
          expira_em BIGINT NOT NULL,
          revogada BOOLEAN NOT NULL DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS sigap_reset_tokens (
          token_hash TEXT PRIMARY KEY,
          uid TEXT NOT NULL,
          email TEXT NOT NULL,
          tipo TEXT NOT NULL,
          expira_em BIGINT NOT NULL,
          usado BOOLEAN NOT NULL DEFAULT FALSE
        );

        CREATE TABLE IF NOT EXISTS sigap_audit_logs (
          id TEXT PRIMARY KEY,
          criado_em TEXT NOT NULL,
          acao TEXT NOT NULL,
          ator_uid TEXT NOT NULL,
          ator_email TEXT NOT NULL,
          ator_perfil TEXT NOT NULL,
          alvo_tipo TEXT NOT NULL,
          alvo_id TEXT NOT NULL,
          detalhes TEXT NOT NULL,
          alteracoes_json TEXT
        );

        ALTER TABLE sigap_audit_logs ADD COLUMN IF NOT EXISTS alteracoes_json TEXT;

        CREATE TABLE IF NOT EXISTS sigap_lgpd_requests (
          id TEXT PRIMARY KEY,
          protocolo TEXT UNIQUE NOT NULL,
          nome TEXT NOT NULL,
          email_contato TEXT NOT NULL,
          identificador_opcional TEXT,
          tipo_direito TEXT NOT NULL,
          detalhes TEXT NOT NULL,
          status TEXT NOT NULL,
          observacao_resposta TEXT,
          respondido_por TEXT,
          criado_em TEXT NOT NULL,
          atualizado_em TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS sigap_alegacoes (
          id TEXT PRIMARY KEY,
          item_id TEXT NOT NULL,
          codigo_item TEXT NOT NULL,
          nome_item TEXT NOT NULL,
          tipo_vinculo TEXT,
          nome TEXT NOT NULL,
          matricula TEXT,
          cpf TEXT,
          contato TEXT,
          chave_solicitante TEXT,
          prova TEXT NOT NULL,
          criado_em TEXT NOT NULL,
          situacao TEXT NOT NULL,
          analisada_por TEXT,
          analisada_em TEXT,
          motivo_recusa TEXT
        );

        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS tipo_vinculo TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS cpf TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS contato TEXT;
        ALTER TABLE sigap_alegacoes ADD COLUMN IF NOT EXISTS chave_solicitante TEXT;
        ALTER TABLE sigap_alegacoes ALTER COLUMN matricula DROP NOT NULL;

        CREATE TABLE IF NOT EXISTS sigap_contadores (
          chave TEXT PRIMARY KEY,
          valor BIGINT NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS sigap_rate_limits (
          chave TEXT PRIMARY KEY,
          timestamps JSONB NOT NULL DEFAULT '[]'::jsonb,
          atualizado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_sigap_sessoes_uid ON sigap_sessoes(uid);
        CREATE INDEX IF NOT EXISTS idx_sigap_itens_criado_em ON sigap_itens(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_audit_criado_em ON sigap_audit_logs(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_audit_alvo ON sigap_audit_logs(alvo_tipo, alvo_id, criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_alegacoes_criado_em ON sigap_alegacoes(criado_em DESC);
        CREATE INDEX IF NOT EXISTS idx_sigap_alegacoes_item_id ON sigap_alegacoes(item_id);
      `);

      const seedCheck = await client.query<{ valor: string }>(
        'SELECT valor FROM sigap_contadores WHERE chave = $1',
        ['itens_seeded']
      );

      if (seedCheck.rowCount === 0) {
        const countItens = await client.query<{ total: string }>(
          'SELECT COUNT(*)::text AS total FROM sigap_itens'
        );
        if (Number.parseInt(countItens.rows[0]?.total || '0', 10) === 0) {
          for (const item of criarItensIniciais()) {
            await this.upsertItemPg(client, item);
          }
          await client.query(
            `INSERT INTO sigap_contadores (chave, valor)
             VALUES ($1, $2)
             ON CONFLICT (chave) DO NOTHING`,
            ['itens', 3]
          );
        }
        await client.query(
          `INSERT INTO sigap_contadores (chave, valor)
           VALUES ($1, 1)
           ON CONFLICT (chave) DO NOTHING`,
          ['itens_seeded']
        );
      }

      await client.query(
        `INSERT INTO sigap_contadores (chave, valor) VALUES ('itens', 0) ON CONFLICT (chave) DO NOTHING`
      );
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor) VALUES ('lgpd', 0) ON CONFLICT (chave) DO NOTHING`
      );

      // Garante integridade de fotografia no banco para todo novo registro e atualização,
      // preservando registros legados pré-existentes sem foto (NOT VALID).
      await client.query(`
        DO $$
        BEGIN
          IF NOT EXISTS (
            SELECT 1 FROM pg_constraint WHERE conname = 'chk_sigap_itens_foto_obrigatoria'
          ) THEN
            ALTER TABLE sigap_itens
              ADD CONSTRAINT chk_sigap_itens_foto_obrigatoria
              CHECK (foto_url IS NOT NULL AND length(btrim(foto_url)) > 0) NOT VALID;
          END IF;
        END $$;
      `);

      await client.query('COMMIT');
    } catch (err) {
      await client.query('ROLLBACK').catch(() => undefined);
      throw err;
    } finally {
      client.release();
    }
  }

  private async carregarEstadoPg(executor: Pool | PoolClient): Promise<EstadoBancoSigap> {
    const [
      usuariosRes,
      itensRes,
      alegacoesRes,
      sessoesRes,
      resetsRes,
      auditRes,
      lgpdRes,
      contadoresRes,
    ] = await Promise.all([
      executor.query<Record<string, unknown>>(
        'SELECT * FROM sigap_usuarios ORDER BY criado_em ASC'
      ),
      executor.query<Record<string, unknown>>(
        'SELECT * FROM sigap_itens ORDER BY criado_em DESC'
      ),
      executor.query<Record<string, unknown>>(
        'SELECT * FROM sigap_alegacoes ORDER BY criado_em DESC LIMIT 1000'
      ),
      executor.query<Record<string, unknown>>('SELECT * FROM sigap_sessoes'),
      executor.query<Record<string, unknown>>('SELECT * FROM sigap_reset_tokens'),
      executor.query<Record<string, unknown>>(
        'SELECT * FROM sigap_audit_logs ORDER BY criado_em DESC LIMIT 2000'
      ),
      executor.query<Record<string, unknown>>(
        'SELECT * FROM sigap_lgpd_requests ORDER BY criado_em DESC LIMIT 500'
      ),
      executor.query<{ chave: string; valor: string }>(
        'SELECT chave, valor FROM sigap_contadores'
      ),
    ]);

    const usuarios: UsuarioArmazenado[] = usuariosRes.rows.map((r) => ({
      uid: String(r.uid),
      id: String(r.id),
      nome: String(r.nome),
      ...(r.funcao != null && String(r.funcao).trim()
        ? { funcao: String(r.funcao).trim() }
        : {}),
      email: String(r.email || ''),
      ...(r.matricula != null ? { matricula: String(r.matricula) } : {}),
      ...(r.cpf != null ? { cpf: String(r.cpf) } : {}),
      ...(r.identificador_login != null
        ? { identificadorLogin: String(r.identificador_login) }
        : {}),
      perfil: r.perfil as PerfilUsuario,
      ativo: Boolean(r.ativo),
      arquivado: Boolean(r.arquivado),
      pendenteAprovacao: Boolean(r.pendente_aprovacao),
      acessoValidoAte: r.acesso_valido_ate != null ? String(r.acesso_valido_ate) : null,
      criadoPor: String(r.criado_por),
      criadoEm: String(r.criado_em),
      atualizadoEm: String(r.atualizado_em),
      ...(r.arquivado_em != null ? { arquivadoEm: String(r.arquivado_em) } : {}),
      ...(r.arquivado_por != null ? { arquivadoPor: String(r.arquivado_por) } : {}),
      senhaHash: String(r.senha_hash),
      ...(r.termos_aceitos_em != null
        ? { termosAceitosEm: String(r.termos_aceitos_em) }
        : {}),
      ...(r.versao_termos_aceitos != null
        ? { versaoTermosAceitos: String(r.versao_termos_aceitos) }
        : {}),
    }));

    const itens: ItemAchadoServidor[] = itensRes.rows.map((r) => ({
      id: String(r.id),
      codigo: String(r.codigo),
      nome: String(r.nome),
      descricao: String(r.descricao || ''),
      local: r.local as LocalAchado,
      ...(r.local_outro != null ? { localOutro: String(r.local_outro) } : {}),
      sala: String(r.sala || ''),
      turno: r.turno as Turno,
      dataAchado: String(r.data_achado),
      status: r.status as StatusItem,
      ...(r.foto_url != null ? { fotoUrl: String(r.foto_url) } : {}),
      campus: String(r.campus),
      ...(r.encontrado_por != null ? { encontradoPor: String(r.encontrado_por) } : {}),
      ...(r.encontrado_por_tipo != null
        ? { encontradoPorTipo: r.encontrado_por_tipo as TipoEncontradoPor }
        : {}),
      ...(r.encontrado_por_matricula != null
        ? { encontradoPorMatricula: String(r.encontrado_por_matricula) }
        : {}),
      registradoPor: String(r.registrado_por),
      ...(r.registrado_por_uid != null
        ? { registradoPorUid: String(r.registrado_por_uid) }
        : {}),
      criadoEm: String(r.criado_em),
      ...(r.atualizado_em != null ? { atualizadoEm: String(r.atualizado_em) } : {}),
      ...(r.atualizado_por != null ? { atualizadoPor: String(r.atualizado_por) } : {}),
      ...(r.atualizado_por_uid != null
        ? { atualizadoPorUid: String(r.atualizado_por_uid) }
        : {}),
      ...(r.dono_nome != null ? { donoNome: String(r.dono_nome) } : {}),
      ...(r.dono_tipo != null ? { donoTipo: r.dono_tipo as TipoDono } : {}),
      ...(r.dono_matricula != null ? { donoMatricula: String(r.dono_matricula) } : {}),
      ...(r.dono_cpf != null ? { donoCpf: String(r.dono_cpf) } : {}),
      ...(r.dono_contato != null ? { donoContato: String(r.dono_contato) } : {}),
      ...(r.devolvido_em != null ? { devolvidoEm: String(r.devolvido_em) } : {}),
      ...(r.devolvido_por != null ? { devolvidoPor: String(r.devolvido_por) } : {}),
      ...(r.devolvido_por_uid != null
        ? { devolvidoPorUid: String(r.devolvido_por_uid) }
        : {}),
      ...(r.baixado_em != null ? { baixadoEm: String(r.baixado_em) } : {}),
      ...(r.baixado_por != null ? { baixadoPor: String(r.baixado_por) } : {}),
    }));

    const sessoes: SessaoArmazenada[] = sessoesRes.rows.map((r) => ({
      tokenHash: String(r.token_hash),
      uid: String(r.uid),
      criadoEm: Number(r.criado_em),
      expiraEm: Number(r.expira_em),
      revogada: Boolean(r.revogada),
    }));

    const resetTokens: ResetTokenArmazenado[] = resetsRes.rows.map((r) => ({
      tokenHash: String(r.token_hash),
      uid: String(r.uid),
      email: String(r.email),
      tipo: r.tipo as 'ativacao' | 'redefinicao',
      expiraEm: Number(r.expira_em),
      usado: Boolean(r.usado),
    }));

    const auditLogs: EventoAuditoriaServidor[] = auditRes.rows.map(
      mapearAuditLogRowPg
    );

    const lgpdRequests: SolicitacaoLgpdServidor[] = lgpdRes.rows.map((r) => ({
      id: String(r.id),
      protocolo: String(r.protocolo),
      nome: String(r.nome),
      emailContato: String(r.email_contato),
      ...(r.identificador_opcional != null
        ? { identificadorOpcional: String(r.identificador_opcional) }
        : {}),
      tipoDireito: r.tipo_direito as TipoDireitoLgpdServidor,
      detalhes: String(r.detalhes),
      status: r.status as StatusSolicitacaoLgpdServidor,
      ...(r.observacao_resposta != null
        ? { observacaoResposta: String(r.observacao_resposta) }
        : {}),
      ...(r.respondido_por != null
        ? { respondidoPor: String(r.respondido_por) }
        : {}),
      criadoEm: String(r.criado_em),
      atualizadoEm: String(r.atualizado_em),
    }));

    let contadorItens = 0;
    let contadorLgpd = 0;
    for (const row of contadoresRes.rows) {
      if (row.chave === 'itens') {
        contadorItens = Number.parseInt(String(row.valor), 10) || 0;
      } else if (row.chave === 'lgpd') {
        contadorLgpd = Number.parseInt(String(row.valor), 10) || 0;
      }
    }

    const alegacoes: AlegacaoServidor[] = alegacoesRes.rows.map((r) => ({
      id: String(r.id),
      itemId: String(r.item_id),
      codigoItem: String(r.codigo_item),
      nomeItem: String(r.nome_item),
      ...(r.tipo_vinculo != null ? { tipo: r.tipo_vinculo as TipoDono } : {}),
      nome: String(r.nome),
      ...(r.matricula != null && String(r.matricula) !== ''
        ? { matricula: String(r.matricula) }
        : {}),
      ...(r.cpf != null ? { cpf: String(r.cpf) } : {}),
      ...(r.contato != null ? { contato: String(r.contato) } : {}),
      ...(r.chave_solicitante != null
        ? { chaveSolicitante: String(r.chave_solicitante) }
        : {}),
      prova: String(r.prova),
      criadoEm: String(r.criado_em),
      situacao: (r.situacao as SituacaoAlegacaoServidor) || 'pendente',
      ...(r.analisada_por != null
        ? { analisadaPor: String(r.analisada_por) }
        : {}),
      ...(r.analisada_em != null
        ? { analisadaEm: String(r.analisada_em) }
        : {}),
      ...(r.motivo_recusa != null
        ? { motivoRecusa: String(r.motivo_recusa) }
        : {}),
    }));

    return {
      usuarios,
      itens,
      alegacoes,
      contadorItens,
      resetTokens,
      sessoes,
      auditLogs,
      lgpdRequests,
      contadorLgpd,
    };
  }

  private async upsertUsuarioPg(
    client: PoolClient,
    u: UsuarioArmazenado
  ): Promise<void> {
    await client.query(
      `INSERT INTO sigap_usuarios (
        uid, id, nome, funcao, email, matricula, cpf, identificador_login, perfil,
        ativo, arquivado, pendente_aprovacao, acesso_valido_ate, criado_por,
        criado_em, atualizado_em, arquivado_em, arquivado_por, senha_hash,
        termos_aceitos_em, versao_termos_aceitos
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9,
        $10, $11, $12, $13, $14,
        $15, $16, $17, $18, $19,
        $20, $21
      )
      ON CONFLICT (uid) DO UPDATE SET
        id = EXCLUDED.id,
        nome = EXCLUDED.nome,
        funcao = EXCLUDED.funcao,
        email = EXCLUDED.email,
        matricula = EXCLUDED.matricula,
        cpf = EXCLUDED.cpf,
        identificador_login = EXCLUDED.identificador_login,
        perfil = EXCLUDED.perfil,
        ativo = EXCLUDED.ativo,
        arquivado = EXCLUDED.arquivado,
        pendente_aprovacao = EXCLUDED.pendente_aprovacao,
        acesso_valido_ate = EXCLUDED.acesso_valido_ate,
        criado_por = EXCLUDED.criado_por,
        criado_em = EXCLUDED.criado_em,
        atualizado_em = EXCLUDED.atualizado_em,
        arquivado_em = EXCLUDED.arquivado_em,
        arquivado_por = EXCLUDED.arquivado_por,
        senha_hash = EXCLUDED.senha_hash,
        termos_aceitos_em = EXCLUDED.termos_aceitos_em,
        versao_termos_aceitos = EXCLUDED.versao_termos_aceitos`,
      [
        u.uid,
        u.id,
        u.nome,
        u.funcao ?? null,
        u.email || '',
        u.matricula ?? null,
        u.cpf ?? null,
        u.identificadorLogin ?? null,
        u.perfil,
        u.ativo,
        u.arquivado,
        u.pendenteAprovacao,
        u.acessoValidoAte ?? null,
        u.criadoPor,
        u.criadoEm,
        u.atualizadoEm,
        u.arquivadoEm ?? null,
        u.arquivadoPor ?? null,
        u.senhaHash,
        u.termosAceitosEm ?? null,
        u.versaoTermosAceitos ?? null,
      ]
    );
  }

  private async upsertItemPg(
    client: PoolClient,
    i: ItemAchadoServidor
  ): Promise<void> {
    await client.query(
      `INSERT INTO sigap_itens (
        id, codigo, nome, descricao, local, local_outro, sala, turno,
        data_achado, status, foto_url, campus, encontrado_por,
        encontrado_por_tipo, encontrado_por_matricula, registrado_por,
        registrado_por_uid, criado_em, atualizado_em, atualizado_por, atualizado_por_uid,
        dono_nome, dono_tipo, dono_matricula,
        dono_cpf, dono_contato, devolvido_em, devolvido_por, devolvido_por_uid,
        baixado_em, baixado_por
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13,
        $14, $15, $16,
        $17, $18, $19, $20, $21,
        $22, $23, $24,
        $25, $26, $27, $28, $29,
        $30, $31
      )
      ON CONFLICT (id) DO UPDATE SET
        codigo = EXCLUDED.codigo,
        nome = EXCLUDED.nome,
        descricao = EXCLUDED.descricao,
        local = EXCLUDED.local,
        local_outro = EXCLUDED.local_outro,
        sala = EXCLUDED.sala,
        turno = EXCLUDED.turno,
        data_achado = EXCLUDED.data_achado,
        status = EXCLUDED.status,
        foto_url = EXCLUDED.foto_url,
        campus = EXCLUDED.campus,
        encontrado_por = EXCLUDED.encontrado_por,
        encontrado_por_tipo = EXCLUDED.encontrado_por_tipo,
        encontrado_por_matricula = EXCLUDED.encontrado_por_matricula,
        registrado_por = EXCLUDED.registrado_por,
        registrado_por_uid = EXCLUDED.registrado_por_uid,
        criado_em = EXCLUDED.criado_em,
        atualizado_em = EXCLUDED.atualizado_em,
        atualizado_por = EXCLUDED.atualizado_por,
        atualizado_por_uid = EXCLUDED.atualizado_por_uid,
        dono_nome = EXCLUDED.dono_nome,
        dono_tipo = EXCLUDED.dono_tipo,
        dono_matricula = EXCLUDED.dono_matricula,
        dono_cpf = EXCLUDED.dono_cpf,
        dono_contato = EXCLUDED.dono_contato,
        devolvido_em = EXCLUDED.devolvido_em,
        devolvido_por = EXCLUDED.devolvido_por,
        devolvido_por_uid = EXCLUDED.devolvido_por_uid,
        baixado_em = EXCLUDED.baixado_em,
        baixado_por = EXCLUDED.baixado_por`,
      [
        i.id,
        i.codigo,
        i.nome,
        i.descricao || '',
        i.local,
        i.localOutro ?? null,
        i.sala || '',
        i.turno,
        i.dataAchado,
        i.status,
        i.fotoUrl ?? null,
        i.campus,
        i.encontradoPor ?? null,
        i.encontradoPorTipo ?? null,
        i.encontradoPorMatricula ?? null,
        i.registradoPor,
        i.registradoPorUid ?? null,
        i.criadoEm,
        i.atualizadoEm ?? null,
        i.atualizadoPor ?? null,
        i.atualizadoPorUid ?? null,
        i.donoNome ?? null,
        i.donoTipo ?? null,
        i.donoMatricula ?? null,
        i.donoCpf ?? null,
        i.donoContato ?? null,
        i.devolvidoEm ?? null,
        i.devolvidoPor ?? null,
        i.devolvidoPorUid ?? null,
        i.baixadoEm ?? null,
        i.baixadoPor ?? null,
      ]
    );
  }

  private async sincronizarDiffPg(
    client: PoolClient,
    antes: EstadoBancoSigap,
    depois: EstadoBancoSigap
  ): Promise<void> {
    const antesUsrMap = new Map(antes.usuarios.map((u) => [u.uid, JSON.stringify(u)]));
    const depoisUsrSet = new Set(depois.usuarios.map((u) => u.uid));
    for (const u of antes.usuarios) {
      if (!depoisUsrSet.has(u.uid)) {
        await client.query('DELETE FROM sigap_usuarios WHERE uid = $1', [u.uid]);
      }
    }
    for (const u of depois.usuarios) {
      if (antesUsrMap.get(u.uid) !== JSON.stringify(u)) {
        await this.upsertUsuarioPg(client, u);
      }
    }

    const antesItemMap = new Map(antes.itens.map((i) => [i.id, JSON.stringify(i)]));
    const depoisItemSet = new Set(depois.itens.map((i) => i.id));
    for (const i of antes.itens) {
      if (!depoisItemSet.has(i.id)) {
        await client.query('DELETE FROM sigap_itens WHERE id = $1', [i.id]);
      }
    }
    for (const i of depois.itens) {
      if (antesItemMap.get(i.id) !== JSON.stringify(i)) {
        await this.upsertItemPg(client, i);
      }
    }

    const antesSesMap = new Map(antes.sessoes.map((s) => [s.tokenHash, JSON.stringify(s)]));
    const depoisSesSet = new Set(depois.sessoes.map((s) => s.tokenHash));
    for (const s of antes.sessoes) {
      if (!depoisSesSet.has(s.tokenHash)) {
        await client.query('DELETE FROM sigap_sessoes WHERE token_hash = $1', [
          s.tokenHash,
        ]);
      }
    }
    for (const s of depois.sessoes) {
      if (antesSesMap.get(s.tokenHash) !== JSON.stringify(s)) {
        await client.query(
          `INSERT INTO sigap_sessoes (token_hash, uid, criado_em, expira_em, revogada)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (token_hash) DO UPDATE SET
             uid = EXCLUDED.uid,
             criado_em = EXCLUDED.criado_em,
             expira_em = EXCLUDED.expira_em,
             revogada = EXCLUDED.revogada`,
          [s.tokenHash, s.uid, s.criadoEm, s.expiraEm, s.revogada]
        );
      }
    }

    const antesRstMap = new Map(
      antes.resetTokens.map((r) => [r.tokenHash, JSON.stringify(r)])
    );
    const depoisRstSet = new Set(depois.resetTokens.map((r) => r.tokenHash));
    for (const r of antes.resetTokens) {
      if (!depoisRstSet.has(r.tokenHash)) {
        await client.query('DELETE FROM sigap_reset_tokens WHERE token_hash = $1', [
          r.tokenHash,
        ]);
      }
    }
    for (const r of depois.resetTokens) {
      if (antesRstMap.get(r.tokenHash) !== JSON.stringify(r)) {
        await client.query(
          `INSERT INTO sigap_reset_tokens (token_hash, uid, email, tipo, expira_em, usado)
           VALUES ($1, $2, $3, $4, $5, $6)
           ON CONFLICT (token_hash) DO UPDATE SET
             uid = EXCLUDED.uid,
             email = EXCLUDED.email,
             tipo = EXCLUDED.tipo,
             expira_em = EXCLUDED.expira_em,
             usado = EXCLUDED.usado`,
          [r.tokenHash, r.uid, r.email, r.tipo, r.expiraEm, r.usado]
        );
      }
    }

    // Trilha de auditoria é estritamente append-only e permanente no PostgreSQL (nunca exclui linhas).
    const antesAudMap = new Map(antes.auditLogs.map((a) => [a.id, JSON.stringify(a)]));
    for (const a of depois.auditLogs) {
      if (antesAudMap.get(a.id) !== JSON.stringify(a)) {
        await client.query(
          `INSERT INTO sigap_audit_logs (
            id, criado_em, acao, ator_uid, ator_email, ator_perfil,
            alvo_tipo, alvo_id, detalhes, alteracoes_json
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
          ON CONFLICT (id) DO NOTHING`,
          [
            a.id,
            a.criadoEm,
            a.acao,
            a.atorUid,
            a.atorEmail,
            a.atorPerfil,
            a.alvoTipo,
            a.alvoId,
            a.detalhes,
            a.alteracoes ? JSON.stringify(a.alteracoes) : null,
          ]
        );
      }
    }

    const antesLgpdMap = new Map(
      antes.lgpdRequests.map((l) => [l.id, JSON.stringify(l)])
    );
    const depoisLgpdSet = new Set(depois.lgpdRequests.map((l) => l.id));
    for (const l of antes.lgpdRequests) {
      if (!depoisLgpdSet.has(l.id)) {
        await client.query('DELETE FROM sigap_lgpd_requests WHERE id = $1', [l.id]);
      }
    }
    for (const l of depois.lgpdRequests) {
      if (antesLgpdMap.get(l.id) !== JSON.stringify(l)) {
        await client.query(
          `INSERT INTO sigap_lgpd_requests (
            id, protocolo, nome, email_contato, identificador_opcional,
            tipo_direito, detalhes, status, observacao_resposta,
            respondido_por, criado_em, atualizado_em
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          ON CONFLICT (id) DO UPDATE SET
            status = EXCLUDED.status,
            observacao_resposta = EXCLUDED.observacao_resposta,
            respondido_por = EXCLUDED.respondido_por,
            atualizado_em = EXCLUDED.atualizado_em`,
          [
            l.id,
            l.protocolo,
            l.nome,
            l.emailContato,
            l.identificadorOpcional ?? null,
            l.tipoDireito,
            l.detalhes,
            l.status,
            l.observacaoResposta ?? null,
            l.respondidoPor ?? null,
            l.criadoEm,
            l.atualizadoEm,
          ]
        );
      }
    }

    const antesAlegMap = new Map(
      antes.alegacoes.map((a) => [a.id, JSON.stringify(a)])
    );
    const depoisAlegSet = new Set(depois.alegacoes.map((a) => a.id));
    for (const a of antes.alegacoes) {
      if (!depoisAlegSet.has(a.id)) {
        await client.query('DELETE FROM sigap_alegacoes WHERE id = $1', [a.id]);
      }
    }
    for (const a of depois.alegacoes) {
      if (antesAlegMap.get(a.id) !== JSON.stringify(a)) {
        await client.query(
          `INSERT INTO sigap_alegacoes (
            id, item_id, codigo_item, nome_item, tipo_vinculo, nome, matricula,
            cpf, contato, chave_solicitante, prova,
            criado_em, situacao, analisada_por, analisada_em, motivo_recusa
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)
          ON CONFLICT (id) DO UPDATE SET
            situacao = EXCLUDED.situacao,
            analisada_por = EXCLUDED.analisada_por,
            analisada_em = EXCLUDED.analisada_em,
            motivo_recusa = EXCLUDED.motivo_recusa`,
          [
            a.id,
            a.itemId,
            a.codigoItem,
            a.nomeItem,
            a.tipo ?? null,
            a.nome,
            a.matricula ?? null,
            a.cpf ?? null,
            a.contato ?? null,
            a.chaveSolicitante ?? null,
            a.prova,
            a.criadoEm,
            a.situacao,
            a.analisadaPor ?? null,
            a.analisadaEm ?? null,
            a.motivoRecusa ?? null,
          ]
        );
      }
    }

    if (antes.contadorItens !== depois.contadorItens) {
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor)
         VALUES ('itens', $1)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`,
        [depois.contadorItens]
      );
    }
    if (antes.contadorLgpd !== depois.contadorLgpd) {
      await client.query(
        `INSERT INTO sigap_contadores (chave, valor)
         VALUES ('lgpd', $1)
         ON CONFLICT (chave) DO UPDATE SET valor = EXCLUDED.valor`,
        [depois.contadorLgpd]
      );
    }
  }

  private carregarOuInicializarArquivo(): EstadoBancoSigap {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }

    if (fs.existsSync(this.arquivo)) {
      try {
        const bruto = fs.readFileSync(this.arquivo, 'utf8');
        const parsed = JSON.parse(bruto) as Partial<EstadoBancoSigap>;
        return {
          usuarios: Array.isArray(parsed.usuarios) ? parsed.usuarios : [],
          itens: Array.isArray(parsed.itens) ? parsed.itens : criarItensIniciais(),
          alegacoes: Array.isArray(parsed.alegacoes) ? parsed.alegacoes : [],
          contadorItens:
            typeof parsed.contadorItens === 'number' ? parsed.contadorItens : 3,
          resetTokens: Array.isArray(parsed.resetTokens) ? parsed.resetTokens : [],
          sessoes: Array.isArray(parsed.sessoes) ? parsed.sessoes : [],
          auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
          lgpdRequests: Array.isArray(parsed.lgpdRequests) ? parsed.lgpdRequests : [],
          contadorLgpd:
            typeof parsed.contadorLgpd === 'number' ? parsed.contadorLgpd : 0,
        };
      } catch {
        // fallback controlado se arquivo estiver corrompido
      }
    }

    const inicial: EstadoBancoSigap = {
      usuarios: [],
      itens: criarItensIniciais(),
      alegacoes: [],
      contadorItens: 3,
      resetTokens: [],
      sessoes: [],
      auditLogs: [],
      lgpdRequests: [],
      contadorLgpd: 0,
    };
    this.persistirSincrono(inicial);
    return inicial;
  }

  private validarIntegridadeItensAlterados(
    antes: EstadoBancoSigap,
    depois: EstadoBancoSigap
  ): void {
    const antesMap = new Map(antes.itens.map((i) => [i.id, JSON.stringify(i)]));
    for (const item of depois.itens) {
      const serialAntes = antesMap.get(item.id);
      if (serialAntes === undefined || serialAntes !== JSON.stringify(item)) {
        const fotoCheck = validarFotoObrigatoriaServidor(item.fotoUrl, 'edicao');
        if (!fotoCheck.valido || !fotoCheck.url) {
          throw new ErroBancoSigap(
            fotoCheck.erro ||
              'Falha de integridade no armazenamento: todo objeto salvo deve possuir uma fotografia válida.',
            400
          );
        }
      }
    }
  }

  private persistirSincrono(estado: EstadoBancoSigap): void {
    const dir = path.dirname(this.arquivo);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    const tmp = `${this.arquivo}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(estado, null, 2), {
      encoding: 'utf8',
      mode: 0o600,
    });
    fs.renameSync(tmp, this.arquivo);
  }

  async executarExclusivo<T>(
    fn: (estado: EstadoBancoSigap) => Promise<T> | T
  ): Promise<T> {
    const pool = this.obterPool();
    if (pool) {
      try {
        await this.inicializar();
      } catch {
        throw new ErroBancoSigap(
          'Banco de dados PostgreSQL temporariamente indisponível.',
          503
        );
      }

      const tarefa = this.fila.then(async () => {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          await client.query('SELECT pg_advisory_xact_lock($1)', [
            PG_ADVISORY_LOCK_KEY,
          ]);
          const estadoAtual = await this.carregarEstadoPg(client);
          const antes = clonarEstado(estadoAtual);

          const resultado = await fn(estadoAtual);
          this.validarIntegridadeItensAlterados(antes, estadoAtual);
          podarRetencaoEstado(estadoAtual);

          await this.sincronizarDiffPg(client, antes, estadoAtual);
          await client.query('COMMIT');
          this.estado = estadoAtual;
          return resultado;
        } catch (err) {
          await client.query('ROLLBACK').catch(() => undefined);
          throw err;
        } finally {
          client.release();
        }
      });

      this.fila = tarefa.catch(() => undefined);
      return tarefa;
    }

    if (this.serverless) {
      throw new ErroBancoSigap(
        'Banco de dados PostgreSQL (DATABASE_URL) não configurado neste ambiente serverless.',
        503
      );
    }

    this.garantirArquivoLocalCarregado();
    const tarefa = this.fila.then(async () => {
      const antes = clonarEstado(this.estado);
      try {
        const resultado = await fn(this.estado);
        this.validarIntegridadeItensAlterados(antes, this.estado);
        podarRetencaoEstado(this.estado);
        try {
          this.persistirSincrono(this.estado);
        } catch {
          throw new ErroBancoSigap(
            'Falha ao gravar o registro e sua fotografia no armazenamento persistente. Nenhuma alteração incompleta foi mantida.',
            500
          );
        }
        return resultado;
      } catch (err) {
        this.estado = antes;
        throw err;
      }
    });

    this.fila = tarefa.catch(() => undefined);
    return tarefa;
  }

  obterSnapshot(): Readonly<EstadoBancoSigap> {
    if (!this.serverless && !this.obterPool()) {
      this.garantirArquivoLocalCarregado();
    }
    return this.estado;
  }

  async obterSnapshotAsync(): Promise<Readonly<EstadoBancoSigap>> {
    const pool = this.obterPool();
    if (!pool) {
      if (this.serverless) {
        throw new ErroBancoSigap(
          'Banco de dados PostgreSQL (DATABASE_URL) não configurado neste ambiente serverless.',
          503
        );
      }
      this.garantirArquivoLocalCarregado();
      return this.estado;
    }

    try {
      await this.inicializar();
      const carregado = await this.carregarEstadoPg(pool);
      this.estado = carregado;
      return carregado;
    } catch {
      throw new ErroBancoSigap(
        'Banco de dados PostgreSQL temporariamente indisponível.',
        503
      );
    }
  }

  async obterHistoricoItemAsync(
    codigoItem: string
  ): Promise<EventoAuditoriaServidor[]> {
    const pool = this.obterPool();
    if (!pool) {
      const snapshot = await this.obterSnapshotAsync();
      return snapshot.auditLogs.filter(
        (ev) => ev.alvoTipo === 'item' && ev.alvoId === codigoItem
      );
    }

    try {
      await this.inicializar();
      const res = await pool.query<Record<string, unknown>>(
        `SELECT * FROM sigap_audit_logs
         WHERE alvo_tipo = 'item' AND alvo_id = $1
         ORDER BY criado_em DESC`,
        [codigoItem]
      );
      return res.rows.map(mapearAuditLogRowPg);
    } catch {
      throw new ErroBancoSigap(
        'Banco de dados PostgreSQL temporariamente indisponível.',
        503
      );
    }
  }

  async verificarSaudeBanco(): Promise<{
    tipo: 'postgres' | 'arquivo-local' | 'nao-configurado';
    status: 'ok' | 'falhou' | 'nao_configurado';
    conectado: boolean;
  }> {
    const databaseUrlBruta = (process.env.DATABASE_URL || '').trim();
    const pool = this.obterPool();
    if (!pool) {
      if (databaseUrlBruta) {
        return { tipo: 'postgres', status: 'falhou', conectado: false };
      }
      if (this.serverless) {
        return {
          tipo: 'nao-configurado',
          status: 'nao_configurado',
          conectado: false,
        };
      }
      return { tipo: 'arquivo-local', status: 'ok', conectado: true };
    }
    try {
      await this.inicializar();
      await pool.query('SELECT 1');
      return { tipo: 'postgres', status: 'ok', conectado: true };
    } catch {
      return { tipo: 'postgres', status: 'falhou', conectado: false };
    }
  }

  registrarAuditoria(
    estado: EstadoBancoSigap,
    evento: Omit<EventoAuditoriaServidor, 'id' | 'criadoEm'>
  ): void {
    const registro: EventoAuditoriaServidor = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      criadoEm: new Date().toISOString(),
      ...evento,
    };
    estado.auditLogs.unshift(registro);
  }

  async sincronizarSuperAdminDeEnv(): Promise<void> {
    if (this.serverless && !this.obterPool()) {
      return;
    }

    const emailBruto = (process.env.SIGAP_SUPERADMIN_EMAIL || '').trim();
    const senhaEnv = process.env.SIGAP_SUPERADMIN_PASSWORD || '';
    if (!emailBruto && !senhaEnv) {
      return;
    }
    const emailCheck = validarEmail(emailBruto);
    if (
      !emailCheck.valido ||
      senhaEnv.length < 8 ||
      !/[A-Za-z]/.test(senhaEnv) ||
      !/[0-9]/.test(senhaEnv)
    ) {
      console.warn(
        '[SIGAP] Configuração SIGAP_SUPERADMIN_EMAIL / SIGAP_SUPERADMIN_PASSWORD inválida (exige e-mail válido e senha com mínimo 8 caracteres contendo letras e números). Sincronização ignorada.'
      );
      return;
    }

    const emailEnv = emailCheck.emailNormalizado;
    const nomeEnv = sanitizarTexto(process.env.SIGAP_SUPERADMIN_NAME || '', 80);
    const funcaoEnv = sanitizarTexto(process.env.SIGAP_SUPERADMIN_FUNCAO || '', 80);
    const nomePadrao = nomeEnv || 'Erick Santana';
    const funcaoPadrao = funcaoEnv || 'Desenvolvedor e Administrador Geral';

    await this.executarExclusivo(async (estado) => {
      const agora = new Date().toISOString();
      const hash = await gerarHashSenhaServidor(senhaEnv);
      const existente = estado.usuarios.find(
        (u) => u.perfil === 'superadmin' && !u.arquivado
      );
      const superUid = existente?.uid || `usr-${hashSha256Hex(emailEnv).slice(0, 16)}`;

      for (const u of estado.usuarios) {
        if (!u.arquivado && u.uid !== superUid && u.email === emailEnv) {
          u.arquivado = true;
          u.ativo = false;
          u.arquivadoEm = agora;
          u.arquivadoPor = 'env';
          u.atualizadoEm = agora;
        }
      }

      if (existente) {
        existente.email = emailEnv;
        existente.id = emailEnv;
        existente.identificadorLogin = emailEnv;
        if (nomeEnv) {
          existente.nome = nomeEnv;
        } else if (!existente.nome || existente.nome === 'Administrador Geral') {
          existente.nome = nomePadrao;
        }
        if (funcaoEnv) {
          existente.funcao = funcaoEnv;
        } else if (!existente.funcao) {
          existente.funcao = funcaoPadrao;
        }
        existente.ativo = true;
        existente.arquivado = false;
        existente.pendenteAprovacao = false;
        existente.senhaHash = hash;
        existente.atualizadoEm = agora;
      } else {
        estado.usuarios.push({
          id: emailEnv,
          uid: superUid,
          nome: nomePadrao,
          funcao: funcaoPadrao,
          email: emailEnv,
          identificadorLogin: emailEnv,
          perfil: 'superadmin',
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte: null,
          criadoPor: 'env',
          criadoEm: agora,
          atualizadoEm: agora,
          senhaHash: hash,
        });
      }
      this.registrarAuditoria(estado, {
        acao: 'SUPERADMIN_SINCRONIZADO_ENV',
        atorUid: 'sistema',
        atorEmail: emailEnv,
        atorPerfil: 'sistema',
        alvoTipo: 'usuario',
        alvoId: emailEnv,
        detalhes: 'Administrador geral sincronizado a partir de variáveis de ambiente.',
      });
    });
  }
}
