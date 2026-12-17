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
    assert.ok(a.metricasFit.gapCabMiolo >= 28);
    assert.ok(a.metricasFit.gapMioloRodape >= 28);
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
  assert.equal(cena.miolo.cartao.barraTopo.corPrincipal, PALETA_SIGAP.verdeHistorico);
  assert.equal(cena.miolo.cartao.barraTopo.corAcento, PALETA_SIGAP.vermelhoInstitucional);
  assert.ok(!cena.paletaMarca.primaria.includes('var('));
  assert.ok(cena.substrato.fachadas !== null);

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
      assert.ok(cena.miolo.topY - cena.cabecalho.bottomY >= 28);
      assert.ok(cena.rodape.topY - cena.miolo.bottomY >= 28);
      assert.ok(cena.miolo.cartao.y + cena.miolo.cartao.altura <= cena.miolo.bottomY);
      assert.ok(cena.miolo.cartao.x >= cena.zonaSegura.lateral);
      assert.ok(cena.miolo.cartao.x + cena.miolo.cartao.largura <= cena.largura - cena.zonaSegura.lateral);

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

  // 1. Feed Retrato e Story sem foto recebem painel alternativo interno e assinatura Fraunces dedicada
  for (const fmt of ['feed', 'quadrado', 'story'] as const) {
    const cena = resolverCenaPostInstagram({
      slide: slideSemFoto,
      formato: fmt,
      medirTexto: estimarLarguraTextoSemCanvas,
    });
    assert.ok(cena.miolo.painelAlternativo, `${fmt} sem foto deve possuir painel patrimonial alternativo`);
    assert.equal(cena.miolo.painelAlternativo.modo, 'faixa_interna');
    assert.ok(cena.substrato.fachadas?.assinaturaEditorial);
    assert.equal(cena.substrato.fachadas.assinaturaEditorial.texto, 'Entre Trilhos e Memórias');
    assert.ok(cena.substrato.fachadas.assinaturaEditorial.fonteCss.includes('Fraunces'));
    // Ancoragem controlada impede vazios superiores desproporcionais
    assert.ok(cena.miolo.inicioY - cena.miolo.topY <= 44);
    assert.equal(cena.rodape.detalhe.ativo, true);
  }

  // 2. Quadrado com foto usa coluna esquerda dedicada e mantém instruções de retirada no rodapé
  const cenaQuadFoto = resolverCenaPostInstagram({
    slide: slideComFoto,
    formato: 'quadrado',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1200, altura: 900 },
  });
  assert.equal(cenaQuadFoto.miolo.foto.modo, 'coluna_esquerda');
  assert.equal(cenaQuadFoto.rodape.detalhe.ativo, true);
  assert.ok(cenaQuadFoto.rodape.detalhe.texto.includes('Sala D3'));

  // 3. Paisagem (1,91:1) usa composição horizontal real:
  //    - com foto: texto à esquerda e foto à direita
  //    - sem foto: descrição visível à esquerda + painel Rotunda/Fraunces à direita + retirada visível no rodapé
  const cenaPaisagemFoto = resolverCenaPostInstagram({
    slide: slideComFoto,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1600, altura: 900 },
  });
  assert.equal(cenaPaisagemFoto.miolo.foto.modo, 'coluna_direita');
  assert.ok(cenaPaisagemFoto.miolo.foto.x >= cenaPaisagemFoto.miolo.titulo.x + cenaPaisagemFoto.miolo.titulo.larguraMax);
  assert.equal(cenaPaisagemFoto.rodape.detalhe.ativo, true);

  const cenaPaisagemSemFoto = resolverCenaPostInstagram({
    slide: slideSemFoto,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.equal(cenaPaisagemSemFoto.miolo.descricao.ativo, true);
  assert.ok(cenaPaisagemSemFoto.miolo.descricao.linhas.length >= 1);
  assert.ok(cenaPaisagemSemFoto.miolo.painelAlternativo);
  assert.equal(cenaPaisagemSemFoto.miolo.painelAlternativo.modo, 'painel_lateral');
  assert.equal(cenaPaisagemSemFoto.miolo.painelAlternativo.desenhoRotunda, true);
  assert.equal(cenaPaisagemSemFoto.miolo.painelAlternativo.etiquetaInstitucional, 'ACERVO · SIGAP');
  assert.equal(cenaPaisagemSemFoto.miolo.painelAlternativo.editorialTexto, null);
  assert.equal(cenaPaisagemSemFoto.rodape.assinaturaEditorial.ativo, true);
  assert.equal(cenaPaisagemSemFoto.rodape.assinaturaEditorial.texto, 'Entre Trilhos e Memórias');
  assert.ok(
    cenaPaisagemSemFoto.miolo.painelAlternativo.x >=
      cenaPaisagemSemFoto.miolo.titulo.x + cenaPaisagemSemFoto.miolo.titulo.larguraMax
  );
  assert.equal(cenaPaisagemSemFoto.rodape.detalhe.ativo, true);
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

      // 2. Identificação institucional clara no cabeçalho e no indicador lateral, sem repetição geográfica no painel
      assert.equal(cena.cabecalho.subtitulo.linhas[0], 'Achados & Perdidos');
      assert.equal(
        cena.cabecalho.subtitulo.linhas.slice(1).join(' '),
        'IFRN Campus Natal – Centro Histórico'
      );
      assert.equal(cena.miolo.indicadorLateral.ativo, true);
      assert.equal(cena.miolo.indicadorLateral.texto, 'ROCAS · NATAL – RN');

      if (cena.miolo.painelAlternativo) {
        assert.equal(
          cena.miolo.painelAlternativo.subtituloTexto.includes('IFRN Campus Natal'),
          false,
          'Painel interno não deve repetir endereço/campus do cabeçalho'
        );
        assert.equal(
          cena.miolo.painelAlternativo.subtituloTexto.includes('Rocas'),
          false,
          'Painel interno não deve repetir bairro já exibido no indicador lateral'
        );
      }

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
        if (formato === 'story') {
          assert.ok(
            celLocal.iconeLocalizacao.tamanho >= 22,
            'Story deve dar destaque ampliado ao ícone de localização para smartphones'
          );
        }
        }
      }
    }
  }
});

test('refinamento final: reduz repetições, preserva descrição com foto, padroniza ícones dos metadados e garante margem em Paisagem', () => {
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

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    // 1. Cabeçalho inclui identificação COAPAC · SEAC · SALA D3 em todos os 4 formatos
    const cenaSem = resolverCenaPostInstagram({
      slide: slideSemFoto,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });
    assert.equal(cenaSem.cabecalho.divisorTrilho.tipo, 'ferroviario');
    assert.equal(cenaSem.cabecalho.divisorTrilho.rotulo, 'COAPAC · SEAC · SALA D3');

    // 2. Painel interno sem repetições e com altura reduzida
    const painel = cenaSem.miolo.painelAlternativo;
    assert.ok(painel);
    assert.equal(painel.etiquetaInstitucional, 'ACERVO · SIGAP');
    assert.equal(painel.tituloSelo, '');
    assert.equal(painel.subtituloTexto, '');
    assert.equal(painel.editorialTexto, null);
    assert.ok(
      estimarLarguraTextoSemCanvas(painel.etiquetaInstitucional, painel.monoFonteCss) + 48 <= painel.largura,
      `[${formato}] Etiqueta do painel deve caber com folga sem cortes`
    );
    if (formato === 'quadrado') assert.ok(painel.altura <= 60);
    if (formato === 'feed') assert.ok(painel.altura <= 76);
    if (formato === 'story') assert.ok(painel.altura <= 92);

    // 3. Margem direita de segurança no rodapé (detalhe + assinatura editorial)
    const detW = estimarLarguraTextoSemCanvas(cenaSem.rodape.detalhe.texto, cenaSem.rodape.detalhe.fonteCss);
    const limiteDir = cenaSem.rodape.logoCampus.ativo
      ? cenaSem.rodape.logoCampus.x - 12
      : cenaSem.largura - cenaSem.zonaSegura.lateral;
    assert.ok(cenaSem.rodape.detalhe.x + detW <= limiteDir);

    // 4. Composição adaptativa com foto preserva descrição nos 4 formatos
    const cenaCom = resolverCenaPostInstagram({
      slide: slideFoto,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
      fotoDimensoes: { largura: 1600, altura: 900 },
      logoCampusDimensoes: { largura: 970, altura: 255 },
    });
    assert.equal(cenaCom.metricasFit.cabe, true);
    assert.equal(cenaCom.miolo.foto.ativo, true);
    assert.equal(cenaCom.miolo.descricao.ativo, true, `[${formato}] Foto deve coexistir com a descrição do objeto`);
    assert.ok(cenaCom.miolo.descricao.linhas.length >= 1);

    // 5. Padronização dos metadados (MapPin + Clock + Calendar)
    if (formato === 'paisagem') {
      const tipos = cenaCom.miolo.modulos.paisagemItens.map((it) => it.iconeLocalizacao?.tipo);
      assert.deepEqual(tipos, ['map_pin', 'clock', 'calendar']);
    } else {
      const tipos = cenaCom.miolo.modulos.celulas.map((c) => c.iconeLocalizacao?.tipo);
      assert.deepEqual(tipos, ['map_pin', 'clock', 'calendar']);
      assert.equal(cenaCom.miolo.modulos.celulas[1].altura, cenaCom.miolo.modulos.celulas[2].altura);
    }
  }

  // 6. Cores semânticas preservadas em objeto devolvido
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
});


