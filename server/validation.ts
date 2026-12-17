export type PerfilUsuario = 'superadmin' | 'admin' | 'bolsista';
export type Turno = 'Matutino' | 'Vespertino' | 'Noturno';
export type LocalAchado =
  | 'Biblioteca'
  | 'Pátio'
  | 'Cantina'
  | 'Quadra'
  | 'Corredor'
  | 'Banheiro'
  | 'Sala de aula'
  | 'Auditório'
  | 'Outro';
export type TipoEncontradoPor = 'Aluno' | 'Servidor' | 'Terceirizado';
export type TipoDono = 'Aluno' | 'Servidor' | 'Terceirizado' | 'Público externo';
export type StatusItem = 'aguardando' | 'devolvido';

export const CAMPUS_ID = 'natal-centro-historico';
export const TAMANHO_MINIMO_SENHA = 8;

export const LOCAIS_OPCOES: readonly LocalAchado[] = [
  'Biblioteca',
  'Pátio',
  'Cantina',
  'Quadra',
  'Corredor',
  'Banheiro',
  'Sala de aula',
  'Auditório',
  'Outro',
];

export const TURNOS_OPCOES: readonly Turno[] = ['Matutino', 'Vespertino', 'Noturno'];
export const VINCULOS_ENCONTRADO_POR: readonly TipoEncontradoPor[] = [
  'Aluno',
  'Servidor',
  'Terceirizado',
];
export const VINCULOS_DONO: readonly TipoDono[] = [
  'Aluno',
  'Servidor',
  'Terceirizado',
  'Público externo',
];

export type SituacaoAlegacaoServidor =
  | 'pendente'
  | 'aprovada'
  | 'recusada'
  | 'encerrada';

export interface AlegacaoServidor {
  id: string;
  itemId: string;
  codigoItem: string;
  nomeItem: string;
  tipo?: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  chaveSolicitante?: string;
  prova: string;
  criadoEm: string;
  situacao: SituacaoAlegacaoServidor;
  analisadaPor?: string;
  analisadaEm?: string;
  motivoRecusa?: string;
}

export interface ItemAchadoServidor {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  local: LocalAchado;
  localOutro?: string;
  sala: string;
  turno: Turno;
  dataAchado: string;
  status: StatusItem;
  fotoUrl?: string;
  campus: string;
  encontradoPor?: string;
  encontradoPorTipo?: TipoEncontradoPor;
  encontradoPorMatricula?: string;
  registradoPor: string;
  registradoPorUid?: string;
  criadoEm: string;
  atualizadoEm?: string;
  atualizadoPor?: string;
  atualizadoPorUid?: string;
  donoNome?: string;
  donoTipo?: TipoDono;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
  devolvidoEm?: string;
  devolvidoPor?: string;
  devolvidoPorUid?: string;
  baixadoEm?: string;
  baixadoPor?: string;
}

export interface AlteracaoCampoObjetoServidor {
  campo: string;
  rotulo: string;
  valorAnterior: string;
  valorNovo: string;
}

export function sanitizarTexto(valor: unknown, maxLength?: number): string {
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

export function normalizarEmail(emailBruto: unknown): string {
  return sanitizarTexto(emailBruto, 160).toLowerCase();
}

export function validarEmail(emailBruto: unknown): {
  valido: boolean;
  emailNormalizado: string;
  erro?: string;
} {
  const email = normalizarEmail(emailBruto);
  if (!email) {
    return { valido: false, emailNormalizado: '', erro: 'Informe seu e-mail.' };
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

export type ResultadoAnaliseIdentificadorLogin =
  | { valido: true; modo: 'email'; emailNormalizado: string }
  | {
      valido: true;
      modo: 'numerico';
      digitos: string;
      ehCpfValido: boolean;
      cpfFormatado?: string;
    }
  | { valido: false; erro: string };

export function analisarIdentificadorLoginServidor(
  bruto: unknown
): ResultadoAnaliseIdentificadorLogin {
  const limpo = sanitizarTexto(bruto, 160);
  if (!limpo) {
    return {
      valido: false,
      erro: 'Informe seu usuário (e-mail do Administrador Geral, matrícula ou CPF).',
    };
  }

  if (limpo.includes('@')) {
    const emailRes = validarEmail(limpo);
    if (!emailRes.valido) {
      return {
        valido: false,
        erro: emailRes.erro || 'Digite um endereço de e-mail válido.',
      };
    }
    return {
      valido: true,
      modo: 'email',
      emailNormalizado: emailRes.emailNormalizado,
    };
  }

  if (!/^[0-9.\-\s]+$/.test(limpo)) {
    return {
      valido: false,
      erro: 'Informe um e-mail (Admin Geral), matrícula numérica (Admin) ou CPF válido (Bolsista).',
    };
  }

  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length < 5 || digitos.length > 15) {
    return {
      valido: false,
      erro: 'Matrícula (5 a 15 dígitos) ou CPF (11 dígitos) inválido.',
    };
  }

  const cpfCheck = digitos.length === 11 ? validarCpf(digitos) : null;
  return {
    valido: true,
    modo: 'numerico',
    digitos,
    ehCpfValido: Boolean(cpfCheck?.valido),
    ...(cpfCheck?.valido ? { cpfFormatado: cpfCheck.cpfFormatado } : {}),
  };
}

export function validarForcaSenha(senha: unknown): {
  valido: boolean;
  erro?: string;
} {
  if (typeof senha !== 'string' || senha.length < TAMANHO_MINIMO_SENHA) {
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

export function obterDataHojeISO(agora: Date = new Date()): string {
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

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

export function formatarDataBR(valor?: string | null): string {
  if (!valor) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return '';
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
}

export function verificarExpiracaoUsuarioServidor(
  usuario: {
    perfil: PerfilUsuario;
    ativo: boolean;
    arquivado?: boolean;
    pendenteAprovacao?: boolean;
    acessoValidoAte: string | null;
  },
  agora: Date = new Date()
): { bloqueado: boolean; mensagem?: string } {
  if (usuario.arquivado) {
    return {
      bloqueado: true,
      mensagem: 'Esta conta foi desativada ou arquivada. Procure um administrador.',
    };
  }
  if (usuario.pendenteAprovacao) {
    return {
      bloqueado: true,
      mensagem:
        'Sua solicitação aguarda aprovação e ativação de um administrador da SEAC ou COAPAC.',
    };
  }
  if (usuario.perfil === 'superadmin') {
    return { bloqueado: false };
  }
  if (!usuario.ativo) {
    return {
      bloqueado: true,
      mensagem: 'Sua conta foi desativada. Procure um administrador.',
    };
  }
  if (usuario.perfil === 'admin') {
    return { bloqueado: false };
  }
  if (!usuario.acessoValidoAte || !parseDataLocalISO(usuario.acessoValidoAte)) {
    return {
      bloqueado: true,
      mensagem:
        'Seu acesso de bolsista não possui data de validade definida. Procure um administrador.',
    };
  }
  const hoje = obterDataHojeISO(agora);
  if (hoje > usuario.acessoValidoAte) {
    return {
      bloqueado: true,
      mensagem: `Seu acesso expirou em ${formatarDataBR(usuario.acessoValidoAte)}. Procure um administrador.`,
    };
  }
  return { bloqueado: false };
}

export function podeCriarPerfilServidor(
  atorPerfil: PerfilUsuario,
  alvoPerfil: 'admin' | 'bolsista'
): boolean {
  if (atorPerfil === 'superadmin') {
    return alvoPerfil === 'admin' || alvoPerfil === 'bolsista';
  }
  if (atorPerfil === 'admin') {
    return alvoPerfil === 'bolsista';
  }
  return false;
}

export function podeGerenciarUsuarioServidor(
  atorPerfil: PerfilUsuario,
  alvoPerfil: PerfilUsuario
): boolean {
  if (atorPerfil !== 'superadmin' && atorPerfil !== 'admin') return false;
  if (alvoPerfil === 'superadmin') return false;
  if (atorPerfil === 'superadmin') return true;
  return alvoPerfil === 'bolsista';
}

export const MENSAGEM_FOTO_OBRIGATORIA_SERVIDOR =
  'É obrigatório adicionar pelo menos uma fotografia do objeto para concluir o cadastro.';

export const MENSAGEM_FOTO_OBRIGATORIA_EDICAO_SERVIDOR =
  'Todo objeto cadastrado no SIGAP deve possuir pelo menos uma fotografia válida. Anexe uma imagem real antes de salvar.';

export const MENSAGEM_REMOCAO_FOTO_PROIBIDA_SERVIDOR =
  'Não é permitido deixar um objeto sem fotografia. Envie uma nova foto para substituir a atual.';

const HOSTS_PLACEHOLDER_SERVIDOR = new Set([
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

function ehHostLocalOuPrivadoServidor(hostname: string): boolean {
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

export function sanitizarFotoUrlServidor(url: unknown): {
  valido: boolean;
  url?: string;
  erro?: string;
} {
  if (url === undefined || url === null || url === '') {
    return { valido: true, url: undefined };
  }
  if (typeof url !== 'string') {
    return { valido: false, erro: 'Formato de imagem inválido.' };
  }
  const aparada = url.trim();
  if (!aparada) return { valido: true, url: undefined };

  const aparadaLower = aparada.toLowerCase();
  if (
    aparadaLower.startsWith('blob:') ||
    aparadaLower.startsWith('data:image/svg+xml') ||
    aparadaLower.startsWith('/assets/') ||
    aparadaLower.startsWith('./') ||
    aparadaLower.startsWith('../')
  ) {
    return {
      valido: false,
      erro: 'Imagens de demonstração, ícones, SVGs ou caminhos temporários não são aceitos como fotografia real do objeto.',
    };
  }

  if (/^https:\/\//i.test(aparada)) {
    if (aparada.length > 500 || /[\s\u0000-\u001F\u007F]/.test(aparada)) {
      return {
        valido: false,
        erro: 'A URL HTTPS da imagem é inválida ou excede 500 caracteres.',
      };
    }
    try {
      const parsed = new URL(aparada);
      if (
        parsed.protocol !== 'https:' ||
        parsed.username ||
        parsed.password ||
        !parsed.hostname
      ) {
        return {
          valido: false,
          erro: 'Informe uma URL HTTPS válida sem credenciais embutidas.',
        };
      }
      const host = parsed.hostname.toLowerCase();
      if (ehHostLocalOuPrivadoServidor(host)) {
        return {
          valido: false,
          erro: 'URLs de endereço local ou rede privada não são permitidas para fotografias.',
        };
      }
      const caminho = parsed.pathname.toLowerCase();
      if (
        HOSTS_PLACEHOLDER_SERVIDOR.has(host) ||
        caminho.endsWith('.svg') ||
        /(^|\/)(placeholder|sem-foto|sem_foto|no-image|no_image|default-avatar|default_image|favicon)(\.|\/|$)/i.test(
          caminho
        )
      ) {
        return {
          valido: false,
          erro: 'Imagens de demonstração, placeholders ou ícones genéricos não substituem uma fotografia real do objeto.',
        };
      }
      return { valido: true, url: parsed.toString() };
    } catch {
      return { valido: false, erro: 'URL HTTPS da imagem inválida.' };
    }
  }

  const matchData = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    aparada
  );
  if (!matchData) {
    return {
      valido: false,
      erro: 'Somente imagens PNG, JPEG ou WebP válidas (ou URL HTTPS) são permitidas.',
    };
  }
  if (aparada.length > 2_000_000) {
    return {
      valido: false,
      erro: 'A imagem comprimida excede o limite máximo permitido.',
    };
  }

  const decoded = Buffer.from(matchData[2], 'base64');
  if (decoded.length < 32) {
    return {
      valido: false,
      erro: 'O arquivo de fotografia está incompleto ou corrompido.',
    };
  }

  const bytes = decoded.subarray(0, 16);
  const tipo = matchData[1].toLowerCase();
  const ehPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47;
  const ehJpg =
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff;
  const ehWebp =
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (
    (tipo === 'png' && !ehPng) ||
    ((tipo === 'jpeg' || tipo === 'jpg') && !ehJpg) ||
    (tipo === 'webp' && !ehWebp)
  ) {
    return {
      valido: false,
      erro: 'O conteúdo binário da imagem não corresponde a PNG, JPEG ou WebP válido.',
    };
  }

  return { valido: true, url: aparada };
}

export function validarFotoObrigatoriaServidor(
  url: unknown,
  contexto: 'cadastro' | 'edicao' = 'cadastro'
): {
  valido: boolean;
  url?: string;
  erro?: string;
} {
  const res = sanitizarFotoUrlServidor(url);
  if (!res.valido) {
    return res;
  }
  if (!res.url) {
    return {
      valido: false,
      erro:
        contexto === 'cadastro'
          ? MENSAGEM_FOTO_OBRIGATORIA_SERVIDOR
          : MENSAGEM_FOTO_OBRIGATORIA_EDICAO_SERVIDOR,
    };
  }
  return { valido: true, url: res.url };
}

export function validarMatricula(matriculaBruta: unknown): {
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

export function formatarCpf(cpfBruto: string): string {
  const digitos = String(cpfBruto || '').replace(/\D/g, '').slice(0, 11);
  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

export function validarCpf(cpfBruto: unknown): {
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
  for (let i = 0; i < 9; i += 1) soma += Number(digitos[i]) * (10 - i);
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
  for (let i = 0; i < 10; i += 1) soma += Number(digitos[i]) * (11 - i);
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

export function validarContatoExterno(contatoBruto: unknown): {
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
    const res = validarEmail(contato);
    if (!res.valido) {
      return {
        valido: false,
        contatoLimpo: contato,
        erro: 'Informe um e-mail válido ou telefone com DDD.',
      };
    }
    return { valido: true, contatoLimpo: res.emailNormalizado };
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

export function mascararMatricula(matricula?: string): string {
  const limpa = String(matricula || '').trim();
  if (!limpa) return '';
  if (limpa.length <= 4) return '••••';
  return `${'•'.repeat(limpa.length - 4)}${limpa.slice(-4)}`;
}

export function mascararCpf(cpf?: string): string {
  const limpo = String(cpf || '').trim();
  if (!limpo) return '';
  const digitos = limpo.replace(/\D/g, '');
  if (digitos.length === 11) {
    return `•••.•••.••${digitos.slice(8, 9)}-${digitos.slice(9, 11)}`;
  }
  return '•••.•••.•••-••';
}

export function mascararContato(contato?: string): string {
  const limpo = String(contato || '').trim();
  if (!limpo) return '';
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

export function mascararIdentificadorUsuario(usuario: {
  perfil: PerfilUsuario;
  email?: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
}): string {
  if (usuario.perfil === 'superadmin') {
    return mascararContato(usuario.email || usuario.identificadorLogin);
  }
  if (usuario.perfil === 'admin') {
    return mascararMatricula(usuario.matricula || usuario.identificadorLogin);
  }
  return mascararCpf(usuario.cpf || usuario.identificadorLogin);
}

/**
 * Mascara campos sensíveis de um item antes de enviá-lo a usuários com perfil restrito (bolsista).
 */
export function projetarItemParaPerfil(
  item: ItemAchadoServidor,
  perfil: PerfilUsuario
): ItemAchadoServidor {
  if (perfil === 'superadmin' || perfil === 'admin') {
    return item;
  }
  return {
    ...item,
    ...(item.encontradoPorMatricula
      ? { encontradoPorMatricula: mascararMatricula(item.encontradoPorMatricula) }
      : {}),
    ...(item.donoMatricula
      ? { donoMatricula: mascararMatricula(item.donoMatricula) }
      : {}),
    ...(item.donoCpf ? { donoCpf: mascararCpf(item.donoCpf) } : {}),
    ...(item.donoContato ? { donoContato: mascararContato(item.donoContato) } : {}),
  };
}

function gerarHashHex64Servidor(texto: string): string {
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

export function normalizarNomeChaveServidor(nome: string): string {
  return sanitizarTexto(nome, 80)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function gerarChaveSolicitanteServidor(params: {
  tipo?: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
}): string {
  const tipoEfetivo: TipoDono =
    params.tipo && VINCULOS_DONO.includes(params.tipo) ? params.tipo : 'Aluno';
  if (tipoEfetivo === 'Aluno') {
    const mat = sanitizarTexto(params.matricula || '', 30).replace(/\D/g, '');
    return `aluno_${mat}`;
  }
  if (tipoEfetivo === 'Público externo') {
    const cpfDigitos = String(params.cpf || '').replace(/\D/g, '');
    return `externo_${cpfDigitos}`;
  }
  const prefixo = tipoEfetivo === 'Servidor' ? 'servidor' : 'terceirizado';
  return `${prefixo}_${gerarHashHex64Servidor(`${prefixo}:${normalizarNomeChaveServidor(params.nome)}`)}`;
}

export function validarAlegacaoServidor(input: {
  tipo?: unknown;
  nome: unknown;
  matricula?: unknown;
  cpf?: unknown;
  contato?: unknown;
  prova: unknown;
  declarouVerdade: unknown;
}): {
  valido: boolean;
  erro?: string;
  dadosLimpos?: {
    tipo: TipoDono;
    nome: string;
    matricula?: string;
    cpf?: string;
    contato?: string;
    chaveSolicitante: string;
    prova: string;
  };
} {
  let tipo: TipoDono;
  if (input.tipo === undefined) {
    tipo = 'Aluno';
  } else if (
    typeof input.tipo === 'string' &&
    VINCULOS_DONO.includes(input.tipo as TipoDono)
  ) {
    tipo = input.tipo as TipoDono;
  } else {
    return {
      valido: false,
      erro: 'Selecione seu vínculo (Aluno, Servidor, Terceirizado ou Público externo).',
    };
  }

  const nome = sanitizarTexto(input.nome, 80).replace(/\s+/g, ' ');
  const palavrasNome = nome.split(' ').filter((p) => p.length >= 2);
  if (nome.length < 4 || palavrasNome.length < 2) {
    return {
      valido: false,
      erro: 'Informe seu nome completo (pelo menos nome e sobrenome).',
    };
  }

  let matricula: string | undefined;
  let cpf: string | undefined;
  let contato: string | undefined;

  if (tipo === 'Aluno') {
    const matRes = validarMatricula(input.matricula);
    if (!matRes.valido) {
      return {
        valido: false,
        erro: matRes.erro || 'Use apenas números, de 5 a 15 dígitos.',
      };
    }
    matricula = matRes.matriculaLimpa;
  } else if (tipo === 'Público externo') {
    const cpfRes = validarCpf(input.cpf);
    if (!cpfRes.valido) {
      return {
        valido: false,
        erro: cpfRes.erro || 'Informe um CPF válido com 11 dígitos.',
      };
    }
    cpf = cpfRes.cpfFormatado;

    const contatoRes = validarContatoExterno(input.contato);
    if (!contatoRes.valido) {
      return {
        valido: false,
        erro: contatoRes.erro || 'Informe um e-mail ou telefone para contato.',
      };
    }
    contato = contatoRes.contatoLimpo;
  }

  const prova = sanitizarTexto(input.prova, 300);
  if (prova.length < 10) {
    return {
      valido: false,
      erro: 'Descreva como prova que é o dono com pelo menos 10 caracteres.',
    };
  }

  if (input.declarouVerdade !== true) {
    return {
      valido: false,
      erro: 'Confirme a declaração de veracidade antes de enviar.',
    };
  }

  const chaveSolicitante = gerarChaveSolicitanteServidor({
    tipo,
    nome,
    matricula,
    cpf,
  });

  return {
    valido: true,
    dadosLimpos: {
      tipo,
      nome,
      ...(matricula ? { matricula } : {}),
      ...(cpf ? { cpf } : {}),
      ...(contato ? { contato } : {}),
      chaveSolicitante,
      prova,
    },
  };
}

export function podeEditarItemServidor(
  conta: { uid: string; perfil: PerfilUsuario },
  item: Pick<ItemAchadoServidor, 'registradoPorUid'>
): boolean {
  if (conta.perfil === 'superadmin' || conta.perfil === 'admin') {
    return true;
  }
  return Boolean(item.registradoPorUid) && item.registradoPorUid === conta.uid;
}

export function podeEditarDataAchadoServidor(perfil: PerfilUsuario): boolean {
  return perfil === 'superadmin' || perfil === 'admin';
}

export function obterVersaoConcorrenciaItemServidor(
  item: Pick<ItemAchadoServidor, 'atualizadoEm' | 'criadoEm'>
): string {
  return item.atualizadoEm || item.criadoEm;
}

function formatarValorCampoParaAuditoria(
  campo: string,
  valor?: string | null
): string {
  const texto = String(valor ?? '').trim();
  if (!texto) return 'Não informado';
  if (campo === 'dataAchado') {
    return formatarDataBR(texto) || texto;
  }
  if (campo === 'local') {
    return texto === 'Outro' ? 'Outro local' : texto;
  }
  return texto;
}

export function calcularAlteracoesItemServidor(
  antes: ItemAchadoServidor,
  depois: ItemAchadoServidor
): AlteracaoCampoObjetoServidor[] {
  const alteracoes: AlteracaoCampoObjetoServidor[] = [];

  const camposTexto: Array<{
    campo: keyof Pick<
      ItemAchadoServidor,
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
    >;
    rotulo: string;
  }> = [
    { campo: 'nome', rotulo: 'Nome do objeto' },
    { campo: 'descricao', rotulo: 'Descrição e características' },
    { campo: 'local', rotulo: 'Local' },
    { campo: 'localOutro', rotulo: 'Outro local (especificação)' },
    { campo: 'sala', rotulo: 'Sala' },
    { campo: 'turno', rotulo: 'Turno' },
    { campo: 'dataAchado', rotulo: 'Data do achado' },
    { campo: 'encontradoPor', rotulo: 'Encontrado por' },
    { campo: 'encontradoPorTipo', rotulo: 'Vínculo de quem encontrou' },
    { campo: 'encontradoPorMatricula', rotulo: 'Matrícula de quem encontrou' },
  ];

  for (const { campo, rotulo } of camposTexto) {
    const valAntes = String(antes[campo] ?? '').trim();
    const valDepois = String(depois[campo] ?? '').trim();
    if (valAntes !== valDepois) {
      alteracoes.push({
        campo,
        rotulo,
        valorAnterior: formatarValorCampoParaAuditoria(campo, valAntes),
        valorNovo: formatarValorCampoParaAuditoria(campo, valDepois),
      });
    }
  }

  const fotoAntes = String(antes.fotoUrl ?? '').trim();
  const fotoDepois = String(depois.fotoUrl ?? '').trim();
  if (fotoAntes !== fotoDepois) {
    alteracoes.push({
      campo: 'fotoUrl',
      rotulo: 'Fotografia do objeto',
      valorAnterior: fotoAntes ? 'Fotografia anexada' : 'Sem fotografia',
      valorNovo: fotoDepois
        ? fotoAntes
          ? 'Nova fotografia anexada'
          : 'Fotografia adicionada'
        : 'Fotografia removida',
    });
  }

  return alteracoes;
}

export function projetarAlteracoesHistoricoParaPerfil(
  alteracoes: AlteracaoCampoObjetoServidor[] | undefined,
  perfil: PerfilUsuario
): AlteracaoCampoObjetoServidor[] | undefined {
  if (!Array.isArray(alteracoes) || alteracoes.length === 0) {
    return undefined;
  }
  if (perfil === 'superadmin' || perfil === 'admin') {
    return alteracoes;
  }
  return alteracoes.map((alt) => {
    if (alt.campo !== 'encontradoPorMatricula') {
      return alt;
    }
    const mascarar = (v: string) =>
      v && v !== 'Não informado' ? mascararMatricula(v) : v;
    return {
      ...alt,
      valorAnterior: mascarar(alt.valorAnterior),
      valorNovo: mascarar(alt.valorNovo),
    };
  });
}
