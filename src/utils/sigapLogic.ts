import {
  DIAS_ALERTA_EXPIRACAO,
  TAMANHO_MINIMO_SENHA,
} from '../config/instituicao';
import type {
  DevolucaoInput,
  FiltrosItens,
  ItemAchado,
  LocalAchado,
  NovoItemInput,
  PerfilUsuario,
  RegistroAtualizacao,
  TipoDono,
  TipoEncontradoPor,
  Turno,
  UsuarioSistema,
} from '../types/sigap';
import {
  LOCAIS_OPCOES,
  TURNOS_OPCOES,
  VINCULOS_DONO,
  VINCULOS_ENCONTRADO_POR,
} from '../types/sigap';

/**
 * Remove tags HTML, payloads de script e caracteres de controle invisíveis
 * para proteger todo texto digitado contra injeção de HTML.
 */
export function sanitizarTexto(valor: string, maxLength?: number): string {
  if (typeof valor !== 'string') return '';
  let limpo = valor
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    .replace(/<[^>]*>/g, '')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim();

  if (typeof maxLength === 'number' && maxLength >= 0) {
    limpo = limpo.slice(0, maxLength);
  }
  return limpo;
}

export const MENSAGEM_FOTO_OBRIGATORIA =
  'É obrigatório adicionar pelo menos uma fotografia do objeto para concluir o cadastro.';

export const MENSAGEM_FOTO_OBRIGATORIA_EDICAO =
  'Todo objeto cadastrado no SIGAP deve possuir pelo menos uma fotografia válida. Envie uma fotografia antes de salvar.';

export const MENSAGEM_REMOCAO_FOTO_PROIBIDA =
  'Não é permitido deixar um objeto sem fotografia. Para alterar a imagem atual, envie uma nova foto.';

const HOSTS_PLACEHOLDER_GENERICOS = new Set([
  'via.placeholder.com',
  'placeholder.com',
  'www.placeholder.com',
  'placehold.co',
  'placehold.it',
  'dummyimage.com',
  'picsum.photos',
  'lorempixel.com',
  'loremflickr.com',
  'fakeimg.pl',
  'placekitten.com',
  'placebeard.it',
]);

function ehHostnameLocalOuPrivado(hostname: string): boolean {
  const h = hostname.trim().toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.localhost') || h === '::1' || h === '0.0.0.0') {
    return true;
  }
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(h);
  if (!ipv4) return false;
  const [a, b] = [Number(ipv4[1]), Number(ipv4[2])];
  if (a === 127 || a === 10 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  return false;
}

export function ehUrlFotoPlaceholderOuGenerica(url: string): boolean {
  const aparada = url.trim().toLowerCase();
  if (!aparada) return true;
  if (
    aparada.startsWith('blob:') ||
    aparada.startsWith('data:image/svg+xml') ||
    aparada.startsWith('/assets/') ||
    aparada.startsWith('./') ||
    aparada.startsWith('../')
  ) {
    return true;
  }
  if (/^https:\/\//i.test(aparada)) {
    try {
      const parsed = new URL(aparada);
      const host = parsed.hostname.toLowerCase();
      if (HOSTS_PLACEHOLDER_GENERICOS.has(host) || ehHostnameLocalOuPrivado(host)) {
        return true;
      }
      const caminho = parsed.pathname.toLowerCase();
      if (
        caminho.endsWith('.svg') ||
        /(^|\/)(placeholder|sem-foto|sem_foto|no-image|no_image|default-avatar|default_image|favicon)(\.|\/|$)/i.test(
          caminho
        )
      ) {
        return true;
      }
    } catch {
      return true;
    }
  }
  return false;
}

function calcularBytesBase64(b64: string): number {
  const limpo = b64.replace(/\s+/g, '');
  if (!limpo) return 0;
  let padding = 0;
  if (limpo.endsWith('==')) padding = 2;
  else if (limpo.endsWith('=')) padding = 1;
  return Math.floor((limpo.length * 3) / 4) - padding;
}

/**
 * Garante que URLs de imagens anexadas usem apenas esquemas seguros (HTTPS ou base64 raster)
 * e rejeita placeholders, imagens genéricas, SVGs, caminhos locais ou base64 corrompido.
 */
export function sanitizarUrlImagem(url?: string): string | undefined {
  if (!url || typeof url !== 'string') return undefined;
  const aparada = url.trim();
  if (!aparada || ehUrlFotoPlaceholderOuGenerica(aparada)) return undefined;

  if (/^https:\/\//i.test(aparada)) {
    if (aparada.length > 500 || /[\s\u0000-\u001F\u007F]/.test(aparada)) {
      return undefined;
    }
    try {
      const parsed = new URL(aparada);
      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        !parsed.hostname
      ) {
        return undefined;
      }
      return parsed.toString();
    } catch {
      return undefined;
    }
  }

  const matchData = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    aparada
  );
  if (
    matchData &&
    aparada.length <= 2_000_000 &&
    calcularBytesBase64(matchData[2]) >= 32
  ) {
    return aparada;
  }

  return undefined;
}

/**
 * Informa se o valor fornecido representa uma fotografia real e válida de objeto.
 */
export function ehFotoRealValida(url?: string): boolean {
  return Boolean(sanitizarUrlImagem(url));
}

/**
 * Identifica registros que não possuem fotografia real e válida associada.
 */
export function listarItensSemFotoValida<T extends Pick<ItemAchado, 'fotoUrl'>>(
  itens: readonly T[]
): T[] {
  return itens.filter((item) => !ehFotoRealValida(item.fotoUrl));
}

/**
 * Normaliza e-mail removendo espaços e convertendo para minúsculas.
 */
export function normalizarEmail(emailBruto: string): string {
  return sanitizarTexto(emailBruto, 160).toLowerCase();
}

/**
 * Valida qualquer endereço de e-mail válido (sem restrição de domínio).
 */
export function validarEmail(emailBruto: string): {
  valido: boolean;
  emailNormalizado: string;
  erro?: string;
} {
  const email = normalizarEmail(emailBruto);
  if (!email) {
    return {
      valido: false,
      emailNormalizado: '',
      erro: 'Informe seu e-mail.',
    };
  }

  const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!regexEmail.test(email)) {
    return {
      valido: false,
      emailNormalizado: email,
      erro: 'Digite um endereço de e-mail válido.',
    };
  }

  return { valido: true, emailNormalizado: email };
}

/**
 * Valida o campo único de usuário no login:
 * - E-mail (Administrador Geral)
 * - Matrícula de servidor (Administrador: 5 a 15 dígitos)
 * - CPF (Bolsista: 11 dígitos válidos)
 */
export function validarIdentificadorLogin(valorBruto: string): {
  valido: boolean;
  identificadorNormalizado: string;
  erro?: string;
} {
  const limpo = sanitizarTexto(valorBruto, 160);
  if (!limpo) {
    return {
      valido: false,
      identificadorNormalizado: '',
      erro: 'Informe seu usuário (e-mail, matrícula de servidor ou CPF).',
    };
  }

  if (limpo.includes('@')) {
    const resEmail = validarEmail(limpo);
    return {
      valido: resEmail.valido,
      identificadorNormalizado: resEmail.emailNormalizado,
      ...(resEmail.erro ? { erro: resEmail.erro } : {}),
    };
  }

  if (!/^[0-9.\-\s]+$/.test(limpo)) {
    return {
      valido: false,
      identificadorNormalizado: limpo,
      erro: 'Informe um e-mail (Admin Geral), matrícula numérica (Admin) ou CPF válido (Bolsista).',
    };
  }

  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length < 5 || digitos.length > 15) {
    return {
      valido: false,
      identificadorNormalizado: digitos,
      erro: 'Matrícula (5 a 15 dígitos) ou CPF (11 dígitos) inválido.',
    };
  }

  if (digitos.length === 11) {
    const cpfRes = validarCpf(digitos);
    if (cpfRes.valido) {
      return {
        valido: true,
        identificadorNormalizado: cpfRes.cpfFormatado,
      };
    }
  }

  return { valido: true, identificadorNormalizado: digitos };
}

export function obterIdentificadorUsuario(
  usuario: Pick<
    UsuarioSistema,
    'perfil' | 'email' | 'matricula' | 'cpf' | 'identificadorLogin'
  >
): string {
  if (usuario.identificadorLogin) return usuario.identificadorLogin;
  if (usuario.perfil === 'superadmin') return usuario.email || '';
  if (usuario.perfil === 'admin') return usuario.matricula || usuario.email || '';
  return usuario.cpf || usuario.email || '';
}

export function obterRotuloIdentificador(perfil: PerfilUsuario): string {
  switch (perfil) {
    case 'superadmin':
      return 'E-mail';
    case 'admin':
      return 'Matrícula (servidor)';
    case 'bolsista':
      return 'CPF';
  }
}

/**
 * Determina o perfil inicial com menor privilégio; nunca eleva contas a administrador geral pelo e-mail.
 */
export function determinarPerfilInicial(
  _emailBruto: string,
  perfilSolicitado?: 'admin' | 'bolsista'
): 'admin' | 'bolsista' {
  if (perfilSolicitado === 'admin') {
    return 'admin';
  }
  return 'bolsista';
}

/**
 * Retorna a data local de hoje no formato AAAA-MM-DD.
 */
export function obterDataHojeISO(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

/**
 * Soma N dias a uma data e retorna AAAA-MM-DD.
 */
export function adicionarDiasISO(dias: number, base: Date = new Date()): string {
  const copia = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias);
  return obterDataHojeISO(copia);
}

/**
 * Converte AAAA-MM-DD para Date local às 00:00:00 sem deslocamento de fuso.
 */
export function parseDataLocalISO(dataISO: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataISO.trim());
  if (!match) return null;
  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);
  const dt = new Date(ano, mes - 1, dia);
  if (
    dt.getFullYear() !== ano ||
    dt.getMonth() !== mes - 1 ||
    dt.getDate() !== dia
  ) {
    return null;
  }
  return dt;
}

/**
 * Calcula a diferença em dias inteiros entre dataAlvoISO e hojeISO (positivo = futuro, negativo = expirado).
 */
export function calcularDiferencaDias(
  dataAlvoISO: string,
  hojeISO: string = obterDataHojeISO()
): number | null {
  const alvo = parseDataLocalISO(dataAlvoISO);
  const hoje = parseDataLocalISO(hojeISO);
  if (!alvo || !hoje) return null;
  const msPorDia = 24 * 60 * 60 * 1000;
  return Math.round((alvo.getTime() - hoje.getTime()) / msPorDia);
}

/**
 * Formata datas AAAA-MM-DD ou ISO 8601 no padrão brasileiro dd/mm/aaaa.
 */
export function formatarDataBR(valor?: string | null): string {
  if (!valor) return '';
  const matchSimples = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (matchSimples) {
    return `${matchSimples[3]}/${matchSimples[2]}/${matchSimples[1]}`;
  }

  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) {
    return '';
  }
  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = data.getFullYear();
  return `${dia}/${mes}/${ano}`;
}

/**
 * Verifica se o usuário (especialmente bolsista) está ativo e dentro da validade.
 */
export function verificarExpiracaoUsuario(
  usuario: Pick<UsuarioSistema, 'email' | 'perfil' | 'ativo' | 'acessoValidoAte'>,
  agora: Date = new Date()
): {
  bloqueado: boolean;
  motivo?: 'inativo' | 'expirado' | 'sem_validade';
  dataFormatada?: string;
  mensagem?: string;
} {
  if (usuario.perfil === 'superadmin') {
    return { bloqueado: false };
  }

  if (!usuario.ativo) {
    return {
      bloqueado: true,
      motivo: 'inativo',
      mensagem: 'Sua conta foi desativada. Procure um administrador.',
    };
  }

  if (usuario.perfil === 'admin') {
    return { bloqueado: false };
  }

  if (!usuario.acessoValidoAte || !parseDataLocalISO(usuario.acessoValidoAte)) {
    return {
      bloqueado: true,
      motivo: 'sem_validade',
      mensagem: 'Seu acesso de bolsista não possui data de validade definida. Procure um administrador.',
    };
  }

  const hojeISO = obterDataHojeISO(agora);
  const dataFormatada = formatarDataBR(usuario.acessoValidoAte);
  if (hojeISO > usuario.acessoValidoAte) {
    return {
      bloqueado: true,
      motivo: 'expirado',
      dataFormatada,
      mensagem: `Seu acesso expirou em ${dataFormatada}. Procure um administrador.`,
    };
  }

  return { bloqueado: false, dataFormatada };
}

export type StatusVisualBolsista = 'ativo' | 'perto_expirar' | 'expirado' | 'inativo';

/**
 * Calcula indicador visual de status do bolsista para o painel administrativo.
 */
export function obterStatusVisualBolsista(
  acessoValidoAte: string | null,
  ativo: boolean,
  agora: Date = new Date()
): { status: StatusVisualBolsista; diasRestantes: number | null; rotulo: string } {
  if (!ativo) {
    return { status: 'inativo', diasRestantes: null, rotulo: 'Inativo' };
  }
  if (!acessoValidoAte) {
    return { status: 'expirado', diasRestantes: null, rotulo: 'Sem validade' };
  }
  const hojeISO = obterDataHojeISO(agora);
  const diff = calcularDiferencaDias(acessoValidoAte, hojeISO);
  if (diff === null) {
    return { status: 'expirado', diasRestantes: null, rotulo: 'Data inválida' };
  }
  if (diff < 0) {
    return { status: 'expirado', diasRestantes: diff, rotulo: 'Expirado' };
  }
  if (diff === 0) {
    return { status: 'perto_expirar', diasRestantes: 0, rotulo: 'Expira hoje' };
  }
  if (diff <= DIAS_ALERTA_EXPIRACAO) {
    return {
      status: 'perto_expirar',
      diasRestantes: diff,
      rotulo: `Expira em ${diff} ${diff === 1 ? 'dia' : 'dias'}`,
    };
  }
  return { status: 'ativo', diasRestantes: diff, rotulo: 'Ativo' };
}

/**
 * Regras estritas de RBAC para ações no painel administrativo.
 * Garante que o administrador geral nunca possa ser removido nem rebaixado,
 * e que administradores comuns não alterem o administrador geral.
 */
export function podeGerenciarUsuario(
  ator: Pick<UsuarioSistema, 'email' | 'perfil'>,
  alvo: Pick<UsuarioSistema, 'email' | 'perfil'>,
  acao: 'editar' | 'alternar_ativo' | 'remover'
): boolean {
  if (ator.perfil !== 'superadmin' && ator.perfil !== 'admin') {
    return false;
  }

  // O administrador geral é protegido contra remoção, desativação ou rebaixamento
  if (alvo.perfil === 'superadmin') {
    return false;
  }

  if (ator.perfil === 'superadmin') {
    return true;
  }

  // Administrador comum pode gerenciar bolsistas (validade/ativação/arquivamento)
  if (alvo.perfil === 'bolsista') {
    return true;
  }

  // Administrador comum não remove nem altera outro administrador
  void acao;
  return false;
}

/**
 * Define quem tem permissão para criar novos perfis administrativos ou operacionais.
 */
export function podeCriarPerfil(
  atorPerfil: PerfilUsuario,
  perfilAlvo: 'admin' | 'bolsista'
): boolean {
  if (atorPerfil === 'superadmin') {
    return perfilAlvo === 'admin' || perfilAlvo === 'bolsista';
  }
  if (atorPerfil === 'admin') {
    return perfilAlvo === 'bolsista';
  }
  return false;
}

/**
 * Valida requisitos mínimos de complexidade para senhas do SIGAP.
 */
export function validarForcaSenha(senha: string): {
  valido: boolean;
  erro?: string;
} {
  if (!senha || senha.length < TAMANHO_MINIMO_SENHA) {
    return {
      valido: false,
      erro: `A senha deve ter pelo menos ${TAMANHO_MINIMO_SENHA} caracteres.`,
    };
  }
  if (senha.length > 128) {
    return { valido: false, erro: 'A senha deve ter no máximo 128 caracteres.' };
  }
  if (!/[A-Za-z]/.test(senha) || !/[0-9]/.test(senha)) {
    return {
      valido: false,
      erro: 'A senha deve combinar letras e números.',
    };
  }
  return { valido: true };
}

/**
 * Valida cadastro de administrador (por matrícula) ou bolsista (por CPF) pelo painel administrativo.
 */
export function validarCadastroUsuarioAdmin(input: {
  nome: string;
  matricula?: string;
  cpf?: string;
  email?: string;
  perfil: 'admin' | 'bolsista';
  acessoValidoAte?: string | null;
  senha?: string;
  exigirSenha?: boolean;
  hojeISO?: string;
}): {
  valido: boolean;
  erro?: string;
  dadosLimpos?: {
    nome: string;
    matricula?: string;
    cpf?: string;
    perfil: 'admin' | 'bolsista';
    acessoValidoAte: string | null;
    senha?: string;
  };
} {
  const nome = sanitizarTexto(input.nome, 80);
  if (!nome) {
    return { valido: false, erro: 'Informe o nome completo do usuário.' };
  }

  let matricula: string | undefined;
  let cpf: string | undefined;
  let acessoValidoAte: string | null = null;

  if (input.perfil === 'admin') {
    const matRes = validarMatricula(input.matricula || '');
    if (!matRes.valido) {
      return {
        valido: false,
        erro:
          matRes.erro ||
          'Informe a matrícula de servidor (5 a 15 dígitos numéricos).',
      };
    }
    matricula = matRes.matriculaLimpa;
  } else {
    const cpfRes = validarCpf(input.cpf || '');
    if (!cpfRes.valido) {
      return {
        valido: false,
        erro: cpfRes.erro || 'Informe um CPF válido com 11 dígitos.',
      };
    }
    cpf = cpfRes.cpfFormatado;

    const dataLimpa = sanitizarTexto(input.acessoValidoAte || '', 10);
    if (!dataLimpa || !parseDataLocalISO(dataLimpa)) {
      return {
        valido: false,
        erro: 'Informe uma data válida em "Acesso válido até" para o bolsista.',
      };
    }
    const hoje = input.hojeISO || obterDataHojeISO();
    if (dataLimpa < hoje) {
      return {
        valido: false,
        erro: 'A data de validade do bolsista não pode ser anterior a hoje.',
      };
    }
    acessoValidoAte = dataLimpa;
  }

  const senha = input.senha || '';
  if (input.exigirSenha || senha.length > 0) {
    const forca = validarForcaSenha(senha);
    if (!forca.valido) {
      return { valido: false, erro: forca.erro };
    }
  }

  return {
    valido: true,
    dadosLimpos: {
      nome,
      ...(matricula ? { matricula } : {}),
      ...(cpf ? { cpf } : {}),
      perfil: input.perfil,
      acessoValidoAte,
      ...(senha ? { senha } : {}),
    },
  };
}

/**
 * Valida alteração ou redefinição de senha.
 */
export function validarAlteracaoSenha(params: {
  novaSenha: string;
  confirmarSenha: string;
  senhaAtual?: string;
  exigirAtual?: boolean;
}): { valido: boolean; erro?: string } {
  if (params.exigirAtual && !params.senhaAtual) {
    return { valido: false, erro: 'Informe sua senha atual.' };
  }
  const forca = validarForcaSenha(params.novaSenha);
  if (!forca.valido) {
    return { valido: false, erro: forca.erro };
  }
  if (params.novaSenha !== params.confirmarSenha) {
    return { valido: false, erro: 'A confirmação da nova senha não confere.' };
  }
  return { valido: true };
}

export function rotuloPerfil(perfil: PerfilUsuario): string {
  switch (perfil) {
    case 'superadmin':
      return 'Administrador geral';
    case 'admin':
      return 'Administrador';
    case 'bolsista':
      return 'Bolsista';
  }
}

export function rotuloFuncaoUsuario(usuario: {
  perfil: PerfilUsuario;
  funcao?: string | null;
}): string {
  const funcaoLimpa = (usuario.funcao || '').trim();
  return funcaoLimpa || rotuloPerfil(usuario.perfil);
}

/**
 * Formata o local de um objeto para exibição e exportação, incluindo
 * a especificação digitada quando "Outro local" for selecionado.
 */
export function formatarLocalItem(
  item: Pick<ItemAchado, 'local' | 'localOutro' | 'sala'>,
  incluirSala: boolean = true
): string {
  const base =
    item.local === 'Outro' && item.localOutro
      ? `Outro · ${item.localOutro}`
      : item.local === 'Outro'
        ? 'Outro local'
        : item.local;

  if (incluirSala && item.sala) {
    return `${base} (${item.sala})`;
  }
  return base;
}

/**
 * Formata o nome e o vínculo (Aluno, Servidor ou Terceirizado) de quem encontrou.
 */
export function formatarEncontradoPorItem(
  item: Pick<ItemAchado, 'encontradoPor' | 'encontradoPorTipo'>
): string {
  const nome = (item.encontradoPor || '').trim();
  const tipo = item.encontradoPorTipo;

  if (nome && tipo) {
    const jaContemVinculo = new RegExp(`\\(${tipo}\\)`, 'i').test(nome);
    return jaContemVinculo ? nome : `${nome} (${tipo})`;
  }
  if (nome) return nome;
  if (tipo) return tipo;
  return '';
}

/**
 * Resolve automaticamente o nome do usuário responsável pelo registro ou devolução
 * exclusivamente a partir da sessão autenticada.
 */
export function resolverResponsavelSessao(usuario: {
  nome?: string;
  email?: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
}): string {
  const nome = sanitizarTexto(usuario.nome || '', 120);
  if (nome) return nome;
  return sanitizarTexto(
    usuario.identificadorLogin ||
      usuario.matricula ||
      usuario.cpf ||
      usuario.email ||
      '',
    120
  );
}

/**
 * Valida os campos do formulário de cadastro de objeto encontrado.
 */
export function validarNovoItem(input: NovoItemInput): {
  valido: boolean;
  erros: Partial<Record<keyof NovoItemInput, string>>;
  dadosLimpos: {
    nome: string;
    descricao: string;
    local: LocalAchado;
    localOutro?: string;
    sala: string;
    turno: Turno;
    dataAchado: string;
    encontradoPor: string;
    encontradoPorTipo: TipoEncontradoPor;
    encontradoPorMatricula?: string;
    fotoUrl: string;
  } | null;
} {
  const erros: Partial<Record<keyof NovoItemInput, string>> = {};

  const nome = sanitizarTexto(input.nome, 60);
  const descricao = sanitizarTexto(input.descricao, 200);
  const localOutro = sanitizarTexto(input.localOutro || '', 80);
  const sala = sanitizarTexto(input.sala, 30);
  const dataAchado = sanitizarTexto(input.dataAchado, 10);
  const encontradoPor = sanitizarTexto(input.encontradoPor || '', 80);
  const encontradoPorTipo = VINCULOS_ENCONTRADO_POR.includes(
    input.encontradoPorTipo as TipoEncontradoPor
  )
    ? (input.encontradoPorTipo as TipoEncontradoPor)
    : undefined;
  const encontradoPorMatriculaBruta = sanitizarTexto(
    input.encontradoPorMatricula || '',
    30
  );
  const fotoBruta = typeof input.fotoUrl === 'string' ? input.fotoUrl.trim() : '';
  const fotoUrl = sanitizarUrlImagem(fotoBruta);

  if (!nome) {
    erros.nome = 'Informe o nome do objeto.';
  }

  if (!fotoBruta) {
    erros.fotoUrl = MENSAGEM_FOTO_OBRIGATORIA;
  } else if (!fotoUrl) {
    erros.fotoUrl =
      'A fotografia informada é inválida, corrompida ou genérica. Anexe uma foto real em PNG, JPEG ou WebP.';
  }

  if (!input.local || !LOCAIS_OPCOES.includes(input.local as LocalAchado)) {
    erros.local = 'Selecione o local onde o objeto foi encontrado.';
  } else if (input.local === 'Outro' && !localOutro) {
    erros.localOutro = 'Digite onde o objeto foi encontrado.';
  }

  if (!dataAchado || !parseDataLocalISO(dataAchado)) {
    erros.dataAchado = 'Informe uma data válida.';
  }

  if (!input.turno || !TURNOS_OPCOES.includes(input.turno as Turno)) {
    erros.turno = 'Selecione o turno.';
  }

  if (!encontradoPorTipo) {
    erros.encontradoPorTipo =
      'Selecione o vínculo de quem encontrou (Aluno, Servidor ou Terceirizado).';
  }

  let encontradoPorMatricula: string | undefined;
  if (encontradoPorMatriculaBruta && encontradoPorTipo === 'Aluno') {
    const matriculaCheck = validarMatricula(encontradoPorMatriculaBruta);
    if (!matriculaCheck.valido) {
      erros.encontradoPorMatricula = matriculaCheck.erro;
    } else {
      encontradoPorMatricula = matriculaCheck.matriculaLimpa;
    }
  }

  const valido = Object.keys(erros).length === 0;
  if (!valido || !encontradoPorTipo || !fotoUrl) {
    return { valido: false, erros, dadosLimpos: null };
  }

  return {
    valido: true,
    erros: {},
    dadosLimpos: {
      nome,
      descricao,
      local: input.local as LocalAchado,
      ...(input.local === 'Outro' && localOutro ? { localOutro } : {}),
      sala,
      turno: input.turno as Turno,
      dataAchado,
      encontradoPor,
      encontradoPorTipo,
      ...(encontradoPorMatricula ? { encontradoPorMatricula } : {}),
      fotoUrl,
    },
  };
}

/**
 * Valida matrícula estudantil: apenas números, de 5 a 15 dígitos.
 */
export function validarMatricula(matriculaBruta: string): {
  valido: boolean;
  matriculaLimpa: string;
  erro?: string;
} {
  const matricula = sanitizarTexto(matriculaBruta, 30);
  if (!/^[0-9]{5,15}$/.test(matricula)) {
    return {
      valido: false,
      matriculaLimpa: matricula,
      erro: 'Use apenas números, de 5 a 15 dígitos.',
    };
  }
  return { valido: true, matriculaLimpa: matricula };
}

/**
 * Formata dígitos de CPF no padrão 000.000.000-00 durante a digitação.
 */
export function formatarCpf(cpfBruto: string): string {
  const digitos = String(cpfBruto || '').replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

/**
 * Valida CPF brasileiro (11 dígitos e dígitos verificadores).
 */
export function validarCpf(cpfBruto: string): {
  valido: boolean;
  cpfFormatado: string;
  erro?: string;
} {
  const digitos = String(cpfBruto || '').replace(/\D/g, '');
  if (digitos.length !== 11 || /^(\d)\1{10}$/.test(digitos)) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: 'Informe um CPF válido com 11 dígitos.',
    };
  }

  let soma = 0;
  for (let i = 0; i < 9; i += 1) {
    soma += Number(digitos[i]) * (10 - i);
  }
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[9])) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: 'O CPF informado não é válido.',
    };
  }

  soma = 0;
  for (let i = 0; i < 10; i += 1) {
    soma += Number(digitos[i]) * (11 - i);
  }
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digitos[10])) {
    return {
      valido: false,
      cpfFormatado: formatarCpf(digitos),
      erro: 'O CPF informado não é válido.',
    };
  }

  return { valido: true, cpfFormatado: formatarCpf(digitos) };
}

/**
 * Valida contato (e-mail ou telefone) para devolução a público externo.
 */
export function validarContatoExterno(contatoBruto: string): {
  valido: boolean;
  contatoLimpo: string;
  erro?: string;
} {
  const contato = sanitizarTexto(contatoBruto, 160);
  if (!contato) {
    return {
      valido: false,
      contatoLimpo: '',
      erro: 'Informe um e-mail ou telefone para contato.',
    };
  }

  if (contato.includes('@')) {
    const emailRes = validarEmail(contato);
    if (!emailRes.valido) {
      return {
        valido: false,
        contatoLimpo: contato,
        erro: 'Informe um e-mail válido ou telefone com DDD.',
      };
    }
    return { valido: true, contatoLimpo: emailRes.emailNormalizado };
  }

  const digitos = contato.replace(/\D/g, '');
  if (!/^[0-9()\s+\-.]+$/.test(contato) || digitos.length < 8 || digitos.length > 13) {
    return {
      valido: false,
      contatoLimpo: contato,
      erro: 'Informe um e-mail válido ou telefone com DDD.',
    };
  }

  return { valido: true, contatoLimpo: contato };
}

/**
 * Formata os dados completos de quem recebeu o objeto devolvido.
 */
export function formatarDonoItem(
  item: Pick<
    ItemAchado,
    'donoNome' | 'donoTipo' | 'donoMatricula' | 'donoCpf' | 'donoContato'
  >
): string {
  const nome = (item.donoNome || '').trim();
  const tipo = item.donoTipo;
  const principal =
    nome && tipo ? `${nome} (${tipo})` : nome || tipo || '';

  const detalhes: string[] = [];
  if (principal) detalhes.push(principal);
  if (item.donoMatricula) detalhes.push(`matrícula ${item.donoMatricula}`);
  if (item.donoCpf) detalhes.push(`CPF ${item.donoCpf}`);
  if (item.donoContato) detalhes.push(item.donoContato);

  return detalhes.join(' · ');
}

/**
 * Valida os dados do modal "Devolver objeto" de acordo com o vínculo do dono.
 */
export function validarDevolucao(input: DevolucaoInput): {
  valido: boolean;
  erros: Partial<Record<keyof DevolucaoInput, string>>;
  dadosLimpos: {
    donoTipo: TipoDono;
    donoNome: string;
    donoMatricula?: string;
    donoCpf?: string;
    donoContato?: string;
  } | null;
} {
  const erros: Partial<Record<keyof DevolucaoInput, string>> = {};
  const donoTipo = VINCULOS_DONO.includes(input.donoTipo as TipoDono)
    ? (input.donoTipo as TipoDono)
    : undefined;
  const donoNome = sanitizarTexto(input.donoNome, 80);

  if (!donoTipo) {
    erros.donoTipo =
      'Selecione se o dono é Aluno, Servidor, Terceirizado ou Público externo.';
  }

  if (!donoNome) {
    erros.donoNome = 'Informe o nome completo de quem está retirando o objeto.';
  }

  let donoMatricula: string | undefined;
  let donoCpf: string | undefined;
  let donoContato: string | undefined;

  if (donoTipo === 'Aluno') {
    const matriculaRes = validarMatricula(input.donoMatricula || '');
    if (!matriculaRes.valido) {
      erros.donoMatricula = matriculaRes.erro;
    } else {
      donoMatricula = matriculaRes.matriculaLimpa;
    }
  } else if (donoTipo === 'Público externo') {
    const cpfRes = validarCpf(input.donoCpf || '');
    if (!cpfRes.valido) {
      erros.donoCpf = cpfRes.erro;
    } else {
      donoCpf = cpfRes.cpfFormatado;
    }

    const contatoRes = validarContatoExterno(input.donoContato || '');
    if (!contatoRes.valido) {
      erros.donoContato = contatoRes.erro;
    } else {
      donoContato = contatoRes.contatoLimpo;
    }
  }

  if (Object.keys(erros).length > 0 || !donoTipo) {
    return { valido: false, erros, dadosLimpos: null };
  }

  return {
    valido: true,
    erros: {},
    dadosLimpos: {
      donoTipo,
      donoNome,
      ...(donoMatricula ? { donoMatricula } : {}),
      ...(donoCpf ? { donoCpf } : {}),
      ...(donoContato ? { donoContato } : {}),
    },
  };
}

/**
 * Extrai o número inteiro de um código no formato SIG-XXXX.
 */
export function extrairNumeroCodigo(codigo: string): number {
  const match = /^SIG-(\d+)$/.exec(codigo.trim().toUpperCase());
  if (!match) return 0;
  return Number.parseInt(match[1], 10) || 0;
}

/**
 * Gera o próximo código sequencial SIG-XXXX sem jamais repetir códigos existentes.
 */
export function gerarProximoCodigo(
  itensExistentes: Pick<ItemAchado, 'codigo'>[],
  ultimoContador: number = 0
): { codigo: string; proximoNumero: number } {
  let maior = Math.max(0, Math.floor(ultimoContador));
  for (const item of itensExistentes) {
    const num = extrairNumeroCodigo(item.codigo);
    if (num > maior) {
      maior = num;
    }
  }
  const proximoNumero = maior + 1;
  const codigo = `SIG-${String(proximoNumero).padStart(4, '0')}`;
  return { codigo, proximoNumero };
}

/**
 * Filtra por texto (objeto, local, descrição ou código), situação e turno,
 * retornando os itens ordenados do mais recente para o mais antigo.
 */
export function filtrarItens(
  itens: ItemAchado[],
  filtros: FiltrosItens,
  opcoes?: { exibirDadosSensiveis?: boolean }
): ItemAchado[] {
  const termo = filtros.busca.trim().toLowerCase();
  const exibirSensiveis = opcoes?.exibirDadosSensiveis !== false;

  const filtrados = itens.filter((item) => {
    if (filtros.status !== 'todos' && item.status !== filtros.status) {
      return false;
    }
    if (filtros.turno !== 'todos' && item.turno !== filtros.turno) {
      return false;
    }
    if (!termo) {
      return true;
    }
    const alvo = [
      item.codigo,
      item.nome,
      item.local,
      item.localOutro || '',
      item.sala,
      item.descricao,
      item.encontradoPor || '',
      item.encontradoPorTipo || '',
      exibirSensiveis ? item.encontradoPorMatricula || '' : '',
      item.registradoPor || '',
      item.donoNome || '',
      item.donoTipo || '',
    ]
      .join(' ')
      .toLowerCase();
    return alvo.includes(termo);
  });

  return [...filtrados].sort((a, b) => {
    const numA = extrairNumeroCodigo(a.codigo);
    const numB = extrairNumeroCodigo(b.codigo);
    if (numA !== numB) {
      return numB - numA;
    }
    return b.criadoEm.localeCompare(a.criadoEm);
  });
}

/**
 * Escapa uma célula CSV para separador `;` e protege contra fórmulas de planilha.
 */
function escaparCelulaCsv(valor: string): string {
  let texto = String(valor ?? '').replace(/\r?\n/g, ' ');
  if (/^[=+\-@\t\r]/.test(texto)) {
    texto = `'${texto}`;
  }
  if (texto.includes(';') || texto.includes('"')) {
    return `"${texto.replace(/"/g, '""')}"`;
  }
  return texto;
}

/**
 * Gera conteúdo CSV separado por ponto e vírgula em UTF-8 com BOM para Excel,
 * mascarando documentos e contatos quando o perfil não possui permissão completa.
 */
export function gerarCsvItens(
  itens: ItemAchado[],
  opcoes?: { exibirDadosSensiveis?: boolean }
): string {
  const exibirSensiveis = opcoes?.exibirDadosSensiveis !== false;
  const cabecalho = [
    'Código',
    'Objeto',
    'Local',
    'Sala',
    'Turno',
    'Data do achado',
    'Encontrado por',
    'Matrícula (encontrado por)',
    'Registrado por',
    'Situação',
    'Nome do dono',
    'Matrícula do dono',
    'Data da devolução',
    'Vínculo do dono',
    'CPF do dono',
    'Contato do dono',
    'Foto',
  ];

  const linhas = itens.map((item) => {
    const situacao =
      item.status === 'devolvido' ? 'Devolvido' : 'Aguardando dono';
    return [
      escaparCelulaCsv(item.codigo),
      escaparCelulaCsv(item.nome),
      escaparCelulaCsv(formatarLocalItem(item, false)),
      escaparCelulaCsv(item.sala || ''),
      escaparCelulaCsv(item.turno),
      escaparCelulaCsv(formatarDataBR(item.dataAchado)),
      escaparCelulaCsv(formatarEncontradoPorItem(item)),
      escaparCelulaCsv(mascararMatricula(item.encontradoPorMatricula, exibirSensiveis)),
      escaparCelulaCsv(item.registradoPor || ''),
      escaparCelulaCsv(situacao),
      escaparCelulaCsv(item.donoNome || ''),
      escaparCelulaCsv(mascararMatricula(item.donoMatricula, exibirSensiveis)),
      escaparCelulaCsv(item.devolvidoEm ? formatarDataBR(item.devolvidoEm) : ''),
      escaparCelulaCsv(item.donoTipo || ''),
      escaparCelulaCsv(mascararCpf(item.donoCpf, exibirSensiveis)),
      escaparCelulaCsv(mascararContato(item.donoContato, exibirSensiveis)),
      escaparCelulaCsv(sanitizarUrlImagem(item.fotoUrl) || ''),
    ].join(';');
  });

  return `\uFEFF${[cabecalho.join(';'), ...linhas].join('\r\n')}`;
}

/**
 * Retorna a atualização mais recente cadastrada no histórico de versões.
 */
export function obterAtualizacaoAtual(
  historico: RegistroAtualizacao[]
): RegistroAtualizacao | null {
  if (!Array.isArray(historico) || historico.length === 0) {
    return null;
  }
  return historico[0];
}

/**
 * Determina se a tela de novidades deve ser exibida comparando a versão atual
 * com a última versão confirmada pelo usuário.
 */
export function precisaExibirAtualizacao(
  versaoAtual: string,
  versaoVista?: string | null
): boolean {
  const atual = typeof versaoAtual === 'string' ? versaoAtual.trim() : '';
  if (!atual) return false;
  const vista = typeof versaoVista === 'string' ? versaoVista.trim() : '';
  return vista !== atual;
}

/**
 * Define se o modal de novidades deve abrir automaticamente na sessão.
 * Visitantes não autenticados e fluxos essenciais de acesso nunca recebem
 * exibição automática; apenas usuários autenticados com versão ainda não vista.
 */
export function deveExibirAtualizacaoAutomatica(params: {
  usuarioUid?: string | null;
  versaoAtual: string;
  versaoVistaUsuario?: string | null;
  tutorialPendente?: boolean;
  autostart?: boolean;
  resetToken?: string | null;
  dispensadaNaSessao?: boolean;
  rotaPublicaDireta?: boolean;
}): boolean {
  if (!params.usuarioUid || !String(params.usuarioUid).trim()) {
    return false;
  }
  if (
    params.autostart ||
    params.tutorialPendente ||
    params.dispensadaNaSessao ||
    params.rotaPublicaDireta
  ) {
    return false;
  }
  if (typeof params.resetToken === 'string' && params.resetToken.trim() !== '') {
    return false;
  }
  return precisaExibirAtualizacao(params.versaoAtual, params.versaoVistaUsuario);
}

/**
 * Mascara matrícula estudantil para exibição restrita em cartões de bolsistas.
 */
export function mascararMatricula(
  matricula?: string,
  exibirCompleto: boolean = true
): string {
  const limpa = String(matricula || '').trim();
  if (!limpa) return '';
  if (exibirCompleto) return limpa;
  if (limpa.length <= 4) return '••••';
  return `${'•'.repeat(limpa.length - 4)}${limpa.slice(-4)}`;
}

/**
 * Mascara CPF mantendo apenas os dois últimos dígitos verificadores quando restrito.
 */
export function mascararCpf(
  cpf?: string,
  exibirCompleto: boolean = true
): string {
  const limpo = String(cpf || '').trim();
  if (!limpo) return '';
  if (exibirCompleto) return limpo;
  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length === 11) {
    return `•••.•••.••${digitos.slice(8, 9)}-${digitos.slice(9, 11)}`;
  }
  return '•••.•••.•••-••';
}

/**
 * Oculta detalhes diretos de contato pessoal quando o perfil não possui acesso completo.
 */
export function mascararContato(
  contato?: string,
  exibirCompleto: boolean = true
): string {
  const limpo = String(contato || '').trim();
  if (!limpo) return '';
  if (exibirCompleto) return limpo;
  if (limpo.includes('@')) {
    const [usuario, dominio] = limpo.split('@');
    const prefixo = usuario.slice(0, Math.min(2, usuario.length));
    return `${prefixo}•••@${dominio || '•••'}`;
  }
  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length >= 4) {
    return `••••-${digitos.slice(-4)}`;
  }
  return 'contato restrito';
}

/**
 * Verifica os magic bytes de arquivos raster permitidos (PNG, JPEG, WebP),
 * rejeitando arquivos renomeados ou formatos vetoriais (como SVG).
 */
export function detectarTipoImagemPorBytes(
  bytes: Uint8Array
): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (!bytes || bytes.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }
  // WebP: "RIFF" .... "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Formata os dados de devolução com máscara automática de documentos/contato
 * conforme o nível de permissão do usuário autenticado.
 */
export function formatarDonoItemSeguro(
  item: Pick<
    ItemAchado,
    'donoNome' | 'donoTipo' | 'donoMatricula' | 'donoCpf' | 'donoContato'
  >,
  exibirDadosSensiveis: boolean
): string {
  if (exibirDadosSensiveis) {
    return formatarDonoItem(item);
  }
  const nome = (item.donoNome || '').trim();
  const tipo = item.donoTipo;
  const principal =
    nome && tipo ? `${nome} (${tipo})` : nome || tipo || '';

  const detalhes: string[] = [];
  if (principal) detalhes.push(principal);
  if (item.donoMatricula) {
    detalhes.push(`matrícula ${mascararMatricula(item.donoMatricula, false)}`);
  }
  if (item.donoCpf) {
    detalhes.push(`CPF ${mascararCpf(item.donoCpf, false)}`);
  }
  if (item.donoContato) {
    detalhes.push(mascararContato(item.donoContato, false));
  }

  return detalhes.join(' · ');
}

/**
 * Define se a animação de entrada com o logo do SIGAP deve iniciar na abertura da página.
 * Executa uma vez por sessão de navegação, sendo ignorada se já exibida na sessão,
 * com ?autostart=1 ou em link de redefinição de senha.
 */
export function deveExibirAnimacaoEntrada(params: {
  autostart?: string | boolean | null;
  resetToken?: string | null;
  jaExibidaSessao?: boolean | null;
}): boolean {
  if (params.jaExibidaSessao === true) {
    return false;
  }
  if (params.autostart === true || params.autostart === '1' || params.autostart === 'true') {
    return false;
  }
  if (typeof params.resetToken === 'string' && params.resetToken.trim() !== '') {
    return false;
  }
  return true;
}

/**
 * Calcula a duração (ms) antes da transição de saída da animação de entrada,
 * respeitando a preferência do sistema por movimento reduzido.
 */
export function obterDuracaoAnimacaoEntradaMs(
  prefereMovimentoReduzido: boolean
): number {
  return prefereMovimentoReduzido ? 700 : 2500;
}

export type RotaAbaSigap =
  | 'objetos'
  | 'acervo'
  | 'admin'
  | 'conta'
  | 'sobre'
  | 'privacidade'
  | 'termos'
  | 'titular';

/**
 * Converte pathname da URL para a seção correspondente do SIGAP.
 */
export function resolverAbaPorCaminho(pathname: string): RotaAbaSigap {
  const normalizado = String(pathname || '/')
    .trim()
    .toLowerCase()
    .replace(/\/+$/, '') || '/';

  switch (normalizado) {
    case '/acervo':
      return 'acervo';
    case '/privacidade':
      return 'privacidade';
    case '/termos':
      return 'termos';
    case '/titular':
      return 'titular';
    case '/sobre':
      return 'sobre';
    case '/conta':
      return 'conta';
    case '/admin':
      return 'admin';
    default:
      return 'objetos';
  }
}

/**
 * Converte a seção ativa para o pathname da History API.
 */
export function caminhoPorAba(aba: RotaAbaSigap): string {
  switch (aba) {
    case 'acervo':
      return '/acervo';
    case 'privacidade':
      return '/privacidade';
    case 'termos':
      return '/termos';
    case 'titular':
      return '/titular';
    case 'sobre':
      return '/sobre';
    case 'conta':
      return '/conta';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export type CampoErroAlegacao =
  | 'tipo'
  | 'nome'
  | 'matricula'
  | 'cpf'
  | 'contato'
  | 'prova'
  | 'declaracao';

function gerarHashHex64(texto: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < texto.length; i += 1) {
    const c = texto.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

export function normalizarNomeChaveAlegacao(nome: string): string {
  return sanitizarTexto(nome, 80)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function gerarChaveSolicitanteAlegacao(params: {
  tipo: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
}): string {
  if (params.tipo === 'Aluno') {
    const mat = sanitizarTexto(params.matricula || '', 30).replace(/\D/g, '');
    return `aluno_${mat}`;
  }
  if (params.tipo === 'Público externo') {
    const cpfDigitos = String(params.cpf || '').replace(/\D/g, '');
    return `externo_${cpfDigitos}`;
  }
  const prefixo = params.tipo === 'Servidor' ? 'servidor' : 'terceirizado';
  const base = `${prefixo}:${normalizarNomeChaveAlegacao(params.nome)}`;
  return `${prefixo}_${gerarHashHex64(base)}`;
}

export function validarNomeSobrenomeAlegacao(nomeBruto: string): {
  valido: boolean;
  nomeLimpo: string;
  erro?: string;
} {
  const nomeLimpo = sanitizarTexto(nomeBruto, 80).replace(/\s+/g, ' ');
  const partes = nomeLimpo.split(' ').filter((p) => p.length >= 2);
  if (!nomeLimpo || partes.length < 2 || nomeLimpo.length < 4) {
    return {
      valido: false,
      nomeLimpo,
      erro: 'Informe seu nome completo (pelo menos nome e sobrenome).',
    };
  }
  return { valido: true, nomeLimpo };
}

export function validarProvaAlegacao(provaBruta: string): {
  valido: boolean;
  provaLimpa: string;
  erro?: string;
} {
  const textoSemTags = sanitizarTexto(provaBruta);
  if (textoSemTags.length > 300) {
    return {
      valido: false,
      provaLimpa: textoSemTags.slice(0, 300),
      erro: 'A descrição da prova deve ter no máximo 300 caracteres.',
    };
  }
  if (textoSemTags.length < 10) {
    return {
      valido: false,
      provaLimpa: textoSemTags,
      erro: 'Explique como você prova que é o dono com pelo menos 10 caracteres.',
    };
  }
  return { valido: true, provaLimpa: textoSemTags };
}

export function validarAlegacaoCompleta(input: {
  tipo?: TipoDono | '';
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  prova: string;
  declarouVerdade: boolean;
}): {
  valido: boolean;
  erros: string[];
  errosCampos: Partial<Record<CampoErroAlegacao, string>>;
  dadosLimpos: {
    tipo: TipoDono;
    nome: string;
    matricula?: string;
    cpf?: string;
    contato?: string;
    chaveSolicitante: string;
    prova: string;
  } | null;
} {
  const erros: string[] = [];
  const errosCampos: Partial<Record<CampoErroAlegacao, string>> = {};

  const tipoResolvido =
    input.tipo === undefined
      ? 'Aluno'
      : VINCULOS_DONO.includes(input.tipo as TipoDono)
        ? (input.tipo as TipoDono)
        : undefined;

  if (!tipoResolvido) {
    const msg =
      'Selecione seu vínculo (Aluno, Servidor, Terceirizado ou Público externo).';
    erros.push(msg);
    errosCampos.tipo = msg;
  }

  const nomeRes = validarNomeSobrenomeAlegacao(input.nome);
  if (!nomeRes.valido && nomeRes.erro) {
    erros.push(nomeRes.erro);
    errosCampos.nome = nomeRes.erro;
  }

  let matricula: string | undefined;
  let cpf: string | undefined;
  let contato: string | undefined;

  if (tipoResolvido === 'Aluno') {
    const matBruta = sanitizarTexto(input.matricula || '', 30);
    const matRes = validarMatricula(matBruta);
    if (!matRes.valido) {
      const msg = 'Matrícula inválida: use apenas números, de 5 a 15 dígitos.';
      erros.push(msg);
      errosCampos.matricula = matRes.erro || msg;
    } else {
      matricula = matRes.matriculaLimpa;
    }
  } else if (tipoResolvido === 'Público externo') {
    const cpfRes = validarCpf(input.cpf || '');
    if (!cpfRes.valido) {
      const msg = cpfRes.erro || 'Informe um CPF válido com 11 dígitos.';
      erros.push(msg);
      errosCampos.cpf = msg;
    } else {
      cpf = cpfRes.cpfFormatado;
    }

    const contatoRes = validarContatoExterno(input.contato || '');
    if (!contatoRes.valido) {
      const msg = contatoRes.erro || 'Informe um e-mail ou telefone para contato.';
      erros.push(msg);
      errosCampos.contato = msg;
    } else {
      contato = contatoRes.contatoLimpo;
    }
  }

  const provaRes = validarProvaAlegacao(input.prova);
  if (!provaRes.valido && provaRes.erro) {
    erros.push(provaRes.erro);
    errosCampos.prova = provaRes.erro;
  }

  if (!input.declarouVerdade) {
    const msg =
      'Marque a declaração confirmando que as informações são verdadeiras e que levará documento com foto.';
    erros.push(msg);
    errosCampos.declaracao = msg;
  }

  if (erros.length > 0 || !tipoResolvido) {
    return { valido: false, erros, errosCampos, dadosLimpos: null };
  }

  const chaveSolicitante = gerarChaveSolicitanteAlegacao({
    tipo: tipoResolvido,
    nome: nomeRes.nomeLimpo,
    matricula,
    cpf,
  });

  return {
    valido: true,
    erros: [],
    errosCampos: {},
    dadosLimpos: {
      tipo: tipoResolvido,
      nome: nomeRes.nomeLimpo,
      ...(matricula ? { matricula } : {}),
      ...(cpf ? { cpf } : {}),
      ...(contato ? { contato } : {}),
      chaveSolicitante,
      prova: provaRes.provaLimpa,
    },
  };
}

export function formatarResumoSolicitanteAlegacao(alegacao: {
  tipo?: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
}): string {
  const tipo = alegacao.tipo || (alegacao.matricula ? 'Aluno' : 'Solicitante');
  const partes: string[] = [`${alegacao.nome} (${tipo})`];
  if (tipo === 'Aluno' && alegacao.matricula) {
    partes.push(`Matrícula ${alegacao.matricula}`);
  } else if (tipo === 'Público externo') {
    if (alegacao.cpf) partes.push(`CPF ${alegacao.cpf}`);
    if (alegacao.contato) partes.push(alegacao.contato);
  }
  return partes.join(' · ');
}

export function obterChaveHoraAtualUtc(agora: Date = new Date()): string {
  return `${agora.getUTCFullYear()}_${agora.getUTCMonth() + 1}_${agora.getUTCDate()}_${agora.getUTCHours()}`;
}

export function calcularDiasNoAcervo(
  dataAchadoISO: string,
  hojeISO: string = obterDataHojeISO()
): number {
  const diff = calcularDiferencaDias(dataAchadoISO, hojeISO);
  if (diff === null) return 0;
  return Math.max(0, -diff);
}

export function filtrarItensMaisDe60Dias(
  itens: ItemAchado[],
  hojeISO: string = obterDataHojeISO()
): ItemAchado[] {
  return itens.filter(
    (item) =>
      item.status === 'aguardando' &&
      calcularDiasNoAcervo(item.dataAchado, hojeISO) > 60
  );
}

export type CampoEditavelObjeto =
  | 'nome'
  | 'descricao'
  | 'local'
  | 'localOutro'
  | 'sala'
  | 'turno'
  | 'dataAchado'
  | 'encontradoPor'
  | 'encontradoPorTipo'
  | 'encontradoPorMatricula'
  | 'fotoUrl';

export function podeEditarItemUsuario(
  usuario: Pick<UsuarioSistema, 'uid' | 'perfil'> | null | undefined,
  item: Pick<ItemAchado, 'registradoPorUid'> | null | undefined
): boolean {
  if (!usuario || !item) return false;
  if (usuario.perfil === 'superadmin' || usuario.perfil === 'admin') {
    return true;
  }
  return Boolean(
    usuario.uid && item.registradoPorUid && item.registradoPorUid === usuario.uid
  );
}

export function podeEditarDataAchado(perfil?: PerfilUsuario | null): boolean {
  return perfil === 'superadmin' || perfil === 'admin';
}

export function obterCamposModificadosEdicaoItem(
  original: Pick<
    ItemAchado,
    | 'nome'
    | 'descricao'
    | 'local'
    | 'localOutro'
    | 'sala'
    | 'turno'
    | 'dataAchado'
    | 'encontradoPor'
    | 'encontradoPorTipo'
    | 'encontradoPorMatricula'
    | 'fotoUrl'
  >,
  rascunho: {
    nome: string;
    descricao: string;
    local: LocalAchado | '';
    localOutro?: string;
    sala: string;
    turno: Turno | '';
    dataAchado: string;
    encontradoPor?: string;
    encontradoPorTipo?: TipoEncontradoPor | '';
    encontradoPorMatricula?: string;
    fotoAlterada: boolean;
  }
): Set<CampoEditavelObjeto> {
  const alterados = new Set<CampoEditavelObjeto>();

  if (sanitizarTexto(rascunho.nome, 60) !== sanitizarTexto(original.nome, 60)) {
    alterados.add('nome');
  }
  if (
    sanitizarTexto(rascunho.descricao, 200) !==
    sanitizarTexto(original.descricao || '', 200)
  ) {
    alterados.add('descricao');
  }
  if (rascunho.local !== original.local) {
    alterados.add('local');
  }
  const localOutroOrig =
    original.local === 'Outro'
      ? sanitizarTexto(original.localOutro || '', 80)
      : '';
  const localOutroNovo =
    rascunho.local === 'Outro'
      ? sanitizarTexto(rascunho.localOutro || '', 80)
      : '';
  if (localOutroNovo !== localOutroOrig) {
    alterados.add('localOutro');
  }
  if (
    sanitizarTexto(rascunho.sala, 30) !==
    sanitizarTexto(original.sala || '', 30)
  ) {
    alterados.add('sala');
  }
  if (rascunho.turno !== original.turno) {
    alterados.add('turno');
  }
  if (
    sanitizarTexto(rascunho.dataAchado, 10) !==
    sanitizarTexto(original.dataAchado, 10)
  ) {
    alterados.add('dataAchado');
  }
  if (
    sanitizarTexto(rascunho.encontradoPor || '', 80) !==
    sanitizarTexto(original.encontradoPor || '', 80)
  ) {
    alterados.add('encontradoPor');
  }
  if ((rascunho.encontradoPorTipo || '') !== (original.encontradoPorTipo || '')) {
    alterados.add('encontradoPorTipo');
  }
  const matOrig =
    original.encontradoPorTipo === 'Aluno'
      ? sanitizarTexto(original.encontradoPorMatricula || '', 30)
      : '';
  const matNova =
    rascunho.encontradoPorTipo === 'Aluno'
      ? sanitizarTexto(rascunho.encontradoPorMatricula || '', 30)
      : '';
  if (matNova !== matOrig) {
    alterados.add('encontradoPorMatricula');
  }
  if (rascunho.fotoAlterada) {
    alterados.add('fotoUrl');
  }

  return alterados;
}

