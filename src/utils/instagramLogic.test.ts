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

import {
  PRESETS_COMUNICACAO_INSTAGRAM,
  construirSlideComunicacao,
  construirSlideDevolvidoSeguro,
  construirSlideNovosCadastrados,
} from '../config/templatesPostsSigap';

test('construirSlideDevolvidoSeguro e gerarKitTextosFallbackInstagram removem integralmente dados do dono e suportam todos os templates', () => {
  const itemDevolvido = criarItemExemplo({
    codigo: 'SIG-0250',
    status: 'devolvido',
    devolvidoEm: '2026-12-14',
    donoNome: 'Mariana Fernandes Costa',
    donoMatricula: '20231088776',
    donoCpf: '123.987.654-32',
    donoContato: '(84) 99999-1111',
    donoTipo: 'Aluno',
  });

  const slideDev = construirSlideDevolvidoSeguro(itemDevolvido, 'claro');
  assert.equal(slideDev.template, 'devolvido');
  assert.equal(slideDev.fotoUrl, undefined);
  assert.equal(textoContemPiiProibida(JSON.stringify(slideDev), itemDevolvido), false);

  const kitDev = gerarKitTextosFallbackInstagram({ slide: slideDev });
  assert.match(kitDev.legendas.completa, /SIG-0250/);
  assert.match(kitDev.legendas.completa, /devolvido/i);
  assert.match(kitDev.altText, /Objeto devolvido/i);
  assert.equal(kitDev.legendas.completa.includes('Mariana'), false);
  assert.equal(kitDev.legendas.completa.includes('20231088776'), false);

  const slideNovos = construirSlideNovosCadastrados([itemDevolvido], 'escuro');
  const kitNovos = gerarKitTextosFallbackInstagram({ slide: slideNovos });
  assert.match(kitNovos.legendas.completa, /Novos objetos/i);

  const presetAviso = PRESETS_COMUNICACAO_INSTAGRAM.aviso[0];
  const slideAviso = construirSlideComunicacao({
    template: 'aviso',
    tema: 'claro',
    codigoTag: presetAviso.codigoTag,
    titulo: presetAviso.titulo,
    descricao: presetAviso.descricao,
    modulos: presetAviso.modulos,
    rodapeChamada: presetAviso.rodapeChamada,
    rodapeDetalhe: presetAviso.rodapeDetalhe,
  });
  const kitAviso = gerarKitTextosFallbackInstagram({ slide: slideAviso });
  assert.match(kitAviso.legendas.completa, /Prazo de guarda/i);
  assert.match(kitAviso.altText, /COMUNICADO OFICIAL/i);
  assert.match(kitAviso.hashtags, /#SIGAP/);
});

import { formatarLocalSeguroPost } from './instagramLogic';

test('formatarLocalSeguroPost preserva locais cadastrados e aplica fallback neutro quando vazio', () => {
  assert.equal(formatarLocalSeguroPost({ local: 'Biblioteca', sala: '' }), 'Biblioteca');
  assert.equal(formatarLocalSeguroPost({ local: 'Pátio', sala: '' }), 'Pátio');
  assert.equal(formatarLocalSeguroPost({ local: 'Sala de aula', sala: '' }), 'Sala de aula');
  assert.equal(formatarLocalSeguroPost({ local: 'Sala de aula', sala: 'B-12' }), 'Sala B-12');
  assert.equal(formatarLocalSeguroPost({ local: 'Laboratório', sala: '' }), 'Laboratório');
  assert.equal(formatarLocalSeguroPost({ local: '', sala: '' }), 'Local não informado');
  assert.equal(formatarLocalSeguroPost({ local: 'Outro', localOutro: '', sala: '' }), 'Local não informado');
  assert.equal(
    formatarLocalSeguroPost({ local: 'Outro', localOutro: 'Quadra Poliesportiva', sala: '' }),
    'Quadra Poliesportiva'
  );

  const slideSemLocal = construirSlideSeguro(
    criarItemExemplo({
      local: '' as unknown as ItemAchado['local'],
      sala: '',
      nome: 'Caderno',
    })
  );
  assert.equal(slideSemLocal.local, 'Local não informado');
  const kitVazio = gerarKitTextosFallbackInstagram({ slide: slideSemLocal });
  assert.match(kitVazio.legendas.completa, /sem local específico informado/i);
  assert.match(kitVazio.textoStory, /Local não informado/);
});

import { gerarAltTextAguardandoInstagram } from './instagramLogic';

test('aguardando: altText descreve exatamente tema, selo e presença/ausência de fachadas e Entre Trilhos e Memórias por formato', () => {
  const slideFotoClaro = construirSlideSeguro(
    criarItemExemplo({
      codigo: 'SIG-0777',
      nome: 'Mochila preta',
      fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    })
  );
  slideFotoClaro.tema = 'claro';

  // 4:5 (feed), 9:16 (story) e 1,91:1 (paisagem): sem fachadas nem "Entre Trilhos e Memórias"
  for (const formato of ['feed', 'story', 'paisagem'] as const) {
    const kit = gerarKitTextosFallbackInstagram({
      slide: slideFotoClaro,
      temFoto: true,
      formato,
    });
    assert.match(kit.altText, /tema claro/i);
    assert.match(kit.altText, /Selo "Aguardando dono"/i);
    assert.match(kit.altText, /com a foto do objeto/i);
    assert.equal(/fachadas|rotunda|prédio histórico/i.test(kit.altText), false);
    assert.equal(/entre trilhos e memórias/i.test(kit.altText), false);
  }

  // 1:1 (quadrado): com fachadas e "Entre Trilhos e Memórias"
  const kitQuadEscuro = gerarKitTextosFallbackInstagram({
    slide: { ...slideFotoClaro, tema: 'escuro' },
    temFoto: false,
    formato: 'quadrado',
  });
  assert.match(kitQuadEscuro.altText, /tema escuro/i);
  assert.match(kitQuadEscuro.altText, /Selo "Aguardando dono"/i);
  assert.match(kitQuadEscuro.altText, /fachadas/i);
  assert.match(kitQuadEscuro.altText, /Entre Trilhos e Memórias/);
  assert.equal(/com a foto do objeto/i.test(kitQuadEscuro.altText), false);

  const altDoc = gerarAltTextAguardandoInstagram({
    slide: construirSlideSeguro(
      criarItemExemplo({ nome: 'RG escolar', codigo: 'SIG-0888' })
    ),
    formato: 'feed',
  });
  assert.match(altDoc, /sem foto nem detalhes pessoais: Documento pessoal/i);
  assert.equal(/fachadas|entre trilhos/i.test(altDoc), false);
});

test('aguardando: legenda "Leve e engajadora" evita concordância de gênero com o objeto', () => {
  const slideFem = construirSlideSeguro(
    criarItemExemplo({ nome: 'Garrafa térmica azul' })
  );
  const kitV0 = gerarKitTextosFallbackInstagram({ slide: slideFem, variacao: 0 });
  assert.ok(
    kitV0.legendas.leve.startsWith(
      'Será que alguém está procurando este achado? Garrafa térmica azul aguarda o dono na Sala D3!'
    )
  );
  assert.equal(/Ele está esperando/i.test(kitV0.legendas.leve), false);

  const kitV1 = gerarKitTextosFallbackInstagram({ slide: slideFem, variacao: 1 });
  assert.match(
    kitV1.legendas.leve,
    /Novo achado no acervo: Garrafa térmica azul \(SIG-0042\) aguarda o dono na Sala D3/
  );

  const slideDoc = construirSlideSeguro(
    criarItemExemplo({ nome: 'Carteira de estudante' })
  );
  const kitDocV0 = gerarKitTextosFallbackInstagram({ slide: slideDoc, variacao: 0 });
  assert.ok(
    kitDocV0.legendas.leve.startsWith(
      'Será que alguém está procurando este achado? Documento pessoal aguarda o dono na Sala D3!'
    )
  );
});


