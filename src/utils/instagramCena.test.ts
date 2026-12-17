import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FILETE_TRICOLOR_SIGAP,
  PALETA_SIGAP,
  TOKENS_POST_INSTAGRAM_SIGAP,
} from '../config/identidadeVisual';
import {
  PRESETS_COMUNICACAO_INSTAGRAM,
  construirSlideComunicacao,
  construirSlideDevolvidoSeguro,
  construirSlideNovosCadastrados,
} from '../config/templatesPostsSigap';
import type { FormatoArteInstagram, ItemAchado, SlidePostInstagram, TemaArteInstagram } from '../types/sigap';
import {
  ORDEM_FORMATOS_INSTAGRAM,
  calcularRecorteCover,
  estimarLarguraTextoSemCanvas,
  resolverCenaPostInstagram,
} from './instagramCena';

function criarItemTeste(parcial: Partial<ItemAchado> = {}): ItemAchado {
  return {
    id: 'item-cena-1',
    codigo: 'SIG-0404',
    nome: 'Chaveiro metálico com cartão de acesso',
    descricao: 'Encontrado próximo ao balcão da biblioteca central no turno matutino.',
    local: 'Biblioteca',
    sala: 'Piso superior',
    campus: 'Natal – Centro Histórico',
    turno: 'Matutino',
    dataAchado: '2026-12-12',
    encontradoPor: 'Equipe SEAC',
    encontradoPorMatricula: '202400001',
    registradoPor: 'Admin',
    status: 'aguardando',
    criadoEm: '2026-12-12T09:00:00.000Z',
    ...parcial,
  };
}

function criarSlide(parcial: Partial<SlidePostInstagram> = {}): SlidePostInstagram {
  return {
    itemId: 'slide-1',
    codigo: 'SIG-0404',
    nome: 'Calculadora científica',
    descricao: 'Modelo Casio com tampa protetora preta.',
    local: 'Biblioteca',
    turno: 'Matutino',
    dataAchado: '2026-12-12',
    documentoPessoal: false,
    ...parcial,
  };
}

test('resolverCenaPostInstagram é determinística e usa resolução nativa 1080×H e zonas seguras v4.0.0', () => {
  const slide = criarSlide({
    fotoUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGNgAAIAAAUAAXpeqz8=',
  });

  const esperaAlturas: Record<FormatoArteInstagram, number> = {
    feed: 1350,
    quadrado: 1080,
    story: 1920,
    paisagem: 566,
  };

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    const a = resolverCenaPostInstagram({
      slide,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 1600, altura: 900 },
      logoCampusDimensoes: { largura: 970, altura: 255 },
      indiceSlide: 1,
      totalSlides: 5,
    });
    const b = resolverCenaPostInstagram({
      slide,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 1600, altura: 900 },
      logoCampusDimensoes: { largura: 970, altura: 255 },
      indiceSlide: 1,
      totalSlides: 5,
    });

    assert.deepEqual(a, b);
    assert.equal(a.largura, 1080);
    assert.equal(a.altura, esperaAlturas[formato]);
    assert.equal(a.metricasFit.cabe, true);
    const minGap = formato === 'paisagem' ? 18 : formato === 'quadrado' ? 20 : 24;
    assert.ok(a.metricasFit.gapCabMiolo >= minGap);
    assert.ok(a.metricasFit.gapMioloRodape >= minGap);
  }

  const cenaStory = resolverCenaPostInstagram({
    slide,
    formato: 'story',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.deepEqual(cenaStory.zonaSegura, {
    topo: TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story.topoPx,
    base: TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story.basePx,
    lateral: TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story.lateralPx,
  });
  assert.equal(cenaStory.zonaSegura.topo, 250);
  assert.equal(cenaStory.zonaSegura.base, 350);
});

test('resolverCenaPostInstagram aplica tokens canônicos v4.0.0 (filete tricolor, barra do card, placa SIG e paleta estática)', () => {
  const cena = resolverCenaPostInstagram({
    slide: criarSlide({ template: 'aguardando', tema: 'escuro' }),
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });

  assert.equal(cena.fileteTricolor.segmentos.length, 3);
  assert.deepEqual(
    cena.fileteTricolor.segmentos.map((s) => ({ cor: s.cor, percentual: s.percentual })),
    FILETE_TRICOLOR_SIGAP.map((f) => ({ cor: f.cor, percentual: f.percentual }))
  );
  const somaLarguraFilete = cena.fileteTricolor.segmentos.reduce((acc, s) => acc + s.largura, 0);
  assert.equal(somaLarguraFilete, 1080);

  assert.equal(cena.miolo.codigoPlaca.fundo, TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.fundo);
  assert.equal(cena.miolo.codigoPlaca.borda, TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.borda);
  assert.equal(cena.miolo.codigoPlaca.corTexto, TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.texto);
  assert.equal(cena.miolo.codigoPlaca.corMarco, TOKENS_POST_INSTAGRAM_SIGAP.semaforoStatus.aguardando.acento);
  assert.equal(cena.miolo.codigoPlaca.subtitulo.ativo, false);
  assert.equal(cena.miolo.seloSuperior.fundo, TOKENS_POST_INSTAGRAM_SIGAP.semaforoStatus.aguardando.fundoClaro);
  assert.equal(cena.miolo.seloSuperior.corTexto, TOKENS_POST_INSTAGRAM_SIGAP.semaforoStatus.aguardando.textoClaro);
  assert.equal(cena.miolo.cartao.barraTopo.corPrincipal, PALETA_SIGAP.verdeHistorico);
  assert.equal(cena.miolo.cartao.barraTopo.corAcento, PALETA_SIGAP.vermelhoInstitucional);
  assert.ok(!cena.paletaMarca.primaria.includes('var('));
  assert.equal(cena.substrato.fachadas, null);
  assert.equal(cena.substrato.cruzetas.pontos.length, 2);

  const cenaDevolvido = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(criarItemTeste({ status: 'devolvido' }), 'claro'),
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.equal(cenaDevolvido.miolo.cartao.barraTopo.corPrincipal, PALETA_SIGAP.verdeAcao);
  assert.equal(cenaDevolvido.miolo.seloSuperior.ehDevolvido, true);
});

test('novos_cadastrados preserva e posiciona itemRes.meta sem colisão com código e nome', () => {
  const itens = [
    criarItemTeste({ id: '1', codigo: 'SIG-0101', nome: 'Garrafa térmica azul metálica' }),
    criarItemTeste({ id: '2', codigo: 'SIG-0102', nome: 'Caderno universitário de 10 matérias com capa verde' }),
    criarItemTeste({ id: '3', codigo: 'SIG-0103', nome: 'Fones Bluetooth brancos' }),
  ];
  const slideNovos = construirSlideNovosCadastrados(itens, 'escuro');

  for (const formato of ['feed', 'quadrado', 'story'] as const) {
    const cena = resolverCenaPostInstagram({
      slide: slideNovos,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });

    assert.equal(cena.miolo.listaNovos.ativo, true);
    assert.equal(cena.miolo.listaNovos.itens.length, 3);
    for (let i = 0; i < cena.miolo.listaNovos.itens.length; i += 1) {
      const linha = cena.miolo.listaNovos.itens[i];
      assert.ok(linha.meta.length > 0, 'itemRes.meta deve ser incluído na linha');
      assert.ok(linha.codigoX < linha.nomeX);
      assert.ok(linha.nomeX < linha.metaX);
      assert.ok(linha.metaX >= linha.x && linha.metaX < linha.x + linha.largura);
    }
  }
  const slideNovos4 = construirSlideNovosCadastrados(
    [
      ...itens,
      criarItemTeste({ id: '4', codigo: 'SIG-0104', nome: 'Estojo preto com zíper' }),
    ],
    'escuro'
  );
  const cenaPaisagem = resolverCenaPostInstagram({
    slide: slideNovos4,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
    logoCampusDimensoes: { largura: 970, altura: 255 },
  });
  assert.equal(cenaPaisagem.metricasFit.cabe, true);
  assert.ok(cenaPaisagem.metricasFit.tituloFontPx >= 40);
  assert.equal(cenaPaisagem.miolo.listaNovos.ativo, true);
  assert.equal(cenaPaisagem.miolo.listaNovos.itens.length, 4);
  for (const linha of cenaPaisagem.miolo.listaNovos.itens) {
    assert.ok(linha.meta.length > 0, 'itemRes.meta deve ser exibido também em paisagem');
    assert.ok(linha.x >= cenaPaisagem.miolo.titulo.x + cenaPaisagem.miolo.titulo.larguraMax);
    assert.ok(linha.y + linha.altura <= cenaPaisagem.miolo.cartao.y + cenaPaisagem.miolo.cartao.altura);
  }
});

test('paisagem quebra módulos longos em múltiplas linhas reais dentro do cartão', () => {
  const localExtenso =
    'Auditório Pedro Silveira e Sá Leitão no Prédio Histórico das Rocas próximo ao pátio ferroviário e biblioteca central';
  const cena = resolverCenaPostInstagram({
    slide: criarSlide({
      nome: 'Garrafa',
      local: localExtenso,
      turno: 'Vespertino',
      fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    }),
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1200, altura: 900 },
    logoCampusDimensoes: { largura: 970, altura: 255 },
  });

  assert.equal(cena.metricasFit.cabe, true);
  assert.equal(cena.miolo.modulos.modo, 'paisagem_inline');
  const itemLocal = cena.miolo.modulos.paisagemItens.find(
    (it) => it.rotulo === 'LOCAL ONDE FOI ENCONTRADO:'
  );
  assert.ok(itemLocal);
  assert.ok(itemLocal.iconeLocalizacao, 'Paisagem deve incluir ícone Lucide MapPin no módulo de localização');
  assert.ok(itemLocal.valorLinhas.length > 1, 'Valor longo em paisagem deve quebrar em várias linhas');
  for (let i = 1; i < itemLocal.valorLinhas.length; i += 1) {
    assert.ok(itemLocal.valorLinhas[i].y > itemLocal.valorLinhas[i - 1].y);
    assert.equal(itemLocal.valorLinhas[i].x, itemLocal.valorLinhas[0].x);
  }
});

test('calcularRecorteCover cobre fotos retrato, paisagem, quadradas e panorâmicas sem distorção', () => {
  const destinos = [
    { w: 912, h: 420 },
    { w: 330, h: 520 },
    { w: 240, h: 180 },
  ];
  const origens = [
    { rotulo: 'retrato', w: 600, h: 1200 },
    { rotulo: 'paisagem', w: 1920, h: 1080 },
    { rotulo: 'quadrada', w: 1000, h: 1000 },
    { rotulo: 'panoramica', w: 2400, h: 600 },
  ];

  for (const o of origens) {
    for (const d of destinos) {
      const rec = calcularRecorteCover(o.w, o.h, d.w, d.h);
      assert.ok(rec.sx >= -0.001 && rec.sy >= -0.001);
      assert.ok(rec.sx + rec.sw <= o.w + 0.001);
      assert.ok(rec.sy + rec.sh <= o.h + 0.001);
      const ratioOrigem = rec.sw / rec.sh;
      const ratioDestino = d.w / d.h;
      assert.ok(
        Math.abs(ratioOrigem - ratioDestino) < 0.01,
        `[${o.rotulo}] proporção do recorte deve igualar o quadro destino`
      );
    }
  }
});

test('todos os 7 templates × 4 formatos × 2 temas respeitam fronteiras e áreas seguras sem texto sobreposto', () => {
  const item = criarItemTeste();
  const slides: SlidePostInstagram[] = [
    criarSlide({ template: 'aguardando', tema: 'escuro' }),
    criarSlide({ template: 'aguardando', tema: 'claro', fotoUrl: 'data:image/jpeg;base64,/9j/4AAQ' }),
    construirSlideDevolvidoSeguro(item, 'claro'),
    construirSlideDevolvidoSeguro(item, 'escuro'),
    construirSlideNovosCadastrados([item, criarItemTeste({ id: '2', codigo: 'SIG-0405' })], 'escuro'),
    construirSlideNovosCadastrados([item, criarItemTeste({ id: '2', codigo: 'SIG-0405' })], 'claro'),
  ];

  for (const tmpl of ['aviso', 'retirada', 'campanha', 'orientacoes'] as const) {
    const preset = PRESETS_COMUNICACAO_INSTAGRAM[tmpl][0];
    for (const tema of ['escuro', 'claro'] as const satisfies readonly TemaArteInstagram[]) {
      slides.push(
        construirSlideComunicacao({
          template: tmpl,
          tema,
          codigoTag: preset.codigoTag,
          titulo: preset.titulo,
          descricao: preset.descricao,
          modulos: preset.modulos,
          rodapeChamada: preset.rodapeChamada,
          rodapeDetalhe: preset.rodapeDetalhe,
        })
      );
    }
  }

  for (const slide of slides) {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const cena = resolverCenaPostInstagram({
        slide,
        formato,
        medirTexto: estimarLarguraTextoSemCanvas,
        logoCampusDimensoes: { largura: 970, altura: 255 },
      });

      assert.equal(cena.metricasFit.cabe, true);
      const minGap = formato === 'paisagem' ? 18 : formato === 'quadrado' ? 20 : 24;
      assert.ok(cena.miolo.topY - cena.cabecalho.bottomY >= minGap);
      assert.ok(cena.rodape.topY - cena.miolo.bottomY >= minGap);
      assert.ok(cena.miolo.cartao.y + cena.miolo.cartao.altura <= cena.miolo.bottomY);
      assert.ok(cena.miolo.cartao.x >= cena.zonaSegura.lateral);
      assert.ok(cena.miolo.cartao.x + cena.miolo.cartao.largura <= cena.largura - cena.zonaSegura.lateral);
      assert.equal(cena.cabecalho.divisorTrilho.tipo, 'simples');
      assert.equal(cena.cabecalho.divisorTrilho.rotulo, '');
      assert.equal(cena.substrato.cruzetas.pontos.length, 2);
      assert.equal(cena.miolo.indicadorLateral.ativo, false);
      assert.equal(/\bdoc\./i.test(JSON.stringify(cena.miolo.modulos) + cena.rodape.detalhe.texto), false);
      if (slide.template === 'aguardando') {
        assert.ok(cena.rodape.detalhe.texto.includes('documento com foto'));
      }
      if (formato !== 'paisagem') {
        assert.ok(cena.cabecalho.emblema.largura >= 64);
      }

      // Valida separação rigorosa da faixa arquitetônica (zero colisão com cartão e rodapé)
      if (cena.substrato.fachadas) {
        const f = cena.substrato.fachadas;
        assert.ok(
          f.faixaLimites.y > cena.miolo.bottomY,
          `[${slide.template}/${formato}] Faixa patrimonial deve iniciar abaixo de miolo.bottomY`
        );
        assert.ok(
          f.faixaLimites.y + f.faixaLimites.altura < cena.rodape.topY,
          `[${slide.template}/${formato}] Faixa patrimonial não pode encostar nem sobrepor o rodapé`
        );
        const casaraoBottom = f.casarao.y + f.casarao.viewBoxAltura * f.casarao.escala;
        const rotundaBottom = f.rotunda.y + f.rotunda.viewBoxAltura * f.rotunda.escala;
        assert.ok(f.casarao.y >= f.faixaLimites.y);
        assert.ok(casaraoBottom <= f.faixaLimites.y + f.faixaLimites.altura);
        assert.ok(f.rotunda.y >= f.faixaLimites.y);
        assert.ok(rotundaBottom <= f.faixaLimites.y + f.faixaLimites.altura);
        assert.ok(f.trilhos.ySecundario <= f.faixaLimites.y + f.faixaLimites.altura);
      }
    }
  }
});

test('cada um dos 4 formatos aplica composição própria sem espaços mortos, com painel sem foto e paisagem horizontal completa', () => {
  const slideSemFoto = criarSlide({
    nome: 'Estojo azul com zíper duplo',
    descricao: 'Encontrado próximo ao balcão da biblioteca central no turno matutino.',
    fotoUrl: undefined,
    template: 'aguardando',
    tema: 'escuro',
  });
  const slideComFoto = criarSlide({
    nome: 'Estojo azul com zíper duplo',
    fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    template: 'aguardando',
    tema: 'claro',
  });

  // 1. Aguardando sem foto não cria caixa vazia; amplia título e mantém leitura limpa nos 3 formatos prioritários
  for (const fmt of ['feed', 'quadrado', 'story'] as const) {
    const cena = resolverCenaPostInstagram({
      slide: slideSemFoto,
      formato: fmt,
      medirTexto: estimarLarguraTextoSemCanvas,
    });
    assert.equal(cena.miolo.painelAlternativo, null);
    assert.equal(cena.miolo.foto.ativo, false);
    assert.ok(cena.metricasFit.tituloFontPx >= 56);
    assert.ok(cena.miolo.inicioY - cena.miolo.topY <= 44);
    assert.equal(cena.rodape.detalhe.ativo, true);
    assert.ok(cena.rodape.detalhe.texto.includes('documento com foto'));
  }

  // Templates de resultado/comunicado (ex.: devolvido) preservam painel alternativo e faixa Fraunces no Feed/Quadrado/Story
  const cenaDevolvidoFeed = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(criarItemTeste({ status: 'devolvido' }), 'escuro'),
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.ok(cenaDevolvidoFeed.miolo.painelAlternativo);
  assert.equal(cenaDevolvidoFeed.miolo.painelAlternativo.modo, 'faixa_interna');
  assert.ok(cenaDevolvidoFeed.substrato.fachadas?.assinaturaEditorial);
  assert.equal(cenaDevolvidoFeed.substrato.fachadas.assinaturaEditorial.texto, 'Entre Trilhos e Memórias');
  assert.ok(cenaDevolvidoFeed.substrato.fachadas.assinaturaEditorial.fonteCss.includes('Fraunces'));

  // 2. Quadrado com foto usa coluna esquerda dedicada com enquadramento contain sobre #F4F6F8
  const cenaQuadFoto = resolverCenaPostInstagram({
    slide: slideComFoto,
    formato: 'quadrado',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1200, altura: 900 },
  });
  assert.equal(cenaQuadFoto.miolo.foto.modo, 'coluna_esquerda');
  assert.equal(cenaQuadFoto.miolo.foto.modoAjuste, 'contain');
  assert.equal(cenaQuadFoto.miolo.foto.fundoNeutro, PALETA_SIGAP.cinzaNeutro);
  assert.equal(cenaQuadFoto.miolo.foto.recorteCover, null);
  assert.ok(cenaQuadFoto.miolo.foto.destinoContain);
  assert.equal(cenaQuadFoto.rodape.detalhe.ativo, true);
  assert.ok(cenaQuadFoto.rodape.detalhe.texto.includes('Sala D3'));

  // 3. Feed 4:5 e Story 9:16 com foto usam arranjo de foto no topo >= 480 px com contain sobre #F4F6F8 e selo dentro do cartão
  for (const fmtVertical of ['feed', 'story'] as const) {
    const cenaFoto = resolverCenaPostInstagram({
      slide: slideComFoto,
      formato: fmtVertical,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 600, altura: 1200 },
    });
    assert.equal(cenaFoto.miolo.foto.modo, 'topo');
    assert.equal(cenaFoto.miolo.foto.modoAjuste, 'contain');
    assert.equal(cenaFoto.miolo.foto.fundoNeutro, PALETA_SIGAP.cinzaNeutro);
    assert.ok(cenaFoto.miolo.foto.altura >= 480);
    assert.equal(cenaFoto.miolo.seloDentroDoCartao, true);
    assert.equal(cenaFoto.substrato.fachadas, null);
  }

  // 4. Paisagem (1,91:1): aguardando usa contain com foto à direita e sem painel vazio quando ausente; devolvido mantém Rotunda lateral
  const cenaPaisagemFoto = resolverCenaPostInstagram({
    slide: slideComFoto,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1600, altura: 900 },
  });
  assert.equal(cenaPaisagemFoto.miolo.foto.modo, 'coluna_direita');
  assert.equal(cenaPaisagemFoto.miolo.foto.modoAjuste, 'contain');
  assert.ok(cenaPaisagemFoto.miolo.foto.x >= cenaPaisagemFoto.miolo.titulo.x + cenaPaisagemFoto.miolo.titulo.larguraMax);
  assert.equal(cenaPaisagemFoto.rodape.detalhe.ativo, true);

  const cenaPaisagemSemFoto = resolverCenaPostInstagram({
    slide: slideSemFoto,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.equal(cenaPaisagemSemFoto.miolo.painelAlternativo, null);
  assert.equal(cenaPaisagemSemFoto.rodape.assinaturaEditorial.ativo, false);

  const cenaDevolvidoPaisagem = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(
      criarItemTeste({ nome: 'Garrafa térmica azul', status: 'devolvido' }),
      'escuro'
    ),
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.equal(cenaDevolvidoPaisagem.rodape.assinaturaEditorial.ativo, true);
  assert.equal(cenaDevolvidoPaisagem.rodape.assinaturaEditorial.texto, 'Entre Trilhos e Memórias');
  assert.ok(cenaDevolvidoPaisagem.miolo.painelAlternativo);
  assert.equal(cenaDevolvidoPaisagem.miolo.painelAlternativo.modo, 'painel_lateral');
  assert.equal(cenaDevolvidoPaisagem.miolo.painelAlternativo.desenhoRotunda, true);
  assert.equal(cenaDevolvidoPaisagem.miolo.painelAlternativo.etiquetaInstitucional, 'VIA LIVRE · SIGAP');
  assert.equal(cenaDevolvidoPaisagem.miolo.painelAlternativo.editorialTexto, null);
  assert.ok(
    cenaDevolvidoPaisagem.miolo.painelAlternativo.x >=
      cenaDevolvidoPaisagem.miolo.titulo.x + cenaDevolvidoPaisagem.miolo.titulo.larguraMax
  );
  assert.equal(cenaDevolvidoPaisagem.rodape.detalhe.ativo, true);
});

test('diferencia localização institucional do local do objeto nos 4 formatos, remove coordenadas falsas e valida 6 locais reais', () => {
  const cenariosLocais = [
    { rotulo: 'Biblioteca', localEntrada: 'Biblioteca', esperado: 'Biblioteca' },
    { rotulo: 'Pátio', localEntrada: 'Pátio', esperado: 'Pátio' },
    { rotulo: 'Sala de aula', localEntrada: 'Sala de aula', esperado: 'Sala de aula' },
    { rotulo: 'Laboratório', localEntrada: 'Laboratório', esperado: 'Laboratório' },
    {
      rotulo: 'Localização extensa',
      localEntrada:
        'Laboratório de Informática Aplicada II – Bloco Acadêmico Superior, Ala Leste próximo à escadaria central',
      esperado:
        'Laboratório de Informática Aplicada II – Bloco Acadêmico Superior, Ala Leste próximo à escadaria central',
    },
    { rotulo: 'Campo de localização vazio', localEntrada: '   ', esperado: 'Local não informado' },
  ];

  for (const cenario of cenariosLocais) {
    for (const comFoto of [false, true]) {
      const slideBase = criarSlide({
        nome: 'Garrafa térmica azul',
        descricao: 'Com tampa rosqueável e alça lateral.',
        local: cenario.localEntrada,
        turno: 'Vespertino',
        dataAchado: '2026-12-12',
        fotoUrl: comFoto ? 'data:image/jpeg;base64,/9j/4AAQSkZJRg==' : undefined,
        tema: comFoto ? 'claro' : 'escuro',
        template: 'aguardando',
      });

      for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
        const cena = resolverCenaPostInstagram({
          slide: slideBase,
          formato,
          medirTexto: estimarLarguraTextoSemCanvas,
          fotoDimensoes: slideBase.fotoUrl ? { largura: 1200, altura: 900 } : null,
        });

      assert.equal(cena.metricasFit.cabe, true, `[${cenario.rotulo}/${formato}] Deve caber sem transbordo`);

      // 1. Nenhuma coordenada não verificada em qualquer elemento da cena
      const dumpTexto = JSON.stringify({
        cabecalho: cena.cabecalho.subtitulo.linhas,
        indicador: cena.miolo.indicadorLateral.texto,
        painel: cena.miolo.painelAlternativo,
        modulos: cena.miolo.modulos,
        rodape: cena.rodape,
      });
      assert.equal(
        /5°\s*4[67]|°\d+[′']?[NS]/i.test(dumpTexto),
        false,
        `[${cenario.rotulo}/${formato}] Não deve conter coordenadas aproximadas ou inventadas`
      );

      // 2. Identificação institucional clara no cabeçalho, sem ROCAS · NATAL – RN nem repetição geográfica
      assert.equal(cena.cabecalho.subtitulo.linhas[0], 'Achados & Perdidos');
      assert.equal(
        cena.cabecalho.subtitulo.linhas.slice(1).join(' '),
        'IFRN Campus Natal – Centro Histórico'
      );
      assert.equal(cena.miolo.indicadorLateral.ativo, false);
      assert.equal(cena.miolo.indicadorLateral.texto, '');

      // 3. Módulo de localização destaca exclusivamente o local real do objeto com MapPin
      if (formato === 'paisagem') {
        assert.equal(cena.miolo.modulos.modo, 'paisagem_inline');
        const modLocal = cena.miolo.modulos.paisagemItens.find(
          (m) => m.rotulo === 'LOCAL ONDE FOI ENCONTRADO:'
        );
        assert.ok(modLocal, `[${cenario.rotulo}] Paisagem deve exibir LOCAL ONDE FOI ENCONTRADO:`);
        assert.ok(modLocal.iconeLocalizacao, `[${cenario.rotulo}] Paisagem deve ter ícone MapPin`);
        const valorRenderizado = modLocal.valorLinhas.map((l) => l.texto).join(' ');
        assert.equal(valorRenderizado, cenario.esperado);
        assert.equal(valorRenderizado.includes('IFRN Campus'), false);
        assert.equal(valorRenderizado.includes('Rocas'), false);
      } else if (formato === 'feed' || formato === 'story') {
        assert.equal(cena.miolo.modulos.modo, 'linha_unica_card');
        assert.ok(cena.miolo.modulos.linhaUnica);
        assert.equal(cena.miolo.modulos.linhaUnica.rotulo, 'Encontrado em:');
        assert.ok(cena.miolo.modulos.linhaUnica.iconeLocalizacao);
        const valorRenderizado = cena.miolo.modulos.linhaUnica.valorLinhas.map((l) => l.texto).join(' ');
        assert.ok(valorRenderizado.includes(cenario.esperado));
        assert.ok(valorRenderizado.includes('12/12/2026'));
        assert.ok(valorRenderizado.includes('Vespertino'));
      } else {
        assert.equal(cena.miolo.modulos.modo, 'grade_colunas');
        const celLocal = cena.miolo.modulos.celulas.find(
          (c) => c.rotulo === 'LOCAL ONDE FOI ENCONTRADO'
        );
        assert.ok(celLocal, `[${cenario.rotulo}/${formato}] Deve exibir célula LOCAL ONDE FOI ENCONTRADO`);
        assert.ok(celLocal.iconeLocalizacao, `[${cenario.rotulo}/${formato}] Deve incluir ícone MapPin`);
        const valorRenderizado = celLocal.valorLinhas.map((l) => l.texto).join(' ');
        assert.equal(valorRenderizado, cenario.esperado);
        // Bento 1+2: célula de localização ocupa largura total do textoAreaW acima de Turno e Data
        assert.equal(celLocal.largura, cena.metricasFit.textoAreaW);
        assert.equal(cena.miolo.modulos.celulas.length, 3);
        assert.ok(cena.miolo.modulos.celulas[1].y > celLocal.y + celLocal.altura);
      }
      }
    }
  }
});

test('refinamento Etapa 2: remove linhas repetidas, aplica pisos de fonte, remove cruzetas inferiores e preserva descrição sem reticências', () => {
  const slideFoto = criarSlide({
    nome: 'Garrafa térmica azul metálica',
    descricao: 'Encontrada próximo ao bebedouro central com tampa preta rosqueável.',
    local: 'Pátio',
    turno: 'Vespertino',
    dataAchado: '2026-12-12',
    fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
  });
  const slideSemFoto = criarSlide({
    nome: 'Garrafa térmica azul metálica',
    descricao: 'Encontrada próximo ao bebedouro central com tampa preta rosqueável.',
    local: 'Pátio',
    turno: 'Vespertino',
    dataAchado: '2026-12-12',
    fotoUrl: undefined,
  });

  const extrairPx = (css: string) => {
    const m = /(\d+(?:\.\d+)?)px/.exec(css);
    return m ? Number(m[1]) : 0;
  };

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    // 1. Cabeçalho simples sem COAPAC · SEAC · SALA D3, emblema >= 64px nos formatos prioritários e 2 cruzetas superiores
    const cenaSem = resolverCenaPostInstagram({
      slide: slideSemFoto,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });
    assert.equal(cenaSem.cabecalho.divisorTrilho.tipo, 'simples');
    assert.equal(cenaSem.cabecalho.divisorTrilho.rotulo, '');
    assert.equal(cenaSem.substrato.cruzetas.pontos.length, 2);
    assert.ok(cenaSem.rodape.detalhe.texto.includes('documento com foto'));
    if (formato !== 'paisagem') {
      assert.ok(cenaSem.cabecalho.emblema.largura >= 64);
    }

    // 2. Margem direita de segurança no rodapé (detalhe + assinatura editorial)
    const detW = Math.max(
      ...cenaSem.rodape.detalhe.linhas.map((ln) =>
        estimarLarguraTextoSemCanvas(ln.texto, cenaSem.rodape.detalhe.fonteCss)
      )
    );
    const limiteDir = cenaSem.rodape.logoCampus.ativo
      ? cenaSem.rodape.logoCampus.x - 12
      : cenaSem.largura - cenaSem.zonaSegura.lateral;
    assert.ok(cenaSem.rodape.detalhe.x + detW <= limiteDir);

    // 3. Composição com foto usa contain sobre #F4F6F8, nunca trunca descrição com reticências e respeita pisos tipográficos
    const cenaCom = resolverCenaPostInstagram({
      slide: slideFoto,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 1600, altura: 900 },
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });
    assert.equal(cenaCom.metricasFit.cabe, true);
    assert.equal(cenaCom.miolo.foto.ativo, true);
    assert.equal(cenaCom.miolo.foto.modoAjuste, 'contain');
    assert.equal(cenaCom.miolo.foto.fundoNeutro, PALETA_SIGAP.cinzaNeutro);
    assert.equal(cenaCom.miolo.descricao.linhas.some((l) => l.includes('…')), false);
    if (formato !== 'paisagem') {
      assert.ok(extrairPx(cenaCom.miolo.seloSuperior.fonteCss) >= 30);
      assert.ok(extrairPx(cenaCom.miolo.codigoPlaca.fonteCss) >= 30);
      assert.ok(extrairPx(cenaCom.miolo.titulo.fonteCss) >= 30);
      assert.ok(extrairPx(cenaCom.rodape.detalhe.fonteCss) >= 30);
      assert.ok(extrairPx(cenaCom.cabecalho.subtitulo.fonteCss) >= 22);
      assert.ok(extrairPx(cenaCom.rodape.chamada.fonteCss) >= 22);
    }

    // 4. Metadados por formato: linha única em feed/story aguardando; grade Bento em quadrado; inline em paisagem
    if (formato === 'paisagem') {
      const tipos = cenaCom.miolo.modulos.paisagemItens.map((it) => it.iconeLocalizacao?.tipo);
      assert.deepEqual(tipos, ['map_pin', 'clock', 'calendar']);
    } else if (formato === 'quadrado') {
      const tipos = cenaCom.miolo.modulos.celulas.map((c) => c.iconeLocalizacao?.tipo);
      assert.deepEqual(tipos, ['map_pin', 'clock', 'calendar']);
      assert.equal(cenaCom.miolo.modulos.celulas[1].altura, cenaCom.miolo.modulos.celulas[2].altura);
    } else {
      assert.equal(cenaCom.miolo.modulos.modo, 'linha_unica_card');
      assert.equal(cenaCom.miolo.modulos.linhaUnica?.iconeLocalizacao?.tipo, 'map_pin');
    }
  }

  // 5. Descrição gigante em aguardando é omitida por completo (sem reticências) e sinaliza aviso não bloqueante
  const descEnorme =
    'Garrafa térmica de aço inoxidável azul marinho com tampa preta de rosca, alça emborrachada e adesivo geométrico na base, encontrada próxima às mesas de estudo individuais do segundo pavimento da biblioteca central. '.repeat(
      4
    );
  const cenaDescEnorme = resolverCenaPostInstagram({
    slide: criarSlide({
      nome: 'Garrafa térmica azul metálica',
      descricao: descEnorme,
      fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    }),
    formato: 'quadrado',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 800, altura: 1000 },
  });
  assert.equal(cenaDescEnorme.metricasFit.cabe, true);
  assert.equal(cenaDescEnorme.metricasFit.descricaoOmitida, true);
  assert.equal(cenaDescEnorme.miolo.descricao.ativo, false);
  assert.equal(cenaDescEnorme.miolo.descricao.linhas.length, 0);

  // 6. Cores semânticas preservadas em objeto devolvido + recorte 3:4 do Feed 4:5 protege tudo essencial
  const cenaDev = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(
      criarItemTeste({ status: 'devolvido', devolvidoEm: '2026-12-14', donoTipo: 'Aluno' }),
      'claro'
    ),
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const celDev = cenaDev.miolo.modulos.celulas[1];
  assert.equal(celDev.barraAcento.cor, PALETA_SIGAP.verdeAcao);

  const cenaFeed = resolverCenaPostInstagram({
    slide: slideFoto,
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 600, altura: 1200 },
  });
  const minX34 = 33.75;
  const maxX34 = 1046.25;
  assert.ok(cenaFeed.cabecalho.emblema.x >= minX34);
  assert.ok(cenaFeed.miolo.cartao.x >= minX34);
  assert.ok(cenaFeed.miolo.cartao.x + cenaFeed.miolo.cartao.largura <= maxX34);
  assert.ok(cenaFeed.rodape.detalhe.x >= minX34);
});

test('aguardando: caixa da foto em 4:5 e 9:16 acompanha proporção até ~620/630 px com contain e respeita rodapé e zona segura', () => {
  const formatos: Array<{ formato: 'feed' | 'story'; teto: number }> = [
    { formato: 'feed', teto: 620 },
    { formato: 'story', teto: 630 },
  ];
  const orientacoes = [
    { nome: 'retrato 3:4', largura: 900, altura: 1200 },
    { nome: 'quadrada 1:1', largura: 1000, altura: 1000 },
    { nome: 'paisagem 16:9', largura: 1600, altura: 900 },
    { nome: 'panorâmica 4:1', largura: 2400, altura: 600 },
  ];

  for (const { formato, teto } of formatos) {
    for (const ori of orientacoes) {
      const cena = resolverCenaPostInstagram({
        slide: criarSlide({
          template: 'aguardando',
          tema: 'escuro',
          nome: 'Garrafa térmica azul metálica',
          descricao: 'Com adesivo branco na base.',
          fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
        }),
        formato,
        medirTexto: estimarLarguraTextoSemCanvas,
        fotoDimensoes: { largura: ori.largura, altura: ori.altura },
        logoCampusDimensoes: { largura: 970, altura: 255 },
      });

      assert.equal(cena.metricasFit.cabe, true, `[${formato}/${ori.nome}] deve caber`);
      assert.equal(cena.miolo.foto.modoAjuste, 'contain');
      assert.ok(cena.miolo.foto.destinoContain);
      assert.ok(
        cena.miolo.foto.altura <= teto,
        `[${formato}/${ori.nome}] altura ${cena.miolo.foto.altura} deve respeitar teto ${teto}`
      );
      assert.ok(
        cena.miolo.foto.altura >= 200,
        `[${formato}/${ori.nome}] altura ${cena.miolo.foto.altura} >= 200`
      );
      assert.ok(cena.metricasFit.gapMioloRodape >= 24);
      const rodapeBottomY = cena.rodape.bio.ativo
        ? cena.rodape.bio.y + cena.rodape.bio.alturaLinha
        : cena.rodape.detalhe.y +
          cena.rodape.detalhe.linhas.length * cena.rodape.detalhe.alturaLinha;
      assert.ok(rodapeBottomY <= cena.altura - cena.zonaSegura.base);
      assert.ok(cena.miolo.cartao.y + cena.miolo.cartao.altura < cena.rodape.topY);

      const proporcaoAlvo = Math.round((cena.miolo.foto.largura * ori.altura) / ori.largura);
      const esperado = Math.min(teto, Math.max(200, proporcaoAlvo));
      assert.equal(
        cena.miolo.foto.altura,
        esperado,
        `[${formato}/${ori.nome}] altura deve acompanhar proporção da foto até ${teto}px`
      );
      if (ori.nome === 'retrato 3:4') {
        assert.equal(cena.miolo.foto.altura, teto);
      }
    }

    // Texto longo com foto alta reduz suavemente sem invadir rodapé
    const cenaTextoLongo = resolverCenaPostInstagram({
      slide: criarSlide({
        template: 'aguardando',
        tema: 'claro',
        nome: 'Mochila esportiva preta com múltiplos bolsos externos e zíper metálico',
        descricao:
          'Encontrada próxima às escadarias do bloco principal com chaveiro colorido pendurado na alça lateral.',
        fotoUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
      }),
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 800, altura: 1200 },
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });
    assert.equal(cenaTextoLongo.metricasFit.cabe, true);
    assert.ok(cenaTextoLongo.miolo.foto.altura <= teto);
    assert.ok(cenaTextoLongo.metricasFit.gapMioloRodape >= 24);
    const rodapeLongoBottomY = cenaTextoLongo.rodape.bio.ativo
      ? cenaTextoLongo.rodape.bio.y + cenaTextoLongo.rodape.bio.alturaLinha
      : cenaTextoLongo.rodape.detalhe.y +
        cenaTextoLongo.rodape.detalhe.linhas.length *
          cenaTextoLongo.rodape.detalhe.alturaLinha;
    assert.ok(rodapeLongoBottomY <= cenaTextoLongo.altura - cenaTextoLongo.zonaSegura.base);
  }
});

test('aguardando: rodapé evita palavra órfã e quebra antes de "documento com foto" quando passa de 1 linha', () => {
  const slidePadrao = criarSlide({
    template: 'aguardando',
    tema: 'escuro',
    rodapeDetalhe: 'Retire na Sala D3 · seg–sex, 07h30–21h00 · documento com foto',
  });

  for (const formato of ['feed', 'quadrado', 'story'] as const) {
    const cena = resolverCenaPostInstagram({
      slide: slidePadrao,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });

    const linhasDet = cena.rodape.detalhe.linhas.map((l) => l.texto);
    assert.ok(linhasDet.length >= 1 && linhasDet.length <= 2);
    for (const ln of linhasDet) {
      assert.ok(
        ln.split(/\s+/).filter(Boolean).length >= 2,
        `[${formato}] Nenhuma linha do detalhe do rodapé deve ficar com palavra órfã: "${ln}"`
      );
      assert.equal(ln.endsWith('·'), false);
    }
    if (linhasDet.length === 2) {
      assert.ok(
        linhasDet[1].toLowerCase().startsWith('documento com foto'),
        `[${formato}] Quebra de 2 linhas deve começar em "documento com foto", obtido: ${JSON.stringify(linhasDet)}`
      );
    }

    const linhasChamada = cena.rodape.chamada.linhas.map((l) => l.texto);
    for (const ln of linhasChamada) {
      assert.ok(
        ln.split(/\s+/).filter(Boolean).length >= 2,
        `[${formato}] Chamada do rodapé não deve ter palavra órfã: "${ln}"`
      );
    }
  }

  // Simula instrução longa forçando quebra em 2 linhas antes de "documento com foto"
  const cenaForcada = resolverCenaPostInstagram({
    slide: criarSlide({
      template: 'aguardando',
      rodapeDetalhe:
        'Retire na Sala D3 (SEAC) · seg a sex, 07h30–21h00 · documento com foto',
    }),
    formato: 'quadrado',
    medirTexto: estimarLarguraTextoSemCanvas,
    logoCampusDimensoes: { largura: 970, altura: 255 },
  });
  const linhasForcadas = cenaForcada.rodape.detalhe.linhas.map((l) => l.texto);
  assert.equal(linhasForcadas.length, 2);
  assert.equal(linhasForcadas[0], 'Retire na Sala D3 (SEAC) · seg a sex, 07h30–21h00');
  assert.equal(linhasForcadas[1], 'documento com foto');
});



