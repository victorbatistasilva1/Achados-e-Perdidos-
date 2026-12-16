import assert from 'node:assert/strict';
import test from 'node:test';
import type { ItemAchado } from '../types/sigap';
import {
  construirSlideSeguro,
  detectarDocumentoPessoal,
  gerarKitTextosFallbackInstagram,
  gerarKitTextosResumoSemanalFallback,
  obterStatusDownloadInstagram,
  selecionarItensResumoSemanal,
  textoContemPiiProibida,
} from './instagramLogic';

function criarItemExemplo(parcial: Partial<ItemAchado> = {}): ItemAchado {
  return {
    id: 'item-1',
    codigo: 'SIG-0042',
    nome: 'Garrafa térmica azul',
    descricao: 'Marca Stanley com adesivo na tampa',
    local: 'Pátio',
    sala: '',
    campus: 'Natal – Centro Histórico',
    turno: 'Matutino',
    dataAchado: '2026-10-01',
    encontradoPor: 'Carlos Silva',
    encontradoPorMatricula: '20241099887',
    registradoPor: 'Bolsista Teste',
    fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    status: 'aguardando',
    criadoEm: '2026-10-01T10:00:00.000Z',
    ...parcial,
  };
}

test('detectarDocumentoPessoal identifica RG, CNH, carteirinha, cartão e ignora objetos comuns', () => {
  assert.equal(detectarDocumentoPessoal('RG encontrado no pátio'), true);
  assert.equal(detectarDocumentoPessoal('CNH de motorista'), true);
  assert.equal(detectarDocumentoPessoal('Carteirinha estudantil IFRN'), true);
  assert.equal(detectarDocumentoPessoal('Cartão magnético', 'banco'), true);
  assert.equal(detectarDocumentoPessoal('Garrafa térmica azul', 'adesivo de coqueiro'), false);
  assert.equal(detectarDocumentoPessoal('Casaco preto', 'tamanho M'), false);
});

test('construirSlideSeguro mascara documento pessoal (sem foto, nome ou detalhes) e remove PII', () => {
  const itemDoc = criarItemExemplo({
    codigo: 'SIG-0105',
    nome: 'RG de João Pereira da Silva',
    descricao: 'CPF 123.456.789-00 na frente',
    fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  });

  const slide = construirSlideSeguro(itemDoc);
  assert.equal(slide.documentoPessoal, true);
  assert.equal(slide.nome, 'Documento pessoal');
  assert.equal(slide.descricao, '');
  assert.equal(slide.fotoUrl, undefined);

  const itemNormal = criarItemExemplo({
    donoNome: 'Maria Oliveira',
    donoMatricula: '20241011223',
    donoCpf: '111.222.333-44',
  });
  const slideNormal = construirSlideSeguro(itemNormal);
  assert.equal(slideNormal.documentoPessoal, false);
  assert.equal(slideNormal.nome, 'Garrafa térmica azul');
  assert.ok(slideNormal.fotoUrl);
  const textoSlide = JSON.stringify(slideNormal);
  assert.equal(textoContemPiiProibida(textoSlide, itemNormal), false);
});

test('obterStatusDownloadInstagram sinaliza download recente (<7 dias) e bloqueia devolvido', () => {
  const agora = new Date('2026-12-15T12:00:00.000Z');

  const devolvido = criarItemExemplo({ status: 'devolvido' });
  assert.equal(obterStatusDownloadInstagram(devolvido, agora).elegivel, false);

  const recente = criarItemExemplo({ baixadoEm: '2026-12-12T12:00:00.000Z' });
  const resRecente = obterStatusDownloadInstagram(recente, agora);
  assert.equal(resRecente.elegivel, true);
  assert.equal(resRecente.baixadoRecentemente, true);
  assert.equal(resRecente.diasRestantes, 4);

  const antigo = criarItemExemplo({ baixadoEm: '2026-12-08T11:59:59.000Z' });
  const resAntigo = obterStatusDownloadInstagram(antigo, agora);
  assert.equal(resAntigo.elegivel, true);
  assert.equal(resAntigo.baixadoRecentemente, false);
});

test('selecionarItensResumoSemanal limita a 10 slides, prioriza +60 dias e exclui devolvidos', () => {
  const agora = new Date('2026-12-15T12:00:00.000Z');
  const lista: ItemAchado[] = [];

  for (let i = 1; i <= 8; i += 1) {
    lista.push(
      criarItemExemplo({
        id: `rec-${i}`,
        codigo: `SIG-100${i}`,
        dataAchado: '2026-12-10',
        criadoEm: `2026-12-10T0${i}:00:00.000Z`,
      })
    );
  }

  for (let i = 1; i <= 5; i += 1) {
    lista.push(
      criarItemExemplo({
        id: `antigo-${i}`,
        codigo: `SIG-000${i}`,
        dataAchado: `2026-09-0${i}`,
        criadoEm: `2026-09-0${i}T10:00:00.000Z`,
      })
    );
  }

  lista.push(
    criarItemExemplo({
      id: 'devolvido-1',
      status: 'devolvido',
      dataAchado: '2026-01-01',
    })
  );

  const selecionados = selecionarItensResumoSemanal(lista, agora, 10);
  assert.equal(selecionados.length, 10);
  assert.deepEqual(
    selecionados.slice(0, 5).map((i) => i.id),
    ['antigo-1', 'antigo-2', 'antigo-3', 'antigo-4', 'antigo-5']
  );
  assert.equal(selecionados.some((i) => i.id === 'devolvido-1'), false);
});

test('gerarKitTextosFallbackInstagram e gerarKitTextosResumoSemanalFallback seguem diretrizes institucionais e zero PII', () => {
  const slideDoc = construirSlideSeguro(
    criarItemExemplo({
      codigo: 'SIG-0099',
      nome: 'CNH de Pedro Souza',
      descricao: 'Com foto',
      local: 'Biblioteca',
      turno: 'Vespertino',
      dataAchado: '2026-12-01',
    })
  );

  const kit = gerarKitTextosFallbackInstagram({ slide: slideDoc });
  assert.match(kit.legendas.completa, /SIG-0099/);
  assert.match(kit.legendas.completa, /Sala D3/);
  assert.match(kit.legendas.completa, /link na bio/i);
  assert.match(kit.hashtags, /#SIGAP/);
  assert.equal(kit.legendas.completa.includes('Pedro Souza'), false);
  assert.equal(kit.altText.includes('Pedro Souza'), false);
  assert.match(kit.altText, /Documento pessoal/);

  const kitResumo = gerarKitTextosResumoSemanalFallback([slideDoc]);
  assert.match(kitResumo.legendas.completa, /Resumo semanal/);
  assert.equal(kitResumo.legendas.completa.includes('Pedro Souza'), false);
});
