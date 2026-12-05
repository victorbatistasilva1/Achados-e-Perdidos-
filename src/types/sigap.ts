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

export type StatusItem = 'aguardando' | 'devolvido';

export type PerfilUsuario = 'superadmin' | 'admin' | 'bolsista';

export interface UsuarioSistema {
  id: string;
  uid?: string;
  nome: string;
  email: string;
  perfil: PerfilUsuario;
  ativo: boolean;
  acessoValidoAte: string | null; // Formato AAAA-MM-DD para bolsistas; null para administradores
  criadoPor: string;
  criadoEm: string; // ISO 8601
  atualizadoEm: string; // ISO 8601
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
  donoMatricula?: string;
  devolvidoEm?: string; // ISO 8601
  devolvidoPor?: string;
  devolvidoPorUid?: string;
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
  registradoPor?: string;
  fotoUrl?: string;
}

export interface DevolucaoInput {
  donoNome: string;
  donoMatricula: string;
}

export interface FiltrosItens {
  busca: string;
  status: 'todos' | StatusItem;
  turno: 'todos' | Turno;
}

export interface UsuarioSessao {
  uid: string;
  nome: string;
  email: string;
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

