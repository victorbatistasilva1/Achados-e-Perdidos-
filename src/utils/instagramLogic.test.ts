import assert from 'node:assert/strict';
import test from 'node:test';
import type { ItemAchado } from '../types/sigap';
import {
  construirSlideSeguro,
  detectarDocumentoPessoal,
  gerarAltTextFallbackInstagram,
  gerarLegendaFallbackInstagram,
  podeGerarPostParaItem,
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
  assert.equal(slide.nome, 'Documento pessoal encontrado');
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

test('podeGerarPostParaItem bloqueia repetição em menos de 7 dias e libera após 7 dias', () => {
  const agora = new Date('2026-12-15T12:00:00.000Z');

  const devolvido = criarItemExemplo({ status: 'devolvido' });
  assert.equal(podeGerarPostParaItem(devolvido, agora).permitido, false);

  const recente = criarItemExemplo({ postadoEm: '2026-12-12T12:00:00.000Z' });
  const resRecente = podeGerarPostParaItem(recente, agora);
  assert.equal(resRecente.permitido, false);
  assert.equal(resRecente.diasRestantes, 4);

  const antigo = criarItemExemplo({ postadoEm: '2026-12-08T11:59:59.000Z' });
  assert.equal(podeGerarPostParaItem(antigo, agora).permitido, true);
});

test('selecionarItensResumoSemanal limita a 10 slides, prioriza +60 dias e exclui devolvidos/recentes', () => {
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
    }),
    criarItemExemplo({
      id: 'cooldown-1',
      dataAchado: '2026-01-01',
      postadoEm: '2026-12-14T10:00:00.000Z',
    })
  );

  const selecionados = selecionarItensResumoSemanal(lista, agora, 10);
  assert.equal(selecionados.length, 10);
  // Os 5 primeiros devem ser todos os itens +60 dias em ordem decrescente de idade
  assert.deepEqual(
    selecionados.slice(0, 5).map((i) => i.id),
    ['antigo-1', 'antigo-2', 'antigo-3', 'antigo-4', 'antigo-5']
  );
  assert.equal(selecionados.some((i) => i.id === 'devolvido-1'), false);
  assert.equal(selecionados.some((i) => i.id === 'cooldown-1'), false);
});

test('gerarLegendaFallbackInstagram e gerarAltTextFallbackInstagram seguem diretrizes institucionais e zero PII', () => {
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

  const legenda = gerarLegendaFallbackInstagram({
    tipo: 'achado',
    slides: [slideDoc],
  });
  const altText = gerarAltTextFallbackInstagram({
    tipo: 'achado',
    slides: [slideDoc],
  });

  assert.match(legenda, /SIG-0099/);
  assert.match(legenda, /Sala D3/);
  assert.match(legenda, /link na bio/i);
  assert.match(legenda, /#SIGAP/);
  assert.equal(legenda.includes('Pedro Souza'), false);
  assert.equal(altText.includes('Pedro Souza'), false);
  assert.match(altText, /Documento pessoal encontrado/);
});
