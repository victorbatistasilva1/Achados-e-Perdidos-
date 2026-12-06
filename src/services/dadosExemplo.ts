import { CAMPUS_ID } from '../config/instituicao';
import type { ItemAchado } from '../types/sigap';

/**
 * Dados iniciais de demonstração, aplicados somente quando o banco estiver vazio.
 */
export function criarDadosExemplo(): ItemAchado[] {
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
