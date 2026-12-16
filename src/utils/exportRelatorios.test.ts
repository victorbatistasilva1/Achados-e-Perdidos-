import test from 'node:test';
import assert from 'node:assert/strict';
import { PALETA_SIGAP } from '../config/identidadeVisual';
import {
  gerarHtmlRelatorioItens,
  gerarJsonItens,
  gerarPdfItens,
} from './exportRelatorios';
import type { ItemAchado } from '../types/sigap';

const FOTO_PNG_MINIMA =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=';

const itensMock: ItemAchado[] = [
  {
    id: '10',
    codigo: 'SIG-0010',
    nome: 'Calculadora científica',
    descricao: 'Modelo preto com capa protetora',
    local: 'Sala de aula',
    sala: 'B12',
    turno: 'Matutino',
    dataAchado: '2026-12-05',
    status: 'aguardando',
    campus: 'natal-centro-historico',
    encontradoPor: 'Ana Beatriz',
    encontradoPorTipo: 'Aluno',
    encontradoPorMatricula: '20251011223',
    registradoPor: 'Erick Santana',
    fotoUrl: FOTO_PNG_MINIMA,
    criadoEm: '2026-12-05T10:00:00.000Z',
  },
  {
    id: '11',
    codigo: 'SIG-0011',
    nome: 'Carteira de couro <script>alert(1)</script>',
    descricao: 'Com documentos estudantis',
    local: 'Biblioteca',
    sala: '',
    turno: 'Vespertino',
    dataAchado: '2026-12-05',
    status: 'devolvido',
    campus: 'natal-centro-historico',
    encontradoPor: 'Marcos Paulo',
    encontradoPorTipo: 'Servidor',
    registradoPor: 'Victor Batista',
    donoNome: 'Pedro Henrique',
    donoMatricula: '20241099887',
    devolvidoEm: '2026-12-05',
    devolvidoPor: 'Victor Batista',
    fotoUrl: 'javascript:alert(1)',
    criadoEm: '2026-12-05T15:00:00.000Z',
  },
];

test('gerarPdfItens produz documento PDF válido com foto embutida e iniciado por %PDF-', async () => {
  const blobSemFoto = gerarPdfItens(
    itensMock.map((item) => ({ ...item, fotoUrl: undefined })),
    { status: 'todos', turno: 'todos' }
  );
  const blob = gerarPdfItens(itensMock, { status: 'todos', turno: 'todos' });
  assert.equal(blob.type, 'application/pdf');
  assert.ok(blob.size > 1000);
  assert.ok(blob.size > blobSemFoto.size);
  const textoCabecalho = new TextDecoder().decode(
    new Uint8Array(await blob.arrayBuffer()).slice(0, 5)
  );
  assert.equal(textoCabecalho, '%PDF-');
});

test('gerarJsonItens inclui contatos oficiais da SEAC e COAPAC, resumo e fotoUrl sanitizada', async () => {
  const blob = gerarJsonItens(itensMock, {
    busca: 'Calculadora',
    status: 'aguardando',
    turno: 'Matutino',
  });
  assert.equal(blob.type, 'application/json;charset=utf-8');
  const dados = JSON.parse(await blob.text());
  assert.equal(dados.resumo.total, 2);
  assert.equal(dados.resumo.aguardando, 1);
  assert.equal(dados.resumo.devolvidos, 1);
  assert.equal(dados.setores[0].email, 'seac.ch@ifrn.edu.br');
  assert.equal(dados.setores[1].email, 'coapac.ch@ifrn.edu.br');
  assert.equal(dados.objetos.length, 2);
  assert.equal(dados.objetos[0].fotoUrl, FOTO_PNG_MINIMA);
  assert.equal(dados.objetos[1].fotoUrl, '');
});

test('gerarHtmlRelatorioItens inclui foto segura, neutraliza tags perigosas e exibe contatos oficiais', async () => {
  const blob = gerarHtmlRelatorioItens(itensMock);
  assert.equal(blob.type, 'text/html;charset=utf-8');
  const html = await blob.text();
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(html.includes(`src="${FOTO_PNG_MINIMA}"`));
  assert.ok(!html.includes('javascript:alert(1)'));
  assert.ok(html.includes('Sem foto'));
  assert.ok(html.includes('seac.ch@ifrn.edu.br'));
  assert.ok(html.includes('coapac.ch@ifrn.edu.br'));
  for (const corV4 of [
    PALETA_SIGAP.verdeProfundo,
    PALETA_SIGAP.verdeHistorico,
    PALETA_SIGAP.vermelhoInstitucional,
    PALETA_SIGAP.verdeAcao,
    PALETA_SIGAP.cinzaNeutro,
    PALETA_SIGAP.ambarSuave,
    PALETA_SIGAP.verdeSuave,
  ]) {
    assert.ok(html.includes(corV4), `HTML deve aplicar cor oficial ${corV4}`);
  }
  for (const legado of ['#2e7d32', '#f4f7f5', '#0E5A2A', '#C81E2B', '#075234']) {
    assert.ok(!html.toLowerCase().includes(legado.toLowerCase()), `HTML não deve usar ${legado}`);
  }
});
