import {
  CASARAO_LINEART_ALTURA,
  CASARAO_LINEART_LARGURA,
  ROTUNDA_LINEART_ALTURA,
  ROTUNDA_LINEART_LARGURA,
} from '../components/FachadasCampus';
import {
  FILETE_TRICOLOR_SIGAP,
  PALETA_SIGAP,
  TIPOGRAFIA_SIGAP,
  TOKENS_POST_INSTAGRAM_SIGAP,
} from '../config/identidadeVisual';
import { CAMPUS_NOME } from '../config/instituicao';
import {
  type PaletaLogoSigap,
  type VarianteLogoSigap,
  obterPaletaEstaticaMarcaSigap,
  resolverVarianteLogoPorTema,
} from '../config/marcaSigapVetores';
import type {
  FormatoArteInstagram,
  ModuloInfoPostInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
  TemplatePostInstagram,
} from '../types/sigap';
import { formatarDataBrSimples } from './instagramLogic';

export const VERSAO_CENA_POST_INSTAGRAM = '3.0.0' as const;

export interface DimensoesFormatoInstagram {
  readonly largura: number;
  readonly altura: number;
  readonly rotulo: string;
  readonly proporcao: string;
  readonly sufixoArquivo: string;
}

export const FORMATOS_INSTAGRAM_META: Record<
  FormatoArteInstagram,
  DimensoesFormatoInstagram
> = {
  feed: {
    largura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.retrato.largura,
    altura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.retrato.altura,
    rotulo: 'Feed retrato',
    proporcao: '4:5 · 1080×1350',
    sufixoArquivo: 'feed-4x5',
  },
  quadrado: {
    largura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.quadrado.largura,
    altura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.quadrado.altura,
    rotulo: 'Quadrado',
    proporcao: '1:1 · 1080×1080',
    sufixoArquivo: 'quadrado-1x1',
  },
  story: {
    largura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.story.largura,
    altura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.story.altura,
    rotulo: 'Story / Reels',
    proporcao: '9:16 · 1080×1920',
    sufixoArquivo: 'story-9x16',
  },
  paisagem: {
    largura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.paisagem.largura,
    altura: TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.paisagem.altura,
    rotulo: 'Paisagem',
    proporcao: '1,91:1 · 1080×566',
    sufixoArquivo: 'paisagem-1.91x1',
  },
};

export const ORDEM_FORMATOS_INSTAGRAM: readonly FormatoArteInstagram[] = [
  'feed',
  'quadrado',
  'story',
  'paisagem',
];

export const MENSAGEM_TEXTO_NAO_COUBE =
  'O texto não coube na arte. Edite o nome do objeto para encurtá-lo.';

export type MedidorTexto = (texto: string, fonteCss: string) => number;

export function criarMedidorTextoCanvas(ctx: CanvasRenderingContext2D): MedidorTexto {
  return (texto: string, fonteCss: string) => {
    ctx.font = fonteCss;
    return ctx.measureText(texto).width;
  };
}

export function estimarLarguraTextoSemCanvas(texto: string, fonteCss: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(fonteCss);
  const px = m ? Number(m[1]) : 24;
  const ehBold = /\b[78]00\b/.test(fonteCss);
  const fator = ehBold ? 0.56 : 0.51;
  let soma = 0;
  for (const ch of texto) {
    if (ch === ' ') soma += px * 0.28;
    else if (/[ilI1.,:;!|]/.test(ch)) soma += px * 0.26;
    else if (/[mwMW@]/.test(ch)) soma += px * 0.82;
    else if (/[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(ch)) soma += px * (ehBold ? 0.68 : 0.62);
    else soma += px * fator;
  }
  return soma;
}

export function quebrarLinhas(
  medir: MedidorTexto,
  fonteCss: string,
  texto: string,
  larguraMax: number,
  maxLinhas: number
): { linhas: string[]; truncado: boolean } {
  const palavras = (texto || '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return { linhas: [], truncado: false };
  const linhas: string[] = [];
  let atual = '';
  let truncado = false;

  for (let idx = 0; idx < palavras.length; idx += 1) {
    const palavra = palavras[idx];
    const candidato = atual ? `${atual} ${palavra}` : palavra;
    if (medir(candidato, fonteCss) <= larguraMax) {
      atual = candidato;
      continue;
    }
    if (atual) {
      linhas.push(atual);
      if (linhas.length >= maxLinhas) {
        const ultima = linhas[maxLinhas - 1];
        let cortada = ultima;
        while (cortada.length > 3 && medir(`${cortada}…`, fonteCss) > larguraMax) {
          cortada = cortada.slice(0, -1).trimEnd();
        }
        linhas[maxLinhas - 1] = `${cortada}…`;
        truncado = true;
        return { linhas, truncado };
      }
      atual = palavra;
    } else {
      let pedaco = palavra;
      while (pedaco.length > 3 && medir(`${pedaco}…`, fonteCss) > larguraMax) {
        pedaco = pedaco.slice(0, -1);
      }
      linhas.push(`${pedaco}…`);
      truncado = true;
      if (linhas.length >= maxLinhas) return { linhas, truncado };
      atual = '';
    }
  }
  if (atual && linhas.length < maxLinhas) {
    linhas.push(atual);
  }
  return { linhas, truncado };
}

export function deveExibirFotoNoSlide(slide: SlidePostInstagram): boolean {
  return Boolean(
    !slide.documentoPessoal &&
      !slide.ehCapaResumo &&
      (slide.template || 'aguardando') === 'aguardando' &&
      slide.fotoUrl
  );
}

export function obterLogoCampusSrcPorTema(tema: TemaArteInstagram): string {
  return tema === 'claro'
    ? '/assets/logos/logo-campus-color.png'
    : '/assets/logos/logo-campus-negativa.png';
}

export function obterModulosSlide(slide: SlidePostInstagram): ModuloInfoPostInstagram[] {
  if (slide.modulosInfo && slide.modulosInfo.length > 0) {
    return slide.modulosInfo;
  }
  if (slide.ehCapaResumo) {
    return [
      { rotulo: 'Itens no resumo', valor: `${slide.totalItensResumo ?? 0} objeto(s)` },
      { rotulo: 'Mais de 60 dias', valor: `${slide.qtdMais60Dias ?? 0} prioritário(s)` },
      { rotulo: 'Retirada', valor: 'Sala D3 · SEAC' },
    ];
  }
  return [
    { rotulo: 'Localização', valor: slide.local },
    { rotulo: 'Turno', valor: slide.turno },
    { rotulo: 'Data', valor: formatarDataBrSimples(slide.dataAchado) },
  ];
}

export function resolverSeloTextoPost(slide: SlidePostInstagram): string {
  if (slide.seloTexto) return slide.seloTexto;
  if (slide.ehCapaResumo) return 'RESUMO SEMANAL DO ACERVO';
  switch (slide.template) {
    case 'devolvido':
      return 'OBJETO DEVOLVIDO';
    case 'novos_cadastrados':
      return 'NOVOS REGISTROS NO ACERVO';
    case 'aviso':
      return 'COMUNICADO OFICIAL';
    case 'retirada':
      return 'GUIA DE RETIRADA';
    case 'campanha':
      return 'CAMPANHA SIGAP';
    case 'orientacoes':
      return 'COMO USAR O SIGAP';
    default:
      return 'AGUARDANDO DONO';
  }
}

export interface RetanguloCena {
  readonly x: number;
  readonly y: number;
  readonly largura: number;
  readonly altura: number;
}

export interface RecorteCoverCena {
  readonly sx: number;
  readonly sy: number;
  readonly sw: number;
  readonly sh: number;
}

export interface LinhaTextoPosicionadaCena {
  readonly texto: string;
  readonly x: number;
  readonly y: number;
}

export interface LinhaListaResumoCena extends RetanguloCena {
  readonly raio: number;
  readonly fundo: string;
  readonly borda: string;
  readonly larguraBorda: number;
  readonly codigo: string;
  readonly codigoX: number;
  readonly codigoY: number;
  readonly codigoFonteCss: string;
  readonly codigoCor: string;
  readonly nome: string;
  readonly nomeX: number;
  readonly nomeY: number;
  readonly nomeFonteCss: string;
  readonly nomeCor: string;
  readonly meta: string;
  readonly metaX: number;
  readonly metaY: number;
  readonly metaFonteCss: string;
  readonly metaCor: string;
}

export interface ItemModuloInlineCena {
  readonly rotulo: string;
  readonly rotuloX: number;
  readonly rotuloY: number;
  readonly rotuloFonteCss: string;
  readonly rotuloCor: string;
  readonly valorLinhas: readonly LinhaTextoPosicionadaCena[];
  readonly valorFonteCss: string;
  readonly valorCor: string;
}

export interface CelulaModuloGradeCena extends RetanguloCena {
  readonly raio: number;
  readonly fundo: string;
  readonly borda: string;
  readonly larguraBorda: number;
  readonly barraAcento: RetanguloCena & { readonly cor: string };
  readonly rotulo: string;
  readonly rotuloX: number;
  readonly rotuloY: number;
  readonly rotuloFonteCss: string;
  readonly rotuloCor: string;
  readonly valorLinhas: readonly LinhaTextoPosicionadaCena[];
  readonly valorLinhaH: number;
  readonly valorFonteCss: string;
  readonly valorCor: string;
}

export interface CenaPostInstagram {
  readonly versaoMotor: typeof VERSAO_CENA_POST_INSTAGRAM;
  readonly formato: FormatoArteInstagram;
  readonly largura: number;
  readonly altura: number;
  readonly ehPaisagem: boolean;
  readonly ehDoisColunas: boolean;
  readonly template: TemplatePostInstagram;
  readonly tema: TemaArteInstagram;
  readonly paletaMarca: Readonly<PaletaLogoSigap>;
  readonly zonaSegura: {
    readonly topo: number;
    readonly base: number;
    readonly lateral: number;
  };
  readonly areaUtil: RetanguloCena;
  readonly fundo: {
    readonly anguloGraus: number;
    readonly corSolidaFallback: string;
    readonly paradas: readonly { readonly offset: number; readonly cor: string }[];
  };
  readonly fileteTricolor: {
    readonly altura: number;
    readonly segmentos: readonly {
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
      readonly cor: string;
      readonly percentual: string;
    }[];
  };
  readonly substrato: {
    readonly grade: {
      readonly passo: number;
      readonly larguraLinha: number;
      readonly cor: string;
      readonly opacidade: number;
    };
    readonly arcos: {
      readonly ativo: boolean;
      readonly cx: number;
      readonly cy: number;
      readonly cor: string;
      readonly opacidade: number;
      readonly aneis: readonly {
        readonly raio: number;
        readonly larguraLinha: number;
        readonly tracejado?: readonly number[];
      }[];
    };
    readonly cruzetas: {
      readonly cor: string;
      readonly opacidade: number;
      readonly larguraLinha: number;
      readonly tamanhoBraco: number;
      readonly pontos: readonly { readonly x: number; readonly y: number }[];
    };
    readonly fachadas: null | {
      readonly faixaLimites: RetanguloCena;
      readonly corTraco: string;
      readonly corMarco: string;
      readonly opacidadeGrupo: number;
      readonly casarao: {
        readonly x: number;
        readonly y: number;
        readonly escala: number;
        readonly viewBoxLargura: number;
        readonly viewBoxAltura: number;
      };
      readonly rotunda: {
        readonly x: number;
        readonly y: number;
        readonly escala: number;
        readonly viewBoxLargura: number;
        readonly viewBoxAltura: number;
      };
      readonly trilhos: {
        readonly x1: number;
        readonly x2: number;
        readonly yPrimario: number;
        readonly larguraPrimario: number;
        readonly subX1: number;
        readonly subX2: number;
        readonly ySecundario: number;
        readonly larguraSecundario: number;
        readonly marcoCx: number;
        readonly marcoCy: number;
        readonly marcoRaio: number;
      };
      readonly assinaturaEditorial: null | {
        readonly texto: string;
        readonly x: number;
        readonly y: number;
        readonly tamanhoPx: number;
        readonly fonteCss: string;
        readonly cor: string;
      };
    };
  };
  readonly cabecalho: {
    readonly emblema: {
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
      readonly variante: VarianteLogoSigap;
      readonly simplificado: boolean;
    };
    readonly marcaTexto: {
      readonly texto: 'SIGAP';
      readonly x: number;
      readonly y: number;
      readonly tamanhoPx: number;
      readonly fonteCss: string;
      readonly cor: string;
    };
    readonly divisor: RetanguloCena & { readonly cor: string };
    readonly subtitulo: {
      readonly x: number;
      readonly yInicio: number;
      readonly alturaLinha: number;
      readonly tamanhoPx: number;
      readonly fonteCss: string;
      readonly cor: string;
      readonly linhas: readonly string[];
    };
    readonly logoCampus: {
      readonly ativo: boolean;
      readonly noRodape: boolean;
      readonly src: string;
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
    };
    readonly divisorTrilho: {
      readonly tipo: 'ferroviario' | 'simples';
      readonly y: number;
      readonly xInicio: number;
      readonly xFim: number;
      readonly larguraLinha: number;
      readonly corLinha: string;
      readonly corMarco: string;
      readonly marcoCx: number;
      readonly marcoRaio: number;
      readonly janelaCentroX1: number;
      readonly janelaCentroX2: number;
      readonly rotulo: string;
      readonly rotuloX: number;
      readonly rotuloY: number;
      readonly rotuloFonteCss: string;
      readonly rotuloCor: string;
    };
    readonly bottomY: number;
    readonly trilhoCabH: number;
    readonly divX: number;
    readonly subX: number;
    readonly divH: number;
  };
  readonly miolo: {
    readonly topY: number;
    readonly bottomY: number;
    readonly alturaDisponivel: number;
    readonly inicioY: number;
    readonly seloSuperior: RetanguloCena & {
      readonly raio: number;
      readonly fundo: string;
      readonly borda: string;
      readonly larguraBorda: number;
      readonly ehDevolvido: boolean;
      readonly corIcone: string;
      readonly corTexto: string;
      readonly texto: string;
      readonly fonteCss: string;
      readonly textoX: number;
      readonly textoY: number;
      readonly marcador: {
        readonly x: number;
        readonly y: number;
        readonly tamanho: number;
        readonly raio: number;
      };
    };
    readonly indicadorLateral: {
      readonly ativo: boolean;
      readonly texto: string;
      readonly x: number;
      readonly y: number;
      readonly fonteCss: string;
      readonly cor: string;
    };
    readonly gapSeloCard: number;
    readonly cartao: RetanguloCena & {
      readonly raio: number;
      readonly fundo: string;
      readonly bordaCor: string | null;
      readonly bordaLargura: number;
      readonly sombraCor: string;
      readonly sombraBlur: number;
      readonly sombraOffsetY: number;
      readonly padX: number;
      readonly padY: number;
      readonly barraTopo: {
        readonly y: number;
        readonly altura: number;
        readonly larguraPrincipal: number;
        readonly larguraAcento: number;
        readonly corPrincipal: string;
        readonly corAcento: string;
      };
    };
    readonly foto: {
      readonly ativo: boolean;
      readonly obrigatoria: boolean;
      readonly fonteUrl: string | null;
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
      readonly raio: number;
      readonly fundoNeutro: string;
      readonly bordaCor: string;
      readonly bordaLargura: number;
      readonly modo: 'topo' | 'coluna_esquerda' | 'coluna_direita';
      readonly larguraColuna: number;
      readonly gapColuna: number;
      readonly alturaTopo: number;
      readonly recorteCover: RecorteCoverCena | null;
    };
    readonly painelAlternativo: null | {
      readonly modo: 'faixa_interna' | 'painel_lateral';
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
      readonly raio: number;
      readonly fundo: string;
      readonly bordaCor: string;
      readonly bordaLargura: number;
      readonly corAcento: string;
      readonly corSecundaria: string;
      readonly corTraco: string;
      readonly corTexto: string;
      readonly corSubtexto: string;
      readonly desenhoRotunda: boolean;
      readonly coordenadaTexto: string;
      readonly tituloSelo: string;
      readonly subtituloTexto: string;
      readonly editorialTexto: string | null;
      readonly editorialFonteCss: string;
      readonly monoFonteCss: string;
      readonly seloFonteCss: string;
      readonly subtituloFonteCss: string;
    };
    readonly codigoPlaca: RetanguloCena & {
      readonly raio: number;
      readonly fundo: string;
      readonly borda: string;
      readonly larguraBorda: number;
      readonly corMarco: string;
      readonly marcoCx: number;
      readonly marcoCy: number;
      readonly marcoRaio: number;
      readonly texto: string;
      readonly textoX: number;
      readonly textoY: number;
      readonly fonteCss: string;
      readonly corTexto: string;
      readonly subtitulo: {
        readonly ativo: boolean;
        readonly texto: string;
        readonly x: number;
        readonly y: number;
        readonly fonteCss: string;
        readonly cor: string;
      };
    };
    readonly titulo: {
      readonly x: number;
      readonly y: number;
      readonly larguraMax: number;
      readonly tamanhoPx: number;
      readonly alturaLinha: number;
      readonly fonteCss: string;
      readonly cor: string;
      readonly linhas: readonly string[];
      readonly truncado: boolean;
    };
    readonly descricao: {
      readonly ativo: boolean;
      readonly x: number;
      readonly y: number;
      readonly larguraMax: number;
      readonly tamanhoPx: number;
      readonly alturaLinha: number;
      readonly fonteCss: string;
      readonly cor: string;
      readonly linhas: readonly string[];
      readonly truncado: boolean;
    };
    readonly listaNovos: {
      readonly ativo: boolean;
      readonly x: number;
      readonly y: number;
      readonly larguraMax: number;
      readonly rowH: number;
      readonly blocoH: number;
      readonly itens: readonly LinhaListaResumoCena[];
    };
    readonly modulos: {
      readonly modo: 'paisagem_inline' | 'lista_duas_colunas' | 'grade_colunas';
      readonly x: number;
      readonly y: number;
      readonly larguraMax: number;
      readonly blocoH: number;
      readonly fontSize: number;
      readonly labelSize: number;
      readonly lineH: number;
      readonly divisorTracejado: null | {
        readonly x1: number;
        readonly x2: number;
        readonly y: number;
        readonly cor: string;
      };
      readonly paisagemItens: readonly ItemModuloInlineCena[];
      readonly listaColunaItens: readonly ItemModuloInlineCena[];
      readonly celulas: readonly CelulaModuloGradeCena[];
      readonly origemBruta: readonly ModuloInfoPostInstagram[];
    };
  };
  readonly rodape: {
    readonly topY: number;
    readonly padTop: number;
    readonly divisor: {
      readonly ativo: boolean;
      readonly y: number;
      readonly x1: number;
      readonly x2: number;
      readonly cor: string;
      readonly larguraLinha: number;
      readonly acento: RetanguloCena & { readonly cor: string };
    };
    readonly chamada: {
      readonly texto: string;
      readonly linhas: readonly LinhaTextoPosicionadaCena[];
      readonly x: number;
      readonly y: number;
      readonly tamanhoPx: number;
      readonly alturaLinha: number;
      readonly fonteCss: string;
      readonly cor: string;
    };
    readonly detalhe: {
      readonly ativo: boolean;
      readonly texto: string;
      readonly x: number;
      readonly y: number;
      readonly tamanhoPx: number;
      readonly alturaLinha: number;
      readonly fonteCss: string;
      readonly cor: string;
    };
    readonly bio: {
      readonly ativo: boolean;
      readonly texto: string;
      readonly x: number;
      readonly y: number;
      readonly tamanhoPx: number;
      readonly alturaLinha: number;
      readonly fonteCss: string;
      readonly cor: string;
    };
    readonly logoCampus: {
      readonly ativo: boolean;
      readonly src: string;
      readonly x: number;
      readonly y: number;
      readonly largura: number;
      readonly altura: number;
    };
  };
  readonly metricasFit: {
    readonly cabe: boolean;
    readonly transbordou: boolean;
    readonly compacto: boolean;
    readonly clamp3: boolean;
    readonly ocultarDesc: boolean;
    readonly ocultarBioRodape: boolean;
    readonly moverLogoParaRodape: boolean;
    readonly tituloFontPx: number;
    readonly cardNeededH: number;
    readonly cardMaxH: number;
    readonly cardH: number;
    readonly midH: number;
    readonly gapCabMiolo: number;
    readonly gapMioloRodape: number;
    readonly textoAreaW: number;
    readonly gapCod: number;
    readonly gapDesc: number;
    readonly gapMeta: number;
  };
}

export interface ParametrosResolverCenaPost {
  readonly slide: SlidePostInstagram;
  readonly formato: FormatoArteInstagram;
  readonly medirTexto?: MedidorTexto;
  readonly temFoto?: boolean;
  readonly fotoDimensoes?: { readonly largura: number; readonly altura: number } | null;
  readonly logoCampusDimensoes?: { readonly largura: number; readonly altura: number } | null;
  readonly indiceSlide?: number;
  readonly totalSlides?: number;
}

export function calcularRecorteCover(
  origemLargura: number,
  origemAltura: number,
  destinoLargura: number,
  destinoAltura: number
): RecorteCoverCena {
  const imgW = Math.max(1, origemLargura);
  const imgH = Math.max(1, origemAltura);
  const imgRatio = imgW / imgH;
  const boxRatio = Math.max(1, destinoLargura) / Math.max(1, destinoAltura);

  let sx = 0;
  let sy = 0;
  let sw = imgW;
  let sh = imgH;

  if (imgRatio > boxRatio) {
    sw = imgH * boxRatio;
    sx = (imgW - sw) / 2;
  } else {
    sh = imgW / boxRatio;
    sy = (imgH - sh) / 2;
  }

  return { sx, sy, sw, sh };
}

function obterZonaSeguraPorFormato(formato: FormatoArteInstagram) {
  switch (formato) {
    case 'story':
      return TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story;
    case 'quadrado':
      return TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.quadrado;
    case 'paisagem':
      return TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.paisagem;
    default:
      return TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.retrato;
  }
}

export function resolverCenaPostInstagram(
  params: ParametrosResolverCenaPost
): CenaPostInstagram {
  const medirTexto = params.medirTexto ?? estimarLarguraTextoSemCanvas;
  const { slide, formato, logoCampusDimensoes, fotoDimensoes, indiceSlide, totalSlides } =
    params;

  const temFoto =
    typeof params.temFoto === 'boolean' ? params.temFoto : deveExibirFotoNoSlide(slide);
  const spec = FORMATOS_INSTAGRAM_META[formato];
  const W = spec.largura;
  const H = spec.altura;
  const ehPaisagem = formato === 'paisagem';
  const templateAtivo: TemplatePostInstagram = slide.template || 'aguardando';
  const temaAtivo: TemaArteInstagram = slide.tema || 'escuro';
  const ehClaro = temaAtivo === 'claro';
  const ehDevolvido = templateAtivo === 'devolvido';

  const varianteMarca = resolverVarianteLogoPorTema(temaAtivo);
  const paletaMarca = obterPaletaEstaticaMarcaSigap(varianteMarca);
  const supClara = TOKENS_POST_INSTAGRAM_SIGAP.superficies.claro;
  const supEscura = TOKENS_POST_INSTAGRAM_SIGAP.superficies.escuro;

  const zonaToken = obterZonaSeguraPorFormato(formato);
  const padX = zonaToken.lateralPx;
  const padTop = zonaToken.topoPx;
  const padBottom = zonaToken.basePx;
  const areaW = W - padX * 2;
  const fileteH = ehPaisagem ? 10 : 14;

  // Filete tricolor oficial v4.0.0 (78% #2E8B3C · 12% #D9D3BD · 10% #C52B40)
  let fileteCursorX = 0;
  const fileteSegmentos = FILETE_TRICOLOR_SIGAP.map((seg, idx) => {
    const larguraSeg =
      idx === FILETE_TRICOLOR_SIGAP.length - 1
        ? W - fileteCursorX
        : Math.round(W * seg.proporcao);
    const bloco = {
      x: fileteCursorX,
      y: 0,
      largura: larguraSeg,
      altura: fileteH,
      cor: seg.cor,
      percentual: seg.percentual,
    };
    fileteCursorX += larguraSeg;
    return bloco;
  });

  // Bloco 1: Cabeçalho institucional adaptado por formato
  const emblemaW = ehPaisagem ? 44 : formato === 'quadrado' ? 54 : 64;
  const emblemaH = Math.round((emblemaW * 112) / 120);
  const gapEmblemaNome = ehPaisagem ? 10 : formato === 'quadrado' ? 12 : 14;
  const logoSize = ehPaisagem ? 38 : formato === 'quadrado' ? 46 : 56;
  const logoFonteCss = `800 ${logoSize}px ${TIPOGRAFIA_SIGAP.marca.stack}`;
  const logoW = medirTexto('SIGAP', logoFonteCss);
  const gapLogoDiv = ehPaisagem ? 14 : 18;
  const divX = padX + emblemaW + gapEmblemaNome + logoW + gapLogoDiv;
  const subX = divX + 18;

  const subFontSize = 22;
  const subLineH = ehPaisagem ? 25 : formato === 'quadrado' ? 26 : 28;
  const maxLogoCabW = Math.floor(areaW * 0.28);
  let cabLogoW = 0;
  let cabLogoH = 0;
  if (logoCampusDimensoes && logoCampusDimensoes.largura > 0 && logoCampusDimensoes.altura > 0) {
    const hAlvo = ehPaisagem ? 36 : formato === 'quadrado' ? 42 : 48;
    cabLogoH = hAlvo;
    cabLogoW = Math.round(
      (logoCampusDimensoes.largura / logoCampusDimensoes.altura) * cabLogoH
    );
    if (cabLogoW > maxLogoCabW) {
      cabLogoW = maxLogoCabW;
      cabLogoH = Math.round(
        (logoCampusDimensoes.altura / logoCampusDimensoes.largura) * cabLogoW
      );
    }
  }

  const subFonteCss = `500 ${subFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  const subMaxWComLogo = Math.max(
    100,
    W - padX - subX - (cabLogoW > 0 ? cabLogoW + 18 : 0)
  );
  const subMaxWSemLogo = Math.max(100, W - padX - subX);

  const linhasSubCampusComLogo = quebrarLinhas(
    medirTexto,
    subFonteCss,
    CAMPUS_NOME,
    subMaxWComLogo,
    6
  ).linhas;

  const moverLogoParaRodape =
    Boolean(logoCampusDimensoes && logoCampusDimensoes.largura > 0) &&
    (linhasSubCampusComLogo.length > 2 ||
      ((formato === 'quadrado' || ehPaisagem) && linhasSubCampusComLogo.length > 1));

  const subMaxW = moverLogoParaRodape ? subMaxWSemLogo : subMaxWComLogo;
  const linhasSubCampus = quebrarLinhas(
    medirTexto,
    subFonteCss,
    CAMPUS_NOME,
    subMaxW,
    3
  ).linhas;
  const linhasSubtitulo = ['Achados & Perdidos', ...linhasSubCampus];
  const subBlocoH = linhasSubtitulo.length * subLineH;
  const divH = Math.max(ehPaisagem ? 38 : formato === 'quadrado' ? 44 : 48, subBlocoH - 4);
  const cabContentH = Math.max(
    emblemaH,
    logoSize,
    subBlocoH,
    moverLogoParaRodape ? 0 : cabLogoH
  );
  const cabPadBottom = ehPaisagem ? 8 : formato === 'quadrado' ? 12 : 18;
  const trilhoCabH = ehPaisagem ? 0 : formato === 'quadrado' ? 14 : 18;
  const cabBottomY = padTop + cabContentH + cabPadBottom + trilhoCabH;
  const logoCampusSrc = obterLogoCampusSrcPorTema(temaAtivo);

  const temLista = Boolean(
    slide.itensListaResumo && slide.itensListaResumo.length > 0
  );
  const ehListaPaisagemColunas = temLista && ehPaisagem;
  const usaPainelAltDisponivel = !temFoto && !temLista;

  const tituloTexto = slide.ehCapaResumo
    ? slide.nome
    : slide.documentoPessoal
      ? templateAtivo === 'devolvido'
        ? 'Documento pessoal restituído'
        : 'Documento pessoal'
      : slide.nome;

  // Descrição preservada inclusive em paisagem sem foto (oculta apenas se foto ativa no template aguardando ou sigilo LGPD)
  const descOriginal =
    ehListaPaisagemColunas
      ? ''
      : slide.ehCapaResumo || templateAtivo !== 'aguardando'
        ? (slide.descricao || '').trim()
        : slide.documentoPessoal || temFoto
          ? ''
          : (slide.descricao || '').trim();

  const tituloInicial = slide.ehCapaResumo
    ? 54
    : temLista
      ? ehPaisagem
        ? 40
        : formato === 'story'
          ? 52
          : 44
      : formato === 'story'
        ? temFoto
          ? 54
          : 60
        : formato === 'quadrado'
          ? temFoto
            ? 44
            : 52
          : ehPaisagem
            ? 42
            : temFoto
              ? 48
              : 54;

  const tituloMin = 40;
  const modulos = obterModulosSlide(slide);
  const ehDoisColunas =
    (temFoto && (formato === 'quadrado' || ehPaisagem)) ||
    (usaPainelAltDisponivel && ehPaisagem);
  const rodChamadaBruta = slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.';
  const rodDetalheBruto =
    slide.rodapeDetalhe || 'Retire na Sala D3 (SEAC) · seg–sex, 07h30–21h00';
  const rodBioBruta = 'Acervo completo: link na bio';

  // Reserva da faixa patrimonial dedicada (fora do cartão e fora do rodapé, sem colisão)
  const faixaPatrimonialSpec = ehPaisagem
    ? { ativa: false, altura: 0, gapAcima: 0, gapAbaixo: 0, escalaCasarao: 0, escalaRotunda: 0, fontEditorial: 0 }
    : formato === 'story'
      ? { ativa: true, altura: 128, gapAcima: 24, gapAbaixo: 22, escalaCasarao: 1.12, escalaRotunda: 1.12, fontEditorial: 24 }
      : formato === 'quadrado'
        ? { ativa: true, altura: 76, gapAcima: 18, gapAbaixo: 14, escalaCasarao: 0.76, escalaRotunda: 0.78, fontEditorial: 18 }
        : { ativa: true, altura: 102, gapAcima: 24, gapAbaixo: 20, escalaCasarao: 0.96, escalaRotunda: 0.98, fontEditorial: 22 };

  function tentarComRodape(ocultarBioRodape: boolean) {
    const rodPadTop = ehPaisagem ? 8 : formato === 'quadrado' ? 14 : 18;
    const rodTituloFont = ehPaisagem ? 20 : formato === 'story' ? 30 : formato === 'quadrado' ? 24 : 26;
    const rodSubFont = ehPaisagem ? 18 : formato === 'story' ? 25 : formato === 'quadrado' ? 20 : 22;
    const rodTituloH = Math.round(rodTituloFont * 1.2);
    const rodSubLineH = Math.round(rodSubFont * 1.3);

    let rodLogoW = 0;
    let rodLogoH = 0;
    if (
      moverLogoParaRodape &&
      logoCampusDimensoes &&
      logoCampusDimensoes.largura > 0 &&
      logoCampusDimensoes.altura > 0
    ) {
      rodLogoH = ehPaisagem ? 30 : formato === 'quadrado' ? 40 : 44;
      rodLogoW = Math.round(
        (logoCampusDimensoes.largura / logoCampusDimensoes.altura) * rodLogoH
      );
      const maxRodLogoW = Math.floor(areaW * 0.28);
      if (rodLogoW > maxRodLogoW) {
        rodLogoW = maxRodLogoW;
        rodLogoH = Math.round(
          (logoCampusDimensoes.altura / logoCampusDimensoes.largura) * rodLogoW
        );
      }
    }

    const rodTextoMaxW = Math.max(160, areaW - (rodLogoW > 0 ? rodLogoW + 18 : 0));
    const rodChamadaFonteCss = `800 ${rodTituloFont}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    const rodSubFonteCssCalc = `500 ${rodSubFont}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    const rodChamadaLinhasTxt = quebrarLinhas(
      medirTexto,
      rodChamadaFonteCss,
      rodChamadaBruta,
      rodTextoMaxW,
      ehPaisagem ? 1 : 2
    ).linhas;

    const rodChamadaW =
      rodChamadaLinhasTxt.length === 1
        ? medirTexto(rodChamadaLinhasTxt[0], rodChamadaFonteCss)
        : rodTextoMaxW;
    const rodDetalheW = medirTexto(rodDetalheBruto, rodSubFonteCssCalc);
    const paisagemRodapeEmLinha =
      ehPaisagem &&
      rodChamadaLinhasTxt.length === 1 &&
      rodChamadaW + 24 + rodDetalheW <= rodTextoMaxW;

    const numChamadaLinhas = Math.max(1, rodChamadaLinhasTxt.length);
    const numSubLinhas = ehPaisagem
      ? paisagemRodapeEmLinha
        ? 0
        : 1
      : ocultarBioRodape
        ? 1
        : 2;
    const rodTextosH =
      numChamadaLinhas * rodTituloH +
      numSubLinhas * rodSubLineH +
      (numSubLinhas > 0 ? 4 : 0);

    const rodContentH = Math.max(rodTextosH, rodLogoH);
    const rodTopY = H - padBottom - rodContentH - rodPadTop;

    const gapBlocos = 28;
    const midTop = cabBottomY + gapBlocos;
    const reservaFaixa = faixaPatrimonialSpec.ativa
      ? faixaPatrimonialSpec.gapAcima + faixaPatrimonialSpec.altura + faixaPatrimonialSpec.gapAbaixo
      : gapBlocos;
    const midBottom = rodTopY - reservaFaixa;
    const midH = Math.max(80, midBottom - midTop);

    const seloH = ehPaisagem ? 34 : formato === 'quadrado' ? 42 : 46;
    const fotoColLargura = ehPaisagem ? 314 : 356;
    const painelColLargura = 296;
    const colGap = ehPaisagem ? 24 : 28;

    function medirEstado(opts: {
      tituloFont: number;
      compacto: boolean;
      clamp3: boolean;
      ocultarDesc: boolean;
      ocultarPainelAlt: boolean;
    }) {
      const gapSeloCard = opts.compacto
        ? ehPaisagem
          ? 8
          : 14
        : ehPaisagem
          ? 10
          : formato === 'quadrado'
            ? 16
            : 18;
      const cardMaxH = Math.max(40, midH - seloH - gapSeloCard);
      const cardPadX = opts.compacto
        ? ehPaisagem
          ? 20
          : 28
        : ehPaisagem
          ? 26
          : formato === 'quadrado'
            ? 34
            : 40;
      const ehStorySemFotoLista = formato === 'story' && !temFoto && !temLista;
      const cardPadY = opts.compacto
        ? ehPaisagem
          ? 12
          : 18
        : ehPaisagem
          ? 16
          : ehStorySemFotoLista
            ? 34
            : formato === 'quadrado'
              ? 26
              : 30;
      const painelAltAtivo = usaPainelAltDisponivel && !opts.ocultarPainelAlt;
      const ehDoisColunasEfetivo =
        (temFoto && (formato === 'quadrado' || ehPaisagem)) ||
        (painelAltAtivo && ehPaisagem);
      const larguraColunaDir = temFoto ? fotoColLargura : painelColLargura;

      const colListaEsqW = 356;
      const colListaGap = 24;
      const listaAreaW = ehListaPaisagemColunas
        ? Math.max(260, areaW - cardPadX * 2 - colListaEsqW - colListaGap)
        : areaW - cardPadX * 2;
      const textoAreaW = ehDoisColunasEfetivo
        ? areaW - cardPadX * 2 - larguraColunaDir - colGap
        : ehListaPaisagemColunas
          ? colListaEsqW
          : areaW - cardPadX * 2;

      const tituloLineH = Math.round(opts.tituloFont * (opts.compacto ? 1.05 : 1.12));
      const tituloFonteCss = `800 ${opts.tituloFont}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
      const maxLinhasTitulo = opts.clamp3 ? 3 : 20;
      const resTitulo = quebrarLinhas(
        medirTexto,
        tituloFonteCss,
        tituloTexto,
        textoAreaW,
        maxLinhasTitulo
      );

      const descFontSize = opts.compacto
        ? formato === 'story'
          ? 26
          : ehPaisagem
            ? 20
            : 23
        : formato === 'story'
          ? ehStorySemFotoLista
            ? 30
            : 28
          : ehPaisagem
            ? 22
            : 25;
      const descLineH = Math.round(descFontSize * (opts.compacto ? 1.22 : 1.34));
      const descAtiva = opts.ocultarDesc ? '' : descOriginal;
      const descFonteCss = `400 ${descFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const resDesc = descAtiva
        ? quebrarLinhas(
            medirTexto,
            descFonteCss,
            descAtiva,
            textoAreaW,
            ehPaisagem ? 2 : 3
          )
        : { linhas: [], truncado: false };

      const codigoH = opts.compacto ? (ehPaisagem ? 30 : 38) : ehPaisagem ? 34 : 44;
      const gapCod = opts.compacto
        ? ehPaisagem
          ? 6
          : 10
        : ehPaisagem
          ? 8
          : ehStorySemFotoLista
            ? 16
            : 14;
      const gapDesc = opts.compacto
        ? ehPaisagem
          ? 4
          : 8
        : ehPaisagem
          ? 6
          : ehStorySemFotoLista
            ? 14
            : 12;
      const gapMeta = opts.compacto
        ? ehPaisagem
          ? 6
          : 10
        : ehPaisagem
          ? 8
          : ehStorySemFotoLista
            ? 18
            : 14;

      const listaRows = temLista ? Math.min(4, slide.itensListaResumo?.length || 0) : 0;
      const listaRowH = ehListaPaisagemColunas
        ? opts.compacto
          ? 56
          : 64
        : opts.compacto
          ? 50
          : formato === 'story'
            ? 64
            : 58;
      const listaBlocoH =
        listaRows > 0
          ? ehListaPaisagemColunas
            ? listaRows * listaRowH - 6
            : listaRows * listaRowH + (opts.compacto ? 10 : 14)
          : 0;

      const metaFontSize = opts.compacto
        ? ehPaisagem
          ? 19
          : 22
        : ehPaisagem
          ? 21
          : formato === 'story'
            ? ehStorySemFotoLista
              ? 27
              : 25
            : 23;
      const metaLabelSize = opts.compacto ? 16 : ehStorySemFotoLista ? 19 : 18;
      const metaLineH = opts.compacto ? (ehPaisagem ? 25 : 28) : ehPaisagem ? 28 : 32;
      const metaRotFonteCss = `600 ${metaLabelSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const metaRotUpperFonteCss = `700 ${metaLabelSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const metaValFonteCss = `700 ${metaFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;

      let metaBlocoH = 0;
      let modoModulos: 'paisagem_inline' | 'lista_duas_colunas' | 'grade_colunas' =
        'grade_colunas';
      let valorLinhaHGrade = Math.round(metaFontSize * 1.22);

      const celulasPreCalculadas: {
        rotuloUpper: string;
        valorLinhas: string[];
        corBarra: string;
      }[] = [];

      const paisagemPreCalculado: {
        rotulo: string;
        wRot: number;
        relX: number;
        relY: number;
        valorLinhas: { texto: string; relX: number; relY: number }[];
      }[] = [];

      const listaColPreCalculada: {
        rotulo: string;
        wRot: number;
        relY: number;
        valorLinhas: { texto: string; relX: number; relY: number }[];
      }[] = [];

      if (ehPaisagem) {
        modoModulos = 'paisagem_inline';
        let curX = 0;
        let curY = 4;
        let linhasUsadas = 0;
        for (const m of modulos) {
          const rot = `${m.rotulo}:`;
          const wRot = medirTexto(rot, metaRotFonteCss);
          const wVal = medirTexto(m.valor, metaValFonteCss);
          const espDisp = Math.max(40, textoAreaW - wRot - 8);
          if (wRot + 8 + wVal > textoAreaW) {
            if (curX > 0) {
              curY += metaLineH;
              linhasUsadas += 1;
              curX = 0;
            }
            const wrapped = quebrarLinhas(
              medirTexto,
              metaValFonteCss,
              m.valor,
              espDisp,
              10
            ).linhas;
            const linhasEfetivas = wrapped.length > 0 ? wrapped : [m.valor];
            paisagemPreCalculado.push({
              rotulo: rot,
              wRot,
              relX: curX,
              relY: curY,
              valorLinhas: linhasEfetivas.map((ln, idx) => ({
                texto: ln,
                relX: curX + wRot + 8,
                relY: curY + idx * metaLineH,
              })),
            });
            curY += linhasEfetivas.length * metaLineH;
            linhasUsadas += linhasEfetivas.length;
            curX = 0;
          } else {
            if (linhasUsadas === 0 && curX === 0) {
              linhasUsadas = 0;
            }
            if (curX + wRot + 8 + wVal > textoAreaW && curX > 0) {
              curY += metaLineH;
              linhasUsadas += 1;
              curX = 0;
            }
            paisagemPreCalculado.push({
              rotulo: rot,
              wRot,
              relX: curX,
              relY: curY,
              valorLinhas: [
                {
                  texto: m.valor,
                  relX: curX + wRot + 8,
                  relY: curY,
                },
              ],
            });
            curX += wRot + 8 + wVal + 18;
          }
        }
        const totalRows = Math.max(1, curX > 0 ? linhasUsadas + 1 : linhasUsadas);
        metaBlocoH = 4 + totalRows * metaLineH;
      } else if (ehDoisColunasEfetivo) {
        modoModulos = 'lista_duas_colunas';
        let totalH = 0;
        let relY = 12;
        for (const m of modulos) {
          const rot = `${m.rotulo}:`;
          const wRot = medirTexto(rot, metaRotFonteCss);
          const esp = Math.max(60, textoAreaW - wRot - 12);
          const linhasRaw = quebrarLinhas(
            medirTexto,
            metaValFonteCss,
            m.valor,
            esp,
            8
          ).linhas;
          const linhasEfetivas = linhasRaw.length > 0 ? linhasRaw : [m.valor];
          listaColPreCalculada.push({
            rotulo: rot,
            wRot,
            relY,
            valorLinhas: linhasEfetivas.map((ln, idx) => ({
              texto: ln,
              relX: wRot + 12,
              relY: relY + idx * metaLineH,
            })),
          });
          relY += linhasEfetivas.length * metaLineH;
          totalH += linhasEfetivas.length * metaLineH;
        }
        metaBlocoH = 12 + totalH;
      } else {
        modoModulos = 'grade_colunas';
        const cols = Math.min(3, Math.max(1, modulos.length));
        const colGapMeta = 12;
        const cellW = Math.floor((textoAreaW - colGapMeta * (cols - 1)) / cols);
        let maxLinesCell = 1;
        modulos.slice(0, 3).forEach((m, idx) => {
          const valorLinhas = quebrarLinhas(
            medirTexto,
            metaValFonteCss,
            m.valor,
            Math.max(60, cellW - 24),
            4
          ).linhas;
          maxLinesCell = Math.max(maxLinesCell, valorLinhas.length);
          celulasPreCalculadas.push({
            rotuloUpper: m.rotulo.toUpperCase(),
            valorLinhas: valorLinhas.length > 0 ? valorLinhas : [m.valor],
            corBarra:
              idx === 0 ? PALETA_SIGAP.vermelhoInstitucional : PALETA_SIGAP.verdeHistorico,
          });
        });
        const cellPadY = opts.compacto ? 12 : 16;
        valorLinhaHGrade = Math.round(metaFontSize * 1.22);
        metaBlocoH =
          (opts.compacto ? 10 : 14) +
          cellPadY * 2 +
          22 +
          4 +
          maxLinesCell * valorLinhaHGrade;
      }

      const fotoTopoH =
        temFoto && !ehDoisColunasEfetivo
          ? opts.compacto
            ? formato === 'story'
              ? 330
              : 245
            : formato === 'story'
              ? 410
              : 320
          : 0;

      const painelAltTopoH =
        painelAltAtivo && !ehPaisagem
          ? opts.compacto
            ? formato === 'story'
              ? 188
              : formato === 'quadrado'
                ? 96
                : 132
            : formato === 'story'
              ? 248
              : formato === 'quadrado'
                ? 124
                : 176
          : 0;

      let conteudoTextoH =
        codigoH +
        gapCod +
        resTitulo.linhas.length * tituloLineH +
        (resDesc.linhas.length > 0 ? gapDesc + resDesc.linhas.length * descLineH : 0) +
        (!ehListaPaisagemColunas && listaBlocoH > 0 ? gapDesc + listaBlocoH : 0) +
        gapMeta +
        metaBlocoH;

      if (ehDoisColunasEfetivo) {
        const minColH = ehPaisagem
          ? opts.compacto
            ? 168
            : temFoto
              ? 204
              : 210
          : opts.compacto
            ? 240
            : 296;
        conteudoTextoH = Math.max(conteudoTextoH, minColH);
      }

      if (ehListaPaisagemColunas && listaBlocoH > 0) {
        conteudoTextoH = Math.max(conteudoTextoH, listaBlocoH);
      }

      const topoVisualH = fotoTopoH > 0 ? fotoTopoH : painelAltTopoH;
      const cardNeededH =
        cardPadY * 2 +
        6 +
        topoVisualH +
        (topoVisualH > 0 ? (opts.compacto ? 12 : 18) : 0) +
        conteudoTextoH;

      const cabe = cardNeededH <= cardMaxH;
      return {
        ...opts,
        painelAltAtivo,
        painelAltTopoH,
        ehDoisColunasEfetivo,
        larguraColunaDir,
        cabe,
        gapSeloCard,
        cardMaxH,
        cardNeededH,
        cardH: Math.min(cardMaxH, cardNeededH),
        cardPadX,
        cardPadY,
        textoAreaW,
        listaAreaW,
        colListaEsqW,
        colListaGap,
        tituloLineH,
        tituloFonteCss,
        linhasTitulo: resTitulo.linhas,
        tituloTruncado: resTitulo.truncado,
        descFontSize,
        descLineH,
        descFonteCss,
        linhasDesc: resDesc.linhas,
        descTruncada: resDesc.truncado,
        codigoH,
        gapCod,
        gapDesc,
        gapMeta,
        listaRows,
        listaRowH,
        listaBlocoH,
        metaFontSize,
        metaLabelSize,
        metaLineH,
        metaBlocoH,
        metaRotFonteCss,
        metaRotUpperFonteCss,
        metaValFonteCss,
        modoModulos,
        valorLinhaHGrade,
        celulasPreCalculadas,
        paisagemPreCalculado,
        listaColPreCalculada,
        fotoTopoH,
      };
    }

    let escolhido = medirEstado({
      tituloFont: tituloInicial,
      compacto: false,
      clamp3: false,
      ocultarDesc: false,
      ocultarPainelAlt: false,
    });

    if (!escolhido.cabe) {
      for (let f = tituloInicial - 2; f >= tituloMin; f -= 2) {
        escolhido = medirEstado({
          tituloFont: f,
          compacto: false,
          clamp3: false,
          ocultarDesc: false,
          ocultarPainelAlt: false,
        });
        if (escolhido.cabe) break;
      }
    }

    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: false,
        ocultarDesc: false,
        ocultarPainelAlt: false,
      });
    }

    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: false,
        ocultarPainelAlt: false,
      });
    }

    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: true,
        ocultarPainelAlt: false,
      });
    }

    if (!escolhido.cabe && usaPainelAltDisponivel) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: true,
        ocultarPainelAlt: true,
      });
    }

    return {
      ocultarBioRodape,
      paisagemRodapeEmLinha,
      rodPadTop,
      rodTituloFont,
      rodSubFont,
      rodTituloH,
      rodSubLineH,
      rodLogoW,
      rodLogoH,
      rodTopY,
      rodChamadaFonteCss,
      rodSubFonteCssCalc,
      rodChamadaLinhasTxt,
      rodDetalheW,
      rodDetalheBruto,
      rodBioBruta,
      rodTextoMaxW,
      midTop,
      midBottom,
      midH,
      seloH,
      fotoColLargura,
      painelColLargura,
      colGap,
      ...escolhido,
    };
  }

  let layoutFinal = tentarComRodape(false);
  if (!layoutFinal.cabe && !ehPaisagem) {
    const semBio = tentarComRodape(true);
    if (semBio.cabe || semBio.cardNeededH < layoutFinal.cardNeededH) {
      layoutFinal = semBio;
    }
  }

  // Ancoragem vertical intencional por formato (elimina vazios artificiais em todos os formatos)
  const blocoTotalH = layoutFinal.seloH + layoutFinal.gapSeloCard + layoutFinal.cardH;
  const sobraVertical = Math.max(0, layoutFinal.midH - blocoTotalH);
  const deslocamentoTopo = ehPaisagem
    ? Math.round(sobraVertical / 2)
    : formato === 'quadrado'
      ? Math.min(44, Math.round(sobraVertical * 0.3))
      : Math.min(formato === 'story' ? 40 : 34, Math.round(sobraVertical * 0.25));
  const inicioY = layoutFinal.midTop + deslocamentoTopo;

  // Selo superior
  const seloTexto = resolverSeloTextoPost(slide);
  const seloFonteCss = `700 ${ehPaisagem ? 18 : 21}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  const seloTextoW = medirTexto(seloTexto, seloFonteCss);
  const seloPadEsq = ehPaisagem ? 36 : 44;
  const seloPadDir = ehPaisagem ? 18 : 24;
  const seloW = Math.round(seloTextoW + seloPadEsq + seloPadDir);

  // Indicador lateral / slide
  const indicadorAtivo = !ehPaisagem;
  const indicadorTexto =
    typeof indiceSlide === 'number' && typeof totalSlides === 'number' && totalSlides > 1
      ? `SLIDE ${String(indiceSlide + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`
      : '5°47′S · ROCAS';
  const indicadorFonteCss = `600 20px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const indicadorW = indicadorAtivo ? medirTexto(indicadorTexto, indicadorFonteCss) : 0;

  // Cartão principal branco
  const cardX = padX;
  const cardY = inicioY + layoutFinal.seloH + layoutFinal.gapSeloCard;
  const cardW = areaW;
  const cardH = layoutFinal.cardH;
  const cardRaio = ehPaisagem ? 14 : 20;
  const barraTopoW1 = Math.round(
    cardW * TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.proporcaoPrincipal
  );

  let cursorX = cardX + layoutFinal.cardPadX;
  let cursorY = cardY + 6 + layoutFinal.cardPadY;

  // Foto do objeto (paisagem coloca foto na coluna direita; quadrado na coluna esquerda; feed/story no topo)
  const fotoNaDireita = ehPaisagem && layoutFinal.ehDoisColunasEfetivo;
  const fotoModo: 'topo' | 'coluna_esquerda' | 'coluna_direita' =
    layoutFinal.ehDoisColunasEfetivo && temFoto
      ? fotoNaDireita
        ? 'coluna_direita'
        : 'coluna_esquerda'
      : 'topo';
  const fotoW =
    layoutFinal.ehDoisColunasEfetivo && temFoto
      ? layoutFinal.fotoColLargura
      : cardW - layoutFinal.cardPadX * 2;
  const fotoH =
    layoutFinal.ehDoisColunasEfetivo && temFoto
      ? Math.max(80, cardH - 6 - layoutFinal.cardPadY * 2)
      : layoutFinal.fotoTopoH;
  const fotoX = fotoNaDireita
    ? cardX + cardW - layoutFinal.cardPadX - fotoW
    : cardX + layoutFinal.cardPadX;
  const fotoY = cardY + 6 + layoutFinal.cardPadY;

  // Painel patrimonial alternativo (para peças sem fotografia)
  let painelAlternativoCena: CenaPostInstagram['miolo']['painelAlternativo'] = null;
  if (layoutFinal.painelAltAtivo) {
    const modoPainel = ehPaisagem ? 'painel_lateral' : 'faixa_interna';
    const pW = ehPaisagem
      ? layoutFinal.painelColLargura
      : cardW - layoutFinal.cardPadX * 2;
    const pH = ehPaisagem
      ? Math.max(120, cardH - 6 - layoutFinal.cardPadY * 2)
      : layoutFinal.painelAltTopoH;
    const pX = ehPaisagem
      ? cardX + cardW - layoutFinal.cardPadX - pW
      : cardX + layoutFinal.cardPadX;
    const pY = cardY + 6 + layoutFinal.cardPadY;

    const seloPainelTexto = slide.documentoPessoal
      ? 'SIGILO INSTITUCIONAL LGPD'
      : ehDevolvido
        ? 'OBJETO RESTITUÍDO · VIA LIVRE'
        : templateAtivo === 'aguardando'
          ? 'ACERVO OFICIAL · SEAC'
          : resolverSeloTextoPost(slide);
    const subPainelTexto = slide.documentoPessoal
      ? 'Identidade preservada · Retirada mediante conferência na Sala D3'
      : 'IFRN Campus Natal – Centro Histórico · Prédio das Rocas';

    painelAlternativoCena = {
      modo: modoPainel,
      x: pX,
      y: pY,
      largura: pW,
      altura: pH,
      raio: ehPaisagem ? 12 : 14,
      fundo: PALETA_SIGAP.papelSuave,
      bordaCor: supClara.papelBorda,
      bordaLargura: 1.5,
      corAcento: ehDevolvido ? PALETA_SIGAP.verdeAcao : PALETA_SIGAP.vermelhoInstitucional,
      corSecundaria: PALETA_SIGAP.verdeHistorico,
      corTraco: PALETA_SIGAP.verdeHistorico,
      corTexto: PALETA_SIGAP.textoPrincipal,
      corSubtexto: PALETA_SIGAP.textoSecundario,
      desenhoRotunda: ehPaisagem,
      coordenadaTexto: '5°47′S · NATAL – RN',
      tituloSelo: seloPainelTexto,
      subtituloTexto: subPainelTexto,
      editorialTexto: ehPaisagem ? 'Entre Trilhos e Memórias' : null,
      editorialFonteCss: `italic 500 ${ehPaisagem ? 18 : 20}px ${TIPOGRAFIA_SIGAP.editorial.stack}`,
      monoFonteCss: `600 ${ehPaisagem ? 15 : 17}px ${TIPOGRAFIA_SIGAP.mono.stack}`,
      seloFonteCss: `800 ${ehPaisagem ? 17 : formato === 'story' ? 24 : 21}px ${TIPOGRAFIA_SIGAP.titulo.stack}`,
      subtituloFonteCss: `500 ${ehPaisagem ? 15 : formato === 'story' ? 19 : 17}px ${TIPOGRAFIA_SIGAP.corpo.stack}`,
    };
  }

  if (temFoto) {
    if (layoutFinal.ehDoisColunasEfetivo && !fotoNaDireita) {
      cursorX = cardX + layoutFinal.cardPadX + layoutFinal.fotoColLargura + layoutFinal.colGap;
    } else if (!layoutFinal.ehDoisColunasEfetivo) {
      cursorY += layoutFinal.fotoTopoH + (layoutFinal.compacto ? 12 : 18);
    }
  } else if (layoutFinal.painelAltAtivo && !ehPaisagem && layoutFinal.painelAltTopoH > 0) {
    cursorY += layoutFinal.painelAltTopoH + (layoutFinal.compacto ? 12 : 18);
  }

  const recorteCover =
    temFoto && fotoDimensoes && fotoDimensoes.largura > 0 && fotoDimensoes.altura > 0
      ? calcularRecorteCover(fotoDimensoes.largura, fotoDimensoes.altura, fotoW, fotoH)
      : null;

  // Placa do código (tokens canônicos v4.0.0: #EDF6EF / #B4D7BC / #174C36)
  const codTexto = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  const codFonteCss = `600 ${ehPaisagem ? 21 : 25}px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const codTextW = medirTexto(codTexto, codFonteCss);
  const codPadEsq = ehPaisagem ? 30 : 38;
  const codPadDir = ehPaisagem ? 14 : 18;
  const codPlacaW = Math.round(codTextW + codPadEsq + codPadDir);
  const codPlacaX = cursorX;
  const codPlacaY = cursorY;

  const codSubTexto =
    slide.subtituloCodigo ||
    (slide.documentoPessoal ? 'SIGILO LGPD' : ehDevolvido ? 'VIA LIVRE' : 'CATALOGADO');
  const codSubFonteCss = `600 18px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const codSubW = !ehPaisagem ? medirTexto(codSubTexto, codSubFonteCss) : 0;
  const codSubAtivo =
    !ehPaisagem && codPlacaW + 16 + codSubW <= layoutFinal.textoAreaW;

  cursorY += layoutFinal.codigoH + layoutFinal.gapCod;

  // Título
  const tituloX = cursorX;
  const tituloY = cursorY;
  cursorY += layoutFinal.linhasTitulo.length * layoutFinal.tituloLineH;

  // Descrição
  const descAtiva = layoutFinal.linhasDesc.length > 0;
  const descX = cursorX;
  const descY = descAtiva ? cursorY + layoutFinal.gapDesc : cursorY;
  if (descAtiva) {
    cursorY += layoutFinal.gapDesc + layoutFinal.linhasDesc.length * layoutFinal.descLineH;
  }

  // Lista de novos objetos cadastrados (incluindo itemRes.meta; em paisagem ocupa coluna direita)
  const listaAtiva = Boolean(
    layoutFinal.listaRows > 0 && slide.itensListaResumo && slide.itensListaResumo.length > 0
  );
  const listaX = ehListaPaisagemColunas
    ? cardX + layoutFinal.cardPadX + layoutFinal.colListaEsqW + layoutFinal.colListaGap
    : cursorX;
  const listaY = ehListaPaisagemColunas
    ? cardY + 6 + layoutFinal.cardPadY
    : listaAtiva
      ? cursorY + layoutFinal.gapDesc
      : cursorY;
  const listaLarguraMax = ehListaPaisagemColunas
    ? layoutFinal.listaAreaW
    : layoutFinal.textoAreaW;
  const listaItensCena: LinhaListaResumoCena[] = [];

  if (listaAtiva && slide.itensListaResumo) {
    let itemY = listaY;
    const codigoItemFonteCss = ehListaPaisagemColunas
      ? `600 18px ${TIPOGRAFIA_SIGAP.mono.stack}`
      : `600 20px ${TIPOGRAFIA_SIGAP.mono.stack}`;
    const nomeItemFonteCss = ehListaPaisagemColunas
      ? `700 19px ${TIPOGRAFIA_SIGAP.titulo.stack}`
      : `700 21px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    const metaItemFonteCss = ehListaPaisagemColunas
      ? `500 16px ${TIPOGRAFIA_SIGAP.corpo.stack}`
      : `500 18px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    const rowBoxH = layoutFinal.listaRowH - (ehListaPaisagemColunas ? 6 : 8);

    for (const itemRes of slide.itensListaResumo.slice(0, layoutFinal.listaRows)) {
      const wCod = medirTexto(itemRes.codigo, codigoItemFonteCss);
      const codX = listaX + 14;
      const metaBruta = (itemRes.meta || '').trim();

      if (ehListaPaisagemColunas) {
        const yLinhaTopo = itemY + Math.round(rowBoxH * 0.34);
        const yLinhaBase = itemY + Math.round(rowBoxH * 0.72);
        const nomeX = codX + wCod + 12;
        const maxNomeW = Math.max(80, listaX + listaLarguraMax - 14 - nomeX);
        const nomeFit =
          quebrarLinhas(medirTexto, nomeItemFonteCss, itemRes.nome, maxNomeW, 1).linhas[0] ||
          itemRes.nome;
        const maxMetaW = Math.max(100, listaLarguraMax - 28);
        const metaFit = metaBruta
          ? quebrarLinhas(medirTexto, metaItemFonteCss, metaBruta, maxMetaW, 1).linhas[0] || ''
          : '';

        listaItensCena.push({
          x: listaX,
          y: itemY,
          largura: listaLarguraMax,
          altura: rowBoxH,
          raio: 9,
          fundo: supClara.modulo,
          borda: supClara.borda,
          larguraBorda: 1.5,
          codigo: itemRes.codigo,
          codigoX: codX,
          codigoY: yLinhaTopo,
          codigoFonteCss: codigoItemFonteCss,
          codigoCor: PALETA_SIGAP.verdeHistorico,
          nome: nomeFit,
          nomeX,
          nomeY: yLinhaTopo,
          nomeFonteCss: nomeItemFonteCss,
          nomeCor: PALETA_SIGAP.textoPrincipal,
          meta: metaFit,
          metaX: codX,
          metaY: yLinhaBase,
          metaFonteCss: metaItemFonteCss,
          metaCor: PALETA_SIGAP.textoSuave,
        });
      } else {
        const codXPad = cursorX + 16;
        const centroRowY = itemY + rowBoxH / 2;
        let metaFit = '';
        let wMeta = 0;
        let metaX = cursorX + layoutFinal.textoAreaW - 16;

        if (metaBruta) {
          const espacoParaMetaENome = Math.max(120, layoutFinal.textoAreaW - 32 - wCod - 24);
          const maxMetaW = Math.max(88, Math.floor(espacoParaMetaENome * 0.44));
          metaFit =
            quebrarLinhas(medirTexto, metaItemFonteCss, metaBruta, maxMetaW, 1).linhas[0] ||
            '';
          wMeta = metaFit ? medirTexto(metaFit, metaItemFonteCss) : 0;
          metaX = cursorX + layoutFinal.textoAreaW - 16 - wMeta;
        }

        const nomeX = codXPad + wCod + 16;
        const maxNomeW = Math.max(
          80,
          (metaFit ? metaX - 14 : cursorX + layoutFinal.textoAreaW - 16) - nomeX
        );
        const nomeFit =
          quebrarLinhas(medirTexto, nomeItemFonteCss, itemRes.nome, maxNomeW, 1).linhas[0] ||
          itemRes.nome;

        listaItensCena.push({
          x: cursorX,
          y: itemY,
          largura: layoutFinal.textoAreaW,
          altura: rowBoxH,
          raio: 10,
          fundo: supClara.modulo,
          borda: supClara.borda,
          larguraBorda: 1.5,
          codigo: itemRes.codigo,
          codigoX: codXPad,
          codigoY: centroRowY,
          codigoFonteCss: codigoItemFonteCss,
          codigoCor: PALETA_SIGAP.verdeHistorico,
          nome: nomeFit,
          nomeX,
          nomeY: centroRowY,
          nomeFonteCss: nomeItemFonteCss,
          nomeCor: PALETA_SIGAP.textoPrincipal,
          meta: metaFit,
          metaX,
          metaY: centroRowY,
          metaFonteCss: metaItemFonteCss,
          metaCor: PALETA_SIGAP.textoSuave,
        });
      }

      itemY += layoutFinal.listaRowH;
    }
    if (!ehListaPaisagemColunas) {
      cursorY = listaY + layoutFinal.listaBlocoH;
    }
  }

  // Módulos informativos
  const modulosX = cursorX;
  const modulosY = cursorY + layoutFinal.gapMeta;

  const paisagemItens: ItemModuloInlineCena[] =
    layoutFinal.modoModulos === 'paisagem_inline'
      ? layoutFinal.paisagemPreCalculado.map((it) => ({
          rotulo: it.rotulo,
          rotuloX: modulosX + it.relX,
          rotuloY: modulosY + it.relY + 2,
          rotuloFonteCss: layoutFinal.metaRotFonteCss,
          rotuloCor: PALETA_SIGAP.textoSuave,
          valorLinhas: it.valorLinhas.map((vl) => ({
            texto: vl.texto,
            x: modulosX + vl.relX,
            y: modulosY + vl.relY,
          })),
          valorFonteCss: layoutFinal.metaValFonteCss,
          valorCor: PALETA_SIGAP.textoPrincipal,
        }))
      : [];

  const listaColunaItens: ItemModuloInlineCena[] =
    layoutFinal.modoModulos === 'lista_duas_colunas'
      ? layoutFinal.listaColPreCalculada.map((it) => ({
          rotulo: it.rotulo,
          rotuloX: modulosX,
          rotuloY: modulosY + it.relY + 2,
          rotuloFonteCss: layoutFinal.metaRotFonteCss,
          rotuloCor: PALETA_SIGAP.textoSuave,
          valorLinhas: it.valorLinhas.map((vl) => ({
            texto: vl.texto,
            x: modulosX + vl.relX,
            y: modulosY + vl.relY,
          })),
          valorFonteCss: layoutFinal.metaValFonteCss,
          valorCor: PALETA_SIGAP.textoPrincipal,
        }))
      : [];

  const celulasGrade: CelulaModuloGradeCena[] = [];
  if (layoutFinal.modoModulos === 'grade_colunas') {
    const cols = Math.min(3, Math.max(1, modulos.length));
    const colGapMeta = 12;
    const cellW = Math.floor((layoutFinal.textoAreaW - colGapMeta * (cols - 1)) / cols);
    const cellOffsetY = layoutFinal.compacto ? 10 : 14;
    const cellH = Math.max(64, layoutFinal.metaBlocoH - cellOffsetY);
    const cellPadY = layoutFinal.compacto ? 12 : 16;
    const celY = modulosY + cellOffsetY;

    layoutFinal.celulasPreCalculadas.forEach((cel, idx) => {
      const cx = modulosX + idx * (cellW + colGapMeta);
      celulasGrade.push({
        x: cx,
        y: celY,
        largura: cellW,
        altura: cellH,
        raio: 10,
        fundo: supClara.modulo,
        borda: supClara.borda,
        larguraBorda: 1.5,
        barraAcento: {
          x: cx + 12,
          y: celY,
          largura: Math.min(36, cellW - 24),
          altura: 4,
          cor: cel.corBarra,
        },
        rotulo: cel.rotuloUpper,
        rotuloX: cx + 12,
        rotuloY: celY + cellPadY,
        rotuloFonteCss: layoutFinal.metaRotUpperFonteCss,
        rotuloCor: PALETA_SIGAP.textoSuave,
        valorLinhas: cel.valorLinhas.map((lv, lIdx) => ({
          texto: lv,
          x: cx + 12,
          y: celY + cellPadY + 24 + lIdx * layoutFinal.valorLinhaHGrade,
        })),
        valorLinhaH: layoutFinal.valorLinhaHGrade,
        valorFonteCss: layoutFinal.metaValFonteCss,
        valorCor: PALETA_SIGAP.textoPrincipal,
      });
    });
  }

  // Divisor ferroviário do cabeçalho
  const trilhoY = ehPaisagem ? cabBottomY : cabBottomY - 8;
  const trilhoRotulo = 'COAPAC · SEAC · SALA D3';
  const trilhoRotFonteCss = `600 18px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const trilhoRotW = !ehPaisagem ? medirTexto(trilhoRotulo, trilhoRotFonteCss) + 34 : 0;
  const centroW = W / 2;

  // Faixa patrimonial dedicada e não-sobreposta (entre miolo.bottomY e rodape.topY)
  const corArch = ehClaro ? supClara.tracoArquitetonico : supEscura.tracoArquitetonico;
  const opArch = ehClaro
    ? TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeFachadasClara
    : TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeFachadasEscura;

  const faixaTopY = layoutFinal.midBottom + faixaPatrimonialSpec.gapAcima;
  const faixaH = faixaPatrimonialSpec.altura;
  const faixaYPrimario = faixaTopY + faixaH - 16;
  const casaraoW = CASARAO_LINEART_LARGURA * faixaPatrimonialSpec.escalaCasarao;
  const casaraoH = CASARAO_LINEART_ALTURA * faixaPatrimonialSpec.escalaCasarao;
  const rotundaW = ROTUNDA_LINEART_LARGURA * faixaPatrimonialSpec.escalaRotunda;
  const rotundaH = ROTUNDA_LINEART_ALTURA * faixaPatrimonialSpec.escalaRotunda;
  const casaraoPosX = padX;
  const casaraoPosY = Math.round(faixaYPrimario - casaraoH);
  const rotundaPosX = Math.round(W - padX - rotundaW);
  const rotundaPosY = Math.round(faixaYPrimario - rotundaH);
  const editorialFonteCss = `italic 500 ${faixaPatrimonialSpec.fontEditorial}px ${TIPOGRAFIA_SIGAP.editorial.stack}`;
  const editorialTexto = 'Entre Trilhos e Memórias';
  const editorialW = faixaPatrimonialSpec.ativa ? medirTexto(editorialTexto, editorialFonteCss) : 0;
  const gapLivreCentro = rotundaPosX - (casaraoPosX + casaraoW);
  const editorialAtiva = faixaPatrimonialSpec.ativa && editorialW + 32 <= gapLivreCentro;

  // Rodapé posicionado
  const rodChamadaYInicio = layoutFinal.rodTopY + layoutFinal.rodPadTop;
  const rodSubFonteCss = layoutFinal.rodSubFonteCssCalc;
  const rodDetalheFit = layoutFinal.paisagemRodapeEmLinha
    ? rodDetalheBruto
    : quebrarLinhas(
        medirTexto,
        rodSubFonteCss,
        layoutFinal.rodDetalheBruto,
        layoutFinal.rodTextoMaxW,
        1
      ).linhas[0] || layoutFinal.rodDetalheBruto;
  const rodDetalheWFinal = medirTexto(rodDetalheFit, rodSubFonteCss);
  const rodDetalheX = layoutFinal.paisagemRodapeEmLinha
    ? Math.round(padX + layoutFinal.rodTextoMaxW - rodDetalheWFinal)
    : padX;
  const rodDetalheY = layoutFinal.paisagemRodapeEmLinha
    ? rodChamadaYInicio + Math.max(0, Math.round((layoutFinal.rodTituloH - layoutFinal.rodSubLineH) / 2))
    : rodChamadaYInicio +
      Math.max(1, layoutFinal.rodChamadaLinhasTxt.length) * layoutFinal.rodTituloH +
      4;
  const rodBioY = rodDetalheY + layoutFinal.rodSubLineH;
  const rodBioFit =
    quebrarLinhas(
      medirTexto,
      rodSubFonteCss,
      layoutFinal.rodBioBruta,
      layoutFinal.rodTextoMaxW,
      1
    ).linhas[0] || layoutFinal.rodBioBruta;

  return {
    versaoMotor: VERSAO_CENA_POST_INSTAGRAM,
    formato,
    largura: W,
    altura: H,
    ehPaisagem,
    ehDoisColunas: layoutFinal.ehDoisColunasEfetivo,
    template: templateAtivo,
    tema: temaAtivo,
    paletaMarca,
    zonaSegura: {
      topo: padTop,
      base: padBottom,
      lateral: padX,
    },
    areaUtil: {
      x: padX,
      y: padTop,
      largura: areaW,
      altura: H - padTop - padBottom,
    },
    fundo: ehClaro
      ? {
          anguloGraus: 152,
          corSolidaFallback: supClara.fundoBase,
          paradas: [
            { offset: 0, cor: PALETA_SIGAP.cinzaNeutro },
            { offset: 0.58, cor: PALETA_SIGAP.branco },
            { offset: 1, cor: PALETA_SIGAP.fundoSutil },
          ],
        }
      : {
          anguloGraus: 152,
          corSolidaFallback: PALETA_SIGAP.verdeProfundo,
          paradas: [
            { offset: 0, cor: PALETA_SIGAP.verdeProfundo },
            { offset: 0.52, cor: '#143A2B' },
            { offset: 1, cor: PALETA_SIGAP.verdeHistorico },
          ],
        },
    fileteTricolor: {
      altura: fileteH,
      segmentos: fileteSegmentos,
    },
    substrato: {
      grade: {
        passo: 54,
        larguraLinha: 1.2,
        cor: ehClaro ? supClara.gradeArquitetonica : supEscura.gradeArquitetonica,
        opacidade: ehClaro
          ? TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeGradeClara
          : TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeGradeEscura,
      },
      arcos: {
        ativo: !ehPaisagem,
        cx: W - 72,
        cy: padTop + 36,
        cor: corArch,
        opacidade: ehClaro
          ? TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeArcosClara
          : TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeArcosEscura,
        aneis: [
          { raio: 156, larguraLinha: 1.5, tracejado: [6, 8] },
          { raio: 212, larguraLinha: 1.5 },
        ],
      },
      cruzetas: {
        cor: ehClaro ? supClara.cruzPrancheta : supEscura.cruzPrancheta,
        opacidade: TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeCruzetas,
        larguraLinha: 2,
        tamanhoBraco: 10,
        pontos: [
          { x: padX - 4, y: padTop + 8 },
          { x: W - padX + 4, y: padTop + 8 },
          { x: padX - 4, y: H - padBottom - 8 },
          { x: W - padX + 4, y: H - padBottom - 8 },
        ],
      },
      fachadas: !faixaPatrimonialSpec.ativa
        ? null
        : {
            faixaLimites: {
              x: padX,
              y: faixaTopY,
              largura: areaW,
              altura: faixaH,
            },
            corTraco: corArch,
            corMarco: PALETA_SIGAP.vermelhoInstitucional,
            opacidadeGrupo: Math.min(0.42, opArch + 0.08),
            casarao: {
              x: casaraoPosX,
              y: casaraoPosY,
              escala: faixaPatrimonialSpec.escalaCasarao,
              viewBoxLargura: CASARAO_LINEART_LARGURA,
              viewBoxAltura: CASARAO_LINEART_ALTURA,
            },
            rotunda: {
              x: rotundaPosX,
              y: rotundaPosY,
              escala: faixaPatrimonialSpec.escalaRotunda,
              viewBoxLargura: ROTUNDA_LINEART_LARGURA,
              viewBoxAltura: ROTUNDA_LINEART_ALTURA,
            },
            trilhos: {
              x1: padX,
              x2: W - padX,
              yPrimario: faixaYPrimario,
              larguraPrimario: 2,
              subX1: padX + 24,
              subX2: W - padX - 24,
              ySecundario: faixaYPrimario + 6,
              larguraSecundario: 1.2,
              marcoCx: W / 2,
              marcoCy: faixaYPrimario,
              marcoRaio: 4.5,
            },
            assinaturaEditorial: editorialAtiva
              ? {
                  texto: editorialTexto,
                  x: W / 2,
                  y: Math.round(faixaYPrimario - faixaPatrimonialSpec.fontEditorial - 16),
                  tamanhoPx: faixaPatrimonialSpec.fontEditorial,
                  fonteCss: editorialFonteCss,
                  cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.areiaArquitetonica,
                }
              : null,
          },
    },
    cabecalho: {
      emblema: {
        x: padX,
        y: padTop + Math.max(0, Math.round((logoSize - emblemaH) / 2)),
        largura: emblemaW,
        altura: emblemaH,
        variante: varianteMarca,
        simplificado: ehPaisagem,
      },
      marcaTexto: {
        texto: 'SIGAP',
        x: padX + emblemaW + gapEmblemaNome,
        y: padTop,
        tamanhoPx: logoSize,
        fonteCss: logoFonteCss,
        cor: paletaMarca.textoNome,
      },
      divisor: {
        x: divX,
        y: padTop + 4,
        largura: 4,
        altura: divH,
        cor: PALETA_SIGAP.vermelhoInstitucional,
      },
      subtitulo: {
        x: subX,
        yInicio: padTop,
        alturaLinha: subLineH,
        tamanhoPx: subFontSize,
        fonteCss: subFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.verdeClaroMarca,
        linhas: linhasSubtitulo,
      },
      logoCampus: {
        ativo: cabLogoW > 0 && cabLogoH > 0,
        noRodape: moverLogoParaRodape,
        src: logoCampusSrc,
        x: W - padX - cabLogoW,
        y: padTop + 2,
        largura: cabLogoW,
        altura: cabLogoH,
      },
      divisorTrilho: {
        tipo: ehPaisagem ? 'simples' : 'ferroviario',
        y: trilhoY,
        xInicio: padX,
        xFim: W - padX,
        larguraLinha: 2,
        corLinha: ehClaro ? 'rgba(16, 44, 34, 0.22)' : 'rgba(217, 211, 189, 0.28)',
        corMarco: PALETA_SIGAP.vermelhoInstitucional,
        marcoCx: centroW - trilhoRotW / 2 + 12,
        marcoRaio: 4.5,
        janelaCentroX1: centroW - trilhoRotW / 2,
        janelaCentroX2: centroW + trilhoRotW / 2,
        rotulo: trilhoRotulo,
        rotuloX: centroW - trilhoRotW / 2 + 24,
        rotuloY: trilhoY + 1,
        rotuloFonteCss: trilhoRotFonteCss,
        rotuloCor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.areiaArquitetonica,
      },
      bottomY: cabBottomY,
      trilhoCabH,
      divX,
      subX,
      divH,
    },
    miolo: {
      topY: layoutFinal.midTop,
      bottomY: layoutFinal.midBottom,
      alturaDisponivel: layoutFinal.midH,
      inicioY,
      seloSuperior: {
        x: padX,
        y: inicioY,
        largura: seloW,
        altura: layoutFinal.seloH,
        raio: 10,
        fundo: ehDevolvido
          ? PALETA_SIGAP.verdePrincipalBotao
          : ehClaro
            ? PALETA_SIGAP.verdeProfundo
            : PALETA_SIGAP.branco,
        borda: ehDevolvido
          ? PALETA_SIGAP.verdeHistorico
          : ehClaro
            ? PALETA_SIGAP.verdeHistorico
            : PALETA_SIGAP.areiaArquitetonica,
        larguraBorda: 2,
        ehDevolvido,
        corIcone: ehDevolvido ? PALETA_SIGAP.branco : PALETA_SIGAP.vermelhoInstitucional,
        corTexto: ehDevolvido
          ? PALETA_SIGAP.branco
          : ehClaro
            ? PALETA_SIGAP.branco
            : PALETA_SIGAP.verdeProfundo,
        texto: seloTexto,
        fonteCss: seloFonteCss,
        textoX: padX + seloPadEsq,
        textoY: inicioY + layoutFinal.seloH / 2 + 1,
        marcador: {
          x: padX + (ehPaisagem ? 14 : 18),
          y: inicioY + (layoutFinal.seloH - 14) / 2,
          tamanho: 14,
          raio: 3,
        },
      },
      indicadorLateral: {
        ativo: indicadorAtivo,
        texto: indicadorTexto,
        x: W - padX - indicadorW,
        y: inicioY + 11,
        fonteCss: indicadorFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.areiaArquitetonica,
      },
      gapSeloCard: layoutFinal.gapSeloCard,
      cartao: {
        x: cardX,
        y: cardY,
        largura: cardW,
        altura: cardH,
        raio: cardRaio,
        fundo: supClara.cartao,
        bordaCor: ehClaro ? supClara.borda : null,
        bordaLargura: ehClaro ? 2 : 0,
        sombraCor: ehClaro ? 'rgba(16, 44, 34, 0.12)' : 'rgba(8, 22, 17, 0.36)',
        sombraBlur: 28,
        sombraOffsetY: 10,
        padX: layoutFinal.cardPadX,
        padY: layoutFinal.cardPadY,
        barraTopo: {
          y: cardY,
          altura: 6,
          larguraPrincipal: barraTopoW1,
          larguraAcento: cardW - barraTopoW1,
          corPrincipal: ehDevolvido
            ? TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corPrincipalDevolvido
            : TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corPrincipalPadrao,
          corAcento: TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corAcento,
        },
      },
      foto: {
        ativo: temFoto,
        obrigatoria: deveExibirFotoNoSlide(slide),
        fonteUrl: temFoto ? slide.fotoUrl || null : null,
        x: fotoX,
        y: fotoY,
        largura: fotoW,
        altura: fotoH,
        raio: 14,
        fundoNeutro: PALETA_SIGAP.papelSuave,
        bordaCor: supClara.papelBorda,
        bordaLargura: 1.5,
        modo: fotoModo,
        larguraColuna: layoutFinal.fotoColLargura,
        gapColuna: layoutFinal.colGap,
        alturaTopo: layoutFinal.fotoTopoH,
        recorteCover,
      },
      painelAlternativo: painelAlternativoCena,
      codigoPlaca: {
        x: codPlacaX,
        y: codPlacaY,
        largura: codPlacaW,
        altura: layoutFinal.codigoH,
        raio: 8,
        fundo: TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.fundo,
        borda: TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.borda,
        larguraBorda: 1.5,
        corMarco: ehDevolvido
          ? PALETA_SIGAP.verdeAcao
          : PALETA_SIGAP.vermelhoInstitucional,
        marcoCx: codPlacaX + (ehPaisagem ? 15 : 19),
        marcoCy: codPlacaY + layoutFinal.codigoH / 2,
        marcoRaio: 5,
        texto: codTexto,
        textoX: codPlacaX + codPadEsq,
        textoY: codPlacaY + layoutFinal.codigoH / 2 + 1,
        fonteCss: codFonteCss,
        corTexto: TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.texto,
        subtitulo: {
          ativo: codSubAtivo,
          texto: codSubTexto,
          x: codPlacaX + layoutFinal.textoAreaW - codSubW,
          y: codPlacaY + layoutFinal.codigoH / 2 + 1,
          fonteCss: codSubFonteCss,
          cor: PALETA_SIGAP.textoSuave,
        },
      },
      titulo: {
        x: tituloX,
        y: tituloY,
        larguraMax: layoutFinal.textoAreaW,
        tamanhoPx: layoutFinal.tituloFont,
        alturaLinha: layoutFinal.tituloLineH,
        fonteCss: layoutFinal.tituloFonteCss,
        cor: PALETA_SIGAP.textoPrincipal,
        linhas: layoutFinal.linhasTitulo,
        truncado: layoutFinal.tituloTruncado,
      },
      descricao: {
        ativo: descAtiva,
        x: descX,
        y: descY,
        larguraMax: layoutFinal.textoAreaW,
        tamanhoPx: layoutFinal.descFontSize,
        alturaLinha: layoutFinal.descLineH,
        fonteCss: layoutFinal.descFonteCss,
        cor: PALETA_SIGAP.textoSecundario,
        linhas: layoutFinal.linhasDesc,
        truncado: layoutFinal.descTruncada,
      },
      listaNovos: {
        ativo: listaAtiva,
        x: listaX,
        y: listaY,
        larguraMax: listaLarguraMax,
        rowH: layoutFinal.listaRowH,
        blocoH: layoutFinal.listaBlocoH,
        itens: listaItensCena,
      },
      modulos: {
        modo: layoutFinal.modoModulos,
        x: modulosX,
        y: modulosY,
        larguraMax: layoutFinal.textoAreaW,
        blocoH: layoutFinal.metaBlocoH,
        fontSize: layoutFinal.metaFontSize,
        labelSize: layoutFinal.metaLabelSize,
        lineH: layoutFinal.metaLineH,
        divisorTracejado:
          layoutFinal.modoModulos === 'lista_duas_colunas'
            ? {
                x1: modulosX,
                x2: modulosX + layoutFinal.textoAreaW,
                y: modulosY,
                cor: supClara.borda,
              }
            : null,
        paisagemItens,
        listaColunaItens,
        celulas: celulasGrade,
        origemBruta: modulos,
      },
    },
    rodape: {
      topY: layoutFinal.rodTopY,
      padTop: layoutFinal.rodPadTop,
      divisor: {
        ativo: true,
        y: layoutFinal.rodTopY,
        x1: padX,
        x2: W - padX,
        cor: ehClaro ? 'rgba(16, 44, 34, 0.18)' : 'rgba(217, 211, 189, 0.24)',
        larguraLinha: 2,
        acento: {
          x: padX,
          y: layoutFinal.rodTopY - 2,
          largura: 72,
          altura: 4,
          cor: PALETA_SIGAP.vermelhoInstitucional,
        },
      },
      chamada: {
        texto: rodChamadaBruta,
        linhas: layoutFinal.rodChamadaLinhasTxt.map((ln, idx) => ({
          texto: ln,
          x: padX,
          y: rodChamadaYInicio + idx * layoutFinal.rodTituloH,
        })),
        x: padX,
        y: rodChamadaYInicio,
        tamanhoPx: layoutFinal.rodTituloFont,
        alturaLinha: layoutFinal.rodTituloH,
        fonteCss: layoutFinal.rodChamadaFonteCss,
        cor: ehClaro ? PALETA_SIGAP.textoPrincipal : PALETA_SIGAP.branco,
      },
      detalhe: {
        ativo: true,
        texto: rodDetalheFit,
        x: rodDetalheX,
        y: rodDetalheY,
        tamanhoPx: layoutFinal.rodSubFont,
        alturaLinha: layoutFinal.rodSubLineH,
        fonteCss: rodSubFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.verdeClaroMarca,
      },
      bio: {
        ativo: !ehPaisagem && !layoutFinal.ocultarBioRodape,
        texto: rodBioFit,
        x: padX,
        y: rodBioY,
        tamanhoPx: layoutFinal.rodSubFont,
        alturaLinha: layoutFinal.rodSubLineH,
        fonteCss: rodSubFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.verdeClaroMarca,
      },
      logoCampus: {
        ativo: moverLogoParaRodape && layoutFinal.rodLogoW > 0 && layoutFinal.rodLogoH > 0,
        src: logoCampusSrc,
        x: W - padX - layoutFinal.rodLogoW,
        y: layoutFinal.rodTopY + layoutFinal.rodPadTop,
        largura: layoutFinal.rodLogoW,
        altura: layoutFinal.rodLogoH,
      },
    },
    metricasFit: {
      cabe: layoutFinal.cabe,
      transbordou: !layoutFinal.cabe,
      compacto: layoutFinal.compacto,
      clamp3: layoutFinal.clamp3,
      ocultarDesc: layoutFinal.ocultarDesc,
      ocultarBioRodape: layoutFinal.ocultarBioRodape,
      moverLogoParaRodape,
      tituloFontPx: layoutFinal.tituloFont,
      cardNeededH: layoutFinal.cardNeededH,
      cardMaxH: layoutFinal.cardMaxH,
      cardH: layoutFinal.cardH,
      midH: layoutFinal.midH,
      gapCabMiolo: layoutFinal.midTop - cabBottomY,
      gapMioloRodape: layoutFinal.rodTopY - layoutFinal.midBottom,
      textoAreaW: layoutFinal.textoAreaW,
      gapCod: layoutFinal.gapCod,
      gapDesc: layoutFinal.gapDesc,
      gapMeta: layoutFinal.gapMeta,
    },
  };
}
