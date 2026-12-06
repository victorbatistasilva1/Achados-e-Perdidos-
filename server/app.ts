import express, { type NextFunction, type Request, type Response } from 'express';
import {
  compararHashConstante,
  gerarHashSenhaServidor,
  gerarTokenAleatorioHex,
  hashSha256Hex,
} from './crypto.ts';
import { criarRateLimiter } from './rateLimit.ts';
import {
  StoreSigap,
  type UsuarioArmazenado,
} from './store.ts';
import {
  CAMPUS_ID,
  LOCAIS_OPCOES,
  TURNOS_OPCOES,
  VINCULOS_DONO,
  VINCULOS_ENCONTRADO_POR,
  mascararContato,
  normalizarEmail,
  obterDataHojeISO,
  parseDataLocalISO,
  podeCriarPerfilServidor,
  podeGerenciarUsuarioServidor,
  projetarItemParaPerfil,
  sanitizarFotoUrlServidor,
  sanitizarTexto,
  validarContatoExterno,
  validarCpf,
  validarEmail,
  validarForcaSenha,
  validarMatricula,
  verificarExpiracaoUsuarioServidor,
  type ItemAchadoServidor,
  type LocalAchado,
  type PerfilUsuario,
  type TipoDono,
  type TipoEncontradoPor,
  type Turno,
} from './validation.ts';

const DURACAO_SESSAO_MS = 12 * 60 * 60 * 1000; // 12 horas
const DURACAO_RESET_MS = 60 * 60 * 1000; // 1 hora
const DURACAO_ATIVACAO_MS = 24 * 60 * 60 * 1000; // 24 horas

export interface OpcoesAppSigap {
  storePath?: string;
  nodeEnv?: string;
  maxAuthTentativas?: number;
}

interface RequisicaoAutenticada extends Request {
  usuario?: UsuarioArmazenado;
  tokenHashSessao?: string;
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

function serializarSessao(usuario: UsuarioArmazenado) {
  return {
    uid: usuario.uid,
    nome: usuario.nome,
    email: usuario.email,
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
    email: usuario.email,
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
  const email = normalizarEmail(process.env.SIGAP_SUPERADMIN_EMAIL || '');
  const senha = process.env.SIGAP_SUPERADMIN_PASSWORD || '';
  return Boolean(email && senha.length >= 8);
}

function origemPermitida(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin) return true;

  const configuradas = (process.env.APP_ALLOWED_ORIGIN || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  if (configuradas.includes(origin)) {
    return true;
  }

  let originHost = '';
  try {
    const url = new URL(origin);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return false;
    }
    originHost = url.host.toLowerCase();
  } catch {
    return false;
  }

  const forwardedHost = String(req.headers['x-forwarded-host'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  const hostHeader = String(req.headers.host || '').trim().toLowerCase();

  return Boolean(
    (forwardedHost && originHost === forwardedHost) ||
      (hostHeader && originHost === hostHeader)
  );
}

export function criarAppSigap(opcoes?: OpcoesAppSigap) {
  const app = express();
  const store = new StoreSigap(opcoes?.storePath);
  const ehProducao =
    (opcoes?.nodeEnv || process.env.NODE_ENV) === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Cabeçalhos de segurança para proteção do navegador e compatibilidade com iframe do AI Studio
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader(
      'Permissions-Policy',
      'camera=(), microphone=(), geolocation=()'
    );
    const scriptSrc = ehProducao
      ? "script-src 'self'"
      : "script-src 'self' 'unsafe-inline'";
    const connectSrc = ehProducao
      ? "connect-src 'self'"
      : "connect-src 'self' ws: wss:";
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        scriptSrc,
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com data:",
        "img-src 'self' data: https: blob:",
        connectSrc,
        "object-src 'none'",
        "base-uri 'self'",
        "frame-ancestors 'self' https://aistudio.google.com https://*.google.com",
      ].join('; ')
    );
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
        res.status(403).json({ erro: 'Origem da requisição não autorizada.' });
        return;
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader(
        'Access-Control-Allow-Methods',
        'GET, POST, PATCH, DELETE, OPTIONS'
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
        res.status(403).json({ erro: 'Cabeçalho de proteção CSRF ausente.' });
        return;
      }
    }

    next();
  });

  const maxAuth = opcoes?.maxAuthTentativas ?? 15;
  const limitadorAuth = criarRateLimiter({
    janelaMs: 5 * 60 * 1000,
    maxTentativas: maxAuth,
    mensagem:
      'Muitas tentativas em sequência. Aguarde alguns minutos antes de tentar novamente.',
    obterChave: (req) => req.path,
  });

  const limitadorEscrita = criarRateLimiter({
    janelaMs: 60 * 1000,
    maxTentativas: 60,
    mensagem: 'Limite de operações por minuto atingido. Aguarde um instante.',
  });

  function exigirAutenticacao(
    req: RequisicaoAutenticada,
    res: Response,
    next: NextFunction
  ): void {
    const authHeader = String(req.headers.authorization || '');
    if (!authHeader.startsWith('Bearer ')) {
      res.status(401).json({ erro: 'Autenticação obrigatória.' });
      return;
    }
    const tokenBruto = authHeader.slice(7).trim();
    if (!tokenBruto || tokenBruto.length < 32) {
      res.status(401).json({ erro: 'Sessão inválida.' });
      return;
    }

    const tokenHash = hashSha256Hex(tokenBruto);
    const snapshot = store.obterSnapshot();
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

  // ==================== AUTH & BOOTSTRAP ====================

  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const snapshot = store.obterSnapshot();
    const gerenciadoPorEnv = superAdminGerenciadoPorEnv();
    const jaTemSuperAdmin = snapshot.usuarios.some(
      (u) => u.perfil === 'superadmin' && !u.arquivado
    );
    res.json({
      precisaBootstrap: !gerenciadoPorEnv && !jaTemSuperAdmin,
      gerenciadoPorEnv,
    });
  });

  app.post(
    '/api/auth/bootstrap-superadmin',
    limitadorAuth,
    async (req, res) => {
      const nome = sanitizarTexto(req.body?.nome, 80);
      const emailCheck = validarEmail(req.body?.email);
      const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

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
            email: emailCheck.emailNormalizado,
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
          estado.sessoes.push({
            tokenHash: hashSha256Hex(token),
            uid: novoSuper.uid,
            criadoEm: Date.now(),
            expiraEm: Date.now() + DURACAO_SESSAO_MS,
            revogada: false,
          });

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
        res.status(201).json({
          token: resultado.token,
          sessao: resultado.sessao,
        });
      } catch {
        res
          .status(500)
          .json({ erro: 'Não foi possível concluir a configuração inicial.' });
      }
    }
  );

  app.post('/api/auth/login', limitadorAuth, async (req, res) => {
    const emailCheck = validarEmail(req.body?.email);
    const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

    if (!emailCheck.valido) {
      res.status(400).json({ erro: emailCheck.erro || 'E-mail inválido.' });
      return;
    }
    if (!senha) {
      res.status(400).json({ erro: 'Informe sua senha.' });
      return;
    }

    try {
      const resultado = await store.executarExclusivo(async (estado) => {
        const conta = estado.usuarios.find(
          (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
        );

        if (!conta) {
          return {
            status: 401 as const,
            erro: 'E-mail ou senha incorretos.',
          };
        }

        if (!conta.senhaHash) {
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
            atorEmail: conta.email,
            atorPerfil: conta.perfil,
            alvoTipo: 'sessao',
            alvoId: conta.uid,
            detalhes: 'Tentativa de login com senha incorreta.',
          });
          return {
            status: 401 as const,
            erro: 'E-mail ou senha incorretos.',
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
        estado.sessoes.push({
          tokenHash: hashSha256Hex(token),
          uid: conta.uid,
          criadoEm: Date.now(),
          expiraEm: Date.now() + DURACAO_SESSAO_MS,
          revogada: false,
        });

        store.registrarAuditoria(estado, {
          acao: 'LOGIN_SUCESSO',
          atorUid: conta.uid,
          atorEmail: conta.email,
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

      res.json({ token: resultado.token, sessao: resultado.sessao });
    } catch {
      res.status(500).json({ erro: 'Erro interno ao autenticar.' });
    }
  });

  app.post('/api/auth/register', limitadorAuth, async (req, res) => {
    const nome = sanitizarTexto(req.body?.nome, 80);
    const emailCheck = validarEmail(req.body?.email);
    const senha = typeof req.body?.senha === 'string' ? req.body.senha : '';

    if (!nome) {
      res
        .status(400)
        .json({ erro: 'Informe seu nome completo para solicitar acesso.' });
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
        const existe = estado.usuarios.some(
          (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
        );
        if (existe) {
          return {
            status: 409 as const,
            erro: 'Não foi possível concluir a solicitação com este e-mail. Caso já possua conta, tente entrar ou recuperar sua senha.',
          };
        }

        const agoraIso = new Date().toISOString();
        const novo: UsuarioArmazenado = {
          id: emailCheck.emailNormalizado,
          uid: `usr-${gerarTokenAleatorioHex(8)}`,
          nome,
          email: emailCheck.emailNormalizado,
          perfil: 'bolsista',
          ativo: false,
          arquivado: false,
          pendenteAprovacao: true,
          acessoValidoAte: null,
          criadoPor: 'self',
          criadoEm: agoraIso,
          atualizadoEm: agoraIso,
          senhaHash: await gerarHashSenhaServidor(senha),
        };
        estado.usuarios.push(novo);

        store.registrarAuditoria(estado, {
          acao: 'AUTOCADASTRO_PENDENTE',
          atorUid: novo.uid,
          atorEmail: novo.email,
          atorPerfil: novo.perfil,
          alvoTipo: 'usuario',
          alvoId: novo.uid,
          detalhes: 'Solicitação de primeiro acesso criada aguardando aprovação administrativa.',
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
  });

  app.post('/api/auth/forgot-password', limitadorAuth, async (req, res) => {
    const emailCheck = validarEmail(req.body?.email);
    if (!emailCheck.valido) {
      res.status(400).json({ erro: emailCheck.erro || 'E-mail inválido.' });
      return;
    }

    await store.executarExclusivo(async (estado) => {
      const conta = estado.usuarios.find(
        (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
      );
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
        email: conta.email,
        tipo: 'redefinicao',
        expiraEm: agoraMs + DURACAO_RESET_MS,
        usado: false,
      });

      store.registrarAuditoria(estado, {
        acao: 'RECUPERACAO_SOLICITADA',
        atorUid: conta.uid,
        atorEmail: conta.email,
        atorPerfil: conta.perfil,
        alvoTipo: 'usuario',
        alvoId: conta.uid,
        detalhes:
          'Solicitação de redefinição de senha registrada sem exposição de token.',
      });
    });

    res.json({
      mensagem:
        'Se o e-mail estiver cadastrado e ativo, as instruções de redefinição serão encaminhadas pela administração ou pelo serviço de e-mail configurado.',
    });
  });

  app.get('/api/auth/reset-token/:token', limitadorAuth, (req, res) => {
    const tokenBruto = sanitizarTexto(req.params.token, 128);
    if (!tokenBruto || !/^[a-f0-9]{32,128}$/i.test(tokenBruto)) {
      res.status(400).json({ erro: 'Link de redefinição inválido.' });
      return;
    }

    const tokenHash = hashSha256Hex(tokenBruto);
    const snapshot = store.obterSnapshot();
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

    res.json({
      valido: true,
      emailMascarado: mascararContato(conta.email),
    });
  });

  app.post('/api/auth/reset-password', limitadorAuth, async (req, res) => {
    const tokenBruto = sanitizarTexto(req.body?.token, 128);
    const novaSenha =
      typeof req.body?.novaSenha === 'string' ? req.body.novaSenha : '';
    const confirmarSenha =
      typeof req.body?.confirmarSenha === 'string'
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
        atorEmail: usuario.email,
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
  });

  app.get('/api/auth/session', exigirAutenticacao, (req: RequisicaoAutenticada, res) => {
    res.json({ sessao: serializarSessao(req.usuario!) });
  });

  app.post(
    '/api/auth/logout',
    exigirAutenticacao,
    async (req: RequisicaoAutenticada, res) => {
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
          atorEmail: usuario.email,
          atorPerfil: usuario.perfil,
          alvoTipo: 'sessao',
          alvoId: usuario.uid,
          detalhes: 'Sessão encerrada pelo usuário.',
        });
      });

      res.json({ ok: true });
    }
  );

  app.post(
    '/api/auth/change-password',
    exigirAutenticacao,
    limitadorAuth,
    async (req: RequisicaoAutenticada, res) => {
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
          atorEmail: conta.email,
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
    }
  );

  // ==================== ITENS (ACHADOS & PERDIDOS) ====================

  app.get('/api/itens', exigirAutenticacao, (req: RequisicaoAutenticada, res) => {
    const perfil = req.usuario!.perfil;
    const snapshot = store.obterSnapshot();
    const itens = snapshot.itens.map((item) =>
      projetarItemParaPerfil(item, perfil)
    );
    res.json({ itens });
  });

  app.post(
    '/api/itens',
    exigirAutenticacao,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const usuario = req.usuario!;
      const body = req.body || {};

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

      const fotoRes = sanitizarFotoUrlServidor(body.fotoUrl);
      if (!fotoRes.valido) {
        res.status(400).json({ erro: fotoRes.erro });
        return;
      }

      const novoItem = await store.executarExclusivo(async (estado) => {
        const { codigo, proximoNumero } = gerarProximoCodigoServidor(
          estado.itens,
          estado.contadorItens
        );
        const responsavel = sanitizarTexto(usuario.nome || usuario.email, 120);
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
          ...(fotoRes.url ? { fotoUrl: fotoRes.url } : {}),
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
          atorEmail: usuario.email,
          atorPerfil: usuario.perfil,
          alvoTipo: 'item',
          alvoId: novo.codigo,
          detalhes: `Objeto "${novo.nome}" registrado no catálogo (${novo.local}).`,
        });

        return novo;
      });

      res
        .status(201)
        .json({ item: projetarItemParaPerfil(novoItem, usuario.perfil) });
    }
  );

  app.post(
    '/api/itens/:id/devolver',
    exigirAutenticacao,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const usuario = req.usuario!;
      const itemId = sanitizarTexto(req.params.id, 120);
      const body = req.body || {};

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

        const responsavel = sanitizarTexto(usuario.nome || usuario.email, 120);
        const atualizado: ItemAchadoServidor = {
          ...alvo,
          status: 'devolvido',
          donoTipo,
          donoNome,
          ...(donoMatricula ? { donoMatricula } : {}),
          ...(donoCpf ? { donoCpf } : {}),
          ...(donoContato ? { donoContato } : {}),
          devolvidoEm: new Date().toISOString(),
          devolvidoPor: responsavel,
          devolvidoPorUid: usuario.uid,
        };

        estado.itens[idx] = atualizado;

        store.registrarAuditoria(estado, {
          acao: 'ITEM_DEVOLVIDO',
          atorUid: usuario.uid,
          atorEmail: usuario.email,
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
    }
  );

  app.post(
    '/api/auditoria/exportacao',
    exigirAutenticacao,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const usuario = req.usuario!;
      const formato = sanitizarTexto(req.body?.formato, 16).toUpperCase();
      const quantidade = Math.max(
        0,
        Math.min(10000, Number(req.body?.quantidadeItens) || 0)
      );

      await store.executarExclusivo(async (estado) => {
        store.registrarAuditoria(estado, {
          acao: 'EXPORTACAO_RELATORIO',
          atorUid: usuario.uid,
          atorEmail: usuario.email,
          atorPerfil: usuario.perfil,
          alvoTipo: 'relatorio',
          alvoId: formato || 'DESCONHECIDO',
          detalhes: `Exportação no formato ${formato || 'N/I'} com ${quantidade} registro(s).`,
        });
      });

      res.json({ ok: true });
    }
  );

  // ==================== ADMINISTRAÇÃO & AUDITORIA ====================

  app.get(
    '/api/usuarios',
    exigirAutenticacao,
    exigirAdmin,
    (_req: RequisicaoAutenticada, res) => {
      const snapshot = store.obterSnapshot();
      const lista = snapshot.usuarios
        .filter((u) => !u.arquivado)
        .map(serializarUsuarioAdmin)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      res.json({ usuarios: lista });
    }
  );

  app.post(
    '/api/usuarios',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const body = req.body || {};

      const nome = sanitizarTexto(body.nome, 80);
      const emailCheck = validarEmail(body.email);
      const perfil = body.perfil as PerfilUsuario;
      const senha = typeof body.senha === 'string' ? body.senha : '';

      if (!nome) {
        res.status(400).json({ erro: 'Informe o nome completo do usuário.' });
        return;
      }
      if (!emailCheck.valido) {
        res.status(400).json({ erro: emailCheck.erro || 'E-mail inválido.' });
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

      let acessoValidoAte: string | null = null;
      if (perfil === 'bolsista') {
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

      const resultado = await store.executarExclusivo(async (estado) => {
        if (
          estado.usuarios.some(
            (u) => !u.arquivado && u.email === emailCheck.emailNormalizado
          )
        ) {
          return {
            status: 409 as const,
            erro: 'Já existe um usuário cadastrado com este e-mail.',
          };
        }

        const agoraIso = new Date().toISOString();
        const uid = `usr-${gerarTokenAleatorioHex(8)}`;
        const senhaHash = senha ? await gerarHashSenhaServidor(senha) : '';
        const novo: UsuarioArmazenado = {
          id: emailCheck.emailNormalizado,
          uid,
          nome,
          email: emailCheck.emailNormalizado,
          perfil,
          ativo: true,
          arquivado: false,
          pendenteAprovacao: false,
          acessoValidoAte,
          criadoPor: ator.email,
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
            email: novo.email,
            tipo: 'ativacao',
            expiraEm: Date.now() + DURACAO_ATIVACAO_MS,
            usado: false,
          });
        }

        store.registrarAuditoria(estado, {
          acao: 'USUARIO_CADASTRADO',
          atorUid: ator.uid,
          atorEmail: ator.email,
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: novo.uid,
          detalhes: `Conta ${novo.perfil} criada para ${novo.email}${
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
    }
  );

  app.post(
    '/api/usuarios/:id/gerar-link-redefinicao',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = decodeURIComponent(req.params.id || '');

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
        estado.resetTokens.push({
          tokenHash: hashSha256Hex(tokenBruto),
          uid: alvo.uid,
          email: alvo.email,
          tipo: 'redefinicao',
          expiraEm: agoraMs + DURACAO_RESET_MS * 2,
          usado: false,
        });

        store.registrarAuditoria(estado, {
          acao: 'LINK_REDEFINICAO_GERADO',
          atorUid: ator.uid,
          atorEmail: ator.email,
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Link temporário de definição/redefinição de senha gerado para ${alvo.email}.`,
        });

        return { status: 200 as const, resetToken: tokenBruto };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ resetToken: resultado.resetToken });
    }
  );

  app.patch(
    '/api/usuarios/:id/validade',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = decodeURIComponent(req.params.id || '');
      const novaDataISO = sanitizarTexto(req.body?.acessoValidoAte || '', 10);
      const aprovar = req.body?.aprovar === true;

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
          atorEmail: ator.email,
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Validade de ${alvo.email} definida até ${novaDataISO}${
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
    }
  );

  app.patch(
    '/api/usuarios/:id/ativo',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = decodeURIComponent(req.params.id || '');
      const ativo = Boolean(req.body?.ativo);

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
          atorEmail: ator.email,
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Conta ${alvo.email} ${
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
    }
  );

  app.delete(
    '/api/usuarios/:id',
    exigirAutenticacao,
    exigirAdmin,
    limitadorEscrita,
    async (req: RequisicaoAutenticada, res) => {
      const ator = req.usuario!;
      const alvoId = decodeURIComponent(req.params.id || '');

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
            erro: 'Este usuário não pode ser arquivado.',
          };
        }

        const agoraIso = new Date().toISOString();
        alvo.arquivado = true;
        alvo.ativo = false;
        alvo.arquivadoEm = agoraIso;
        alvo.arquivadoPor = ator.email;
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
          atorEmail: ator.email,
          atorPerfil: ator.perfil,
          alvoTipo: 'usuario',
          alvoId: alvo.uid,
          detalhes: `Conta ${alvo.email} arquivada com preservação do histórico de registros.`,
        });

        return { status: 200 as const };
      });

      if (resultado.status !== 200) {
        res.status(resultado.status).json({ erro: resultado.erro });
        return;
      }

      res.json({ ok: true });
    }
  );

  app.get(
    '/api/auditoria',
    exigirAutenticacao,
    exigirAdmin,
    (_req: RequisicaoAutenticada, res) => {
      const snapshot = store.obterSnapshot();
      res.json({ eventos: snapshot.auditLogs.slice(0, 200) });
    }
  );

  // Qualquer rota /api não mapeada retorna 404 JSON explícito
  app.use('/api', (_req, res) => {
    res.status(404).json({ erro: 'Endpoint não encontrado.' });
  });

  return { app, store };
}
