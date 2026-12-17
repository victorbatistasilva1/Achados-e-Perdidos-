import JSZip from 'jszip';
import type {
  FormatoArteInstagram,
  KitTextosInstagram,
  SlidePostInstagram,
  TomLegendaInstagram,
} from '../types/sigap';
import {
  CarregadorAssetsPost,
  ErroAssetPost,
  MENSAGEM_ERRO_FONTES_SIMPLES,
  carregadorAssetsPostPadrao,
} from './carregadorAssetsPost';
import {
  type CenaPostInstagram,
  type DimensoesFormatoInstagram,
  FORMATOS_INSTAGRAM_META,
  MENSAGEM_TEXTO_NAO_COUBE,
  type MedidorTexto,
  ORDEM_FORMATOS_INSTAGRAM,
  criarMedidorTextoCanvas,
  deveExibirFotoNoSlide,
  estimarLarguraTextoSemCanvas,
  resolverCenaPostInstagram,
} from './instagramCena';
import { renderizarCenaPostCanvas } from './renderizadorCenaPostCanvas';

export {
  CarregadorAssetsPost,
  ErroAssetPost,
  FORMATOS_INSTAGRAM_META,
  MENSAGEM_ERRO_FONTES_SIMPLES,
  MENSAGEM_TEXTO_NAO_COUBE,
  ORDEM_FORMATOS_INSTAGRAM,
  carregadorAssetsPostPadrao,
  estimarLarguraTextoSemCanvas,
  renderizarCenaPostCanvas,
  resolverCenaPostInstagram,
  type CenaPostInstagram,
  type DimensoesFormatoInstagram,
  type MedidorTexto,
};

const ROTULOS_TONS: Record<TomLegendaInstagram, string> = {
  completa: 'Completa',
  curta: 'Curta',
  institucional: 'Institucional',
  leve: 'Leve e engajadora',
};

export async function redimensionarImagemParaPost(
  fonte: string | File,
  maxLado = 1400
): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  try {
    const asset = await carregadorAssetsPostPadrao.carregarImagemValidada(fonte, {
      maxLado,
      exportarDataUrl: true,
    });
    return asset.dataUrl ?? null;
  } catch {
    return null;
  }
}

export interface ResultadoAvaliacaoLayoutInstagram {
  transbordou: boolean;
  ocultarBioRodape: boolean;
  logoNoRodape: boolean;
  tituloFontPx540: number;
  clamp3: boolean;
  ocultarDescricao: boolean;
  descricaoOmitida: boolean;
}

export function resolverLayoutInstagram(params: {
  medirTexto: MedidorTexto;
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  temFoto: boolean;
  logoCampusDimensoes?: { largura: number; altura: number } | null;
}) {
  const cena = resolverCenaPostInstagram({
    medirTexto: params.medirTexto,
    slide: params.slide,
    formato: params.formato,
    temFoto: params.temFoto,
    logoCampusDimensoes: params.logoCampusDimensoes,
  });

  const { cabecalho, miolo, rodape, metricasFit } = cena;

  return {
    cena,
    W: cena.largura,
    H: cena.altura,
    ehPaisagem: cena.ehPaisagem,
    templateAtivo: cena.template,
    temaAtivo: cena.tema,
    modulos: miolo.modulos.origemBruta,
    fileteH: cena.fileteTricolor.altura,
    padX: cena.zonaSegura.lateral,
    padTop: cena.zonaSegura.topo,
    padBottom: cena.zonaSegura.base,
    areaW: cena.areaUtil.largura,
    emblemaW: cabecalho.emblema.largura,
    emblemaH: cabecalho.emblema.altura,
    gapEmblemaNome: cabecalho.marcaTexto.x - (cena.zonaSegura.lateral + cabecalho.emblema.largura),
    logoSize: cabecalho.marcaTexto.tamanhoPx,
    divX: cabecalho.divX,
    subX: cabecalho.subX,
    subFontSize: cabecalho.subtitulo.tamanhoPx,
    subLineH: cabecalho.subtitulo.alturaLinha,
    linhasSubtitulo: [...cabecalho.subtitulo.linhas],
    divH: cabecalho.divH,
    cabLogoW: cabecalho.logoCampus.largura,
    cabLogoH: cabecalho.logoCampus.altura,
    cabBottomY: cabecalho.bottomY,
    trilhoCabH: cabecalho.trilhoCabH,
    moverLogoParaRodape: metricasFit.moverLogoParaRodape,
    ocultarBioRodape: metricasFit.ocultarBioRodape,
    rodPadTop: rodape.padTop,
    rodTituloFont: rodape.chamada.tamanhoPx,
    rodSubFont: rodape.detalhe.tamanhoPx,
    rodTituloH: rodape.chamada.alturaLinha,
    rodSubLineH: rodape.detalhe.alturaLinha,
    rodLogoW: rodape.logoCampus.largura,
    rodLogoH: rodape.logoCampus.altura,
    rodTopY: rodape.topY,
    midTop: miolo.topY,
    midBottom: miolo.bottomY,
    midH: metricasFit.midH,
    seloH: miolo.seloSuperior.altura,
    seloDentroDoCartao: Boolean(miolo.seloDentroDoCartao),
    ehDoisColunas: cena.ehDoisColunas,
    fotoColLargura: miolo.foto.larguraColuna,
    colGap: miolo.foto.gapColuna,
    cabe: metricasFit.cabe,
    gapSeloCard: miolo.gapSeloCard,
    cardMaxH: metricasFit.cardMaxH,
    cardNeededH: metricasFit.cardNeededH,
    cardH: metricasFit.cardH,
    cardPadX: miolo.cartao.padX,
    cardPadY: miolo.cartao.padY,
    textoAreaW: metricasFit.textoAreaW,
    tituloLineH: miolo.titulo.alturaLinha,
    linhasTitulo: [...miolo.titulo.linhas],
    descFontSize: miolo.descricao.tamanhoPx,
    descLineH: miolo.descricao.alturaLinha,
    linhasDesc: [...miolo.descricao.linhas],
    codigoH: miolo.codigoPlaca.altura,
    gapCod: metricasFit.gapCod,
    gapDesc: metricasFit.gapDesc,
    gapMeta: metricasFit.gapMeta,
    listaRows: miolo.listaNovos.itens.length,
    listaRowH: miolo.listaNovos.rowH,
    listaBlocoH: miolo.listaNovos.blocoH,
    metaFontSize: miolo.modulos.fontSize,
    metaLabelSize: miolo.modulos.labelSize,
    metaLineH: miolo.modulos.lineH,
    metaBlocoH: miolo.modulos.blocoH,
    fotoTopoH: miolo.foto.alturaTopo,
    tituloFont: metricasFit.tituloFontPx,
    compacto: metricasFit.compacto,
    clamp3: metricasFit.clamp3,
    ocultarDesc: metricasFit.ocultarDesc,
    descricaoOmitida: metricasFit.descricaoOmitida,
  };
}

export function verificarFitArteInstagram(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
}): ResultadoAvaliacaoLayoutInstagram {
  const temFoto = deveExibirFotoNoSlide(params.slide);
  let medirTexto: MedidorTexto = estimarLarguraTextoSemCanvas;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      medirTexto = criarMedidorTextoCanvas(ctx);
    }
  }
  const cena = resolverCenaPostInstagram({
    medirTexto,
    slide: params.slide,
    formato: params.formato,
    temFoto,
    logoCampusDimensoes: { largura: 970, altura: 255 },
  });

  return {
    transbordou: cena.metricasFit.transbordou,
    ocultarBioRodape: cena.metricasFit.ocultarBioRodape,
    logoNoRodape: cena.metricasFit.moverLogoParaRodape,
    tituloFontPx540: Math.round(cena.metricasFit.tituloFontPx / 2),
    clamp3: cena.metricasFit.clamp3,
    ocultarDescricao: cena.metricasFit.ocultarDesc,
    descricaoOmitida: cena.metricasFit.descricaoOmitida,
  };
}

export function verificarFitTodosFormatosInstagram(slide: SlidePostInstagram): {
  valido: boolean;
  formatosComTransbordo: FormatoArteInstagram[];
  formatosComDescricaoOmitida: FormatoArteInstagram[];
} {
  const formatosComTransbordo: FormatoArteInstagram[] = [];
  const formatosComDescricaoOmitida: FormatoArteInstagram[] = [];
  for (const fmt of ORDEM_FORMATOS_INSTAGRAM) {
    const res = verificarFitArteInstagram({ slide, formato: fmt });
    if (res.transbordou) {
      formatosComTransbordo.push(fmt);
    }
    if (res.descricaoOmitida) {
      formatosComDescricaoOmitida.push(fmt);
    }
  }
  return {
    valido: formatosComTransbordo.length === 0,
    formatosComTransbordo,
    formatosComDescricaoOmitida,
  };
}

export interface OpcoesExportacaoInstagram {
  readonly carregador?: CarregadorAssetsPost;
  readonly exigirFontes?: boolean;
  readonly signal?: AbortSignal;
  readonly criarCanvas?: (largura: number, altura: number) => HTMLCanvasElement;
}

function criarCanvasExportacao(
  largura: number,
  altura: number,
  opcoes?: OpcoesExportacaoInstagram
): HTMLCanvasElement {
  if (opcoes?.criarCanvas) {
    return opcoes.criarCanvas(largura, altura);
  }
  if (typeof document === 'undefined') {
    throw new ErroAssetPost({
      tipo: 'ambiente',
      mensagem: 'Renderização em Canvas indisponível fora do navegador.',
    });
  }
  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  return canvas;
}

function verificarAbortado(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new ErroAssetPost({
      tipo: 'cancelado',
      mensagem: 'Exportação cancelada antes da conclusão.',
    });
  }
}

export async function renderizarArteInstagramCanvas(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
  opcoes?: OpcoesExportacaoInstagram;
}): Promise<{ canvas: HTMLCanvasElement; transbordou: boolean; cena: CenaPostInstagram }> {
  const { slide, formato, indiceSlide, totalSlides, opcoes } = params;
  verificarAbortado(opcoes?.signal);

  const carregador = opcoes?.carregador ?? carregadorAssetsPostPadrao;
  const spec = FORMATOS_INSTAGRAM_META[formato];
  const canvas = criarCanvasExportacao(spec.largura, spec.altura, opcoes);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ErroAssetPost({
      tipo: 'ambiente',
      mensagem: 'Contexto Canvas 2D indisponível.',
    });
  }

  const assets = await carregador.prepararAssetsParaSlide({
    slide,
    canal: `exportacao-${formato}-${indiceSlide ?? 'unico'}`,
    maxLadoFoto: 1400,
    exigirFontes: false,
    lancarSeFotoFalhar: true,
    signal: opcoes?.signal,
  });

  verificarAbortado(opcoes?.signal);

  if (
    opcoes?.exigirFontes !== false &&
    assets.fontes.disponivel &&
    !assets.fontes.prontas
  ) {
    throw new ErroAssetPost({
      tipo: 'fonte',
      mensagem: MENSAGEM_ERRO_FONTES_SIMPLES,
      detalhe:
        assets.fontes.ausentes.length > 0
          ? `Fontes ausentes: ${assets.fontes.ausentes.join(', ')}.`
          : assets.fontes.erro,
    });
  }

  const medirTexto = criarMedidorTextoCanvas(ctx);
  const temFoto = Boolean(assets.foto && assets.foto.largura > 0);
  const cena = resolverCenaPostInstagram({
    medirTexto,
    slide,
    formato,
    temFoto,
    fotoDimensoes: assets.foto
      ? { largura: assets.foto.largura, altura: assets.foto.altura }
      : null,
    logoCampusDimensoes: assets.logoCampus
      ? { largura: assets.logoCampus.largura, altura: assets.logoCampus.altura }
      : null,
    indiceSlide,
    totalSlides,
  });

  const renderizado = renderizarCenaPostCanvas({
    cena,
    assets,
    canvasDestino: canvas,
  });

  return {
    canvas: renderizado.canvas,
    transbordou: renderizado.transbordou,
    cena,
  };
}

function exportarCanvasParaJpgBlob(
  canvas: HTMLCanvasElement
): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b || b.size <= 0) {
          reject(new Error('Falha ao converter arte em JPEG (92%).'));
          return;
        }
        resolve(b);
      },
      'image/jpeg',
      0.92
    );
  });
}

export function montarNomeArquivoJpgSlide(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
}): string {
  const meta = FORMATOS_INSTAGRAM_META[params.formato];
  const prefixo = params.slide.ehCapaResumo
    ? 'sigap-resumo-semanal-capa'
    : params.slide.template && params.slide.template !== 'aguardando'
      ? `sigap-${params.slide.template}`
      : params.slide.codigo.toLowerCase();
  const sufixoIdx =
    typeof params.indiceSlide === 'number'
      ? `-slide-${params.indiceSlide + 1}`
      : '';
  return `${prefixo}${sufixoIdx}-${meta.sufixoArquivo}.jpg`;
}

export async function exportarFormatoJpgBlob(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
  opcoes?: OpcoesExportacaoInstagram;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const { canvas, transbordou } = await renderizarArteInstagramCanvas(params);
  if (transbordou) {
    throw new Error(MENSAGEM_TEXTO_NAO_COUBE);
  }
  verificarAbortado(params.opcoes?.signal);
  const blob = await exportarCanvasParaJpgBlob(canvas);
  return {
    blob,
    nomeArquivo: montarNomeArquivoJpgSlide(params),
  };
}

export function montarArquivoTextosInstagramTxt(
  kit: KitTextosInstagram,
  legendaEditada?: Partial<Record<TomLegendaInstagram, string>>
): string {
  const blocos: string[] = ['LEGENDAS SUGERIDAS', ''];
  (['completa', 'curta', 'institucional', 'leve'] as TomLegendaInstagram[]).forEach(
    (tom) => {
      const texto = (legendaEditada?.[tom] ?? kit.legendas[tom] ?? '').trim();
      blocos.push(`--- ${ROTULOS_TONS[tom]} ---`, texto, '');
    }
  );
  blocos.push('HASHTAGS', kit.hashtags.trim(), '');
  blocos.push('TEXTO CURTO PARA STORY', kit.textoStory.trim(), '');
  blocos.push('TEXTO ALTERNATIVO (ACESSIBILIDADE)', kit.altText.trim(), '');
  return blocos.join('\n');
}

export async function validarSlidesParaExportacao(params: {
  slides: readonly SlidePostInstagram[];
  formatos: readonly FormatoArteInstagram[];
  modoCarrossel?: boolean;
  opcoes?: OpcoesExportacaoInstagram;
}): Promise<void> {
  const { slides, formatos, modoCarrossel = false, opcoes } = params;
  if (slides.length === 0) {
    throw new Error('Não há slides disponíveis para exportação.');
  }
  verificarAbortado(opcoes?.signal);

  const carregador = opcoes?.carregador ?? carregadorAssetsPostPadrao;
  const fontesIniciais = await carregador.garantirFontesCarregadas({
    exigirTodas: false,
  });
  verificarAbortado(opcoes?.signal);
  if (
    opcoes?.exigirFontes !== false &&
    fontesIniciais.disponivel &&
    !fontesIniciais.prontas
  ) {
    throw new ErroAssetPost({
      tipo: 'fonte',
      mensagem: MENSAGEM_ERRO_FONTES_SIMPLES,
      detalhe:
        fontesIniciais.ausentes.length > 0
          ? `Fontes ausentes: ${fontesIniciais.ausentes.join(', ')}.`
          : fontesIniciais.erro,
    });
  }

  const medicaoCanvas = criarCanvasExportacao(64, 64, opcoes);
  const ctx = medicaoCanvas.getContext('2d');
  if (!ctx) {
    throw new ErroAssetPost({
      tipo: 'ambiente',
      mensagem: 'Contexto Canvas 2D indisponível para pré-validação.',
    });
  }
  const medirTexto = criarMedidorTextoCanvas(ctx);
  const totalSlides = modoCarrossel ? slides.length : undefined;

  for (let i = 0; i < slides.length; i += 1) {
    verificarAbortado(opcoes?.signal);
    const slide = slides[i];
    const indiceSlide = modoCarrossel ? i : undefined;

    let assets;
    try {
      assets = await carregador.prepararAssetsParaSlide({
        slide,
        canal: `prevalidacao-${modoCarrossel ? `carrossel-${i}` : 'pacote'}`,
        maxLadoFoto: 1400,
        exigirFontes: false,
        lancarSeFotoFalhar: true,
        signal: opcoes?.signal,
      });
    } catch (erro) {
      if (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') {
        throw erro;
      }
      const prefixo = modoCarrossel
        ? `Slide ${i + 1} (${slide.codigo}): `
        : '';
      const msg =
        erro instanceof Error
          ? erro.message
          : 'Falha ao validar recursos da arte.';
      throw new ErroAssetPost({
        tipo: erro instanceof ErroAssetPost ? erro.tipo : 'decodificacao',
        mensagem: `${prefixo}${msg}`,
        fonte: erro instanceof ErroAssetPost ? erro.fonte : slide.fotoUrl,
        causa: erro,
      });
    }

    if (
      opcoes?.exigirFontes !== false &&
      assets.fontes.disponivel &&
      !assets.fontes.prontas
    ) {
      throw new ErroAssetPost({
        tipo: 'fonte',
        mensagem: MENSAGEM_ERRO_FONTES_SIMPLES,
        detalhe:
          assets.fontes.ausentes.length > 0
            ? `Fontes ausentes: ${assets.fontes.ausentes.join(', ')}.`
            : assets.fontes.erro,
      });
    }

    const temFoto = Boolean(assets.foto && assets.foto.largura > 0);
    const formatosComTransbordo: FormatoArteInstagram[] = [];
    for (const formato of formatos) {
      const cena = resolverCenaPostInstagram({
        medirTexto,
        slide,
        formato,
        temFoto,
        fotoDimensoes: assets.foto
          ? { largura: assets.foto.largura, altura: assets.foto.altura }
          : null,
        logoCampusDimensoes: assets.logoCampus
          ? { largura: assets.logoCampus.largura, altura: assets.logoCampus.altura }
          : null,
        indiceSlide,
        totalSlides,
      });
      if (cena.metricasFit.transbordou) {
        formatosComTransbordo.push(formato);
      }
    }

    if (formatosComTransbordo.length > 0) {
      const nomes = formatosComTransbordo
        .map((f) => FORMATOS_INSTAGRAM_META[f].rotulo)
        .join(', ');
      const prefixo = modoCarrossel
        ? `Slide ${i + 1} (${slide.codigo}): `
        : '';
      throw new Error(
        `${prefixo}${MENSAGEM_TEXTO_NAO_COUBE} (${nomes}).`
      );
    }
  }
}

export async function gerarPacoteZipInstagram(params: {
  slide: SlidePostInstagram;
  kit: KitTextosInstagram;
  legendasAtuais?: Partial<Record<TomLegendaInstagram, string>>;
  opcoes?: OpcoesExportacaoInstagram;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  await validarSlidesParaExportacao({
    slides: [params.slide],
    formatos: ORDEM_FORMATOS_INSTAGRAM,
    modoCarrossel: false,
    opcoes: params.opcoes,
  });

  const baseSlug =
    params.slide.template && params.slide.template !== 'aguardando'
      ? `sigap-${params.slide.template}`
      : params.slide.codigo.toLowerCase();

  const arquivosGerados: { nomeArquivo: string; blob: Blob }[] = [];
  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    verificarAbortado(params.opcoes?.signal);
    const item = await exportarFormatoJpgBlob({
      slide: params.slide,
      formato,
      opcoes: params.opcoes,
    });
    arquivosGerados.push(item);
  }

  if (arquivosGerados.length !== ORDEM_FORMATOS_INSTAGRAM.length) {
    throw new Error('Pacote ZIP incompleto: nem todos os formatos foram gerados.');
  }

  const zip = new JSZip();
  for (const arq of arquivosGerados) {
    zip.file(arq.nomeArquivo, arq.blob);
  }

  const conteudoTxt = montarArquivoTextosInstagramTxt(
    params.kit,
    params.legendasAtuais
  );
  zip.file(`${baseSlug}-textos.txt`, conteudoTxt);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    nomeArquivo: `${baseSlug}-posts-instagram.zip`,
  };
}

export async function gerarPacoteZipCarrosselSemanal(params: {
  slides: readonly SlidePostInstagram[];
  kit: KitTextosInstagram;
  opcoes?: OpcoesExportacaoInstagram;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const total = params.slides.length;
  await validarSlidesParaExportacao({
    slides: params.slides,
    formatos: ['feed'],
    modoCarrossel: true,
    opcoes: params.opcoes,
  });

  const arquivosGerados: { nomeArquivo: string; blob: Blob }[] = [];
  for (let i = 0; i < total; i += 1) {
    verificarAbortado(params.opcoes?.signal);
    const slide = params.slides[i];
    try {
      const { blob } = await exportarFormatoJpgBlob({
        slide,
        formato: 'feed',
        indiceSlide: i,
        totalSlides: total,
        opcoes: params.opcoes,
      });
      const num = String(i + 1).padStart(2, '0');
      const sufixo = slide.ehCapaResumo ? 'capa' : slide.codigo.toLowerCase();
      arquivosGerados.push({
        nomeArquivo: `carrossel-${num}-${sufixo}-1080x1350.jpg`,
        blob,
      });
    } catch (erro) {
      if (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') {
        throw erro;
      }
      const msg =
        erro instanceof Error ? erro.message : 'Falha ao renderizar slide.';
      throw new Error(`Slide ${i + 1} (${slide.codigo}): ${msg}`);
    }
  }

  if (arquivosGerados.length !== total) {
    throw new Error(
      `Pacote do carrossel incompleto (${arquivosGerados.length} de ${total} slides gerados).`
    );
  }

  const zip = new JSZip();
  for (const arq of arquivosGerados) {
    zip.file(arq.nomeArquivo, arq.blob);
  }

  zip.file(
    'resumo-semanal-textos.txt',
    montarArquivoTextosInstagramTxt(params.kit)
  );
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    nomeArquivo: 'sigap-resumo-semanal-instagram.zip',
  };
}

export function baixarBlobArquivo(blob: Blob, nomeArquivo: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
