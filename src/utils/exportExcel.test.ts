import test from 'node:test';
import assert from 'node:assert/strict';
import {
  gerarPlanilhaExcelItens,
  montarDadosPlanilhaExcel,
  sanitizarCelulaPlanilha,
} from './exportExcel';
import type { ItemAchado } from '../types/sigap';

const itensTeste: ItemAchado[] = [
  {
    id: '1',
    codigo: 'SIG-0001',
    nome: 'Garrafa térmica azul',
    descricao: 'Com adesivo do IFRN',
    local: 'Pátio',
    sala: 'D3',
    turno: 'Matutino',
    dataAchado: '2026-12-04',
    status: 'aguardando',
    campus: 'natal-centro-historico',
    encontradoPor: 'Lucas Ferreira (aluno)',
    encontradoPorMatricula: '20251038410',
    registradoPor: 'Erick Santana',
    criadoEm: '2026-12-04T09:00:00.000Z',
  },
];

test('sanitizarCelulaPlanilha neutraliza fórmulas e remove quebras de linha', () => {
  assert.equal(sanitizarCelulaPlanilha('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizarCelulaPlanilha('+1+1'), "'+1+1");
  assert.equal(sanitizarCelulaPlanilha('Linha 1\nLinha 2'), 'Linha 1 Linha 2');
});

test('montarDadosPlanilhaExcel inclui cabeçalho e todas as colunas esperadas', () => {
  const linhas = montarDadosPlanilhaExcel(itensTeste);
  assert.equal(linhas.length, 2);
  assert.equal(linhas[0].length, 14);
  assert.equal((linhas[1][0] as { value: string }).value, 'SIG-0001');
  assert.equal((linhas[1][8] as { value: string }).value, '20251038410');
  assert.equal((linhas[1][9] as { value: string }).value, 'Erick Santana');
  assert.equal((linhas[1][10] as { value: string }).value, 'Aguardando dono');
});

test('gerarPlanilhaExcelItens gera arquivo .xlsx válido (assinatura ZIP PK)', async () => {
  const blob = await gerarPlanilhaExcelItens(itensTeste);
  assert.equal(
    blob.type,
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  assert.ok(blob.size > 500);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  // Arquivos .xlsx são pacotes OOXML ZIP iniciados por "PK" (0x50, 0x4B)
  assert.equal(bytes[0], 0x50);
  assert.equal(bytes[1], 0x4b);
});
