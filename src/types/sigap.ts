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

export interface AlteracaoCampoObjeto {
  campo: string;
  rotulo: string;
  valorAnterior: string;
  valorNovo: string;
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
  alteracoes?: AlteracaoCampoObjeto[];
}

export interface HistoricoAlteracaoItem {
  id: string;
  criadoEm: string;
  acao: string;
  atorNome?: string;
  atorIdentificador: string;
  atorPerfil: string;
  codigoItem: string;
  detalhes: string;
  alteracoes?: AlteracaoCampoObjeto[];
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
  atualizadoEm?: string; // ISO 8601 da última edição administrativa
  atualizadoPor?: string;
  atualizadoPorUid?: string;
  // Preenchidos somente após a devolução
  donoNome?: string;
  donoTipo?: TipoDono;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
  devolvidoEm?: string; // ISO 8601
  devolvidoPor?: string;
  devolvidoPorUid?: string;
  baixadoEm?: string; // ISO 8601 do último download do material para controle de 7 dias
  baixadoPor?: string;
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

export interface EditarItemInput extends NovoItemInput {
  removerFoto?: boolean;
  atualizadoEmEsperado?: string;
  senhaAtual: string;
}

export interface DevolucaoInput {
  donoTipo: TipoDono | '';
  donoNome: string;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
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

export type TipoAtualizacao =
  | 'novo'
  | 'melhoria'
  | 'correcao'
  | 'seguranca'
  | 'acessibilidade'
  | 'desempenho';

export interface ItemAtualizacao {
  tipo: TipoAtualizacao;
  titulo: string;
  descricao: string;
}

export interface RegistroAtualizacao {
  id?: string;
  versao: string;
  data: string; // Formato AAAA-MM-DD
  titulo: string;
  resumo: string;
  itens: ItemAtualizacao[];
  detalhesTecnicos?: string[];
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
  tipo?: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  prova: string;
  criadoEm: string;
  situacao: SituacaoAlegacao;
  analisadaPor?: string;
  analisadaEm?: string;
  motivoRecusa?: string;
}

export interface AlegacaoInput {
  tipo: TipoDono | '';
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  prova: string;
  declarouVerdade: boolean;
}

export type FormatoArteInstagram = 'feed' | 'quadrado' | 'story' | 'paisagem';

export type TomLegendaInstagram = 'completa' | 'curta' | 'institucional' | 'leve';

export type OrigemLegendaInstagram = 'ia' | 'modelo';

export type TemplatePostInstagram =
  | 'aguardando'
  | 'devolvido'
  | 'novos_cadastrados'
  | 'aviso'
  | 'retirada'
  | 'campanha'
  | 'orientacoes';

export type TemaArteInstagram = 'escuro' | 'claro';

export interface ModuloInfoPostInstagram {
  rotulo: string;
  valor: string;
}

export interface ItemListaResumoPostInstagram {
  codigo: string;
  nome: string;
  meta: string;
}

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
  ehCapaResumo?: boolean;
  totalItensResumo?: number;
  qtdMais60Dias?: number;
  template?: TemplatePostInstagram;
  tema?: TemaArteInstagram;
  seloTexto?: string;
  subtituloCodigo?: string;
  rodapeChamada?: string;
  rodapeDetalhe?: string;
  modulosInfo?: ModuloInfoPostInstagram[];
  itensListaResumo?: ItemListaResumoPostInstagram[];
}

export interface KitTextosInstagram {
  legendas: Record<TomLegendaInstagram, string>;
  hashtags: string;
  textoStory: string;
  altText: string;
  origem: OrigemLegendaInstagram;
}


