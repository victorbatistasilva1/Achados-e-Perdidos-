/**
 * Tipos principais do SIGAP – Sistema de Gestão de Achados & Perdidos.
 */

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

export type PerfilUsuario = 'superadmin' | 'admin' | 'bolsista';

export interface UsuarioSistema {
  id: string;
  uid?: string;
  nome: string;
  funcao?: string;
  email: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  arquivado?: boolean;
  pendenteAprovacao?: boolean;
  senhaDefinida?: boolean;
  acessoValidoAte: string | null; // Formato AAAA-MM-DD para bolsistas; null para administradores
  criadoPor: string;
  criadoEm: string; // ISO 8601
  atualizadoEm: string; // ISO 8601
}

export interface EventoAuditoria {
  id: string;
  criadoEm: string;
  acao: string;
  atorUid: string;
  atorEmail: string;
  atorPerfil: string;
  alvoTipo: string;
  alvoId: string;
  detalhes: string;
}

export interface ItemAchado {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  local: LocalAchado;
  localOutro?: string;
  sala: string;
  turno: Turno;
  dataAchado: string; // Formato AAAA-MM-DD
  status: StatusItem;
  fotoUrl?: string;
  campus: string;
  encontradoPor?: string;
  encontradoPorTipo?: TipoEncontradoPor;
  encontradoPorMatricula?: string;
  registradoPor: string;
  registradoPorUid?: string;
  criadoEm: string; // ISO 8601
  // Preenchidos somente após a devolução
  donoNome?: string;
  donoTipo?: TipoDono;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
  devolvidoEm?: string; // ISO 8601
  devolvidoPor?: string;
  devolvidoPorUid?: string;
  postadoEm?: string; // ISO 8601 da última publicação/postagem para controle de 7 dias
}

export interface NovoItemInput {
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
  fotoUrl?: string;
}

export interface DevolucaoInput {
  donoTipo: TipoDono | '';
  donoNome: string;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
  gerarPostDevolucao?: boolean;
}

export interface FiltrosItens {
  busca: string;
  status: 'todos' | StatusItem;
  turno: 'todos' | Turno;
}

export interface UsuarioSessao {
  uid: string;
  nome: string;
  funcao?: string;
  email: string;
  matricula?: string;
  cpf?: string;
  identificadorLogin?: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  acessoValidoAte: string | null;
}

export const LOCAIS_OPCOES: LocalAchado[] = [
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

export const VINCULOS_ENCONTRADO_POR: TipoEncontradoPor[] = [
  'Aluno',
  'Servidor',
  'Terceirizado',
];

export const VINCULOS_DONO: TipoDono[] = [
  'Aluno',
  'Servidor',
  'Terceirizado',
  'Público externo',
];

export const TURNOS_OPCOES: Turno[] = ['Matutino', 'Vespertino', 'Noturno'];

export type TipoAtualizacao = 'novo' | 'melhoria' | 'correcao';

export interface ItemAtualizacao {
  tipo: TipoAtualizacao;
  titulo: string;
  descricao: string;
}

export interface RegistroAtualizacao {
  versao: string;
  data: string; // Formato AAAA-MM-DD
  titulo: string;
  resumo: string;
  itens: ItemAtualizacao[];
}

export type TipoDireitoLgpd =
  | 'confirmacao_acesso'
  | 'correcao'
  | 'eliminacao_anonimizacao'
  | 'revogacao_consentimento'
  | 'informacoes_compartilhamento'
  | 'outro';

export type StatusSolicitacaoLgpd = 'pendente' | 'em_analise' | 'atendida';

export interface SolicitacaoLgpd {
  id: string;
  protocolo: string;
  nome: string;
  emailContato: string;
  identificadorOpcional?: string;
  tipoDireito: TipoDireitoLgpd;
  detalhes: string;
  status: StatusSolicitacaoLgpd;
  observacaoResposta?: string;
  respondidoPor?: string;
  criadoEm: string;
  atualizadoEm: string;
}

export type SituacaoAlegacao = 'pendente' | 'aprovada' | 'recusada' | 'encerrada';

export interface ItemAcervoPublico {
  id: string;
  codigo: string;
  nome: string;
  descricao: string;
  local: LocalAchado;
  localOutro?: string;
  sala: string;
  turno: Turno;
  dataAchado: string;
  fotoUrl?: string;
  criadoEm: string;
  temAlegacaoPendente?: boolean;
}

export interface AlegacaoItem {
  id: string;
  itemId: string;
  codigoItem: string;
  nomeItem: string;
  nome: string;
  matricula: string;
  prova: string;
  criadoEm: string;
  situacao: SituacaoAlegacao;
  analisadaPor?: string;
  analisadaEm?: string;
  motivoRecusa?: string;
}

export type FormatoPostInstagram = 'feed' | 'carrossel' | 'story';

export type TipoPostInstagram = 'achado' | 'resumo_semanal' | 'voltou_para_casa';

export type StatusPostInstagram =
  | 'rascunho'
  | 'aprovado'
  | 'publicado'
  | 'descartado';

export type OrigemLegendaInstagram = 'ia' | 'modelo' | 'manual';

export interface SlidePostInstagram {
  itemId: string;
  codigo: string;
  nome: string;
  descricao: string;
  local: string;
  turno: Turno;
  dataAchado: string;
  documentoPessoal: boolean;
  fotoUrl?: string;
  diasNoAcervo?: number;
}

export interface PostInstagram {
  id: string;
  itemId?: string;
  itemIds: string[];
  codigoPrincipal: string;
  tipo: TipoPostInstagram;
  formato: FormatoPostInstagram;
  status: StatusPostInstagram;
  documentoPessoal: boolean;
  incluirFoto: boolean;
  slides: SlidePostInstagram[];
  legenda: string;
  altText: string;
  origemLegenda: OrigemLegendaInstagram;
  avisoFotoPessoal: boolean;
  criadoPor: string;
  criadoEm: string;
  atualizadoEm: string;
  aprovadoPor?: string;
  aprovadoPorUid?: string;
  aprovadoEm?: string;
  publicadoEm?: string;
  publicadoPor?: string;
  modoPublicacao?: 'automatico' | 'manual';
  instagramMediaId?: string;
  midiasPublicas?: string[];
  erroPublicacao?: string;
  tentativasPublicacao?: number;
}

export interface FalhaPublicacaoInstagram {
  postId: string;
  codigoPrincipal: string;
  erro: string;
  atualizadoEm: string;
}

export interface StatusIntegracaoInstagram {
  autoPublicacaoAtiva: boolean;
  credenciaisConfiguradas: boolean;
  tokenExpiraEm?: string;
  diasParaExpirarToken?: number;
  avisoTokenExpirando: boolean;
  tokenExpirado: boolean;
  mensagemToken?: string;
  falhasPublicacao: FalhaPublicacaoInstagram[];
}

