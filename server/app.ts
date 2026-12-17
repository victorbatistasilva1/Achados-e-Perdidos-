import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { ARQUIVO_MANUAL_IDENTIDADE_PDF } from '../src/config/identidadeVisual.ts';
import {
  compararHashConstante,
  gerarHashSenhaServidor,
  gerarTokenAleatorioHex,
  hashSha256Hex,
  verificarHashSenhaServidor,
} from './crypto.ts';
import { criarRateLimiter, obterModoRateLimit } from './rateLimit.ts';
import {
  construirSlideSeguro,
  selecionarItensResumoSemanal,
  textoContemPiiProibida,
} from '../src/utils/instagramLogic.ts';
import { gerarKitTextosInstagram } from './instagramAi.ts';
import {
  ErroBancoSigap,
  StoreSigap,
  type SolicitacaoLgpdServidor,
  type StatusSolicitacaoLgpdServidor,
  type TipoDireitoLgpdServidor,
  type UsuarioArmazenado,
} from './store.ts';
import {
  CAMPUS_ID,
  LOCAIS_OPCOES,
  MENSAGEM_REMOCAO_FOTO_PROIBIDA_SERVIDOR,
  TURNOS_OPCOES,
  VINCULOS_DONO,
  VINCULOS_ENCONTRADO_POR,
  analisarIdentificadorLoginServidor,
  calcularAlteracoesItemServidor,
  gerarChaveSolicitanteServidor,
  mascararIdentificadorUsuario,
  normalizarEmail,
  obterDataHojeISO,
  obterVersaoConcorrenciaItemServidor,
  parseDataLocalISO,
  podeCriarPerfilServidor,
  podeEditarDataAchadoServidor,
  podeEditarItemServidor,
  podeGerenciarUsuarioServidor,
  projetarAlteracoesHistoricoParaPerfil,
  projetarItemParaPerfil,
  sanitizarTexto,
  validarContatoExterno,
  validarCpf,
  validarEmail,
  validarForcaSenha,
  validarFotoObrigatoriaServidor,
  validarMatricula,
  validarAlegacaoServidor,
  verificarExpiracaoUsuarioServidor,
  type AlegacaoServidor,
  type ItemAchadoServidor,
  type LocalAchado,
  type PerfilUsuario,
  type ResultadoAnaliseIdentificadorLogin,
  type TipoDono,
  type TipoEncontradoPor,
  type Turno,
} from './validation.ts';

const DURACAO_SESSAO_MS = 12 * 60 * 60 * 1000; // 12 horas
const DURACAO_RESET_MS = 60 * 60 * 1000; // 1 hora
const DURACAO_ATIVACAO_MS = 24 * 60 * 60 * 1000; // 24 horas
const MAX_SESSOES_ATIVAS_POR_USUARIO = 10;
const FORMATOS_EXPORTACAO_PERMITIDOS = new Set([
  'PDF',
  'PNG',
  'JPG',
  'XLSX',
  'CSV',
  'JSON',
  'HTML',
]);
const DUMMY_SCRYPT_HASH = `scrypt$00112233445566778899aabbccddeeff$${'0'.repeat(128)}`;
const VERSAO_TERMOS_PRIVACIDADE = '2026.1';
const TIPOS_DIREITO_LGPD_VALIDOS = new Set<TipoDireitoLgpdServidor>([
  'confirmacao_acesso',
  'correcao',
  'eliminacao_anonimizacao',
  'revogacao_consentimento',
  'informacoes_compartilhamento',
  'outro',
]);
const STATUS_LGPD_VALIDOS = new Set<StatusSolicitacaoLgpdServidor>([
  'pendente',
  'em_analise',
  'atendida',
]);

export interface OpcoesAppSigap {
  storePath?: string;
  nodeEnv?: string;
  maxAuthTentativas?: number;
  serverless?: boolean;
}

type StatusServicoSaude = 'ok' | 'falhou' | 'nao_configurado' | 'incompleto';

async function verificarSaudeRedis(): Promise<StatusServicoSaude> {
  const url = (process.env.UPSTASH_REDIS_REST_URL || '').trim().replace(/\/+$/, '');
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || '').trim();
  if (!url && !token) return 'nao_configurado';
  if (!url || !token) return 'incompleto';

  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return 'falhou';
    }
    const resp = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(['PING']),
      signal: AbortSignal.timeout(2000),
    });
    if (!resp.ok) return 'falhou';
    const data = (await resp.json()) as { result?: unknown };
    return data.result === 'PONG' ? 'ok' : 'falhou';
  } catch {
    return 'falhou';
  }
}

async function verificarSaudeSmtp(): Promise<StatusServicoSaude> {
  const host = (process.env.SMTP_HOST || '').trim();
  const portaStr = (process.env.SMTP_PORT || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const from = (process.env.SMTP_FROM || '').trim();

  if (!host && !portaStr && !user && !pass && !from) {
    return 'nao_configurado';
  }
  const porta = Number.parseInt(portaStr, 10);
  if (!host || !Number.isFinite(porta) || porta <= 0 || porta > 65535) {
    return 'incompleto';
  }

  return new Promise<StatusServicoSaude>((resolve) => {
    let finalizado = false;
    const socket = net.createConnection({ host, port: porta });
    const concluir = (status: StatusServicoSaude) => {
      if (finalizado) return;
      finalizado = true;
      socket.destroy();
      resolve(status);
    };
    socket.setTimeout(1500);
    socket.once('connect', () => concluir('ok'));
    socket.once('timeout', () => concluir('falhou'));
    socket.once('error', () => concluir('falhou'));
  });
}

interface RequisicaoAutenticada extends Request {
  usuario?: UsuarioArmazenado;
  tokenHashSessao?: string;
}

function asyncHandler(
  fn: (
    req: RequisicaoAutenticada,
    res: Response,
    next: NextFunction
  ) => Promise<void> | void
) {
  return (req: RequisicaoAutenticada, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function ehObjetoJson(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function limparParametroId(valor: unknown): string {
  return sanitizarTexto(valor, 160);
}

const COOKIE_SESSAO_NOME = 'sigap_sessao';

function lerCookieSessao(req: Request): string {
  const raw = req.headers.cookie;
  if (!raw) return '';
  for (const parte of raw.split(';')) {
    const idx = parte.indexOf('=');
    if (idx === -1) continue;
    const nome = parte.slice(0, idx).trim();
    if (nome === COOKIE_SESSAO_NOME) {
      try {
        return decodeURIComponent(parte.slice(idx + 1).trim());
      } catch {
        return '';
      }
    }
  }
  return '';
}

function requisicaoEhHttps(req: Request): boolean {
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return req.secure || proto === 'https';
}

function definirCookieSessao(req: Request, res: Response, token: string): void {
  const maxAgeSeg = Math.floor(DURACAO_SESSAO_MS / 1000);
  const ehHttps = requisicaoEhHttps(req);
  const atributos = [
    `${COOKIE_SESSAO_NOME}=${encodeURIComponent(token)}`,
    'Path=/',
    `Max-Age=${maxAgeSeg}`,
    'HttpOnly',
    ...(ehHttps
      ? ['Secure', 'SameSite=None', 'Partitioned']
      : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', atributos.join('; '));
}

function limparCookieSessao(req: Request, res: Response): void {
  const ehHttps = requisicaoEhHttps(req);
  const atributos = [
    `${COOKIE_SESSAO_NOME}=`,
    'Path=/',
    'Max-Age=0',
    'HttpOnly',
    ...(ehHttps
      ? ['Secure', 'SameSite=None', 'Partitioned']
      : ['SameSite=Lax']),
  ];
  res.setHeader('Set-Cookie', atributos.join('; '));
}

function registrarSessaoComLimite(
  estado: {
    sessoes: Array<{
      tokenHash: string;
      uid: string;
      criadoEm: number;
      expiraEm: number;
      revogada: boolean;
    }>;
  },
  uid: string,
  token: string
): void {
  const agora = Date.now();
  const ativasUsuario = estado.sessoes
    .filter((s) => s.uid === uid && !s.revogada && s.expiraEm > agora)
    .sort((a, b) => a.criadoEm - b.criadoEm);

  if (ativasUsuario.length >= MAX_SESSOES_ATIVAS_POR_USUARIO) {
    const excedente = ativasUsuario.length - MAX_SESSOES_ATIVAS_POR_USUARIO + 1;
    for (let i = 0; i < excedente; i += 1) {
      ativasUsuario[i].revogada = true;
    }
  }

  estado.sessoes.push({
    tokenHash: hashSha256Hex(token),
    uid,
    criadoEm: agora,
    expiraEm: agora + DURACAO_SESSAO_MS,
    revogada: false,
  });
}

function extrairNumeroCodigo(codigo: string): number {
  const match = /^SIG-(\d+)$/.exec(codigo.trim().toUpperCase());
  if (!match) return 0;
  return Number.parseInt(match[1], 10) || 0;
}

function gerarProximoCodigoServidor(
  itens: Pick<ItemAchadoServidor, 'codigo'>[],
  contadorAtual: number
): { codigo: string; proximoNumero: number } {
  let maior = Math.max(0, Math.floor(contadorAtual));
  for (const item of itens) {
    const num = extrairNumeroCodigo(item.codigo);
    if (num > maior) maior = num;
  }
  const proximoNumero = maior + 1;
  return {
    codigo: `SIG-${String(proximoNumero).padStart(4, '0')}`,
    proximoNumero,
  };
}

function obterIdentificadorConta(usuario: UsuarioArmazenado): string {
  if (usuario.perfil === 'superadmin') {
    return usuario.email || usuario.identificadorLogin || '';
  }
  if (usuario.perfil === 'admin') {
    return usuario.matricula || usuario.identificadorLogin || usuario.email || '';
  }
  return usuario.cpf || usuario.identificadorLogin || usuario.email || '';
}

function buscarContaPorIdentificador(
  usuarios: UsuarioArmazenado[],
  analise: Exclude<ResultadoAnaliseIdentificadorLogin, { valido: false }>
): UsuarioArmazenado | undefined {
  if (analise.modo === 'email') {
    return usuarios.find(
      (u) =>
        !u.arquivado &&
        u.perfil === 'superadmin' &&
        u.email === analise.emailNormalizado
    );
  }
  if (analise.ehCpfValido) {
    const bolsista = usuarios.find(
      (u) =>
        !u.arquivado &&
        u.perfil === 'bolsista' &&
        (u.cpf || '').replace(/\D/g, '') === analise.digitos
    );
    if (bolsista) return bolsista;
  }
  return usuarios.find(
    (u) =>
      !u.arquivado &&
      u.perfil === 'admin' &&
      (u.matricula || '') === analise.digitos
  );
}

function serializarSessao(usuario: UsuarioArmazenado) {
  return {
    uid: usuario.uid,
    nome: usuario.nome,
    ...(usuario.funcao ? { funcao: usuario.funcao } : {}),
    email: usuario.email,
    ...(usuario.matricula ? { matricula: usuario.matricula } : {}),
    ...(usuario.cpf ? { cpf: usuario.cpf } : {}),
    identificadorLogin: obterIdentificadorConta(usuario),
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    acessoValidoAte: usuario.acessoValidoAte,
  };
}

function serializarUsuarioAdmin(usuario: UsuarioArmazenado) {
  return {
    id: usuario.id,
    uid: usuario.uid,
    nome: usuario.nome,
    ...(usuario.funcao ? { funcao: usuario.funcao } : {}),
    email: usuario.email,
    ...(usuario.matricula ? { matricula: usuario.matricula } : {}),
    ...(usuario.cpf ? { cpf: usuario.cpf } : {}),
    identificadorLogin: obterIdentificadorConta(usuario),
    perfil: usuario.perfil,
    ativo: usuario.ativo,
    arquivado: usuario.arquivado,
    pendenteAprovacao: usuario.pendenteAprovacao,
    senhaDefinida: Boolean(usuario.senhaHash),
    acessoValidoAte: usuario.acessoValidoAte,
    criadoPor: usuario.criadoPor,
    criadoEm: usuario.criadoEm,
    atualizadoEm: usuario.atualizadoEm,
  };
}

function superAdminGerenciadoPorEnv(): boolean {
  const emailCheck = validarEmail(process.env.SIGAP_SUPERADMIN_EMAIL || '');
  const senha = process.env.SIGAP_SUPERADMIN_PASSWORD || '';
  return Boolean(
    emailCheck.valido &&
      senha.length >= 8 &&
      /[A-Za-z]/.test(senha) &&
      /[0-9]/.test(senha)
  );
}

function ehIpProxyLocalOuPrivado(remoteAddress?: string | null): boolean {
  if (!remoteAddress) return false;
  const ip = remoteAddress.replace(/^::ffff:/i, '').toLowerCase();
  if (ip === '127.0.0.1' || ip === '::1') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) {
    return true;
  }
  const match172 = /^172\.(\d{1,3})\./.exec(ip);
  if (match172) {
    const octeto = Number.parseInt(match172[1], 10);
    if (octeto >= 16 && octeto <= 31) return true;
  }
  const match100 = /^100\.(\d{1,3})\./.exec(ip);
  if (match100) {
    const octeto = Number.parseInt(match100[1], 10);
    if (octeto >= 64 && octeto <= 127) return true;
  }
  return ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:');
}

function normalizarHostSemPortaPadrao(
  hostBruto: string,
  protocolo: string
): string {
  const host = hostBruto.trim().toLowerCase();
  if (!host) return '';
  if (protocolo === 'https:' && host.endsWith(':443')) {
    return host.slice(0, -4);
  }
  if (protocolo === 'http:' && host.endsWith(':80')) {
    return host.slice(0, -3);
  }
  return host;
}

function obterOrigensAppPermitidasAmbiente(): Set<string> {
  const origens = new Set<string>();

  const configuradas = (process.env.APP_ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  for (const item of configuradas) {
    try {
      const u = new URL(item);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        origens.add(u.origin.toLowerCase());
      }
    } catch {
      // ignora entrada inválida
    }
  }

  const appUrl = (process.env.APP_URL || '').trim();
  if (appUrl) {
    try {
      const u = new URL(appUrl);
      if (u.protocol === 'http:' || u.protocol === 'https:') {
        origens.add(u.origin.toLowerCase());
        const matchAis =
          /^https:\/\/ais-(dev|pre)-([a-z0-9-]+)\.([a-z0-9-]+)\.run\.app$/i.exec(
            u.origin
          );
        if (matchAis) {
          const outroPref = matchAis[1].toLowerCase() === 'dev' ? 'pre' : 'dev';
          origens.add(
            `https://ais-${outroPref}-${matchAis[2]}.${matchAis[3]}.run.app`.toLowerCase()
          );
        }
      }
    } catch {
      // ignora APP_URL inválida
    }
  }

  for (const hostBruto of [
    process.env.VERCEL_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
  ]) {
    const limpo = (hostBruto || '').trim().replace(/^https?:\/\//i, '');
    if (!limpo) continue;
    try {
      const u = new URL(`https://${limpo}`);
      origens.add(u.origin.toLowerCase());
    } catch {
      // ignora domínio inválido
    }
  }

  return origens;
}

function origemPermitida(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;

  let originNormalized = '';
  let originHost = '';
  let originProtocol = '';
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    if (url.username || url.password || !url.hostname) {
      return false;
    }
    originNormalized = url.origin.toLowerCase();
    originHost = url.host.toLowerCase();
    originProtocol = url.protocol;
  } catch {
    return false;
  }

  if (req.protocol === 'https' && originProtocol !== 'https:') {
    return false;
  }

  if (obterOrigensAppPermitidasAmbiente().has(originNormalized)) {
    return true;
  }

  const hostHeader = normalizarHostSemPortaPadrao(
    String(req.headers.host || ''),
    originProtocol
  );
  if (hostHeader && originHost === hostHeader) {
    return true;
  }

  if (ehIpProxyLocalOuPrivado(req.socket?.remoteAddress)) {
    const forwardedHost = normalizarHostSemPortaPadrao(
      String(req.headers['x-forwarded-host'] || '').split(',')[0],
      originProtocol
    );
    if (
      forwardedHost &&
      !/[\s/\\@]/.test(forwardedHost) &&
      originHost === forwardedHost
    ) {
      return true;
    }
  }

  return false;
}

export function criarAppSigap(opcoes?: OpcoesAppSigap) {
  const app = express();
  const store = new StoreSigap({
    storePath: opcoes?.storePath,
    serverless: opcoes?.serverless,
  });
  const ehProducao =
    (opcoes?.nodeEnv || process.env.NODE_ENV) === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Cabeçalhos de segurança com Helmet + CSP compatível com Vercel e iframe do AI Studio
  app.use(
    helmet({
      xPoweredBy: false,
      frameguard: false,
      crossOriginOpenerPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ehProducao
            ? ["'self'", 'https://apis.google.com']
            : ["'self'", "'unsafe-inline'", 'https://apis.google.com'],
          styleSrc: ["'self'", "'unsafe-inline'"],
          fontSrc: ["'self'", 'data:'],
          imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
          frameSrc: [
            "'self'",
            'https://*.firebaseapp.com',
            'https://accounts.google.com',
            'https://apis.google.com',
          ],
          connectSrc: [
            "'self'",
            'https://*.googleapis.com',
            'https://firestore.googleapis.com',
            'https://identitytoolkit.googleapis.com',
            'https://securetoken.googleapis.com',
            'https://*.firebaseio.com',
            'wss://*.firestore.googleapis.com',
            'https://apis.google.com',
            ...(ehProducao ? [] : ['ws:', 'wss:']),
          ],
          objectSrc: ["'none'"],
          manifestSrc: ["'self'"],
          workerSrc: ["'self'"],
          baseUri: ["'self'"],
          frameAncestors: [
            "'self'",
            'https://aistudio.google.com',
            'https://*.google.com',
          ],
        },
      },
    })
  );
  app.use((_req, res, next) => {
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()'
    );
    next();
  });

  app.use((req, res, next) => {
    const acceptEncoding = req.headers['accept-encoding'];
    const aceitaGzip =
      typeof acceptEncoding === 'string' && /\bgzip\b/i.test(acceptEncoding);
    if (!aceitaGzip) {
      next();
      return;
    }

    const jsonOriginal = res.json.bind(res);
    res.json = ((body: unknown) => {
      try {
        const jsonTexto = JSON.stringify(body);
        if (Buffer.byteLength(jsonTexto, 'utf8') < 1024 || res.headersSent) {
          return jsonOriginal(body);
        }
        const comprimido = gzipSync(Buffer.from(jsonTexto, 'utf8'));
        res.setHeader('Content-Encoding', 'gzip');
        res.setHeader('Vary', 'Accept-Encoding');
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.removeHeader('Content-Length');
        return res.send(comprimido);
      } catch {
        return jsonOriginal(body);
      }
    }) as typeof res.json;

    next();
  });

  app.use(express.json({ limit: '3mb' }));
  app.use(
    (err: unknown, _req: Request, res: Response, next: NextFunction): void => {
      if (err && typeof err === 'object' && 'type' in err) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      next(err);
    }
  );

  // Controle de origem/CORS restrito e validação de cabeçalho CSRF em /api/*
  app.use('/api', (req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    const origin = req.headers.origin;
    if (origin) {
      if (!origemPermitida(req)) {
        console.warn(
          `[SIGAP] 403 em ${req.method} /api${req.path}: origem_nao_autorizada`
        );
        res.status(403).json({ erro: 'Origem da requisição não autorizada.' });
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PUT, PATCH, DELETE, OPTIONS'
      );
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With'
      );
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }

    const metodoMutacao =
      req.method === 'POST' ||
      req.method === 'PUT' ||
      req.method === 'PATCH' ||
      req.method === 'DELETE';
    if (metodoMutacao) {
      const xRequestedWith = String(req.headers['x-requested-with'] || '');
      if (xRequestedWith !== 'SIGAP-SPA') {
        console.warn(
          `[SIGAP] 403 em ${req.method} /api${req.path}: csrf_header_ausente`
        );
        res.status(403).json({ erro: 'Cabeçalho de proteção CSRF ausente.' });
        return;
      }
    }

    next();
  });

  const maxAuth = opcoes?.maxAuthTentativas ?? 15;
  const desabilitarRateLimitExterno = Boolean(opcoes?.storePath);
  const limitadorAuth = criarRateLimiter({
    janelaMs: 5 * 60 * 1000,
    maxTentativas: maxAuth,
    mensagem:
      'Muitas tentativas em sequência. Aguarde alguns minutos antes de tentar novamente.',
    obterChave: (req) => req.path,
    prefixo: 'auth',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const limitadorAuthPorConta = criarRateLimiter({
    janelaMs: 5 * 60 * 1000,
    maxTentativas: maxAuth,
    mensagem:
      'Muitas tentativas em sequência para esta conta. Aguarde alguns minutos antes de tentar novamente.',
    obterChave: (req) => {
      if (!ehObjetoJson(req.body)) return `conta:${req.path}:anon`;
      const bruto = String(
        req.body.identificador ?? req.body.email ?? req.body.cpf ?? ''
      );
      const chave = bruto.includes('@')
        ? normalizarEmail(bruto)
        : bruto.replace(/\D/g, '');
      return `conta:${req.path}:${chave || 'anon'}`;
    },
    prefixo: 'auth-conta',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const limitadorEscrita = criarRateLimiter({
    janelaMs: 60 * 1000,
    maxTentativas: 60,
    mensagem: 'Limite de operações por minuto atingido. Aguarde um instante.',
    prefixo: 'escrita',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const limitadorExclusaoItem = criarRateLimiter({
    janelaMs: 5 * 60 * 1000,
    maxTentativas: maxAuth,
    mensagem:
      'Muitas tentativas de confirmação de senha ao excluir objetos. Aguarde alguns minutos antes de tentar novamente.',
    obterChave: () => '/itens/excluir',
    prefixo: 'item-del',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const limitadorEdicaoItem = criarRateLimiter({
    janelaMs: 5 * 60 * 1000,
    maxTentativas: maxAuth,
    mensagem:
      'Muitas tentativas de confirmação de senha ao editar objetos. Aguarde alguns minutos antes de tentar novamente.',
    obterChave: (req) =>
      `/itens/editar:${(req as RequisicaoAutenticada).usuario?.uid || 'anon'}`,
    prefixo: 'item-edit',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const limitadorAlegacaoPublica = criarRateLimiter({
    janelaMs: 15 * 60 * 1000,
    maxTentativas: 30,
    mensagem:
      'Muitos envios de alegação em sequência. Aguarde alguns minutos antes de tentar novamente.',
    prefixo: 'alegacao-pub',
    desabilitarExterno: desabilitarRateLimitExterno,
  });

  const exigirAutenticacao = asyncHandler(
    async (req: RequisicaoAutenticada, res: Response, next: NextFunction) => {
      const authHeader = String(req.headers.authorization || '');
      let tokenBruto = '';
      if (authHeader.startsWith('Bearer ')) {
        tokenBruto = authHeader.slice(7).trim();
      } else {
        tokenBruto = lerCookieSessao(req);
      }

      if (!tokenBruto) {
        res.status(401).json({ erro: 'Autenticação obrigatória.' });
        return;
      }
      if (tokenBruto.length < 32) {
        res.status(401).json({ erro: 'Sessão inválida.' });
        return;
      }

      const tokenHash = hashSha256Hex(tokenBruto);
      const snapshot = await store.obterSnapshotAsync();
      const agora = Date.now();
      const sessao = snapshot.sessoes.find(
        (s) =>
          !s.revogada &&
          s.expiraEm > agora &&
          compararHashConstante(s.tokenHash, tokenHash)
      );

      if (!sessao) {
        res.status(401).json({ erro: 'Sua sessão expirou. Entre novamente.' });
        return;
      }

      const usuario = snapshot.usuarios.find((u) => u.uid === sessao.uid);
      if (!usuario) {
        res.status(401).json({ erro: 'Conta não encontrada.' });
        return;
      }

      const expCheck = verificarExpiracaoUsuarioServidor(usuario);
      if (expCheck.bloqueado) {
        res.status(403).json({ erro: expCheck.mensagem || 'Acesso bloqueado.' });
        return;
      }

      req.usuario = usuario;
      req.tokenHashSessao = tokenHash;
      next();
    }
  );

  function exigirAdmin(
    req: RequisicaoAutenticada,
    res: Response,
    next: NextFunction
  ): void {
    const perfil = req.usuario?.perfil;
    if (perfil !== 'superadmin' && perfil !== 'admin') {
      res.status(403).json({ erro: 'Acesso restrito a administradores.' });
      return;
    }
    next();
  }

  // ==================== HEALTHCHECK ====================

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      const [saudeBanco, statusRedis, statusSmtp] = await Promise.all([
        store.verificarSaudeBanco(),
        verificarSaudeRedis(),
        verificarSaudeSmtp(),
      ]);

      const servicos = {
        api: 'ok' as const,
        banco: saudeBanco.status,
        redis: statusRedis,
        smtp: statusSmtp,
      };

      const ok: string[] = [];
      const falhas: string[] = [];
      const naoConfigurados: string[] = [];

      for (const [nome, estado] of Object.entries(servicos)) {
        if (estado === 'ok') ok.push(nome);
        else if (estado === 'falhou') falhas.push(nome);
        else naoConfigurados.push(nome);
      }

      res.status(200).json({
        status: falhas.length === 0 ? 'ok' : 'degradado',
        servico: 'SIGAP API',
        ambiente: process.env.VERCEL ? 'serverless' : 'node',
        banco: saudeBanco.tipo,
        bancoConectado: saudeBanco.conectado,
        rateLimit: obterModoRateLimit(desabilitarRateLimitExterno),
        servicos,
        ok,
        falhas,
        naoConfigurados,
        timestamp: new Date().toISOString(),
      });
    })
  );

  // ==================== GUIA IDENTIDADE VISUAL (PDF) ====================

  app.get('/api/identidade-visual.pdf', (_req, res) => {
    const candidatos = [
      path.resolve(process.cwd(), `public/${ARQUIVO_MANUAL_IDENTIDADE_PDF}`),
      path.resolve(process.cwd(), `dist/${ARQUIVO_MANUAL_IDENTIDADE_PDF}`),
    ];
    const caminhoPdf = candidatos.find((c) => fs.existsSync(c));
    if (!caminhoPdf) {
      res.status(404).json({ erro: 'Guia da Identidade Visual não encontrado.' });
      return;
    }

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${ARQUIVO_MANUAL_IDENTIDADE_PDF}"`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(caminhoPdf);
  });

  // ==================== AUTH & BOOTSTRAP ====================

  app.get(
    '/api/auth/bootstrap-status',
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const gerenciadoPorEnv = superAdminGerenciadoPorEnv();
      const jaTemSuperAdmin = snapshot.usuarios.some(
        (u) => u.perfil === 'superadmin' && !u.arquivado
      );
      res.json({
        precisaBootstrap: !gerenciadoPorEnv && !jaTemSuperAdmin,
        gerenciadoPorEnv,
      });
    })
  );

  app.post(
    '/api/auth/bootstrap-superadmin',
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const nome = sanitizarTexto(req.body.nome, 80);
      const funcao = sanitizarTexto(req.body.funcao ?? '', 80);
      const emailCheck = validarEmail(req.body.email);
      const senha = typeof req.body.senha === 'string' ? req.body.senha : '';

      if (!nome) {
        res.status(400).json({ erro: 'Informe o nome completo.' });
        return;
      }
      if (!emailCheck.valido) {
        res.status(400).json({ erro: emailCheck.erro || 'E-mail inválido.' });
        return;
      }
      const forca = validarForcaSenha(senha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }

      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const jaTemSuper = estado.usuarios.some(
            (u) => u.perfil === 'superadmin' && !u.arquivado
          );
          if (superAdminGerenciadoPorEnv() || jaTemSuper) {
            return {
              status: 409 as const,
              erro: 'O Administrador Geral já foi configurado.',
            };
          }
          if (
            estado.usuarios.some(
              (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
            )
          ) {
            return {
              status: 409 as const,
              erro: 'Já existe uma conta cadastrada com este e-mail.',
            };
          }

          const agoraIso = new Date().toISOString();
          const uid = `usr-${gerarTokenAleatorioHex(8)}`;
          const novoSuper: UsuarioArmazenado = {
            id: emailCheck.emailNormalizado,
            uid,
            nome,
            ...(funcao ? { funcao } : {}),
            email: emailCheck.emailNormalizado,
            identificadorLogin: emailCheck.emailNormalizado,
            perfil: 'superadmin',
            ativo: true,
            arquivado: false,
            pendenteAprovacao: false,
            acessoValidoAte: null,
            criadoPor: 'bootstrap',
            criadoEm: agoraIso,
            atualizadoEm: agoraIso,
            senhaHash: await gerarHashSenhaServidor(senha),
          };
          estado.usuarios.push(novoSuper);

          const token = gerarTokenAleatorioHex(32);
          registrarSessaoComLimite(estado, novoSuper.uid, token);

          store.registrarAuditoria(estado, {
            acao: 'BOOTSTRAP_SUPERADMIN',
            atorUid: novoSuper.uid,
            atorEmail: novoSuper.email,
            atorPerfil: novoSuper.perfil,
            alvoTipo: 'usuario',
            alvoId: novoSuper.uid,
            detalhes: 'Configuração inicial do Administrador Geral concluída.',
          });

          return {
            status: 201 as const,
            token,
            sessao: serializarSessao(novoSuper),
          };
        });

        if (resultado.status !== 201) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }
        definirCookieSessao(req, res, resultado.token);
        res.status(201).json({
          token: resultado.token,
          sessao: resultado.sessao,
        });
      } catch {
        res
          .status(500)
          .json({ erro: 'Não foi possível concluir a configuração inicial.' });
      }
    })
  );

  app.post(
    '/api/auth/login',
    limitadorAuth,
    limitadorAuthPorConta,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const identificadorBruto = req.body.identificador ?? req.body.email;
      const identCheck = analisarIdentificadorLoginServidor(identificadorBruto);
      const senha = typeof req.body.senha === 'string' ? req.body.senha : '';

      if (!identCheck.valido) {
        res.status(400).json({ erro: identCheck.erro });
        return;
      }
      if (!senha || senha.length > 128) {
        res.status(400).json({ erro: 'Informe sua senha.' });
        return;
      }

      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const conta = buscarContaPorIdentificador(estado.usuarios, identCheck);

          if (!conta) {
            await verificarHashSenhaServidor(senha, DUMMY_SCRYPT_HASH);
            return {
              status: 401 as const,
              erro: 'Usuário ou senha incorretos.',
            };
          }

          if (!conta.senhaHash) {
            await verificarHashSenhaServidor(senha, DUMMY_SCRYPT_HASH);
            return {
              status: 403 as const,
              erro: 'Esta conta ainda não teve a senha definida. Solicite o link de ativação a um administrador.',
            };
          }

          const senhaValida = await verificarHashSenhaServidor(
            senha,
            conta.senhaHash
          );
          if (!senhaValida) {
            store.registrarAuditoria(estado, {
              acao: 'LOGIN_FALHA',
              atorUid: conta.uid,
              atorEmail: obterIdentificadorConta(conta),
              atorPerfil: conta.perfil,
              alvoTipo: 'sessao',
              alvoId: conta.uid,
              detalhes: 'Tentativa de login com senha incorreta.',
            });
            return {
              status: 401 as const,
              erro: 'Usuário ou senha incorretos.',
            };
          }

          const expCheck = verificarExpiracaoUsuarioServidor(conta);
          if (expCheck.bloqueado) {
            return {
              status: 403 as const,
              erro: expCheck.mensagem || 'Seu acesso está bloqueado.',
            };
          }

          const token = gerarTokenAleatorioHex(32);
          registrarSessaoComLimite(estado, conta.uid, token);

          store.registrarAuditoria(estado, {
            acao: 'LOGIN_SUCESSO',
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: 'sessao',
            alvoId: conta.uid,
            detalhes: 'Sessão iniciada com sucesso.',
          });

          return {
            status: 200 as const,
            token,
            sessao: serializarSessao(conta),
          };
        });

        if (resultado.status !== 200) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }

        definirCookieSessao(req, res, resultado.token);
        res.json({ token: resultado.token, sessao: resultado.sessao });
      } catch {
        res.status(500).json({ erro: 'Erro interno ao autenticar.' });
      }
    })
  );

  app.post(
    '/api/auth/register',
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const nome = sanitizarTexto(req.body.nome, 80);
      const cpfCheck = validarCpf(req.body.cpf);
      const senha = typeof req.body.senha === 'string' ? req.body.senha : '';
      const aceitouTermos = req.body.aceitouTermos === true;

      if (!nome) {
        res
          .status(400)
          .json({ erro: 'Informe seu nome completo para solicitar acesso.' });
        return;
      }
      if (!cpfCheck.valido) {
        res.status(400).json({ erro: cpfCheck.erro || 'CPF inválido.' });
        return;
      }
      const forca = validarForcaSenha(senha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (!aceitouTermos) {
        res.status(400).json({
          erro: 'É obrigatório ler e concordar com os Termos de Uso e com a Política de Privacidade.',
        });
        return;
      }

      const cpfDigitos = cpfCheck.cpfFormatado.replace(/\D/g, '');

      try {
        const resultado = await store.executarExclusivo(async (estado) => {
          const existe = estado.usuarios.some(
            (u) =>
              !u.arquivado &&
              ((u.cpf || '').replace(/\D/g, '') === cpfDigitos ||
                (u.matricula || '') === cpfDigitos)
          );
          if (existe) {
            return {
              status: 409 as const,
              erro: 'Não foi possível concluir a solicitação com este CPF. Caso já possua conta, tente entrar ou recuperar sua senha.',
            };
          }

          const agoraIso = new Date().toISOString();
          const novo: UsuarioArmazenado = {
            id: `cpf-${cpfDigitos}`,
            uid: `usr-${gerarTokenAleatorioHex(8)}`,
            nome,
            email: '',
            cpf: cpfCheck.cpfFormatado,
            identificadorLogin: cpfCheck.cpfFormatado,
            perfil: 'bolsista',
            ativo: false,
            arquivado: false,
            pendenteAprovacao: true,
            acessoValidoAte: null,
            criadoPor: 'self',
            criadoEm: agoraIso,
            atualizadoEm: agoraIso,
            senhaHash: await gerarHashSenhaServidor(senha),
            termosAceitosEm: agoraIso,
            versaoTermosAceitos: VERSAO_TERMOS_PRIVACIDADE,
          };
          estado.usuarios.push(novo);

          store.registrarAuditoria(estado, {
            acao: 'AUTOCADASTRO_PENDENTE',
            atorUid: novo.uid,
            atorEmail: obterIdentificadorConta(novo),
            atorPerfil: novo.perfil,
            alvoTipo: 'usuario',
            alvoId: novo.uid,
            detalhes: `Solicitação de primeiro acesso criada via CPF com aceite dos Termos e Privacidade (v${VERSAO_TERMOS_PRIVACIDADE}).`,
          });

          return { status: 201 as const };
        });

        if (resultado.status !== 201) {
          res.status(resultado.status).json({ erro: resultado.erro });
          return;
        }

        res.status(201).json({
          pendente: true,
          mensagem:
            'Solicitação enviada! Um administrador da SEAC ou COAPAC precisará aprovar seu acesso e definir a validade antes do primeiro login.',
        });
      } catch {
        res
          .status(500)
          .json({ erro: 'Não foi possível registrar sua solicitação.' });
      }
    })
  );

  app.post(
    '/api/auth/forgot-password',
    limitadorAuth,
    limitadorAuthPorConta,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const identCheck = analisarIdentificadorLoginServidor(
        req.body.identificador ?? req.body.email
      );
      if (!identCheck.valido) {
        res.status(400).json({ erro: identCheck.erro });
        return;
      }

      await store.executarExclusivo(async (estado) => {
        const conta = buscarContaPorIdentificador(estado.usuarios, identCheck);
        if (!conta) {
          return;
        }

        const tokenBruto = gerarTokenAleatorioHex(24);
        const tokenHash = hashSha256Hex(tokenBruto);
        const agoraMs = Date.now();
        estado.resetTokens = estado.resetTokens.filter(
          (t) => !t.usado && t.expiraEm > agoraMs && t.uid !== conta.uid
        );
        estado.resetTokens.push({
          tokenHash,
          uid: conta.uid,
          email: obterIdentificadorConta(conta),
          tipo: 'redefinicao',
          expiraEm: agoraMs + DURACAO_RESET_MS,
          usado: false,
        });

        store.registrarAuditoria(estado, {
          acao: 'RECUPERACAO_SOLICITADA',
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: 'usuario',
          alvoId: conta.uid,
          detalhes:
            'Solicitação de redefinição de senha registrada sem exposição de token.',
        });
      });

      res.json({
        mensagem:
          'Se o usuário estiver cadastrado e ativo, as instruções de redefinição serão encaminhadas pela administração.',
      });
    })
  );

  app.get(
    '/api/auth/reset-token/:token',
    limitadorAuth,
    asyncHandler(async (req, res) => {
      const tokenBruto = sanitizarTexto(req.params.token, 128);
      if (!tokenBruto || !/^[a-f0-9]{32,128}$/i.test(tokenBruto)) {
        res.status(400).json({ erro: 'Link de redefinição inválido.' });
        return;
      }

      const tokenHash = hashSha256Hex(tokenBruto);
      const snapshot = await store.obterSnapshotAsync();
      const registro = snapshot.resetTokens.find((t) =>
        compararHashConstante(t.tokenHash, tokenHash)
      );

      if (!registro || registro.usado || Date.now() > registro.expiraEm) {
        res
          .status(400)
          .json({ erro: 'Este link de redefinição é inválido ou expirou.' });
        return;
      }

      const conta = snapshot.usuarios.find(
        (u) => u.uid === registro.uid && !u.arquivado
      );
      if (!conta) {
        res.status(404).json({ erro: 'Conta vinculada ao link não encontrada.' });
        return;
      }

      const mascarado = mascararIdentificadorUsuario(conta);
      res.json({
        valido: true,
        emailMascarado: mascarado,
        identificadorMascarado: mascarado,
      });
    })
  );

  app.post(
    '/api/auth/reset-password',
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const tokenBruto = sanitizarTexto(req.body.token, 128);
      const novaSenha =
        typeof req.body.novaSenha === 'string' ? req.body.novaSenha : '';
      const confirmarSenha =
        typeof req.body.confirmarSenha === 'string'
          ? req.body.confirmarSenha
          : '';

      if (!tokenBruto || !/^[a-f0-9]{32,128}$/i.test(tokenBruto)) {
        res.status(400).json({ erro: 'Token de redefinição inválido.' });
        return;
      }
      const forca = validarForcaSenha(novaSenha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (novaSenha !== confirmarSenha) {
        res
          .status(400)
          .json({ erro: 'A confirmação da nova senha não confere.' });
        return;
      }

      const tokenHash = hashSha256Hex(tokenBruto);

      const resultado = await store.executarExclusivo(async (estado) => {
        const registro = estado.resetTokens.find((t) =>
          compararHashConstante(t.tokenHash, tokenHash)
        );
        if (!registro || registro.usado || Date.now() > registro.expiraEm) {
          return {
            status: 400 as const,
            erro: 'Este link de redefinição é inválido ou expirou.',
          };
        }

        const usuario = estado.usuarios.find(
          (u) => u.uid === registro.uid && !u.arquivado
        );
        if (!usuario) {
          return {
            status: 404 as const,
            erro: 'Conta vinculada ao link não encontrada.',
          };
        }

        usuario.senhaHash = await gerarHashSenhaServidor(novaSenha);
        usuario.atualizadoEm = new Date().toISOString();
        registro.usado = true;

        // Revoga todas as sessões anteriores desse usuário
        for (const s of estado.sessoes) {
          if (s.uid === usuario.uid) {
            s.revogada = true;
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'SENHA_REDEFINIDA',
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: 'usuario',
          alvoId: usuario.uid,
          detalhes:
            'Senha definida/redefinida via link seguro com revogação das sessões anteriores.',
        });

        return { status: 200 as const };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ mensagem: 'Senha redefinida com sucesso.' });
    })
  );

  app.get('/api/auth/session', exigirAutenticacao, (req: RequisicaoAutenticada, res) => {
    res.json({ sessao: serializarSessao(req.usuario!) });
  });

  app.patch(
    '/api/auth/perfil',
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuarioAtual = req.usuario!;
      const nome = sanitizarTexto(req.body.nome, 80);
      const funcao = sanitizarTexto(req.body.funcao ?? '', 80);

      if (!nome) {
        res.status(400).json({ erro: 'Informe seu nome completo.' });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404 as const, erro: 'Conta não encontrada.' };
        }

        conta.nome = nome;
        if (funcao) {
          conta.funcao = funcao;
        } else {
          delete conta.funcao;
        }
        conta.atualizadoEm = new Date().toISOString();

        store.registrarAuditoria(estado, {
          acao: 'PERFIL_ATUALIZADO',
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: 'usuario',
          alvoId: conta.uid,
          detalhes: 'Nome e/ou função atualizados pelo próprio usuário em Minha conta.',
        });

        return {
          status: 200 as const,
          sessao: serializarSessao(conta),
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        sessao: resultado.sessao,
        mensagem: 'Nome e função atualizados com sucesso.',
      });
    })
  );

  app.post(
    '/api/auth/logout',
    exigirAutenticacao,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const tokenHash = req.tokenHashSessao!;
      const usuario = req.usuario!;

      await store.executarExclusivo(async (estado) => {
        for (const s of estado.sessoes) {
          if (compararHashConstante(s.tokenHash, tokenHash)) {
            s.revogada = true;
          }
        }
        store.registrarAuditoria(estado, {
          acao: 'LOGOUT',
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: 'sessao',
          alvoId: usuario.uid,
          detalhes: 'Sessão encerrada pelo usuário.',
        });
      });

      limparCookieSessao(req, res);
      res.json({ ok: true });
    })
  );

  app.post(
    '/api/auth/change-password',
    exigirAutenticacao,
    limitadorAuth,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuarioAtual = req.usuario!;
      const tokenHashAtual = req.tokenHashSessao!;
      const senhaAtual =
        typeof req.body?.senhaAtual === 'string' ? req.body.senhaAtual : '';
      const novaSenha =
        typeof req.body?.novaSenha === 'string' ? req.body.novaSenha : '';
      const confirmarSenha =
        typeof req.body?.confirmarSenha === 'string'
          ? req.body.confirmarSenha
          : '';

      if (!senhaAtual) {
        res.status(400).json({ erro: 'Informe sua senha atual.' });
        return;
      }
      const forca = validarForcaSenha(novaSenha);
      if (!forca.valido) {
        res.status(400).json({ erro: forca.erro });
        return;
      }
      if (novaSenha !== confirmarSenha) {
        res
          .status(400)
          .json({ erro: 'A confirmação da nova senha não confere.' });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find((u) => u.uid === usuarioAtual.uid);
        if (!conta || !conta.senhaHash) {
          return { status: 404 as const, erro: 'Conta não encontrada.' };
        }

        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          return {
            status: 400 as const,
            erro: 'A senha atual informada está incorreta.',
          };
        }

        conta.senhaHash = await gerarHashSenhaServidor(novaSenha);
        conta.atualizadoEm = new Date().toISOString();

        // Revoga outras sessões ativas, preservando apenas a sessão atual
        for (const s of estado.sessoes) {
          if (
            s.uid === conta.uid &&
            !compararHashConstante(s.tokenHash, tokenHashAtual)
          ) {
            s.revogada = true;
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'SENHA_ALTERADA',
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: 'usuario',
          alvoId: conta.uid,
          detalhes:
            'Senha alterada pelo próprio usuário em Minha conta (demais sessões revogadas).',
        });

        return { status: 200 as const };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ mensagem: 'Senha atualizada com sucesso.' });
    })
  );

  app.delete(
    '/api/auth/conta',
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuarioAtual = req.usuario!;
      const senhaAtual =
        typeof req.body.senhaAtual === 'string' ? req.body.senhaAtual : '';
      const confirmarExclusao = req.body.confirmarExclusao === true;

      if (!confirmarExclusao) {
        res.status(400).json({
          erro: 'Confirme explicitamente que deseja excluir sua conta e seus dados pessoais.',
        });
        return;
      }
      if (!senhaAtual) {
        res.status(400).json({
          erro: 'Informe sua senha atual para confirmar a exclusão da conta.',
        });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const idxConta = estado.usuarios.findIndex(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (idxConta === -1) {
          return { status: 404 as const, erro: 'Conta não encontrada.' };
        }
        const conta = estado.usuarios[idxConta];

        if (conta.perfil === 'superadmin') {
          if (superAdminGerenciadoPorEnv()) {
            return {
              status: 403 as const,
              erro: 'A conta de Administrador Geral vinculada às variáveis de ambiente do servidor não pode ser excluída por esta tela.',
            };
          }
          const outrosSuper = estado.usuarios.filter(
            (u) => !u.arquivado && u.perfil === 'superadmin' && u.uid !== conta.uid
          );
          if (outrosSuper.length === 0) {
            return {
              status: 409 as const,
              erro: 'Você é o único Administrador Geral ativo. Cadastre outro Administrador Geral ou solicite a exclusão pelo canal de atendimento institucional antes de remover esta conta.',
            };
          }
        }

        if (!conta.senhaHash) {
          return {
            status: 400 as const,
            erro: 'Conta sem senha configurada. Utilize o canal do titular para solicitar exclusão.',
          };
        }

        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          return {
            status: 400 as const,
            erro: 'A senha informada está incorreta.',
          };
        }

        const uidAlvo = conta.uid;
        const perfilAnterior = conta.perfil;

        // 1. Remove integralmente os dados pessoais da conta
        estado.usuarios.splice(idxConta, 1);

        // 2. Revoga e remove todas as sessões e tokens do titular
        estado.sessoes = estado.sessoes.filter((s) => s.uid !== uidAlvo);
        estado.resetTokens = estado.resetTokens.filter((t) => t.uid !== uidAlvo);

        // 3. Anonimiza referências pessoais em registros de objetos preservando a trilha institucional
        for (const item of estado.itens) {
          if (item.registradoPorUid === uidAlvo) {
            item.registradoPor = 'Usuário removido (LGPD)';
            delete item.registradoPorUid;
          }
          if (item.devolvidoPorUid === uidAlvo) {
            item.devolvidoPor = 'Usuário removido (LGPD)';
            delete item.devolvidoPorUid;
          }
        }

        // 4. Anonimiza identificadores pessoais em logs anteriores vinculados ao titular
        for (const ev of estado.auditLogs) {
          if (ev.atorUid === uidAlvo) {
            ev.atorUid = 'anonimizado';
            ev.atorEmail = 'conta-excluida-lgpd';
          }
          if (ev.alvoTipo === 'usuario' && ev.alvoId === uidAlvo) {
            ev.alvoId = 'anonimizado';
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'CONTA_EXCLUIDA_TITULAR',
          atorUid: 'anonimizado',
          atorEmail: 'titular-lgpd',
          atorPerfil: perfilAnterior,
          alvoTipo: 'usuario',
          alvoId: 'anonimizado',
          detalhes:
            'Conta e dados pessoais excluídos diretamente pelo titular (Art. 18 da LGPD).',
        });

        return { status: 200 as const };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      limparCookieSessao(req, res);
      res.json({
        ok: true,
        mensagem: 'Sua conta e seus dados pessoais foram excluídos com sucesso.',
      });
    })
  );

  // ==================== ITENS (ACHADOS & PERDIDOS) ====================

  app.get(
    '/api/public/acervo',
    asyncHandler(async (_req, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const itensComPendencia = new Set<string>();
      for (const aleg of snapshot.alegacoes || []) {
        if (aleg.situacao === 'pendente') {
          itensComPendencia.add(aleg.itemId);
        }
      }
      const itens = snapshot.itens
        .filter((item) => item.status === 'aguardando')
        .sort((a, b) => {
          const numA = extrairNumeroCodigo(a.codigo);
          const numB = extrairNumeroCodigo(b.codigo);
          if (numA !== numB) {
            return numB - numA;
          }
          return String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''));
        })
        .map((item) => ({
          id: item.id,
          codigo: item.codigo,
          nome: item.nome,
          descricao: item.descricao,
          local: item.local,
          ...(item.localOutro ? { localOutro: item.localOutro } : {}),
          sala: item.sala,
          turno: item.turno,
          dataAchado: item.dataAchado,
          ...(item.fotoUrl ? { fotoUrl: item.fotoUrl } : {}),
          criadoEm: item.criadoEm,
          temAlegacaoPendente: itensComPendencia.has(item.id),
        }));
      res.json({ itens });
    })
  );

  app.post(
    '/api/public/alegacoes',
    limitadorAlegacaoPublica,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }

      const itemId = limparParametroId(req.body.itemId);
      if (!itemId || !/^[a-zA-Z0-9_\-]+$/.test(itemId)) {
        res.status(400).json({ erro: 'Identificador do objeto inválido.' });
        return;
      }

      const validacao = validarAlegacaoServidor({
        tipo: req.body.tipo,
        nome: req.body.nome,
        matricula: req.body.matricula,
        cpf: req.body.cpf,
        contato: req.body.contato,
        prova: req.body.prova,
        declarouVerdade: req.body.declarouVerdade,
      });

      if (!validacao.valido || !validacao.dadosLimpos) {
        res
          .status(400)
          .json({ erro: validacao.erro || 'Dados da alegação inválidos.' });
        return;
      }

      const {
        tipo,
        nome,
        matricula,
        cpf,
        contato,
        chaveSolicitante,
        prova,
      } = validacao.dadosLimpos;
      const clientId = sanitizarTexto(req.body.alegacaoId || '', 120);
      const alegacaoId =
        clientId && /^[a-zA-Z0-9_\-]+$/.test(clientId)
          ? clientId
          : `aleg_${Date.now()}_${gerarTokenAleatorioHex(4)}`;

      const resultado = await store.executarExclusivo(async (estado) => {
        const item = estado.itens.find((i) => i.id === itemId);
        if (!item) {
          return { status: 404 as const, erro: 'Objeto não encontrado no acervo.' };
        }
        if (item.status !== 'aguardando') {
          return {
            status: 409 as const,
            erro: 'Este objeto já foi devolvido e não aceita novas alegações.',
          };
        }

        const obterChaveExistente = (a: AlegacaoServidor): string =>
          a.chaveSolicitante ||
          gerarChaveSolicitanteServidor({
            tipo: a.tipo,
            nome: a.nome,
            matricula: a.matricula,
            cpf: a.cpf,
          });

        const jaExisteMesmoSolicitante = estado.alegacoes.some(
          (a) => a.itemId === itemId && obterChaveExistente(a) === chaveSolicitante
        );
        if (jaExisteMesmoSolicitante) {
          const erroDuplicado =
            tipo === 'Aluno'
              ? 'Esta matrícula já registrou uma alegação para este objeto.'
              : tipo === 'Público externo'
                ? 'Este CPF já registrou uma alegação para este objeto.'
                : 'Já existe uma alegação registrada com este nome e vínculo para este objeto.';
          return {
            status: 409 as const,
            erro: erroDuplicado,
          };
        }

        const agora = new Date();
        const chaveHoraUtc = `${agora.getUTCFullYear()}-${agora.getUTCMonth()}-${agora.getUTCDate()}-${agora.getUTCHours()}`;
        let enviosNaHora = 0;
        for (const a of estado.alegacoes) {
          if (obterChaveExistente(a) !== chaveSolicitante) continue;
          const dt = new Date(a.criadoEm);
          if (Number.isNaN(dt.getTime())) continue;
          const h = `${dt.getUTCFullYear()}-${dt.getUTCMonth()}-${dt.getUTCDate()}-${dt.getUTCHours()}`;
          if (h === chaveHoraUtc) {
            enviosNaHora += 1;
          }
        }
        if (enviosNaHora >= 3) {
          const erroCota =
            tipo === 'Aluno'
              ? 'Limite de 3 alegações por matrícula por hora atingido. Tente novamente mais tarde.'
              : tipo === 'Público externo'
                ? 'Limite de 3 alegações por CPF por hora atingido. Tente novamente mais tarde.'
                : 'Limite de 3 alegações por solicitante por hora atingido. Tente novamente mais tarde.';
          return {
            status: 429 as const,
            erro: erroCota,
          };
        }

        const nova: AlegacaoServidor = {
          id: alegacaoId,
          itemId: item.id,
          codigoItem: item.codigo,
          nomeItem: sanitizarTexto(item.nome, 80) || 'Objeto',
          tipo,
          nome,
          ...(matricula ? { matricula } : {}),
          ...(cpf ? { cpf } : {}),
          ...(contato ? { contato } : {}),
          chaveSolicitante,
          prova,
          criadoEm: agora.toISOString(),
          situacao: 'pendente',
        };

        estado.alegacoes.unshift(nova);

        const atorMascarado =
          tipo === 'Aluno' && matricula
            ? `mat-${matricula.slice(-4)}`
            : tipo === 'Público externo' && cpf
              ? `cpf-${cpf.replace(/\D/g, '').slice(-2)}`
              : tipo === 'Servidor'
                ? 'servidor-publico'
                : 'terceirizado-publico';

        store.registrarAuditoria(estado, {
          acao: 'ALEGACAO_PUBLICA_REGISTRADA',
          atorUid: 'solicitante-publico',
          atorEmail: atorMascarado,
          atorPerfil: 'publico',
          alvoTipo: 'item',
          alvoId: item.codigo,
          detalhes: `Nova alegação pública (${tipo}) recebida para ${item.codigo} (${item.nome}).`,
        });

        return { status: 201 as const, alegacao: nova };
      });

      if (resultado.status !== 201) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.status(201).json({
        alegacaoId: resultado.alegacao.id,
        itemId: resultado.alegacao.itemId,
        codigoItem: resultado.alegacao.codigoItem,
        temAlegacaoPendente: true,
      });
    })
  );

  app.get(
    '/api/itens',
    exigirAutenticacao,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const perfil = req.usuario!.perfil;
      const snapshot = await store.obterSnapshotAsync();
      const itens = snapshot.itens.map((item) =>
        projetarItemParaPerfil(item, perfil)
      );
      res.json({ itens });
    })
  );

  app.get(
    '/api/itens/pendencias-fotografia',
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const perfil = req.usuario!.perfil;
      const snapshot = await store.obterSnapshotAsync();
      const pendentes = snapshot.itens.filter(
        (item) => !validarFotoObrigatoriaServidor(item.fotoUrl, 'edicao').valido
      );
      res.json({
        totalAcervo: snapshot.itens.length,
        totalPendentes: pendentes.length,
        itens: pendentes.map((item) => projetarItemParaPerfil(item, perfil)),
      });
    })
  );

  app.post(
    '/api/itens',
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuario = req.usuario!;
      const body = req.body;

      const nome = sanitizarTexto(body.nome, 60);
      const descricao = sanitizarTexto(body.descricao, 200);
      const local = body.local as LocalAchado;
      const localOutro = sanitizarTexto(body.localOutro || '', 80);
      const sala = sanitizarTexto(body.sala || '', 30);
      const turno = body.turno as Turno;
      const dataAchado = sanitizarTexto(body.dataAchado || '', 10);
      const encontradoPor = sanitizarTexto(body.encontradoPor || '', 80);
      const encontradoPorTipo = body.encontradoPorTipo as TipoEncontradoPor;
      const encontradoPorMatriculaBruta = sanitizarTexto(
        body.encontradoPorMatricula || '',
        30
      );

      if (!nome) {
        res.status(400).json({ erro: 'Informe o nome do objeto.' });
        return;
      }
      if (!LOCAIS_OPCOES.includes(local)) {
        res
          .status(400)
          .json({ erro: 'Selecione o local onde o objeto foi encontrado.' });
        return;
      }
      if (local === 'Outro' && !localOutro) {
        res
          .status(400)
          .json({ erro: 'Digite onde o objeto foi encontrado.' });
        return;
      }
      if (!parseDataLocalISO(dataAchado)) {
        res.status(400).json({ erro: 'Informe uma data válida.' });
        return;
      }
      if (!TURNOS_OPCOES.includes(turno)) {
        res.status(400).json({ erro: 'Selecione o turno.' });
        return;
      }
      if (!VINCULOS_ENCONTRADO_POR.includes(encontradoPorTipo)) {
        res.status(400).json({
          erro: 'Selecione o vínculo de quem encontrou (Aluno, Servidor ou Terceirizado).',
        });
        return;
      }

      let encontradoPorMatricula: string | undefined;
      if (encontradoPorTipo === 'Aluno' && encontradoPorMatriculaBruta) {
        const matRes = validarMatricula(encontradoPorMatriculaBruta);
        if (!matRes.valido) {
          res.status(400).json({ erro: matRes.erro });
          return;
        }
        encontradoPorMatricula = matRes.matriculaLimpa;
      }

      const fotoRes = validarFotoObrigatoriaServidor(body.fotoUrl, 'cadastro');
      if (!fotoRes.valido || !fotoRes.url) {
        res.status(400).json({ erro: fotoRes.erro });
        return;
      }

      const novoItem = await store.executarExclusivo(async (estado) => {
        const { codigo, proximoNumero } = gerarProximoCodigoServidor(
          estado.itens,
          estado.contadorItens
        );
        const responsavel = sanitizarTexto(
          usuario.nome || obterIdentificadorConta(usuario),
          120
        );
        const novo: ItemAchadoServidor = {
          id: `item-${Date.now()}-${proximoNumero}`,
          codigo,
          nome,
          descricao,
          local,
          ...(local === 'Outro' && localOutro ? { localOutro } : {}),
          sala,
          turno,
          dataAchado,
          status: 'aguardando',
          fotoUrl: fotoRes.url,
          campus: CAMPUS_ID,
          ...(encontradoPor ? { encontradoPor } : {}),
          encontradoPorTipo,
          ...(encontradoPorMatricula ? { encontradoPorMatricula } : {}),
          registradoPor: responsavel,
          registradoPorUid: usuario.uid,
          criadoEm: new Date().toISOString(),
        };

        estado.itens.unshift(novo);
        estado.contadorItens = proximoNumero;

        store.registrarAuditoria(estado, {
          acao: 'ITEM_REGISTRADO',
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: 'item',
          alvoId: novo.codigo,
          detalhes: `Objeto "${novo.nome}" registrado no catálogo (${novo.local}).`,
        });

        return novo;
      });

      if (!novoItem.fotoUrl) {
        res.status(500).json({
          erro: 'Falha ao confirmar o armazenamento da fotografia do objeto.',
        });
        return;
      }

      res.status(201).json({
        item: projetarItemParaPerfil(novoItem, usuario.perfil),
      });
    })
  );

  app.post(
    '/api/itens/:id/devolver',
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuario = req.usuario!;
      const itemId = limparParametroId(req.params.id);
      const body = req.body;

      const donoTipo = body.donoTipo as TipoDono;
      const donoNome = sanitizarTexto(body.donoNome, 80);

      if (!VINCULOS_DONO.includes(donoTipo)) {
        res.status(400).json({
          erro: 'Selecione se o dono é Aluno, Servidor, Terceirizado ou Público externo.',
        });
        return;
      }
      if (!donoNome) {
        res.status(400).json({
          erro: 'Informe o nome completo de quem está retirando o objeto.',
        });
        return;
      }

      let donoMatricula: string | undefined;
      let donoCpf: string | undefined;
      let donoContato: string | undefined;

      if (donoTipo === 'Aluno') {
        const matRes = validarMatricula(body.donoMatricula);
        if (!matRes.valido) {
          res.status(400).json({ erro: matRes.erro });
          return;
        }
        donoMatricula = matRes.matriculaLimpa;
      } else if (donoTipo === 'Público externo') {
        const cpfRes = validarCpf(body.donoCpf);
        if (!cpfRes.valido) {
          res.status(400).json({ erro: cpfRes.erro });
          return;
        }
        donoCpf = cpfRes.cpfFormatado;

        const contatoRes = validarContatoExterno(body.donoContato);
        if (!contatoRes.valido) {
          res.status(400).json({ erro: contatoRes.erro });
          return;
        }
        donoContato = contatoRes.contatoLimpo;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404 as const, erro: 'Objeto não encontrado.' };
        }
        const alvo = estado.itens[idx];
        if (alvo.status === 'devolvido') {
          return {
            status: 409 as const,
            erro: 'Este objeto já foi devolvido e não pode ser alterado.',
          };
        }
        const fotoExistenteCheck = validarFotoObrigatoriaServidor(
          alvo.fotoUrl,
          'edicao'
        );
        if (!fotoExistenteCheck.valido) {
          return {
            status: 400 as const,
            erro: 'Este registro legado ainda não possui fotografia válida. Edite o objeto para anexar uma fotografia real antes de concluir a devolução.',
          };
        }

        const responsavel = sanitizarTexto(
          usuario.nome || obterIdentificadorConta(usuario),
          120
        );
        const agoraIso = new Date().toISOString();
        const atualizado: ItemAchadoServidor = {
          ...alvo,
          status: 'devolvido',
          donoTipo,
          donoNome,
          ...(donoMatricula ? { donoMatricula } : {}),
          ...(donoCpf ? { donoCpf } : {}),
          ...(donoContato ? { donoContato } : {}),
          devolvidoEm: agoraIso,
          devolvidoPor: responsavel,
          devolvidoPorUid: usuario.uid,
        };

        estado.itens[idx] = atualizado;

        for (const aleg of estado.alegacoes) {
          if (aleg.itemId === atualizado.id && aleg.situacao === 'pendente') {
            aleg.situacao = 'encerrada';
            aleg.analisadaPor = responsavel;
            aleg.analisadaEm = agoraIso;
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'ITEM_DEVOLVIDO',
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: 'item',
          alvoId: atualizado.codigo,
          detalhes: `Devolução registrada para ${atualizado.donoNome} (${atualizado.donoTipo}).`,
        });

        return { status: 200 as const, item: atualizado };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        item: projetarItemParaPerfil(resultado.item, usuario.perfil),
      });
    })
  );

  const manipularEdicaoItem = asyncHandler(
    async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }

      const usuarioAtual = req.usuario!;
      const itemId = limparParametroId(req.params.id);
      const body = req.body;
      const senhaAtual =
        typeof body.senhaAtual === 'string' ? body.senhaAtual : '';

      if (!itemId) {
        res.status(400).json({ erro: 'Identificador do objeto inválido.' });
        return;
      }
      if (!senhaAtual || senhaAtual.length > 128) {
        res.status(400).json({
          erro: 'Informe sua senha para confirmar as alterações.',
        });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404 as const, erro: 'Conta não encontrada.' };
        }

        const expCheck = verificarExpiracaoUsuarioServidor(conta);
        if (expCheck.bloqueado) {
          return {
            status: 403 as const,
            erro: expCheck.mensagem || 'Acesso bloqueado.',
          };
        }

        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404 as const, erro: 'Objeto não encontrado.' };
        }
        const alvo = estado.itens[idx];

        if (!podeEditarItemServidor(conta, alvo)) {
          return {
            status: 403 as const,
            erro: 'Apenas administradores ou quem registrou o objeto podem editá-lo.',
          };
        }

        if (!conta.senhaHash) {
          return {
            status: 400 as const,
            erro: 'Sua conta não possui senha configurada para confirmar alterações.',
          };
        }

        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          store.registrarAuditoria(estado, {
            acao: 'ITEM_EDICAO_SENHA_INVALIDA',
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: 'item',
            alvoId: alvo.codigo,
            detalhes: `Tentativa de edição do objeto "${alvo.nome}" (${alvo.codigo}) bloqueada por senha incorreta.`,
          });
          return {
            status: 400 as const,
            erro: 'SENHA INCORRETA. AS ALTERAÇÕES NÃO FORAM SALVAS.',
          };
        }

        const nome = sanitizarTexto(body.nome, 60);
        const descricao = sanitizarTexto(body.descricao, 200);
        const local = body.local as LocalAchado;
        const localOutro = sanitizarTexto(body.localOutro || '', 80);
        const sala = sanitizarTexto(body.sala || '', 30);
        const turno = body.turno as Turno;
        const dataAchado = sanitizarTexto(body.dataAchado || '', 10);
        const encontradoPor = sanitizarTexto(body.encontradoPor || '', 80);
        const encontradoPorTipo = body.encontradoPorTipo as TipoEncontradoPor;
        const manterEncontradoPorMatricula =
          body.manterEncontradoPorMatricula === true;
        const encontradoPorMatriculaBruta = sanitizarTexto(
          body.encontradoPorMatricula || '',
          30
        );
        const removerFoto = body.removerFoto === true;
        const enviouNovaFoto =
          typeof body.fotoUrl === 'string' && body.fotoUrl.trim() !== '';
        const atualizadoEmEsperado = sanitizarTexto(
          body.atualizadoEmEsperado || '',
          64
        );

        if (!nome) {
          return { status: 400 as const, erro: 'Informe o nome do objeto.' };
        }
        if (!LOCAIS_OPCOES.includes(local)) {
          return {
            status: 400 as const,
            erro: 'Selecione o local onde o objeto foi encontrado.',
          };
        }
        if (local === 'Outro' && !localOutro) {
          return {
            status: 400 as const,
            erro: 'Digite onde o objeto foi encontrado.',
          };
        }
        if (!parseDataLocalISO(dataAchado)) {
          return { status: 400 as const, erro: 'Informe uma data válida.' };
        }
        if (!TURNOS_OPCOES.includes(turno)) {
          return { status: 400 as const, erro: 'Selecione o turno.' };
        }
        if (!VINCULOS_ENCONTRADO_POR.includes(encontradoPorTipo)) {
          return {
            status: 400 as const,
            erro: 'Selecione o vínculo de quem encontrou (Aluno, Servidor ou Terceirizado).',
          };
        }

        if (
          !podeEditarDataAchadoServidor(conta.perfil) &&
          dataAchado !== alvo.dataAchado
        ) {
          return {
            status: 403 as const,
            erro: 'Somente administradores podem alterar a data do achado após o cadastro.',
          };
        }

        let matriculaNovaExplicitamente: string | undefined;
        if (
          encontradoPorTipo === 'Aluno' &&
          !manterEncontradoPorMatricula &&
          encontradoPorMatriculaBruta &&
          !encontradoPorMatriculaBruta.includes('•')
        ) {
          const matRes = validarMatricula(encontradoPorMatriculaBruta);
          if (!matRes.valido) {
            return {
              status: 400 as const,
              erro: matRes.erro || 'Use apenas números, de 5 a 15 dígitos.',
            };
          }
          matriculaNovaExplicitamente = matRes.matriculaLimpa;
        }

        if (removerFoto && !enviouNovaFoto) {
          return {
            status: 400 as const,
            erro: MENSAGEM_REMOCAO_FOTO_PROIBIDA_SERVIDOR,
          };
        }

        let novaFotoUrlValidada: string | undefined;
        if (enviouNovaFoto) {
          const fotoRes = validarFotoObrigatoriaServidor(body.fotoUrl, 'edicao');
          if (!fotoRes.valido || !fotoRes.url) {
            return {
              status: 400 as const,
              erro: fotoRes.erro || 'Formato de imagem inválido.',
            };
          }
          novaFotoUrlValidada = fotoRes.url;
        }

        const fotoCandidata = novaFotoUrlValidada ?? alvo.fotoUrl;
        const fotoObrigatoriaCheck = validarFotoObrigatoriaServidor(
          fotoCandidata,
          'edicao'
        );
        if (!fotoObrigatoriaCheck.valido || !fotoObrigatoriaCheck.url) {
          return {
            status: 400 as const,
            erro:
              fotoObrigatoriaCheck.erro ||
              'Todo objeto cadastrado no SIGAP deve possuir pelo menos uma fotografia válida.',
          };
        }

        const versaoAtual = obterVersaoConcorrenciaItemServidor(alvo);
        if (atualizadoEmEsperado && atualizadoEmEsperado !== versaoAtual) {
          return {
            status: 409 as const,
            erro: 'Este objeto foi modificado por outro usuário. Atualize os dados antes de salvar suas alterações.',
          };
        }

        let encontradoPorMatriculaFinal: string | undefined;
        if (encontradoPorTipo === 'Aluno') {
          if (
            manterEncontradoPorMatricula ||
            (body.encontradoPorMatricula === undefined &&
              alvo.encontradoPorTipo === 'Aluno') ||
            (encontradoPorMatriculaBruta.includes('•') &&
              conta.perfil === 'bolsista')
          ) {
            encontradoPorMatriculaFinal = alvo.encontradoPorMatricula;
          } else {
            encontradoPorMatriculaFinal = matriculaNovaExplicitamente;
          }
        }

        const fotoFinal = fotoObrigatoriaCheck.url;

        const agoraIso = new Date().toISOString();
        const responsavel = sanitizarTexto(
          conta.nome || obterIdentificadorConta(conta),
          120
        );

        const atualizadoSemMeta: ItemAchadoServidor = {
          ...alvo,
          nome,
          descricao,
          local,
          sala,
          turno,
          dataAchado,
          encontradoPorTipo,
        };

        if (local === 'Outro' && localOutro) {
          atualizadoSemMeta.localOutro = localOutro;
        } else {
          delete atualizadoSemMeta.localOutro;
        }

        if (encontradoPor) {
          atualizadoSemMeta.encontradoPor = encontradoPor;
        } else {
          delete atualizadoSemMeta.encontradoPor;
        }

        if (encontradoPorMatriculaFinal) {
          atualizadoSemMeta.encontradoPorMatricula = encontradoPorMatriculaFinal;
        } else {
          delete atualizadoSemMeta.encontradoPorMatricula;
        }

        if (fotoFinal) {
          atualizadoSemMeta.fotoUrl = fotoFinal;
        } else {
          delete atualizadoSemMeta.fotoUrl;
        }

        const alteracoes = calcularAlteracoesItemServidor(
          alvo,
          atualizadoSemMeta
        );
        if (alteracoes.length === 0) {
          return {
            status: 200 as const,
            item: alvo,
            alteracoes: [],
          };
        }

        const atualizado: ItemAchadoServidor = {
          ...atualizadoSemMeta,
          atualizadoEm: agoraIso,
          atualizadoPor: responsavel,
          atualizadoPorUid: conta.uid,
        };

        estado.itens[idx] = atualizado;

        if (alvo.nome !== atualizado.nome) {
          for (const aleg of estado.alegacoes) {
            if (aleg.itemId === atualizado.id && aleg.situacao === 'pendente') {
              aleg.nomeItem = atualizado.nome;
            }
          }
        }

        const resumoCampos = alteracoes.map((a) => a.rotulo).join(', ');
        store.registrarAuditoria(estado, {
          acao: 'ITEM_EDITADO',
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: 'item',
          alvoId: atualizado.codigo,
          detalhes: `Objeto "${atualizado.nome}" (${atualizado.codigo}) atualizado por ${responsavel}. Campos alterados: ${resumoCampos}.`,
          alteracoes,
        });

        return {
          status: 200 as const,
          item: atualizado,
          alteracoes,
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        ok: true,
        mensagem: 'OBJETO ATUALIZADO COM SUCESSO.',
        item: projetarItemParaPerfil(resultado.item, usuarioAtual.perfil),
        alteracoes:
          projetarAlteracoesHistoricoParaPerfil(
            resultado.alteracoes,
            usuarioAtual.perfil
          ) || [],
      });
    }
  );

  app.patch(
    '/api/itens/:id',
    exigirAutenticacao,
    limitadorEdicaoItem,
    manipularEdicaoItem
  );

  app.put(
    '/api/itens/:id',
    exigirAutenticacao,
    limitadorEdicaoItem,
    manipularEdicaoItem
  );

  app.get(
    '/api/itens/:id/historico',
    exigirAutenticacao,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const usuarioAtual = req.usuario!;
      const itemId = limparParametroId(req.params.id);
      if (!itemId) {
        res.status(400).json({ erro: 'Identificador do objeto inválido.' });
        return;
      }

      const snapshot = await store.obterSnapshotAsync();
      const alvo = snapshot.itens.find((i) => i.id === itemId);
      if (!alvo) {
        res.status(404).json({ erro: 'Objeto não encontrado.' });
        return;
      }

      if (!podeEditarItemServidor(usuarioAtual, alvo)) {
        res.status(403).json({
          erro: 'Você não tem permissão para consultar o histórico deste objeto.',
        });
        return;
      }

      const usuariosPorUid = new Map(
        snapshot.usuarios.map((u) => [u.uid, u])
      );
      const acoesVisiveis = new Set([
        'ITEM_EDITADO',
        'ITEM_REGISTRADO',
        'ITEM_DEVOLVIDO',
      ]);

      const eventosItem = await store.obterHistoricoItemAsync(alvo.codigo);
      const historico = eventosItem
        .filter((ev) => acoesVisiveis.has(ev.acao))
        .map((ev) => {
          const atorConta = usuariosPorUid.get(ev.atorUid);
          const atorIdentificador =
            usuarioAtual.perfil === 'superadmin' ||
            usuarioAtual.perfil === 'admin'
              ? ev.atorEmail
              : atorConta
                ? mascararIdentificadorUsuario(atorConta)
                : 'usuário autorizado';
          return {
            id: ev.id,
            criadoEm: ev.criadoEm,
            acao: ev.acao,
            ...(atorConta?.nome ? { atorNome: atorConta.nome } : {}),
            atorIdentificador,
            atorPerfil: ev.atorPerfil,
            codigoItem: ev.alvoId,
            detalhes: ev.detalhes,
            ...(ev.alteracoes
              ? {
                  alteracoes: projetarAlteracoesHistoricoParaPerfil(
                    ev.alteracoes,
                    usuarioAtual.perfil
                  ),
                }
              : {}),
          };
        });

      res.json({ historico });
    })
  );

  app.delete(
    '/api/itens/:id',
    exigirAutenticacao,
    limitadorExclusaoItem,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuarioAtual = req.usuario!;
      const itemId = limparParametroId(req.params.id);
      const senhaAtual =
        typeof req.body.senhaAtual === 'string' ? req.body.senhaAtual : '';

      if (!itemId) {
        res.status(400).json({ erro: 'Identificador do objeto inválido.' });
        return;
      }
      if (!senhaAtual || senhaAtual.length > 128) {
        res.status(400).json({
          erro: 'Informe a senha do seu perfil para confirmar a exclusão do objeto.',
        });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404 as const, erro: 'Objeto não encontrado.' };
        }
        const alvo = estado.itens[idx];

        const conta = estado.usuarios.find(
          (u) => u.uid === usuarioAtual.uid && !u.arquivado
        );
        if (!conta) {
          return { status: 404 as const, erro: 'Conta não encontrada.' };
        }

        const podeExcluir =
          conta.perfil === 'superadmin' ||
          conta.perfil === 'admin' ||
          (Boolean(alvo.registradoPorUid) &&
            alvo.registradoPorUid === conta.uid);
        if (!podeExcluir) {
          return {
            status: 403 as const,
            erro: 'Apenas administradores ou quem registrou o objeto podem excluí-lo do acervo.',
          };
        }

        if (!conta.senhaHash) {
          return {
            status: 400 as const,
            erro: 'Sua conta não possui senha configurada para confirmar exclusões.',
          };
        }

        const senhaConfere = await verificarHashSenhaServidor(
          senhaAtual,
          conta.senhaHash
        );
        if (!senhaConfere) {
          store.registrarAuditoria(estado, {
            acao: 'ITEM_EXCLUSAO_SENHA_INVALIDA',
            atorUid: conta.uid,
            atorEmail: obterIdentificadorConta(conta),
            atorPerfil: conta.perfil,
            alvoTipo: 'item',
            alvoId: alvo.codigo,
            detalhes: `Tentativa de exclusão do objeto "${alvo.nome}" bloqueada por senha incorreta.`,
          });
          return {
            status: 400 as const,
            erro: 'A senha do perfil informada está incorreta.',
          };
        }

        estado.itens.splice(idx, 1);

        const agoraExclusaoIso = new Date().toISOString();
        const responsavelExclusao = sanitizarTexto(
          conta.nome || obterIdentificadorConta(conta),
          120
        );
        for (const aleg of estado.alegacoes) {
          if (aleg.itemId === alvo.id && aleg.situacao === 'pendente') {
            aleg.situacao = 'encerrada';
            aleg.analisadaPor = responsavelExclusao;
            aleg.analisadaEm = agoraExclusaoIso;
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'ITEM_EXCLUIDO',
          atorUid: conta.uid,
          atorEmail: obterIdentificadorConta(conta),
          atorPerfil: conta.perfil,
          alvoTipo: 'item',
          alvoId: alvo.codigo,
          detalhes: `Objeto "${alvo.nome}" (${alvo.codigo}) excluído do acervo mediante confirmação de senha do perfil.`,
        });

        return {
          status: 200 as const,
          id: alvo.id,
          codigo: alvo.codigo,
          nome: alvo.nome,
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        ok: true,
        id: resultado.id,
        codigo: resultado.codigo,
        nome: resultado.nome,
      });
    })
  );

  app.post(
    '/api/auditoria/exportacao',
    exigirAutenticacao,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const usuario = req.usuario!;
      const formato = sanitizarTexto(req.body.formato, 16).toUpperCase();
      if (!FORMATOS_EXPORTACAO_PERMITIDOS.has(formato)) {
        res.status(400).json({ erro: 'Formato de exportação inválido.' });
        return;
      }
      const quantidadeBruta = Number(req.body.quantidadeItens);
      const quantidade =
        Number.isFinite(quantidadeBruta) && quantidadeBruta >= 0
          ? Math.min(10000, Math.floor(quantidadeBruta))
          : 0;

      await store.executarExclusivo(async (estado) => {
        store.registrarAuditoria(estado, {
          acao: 'EXPORTACAO_RELATORIO',
          atorUid: usuario.uid,
          atorEmail: obterIdentificadorConta(usuario),
          atorPerfil: usuario.perfil,
          alvoTipo: 'relatorio',
          alvoId: formato,
          detalhes: `Exportação no formato ${formato} com ${quantidade} registro(s).`,
        });
      });

      res.json({ ok: true });
    })
  );

  // ==================== ADMINISTRAÇÃO & AUDITORIA ====================

  app.get(
    '/api/usuarios',
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req: RequisicaoAutenticada, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const lista = snapshot.usuarios
        .filter((u) => !u.arquivado)
        .map(serializarUsuarioAdmin)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      res.json({ usuarios: lista });
    })
  );

  app.post(
    '/api/usuarios',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const ator = req.usuario!;
      const body = req.body;

      const nome = sanitizarTexto(body.nome, 80);
      const funcao = sanitizarTexto(body.funcao ?? '', 80);
      const perfil = body.perfil as PerfilUsuario;
      const senha = typeof body.senha === 'string' ? body.senha : '';

      if (!nome) {
        res.status(400).json({ erro: 'Informe o nome completo do usuário.' });
        return;
      }
      if (perfil !== 'admin' && perfil !== 'bolsista') {
        res.status(400).json({ erro: 'Perfil solicitado inválido.' });
        return;
      }
      if (!podeCriarPerfilServidor(ator.perfil, perfil)) {
        res.status(403).json({
          erro: 'Apenas o Administrador Geral pode cadastrar novos administradores.',
        });
        return;
      }

      let matriculaLimpa: string | undefined;
      let cpfFormatado: string | undefined;
      let acessoValidoAte: string | null = null;

      if (perfil === 'admin') {
        const matRes = validarMatricula(body.matricula);
        if (!matRes.valido) {
          res.status(400).json({
            erro:
              matRes.erro ||
              'Informe a matrícula de servidor (5 a 15 dígitos numéricos).',
          });
          return;
        }
        matriculaLimpa = matRes.matriculaLimpa;
      } else {
        const cpfRes = validarCpf(body.cpf);
        if (!cpfRes.valido) {
          res.status(400).json({
            erro: cpfRes.erro || 'Informe um CPF válido com 11 dígitos.',
          });
          return;
        }
        cpfFormatado = cpfRes.cpfFormatado;

        const dataLimpa = sanitizarTexto(body.acessoValidoAte || '', 10);
        if (!parseDataLocalISO(dataLimpa)) {
          res.status(400).json({
            erro: 'Informe uma data válida em "Acesso válido até" para o bolsista.',
          });
          return;
        }
        if (dataLimpa < obterDataHojeISO()) {
          res.status(400).json({
            erro: 'A data de validade do bolsista não pode ser anterior a hoje.',
          });
          return;
        }
        acessoValidoAte = dataLimpa;
      }

      if (senha.length > 0) {
        const forca = validarForcaSenha(senha);
        if (!forca.valido) {
          res.status(400).json({ erro: forca.erro });
          return;
        }
      }

      const digitoChave =
        perfil === 'admin'
          ? matriculaLimpa!
          : cpfFormatado!.replace(/\D/g, '');

      const resultado = await store.executarExclusivo(async (estado) => {
        const duplicado = estado.usuarios.some(
          (u) =>
            !u.arquivado &&
            ((u.matricula || '') === digitoChave ||
              (u.cpf || '').replace(/\D/g, '') === digitoChave)
        );
        if (duplicado) {
          return {
            status: 409 as const,
            erro:
              perfil === 'admin'
                ? 'Já existe um usuário cadastrado com esta matrícula.'
                : 'Já existe um usuário cadastrado com este CPF.',
          };
        }

        const agoraIso = new Date().toISOString();
        const uid = `usr-${gerarTokenAleatorioHex(8)}`;
        const senhaHash = senha ? await gerarHashSenhaServidor(senha) : '';
        const identificador =
          perfil === 'admin' ? matriculaLimpa! : cpfFormatado!;
        const novo: UsuarioArmazenado = {
          id:
            perfil === 'admin'
              ? `matricula-${matriculaLimpa!}`
              : `cpf-${digitoChave}`,
          uid,
          nome,
          ...(funcao ? { funcao } : {}),
          email: '',
          ...(matriculaLimpa ? { matricula: matriculaLimpa } : {}),
          ...(cpfFormatado ? { cpf: cpfFormatado } : {}),
          identificadorLogin: identificador,
          perfil,
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte,
          criadoPor: obterIdentificadorConta(ator),
          criadoEm: agoraIso,
          atualizadoEm: agoraIso,
          senhaHash,
        };
        estado.usuarios.push(novo);

        let activationToken: string | undefined;
        if (!senhaHash) {
          activationToken = gerarTokenAleatorioHex(24);
          estado.resetTokens.push({
            tokenHash: hashSha256Hex(activationToken),
            uid: novo.uid,
            email: identificador,
            tipo: 'ativacao',
            expiraEm: Date.now() + DURACAO_ATIVACAO_MS,
            usado: false,
          });
        }

        store.registrarAuditoria(estado, {
          acao: 'USUARIO_CADASTRADO',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: novo.uid,
          detalhes: `Conta ${novo.perfil} criada (${identificador})${
            activationToken ? ' (link de ativação gerado)' : ''
          }.`,
        });

        return {
          status: 201 as const,
          usuario: serializarUsuarioAdmin(novo),
          activationToken,
        };
      });

      if (resultado.status !== 201) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.status(201).json({
        usuario: resultado.usuario,
        ...(resultado.activationToken
          ? { activationToken: resultado.activationToken }
          : {}),
      });
    })
  );

  app.post(
    '/api/usuarios/:id/gerar-link-redefinicao',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = limparParametroId(req.params.id);

      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404 as const, erro: 'Usuário não encontrado.' };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403 as const,
            erro: 'Você não tem permissão para gerar link para este usuário.',
          };
        }

        const tokenBruto = gerarTokenAleatorioHex(24);
        const agoraMs = Date.now();
        estado.resetTokens = estado.resetTokens.filter(
          (t) => !t.usado && t.expiraEm > agoraMs && t.uid !== alvo.uid
        );
        const identAlvo = obterIdentificadorConta(alvo);
        estado.resetTokens.push({
          tokenHash: hashSha256Hex(tokenBruto),
          uid: alvo.uid,
          email: identAlvo,
          tipo: 'redefinicao',
          expiraEm: agoraMs + DURACAO_RESET_MS * 2,
          usado: false,
        });

        store.registrarAuditoria(estado, {
          acao: 'LINK_REDEFINICAO_GERADO',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Link temporário de definição/redefinição de senha gerado para ${identAlvo}.`,
        });

        return { status: 200 as const, resetToken: tokenBruto };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ resetToken: resultado.resetToken });
    })
  );

  app.patch(
    '/api/usuarios/:id/validade',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const ator = req.usuario!;
      const alvoId = limparParametroId(req.params.id);
      const novaDataISO = sanitizarTexto(req.body.acessoValidoAte || '', 10);
      const aprovar = req.body.aprovar === true;

      if (!parseDataLocalISO(novaDataISO)) {
        res.status(400).json({ erro: 'Informe uma data válida.' });
        return;
      }
      if (novaDataISO < obterDataHojeISO()) {
        res.status(400).json({
          erro: 'A data de validade do bolsista não pode ser anterior a hoje.',
        });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404 as const, erro: 'Usuário não encontrado.' };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403 as const,
            erro: 'Você não tem permissão para alterar este usuário.',
          };
        }
        if (alvo.perfil !== 'bolsista') {
          return {
            status: 400 as const,
            erro: 'Somente bolsistas possuem data de validade.',
          };
        }

        alvo.acessoValidoAte = novaDataISO;
        if (aprovar) {
          alvo.ativo = true;
          alvo.pendenteAprovacao = false;
        }
        alvo.atualizadoEm = new Date().toISOString();

        store.registrarAuditoria(estado, {
          acao: aprovar
            ? 'BOLSISTA_APROVADO_VALIDADE'
            : 'VALIDADE_BOLSISTA_ATUALIZADA',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Validade de ${obterIdentificadorConta(alvo)} definida até ${novaDataISO}${
            aprovar ? ' (acesso aprovado e ativado)' : ''
          }.`,
        });

        return {
          status: 200 as const,
          usuario: serializarUsuarioAdmin(alvo),
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ usuario: resultado.usuario });
    })
  );

  app.patch(
    '/api/usuarios/:id/ativo',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body) || typeof req.body.ativo !== 'boolean') {
        res.status(400).json({ erro: 'Informe o estado booleano "ativo".' });
        return;
      }
      const ator = req.usuario!;
      const alvoId = limparParametroId(req.params.id);
      const ativo = req.body.ativo;

      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404 as const, erro: 'Usuário não encontrado.' };
        }
        if (alvo.uid === ator.uid) {
          return {
            status: 403 as const,
            erro: 'Você não pode alterar o estado da própria conta.',
          };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403 as const,
            erro: 'Este usuário não pode ser alterado.',
          };
        }

        if (ativo && alvo.perfil === 'bolsista') {
          if (
            !alvo.acessoValidoAte ||
            !parseDataLocalISO(alvo.acessoValidoAte) ||
            alvo.acessoValidoAte < obterDataHojeISO()
          ) {
            return {
              status: 400 as const,
              erro: 'Defina uma data de validade vigente para ativar este bolsista.',
            };
          }
        }

        alvo.ativo = ativo;
        if (ativo) {
          alvo.pendenteAprovacao = false;
        } else {
          for (const s of estado.sessoes) {
            if (s.uid === alvo.uid) s.revogada = true;
          }
        }
        alvo.atualizadoEm = new Date().toISOString();

        store.registrarAuditoria(estado, {
          acao: ativo ? 'USUARIO_ATIVADO' : 'USUARIO_DESATIVADO',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Conta ${obterIdentificadorConta(alvo)} ${
            ativo ? 'ativada/aprovada' : 'desativada com revogação de sessões'
          }.`,
        });

        return {
          status: 200 as const,
          usuario: serializarUsuarioAdmin(alvo),
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ usuario: resultado.usuario });
    })
  );

  app.delete(
    '/api/usuarios/:id',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = limparParametroId(req.params.id);

      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.usuarios.find(
          (u) => !u.arquivado && (u.id === alvoId || u.uid === alvoId)
        );
        if (!alvo) {
          return { status: 404 as const, erro: 'Usuário não encontrado.' };
        }
        if (alvo.uid === ator.uid) {
          return {
            status: 403 as const,
            erro: 'Você não pode arquivar a própria conta.',
          };
        }
        if (!podeGerenciarUsuarioServidor(ator.perfil, alvo.perfil)) {
          return {
            status: 403 as const,
            erro: 'Este usuário não pode ser arquivado.',
          };
        }

        const agoraIso = new Date().toISOString();
        alvo.arquivado = true;
        alvo.ativo = false;
        alvo.arquivadoEm = agoraIso;
        alvo.arquivadoPor = obterIdentificadorConta(ator);
        alvo.atualizadoEm = agoraIso;

        for (const s of estado.sessoes) {
          if (s.uid === alvo.uid) s.revogada = true;
        }
        for (const t of estado.resetTokens) {
          if (t.uid === alvo.uid) t.usado = true;
        }

        store.registrarAuditoria(estado, {
          acao: 'USUARIO_ARQUIVADO',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Conta ${obterIdentificadorConta(alvo)} arquivada com preservação do histórico de registros.`,
        });

        return { status: 200 as const };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ ok: true });
    })
  );

  app.get(
    '/api/auditoria',
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req: RequisicaoAutenticada, res) => {
      const snapshot = await store.obterSnapshotAsync();
      res.json({ eventos: snapshot.auditLogs.slice(0, 200) });
    })
  );

  // ==================== ALEGAÇÕES DE POSSE (ADMINISTRAÇÃO) ====================

  app.get(
    '/api/alegacoes',
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req: RequisicaoAutenticada, res) => {
      const snapshot = await store.obterSnapshotAsync();
      const lista = [...(snapshot.alegacoes || [])]
        .sort((a, b) =>
          String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
        )
        .slice(0, 200);
      res.json({ alegacoes: lista });
    })
  );

  app.post(
    '/api/alegacoes/:id/aprovar',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alegacaoId = limparParametroId(req.params.id);
      if (!alegacaoId) {
        res.status(400).json({ erro: 'Identificador da alegação inválido.' });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const aleg = estado.alegacoes.find((a) => a.id === alegacaoId);
        if (!aleg) {
          return { status: 404 as const, erro: 'Alegação não encontrada.' };
        }
        if (aleg.situacao !== 'pendente') {
          return {
            status: 409 as const,
            erro: 'Esta alegação já foi analisada anteriormente.',
          };
        }

        const idxItem = estado.itens.findIndex((i) => i.id === aleg.itemId);
        if (idxItem === -1) {
          return {
            status: 404 as const,
            erro: 'O objeto vinculado a esta alegação não existe mais.',
          };
        }
        const alvo = estado.itens[idxItem];
        if (alvo.status === 'devolvido') {
          return {
            status: 409 as const,
            erro: 'Este objeto já foi devolvido anteriormente.',
          };
        }
        const fotoExistenteCheck = validarFotoObrigatoriaServidor(
          alvo.fotoUrl,
          'edicao'
        );
        if (!fotoExistenteCheck.valido) {
          return {
            status: 400 as const,
            erro: 'Este registro legado ainda não possui fotografia válida. Edite o objeto para anexar uma fotografia real antes de aprovar a devolução.',
          };
        }

        const agoraIso = new Date().toISOString();
        const responsavel =
          sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) ||
          'Administrador SIGAP';

        const tipoDonoAleg: TipoDono =
          aleg.tipo && VINCULOS_DONO.includes(aleg.tipo) ? aleg.tipo : 'Aluno';

        const itemAtualizado: ItemAchadoServidor = {
          ...alvo,
          status: 'devolvido',
          donoTipo: tipoDonoAleg,
          donoNome: sanitizarTexto(aleg.nome, 80),
          ...(tipoDonoAleg === 'Aluno' && aleg.matricula
            ? { donoMatricula: aleg.matricula }
            : {}),
          ...(tipoDonoAleg === 'Público externo' && aleg.cpf
            ? { donoCpf: aleg.cpf }
            : {}),
          ...(tipoDonoAleg === 'Público externo' && aleg.contato
            ? { donoContato: aleg.contato }
            : {}),
          devolvidoEm: agoraIso,
          devolvidoPor: responsavel,
          devolvidoPorUid: ator.uid,
        };
        estado.itens[idxItem] = itemAtualizado;

        aleg.situacao = 'aprovada';
        aleg.analisadaPor = responsavel;
        aleg.analisadaEm = agoraIso;

        for (const outra of estado.alegacoes) {
          if (
            outra.itemId === aleg.itemId &&
            outra.id !== aleg.id &&
            outra.situacao === 'pendente'
          ) {
            outra.situacao = 'encerrada';
            outra.analisadaPor = responsavel;
            outra.analisadaEm = agoraIso;
          }
        }

        store.registrarAuditoria(estado, {
          acao: 'ALEGACAO_APROVADA',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'item',
          alvoId: itemAtualizado.codigo,
          detalhes: `Alegação de ${aleg.nome} (${tipoDonoAleg}) aprovada; objeto ${itemAtualizado.codigo} devolvido.`,
        });

        return {
          status: 200 as const,
          alegacao: aleg,
          alegacoes: [...estado.alegacoes]
            .sort((a, b) =>
              String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
            )
            .slice(0, 200),
          item: projetarItemParaPerfil(itemAtualizado, ator.perfil),
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        alegacao: resultado.alegacao,
        alegacoes: resultado.alegacoes,
        item: resultado.item,
      });
    })
  );

  app.post(
    '/api/alegacoes/:id/recusar',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const ator = req.usuario!;
      const alegacaoId = limparParametroId(req.params.id);
      if (!alegacaoId) {
        res.status(400).json({ erro: 'Identificador da alegação inválido.' });
        return;
      }

      const motivoLimpo = sanitizarTexto(req.body.motivoRecusa, 200);
      if (motivoLimpo.length < 3) {
        res.status(400).json({
          erro: 'Informe um motivo curto para a recusa (mínimo 3 caracteres).',
        });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const aleg = estado.alegacoes.find((a) => a.id === alegacaoId);
        if (!aleg) {
          return { status: 404 as const, erro: 'Alegação não encontrada.' };
        }
        if (aleg.situacao !== 'pendente') {
          return {
            status: 409 as const,
            erro: 'Esta alegação já foi analisada anteriormente.',
          };
        }

        const agoraIso = new Date().toISOString();
        const responsavel =
          sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) ||
          'Administrador SIGAP';

        aleg.situacao = 'recusada';
        aleg.motivoRecusa = motivoLimpo;
        aleg.analisadaPor = responsavel;
        aleg.analisadaEm = agoraIso;

        store.registrarAuditoria(estado, {
          acao: 'ALEGACAO_RECUSADA',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'item',
          alvoId: aleg.codigoItem,
          detalhes: `Alegação de ${aleg.nome} para ${aleg.codigoItem} recusada (${motivoLimpo}).`,
        });

        return {
          status: 200 as const,
          alegacao: aleg,
          alegacoes: [...estado.alegacoes]
            .sort((a, b) =>
              String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
            )
            .slice(0, 200),
        };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        alegacao: resultado.alegacao,
        alegacoes: resultado.alegacoes,
      });
    })
  );

  // ==================== CANAL DO TITULAR (LGPD) ====================

  app.post(
    '/api/lgpd/solicitacoes',
    limitadorAuth,
    asyncHandler(async (req, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }

      const nome = sanitizarTexto(req.body.nome, 80);
      const emailCheck = validarEmail(req.body.emailContato);
      const identificadorOpcional = sanitizarTexto(
        req.body.identificadorOpcional || '',
        40
      );
      const tipoDireito = sanitizarTexto(
        req.body.tipoDireito,
        40
      ) as TipoDireitoLgpdServidor;
      const detalhes = sanitizarTexto(req.body.detalhes, 1000);

      if (!nome) {
        res.status(400).json({ erro: 'Informe seu nome completo.' });
        return;
      }
      if (!emailCheck.valido) {
        res.status(400).json({
          erro: emailCheck.erro || 'Informe um e-mail válido para resposta.',
        });
        return;
      }
      if (!TIPOS_DIREITO_LGPD_VALIDOS.has(tipoDireito)) {
        res.status(400).json({
          erro: 'Selecione o tipo de solicitação referente aos seus dados.',
        });
        return;
      }
      if (!detalhes || detalhes.length < 10) {
        res.status(400).json({
          erro: 'Descreva sua solicitação com pelo menos 10 caracteres.',
        });
        return;
      }

      const criada = await store.executarExclusivo(async (estado) => {
        const proximoNumero = (estado.contadorLgpd || 0) + 1;
        estado.contadorLgpd = proximoNumero;
        const ano = new Date().getFullYear();
        const protocolo = `LGPD-${ano}-${String(proximoNumero).padStart(4, '0')}`;
        const agoraIso = new Date().toISOString();

        const registro: SolicitacaoLgpdServidor = {
          id: `lgpd-${Date.now()}-${proximoNumero}`,
          protocolo,
          nome,
          emailContato: emailCheck.emailNormalizado,
          ...(identificadorOpcional ? { identificadorOpcional } : {}),
          tipoDireito,
          detalhes,
          status: 'pendente',
          criadoEm: agoraIso,
          atualizadoEm: agoraIso,
        };

        estado.lgpdRequests.unshift(registro);

        store.registrarAuditoria(estado, {
          acao: 'SOLICITACAO_TITULAR_LGPD',
          atorUid: 'titular',
          atorEmail: emailCheck.emailNormalizado,
          atorPerfil: 'titular',
          alvoTipo: 'lgpd',
          alvoId: protocolo,
          detalhes: `Pedido de titular (${tipoDireito}) registrado sob protocolo ${protocolo}.`,
        });

        return registro;
      });

      res.status(201).json({
        protocolo: criada.protocolo,
        criadoEm: criada.criadoEm,
        mensagem: `Solicitação registrada sob o protocolo ${criada.protocolo}. A equipe da SEAC / COAPAC responderá para ${criada.emailContato}.`,
      });
    })
  );

  app.get(
    '/api/lgpd/solicitacoes',
    exigirAutenticacao,
    exigirAdmin,
    asyncHandler(async (_req: RequisicaoAutenticada, res) => {
      const snapshot = await store.obterSnapshotAsync();
      res.json({ solicitacoes: snapshot.lgpdRequests || [] });
    })
  );

  app.patch(
    '/api/lgpd/solicitacoes/:id',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const ator = req.usuario!;
      const alvoId = limparParametroId(req.params.id);
      const novoStatus = sanitizarTexto(
        req.body.status,
        24
      ) as StatusSolicitacaoLgpdServidor;
      const observacaoResposta = sanitizarTexto(
        req.body.observacaoResposta || '',
        400
      );

      if (!STATUS_LGPD_VALIDOS.has(novoStatus)) {
        res.status(400).json({ erro: 'Situação da solicitação inválida.' });
        return;
      }

      const resultado = await store.executarExclusivo(async (estado) => {
        const alvo = estado.lgpdRequests.find(
          (s) => s.id === alvoId || s.protocolo === alvoId
        );
        if (!alvo) {
          return { status: 404 as const, erro: 'Solicitação não encontrada.' };
        }

        alvo.status = novoStatus;
        if (observacaoResposta) {
          alvo.observacaoResposta = observacaoResposta;
        }
        alvo.respondidoPor = sanitizarTexto(
          ator.nome || obterIdentificadorConta(ator),
          120
        );
        alvo.atualizadoEm = new Date().toISOString();

        store.registrarAuditoria(estado, {
          acao: 'SOLICITACAO_TITULAR_ATUALIZADA',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'lgpd',
          alvoId: alvo.protocolo,
          detalhes: `Solicitação ${alvo.protocolo} atualizada para "${novoStatus}".`,
        });

        return { status: 200 as const, solicitacao: alvo };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ solicitacao: resultado.solicitacao });
    })
  );

  // ==================== INSTAGRAM (CENTRAL DE POSTS MANUAL) ====================

  app.post(
    '/api/instagram/gerar-textos',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      if (!ehObjetoJson(req.body)) {
        res.status(400).json({ erro: 'Corpo da requisição inválido.' });
        return;
      }
      const body = req.body;
      const modoResumo = body.modo === 'resumo_semanal';
      const variacao =
        typeof body.variacao === 'number' && Number.isFinite(body.variacao)
          ? Math.max(0, Math.floor(body.variacao))
          : 0;

      const snapshot = await store.obterSnapshotAsync();

      if (modoResumo) {
        const selecionados = selecionarItensResumoSemanal(snapshot.itens);
        if (selecionados.length === 0) {
          res.status(409).json({
            erro: 'Nenhum objeto aguardando retirada está disponível para o resumo semanal.',
          });
          return;
        }
        const slides = selecionados.map((it) =>
          construirSlideSeguro(it, { incluirFoto: true })
        );
        const kit = await gerarKitTextosInstagram({
          slidesResumo: slides,
          variacao,
        });

        for (const it of selecionados) {
          const textos = [
            ...Object.values(kit.legendas),
            kit.hashtags,
            kit.textoStory,
            kit.altText,
          ].join('\n');
          if (textoContemPiiProibida(textos, it)) {
            res.status(400).json({
              erro: 'Conteúdo bloqueado por conter dados pessoais proibidos.',
            });
            return;
          }
        }

        res.json({ kit, totalItens: slides.length });
        return;
      }

      const itemId = sanitizarTexto(body.itemId, 120);
      if (!itemId) {
        res.status(400).json({ erro: 'Informe o identificador do objeto.' });
        return;
      }

      const item = snapshot.itens.find((i) => i.id === itemId);
      if (!item) {
        res.status(404).json({ erro: 'Objeto não encontrado.' });
        return;
      }
      if (item.status !== 'aguardando') {
        res.status(409).json({
          erro: 'Este objeto já foi devolvido e não pode gerar material para o Instagram.',
        });
        return;
      }

      const docPessoal =
        typeof body.documentoPessoal === 'boolean'
          ? body.documentoPessoal
          : undefined;
      const incluirFoto =
        typeof body.incluirFoto === 'boolean' ? body.incluirFoto : true;
      const temFotoInformada =
        typeof body.temFoto === 'boolean'
          ? body.temFoto
          : Boolean(item.fotoUrl && incluirFoto);
      const formato =
        body.formato === 'feed'
          ? ('feed' as const)
          : body.formato === 'quadrado'
            ? ('quadrado' as const)
            : body.formato === 'story'
              ? ('story' as const)
              : body.formato === 'paisagem'
                ? ('paisagem' as const)
                : undefined;
      const tema =
        body.tema === 'claro'
          ? ('claro' as const)
          : body.tema === 'escuro'
            ? ('escuro' as const)
            : undefined;

      const slideBase = construirSlideSeguro(item, {
        documentoPessoal: docPessoal,
        incluirFoto: temFotoInformada,
      });
      const slide = tema ? { ...slideBase, tema } : slideBase;

      const kit = await gerarKitTextosInstagram({
        slide,
        temFoto: !slide.documentoPessoal && temFotoInformada,
        variacao,
        formato,
      });

      const combinado = [
        ...Object.values(kit.legendas),
        kit.hashtags,
        kit.textoStory,
        kit.altText,
      ].join('\n');
      if (textoContemPiiProibida(combinado, item)) {
        res.status(400).json({
          erro: 'Conteúdo bloqueado por conter dados pessoais proibidos.',
        });
        return;
      }

      res.json({ kit });
    })
  );

  app.post(
    '/api/instagram/itens/:itemId/baixado',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    asyncHandler(async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const itemId = limparParametroId(req.params.itemId);
      if (!itemId) {
        res.status(400).json({ erro: 'Identificador do objeto inválido.' });
        return;
      }

      const responsavel =
        sanitizarTexto(ator.nome || obterIdentificadorConta(ator), 120) ||
        'Administrador SIGAP';

      const resultado = await store.executarExclusivo(async (estado) => {
        const idx = estado.itens.findIndex((i) => i.id === itemId);
        if (idx === -1) {
          return { status: 404 as const, erro: 'Objeto não encontrado.' };
        }
        const atual = estado.itens[idx];
        if (atual.status !== 'aguardando') {
          return {
            status: 409 as const,
            erro: 'Objetos já devolvidos não podem registrar download de postagem.',
          };
        }
        const fotoExistenteCheck = validarFotoObrigatoriaServidor(
          atual.fotoUrl,
          'edicao'
        );
        if (!fotoExistenteCheck.valido) {
          return {
            status: 400 as const,
            erro: 'Este registro legado ainda não possui fotografia válida. Anexe uma fotografia real na edição do objeto antes de concluir esta operação.',
          };
        }

        const agoraIso = new Date().toISOString();
        const atualizado: ItemAchadoServidor = {
          ...atual,
          baixadoEm: agoraIso,
          baixadoPor: responsavel,
        };
        estado.itens[idx] = atualizado;

        store.registrarAuditoria(estado, {
          acao: 'INSTAGRAM_POST_BAIXADO',
          atorUid: ator.uid,
          atorEmail: obterIdentificadorConta(ator),
          atorPerfil: ator.perfil,
          alvoTipo: 'item',
          alvoId: atualizado.codigo,
          detalhes: `Material de post para o Instagram (${atualizado.codigo}) baixado por ${responsavel}.`,
        });

        return { status: 200 as const, item: atualizado };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({
        item: projetarItemParaPerfil(resultado.item, ator.perfil),
      });
    })
  );

  // Qualquer rota /api não mapeada retorna 404 JSON explícito
  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Endpoint não encontrado.' });
  });

  // Middleware centralizado de erro para evitar vazamento de stack traces ou rejeições não tratadas
  app.use(
    (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
      if (res.headersSent) return;
      if (err instanceof ErroBancoSigap) {
        res.status(err.status).json({ erro: err.message });
        return;
      }
      if (err instanceof URIError) {
        res.status(400).json({ erro: 'Parâmetro de URL inválido.' });
        return;
      }
      res.status(500).json({ erro: 'Erro interno inesperado no servidor.' });
    }
  );

  return { app, store };
}
