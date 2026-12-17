import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CASARAO_LINEART_GRUPOS,
  ROTUNDA_LINEART_GRUPOS,
} from '../components/FachadasCampus';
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
import type { ItemAchado, SlidePostInstagram } from '../types/sigap';
import { ErroAssetPost, type ImagemAssetCarregada } from './carregadorAssetsPost';
import {
  ORDEM_FORMATOS_INSTAGRAM,
  estimarLarguraTextoSemCanvas,
  resolverCenaPostInstagram,
} from './instagramCena';
import { renderizarCenaPostCanvas } from './renderizadorCenaPostCanvas';

interface TextoDesenhado {
  texto: string;
  x: number;
  y: number;
  font: string;
  fillStyle: string;
  textBaseline: string;
}

interface RetanguloPreenchido {
  x: number;
  y: number;
  w: number;
  h: number;
  fillStyle: unknown;
  globalAlpha: number;
}

function criarContextoGravador() {
  const textos: TextoDesenhado[] = [];
  const rects: RetanguloPreenchido[] = [];
  const strokesPath2D: string[] = [];
  const fillsPath2D: string[] = [];
  const arcs: { x: number; y: number; r: number }[] = [];
  let arcToCount = 0;
  const imagensDesenhadas: { sx: number; sy: number; sw: number; sh: number; dx: number; dy: number; dw: number; dh: number }[] = [];
  let strokeRectCount = 0;

  const estado = {
    font: '',
    fillStyle: '#000000' as unknown,
    strokeStyle: '#000000' as unknown,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    textBaseline: 'alphabetic',
    textAlign: 'start',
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
    get lineCap() { return estado.lineCap; },
    set lineCap(v: string) { estado.lineCap = v; },
    get lineJoin() { return estado.lineJoin; },
    set lineJoin(v: string) { estado.lineJoin = v; },
    get globalAlpha() { return estado.globalAlpha; },
    set globalAlpha(v: number) { estado.globalAlpha = v; },
    get textBaseline() { return estado.textBaseline; },
    set textBaseline(v: string) { estado.textBaseline = v; },
    get textAlign() { return estado.textAlign; },
    set textAlign(v: string) { estado.textAlign = v; },
    get shadowColor() { return estado.shadowColor; },
    set shadowColor(v: string) { estado.shadowColor = v; },
    get shadowBlur() { return estado.shadowBlur; },
    set shadowBlur(v: number) { estado.shadowBlur = v; },
    get shadowOffsetY() { return estado.shadowOffsetY; },
    set shadowOffsetY(v: number) { estado.shadowOffsetY = v; },

    save: () => pilha.push({ ...estado }),
    restore: () => {
      const prev = pilha.pop();
      if (prev) Object.assign(estado, prev);
    },
    setTransform: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    clearRect: () => undefined,
    beginPath: () => undefined,
    closePath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    arc: (x: number, y: number, r: number) => {
      arcs.push({ x, y, r });
    },
    arcTo: () => {
      arcToCount += 1;
    },
    rect: () => undefined,
    clip: () => undefined,
    setLineDash: () => undefined,
    createLinearGradient: () => ({
      stops: [] as { offset: number; cor: string }[],
      addColorStop(offset: number, cor: string) {
        this.stops.push({ offset, cor });
      },
    }),
    fillRect: (x: number, y: number, w: number, h: number) => {
      rects.push({
        x,
        y,
        w,
        h,
        fillStyle: estado.fillStyle,
        globalAlpha: estado.globalAlpha,
      });
    },
    strokeRect: () => {
      strokeRectCount += 1;
    },
    fill: (pathOrRule?: unknown) => {
      if (pathOrRule && typeof pathOrRule === 'object' && 'd' in pathOrRule) {
        fillsPath2D.push(String((pathOrRule as { d: string }).d));
      }
    },
    stroke: (path?: unknown) => {
      if (path && typeof path === 'object' && 'd' in path) {
        strokesPath2D.push(String((path as { d: string }).d));
      }
    },
    fillText: (texto: string, x: number, y: number) => {
      textos.push({
        texto,
        x,
        y,
        font: estado.font,
        fillStyle: String(estado.fillStyle),
        textBaseline: estado.textBaseline,
      });
    },
    drawImage: (...args: unknown[]) => {
      if (args.length === 9) {
        imagensDesenhadas.push({
          sx: Number(args[1]),
          sy: Number(args[2]),
          sw: Number(args[3]),
          sh: Number(args[4]),
          dx: Number(args[5]),
          dy: Number(args[6]),
          dw: Number(args[7]),
          dh: Number(args[8]),
        });
      }
    },
  };

  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx as unknown as CanvasRenderingContext2D,
  } as unknown as HTMLCanvasElement;

  const criarPath2D = (d: string) => ({ d }) as unknown as Path2D;

  return {
    canvas,
    criarPath2D,
    textos,
    rects,
    strokesPath2D,
    fillsPath2D,
    arcs,
    imagensDesenhadas,
    getArcToCount: () => arcToCount,
    getStrokeRectCount: () => strokeRectCount,
  };
}

function criarItemTeste(parcial: Partial<ItemAchado> = {}): ItemAchado {
  return {
    id: 'item-render-1',
    codigo: 'SIG-0777',
    nome: 'Estojo escolar verde',
    descricao: 'Com zíper duplo e chaveiro metálico.',
    local: 'Corredor',
    sala: 'Bloco B',
    campus: 'Natal – Centro Histórico',
    turno: 'Vespertino',
    dataAchado: '2026-12-11',
    encontradoPor: 'Equipe SEAC',
    encontradoPorMatricula: '202400001',
    registradoPor: 'Admin',
    status: 'aguardando',
    criadoEm: '2026-12-11T10:00:00.000Z',
    ...parcial,
  };
}

test('renderizarCenaPostCanvas pinta base opaca, filete tricolor v4.0.0 e line-art arquitetônica em resolução nativa', () => {
  const gravador = criarContextoGravador();
  const cena = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(
      criarItemTeste({ status: 'devolvido', donoTipo: 'Aluno' }),
      'escuro'
    ),
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });

  const res = renderizarCenaPostCanvas({
    cena,
    canvasDestino: gravador.canvas,
    opcoes: { criarPath2D: gravador.criarPath2D },
  });

  assert.equal(res.canvas, gravador.canvas);
  assert.equal(res.canvas.width, 1080);
  assert.equal(res.canvas.height, 1350);
  assert.equal(res.transbordou, false);

  // Base opaca integral desenhada primeiro
  assert.equal(gravador.rects[0].x, 0);
  assert.equal(gravador.rects[0].y, 0);
  assert.equal(gravador.rects[0].w, 1080);
  assert.equal(gravador.rects[0].h, 1350);
  assert.equal(gravador.rects[0].globalAlpha, 1);

  // Filete tricolor oficial (78% #2E8B3C · 12% #D9D3BD · 10% #C52B40)
  const segsFilete = gravador.rects.filter(
    (r) => r.y === 0 && r.h === cena.fileteTricolor.altura && typeof r.fillStyle === 'string'
  );
  assert.deepEqual(
    segsFilete.map((s) => s.fillStyle),
    FILETE_TRICOLOR_SIGAP.map((f) => f.cor)
  );

  // Line-art pura das fachadas (Casarão + Rotunda) desenhada por stroke/rect/Path2D em devolvido
  const esperadosCasaraoRects = CASARAO_LINEART_GRUPOS.flatMap((g) => g.primitivas).filter(
    (p) => p.kind === 'rect'
  ).length;
  assert.equal(gravador.getStrokeRectCount(), esperadosCasaraoRects);
  const rotundaPathsCount = ROTUNDA_LINEART_GRUPOS.flatMap((g) => g.primitivas).filter(
    (p) => p.kind === 'path'
  ).length;
  assert.ok(gravador.strokesPath2D.length >= rotundaPathsCount);

  // Em aguardando, placa de código usa marcador âmbar #B45309, sem subtítulo CATALOGADO e sem fachadas
  const gravAguardando = criarContextoGravador();
  const cenaAguardando = resolverCenaPostInstagram({
    slide: {
      itemId: '1',
      codigo: 'SIG-0777',
      nome: 'Estojo escolar verde',
      descricao: 'Com zíper duplo.',
      local: 'Corredor',
      turno: 'Vespertino',
      dataAchado: '2026-12-11',
      documentoPessoal: false,
      tema: 'escuro',
      template: 'aguardando',
    },
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  renderizarCenaPostCanvas({
    cena: cenaAguardando,
    canvasDestino: gravAguardando.canvas,
    opcoes: { criarPath2D: gravAguardando.criarPath2D },
  });

  const textoCodigo = gravAguardando.textos.find((t) => t.texto === 'SIG-0777');
  assert.ok(textoCodigo);
  assert.equal(textoCodigo.fillStyle, TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.texto);
  assert.equal(textoCodigo.x, cenaAguardando.miolo.codigoPlaca.textoX);
  assert.equal(textoCodigo.y, cenaAguardando.miolo.codigoPlaca.textoY);
  assert.equal(gravAguardando.textos.some((t) => t.texto === 'CATALOGADO'), false);
  assert.equal(gravAguardando.getStrokeRectCount(), 0);
  assert.equal(
    cenaAguardando.miolo.codigoPlaca.corMarco,
    TOKENS_POST_INSTAGRAM_SIGAP.semaforoStatus.aguardando.acento
  );

  const usouArcoNaPlaca = gravAguardando.arcs.some(
    (a) =>
      Math.abs(a.x - cenaAguardando.miolo.codigoPlaca.marcoCx) < 0.5 &&
      Math.abs(a.y - cenaAguardando.miolo.codigoPlaca.marcoCy) < 0.5
  );
  assert.equal(usouArcoNaPlaca, false, 'Marcador da placa de código deve ser quadrado, não círculo');
  assert.ok(gravAguardando.getArcToCount() > 0);
});

test('renderizarCenaPostCanvas desenha itemRes.meta em novos_cadastrados e linhas quebradas em paisagem', () => {
  const itens = [
    criarItemTeste({ id: 'a', codigo: 'SIG-0801', nome: 'Garrafa metálica azul' }),
    criarItemTeste({ id: 'b', codigo: 'SIG-0802', nome: 'Fone Bluetooth branco' }),
  ];
  const slideNovos = construirSlideNovosCadastrados(itens, 'claro');
  const cenaNovos = resolverCenaPostInstagram({
    slide: slideNovos,
    formato: 'quadrado',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const gravNovos = criarContextoGravador();
  renderizarCenaPostCanvas({
    cena: cenaNovos,
    canvasDestino: gravNovos.canvas,
    opcoes: { criarPath2D: gravNovos.criarPath2D },
  });

  for (const itemLinha of cenaNovos.miolo.listaNovos.itens) {
    const desenhadoMeta = gravNovos.textos.find(
      (t) => t.texto === itemLinha.meta && t.x === itemLinha.metaX && t.y === itemLinha.metaY
    );
    assert.ok(desenhadoMeta, `Meta '${itemLinha.meta}' deve ser desenhada na posição exata`);
  }

  // Agora valida quebra multi-linha de módulo em paisagem
  const localExtenso =
    'Auditório Pedro Silveira e Sá Leitão no Prédio Histórico das Rocas próximo ao pátio ferroviário e biblioteca central';
  const cenaPaisagem = resolverCenaPostInstagram({
    slide: {
      itemId: 'pais-1',
      codigo: 'SIG-0803',
      nome: 'Garrafa',
      descricao: '',
      local: localExtenso,
      turno: 'Matutino',
      dataAchado: '2026-12-11',
      documentoPessoal: false,
      template: 'aguardando',
    },
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const gravPaisagem = criarContextoGravador();
  renderizarCenaPostCanvas({
    cena: cenaPaisagem,
    canvasDestino: gravPaisagem.canvas,
    opcoes: { criarPath2D: gravPaisagem.criarPath2D },
  });

  const itemLocal = cenaPaisagem.miolo.modulos.paisagemItens.find(
    (m) => m.rotulo === 'LOCAL ONDE FOI ENCONTRADO:'
  );
  assert.ok(itemLocal && itemLocal.valorLinhas.length > 1);
  assert.ok(itemLocal.iconeLocalizacao);
  for (const vl of itemLocal.valorLinhas) {
    const achou = gravPaisagem.textos.find(
      (t) => t.texto === vl.texto && t.x === vl.x && t.y === vl.y
    );
    assert.ok(achou, `Linha quebrada '${vl.texto}' em paisagem deve ser desenhada`);
  }
});

test('renderizarCenaPostCanvas compõe foto inteira com contain sobre #F4F6F8 e rejeita erro explícito sem mascarar falha', () => {
  const cenaComFoto = resolverCenaPostInstagram({
    slide: {
      itemId: 'foto-1',
      codigo: 'SIG-0901',
      nome: 'Guarda-chuva dobrável',
      descricao: '',
      local: 'Pátio',
      turno: 'Noturno',
      dataAchado: '2026-12-11',
      documentoPessoal: false,
      fotoUrl: 'https://exemplo.com/foto.png',
    },
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1600, altura: 900 },
  });

  // Falha explícita quando foto obrigatória não foi validada
  assert.throws(
    () =>
      renderizarCenaPostCanvas({
        cena: cenaComFoto,
        assets: {
          foto: null,
          fotoErro: new ErroAssetPost({
            tipo: 'cors',
            mensagem: 'CORS bloqueado',
            fonte: 'https://exemplo.com/foto.png',
          }),
        },
        canvasDestino: criarContextoGravador().canvas,
      }),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'cors'
  );

  // Sucesso com asset validado e enquadramento contain sem cortes
  const gravFoto = criarContextoGravador();
  const fakeAsset: ImagemAssetCarregada = {
    chaveCache: 'k1',
    fonteOriginal: 'https://exemplo.com/foto.png',
    mime: 'image/png',
    largura: 1600,
    altura: 900,
    larguraOriginal: 1600,
    alturaOriginal: 900,
    temTransparencia: true,
    redimensionada: false,
    elemento: {} as CanvasImageSource,
  };

  renderizarCenaPostCanvas({
    cena: cenaComFoto,
    assets: { foto: fakeAsset },
    canvasDestino: gravFoto.canvas,
    opcoes: { criarPath2D: gravFoto.criarPath2D },
  });

  assert.equal(gravFoto.imagensDesenhadas.length, 1);
  const draw = gravFoto.imagensDesenhadas[0];
  assert.equal(draw.sx, 0);
  assert.equal(draw.sy, 0);
  assert.equal(draw.sw, 1600);
  assert.equal(draw.sh, 900);
  assert.equal(draw.dx, cenaComFoto.miolo.foto.destinoContain?.x);
  assert.equal(draw.dy, cenaComFoto.miolo.foto.destinoContain?.y);
  assert.equal(draw.dw, cenaComFoto.miolo.foto.destinoContain?.largura);
  assert.equal(draw.dh, cenaComFoto.miolo.foto.destinoContain?.altura);

  // Verifica que fundo neutro da foto é #F4F6F8 (cinzaNeutro) na composição final
  assert.ok(
    gravFoto.rects.some(
      (r) =>
        r.x === cenaComFoto.miolo.foto.x &&
        r.y === cenaComFoto.miolo.foto.y &&
        r.fillStyle === PALETA_SIGAP.cinzaNeutro
    )
  );
});

test('renderizarCenaPostCanvas executa sem falhas para todos os 7 templates × 4 formatos', () => {
  const item = criarItemTeste();
  const slides: SlidePostInstagram[] = [
    construirSlideDevolvidoSeguro(item, 'claro'),
    construirSlideNovosCadastrados([item], 'escuro'),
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

  for (const slide of slides) {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const cena = resolverCenaPostInstagram({
        slide,
        formato,
        medirTexto: estimarLarguraTextoSemCanvas,
      });
      const grav = criarContextoGravador();
      const out = renderizarCenaPostCanvas({
        cena,
        canvasDestino: grav.canvas,
        opcoes: { criarPath2D: grav.criarPath2D },
      });
      assert.equal(out.transbordou, false);
      assert.ok(grav.textos.length > 0);
    }
  }
});

test('renderizarCenaPostCanvas desenha todos os 4 objetos de novos_cadastrados em paisagem e marcador verde em devolvido', () => {
  const itens4 = [
    criarItemTeste({ id: '1', codigo: 'SIG-0911', nome: 'Garrafa térmica' }),
    criarItemTeste({ id: '2', codigo: 'SIG-0912', nome: 'Caderno capa dura' }),
    criarItemTeste({ id: '3', codigo: 'SIG-0913', nome: 'Chaveiro metálico' }),
    criarItemTeste({ id: '4', codigo: 'SIG-0914', nome: 'Fones Bluetooth' }),
  ];
  const slideNovos = construirSlideNovosCadastrados(itens4, 'escuro');
  const cenaPaisagem = resolverCenaPostInstagram({
    slide: slideNovos,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const gravPaisagem = criarContextoGravador();
  const outPaisagem = renderizarCenaPostCanvas({
    cena: cenaPaisagem,
    canvasDestino: gravPaisagem.canvas,
    opcoes: { criarPath2D: gravPaisagem.criarPath2D },
  });

  assert.equal(outPaisagem.transbordou, false);
  assert.equal(cenaPaisagem.miolo.listaNovos.ativo, true);
  assert.equal(cenaPaisagem.miolo.listaNovos.itens.length, 4);
  for (const itemLinha of cenaPaisagem.miolo.listaNovos.itens) {
    assert.ok(
      gravPaisagem.textos.some(
        (t) => t.texto === itemLinha.codigo && t.x === itemLinha.codigoX && t.y === itemLinha.codigoY
      )
    );
    assert.ok(
      gravPaisagem.textos.some(
        (t) => t.texto === itemLinha.meta && t.x === itemLinha.metaX && t.y === itemLinha.metaY
      )
    );
  }

  const cenaDevolvido = resolverCenaPostInstagram({
    slide: construirSlideDevolvidoSeguro(
      criarItemTeste({ status: 'devolvido', donoTipo: 'Aluno' }),
      'claro'
    ),
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  assert.equal(cenaDevolvido.miolo.seloSuperior.fundo, PALETA_SIGAP.verdePrincipalBotao);
  assert.equal(cenaDevolvido.miolo.codigoPlaca.corMarco, PALETA_SIGAP.verdeAcao);
});

test('renderizador desenha assinatura Fraunces em devolvido, painel Rotunda em paisagem e foto inteira à direita em paisagem aguardando', () => {
  const slideDevolvido = construirSlideDevolvidoSeguro(
    criarItemTeste({ status: 'devolvido', donoTipo: 'Aluno' }),
    'escuro'
  );

  // Feed devolvido desenha Fraunces na faixa patrimonial dedicada
  const cenaFeedDev = resolverCenaPostInstagram({
    slide: slideDevolvido,
    formato: 'feed',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const gravFeedDev = criarContextoGravador();
  renderizarCenaPostCanvas({
    cena: cenaFeedDev,
    canvasDestino: gravFeedDev.canvas,
    opcoes: { criarPath2D: gravFeedDev.criarPath2D },
  });
  assert.ok(
    gravFeedDev.textos.some(
      (t) => t.texto === 'Entre Trilhos e Memórias' && t.font.includes('Fraunces')
    )
  );

  // Paisagem devolvido desenha Rotunda no painel direito, Fraunces e instrução Sala D3 com documento com foto no rodapé
  const cenaPaisDev = resolverCenaPostInstagram({
    slide: slideDevolvido,
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
  });
  const gravPaisDev = criarContextoGravador();
  renderizarCenaPostCanvas({
    cena: cenaPaisDev,
    canvasDestino: gravPaisDev.canvas,
    opcoes: { criarPath2D: gravPaisDev.criarPath2D },
  });
  const rotundaPathsCount = ROTUNDA_LINEART_GRUPOS.flatMap((g) => g.primitivas).filter(
    (p) => p.kind === 'path'
  ).length;
  assert.ok(gravPaisDev.strokesPath2D.length >= rotundaPathsCount);
  assert.ok(
    gravPaisDev.textos.some(
      (t) => t.texto === 'Entre Trilhos e Memórias' && t.font.includes('Fraunces')
    )
  );
  assert.ok(gravPaisDev.textos.some((t) => t.texto.includes('Sala D3')));

  // Paisagem aguardando com foto posiciona foto inteira (contain) à direita do código e título e rodapé com documento com foto
  const cenaPaisFoto = resolverCenaPostInstagram({
    slide: {
      itemId: 'pais-foto',
      codigo: 'SIG-0950',
      nome: 'Caderno universitário',
      descricao: 'Capa verde com espiral metálico.',
      local: 'Biblioteca',
      turno: 'Matutino' as const,
      dataAchado: '2026-12-12',
      documentoPessoal: false,
      tema: 'escuro' as const,
      template: 'aguardando' as const,
      fotoUrl: 'https://exemplo.com/caderno.jpg',
    },
    formato: 'paisagem',
    medirTexto: estimarLarguraTextoSemCanvas,
    fotoDimensoes: { largura: 1600, altura: 900 },
  });
  const gravPaisFoto = criarContextoGravador();
  const fakeAsset: ImagemAssetCarregada = {
    chaveCache: 'k-pais',
    fonteOriginal: 'https://exemplo.com/caderno.jpg',
    mime: 'image/jpeg',
    largura: 1600,
    altura: 900,
    larguraOriginal: 1600,
    alturaOriginal: 900,
    temTransparencia: false,
    redimensionada: false,
    elemento: {} as CanvasImageSource,
  };
  renderizarCenaPostCanvas({
    cena: cenaPaisFoto,
    assets: { foto: fakeAsset },
    canvasDestino: gravPaisFoto.canvas,
    opcoes: { criarPath2D: gravPaisFoto.criarPath2D },
  });
  assert.equal(gravPaisFoto.imagensDesenhadas.length, 1);
  assert.ok(gravPaisFoto.imagensDesenhadas[0].dx > cenaPaisFoto.miolo.codigoPlaca.x);
});

test('renderizador desenha ícone Lucide MapPin sem ROCAS · NATAL – RN nem coordenadas falsas nos 4 formatos', () => {
  const slide = {
    itemId: 'mappin-test',
    codigo: 'SIG-0988',
    nome: 'Estojo azul',
    descricao: 'Com canetas.',
    local: 'Laboratório',
    turno: 'Matutino' as const,
    dataAchado: '2026-12-12',
    documentoPessoal: false,
    tema: 'claro' as const,
    template: 'aguardando' as const,
  };

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    const cena = resolverCenaPostInstagram({
      slide,
      formato,
      medirTexto: estimarLarguraTextoSemCanvas,
    });
    const grav = criarContextoGravador();
    renderizarCenaPostCanvas({
      cena,
      canvasDestino: grav.canvas,
      opcoes: { criarPath2D: grav.criarPath2D },
    });

    assert.ok(
      grav.strokesPath2D.some((d) => d.startsWith('M20 10c0 4.993')),
      `[${formato}] Deve desenhar contorno vetorial do Lucide MapPin`
    );
    assert.ok(
      grav.arcs.some((a) => a.x === 12 && a.y === 10 && a.r === 3),
      `[${formato}] Deve desenhar ponto central do MapPin`
    );
    if (formato === 'quadrado' || formato === 'paisagem') {
      assert.ok(
        grav.strokesPath2D.some((d) => d === 'M12 7v5l3.2 1.8'),
        `[${formato}] Deve desenhar ponteiros vetoriais do Lucide Clock`
      );
      assert.ok(
        grav.strokesPath2D.some((d) => d === 'M8 2.5v4M16 2.5v4M3 9.5h18'),
        `[${formato}] Deve desenhar linhas vetoriais do Lucide Calendar`
      );
    }
    assert.equal(
      grav.textos.some((t) => t.texto.includes('ROCAS · NATAL')),
      false,
      `[${formato}] Não deve exibir ROCAS · NATAL – RN`
    );
    assert.equal(
      grav.textos.some((t) => /5°47/.test(t.texto)),
      false,
      `[${formato}] Não deve renderizar coordenadas aproximadas`
    );
    assert.ok(
      grav.textos.some((t) => t.texto.includes('Laboratório')),
      `[${formato}] Deve renderizar exatamente o local real cadastrado`
    );
  }
});

