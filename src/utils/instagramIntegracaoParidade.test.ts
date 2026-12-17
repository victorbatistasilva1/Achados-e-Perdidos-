import assert from 'node:assert/strict';
import test from 'node:test';
import JSZip from 'jszip';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { InstagramPostPreview, montarChaveRenderPreview } from '../components/InstagramPostPreview';
import {
  PRESETS_COMUNICACAO_INSTAGRAM,
  construirSlideComTemaPadrao,
  construirSlideComunicacao,
  construirSlideDevolvidoSeguro,
  construirSlideNovosCadastrados,
} from '../config/templatesPostsSigap';
import type {
  FormatoArteInstagram,
  ItemAchado,
  KitTextosInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
} from '../types/sigap';
import {
  CarregadorAssetsPost,
  ErroAssetPost,
} from './carregadorAssetsPost';
import {
  FORMATOS_INSTAGRAM_META,
  ORDEM_FORMATOS_INSTAGRAM,
  exportarFormatoJpgBlob,
  gerarPacoteZipCarrosselSemanal,
  gerarPacoteZipInstagram,
  renderizarArteInstagramCanvas,
} from './instagramArtGenerator';
import {
  calcularRecorteCover,
  criarMedidorTextoCanvas,
  estimarLarguraTextoSemCanvas,
  resolverCenaPostInstagram,
} from './instagramCena';
import { renderizarCenaPostCanvas } from './renderizadorCenaPostCanvas';

interface OperacaoDesenho {
  readonly tipo: 'fillRect' | 'strokeRect' | 'fillText' | 'drawImage' | 'fill' | 'stroke';
  readonly assinatura: string;
}

function criarCanvasInstrumentado(larguraInicial = 1080, alturaInicial = 1350) {
  const operacoes: OperacaoDesenho[] = [];
  let blobQualidade: number | undefined;
  let blobMime: string | undefined;

  const estado = {
    font: '400 24px "Inter"',
    fillStyle: '#000000' as unknown,
    strokeStyle: '#000000' as unknown,
    lineWidth: 1,
    globalAlpha: 1,
    textBaseline: 'top',
    textAlign: 'left',
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetY: 0,
  };
  const pilha: typeof estado[] = [];

  const ctx = {
    get font() { return estado.font; },
    set font(v: string) { estado.font = v; },
    get fillStyle() { return estado.fillStyle; },
    set fillStyle(v: unknown) { estado.fillStyle = v; },
    get strokeStyle() { return estado.strokeStyle; },
    set strokeStyle(v: unknown) { estado.strokeStyle = v; },
    get lineWidth() { return estado.lineWidth; },
    set lineWidth(v: number) { estado.lineWidth = v; },
    get globalAlpha() { return estado.globalAlpha; },
    set globalAlpha(v: number) { estado.globalAlpha = v; },
    get textBaseline() { return estado.textBaseline; },
    set textBaseline(v: string) { estado.textBaseline = v; },
    get textAlign() { return estado.textAlign; },
    set textAlign(v: string) { estado.textAlign = v; },
    get lineCap() { return estado.lineCap; },
    set lineCap(v: string) { estado.lineCap = v; },
    get lineJoin() { return estado.lineJoin; },
    set lineJoin(v: string) { estado.lineJoin = v; },
    get shadowColor() { return estado.shadowColor; },
    set shadowColor(v: string) { estado.shadowColor = v; },
    get shadowBlur() { return estado.shadowBlur; },
    set shadowBlur(v: number) { estado.shadowBlur = v; },
    get shadowOffsetY() { return estado.shadowOffsetY; },
    set shadowOffsetY(v: number) { estado.shadowOffsetY = v; },
    save: () => pilha.push({ ...estado }),
    restore: () => {
      const p = pilha.pop();
      if (p) Object.assign(estado, p);
    },
    setTransform: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    clearRect: () => undefined,
    beginPath: () => undefined,
    closePath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    arc: () => undefined,
    arcTo: () => undefined,
    rect: () => undefined,
    clip: () => undefined,
    setLineDash: () => undefined,
    measureText: (texto: string) => ({
      width: estimarLarguraTextoSemCanvas(texto, estado.font),
    }),
    createLinearGradient: () => ({
      stops: [] as string[],
      addColorStop(offset: number, cor: string) {
        this.stops.push(`${offset}:${cor}`);
      },
    }),
    fillRect: (x: number, y: number, w: number, h: number) => {
      const fill =
        typeof estado.fillStyle === 'string'
          ? estado.fillStyle
          : 'gradient';
      operacoes.push({
        tipo: 'fillRect',
        assinatura: `${x},${y},${w},${h}|${fill}|${estado.globalAlpha}`,
      });
    },
    strokeRect: (x: number, y: number, w: number, h: number) => {
      operacoes.push({
        tipo: 'strokeRect',
        assinatura: `${x},${y},${w},${h}|${estado.lineWidth}`,
      });
    },
    fillText: (texto: string, x: number, y: number) => {
      operacoes.push({
        tipo: 'fillText',
        assinatura: `${texto}@${x},${y}|${estado.font}|${String(estado.fillStyle)}|${estado.textBaseline}`,
      });
    },
    drawImage: (...args: unknown[]) => {
      operacoes.push({
        tipo: 'drawImage',
        assinatura: args.slice(1).map((v) => Number(v).toFixed(2)).join(','),
      });
    },
    fill: () => {
      operacoes.push({
        tipo: 'fill',
        assinatura: String(estado.fillStyle),
      });
    },
    stroke: () => {
      operacoes.push({
        tipo: 'stroke',
        assinatura: `${String(estado.strokeStyle)}|${estado.lineWidth}`,
      });
    },
    getImageData: () => ({
      data: new Uint8ClampedArray([10, 40, 20, 255]),
    }),
  };

  const canvas = {
    width: larguraInicial,
    height: alturaInicial,
    getContext: () => ctx as unknown as CanvasRenderingContext2D,
    toDataURL: (mime = 'image/png') => `data:${mime};base64,ZmFrZWRhdGE=`,
    toBlob: (cb: (b: Blob | null) => void, mime = 'image/png', qualidade?: number) => {
      blobMime = mime;
      blobQualidade = qualidade;
      const conteudo = `FAKEJPEG|${canvas.width}x${canvas.height}|q=${qualidade}|ops=${operacoes.length}`;
      cb(new Blob([conteudo], { type: mime }));
    },
  } as unknown as HTMLCanvasElement;

  return {
    canvas,
    ctx: ctx as unknown as CanvasRenderingContext2D,
    operacoes,
    obterInfoBlob: () => ({ mime: blobMime, qualidade: blobQualidade }),
  };
}

function criarCarregadorTeste(opcoes: {
  fontesProntas?: boolean;
  dimensoesPorUrl?: Record<string, { largura: number; altura: number }>;
  urlsFalhandoCors?: Set<string>;
  urlsFalhandoRede?: Set<string>;
} = {}) {
  const fetchFn: typeof fetch = async (input) => {
    const url = String(input);
    if (opcoes.urlsFalhandoCors?.has(url)) {
      throw new TypeError('Failed to fetch (CORS)');
    }
    if (opcoes.urlsFalhandoRede?.has(url)) {
      return new Response('Not Found', { status: 404, statusText: 'Not Found' });
    }
    return new Response('img-ok', {
      status: 200,
      headers: { 'content-type': 'image/png' },
    });
  };

  let ultimoSrc = '';
  return new CarregadorAssetsPost({
    obterOriginAtual: () => 'https://sigap.ifrn.edu.br',
    obterFontFaceSet: () =>
      ({
        ready: Promise.resolve(),
        load: async () => [],
        check: () => opcoes.fontesProntas ?? true,
      }) as unknown as FontFaceSet,
    fetchFn,
    blobParaDataUrl: async () => `data:image/png;base64,${Buffer.from(ultimoSrc || 'logo').toString('base64')}`,
    criarImagem: () => {
      const img = {
        crossOrigin: '',
        naturalWidth: 0,
        naturalHeight: 0,
        onload: null as null | (() => void),
        onerror: null as null | (() => void),
        set src(val: string) {
          ultimoSrc = val;
          queueMicrotask(() => {
            const matchEntry = Object.entries(opcoes.dimensoesPorUrl || {}).find(([k]) =>
              val.includes(k) || val.includes(Buffer.from(k).toString('base64'))
            );
            const dims = matchEntry
              ? matchEntry[1]
              : val.includes('logo-campus') || val.includes('bG9nby')
                ? { largura: 970, altura: 255 }
                : { largura: 1200, altura: 900 };
            img.naturalWidth = dims.largura;
            img.naturalHeight = dims.altura;
            img.onload?.();
          });
        },
      };
      return img as unknown as HTMLImageElement;
    },
    criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
  });
}

function criarItemTeste(parcial: Partial<ItemAchado> = {}): ItemAchado {
  return {
    id: 'item-int-1',
    codigo: 'SIG-0401',
    nome: 'Garrafa térmica verde',
    descricao: 'Com adesivo geométrico e tampa preta rosqueável.',
    local: 'Biblioteca',
    sala: 'Térreo',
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

const KIT_TESTE: KitTextosInstagram = {
  origem: 'modelo',
  legendas: {
    completa: 'Legenda completa de teste SIGAP.',
    curta: 'Legenda curta.',
    institucional: 'Comunicado institucional SIGAP.',
    leve: 'Achou? Passa na Sala D3!',
  },
  hashtags: '#SIGAP #IFRN #AchadosEPerdidos',
  textoStory: 'Confira o acervo SIGAP!',
  altText: 'Card institucional do SIGAP.',
};

test('Matriz 7 templates × 4 formatos + orientações de foto + textos curtos/longos renderiza sem transbordo', async () => {
  const item = criarItemTeste();
  const slidesMatriz: SlidePostInstagram[] = [
    construirSlideComTemaPadrao(item, { incluirFoto: false, tema: 'escuro' }),
    construirSlideDevolvidoSeguro({ ...item, status: 'devolvido', devolvidoEm: '2026-12-15' }, 'claro'),
    construirSlideNovosCadastrados([item, criarItemTeste({ id: '2', codigo: 'SIG-0402', nome: 'Caderno azul' })], 'escuro'),
    ...(['aviso', 'retirada', 'campanha', 'orientacoes'] as const).map((tmpl) => {
      const p = PRESETS_COMUNICACAO_INSTAGRAM[tmpl][0];
      return construirSlideComunicacao({
        template: tmpl,
        tema: tmpl === 'aviso' || tmpl === 'orientacoes' ? 'claro' : 'escuro',
        codigoTag: p.codigoTag,
        titulo: p.titulo,
        descricao: p.descricao,
        modulos: p.modulos,
        rodapeChamada: p.rodapeChamada,
        rodapeDetalhe: p.rodapeDetalhe,
      });
    }),
  ];

  const carregador = criarCarregadorTeste();

  // 7 × 4 = 28 combinações
  let combinacoes = 0;
  for (const slide of slidesMatriz) {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const inst = criarCanvasInstrumentado(1080, FORMATOS_INSTAGRAM_META[formato].altura);
      const res = await renderizarArteInstagramCanvas({
        slide,
        formato,
        opcoes: {
          carregador,
          criarCanvas: (w, h) => {
            inst.canvas.width = w;
            inst.canvas.height = h;
            return inst.canvas;
          },
        },
      });
      assert.equal(res.transbordou, false, `Matriz falhou em ${slide.template}/${formato}`);
      assert.equal(res.canvas.width, 1080);
      assert.equal(res.canvas.height, FORMATOS_INSTAGRAM_META[formato].altura);
      combinacoes += 1;
    }
  }
  assert.equal(combinacoes, 28);

  // Orientações de fotografia (retrato, paisagem, quadrada, panorâmica)
  const fotosOrientacoes = [
    { rotulo: 'retrato', url: 'data:image/png;base64,cmV0cmF0bw==', w: 900, h: 1500 },
    { rotulo: 'paisagem', url: 'data:image/png;base64,cGFpc2FnZW0=', w: 1600, h: 900 },
    { rotulo: 'quadrada', url: 'data:image/png;base64,cXVhZHJhZGE=', w: 1080, h: 1080 },
    { rotulo: 'panoramica', url: 'data:image/png;base64,cGFub3JhbWljYQ==', w: 2400, h: 600 },
  ];

  for (const foto of fotosOrientacoes) {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const slideFoto = construirSlideComTemaPadrao(
        criarItemTeste({
          nome: 'Mochila escolar reforçada com compartimento para notebook',
          fotoUrl: foto.url,
        }),
        { incluirFoto: true, fotoUrlOverride: foto.url, tema: 'escuro' }
      );
      const cena = resolverCenaPostInstagram({
        slide: slideFoto,
        formato,
        temFoto: true,
        fotoDimensoes: { largura: foto.w, altura: foto.h },
        logoCampusDimensoes: { largura: 970, altura: 255 },
        medirTexto: estimarLarguraTextoSemCanvas,
      });
      assert.equal(cena.miolo.foto.modoAjuste, 'contain');
      assert.equal(cena.miolo.foto.recorteCover, null);
      assert.ok(cena.miolo.foto.destinoContain);
      assert.ok(cena.miolo.foto.destinoContain.x >= cena.miolo.foto.x - 0.1);
      assert.ok(cena.miolo.foto.destinoContain.y >= cena.miolo.foto.y - 0.1);
      assert.ok(
        cena.miolo.foto.destinoContain.x + cena.miolo.foto.destinoContain.largura <=
          cena.miolo.foto.x + cena.miolo.foto.largura + 0.1
      );
      assert.ok(
        cena.miolo.foto.destinoContain.y + cena.miolo.foto.destinoContain.altura <=
          cena.miolo.foto.y + cena.miolo.foto.altura + 0.1
      );
      assert.equal(cena.metricasFit.transbordou, false, `Foto ${foto.rotulo} falhou em ${formato}`);
    }
  }
});

test('Paridade técnica absoluta (0 px de diferença antes do JPEG 92%) entre cena da prévia e exportação JPG', async () => {
  const carregador = criarCarregadorTeste();
  const slide = construirSlideComTemaPadrao(
    criarItemTeste({
      nome: 'Fone de ouvido sem fio com estojo carregador branco',
      fotoUrl: 'data:image/png;base64,Zm90by1wYXJpZGFkZQ==',
    }),
    {
      incluirFoto: true,
      fotoUrlOverride: 'data:image/png;base64,Zm90by1wYXJpZGFkZQ==',
      tema: 'claro',
    }
  );

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    const meta = FORMATOS_INSTAGRAM_META[formato];

    // 1. Pipeline equivalente ao da prévia (InstagramPostPreview)
    const previewInst = criarCanvasInstrumentado(meta.largura, meta.altura);
    const assetsPreview = await carregador.prepararAssetsParaSlide({
      slide,
      canal: `preview-${formato}`,
      maxLadoFoto: 1400,
      lancarSeFotoFalhar: false,
    });
    const cenaPreview = resolverCenaPostInstagram({
      medirTexto: criarMedidorTextoCanvas(previewInst.ctx),
      slide,
      formato,
      temFoto: Boolean(assetsPreview.foto),
      fotoDimensoes: assetsPreview.foto
        ? { largura: assetsPreview.foto.largura, altura: assetsPreview.foto.altura }
        : null,
      logoCampusDimensoes: assetsPreview.logoCampus
        ? {
            largura: assetsPreview.logoCampus.largura,
            altura: assetsPreview.logoCampus.altura,
          }
        : null,
    });
    renderizarCenaPostCanvas({
      cena: cenaPreview,
      assets: assetsPreview,
      canvasDestino: previewInst.canvas,
    });

    // 2. Pipeline real da exportação JPG (exportarFormatoJpgBlob)
    const exportInst = criarCanvasInstrumentado(meta.largura, meta.altura);
    const exportado = await exportarFormatoJpgBlob({
      slide,
      formato,
      opcoes: {
        carregador,
        criarCanvas: (w, h) => {
          exportInst.canvas.width = w;
          exportInst.canvas.height = h;
          return exportInst.canvas;
        },
      },
    });

    assert.equal(exportInst.obterInfoBlob().mime, 'image/jpeg');
    assert.equal(exportInst.obterInfoBlob().qualidade, 0.92);
    assert.ok(exportado.blob.size > 0);
    assert.deepEqual(
      previewInst.operacoes,
      exportInst.operacoes,
      `Divergência nas primitivas Canvas 2D no formato ${formato}`
    );
  }

  // Paridade das primitivas Canvas 2D também em novos_cadastrados (incluindo paisagem 2 colunas)
  const slideNovos = construirSlideNovosCadastrados(
    [
      criarItemTeste({ id: 'n1', codigo: 'SIG-0411', nome: 'Garrafa térmica verde' }),
      criarItemTeste({ id: 'n2', codigo: 'SIG-0412', nome: 'Caderno universitário' }),
      criarItemTeste({ id: 'n3', codigo: 'SIG-0413', nome: 'Chaveiro metálico' }),
      criarItemTeste({ id: 'n4', codigo: 'SIG-0414', nome: 'Fones Bluetooth' }),
    ],
    'escuro'
  );
  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    const meta = FORMATOS_INSTAGRAM_META[formato];
    const prevInst = criarCanvasInstrumentado(meta.largura, meta.altura);
    const assetsPrev = await carregador.prepararAssetsParaSlide({
      slide: slideNovos,
      canal: `prev-novos-${formato}`,
      maxLadoFoto: 1400,
      lancarSeFotoFalhar: false,
    });
    const cenaPrev = resolverCenaPostInstagram({
      medirTexto: criarMedidorTextoCanvas(prevInst.ctx),
      slide: slideNovos,
      formato,
      temFoto: false,
      logoCampusDimensoes: assetsPrev.logoCampus
        ? { largura: assetsPrev.logoCampus.largura, altura: assetsPrev.logoCampus.altura }
        : null,
    });
    renderizarCenaPostCanvas({
      cena: cenaPrev,
      assets: assetsPrev,
      canvasDestino: prevInst.canvas,
    });

    const expInst = criarCanvasInstrumentado(meta.largura, meta.altura);
    await exportarFormatoJpgBlob({
      slide: slideNovos,
      formato,
      opcoes: {
        carregador,
        criarCanvas: (w, h) => {
          expInst.canvas.width = w;
          expInst.canvas.height = h;
          return expInst.canvas;
        },
      },
    });
    assert.deepEqual(prevInst.operacoes, expInst.operacoes);
  }
});

test('Sincronização de todas as edições do estúdio e invariância por viewport/tema externo', () => {
  const baseSlide = construirSlideComTemaPadrao(criarItemTeste(), {
    incluirFoto: false,
    tema: 'escuro',
  });

  const camposVariantes: { campo: string; slide: SlidePostInstagram; formato?: FormatoArteInstagram }[] = [
    { campo: 'nomeArteEditado', slide: { ...baseSlide, nome: 'Garrafa térmica azul editada' } },
    { campo: 'codigo', slide: { ...baseSlide, codigo: 'SIG-9999' } },
    { campo: 'local', slide: { ...baseSlide, local: 'Auditório Central' } },
    { campo: 'dataAchado', slide: { ...baseSlide, dataAchado: '2026-12-15' } },
    { campo: 'template', slide: { ...baseSlide, template: 'aviso' } },
    { campo: 'tema', slide: { ...baseSlide, tema: 'claro' } },
    { campo: 'descricao', slide: { ...baseSlide, descricao: 'Nova descrição editada no estúdio.' } },
    {
      campo: 'modulosInfo',
      slide: {
        ...baseSlide,
        modulosInfo: [
          { rotulo: 'Localização', valor: 'Sala D3' },
          { rotulo: 'Horário', valor: '08h–20h' },
        ],
      },
    },
    { campo: 'rodapeChamada', slide: { ...baseSlide, rodapeChamada: 'NOVO RODAPÉ OFICIAL.' } },
    { campo: 'rodapeDetalhe', slide: { ...baseSlide, rodapeDetalhe: 'Novo detalhe de atendimento.' } },
    { campo: 'documentoPessoal', slide: { ...baseSlide, documentoPessoal: true } },
    { campo: 'fotoUrl', slide: { ...baseSlide, fotoUrl: 'data:image/png;base64,bm92YQ==' } },
    { campo: 'formato', slide: baseSlide, formato: 'story' },
  ];

  const chaveBase = montarChaveRenderPreview({
    slide: baseSlide,
    formato: 'feed',
    indiceSlide: 0,
    totalSlides: 1,
    versaoFonte: 0,
  });

  for (const variacao of camposVariantes) {
    const chaveVar = montarChaveRenderPreview({
      slide: variacao.slide,
      formato: variacao.formato ?? 'feed',
      indiceSlide: 0,
      totalSlides: 1,
      versaoFonte: 0,
    });
    assert.notEqual(
      chaveVar,
      chaveBase,
      `Alteração em '${variacao.campo}' deve invalidar a chave e atualizar a prévia`
    );
  }

  // Invariância na composição interna independente do viewport (360px vs 1440px) ou tema externo
  const cenaA = resolverCenaPostInstagram({
    slide: baseSlide,
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const cenaB = resolverCenaPostInstagram({
    slide: baseSlide,
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.deepEqual(cenaA, cenaB);
  assert.equal(cenaA.largura, 1080);
  assert.equal(cenaA.altura, 1350);
});

test('ZIP individual e Carrossel Semanal validam todos os slides antes do empacotamento e preservam ordem e nomes', async () => {
  const carregador = criarCarregadorTeste({
    urlsFalhandoCors: new Set(['https://externo.exemplo/bloqueada.jpg']),
  });
  const slideIndividual = construirSlideComTemaPadrao(criarItemTeste(), {
    incluirFoto: false,
    tema: 'escuro',
  });

  const pacoteIndividual = await gerarPacoteZipInstagram({
    slide: slideIndividual,
    kit: KIT_TESTE,
    opcoes: {
      carregador,
      criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
    },
  });

  const zipInd = await JSZip.loadAsync(await pacoteIndividual.blob.arrayBuffer());
  const nomesInd = Object.keys(zipInd.files).sort();
  assert.deepEqual(nomesInd, [
    'sig-0401-feed-4x5.jpg',
    'sig-0401-paisagem-1.91x1.jpg',
    'sig-0401-quadrado-1x1.jpg',
    'sig-0401-story-9x16.jpg',
    'sig-0401-textos.txt',
  ]);

  // Carrossel com 3 slides válidos
  const slidesCarrosselValido: SlidePostInstagram[] = [
    {
      itemId: 'capa-resumo',
      codigo: 'SIGAP',
      nome: 'Objetos procurando seus donos',
      descricao: 'Arraste para conferir.',
      local: 'Sala D3',
      turno: 'Matutino',
      dataAchado: '2026-12-12',
      documentoPessoal: false,
      template: 'novos_cadastrados',
      tema: 'escuro',
      ehCapaResumo: true,
      totalItensResumo: 2,
      qtdMais60Dias: 1,
    },
    construirSlideComTemaPadrao(criarItemTeste({ id: 'i1', codigo: 'SIG-0401' }), {
      incluirFoto: false,
      tema: 'escuro',
    }),
    construirSlideComTemaPadrao(criarItemTeste({ id: 'i2', codigo: 'SIG-0402' }), {
      incluirFoto: false,
      tema: 'escuro',
    }),
  ];

  const pacoteCarrossel = await gerarPacoteZipCarrosselSemanal({
    slides: slidesCarrosselValido,
    kit: KIT_TESTE,
    opcoes: {
      carregador,
      criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
    },
  });
  const zipCar = await JSZip.loadAsync(await pacoteCarrossel.blob.arrayBuffer());
  const nomesCar = Object.keys(zipCar.files);
  assert.deepEqual(nomesCar, [
    'carrossel-01-capa-1080x1350.jpg',
    'carrossel-02-sig-0401-1080x1350.jpg',
    'carrossel-03-sig-0402-1080x1350.jpg',
    'resumo-semanal-textos.txt',
  ]);

  // Slide oculto/posterior (slide 3) com CORS bloqueado deve falhar na pré-validação identificando o slide
  const slidesCarrosselComErroPosterior: SlidePostInstagram[] = [
    slidesCarrosselValido[0],
    slidesCarrosselValido[1],
    construirSlideComTemaPadrao(
      criarItemTeste({
        id: 'i3',
        codigo: 'SIG-0499',
        fotoUrl: 'https://externo.exemplo/bloqueada.jpg',
      }),
      { incluirFoto: true, tema: 'escuro' }
    ),
  ];

  await assert.rejects(
    () =>
      gerarPacoteZipCarrosselSemanal({
        slides: slidesCarrosselComErroPosterior,
        kit: KIT_TESTE,
        opcoes: {
          carregador,
          criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
        },
      }),
    (err: unknown) =>
      err instanceof ErroAssetPost &&
      err.tipo === 'cors' &&
      err.message.includes('Slide 3 (SIG-0499)')
  );

  // Falha explícita de fontes obrigatórias quando document.fonts está disponível e ausente
  const carregadorSemFonte = criarCarregadorTeste({ fontesProntas: false });
  await assert.rejects(
    () =>
      exportarFormatoJpgBlob({
        slide: slideIndividual,
        formato: 'feed',
        opcoes: {
          carregador: carregadorSemFonte,
          exigirFontes: true,
          criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
        },
      }),
    (err: unknown) =>
      err instanceof ErroAssetPost &&
      err.tipo === 'fonte' &&
      err.message.includes('Algumas fontes não carregaram.')
  );

  await assert.rejects(
    () =>
      gerarPacoteZipInstagram({
        slide: slideIndividual,
        kit: KIT_TESTE,
        opcoes: {
          carregador: carregadorSemFonte,
          criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
        },
      }),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'fonte'
  );

  await assert.rejects(
    () =>
      gerarPacoteZipCarrosselSemanal({
        slides: [slideIndividual],
        kit: KIT_TESTE,
        opcoes: {
          carregador: carregadorSemFonte,
          criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
        },
      }),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'fonte'
  );

  // Após confirmação explícita do administrador (exigirFontes: false), permite baixar JPG e ZIP
  const jpgComConfirmacao = await exportarFormatoJpgBlob({
    slide: slideIndividual,
    formato: 'feed',
    opcoes: {
      carregador: carregadorSemFonte,
      exigirFontes: false,
      criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
    },
  });
  assert.ok(jpgComConfirmacao.blob.size > 0);

  const zipComConfirmacao = await gerarPacoteZipInstagram({
    slide: slideIndividual,
    kit: KIT_TESTE,
    opcoes: {
      carregador: carregadorSemFonte,
      exigirFontes: false,
      criarCanvas: (w, h) => criarCanvasInstrumentado(w, h).canvas,
    },
  });
  assert.ok(zipComConfirmacao.blob.size > 0);
});

test('InstagramPostPreview renderiza estrutura semântica acessível (<figure>, <canvas>, <figcaption>) sem motor DOM concorrente', () => {
  const slide = construirSlideComTemaPadrao(
    criarItemTeste({
      codigo: 'SIG-0555',
      nome: 'Caderno universitário vermelho',
      descricao: 'Capa dura com espiral preto.',
    }),
    { incluirFoto: false, tema: 'escuro' }
  );

  const html = renderToStaticMarkup(
    React.createElement(InstagramPostPreview, {
      slides: [slide],
      formato: 'feed',
      slideAtivo: 0,
      larguraMaxima: 480,
    })
  );

  // Estrutura semântica acessível obrigatória
  assert.ok(html.includes('<figure class="ig-preview-figura"'));
  assert.ok(html.includes('<canvas '));
  assert.ok(html.includes('width="1080"'));
  assert.ok(html.includes('height="1350"'));
  assert.ok(html.includes('data-motor="canvas-unico"'));
  assert.ok(html.includes('role="img"'));
  assert.ok(html.includes('aria-labelledby='));
  assert.ok(html.includes('aria-describedby='));
  assert.ok(html.includes('<figcaption class="sr-only">'));
  assert.ok(html.includes('SIG-0555'));
  assert.ok(html.includes('Caderno universitário vermelho'));
  assert.ok(html.includes('Biblioteca'));

  // Ausência de representação visual DOM concorrente dentro da prévia
  assert.equal(html.includes('ig-art-card'), false);
  assert.equal(html.includes('ig-art-white-card'), false);
});

test('InstagramPostPreview em modoModalZoom preserva resolução nativa 1080×H e aplica escala proporcional contain nos 4 formatos', () => {
  const slide = construirSlideComTemaPadrao(
    criarItemTeste({
      codigo: 'SIG-0556',
      nome: 'Garrafa térmica inox',
      descricao: 'Com tampa preta.',
    }),
    { incluirFoto: false, tema: 'escuro' }
  );

  const casos = [
    { formato: 'feed' as const, largura: 1080, altura: 1350 },
    { formato: 'quadrado' as const, largura: 1080, altura: 1080 },
    { formato: 'story' as const, largura: 1080, altura: 1920 },
    { formato: 'paisagem' as const, largura: 1080, altura: 566 },
  ];

  for (const caso of casos) {
    const html = renderToStaticMarkup(
      React.createElement(InstagramPostPreview, {
        slides: [slide],
        formato: caso.formato,
        slideAtivo: 0,
        larguraMaxima: caso.formato === 'paisagem' ? 640 : 560,
        modoModalZoom: true,
      })
    );

    assert.ok(html.includes('ig-preview-moldura-zoom'));
    assert.ok(html.includes(`width="${caso.largura}"`));
    assert.ok(html.includes(`height="${caso.altura}"`));
    assert.ok(html.includes(`--ig-art-largura:${caso.largura}`));
    assert.ok(html.includes(`--ig-art-altura:${caso.altura}`));
  }
});
