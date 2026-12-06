import {
  CAMPUS_ID,
  DIAS_PADRAO_AUTO_CADASTRO,
  SUPERADMIN_EMAIL,
} from '../config/instituicao';
import type {
  DevolucaoInput,
  ItemAchado,
  NovoItemInput,
  PerfilUsuario,
  UsuarioSessao,
  UsuarioSistema,
} from '../types/sigap';
import {
  adicionarDiasISO,
  determinarPerfilInicial,
  ehSuperAdminEmail,
  gerarProximoCodigo,
  normalizarEmail,
  podeGerenciarUsuario,
  sanitizarTexto,
  validarAlteracaoSenha,
  validarCadastroUsuarioAdmin,
  validarDevolucao,
  validarEmail,
  validarNovoItem,
  verificarExpiracaoUsuario,
} from '../utils/sigapLogic';
import { criarDadosExemplo } from './dadosExemplo';

const CHAVE_ITENS = 'sigap_itens_v1';
const CHAVE_CONTADOR = 'sigap_contador_v1';
const CHAVE_SEED = 'sigap_seed_aplicado_v1';
const CHAVE_SESSAO = 'sigap_sessao_local_v1';
const CHAVE_USUARIOS = 'sigap_usuarios_local_v1';
const CHAVE_RESET_TOKENS = 'sigap_reset_tokens_v1';
const CHAVE_TUTORIAL_VISTO = 'sigap_tutorial_visto_v1';
const CHAVE_VERSAO_VISTA = 'sigap_versao_vista_v1';

const DURACAO_TOKEN_RESET_MS = 60 * 60 * 1000; // 1 hora

interface UsuarioLocalArmazenado extends UsuarioSistema {
  uid: string;
  senhaHash: string;
}

interface ResetTokenLocal {
  tokenHash: string;
  email: string;
  expiraEm: number;
  usado: boolean;
}

function bytesParaHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexParaBytes(hex: string): Uint8Array {
  const limpo = hex.trim();
  const arr = new Uint8Array(limpo.length / 2);
  for (let i = 0; i < arr.length; i += 1) {
    arr[i] = Number.parseInt(limpo.slice(i * 2, i * 2 + 2), 16);
  }
  return arr;
}

function comparacaoConstante(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function gerarHashSha256(texto: string): Promise<string> {
  const encoder = new TextEncoder();
  const buf = await crypto.subtle.digest('SHA-256', encoder.encode(texto));
  return bytesParaHex(new Uint8Array(buf));
}

/**
 * Gera hash com salt aleatório usando PBKDF2-HMAC-SHA256 (100.000 iterações).
 */
export async function gerarHashSenha(
  texto: string,
  saltHexExistente?: string
): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const saltBytes = saltHexExistente
      ? hexParaBytes(saltHexExistente)
      : crypto.getRandomValues(new Uint8Array(16));
    const saltHex = bytesParaHex(saltBytes);
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(texto),
      'PBKDF2',
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: saltBytes.buffer as ArrayBuffer,
        iterations: 100000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    const hashHex = bytesParaHex(new Uint8Array(bits));
    return `pbkdf2$${saltHex}$${hashHex}`;
  }
  throw new Error('Web Crypto API indisponível para proteção da senha.');
}

async function verificarHashSenha(senha: string, hashArmazenado: string): Promise<boolean> {
  if (!hashArmazenado) return false;
  if (hashArmazenado.startsWith('pbkdf2$')) {
    const partes = hashArmazenado.split('$');
    if (partes.length !== 3) return false;
    const esperado = await gerarHashSenha(senha, partes[1]);
    return comparacaoConstante(esperado, hashArmazenado);
  }
  // Compatibilidade legada com contas locais antigas (atualizadas para PBKDF2 no login)
  if (/^[a-f0-9]{64}$/i.test(hashArmazenado)) {
    const legado = await gerarHashSha256(senha);
    return comparacaoConstante(legado, hashArmazenado);
  }
  return false;
}

/**
 * Redimensiona uma imagem opcional para caber com segurança no armazenamento local.
 */
export async function comprimirImagemParaDataUrl(arquivo: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido.'));
      img.onload = () => {
        const maxLargura = 640;
        const escala = img.width > maxLargura ? maxLargura / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * escala);
        canvas.height = Math.round(img.height * escala);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao processar imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}

function lerItensBrutos(): ItemAchado[] {
  const bruto = localStorage.getItem(CHAVE_ITENS);
  if (!bruto) return [];
  try {
    const parsed = JSON.parse(bruto);
    return Array.isArray(parsed) ? (parsed as ItemAchado[]) : [];
  } catch {
    return [];
  }
}

function garantirSeedLocal(): void {
  const jaAplicado = localStorage.getItem(CHAVE_SEED);
  const atuais = lerItensBrutos();
  if (!jaAplicado && atuais.length === 0) {
    const iniciais = criarDadosExemplo();
    localStorage.setItem(CHAVE_ITENS, JSON.stringify(iniciais));
    localStorage.setItem(CHAVE_CONTADOR, '3');
    localStorage.setItem(CHAVE_SEED, '1');
  } else if (!jaAplicado) {
    localStorage.setItem(CHAVE_SEED, '1');
  }
}

export function listarItensLocal(): ItemAchado[] {
  garantirSeedLocal();
  return lerItensBrutos();
}

export function registrarItemLocal(
  input: NovoItemInput,
  usuario: UsuarioSessao
): ItemAchado {
  const validacao = validarNovoItem(input);
  if (!validacao.valido || !validacao.dadosLimpos) {
    throw new Error('Preencha todos os campos obrigatórios corretamente.');
  }

  garantirSeedLocal();
  const itens = lerItensBrutos();
  const contadorAtual = Number.parseInt(localStorage.getItem(CHAVE_CONTADOR) || '0', 10) || 0;
  const { codigo, proximoNumero } = gerarProximoCodigo(itens, contadorAtual);

  const novo: ItemAchado = {
    id: `local-${Date.now()}-${proximoNumero}`,
    codigo,
    nome: validacao.dadosLimpos.nome,
    descricao: validacao.dadosLimpos.descricao,
    local: validacao.dadosLimpos.local,
    ...(validacao.dadosLimpos.localOutro
      ? { localOutro: validacao.dadosLimpos.localOutro }
      : {}),
    sala: validacao.dadosLimpos.sala,
    turno: validacao.dadosLimpos.turno,
    dataAchado: validacao.dadosLimpos.dataAchado,
    status: 'aguardando',
    ...(validacao.dadosLimpos.fotoUrl ? { fotoUrl: validacao.dadosLimpos.fotoUrl } : {}),
    campus: CAMPUS_ID,
    ...(validacao.dadosLimpos.encontradoPor
      ? { encontradoPor: validacao.dadosLimpos.encontradoPor }
      : {}),
    ...(validacao.dadosLimpos.encontradoPorTipo
      ? { encontradoPorTipo: validacao.dadosLimpos.encontradoPorTipo }
      : {}),
    ...(validacao.dadosLimpos.encontradoPorMatricula
      ? { encontradoPorMatricula: validacao.dadosLimpos.encontradoPorMatricula }
      : {}),
    registradoPor:
      validacao.dadosLimpos.registradoPor ||
      sanitizarTexto(usuario.nome || usuario.email, 120),
    registradoPorUid: usuario.uid,
    criadoEm: new Date().toISOString(),
  };

  localStorage.setItem(CHAVE_ITENS, JSON.stringify([novo, ...itens]));
  localStorage.setItem(CHAVE_CONTADOR, String(proximoNumero));
  return novo;
}

export function devolverItemLocal(
  itemId: string,
  input: DevolucaoInput,
  usuario: UsuarioSessao
): ItemAchado {
  const validacao = validarDevolucao(input);
  if (!validacao.valido || !validacao.dadosLimpos) {
    throw new Error('Verifique os dados informados para a devolução.');
  }

  const itens = lerItensBrutos();
  const indice = itens.findIndex((i) => i.id === itemId);
  if (indice === -1) {
    throw new Error('Objeto não encontrado.');
  }

  const alvo = itens[indice];
  if (alvo.status === 'devolvido') {
    throw new Error('Este objeto já foi devolvido e não pode ser alterado.');
  }

  const atualizado: ItemAchado = {
    ...alvo,
    status: 'devolvido',
    donoTipo: validacao.dadosLimpos.donoTipo,
    donoNome: validacao.dadosLimpos.donoNome,
    ...(validacao.dadosLimpos.donoMatricula
      ? { donoMatricula: validacao.dadosLimpos.donoMatricula }
      : {}),
    ...(validacao.dadosLimpos.donoCpf ? { donoCpf: validacao.dadosLimpos.donoCpf } : {}),
    ...(validacao.dadosLimpos.donoContato
      ? { donoContato: validacao.dadosLimpos.donoContato }
      : {}),
    devolvidoEm: new Date().toISOString(),
    devolvidoPor: sanitizarTexto(usuario.nome || usuario.email, 120),
    devolvidoPorUid: usuario.uid,
  };

  const novaLista = [...itens];
  novaLista[indice] = atualizado;
  localStorage.setItem(CHAVE_ITENS, JSON.stringify(novaLista));
  return atualizado;
}

function normalizarUsuarioLocal(raw: Partial<UsuarioLocalArmazenado>): UsuarioLocalArmazenado {
  const email = normalizarEmail(raw.email || '');
  const perfil: PerfilUsuario = ehSuperAdminEmail(email)
    ? 'superadmin'
    : raw.perfil === 'admin'
      ? 'admin'
      : 'bolsista';
  const agora = new Date().toISOString();
  const acessoValidoAte =
    perfil === 'bolsista'
      ? raw.acessoValidoAte || adicionarDiasISO(DIAS_PADRAO_AUTO_CADASTRO)
      : null;

  return {
    id: raw.id || email,
    uid: raw.uid || `local-${email}`,
    nome: sanitizarTexto(raw.nome || '', 80) || email.split('@')[0] || 'Usuário',
    email,
    perfil,
    ativo: ehSuperAdminEmail(email) ? true : raw.ativo !== false,
    acessoValidoAte,
    criadoPor: raw.criadoPor || (ehSuperAdminEmail(email) ? 'sistema' : 'self'),
    criadoEm: raw.criadoEm || agora,
    atualizadoEm: raw.atualizadoEm || agora,
    senhaHash: raw.senhaHash || '',
  };
}

function lerUsuariosLocais(): UsuarioLocalArmazenado[] {
  try {
    const bruto = localStorage.getItem(CHAVE_USUARIOS);
    if (!bruto) return [];
    const lista = JSON.parse(bruto);
    if (!Array.isArray(lista)) return [];
    return lista.map((item) => normalizarUsuarioLocal(item as Partial<UsuarioLocalArmazenado>));
  } catch {
    return [];
  }
}

function salvarUsuariosLocais(lista: UsuarioLocalArmazenado[]): void {
  localStorage.setItem(CHAVE_USUARIOS, JSON.stringify(lista));
}

function paraUsuarioSistema(conta: UsuarioLocalArmazenado): UsuarioSistema {
  return {
    id: conta.id,
    uid: conta.uid,
    nome: conta.nome,
    email: conta.email,
    perfil: conta.perfil,
    ativo: conta.ativo,
    acessoValidoAte: conta.acessoValidoAte,
    criadoPor: conta.criadoPor,
    criadoEm: conta.criadoEm,
    atualizadoEm: conta.atualizadoEm,
  };
}

function paraSessaoLocal(conta: UsuarioLocalArmazenado): UsuarioSessao {
  return {
    uid: conta.uid,
    nome: conta.nome,
    email: conta.email,
    perfil: conta.perfil,
    ativo: conta.ativo,
    acessoValidoAte: conta.acessoValidoAte,
  };
}

/**
 * Revalida a sessão local ativa contra o cadastro de usuários e expiração de bolsistas.
 */
export function verificarSessaoLocalAtual(): {
  sessao: UsuarioSessao | null;
  mensagemBloqueio?: string;
} {
  try {
    const bruto = localStorage.getItem(CHAVE_SESSAO);
    if (!bruto) return { sessao: null };
    const sessaoSalva = JSON.parse(bruto) as UsuarioSessao;
    const usuarios = lerUsuariosLocais();
    const conta = usuarios.find(
      (u) => u.email === normalizarEmail(sessaoSalva.email)
    );
    if (!conta) {
      localStorage.removeItem(CHAVE_SESSAO);
      return { sessao: null };
    }

    const expCheck = verificarExpiracaoUsuario(conta);
    if (expCheck.bloqueado) {
      localStorage.removeItem(CHAVE_SESSAO);
      return { sessao: null, mensagemBloqueio: expCheck.mensagem };
    }

    const atualizada = paraSessaoLocal(conta);
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(atualizada));
    return { sessao: atualizada };
  } catch {
    return { sessao: null };
  }
}

export function obterSessaoLocal(): UsuarioSessao | null {
  return verificarSessaoLocalAtual().sessao;
}

export async function entrarOuCadastrarLocal(params: {
  email: string;
  senha: string;
  nome?: string;
  modoCadastro: boolean;
}): Promise<UsuarioSessao> {
  const emailCheck = validarEmail(params.email);
  if (!emailCheck.valido) {
    throw new Error(emailCheck.erro || 'E-mail inválido.');
  }
  if (!params.senha || params.senha.length < 6) {
    throw new Error('A senha deve ter pelo menos 6 caracteres.');
  }

  const usuarios = lerUsuariosLocais();
  const indice = usuarios.findIndex((u) => u.email === emailCheck.emailNormalizado);
  const existente = indice >= 0 ? usuarios[indice] : undefined;
  const agora = new Date().toISOString();

  let conta: UsuarioLocalArmazenado;

  if (params.modoCadastro) {
    if (existente) {
      throw new Error('Já existe uma conta cadastrada com este e-mail.');
    }
    const nomeLimpo =
      sanitizarTexto(params.nome || '', 80) ||
      emailCheck.emailNormalizado.split('@')[0];
    const perfil = determinarPerfilInicial(emailCheck.emailNormalizado);
    const acessoValidoAte =
      perfil === 'bolsista' ? adicionarDiasISO(DIAS_PADRAO_AUTO_CADASTRO) : null;
    const senhaHash = await gerarHashSenha(params.senha);

    conta = {
      id: emailCheck.emailNormalizado,
      uid: `local-${Date.now()}`,
      nome: nomeLimpo,
      email: emailCheck.emailNormalizado,
      perfil,
      ativo: true,
      acessoValidoAte,
      criadoPor: ehSuperAdminEmail(emailCheck.emailNormalizado) ? 'sistema' : 'self',
      criadoEm: agora,
      atualizadoEm: agora,
      senhaHash,
    };
    salvarUsuariosLocais([...usuarios, conta]);
  } else if (existente) {
    // Se a conta foi pré-cadastrada por um admin sem senha definida, permite o primeiro acesso
    if (existente.senhaHash) {
      const ok = await verificarHashSenha(params.senha, existente.senhaHash);
      if (!ok) {
        throw new Error('E-mail ou senha incorretos.');
      }
      // Atualiza hashes legados para PBKDF2 automaticamente
      if (!existente.senhaHash.startsWith('pbkdf2$')) {
        existente.senhaHash = await gerarHashSenha(params.senha);
        existente.atualizadoEm = agora;
        usuarios[indice] = existente;
        salvarUsuariosLocais(usuarios);
      }
    } else {
      existente.senhaHash = await gerarHashSenha(params.senha);
      existente.atualizadoEm = agora;
      usuarios[indice] = existente;
      salvarUsuariosLocais(usuarios);
    }

    const expCheck = verificarExpiracaoUsuario(existente);
    if (expCheck.bloqueado) {
      throw new Error(expCheck.mensagem || 'Seu acesso foi bloqueado.');
    }
    conta = existente;
  } else {
    // Primeiro acesso rápido no modo local para qualquer domínio válido
    const nomeLimpo =
      sanitizarTexto(params.nome || '', 80) ||
      emailCheck.emailNormalizado.split('@')[0];
    const perfil = determinarPerfilInicial(emailCheck.emailNormalizado);
    const acessoValidoAte =
      perfil === 'bolsista' ? adicionarDiasISO(DIAS_PADRAO_AUTO_CADASTRO) : null;
    const senhaHash = await gerarHashSenha(params.senha);

    conta = {
      id: emailCheck.emailNormalizado,
      uid: `local-${Date.now()}`,
      nome: nomeLimpo,
      email: emailCheck.emailNormalizado,
      perfil,
      ativo: true,
      acessoValidoAte,
      criadoPor: ehSuperAdminEmail(emailCheck.emailNormalizado) ? 'sistema' : 'self',
      criadoEm: agora,
      atualizadoEm: agora,
      senhaHash,
    };
    salvarUsuariosLocais([...usuarios, conta]);
  }

  const sessao = paraSessaoLocal(conta);
  localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao));
  return sessao;
}

export function listarUsuariosLocal(): UsuarioSistema[] {
  return lerUsuariosLocais()
    .map(paraUsuarioSistema)
    .sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
}

export async function cadastrarUsuarioAdminLocal(
  input: {
    nome: string;
    email: string;
    perfil: 'admin' | 'bolsista';
    acessoValidoAte?: string | null;
    senha?: string;
  },
  atorEmail: string
): Promise<UsuarioSistema> {
  const validacao = validarCadastroUsuarioAdmin({
    ...input,
    exigirSenha: false,
  });
  if (!validacao.valido || !validacao.dadosLimpos) {
    throw new Error(validacao.erro || 'Dados de usuário inválidos.');
  }
  const dados = validacao.dadosLimpos;
  const usuarios = lerUsuariosLocais();
  if (usuarios.some((u) => u.email === dados.email)) {
    throw new Error('Já existe um usuário cadastrado com este e-mail.');
  }

  const agora = new Date().toISOString();
  const senhaHash = dados.senha ? await gerarHashSenha(dados.senha) : '';
  const novo: UsuarioLocalArmazenado = {
    id: dados.email,
    uid: `local-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    nome: dados.nome,
    email: dados.email,
    perfil: dados.perfil,
    ativo: true,
    acessoValidoAte: dados.acessoValidoAte,
    criadoPor: normalizarEmail(atorEmail),
    criadoEm: agora,
    atualizadoEm: agora,
    senhaHash,
  };
  salvarUsuariosLocais([...usuarios, novo]);
  return paraUsuarioSistema(novo);
}

export function atualizarValidadeBolsistaLocal(
  ator: Pick<UsuarioSistema, 'email' | 'perfil'>,
  alvoId: string,
  novaDataISO: string
): void {
  const usuarios = lerUsuariosLocais();
  const idx = usuarios.findIndex((u) => u.id === alvoId);
  if (idx === -1) throw new Error('Usuário não encontrado.');
  const alvo = usuarios[idx];

  if (!podeGerenciarUsuario(ator, alvo, 'editar')) {
    throw new Error('Você não tem permissão para alterar este usuário.');
  }
  if (alvo.perfil !== 'bolsista') {
    throw new Error('Somente bolsistas possuem data de validade.');
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(novaDataISO)) {
    throw new Error('Informe uma data válida.');
  }

  usuarios[idx] = {
    ...alvo,
    acessoValidoAte: novaDataISO,
    atualizadoEm: new Date().toISOString(),
  };
  salvarUsuariosLocais(usuarios);
}

export function alternarAtivoUsuarioLocal(
  ator: Pick<UsuarioSistema, 'email' | 'perfil'>,
  alvoId: string,
  ativo: boolean
): void {
  const usuarios = lerUsuariosLocais();
  const idx = usuarios.findIndex((u) => u.id === alvoId);
  if (idx === -1) throw new Error('Usuário não encontrado.');
  const alvo = usuarios[idx];

  if (!podeGerenciarUsuario(ator, alvo, 'alternar_ativo')) {
    throw new Error('Este usuário não pode ser alterado.');
  }

  usuarios[idx] = {
    ...alvo,
    ativo,
    atualizadoEm: new Date().toISOString(),
  };
  salvarUsuariosLocais(usuarios);
}

export function removerUsuarioLocal(
  ator: Pick<UsuarioSistema, 'email' | 'perfil'>,
  alvoId: string
): void {
  const usuarios = lerUsuariosLocais();
  const alvo = usuarios.find((u) => u.id === alvoId);
  if (!alvo) throw new Error('Usuário não encontrado.');

  if (!podeGerenciarUsuario(ator, alvo, 'remover')) {
    throw new Error('Este usuário não pode ser removido.');
  }
  if (alvo.email === SUPERADMIN_EMAIL.toLowerCase()) {
    throw new Error('O administrador geral não pode ser removido.');
  }

  salvarUsuariosLocais(usuarios.filter((u) => u.id !== alvoId));
}

export async function alterarSenhaLocal(params: {
  email: string;
  senhaAtual: string;
  novaSenha: string;
  confirmarSenha: string;
}): Promise<void> {
  const validacao = validarAlteracaoSenha({
    senhaAtual: params.senhaAtual,
    novaSenha: params.novaSenha,
    confirmarSenha: params.confirmarSenha,
    exigirAtual: true,
  });
  if (!validacao.valido) {
    throw new Error(validacao.erro);
  }

  const usuarios = lerUsuariosLocais();
  const idx = usuarios.findIndex((u) => u.email === normalizarEmail(params.email));
  if (idx === -1) {
    throw new Error('Usuário não encontrado.');
  }
  const conta = usuarios[idx];
  if (conta.senhaHash) {
    const ok = await verificarHashSenha(params.senhaAtual, conta.senhaHash);
    if (!ok) {
      throw new Error('A senha atual informada está incorreta.');
    }
  }

  usuarios[idx] = {
    ...conta,
    senhaHash: await gerarHashSenha(params.novaSenha),
    atualizadoEm: new Date().toISOString(),
  };
  salvarUsuariosLocais(usuarios);
}

function lerTokensResetLocais(): ResetTokenLocal[] {
  try {
    const bruto = localStorage.getItem(CHAVE_RESET_TOKENS);
    const parsed = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(parsed) ? (parsed as ResetTokenLocal[]) : [];
  } catch {
    return [];
  }
}

export async function solicitarRecuperacaoSenhaLocal(emailBruto: string): Promise<void> {
  const emailCheck = validarEmail(emailBruto);
  if (!emailCheck.valido) {
    throw new Error(emailCheck.erro || 'Digite um e-mail válido.');
  }

  const usuarios = lerUsuariosLocais();
  const conta = usuarios.find((u) => u.email === emailCheck.emailNormalizado);
  if (!conta) {
    // Nunca revela se o e-mail existe ou não
    return;
  }

  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const tokenBruto = bytesParaHex(bytes);
  const tokenHash = await gerarHashSha256(tokenBruto);
  const agoraMs = Date.now();
  const tokensAtivos = lerTokensResetLocais().filter(
    (t) => !t.usado && t.expiraEm > agoraMs && t.email !== conta.email
  );
  tokensAtivos.push({
    tokenHash,
    email: conta.email,
    expiraEm: agoraMs + DURACAO_TOKEN_RESET_MS,
    usado: false,
  });
  localStorage.setItem(CHAVE_RESET_TOKENS, JSON.stringify(tokensAtivos));
}

export async function validarTokenResetLocal(tokenBruto: string): Promise<string> {
  const limpo = tokenBruto.trim();
  if (!limpo) {
    throw new Error('Link de redefinição inválido.');
  }
  const hash = await gerarHashSha256(limpo);
  const tokens = lerTokensResetLocais();
  const registro = tokens.find((t) => comparacaoConstante(t.tokenHash, hash));
  if (!registro) {
    throw new Error('Este link de redefinição é inválido ou já foi substituído.');
  }
  if (registro.usado) {
    throw new Error('Este link de redefinição já foi utilizado.');
  }
  if (Date.now() > registro.expiraEm) {
    throw new Error('Este link de redefinição expirou. Solicite um novo link.');
  }
  return registro.email;
}

export async function concluirRedefinicaoSenhaLocal(params: {
  token: string;
  novaSenha: string;
  confirmarSenha: string;
}): Promise<void> {
  const validacao = validarAlteracaoSenha({
    novaSenha: params.novaSenha,
    confirmarSenha: params.confirmarSenha,
    exigirAtual: false,
  });
  if (!validacao.valido) {
    throw new Error(validacao.erro);
  }

  const email = await validarTokenResetLocal(params.token);
  const hash = await gerarHashSha256(params.token.trim());

  const usuarios = lerUsuariosLocais();
  const idx = usuarios.findIndex((u) => u.email === email);
  if (idx === -1) {
    throw new Error('Conta não encontrada para este link.');
  }

  usuarios[idx] = {
    ...usuarios[idx],
    senhaHash: await gerarHashSenha(params.novaSenha),
    atualizadoEm: new Date().toISOString(),
  };
  salvarUsuariosLocais(usuarios);

  const tokensAtualizados = lerTokensResetLocais().map((t) =>
    comparacaoConstante(t.tokenHash, hash) ? { ...t, usado: true } : t
  );
  localStorage.setItem(CHAVE_RESET_TOKENS, JSON.stringify(tokensAtualizados));
}

export function sairLocal(): void {
  localStorage.removeItem(CHAVE_SESSAO);
}

function lerEmailsTutorialVisto(): string[] {
  try {
    const bruto = localStorage.getItem(CHAVE_TUTORIAL_VISTO);
    const parsed = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function tutorialJaVistoLocal(email: string): boolean {
  const normalizado = normalizarEmail(email);
  if (!normalizado) return true;
  return lerEmailsTutorialVisto().includes(normalizado);
}

export function marcarTutorialVistoLocal(email: string): void {
  const normalizado = normalizarEmail(email);
  if (!normalizado) return;
  const atuais = lerEmailsTutorialVisto();
  if (!atuais.includes(normalizado)) {
    localStorage.setItem(
      CHAVE_TUTORIAL_VISTO,
      JSON.stringify([...atuais, normalizado])
    );
  }
}

interface RegistroVersaoVista {
  visitante?: string;
  porUsuario: Record<string, string>;
}

function lerRegistroVersaoVista(): RegistroVersaoVista {
  try {
    const bruto = localStorage.getItem(CHAVE_VERSAO_VISTA);
    if (!bruto) return { porUsuario: {} };
    const parsed = JSON.parse(bruto) as Partial<RegistroVersaoVista>;
    const porUsuario: Record<string, string> = {};
    if (parsed.porUsuario && typeof parsed.porUsuario === 'object') {
      for (const [chave, valor] of Object.entries(parsed.porUsuario)) {
        if (typeof valor === 'string' && valor.trim()) {
          porUsuario[normalizarEmail(chave)] = valor.trim();
        }
      }
    }
    return {
      visitante:
        typeof parsed.visitante === 'string' && parsed.visitante.trim()
          ? parsed.visitante.trim()
          : undefined,
      porUsuario,
    };
  } catch {
    return { porUsuario: {} };
  }
}

export function obterVersaoVistaLocal(email?: string | null): string | null {
  const registro = lerRegistroVersaoVista();
  if (email) {
    const normalizado = normalizarEmail(email);
    if (normalizado && registro.porUsuario[normalizado]) {
      return registro.porUsuario[normalizado];
    }
    return null;
  }
  return registro.visitante || null;
}

export function atualizacaoJaVistaLocal(
  versaoAtual: string,
  email?: string | null
): boolean {
  const vista = obterVersaoVistaLocal(email);
  return Boolean(vista && vista.trim() === versaoAtual.trim());
}

export function marcarAtualizacaoVistaLocal(
  versao: string,
  email?: string | null
): void {
  const limpa = versao.trim();
  if (!limpa) return;
  const registro = lerRegistroVersaoVista();
  const proximo: RegistroVersaoVista = {
    visitante: limpa,
    porUsuario: { ...registro.porUsuario },
  };
  if (email) {
    const normalizado = normalizarEmail(email);
    if (normalizado) {
      proximo.porUsuario[normalizado] = limpa;
    }
  }
  localStorage.setItem(CHAVE_VERSAO_VISTA, JSON.stringify(proximo));
}

