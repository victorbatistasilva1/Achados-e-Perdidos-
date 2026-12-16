import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETA_SIGAP } from '../config/identidadeVisual';
import {
  gerarPlanilhaExcelItens,
  montarDadosPlanilhaExcel,
  sanitizarCelulaPlanilha,
} from './exportExcel';
import type { ItemAchado } from '../types/sigap';

const FOTO_PNG_MINIMA =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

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
    encontradoPor: 'Lucas Ferreira',
    encontradoPorTipo: 'Aluno',
    encontradoPorMatricula: '20251038410',
    registradoPor: 'Erick Santana',
    fotoUrl: FOTO_PNG_MINIMA,
    criadoEm: '2026-12-04T09:00:00.000Z',
  },
  {
    id: '2',
    codigo: 'SIG-0002',
    nome: 'Chave de motocicleta',
    descricao: 'Com chaveiro vermelho',
    local: 'Outro',
    localOutro: 'Banco do estacionamento',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-05',
    status: 'aguardando',
    campus: 'natal-centro-historico',
    encontradoPor: 'José Carlos',
    encontradoPorTipo: 'Terceirizado',
    registradoPor: 'Erick Santana',
    criadoEm: '2026-12-05T14:00:00.000Z',
  },
];

test('sanitizarCelulaPlanilha neutraliza fórmulas e remove quebras de linha', () => {
  assert.equal(sanitizarCelulaPlanilha('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(sanitizarCelulaPlanilha('+1+1'), "'+1+1");
  assert.equal(sanitizarCelulaPlanilha('Linha 1\nLinha 2'), 'Linha 1 Linha 2');
});

test('montarDadosPlanilhaExcel inclui cabeçalho e todas as colunas esperadas incluindo Foto', () => {
  const linhas = montarDadosPlanilhaExcel(itensTeste);
  assert.equal(linhas.length, 3);
  assert.equal(linhas[0].length, 18);
  assert.equal((linhas[0][1] as { value: string }).value, 'Foto');
  assert.equal((linhas[1][0] as { value: string }).value, 'SIG-0001');
  assert.equal((linhas[1][2] as { value: string }).value, 'Garrafa térmica azul');
  assert.equal((linhas[1][8] as { value: string }).value, 'Lucas Ferreira (Aluno)');
  assert.equal((linhas[1][9] as { value: string }).value, '20251038410');
  assert.equal((linhas[1][10] as { value: string }).value, 'Erick Santana');
  assert.equal((linhas[1][11] as { value: string }).value, 'Aguardando dono');
  assert.equal((linhas[2][1] as { value: string }).value, 'Sem foto');
  assert.equal((linhas[2][4] as { value: string }).value, 'Outro · Banco do estacionamento');
  assert.equal((linhas[2][8] as { value: string }).value, 'José Carlos (Terceirizado)');

  const cabecalhoCodigo = linhas[0][0] as {
    backgroundColor?: string;
    bottomBorderColor?: string;
  };
  assert.equal(cabecalhoCodigo.backgroundColor, PALETA_SIGAP.verdeHistorico);
  assert.equal(cabecalhoCodigo.bottomBorderColor, PALETA_SIGAP.vermelhoInstitucional);

  const celulaAguardando = linhas[1][11] as {
    backgroundColor?: string;
    textColor?: string;
  };
  assert.equal(celulaAguardando.backgroundColor, PALETA_SIGAP.ambarSuave);
  assert.equal(celulaAguardando.textColor, PALETA_SIGAP.ambarTexto);

  const linhasDevolvido = montarDadosPlanilhaExcel([
    { ...itensTeste[0], status: 'devolvido', devolvidoEm: '2026-12-06', devolvidoPor: 'Victor Batista' },
  ]);
  const celulaDevolvido = linhasDevolvido[1][11] as {
    backgroundColor?: string;
    textColor?: string;
  };
  assert.equal(celulaDevolvido.backgroundColor, PALETA_SIGAP.verdeSuave);
  assert.equal(celulaDevolvido.textColor, PALETA_SIGAP.verdeHistorico);
});

test('gerarPlanilhaExcelItens gera arquivo .xlsx válido com imagem embutida (xl/media/)', async () => {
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
  // Nomes de arquivos armazenados no cabeçalho ZIP incluem xl/media/sheet1-image1.png
  const conteudoZipTexto = new TextDecoder('latin1').decode(bytes);
  assert.ok(conteudoZipTexto.includes('xl/media/sheet1-image1.png'));
  assert.ok(conteudoZipTexto.includes('xl/drawings/drawing1.xml'));
});
