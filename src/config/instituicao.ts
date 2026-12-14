/**
 * Configurações institucionais do IFRN Campus Natal – Centro Histórico
 * e parâmetros gerais de controle de acesso do SIGAP.
 */

export const DIAS_PADRAO_AUTO_CADASTRO = 30;
export const DIAS_ALERTA_EXPIRACAO = 7;
export const TAMANHO_MINIMO_SENHA = 8;

export const CAMPUS_ID = 'natal-centro-historico';
export const CAMPUS_NOME = 'IFRN Campus Natal – Centro Histórico';
export const SETOR_RESPONSAVEL = 'Secretaria Acadêmica (SEAC)';
export const SETOR_APOIO = 'Coordenação de Apoio Acadêmico (COAPAC)';
export const SETORES_SIGLA = 'SEAC · COAPAC';
export const SETORES_COMPLETOS =
  'Secretaria Acadêmica (SEAC) e Coordenação de Apoio Acadêmico (COAPAC)';
export const SALA_ENTREGA = 'sala D3';

export interface ContatoSetorOficial {
  id: 'seac' | 'coapac';
  sigla: string;
  nome: string;
  email: string;
  telefone: string;
  ramaisHref: readonly { rotulo: string; href: string }[];
}

export const CONTATOS_SETORES: readonly ContatoSetorOficial[] = [
  {
    id: 'seac',
    sigla: 'SEAC',
    nome: 'Secretaria Acadêmica (SEAC)',
    email: 'seac.ch@ifrn.edu.br',
    telefone: '4005-0960 / 0962 / 0963',
    ramaisHref: [
      { rotulo: '4005-0960', href: 'tel:+558440050960' },
      { rotulo: '0962', href: 'tel:+558440050962' },
      { rotulo: '0963', href: 'tel:+558440050963' },
    ],
  },
  {
    id: 'coapac',
    sigla: 'COAPAC',
    nome: 'Coordenação de Apoio Acadêmico (COAPAC)',
    email: 'coapac.ch@ifrn.edu.br',
    telefone: '4005-0982',
    ramaisHref: [{ rotulo: '4005-0982', href: 'tel:+558440050982' }],
  },
] as const;

export const CAMPUS_ENDERECO = 'R. das Donzelas, 135 - Rocas, Natal - RN, 59012-190';
export const HORARIO_ATENDIMENTO = 'Segunda a sexta-feira, das 07h30 às 21h00';
export const CONTATO_TELEFONE = '4005-0960 / 0962 / 0963';
export const CONTATO_TELEFONE_HREF = 'tel:+558440050960';
export const CONTATO_EMAIL = 'seac.ch@ifrn.edu.br';
export const PORTAL_IFRN_URL = 'https://portal.ifrn.edu.br/';
export const PORTAL_CAMPUS_URL =
  'https://portal.ifrn.edu.br/campus/natalcentrohistorico/';

export const DESENVOLVEDORES_SIGAP = [
  {
    nome: 'Victor Batista',
    instagramUrl: 'https://www.instagram.com/viquitorbatista/',
  },
  {
    nome: 'Erick Santana',
    instagramUrl: 'https://www.instagram.com/wthlv.byerickitto/',
  },
] as const;
