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

export const VERSAO_CENA_POST_INSTAGRAM = '3.1.0' as const;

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
  if (fonteCss.includes('JetBrains Mono')) {
    return texto.length * px * 0.61;
  }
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

function evitarPalavraOrfaLinhas(
  linhasInput: readonly string[],
  medir: MedidorTexto,
  fonteCss: string,
  larguraMax: number
): string[] {
  const linhas = linhasInput
    .map((ln) => ln.replace(/^\s*·\s*|\s*·\s*$/g, '').trim())
    .filter(Boolean);
  if (linhas.length < 2) return linhas;

  for (let i = linhas.length - 1; i >= 1; i -= 1) {
    const palavrasAtual = linhas[i].split(/\s+/).filter(Boolean);
    if (palavrasAtual.length === 1) {
      const palavrasPrev = linhas[i - 1].split(/\s+/).filter(Boolean);
      if (palavrasPrev.length >= 3) {
        const ultimaPrev = palavrasPrev[palavrasPrev.length - 1];
        const qtdMover = ultimaPrev === '·' && palavrasPrev.length >= 4 ? 2 : 1;
        const movidas = palavrasPrev.slice(palavrasPrev.length - qtdMover);
        const restantePrev = palavrasPrev
          .slice(0, palavrasPrev.length - qtdMover)
          .join(' ')
          .replace(/\s*·\s*$/g, '')
          .trim();
        const novaAtual = [...movidas, ...palavrasAtual]
          .join(' ')
          .replace(/^\s*·\s*/g, '')
          .trim();
        if (
          restantePrev &&
          restantePrev.split(/\s+/).filter(Boolean).length >= 2 &&
          medir(novaAtual, fonteCss) <= larguraMax
        ) {
          linhas[i - 1] = restantePrev;
          linhas[i] = novaAtual;
        }
      }
    }
  }
  return linhas;
}

function quebrarInstrucaoRodape(
  medir: MedidorTexto,
  fonteCss: string,
  textoBruto: string,
  larguraMax: number,
  maxLinhas: number
): string[] {
  const texto = (textoBruto || '').trim();
  if (!texto) return [];
  if (maxLinhas <= 1 || medir(texto, fonteCss) <= larguraMax) {
    const bruto = quebrarLinhas(medir, fonteCss, texto, larguraMax, maxLinhas).linhas;
    return (bruto.length > 0 ? bruto : [texto])
      .map((ln) => ln.replace(/^\s*·\s*|\s*·\s*$/g, '').trim())
      .filter(Boolean);
  }

  const matchDoc = /^(.*?)\s*(?:·\s*)?(documento com foto.*)$/i.exec(texto);
  if (matchDoc) {
    const antes = (matchDoc[1] || '').replace(/\s*·\s*$/g, '').trim();
    const docParte = (matchDoc[2] || '').trim();
    if (
      antes &&
      docParte &&
      medir(antes, fonteCss) <= larguraMax &&
      medir(docParte, fonteCss) <= larguraMax
    ) {
      return [antes, docParte];
    }
  }

  const quebradas = quebrarLinhas(medir, fonteCss, texto, larguraMax, maxLinhas).linhas;
  return evitarPalavraOrfaLinhas(
    quebradas.length > 0 ? quebradas : [texto],
    medir,
    fonteCss,
    larguraMax
  );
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

export const ROTULO_LOCAL_OBJETO_POST = 'Local onde foi encontrado' as const;
export const FALLBACK_LOCAL_NAO_INFORMADO = 'Local não informado' as const;
export const IDENTIFICACAO_INSTITUCIONAL_LOCAL = 'ROCAS · NATAL – RN' as const;

export function ehRotuloLocalObjeto(rotulo: string): boolean {
  return rotulo.trim().toLowerCase() === ROTULO_LOCAL_OBJETO_POST.toLowerCase();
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
  const localSeguro = (slide.local || '').trim() || FALLBACK_LOCAL_NAO_INFORMADO;
  return [
    { rotulo: ROTULO_LOCAL_OBJETO_POST, valor: localSeguro },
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

export interface IconeLocalizacaoCena {
  readonly tipo?: 'map_pin' | 'clock' | 'calendar';
  readonly x: number;
  readonly y: number;
  readonly tamanho: number;
  readonly corTraco: string;
  readonly corPonto: string;
}

export interface ItemModuloInlineCena {
  readonly iconeLocalizacao?: IconeLocalizacaoCena | null;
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
  readonly iconeLocalizacao?: IconeLocalizacaoCena | null;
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
    readonly seloDentroDoCartao?: boolean;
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
      readonly modoAjuste: 'cover' | 'contain';
      readonly larguraColuna: number;
      readonly gapColuna: number;
      readonly alturaTopo: number;
      readonly recorteCover: RecorteCoverCena | null;
      readonly destinoContain: RetanguloCena | null;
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
      readonly etiquetaInstitucional: string;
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
      readonly modo:
        | 'paisagem_inline'
        | 'lista_duas_colunas'
        | 'grade_colunas'
        | 'linha_unica_card';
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
      readonly linhaUnica?: null | {
        readonly iconeLocalizacao: IconeLocalizacaoCena | null;
        readonly rotulo: string;
        readonly rotuloX: number;
        readonly rotuloY: number;
        readonly rotuloFonteCss: string;
        readonly rotuloCor: string;
        readonly valorLinhas: readonly LinhaTextoPosicionadaCena[];
        readonly valorFonteCss: string;
        readonly valorCor: string;
        readonly divisorTopo: null | {
          readonly x1: number;
          readonly x2: number;
          readonly y: number;
          readonly cor: string;
        };
      };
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
      readonly linhas: readonly LinhaTextoPosicionadaCena[];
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
    readonly assinaturaEditorial: {
      readonly ativo: boolean;
      readonly texto: string;
      readonly x: number;
      readonly y: number;
      readonly alinhamento: 'left' | 'right';
      readonly tamanhoPx: number;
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
    readonly descricaoOmitida: boolean;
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

export function calcularDestinoContain(
  origemLargura: number,
  origemAltura: number,
  boxX: number,
  boxY: number,
  boxLargura: number,
  boxAltura: number
): RetanguloCena {
  const imgW = Math.max(1, origemLargura);
  const imgH = Math.max(1, origemAltura);
  const bW = Math.max(1, boxLargura);
  const bH = Math.max(1, boxAltura);
  const escala = Math.min(bW / imgW, bH / imgH);
  const dw = imgW * escala;
  const dh = imgH * escala;
  const dx = boxX + (bW - dw) / 2;
  const dy = boxY + (bH - dh) / 2;
  return { x: dx, y: dy, largura: dw, altura: dh };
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

  // Bloco 1: Cabeçalho institucional adaptado por formato (emblema >= 64px em 4:5, 1:1 e 9:16)
  const emblemaW = ehPaisagem ? 44 : 64;
  const emblemaH = Math.round((emblemaW * 112) / 120);
  const gapEmblemaNome = ehPaisagem ? 10 : formato === 'quadrado' ? 12 : 14;
  const logoSize = ehPaisagem ? 38 : formato === 'quadrado' ? 54 : 56;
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
  const cabPadBottom = ehPaisagem ? 6 : formato === 'quadrado' ? 10 : 16;
  const trilhoCabH = ehPaisagem ? 10 : formato === 'quadrado' ? 10 : 14;
  const cabBottomY = padTop + cabContentH + cabPadBottom + trilhoCabH;
  const logoCampusSrc = obterLogoCampusSrcPorTema(temaAtivo);

  const ehAguardando = templateAtivo === 'aguardando';
  const seloDentroDoCartao =
    ehAguardando && (formato === 'feed' || formato === 'story');
  const temLista = Boolean(
    slide.itensListaResumo && slide.itensListaResumo.length > 0
  );
  const ehListaPaisagemColunas = temLista && ehPaisagem;
  // Sem foto em "aguardando": nunca criar caixa visual vazia
  const usaPainelAltDisponivel = !ehAguardando && !temFoto && !temLista;

  const indicadorAtivo = Boolean(
    typeof indiceSlide === 'number' &&
      typeof totalSlides === 'number' &&
      totalSlides > 1
  );
  const indicadorTexto = indicadorAtivo
    ? `SLIDE ${String((indiceSlide ?? 0) + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`
    : '';
  const indicadorFonteCss = `600 ${ehPaisagem ? 17 : 22}px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const indicadorW = indicadorAtivo ? medirTexto(indicadorTexto, indicadorFonteCss) : 0;
  const indicadorReservaTopo =
    seloDentroDoCartao && indicadorAtivo ? (ehPaisagem ? 28 : 36) : 0;

  const tituloTexto = slide.ehCapaResumo
    ? slide.nome
    : slide.documentoPessoal
      ? templateAtivo === 'devolvido'
        ? 'Documento pessoal restituído'
        : 'Documento pessoal'
      : slide.nome;

  const descOriginal =
    ehListaPaisagemColunas
      ? ''
      : slide.ehCapaResumo || templateAtivo !== 'aguardando'
        ? (slide.descricao || '').trim()
        : slide.documentoPessoal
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
      : ehAguardando && !temFoto
        ? formato === 'story'
          ? 70
          : formato === 'quadrado'
            ? 56
            : ehPaisagem
              ? 44
              : 64
        : formato === 'story'
          ? temFoto
            ? 50
            : 58
          : formato === 'quadrado'
            ? temFoto
              ? 42
              : 50
            : ehPaisagem
              ? 42
              : temFoto
                ? 46
                : 54;

  const tituloMin = ehPaisagem ? 34 : 40;
  const modulos = obterModulosSlide(slide);
  const ehDoisColunas =
    (temFoto && (formato === 'quadrado' || ehPaisagem)) ||
    (usaPainelAltDisponivel && ehPaisagem);
  const rodChamadaBruta = slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.';
  const rodDetalheBruto =
    slide.rodapeDetalhe ||
    'Retire na Sala D3 · seg–sex, 07h30–21h00 · documento com foto';
  const rodBioBruta = 'Acervo completo: link na bio';

  // Retirar fachadas e "Entre Trilhos e Memórias" apenas em "aguardando" 4:5 e 9:16 (e paisagem)
  const desativarFachadas =
    ehPaisagem || (ehAguardando && (formato === 'feed' || formato === 'story'));
  const faixaPatrimonialSpec = desativarFachadas
    ? { ativa: false, altura: 0, gapAcima: 0, gapAbaixo: 0, escalaCasarao: 0, escalaRotunda: 0, fontEditorial: 0 }
    : formato === 'story'
      ? { ativa: true, altura: 118, gapAcima: 20, gapAbaixo: 18, escalaCasarao: 1.08, escalaRotunda: 1.08, fontEditorial: 24 }
      : formato === 'quadrado'
        ? { ativa: true, altura: 70, gapAcima: 14, gapAbaixo: 12, escalaCasarao: 0.72, escalaRotunda: 0.74, fontEditorial: 22 }
        : { ativa: true, altura: 96, gapAcima: 20, gapAbaixo: 18, escalaCasarao: 0.94, escalaRotunda: 0.96, fontEditorial: 22 };

  const seloTexto = resolverSeloTextoPost(slide);
  const seloFontSize = ehPaisagem ? 18 : 30;
  const seloFonteCss = `700 ${seloFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  const seloTextoW = medirTexto(seloTexto, seloFonteCss);
  const seloPadEsq = ehPaisagem ? 36 : 48;
  const seloPadDir = ehPaisagem ? 18 : 24;
  const seloW = Math.round(seloTextoW + seloPadEsq + seloPadDir);

  function tentarComRodape(ocultarBioRodape: boolean) {
    const rodPadTop = ehPaisagem ? 6 : formato === 'quadrado' ? 12 : 16;
    const rodTituloFont = ehPaisagem ? 18 : formato === 'story' ? 24 : 22;
    const rodDetalheFont = ehPaisagem ? 17 : formato === 'story' ? 32 : 30;
    const rodBioFont = ehPaisagem ? 17 : formato === 'story' ? 24 : 22;
    const rodTituloH = Math.round(rodTituloFont * 1.18);
    const rodDetalheLineH = Math.round(rodDetalheFont * 1.18);
    const rodBioLineH = Math.round(rodBioFont * 1.2);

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

    const rodMargemDirSegura = ehPaisagem ? 12 : 0;
    const rodTextoMaxW = Math.max(
      160,
      areaW - rodMargemDirSegura - (rodLogoW > 0 ? rodLogoW + 18 : 0)
    );
    const rodChamadaFonteCss = `800 ${rodTituloFont}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    const rodDetalheFonteCss = `500 ${rodDetalheFont}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    const rodBioFonteCss = `500 ${rodBioFont}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    const rodEditorialFonteCss = `italic 500 17px ${TIPOGRAFIA_SIGAP.editorial.stack}`;
    const rodEditorialW = ehPaisagem
      ? medirTexto('Entre Trilhos e Memórias', rodEditorialFonteCss)
      : 0;
    const rodChamadaMaxW = ehPaisagem
      ? Math.max(220, rodTextoMaxW - rodEditorialW - 24)
      : rodTextoMaxW;
    const rodChamadaBrutas = quebrarLinhas(
      medirTexto,
      rodChamadaFonteCss,
      rodChamadaBruta,
      rodChamadaMaxW,
      ehPaisagem ? 1 : 2
    ).linhas;
    const rodChamadaLinhasTxt = ehAguardando
      ? evitarPalavraOrfaLinhas(
          rodChamadaBrutas,
          medirTexto,
          rodChamadaFonteCss,
          rodChamadaMaxW
        )
      : rodChamadaBrutas;

    const rodChamadaW =
      rodChamadaLinhasTxt.length === 1
        ? medirTexto(rodChamadaLinhasTxt[0], rodChamadaFonteCss)
        : rodChamadaMaxW;

    const rodDetalheLinhasTxt = ehAguardando
      ? quebrarInstrucaoRodape(
          medirTexto,
          rodDetalheFonteCss,
          rodDetalheBruto,
          rodTextoMaxW,
          ehPaisagem ? 1 : 2
        )
      : (
          quebrarLinhas(
            medirTexto,
            rodDetalheFonteCss,
            rodDetalheBruto,
            rodTextoMaxW,
            ehPaisagem ? 1 : 2
          ).linhas.length > 0
            ? quebrarLinhas(
                medirTexto,
                rodDetalheFonteCss,
                rodDetalheBruto,
                rodTextoMaxW,
                ehPaisagem ? 1 : 2
              ).linhas
            : [rodDetalheBruto]
        )
          .map((ln) => ln.replace(/^\s*·\s*|\s*·\s*$/g, '').trim())
          .filter(Boolean);
    const rodDetalheW =
      rodDetalheLinhasTxt.length > 0
        ? Math.max(...rodDetalheLinhasTxt.map((ln) => medirTexto(ln, rodDetalheFonteCss)))
        : 0;

    const paisagemEditorialNoRodape =
      ehPaisagem && rodChamadaW + 24 + rodEditorialW <= rodTextoMaxW;
    const paisagemRodapeEmLinha = false;

    const numChamadaLinhas = Math.max(1, rodChamadaLinhasTxt.length);
    const numDetalheLinhas = Math.max(1, rodDetalheLinhasTxt.length);
    const bioAtiva = !ehPaisagem && !ocultarBioRodape;
    const rodTextosH =
      numChamadaLinhas * rodTituloH +
      numDetalheLinhas * rodDetalheLineH +
      (bioAtiva ? rodBioLineH : 0) +
      (ehPaisagem ? 2 : 4);

    const rodContentH = Math.max(rodTextosH, rodLogoH);
    const rodTopY = H - padBottom - rodContentH - rodPadTop;

    const gapBlocos = ehPaisagem ? 18 : formato === 'quadrado' ? 20 : 24;
    const midTop = cabBottomY + gapBlocos;
    const reservaFaixa = faixaPatrimonialSpec.ativa
      ? faixaPatrimonialSpec.gapAcima + faixaPatrimonialSpec.altura + faixaPatrimonialSpec.gapAbaixo
      : gapBlocos;
    const midBottom = rodTopY - reservaFaixa;
    const midH = Math.max(80, midBottom - midTop);

    const seloH = ehPaisagem ? 32 : 48;
    const fotoColLargura = ehPaisagem ? 292 : 336;
    const painelColLargura = 264;
    const colGap = ehPaisagem ? 22 : 24;

    function medirEstado(opts: {
      tituloFont: number;
      compacto: boolean;
      clamp3: boolean;
      ocultarDesc: boolean;
      ocultarPainelAlt: boolean;
    }) {
      const gapSeloCard = seloDentroDoCartao
        ? 0
        : opts.compacto
          ? ehPaisagem
            ? 6
            : 12
          : ehPaisagem
            ? 8
            : formato === 'quadrado'
              ? 14
              : 16;
      const cardMaxH = seloDentroDoCartao
        ? Math.max(40, midH - indicadorReservaTopo)
        : Math.max(40, midH - seloH - gapSeloCard);
      const cardPadX = opts.compacto
        ? ehPaisagem
          ? 20
          : 28
        : ehPaisagem
          ? 24
          : formato === 'quadrado'
            ? 30
            : 34;
      const ehStorySemFotoLista = formato === 'story' && !temFoto && !temLista;
      const cardPadY = opts.compacto
        ? ehPaisagem
          ? 12
          : 16
        : ehPaisagem
          ? 14
          : ehStorySemFotoLista
            ? 30
            : formato === 'quadrado'
              ? 20
              : 24;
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

      const tituloLineH = Math.round(opts.tituloFont * (opts.compacto ? 1.06 : 1.12));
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
            : 24;
      const descLineH = Math.round(descFontSize * (opts.compacto ? 1.24 : 1.32));
      const descAtiva = opts.ocultarDesc ? '' : descOriginal;
      const descFonteCss = `400 ${descFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      // Em "aguardando", nunca cortar a descrição com reticências
      const maxLinhasDesc = ehAguardando ? 24 : ehPaisagem ? 2 : 3;
      const resDesc = descAtiva
        ? quebrarLinhas(
            medirTexto,
            descFonteCss,
            descAtiva,
            textoAreaW,
            maxLinhasDesc
          )
        : { linhas: [], truncado: false };

      const codigoH = opts.compacto
        ? ehPaisagem
          ? 30
          : 46
        : ehPaisagem
          ? 34
          : 48;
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
            : 10;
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
          ? 48
          : formato === 'story'
            ? 66
            : 54;
      const listaBlocoH =
        listaRows > 0
          ? ehListaPaisagemColunas
            ? listaRows * listaRowH - 6
            : listaRows * listaRowH + (opts.compacto ? 8 : 12)
          : 0;

      // Piso tipográfico nos 3 formatos prioritários: essencial >= 30px, secundário >= 22px
      const metaFontSize = ehPaisagem
        ? opts.compacto
          ? 19
          : 21
        : formato === 'story'
          ? ehStorySemFotoLista
            ? 34
            : 32
          : 30;
      const metaLabelSize = ehPaisagem
        ? opts.compacto
          ? 16
          : 18
        : 22;
      const metaLineH = ehPaisagem
        ? opts.compacto
          ? 25
          : 28
        : Math.round(metaFontSize * 1.22);
      const metaRotFonteCss = `600 ${metaLabelSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const metaRotUpperFonteCss = `700 ${metaLabelSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const metaValFonteCss = `700 ${metaFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;

      const ehObjetoComLocal = modulos.some((m) => ehRotuloLocalObjeto(m.rotulo));

      let metaBlocoH = 0;
      let modoModulos:
        | 'paisagem_inline'
        | 'lista_duas_colunas'
        | 'grade_colunas'
        | 'linha_unica_card' = 'grade_colunas';
      let valorLinhaHGrade = Math.round(metaFontSize * 1.2);

      const celulasPreCalculadas: {
        relX: number;
        relY: number;
        largura: number;
        altura: number;
        padX: number;
        padY: number;
        rotuloUpper: string;
        rotuloFonteCss: string;
        rotuloCor: string;
        rotuloXOffset: number;
        rotuloYOffset: number;
        iconeTam: number;
        iconeTipo: 'map_pin' | 'clock' | 'calendar' | null;
        valorYOffset: number;
        valorLinhas: string[];
        valorFonteCss: string;
        valorLinhaH: number;
        corBarra: string;
      }[] = [];

      const paisagemPreCalculado: {
        iconeTam: number;
        iconeTipo: 'map_pin' | 'clock' | 'calendar' | null;
        iconeCorTraco?: string;
        iconeRelX: number;
        iconeRelY: number;
        rotulo: string;
        rotuloFonteCss: string;
        rotuloCor: string;
        wRot: number;
        relX: number;
        relY: number;
        valorLinhas: { texto: string; relX: number; relY: number }[];
      }[] = [];

      const listaColPreCalculada: {
        iconeTam: number;
        iconeRelY: number;
        rotulo: string;
        rotuloFonteCss: string;
        rotuloCor: string;
        wRot: number;
        relY: number;
        valorLinhas: { texto: string; relX: number; relY: number }[];
      }[] = [];

      let linhaUnicaPreCalculada: null | {
        iconeTam: number;
        iconeRelY: number;
        rotulo: string;
        rotuloFonteCss: string;
        rotuloRelX: number;
        rotuloRelY: number;
        valorFonteCss: string;
        valorLinhas: { texto: string; relX: number; relY: number }[];
      } = null;

      if (ehPaisagem) {
        modoModulos = 'paisagem_inline';
        let curX = 0;
        let curY = 2;
        let linhasUsadas = 0;

        if (ehObjetoComLocal) {
          const localIdx = modulos.findIndex((m) => ehRotuloLocalObjeto(m.rotulo));
          const localMod = modulos[localIdx];
          const outrosModulos = modulos.filter((_, i) => i !== localIdx);
          const iconeTam = opts.compacto ? 16 : 18;
          const rotLocal = `${localMod.rotulo.toUpperCase()}:`;
          const rotLocalFonteCss = `700 ${opts.compacto ? 14 : 15}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
          const wRotLocal = medirTexto(rotLocal, rotLocalFonteCss);
          const rotRelX = iconeTam + 7;
          const inlineValRelX = rotRelX + wRotLocal + 8;
          const valorLocalTexto = (localMod.valor || '').trim() || FALLBACK_LOCAL_NAO_INFORMADO;
          const wValLocal = medirTexto(valorLocalTexto, metaValFonteCss);

          if (inlineValRelX + wValLocal <= textoAreaW) {
            paisagemPreCalculado.push({
              iconeTam,
              iconeTipo: 'map_pin',
              iconeRelX: 0,
              iconeRelY: curY + 2,
              rotulo: rotLocal,
              rotuloFonteCss: rotLocalFonteCss,
              rotuloCor: PALETA_SIGAP.verdeHistorico,
              wRot: wRotLocal,
              relX: rotRelX,
              relY: curY + 2,
              valorLinhas: [
                {
                  texto: valorLocalTexto,
                  relX: inlineValRelX,
                  relY: curY,
                },
              ],
            });
            curY += metaLineH + 3;
            linhasUsadas += 1;
          } else {
            const rotLineH = Math.round(metaLineH * 0.84);
            const wrapped = quebrarLinhas(
              medirTexto,
              metaValFonteCss,
              valorLocalTexto,
              textoAreaW,
              8
            ).linhas;
            const linhasEfetivas = wrapped.length > 0 ? wrapped : [valorLocalTexto];
            paisagemPreCalculado.push({
              iconeTam,
              iconeTipo: 'map_pin',
              iconeRelX: 0,
              iconeRelY: curY + 1,
              rotulo: rotLocal,
              rotuloFonteCss: rotLocalFonteCss,
              rotuloCor: PALETA_SIGAP.verdeHistorico,
              wRot: wRotLocal,
              relX: rotRelX,
              relY: curY + 1,
              valorLinhas: linhasEfetivas.map((ln, idx) => ({
                texto: ln,
                relX: 0,
                relY: curY + rotLineH + idx * metaLineH,
              })),
            });
            curY += rotLineH + linhasEfetivas.length * metaLineH + 3;
            linhasUsadas += 1 + linhasEfetivas.length;
          }

          curX = 0;
          for (const m of outrosModulos) {
            const rotTrim = m.rotulo.trim().toLowerCase();
            const iconeTipoOutro: 'clock' | 'calendar' | null =
              rotTrim === 'turno'
                ? 'clock'
                : rotTrim === 'data' || rotTrim === 'devolvido em'
                  ? 'calendar'
                  : null;
            const iconeOutroTam = iconeTipoOutro ? (opts.compacto ? 14 : 15) : 0;
            const offsetIcone = iconeOutroTam > 0 ? iconeOutroTam + 6 : 0;
            const ehSituacaoSucesso =
              ehDevolvido && (rotTrim === 'situação' || rotTrim === 'devolvido em');
            const corRotOutro = ehSituacaoSucesso
              ? PALETA_SIGAP.verdeTextoClaro
              : PALETA_SIGAP.textoSuave;
            const corIconeOutro = ehSituacaoSucesso
              ? PALETA_SIGAP.verdeAcao
              : PALETA_SIGAP.verdeHistorico;

            const rot = `${m.rotulo}:`;
            const wRot = medirTexto(rot, metaRotFonteCss);
            const wVal = medirTexto(m.valor, metaValFonteCss);
            const espDisp = Math.max(40, textoAreaW - offsetIcone - wRot - 8);
            if (offsetIcone + wRot + 8 + wVal > textoAreaW) {
              if (curX > 0) {
                curY += metaLineH;
                curX = 0;
              }
              const wrapped = quebrarLinhas(
                medirTexto,
                metaValFonteCss,
                m.valor,
                espDisp,
                4
              ).linhas;
              const linhasEfetivas = wrapped.length > 0 ? wrapped : [m.valor];
              paisagemPreCalculado.push({
                iconeTam: iconeOutroTam,
                iconeTipo: iconeTipoOutro,
                iconeCorTraco: corIconeOutro,
                iconeRelX: curX,
                iconeRelY: curY + Math.max(1, Math.round((metaLineH - iconeOutroTam) / 2)) - 2,
                rotulo: rot,
                rotuloFonteCss: metaRotFonteCss,
                rotuloCor: corRotOutro,
                wRot,
                relX: curX + offsetIcone,
                relY: curY,
                valorLinhas: linhasEfetivas.map((ln, idx) => ({
                  texto: ln,
                  relX: curX + offsetIcone + wRot + 8,
                  relY: curY + idx * metaLineH,
                })),
              });
              curY += linhasEfetivas.length * metaLineH;
              curX = 0;
            } else {
              if (curX + offsetIcone + wRot + 8 + wVal > textoAreaW && curX > 0) {
                curY += metaLineH;
                curX = 0;
              }
              paisagemPreCalculado.push({
                iconeTam: iconeOutroTam,
                iconeTipo: iconeTipoOutro,
                iconeCorTraco: corIconeOutro,
                iconeRelX: curX,
                iconeRelY: curY + Math.max(1, Math.round((metaLineH - iconeOutroTam) / 2)) - 2,
                rotulo: rot,
                rotuloFonteCss: metaRotFonteCss,
                rotuloCor: corRotOutro,
                wRot,
                relX: curX + offsetIcone,
                relY: curY,
                valorLinhas: [
                  {
                    texto: m.valor,
                    relX: curX + offsetIcone + wRot + 8,
                    relY: curY,
                  },
                ],
              });
              curX += offsetIcone + wRot + 8 + wVal + 18;
            }
          }
          metaBlocoH = curX > 0 ? curY + metaLineH : curY;
        } else {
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
                iconeTam: 0,
                iconeTipo: null,
                iconeRelX: 0,
                iconeRelY: 0,
                rotulo: rot,
                rotuloFonteCss: metaRotFonteCss,
                rotuloCor: PALETA_SIGAP.textoSuave,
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
                iconeTam: 0,
                iconeTipo: null,
                iconeRelX: 0,
                iconeRelY: 0,
                rotulo: rot,
                rotuloFonteCss: metaRotFonteCss,
                rotuloCor: PALETA_SIGAP.textoSuave,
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
        }
      } else if (ehAguardando && (formato === 'feed' || formato === 'story')) {
        // "aguardando" em 4:5 e 9:16: "Encontrado em: local · data · turno" em uma linha (quebrar se não couber)
        modoModulos = 'linha_unica_card';
        const localMod = modulos.find((m) => ehRotuloLocalObjeto(m.rotulo));
        const localSeguro = (localMod?.valor || slide.local || '').trim() || FALLBACK_LOCAL_NAO_INFORMADO;
        const turnoMod = modulos.find((m) => m.rotulo.trim().toLowerCase() === 'turno');
        const dataMod = modulos.find((m) => m.rotulo.trim().toLowerCase() === 'data');
        const dataTexto = dataMod?.valor || formatarDataBrSimples(slide.dataAchado);
        const turnoTexto = turnoMod?.valor || slide.turno;
        const valorUnico = `${localSeguro} · ${dataTexto} · ${turnoTexto}`;

        const rotTexto = 'Encontrado em:';
        const rotFontSize = 22;
        const rotFonteCss = `600 ${rotFontSize}px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
        const valFontSize = formato === 'story' ? (ehStorySemFotoLista ? 34 : 32) : 30;
        const valFonteCss = `700 ${valFontSize}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        const valLinhaH = Math.round(valFontSize * 1.24);
        const iconeTam = formato === 'story' ? 24 : 22;
        const rotRelX = iconeTam + 8;
        const wRot = medirTexto(rotTexto, rotFonteCss);
        const inlineRelX = rotRelX + wRot + 10;
        const wVal = medirTexto(valorUnico, valFonteCss);
        const padTopMeta = 12;

        if (inlineRelX + wVal <= textoAreaW) {
          linhaUnicaPreCalculada = {
            iconeTam,
            iconeRelY: padTopMeta + Math.max(0, Math.round((valLinhaH - iconeTam) / 2)),
            rotulo: rotTexto,
            rotuloFonteCss: rotFonteCss,
            rotuloRelX: rotRelX,
            rotuloRelY: padTopMeta + Math.max(0, Math.round((valLinhaH - rotFontSize) / 2)),
            valorFonteCss: valFonteCss,
            valorLinhas: [{ texto: valorUnico, relX: inlineRelX, relY: padTopMeta }],
          };
          metaBlocoH = padTopMeta + valLinhaH;
        } else {
          const rotLinhaH = 26;
          const wrapped = quebrarLinhas(
            medirTexto,
            valFonteCss,
            valorUnico,
            textoAreaW,
            6
          ).linhas;
          const linhasEf = wrapped.length > 0 ? wrapped : [valorUnico];
          linhaUnicaPreCalculada = {
            iconeTam,
            iconeRelY: padTopMeta + Math.max(0, Math.round((rotLinhaH - iconeTam) / 2)),
            rotulo: rotTexto,
            rotuloFonteCss: rotFonteCss,
            rotuloRelX: rotRelX,
            rotuloRelY: padTopMeta + Math.max(0, Math.round((rotLinhaH - rotFontSize) / 2)),
            valorFonteCss: valFonteCss,
            valorLinhas: linhasEf.map((ln, idx) => ({
              texto: ln,
              relX: 0,
              relY: padTopMeta + rotLinhaH + 4 + idx * valLinhaH,
            })),
          };
          metaBlocoH = padTopMeta + rotLinhaH + 4 + linhasEf.length * valLinhaH;
        }
      } else if (ehObjetoComLocal) {
        // 1:1 (e demais templates com local): grade Bento 1+2 padronizada com piso >= 30px / >= 22px
        modoModulos = 'grade_colunas';
        const localIdx = modulos.findIndex((m) => ehRotuloLocalObjeto(m.rotulo));
        const localMod = modulos[localIdx];
        const outrosModulos = modulos.filter((_, i) => i !== localIdx).slice(0, 2);
        const ehStory = formato === 'story';
        const ehQuadrado = formato === 'quadrado';

        const cellOffsetY = opts.compacto ? 6 : 8;
        const padXCel = ehQuadrado ? 14 : 16;
        const padYCel = ehQuadrado
          ? opts.compacto
            ? 8
            : 10
          : opts.compacto
            ? 10
            : 12;
        const iconeTam = ehStory ? 22 : 20;
        const rotLabelSize = 22;
        const rotFonteCss = `700 ${rotLabelSize}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        const rotLinhaH = 25;

        const valFontPx = ehStory ? (ehStorySemFotoLista ? 34 : 32) : 30;
        const localValFonteCss = `800 ${valFontPx}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        const row2ValFonteCss = `700 ${valFontPx}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        const valLinhaH = Math.round(valFontPx * 1.18);
        const gapRotVal = 4;

        const localTextoSeguro = (localMod.valor || '').trim() || FALLBACK_LOCAL_NAO_INFORMADO;
        const localValLinhasRaw = quebrarLinhas(
          medirTexto,
          localValFonteCss,
          localTextoSeguro,
          Math.max(80, textoAreaW - padXCel * 2),
          5
        ).linhas;
        const localValLinhas =
          localValLinhasRaw.length > 0 ? localValLinhasRaw : [localTextoSeguro];
        const row1H =
          padYCel * 2 + rotLinhaH + gapRotVal + localValLinhas.length * valLinhaH;

        celulasPreCalculadas.push({
          relX: 0,
          relY: 0,
          largura: textoAreaW,
          altura: row1H,
          padX: padXCel,
          padY: padYCel,
          rotuloUpper: localMod.rotulo.toUpperCase(),
          rotuloFonteCss: rotFonteCss,
          rotuloCor: PALETA_SIGAP.verdeHistorico,
          rotuloXOffset: padXCel + iconeTam + 8,
          rotuloYOffset: padYCel + Math.max(0, Math.round((iconeTam - rotLabelSize) / 2)),
          iconeTam,
          iconeTipo: 'map_pin',
          valorYOffset: padYCel + rotLinhaH + gapRotVal,
          valorLinhas: localValLinhas,
          valorFonteCss: localValFonteCss,
          valorLinhaH: valLinhaH,
          corBarra: PALETA_SIGAP.vermelhoInstitucional,
        });

        let row2H = 0;
        const gapRows = ehQuadrado ? (opts.compacto ? 8 : 10) : 12;
        if (outrosModulos.length > 0) {
          const colsRow2 = outrosModulos.length;
          const colGapMeta = ehQuadrado ? 10 : 12;
          const row2CellW = Math.floor(
            (textoAreaW - colGapMeta * (colsRow2 - 1)) / colsRow2
          );

          let maxLinesRow2 = 1;
          const row2Tmp = outrosModulos.map((m) => {
            const vLinhas = quebrarLinhas(
              medirTexto,
              row2ValFonteCss,
              m.valor,
              Math.max(60, row2CellW - padXCel * 2),
              4
            ).linhas;
            const linhasEf = vLinhas.length > 0 ? vLinhas : [m.valor];
            maxLinesRow2 = Math.max(maxLinesRow2, linhasEf.length);
            return { m, linhasEf };
          });
          row2H = padYCel * 2 + rotLinhaH + gapRotVal + maxLinesRow2 * valLinhaH;

          row2Tmp.forEach((entry, idx) => {
            const isUltimo = idx === row2Tmp.length - 1;
            const cxRel = idx * (row2CellW + colGapMeta);
            const cellWAtual = isUltimo ? textoAreaW - cxRel : row2CellW;
            const rotTrim = entry.m.rotulo.trim().toLowerCase();
            const iconeTipoCell: 'clock' | 'calendar' | null =
              rotTrim === 'turno'
                ? 'clock'
                : rotTrim === 'data' || rotTrim === 'devolvido em'
                  ? 'calendar'
                  : null;
            const ehSituacaoSucesso =
              ehDevolvido && (rotTrim === 'situação' || rotTrim === 'devolvido em');
            celulasPreCalculadas.push({
              relX: cxRel,
              relY: row1H + gapRows,
              largura: cellWAtual,
              altura: row2H,
              padX: padXCel,
              padY: padYCel,
              rotuloUpper: entry.m.rotulo.toUpperCase(),
              rotuloFonteCss: rotFonteCss,
              rotuloCor: ehSituacaoSucesso ? PALETA_SIGAP.verdeTextoClaro : PALETA_SIGAP.textoSuave,
              rotuloXOffset: padXCel + (iconeTipoCell ? iconeTam + 7 : 0),
              rotuloYOffset:
                padYCel +
                (iconeTipoCell ? Math.max(0, Math.round((iconeTam - rotLabelSize) / 2)) : 0),
              iconeTam: iconeTipoCell ? iconeTam : 0,
              iconeTipo: iconeTipoCell,
              valorYOffset: padYCel + rotLinhaH + gapRotVal,
              valorLinhas: entry.linhasEf,
              valorFonteCss: row2ValFonteCss,
              valorLinhaH: valLinhaH,
              corBarra: ehSituacaoSucesso
                ? PALETA_SIGAP.verdeAcao
                : PALETA_SIGAP.verdeHistorico,
            });
          });
        }

        valorLinhaHGrade = valLinhaH;
        metaBlocoH = cellOffsetY + row1H + (outrosModulos.length > 0 ? gapRows + row2H : 0);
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
            iconeTam: 0,
            iconeRelY: 0,
            rotulo: rot,
            rotuloFonteCss: metaRotFonteCss,
            rotuloCor: PALETA_SIGAP.textoSuave,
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
        const cellPadX = formato === 'quadrado' ? 14 : 16;
        const cellPadY = opts.compacto ? 9 : 12;
        const rotLabelSizeCom = 22;
        const rotFonteCom = `700 ${rotLabelSizeCom}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        const valFonteCom = `700 ${metaFontSize}px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
        valorLinhaHGrade = Math.round(metaFontSize * 1.18);
        const tmpCels = modulos.slice(0, 3).map((m, idx) => {
          const valorLinhasRaw = quebrarLinhas(
            medirTexto,
            valFonteCom,
            m.valor,
            Math.max(60, cellW - cellPadX * 2),
            4
          ).linhas;
          const valorLinhas = valorLinhasRaw.length > 0 ? valorLinhasRaw : [m.valor];
          maxLinesCell = Math.max(maxLinesCell, valorLinhas.length);
          return {
            m,
            idx,
            valorLinhas,
          };
        });
        const cellH = cellPadY * 2 + 25 + 4 + maxLinesCell * valorLinhaHGrade;
        tmpCels.forEach(({ m, idx, valorLinhas }) => {
          celulasPreCalculadas.push({
            relX: idx * (cellW + colGapMeta),
            relY: 0,
            largura: cellW,
            altura: cellH,
            padX: cellPadX,
            padY: cellPadY,
            rotuloUpper: m.rotulo.toUpperCase(),
            rotuloFonteCss: rotFonteCom,
            rotuloCor: PALETA_SIGAP.textoSuave,
            rotuloXOffset: cellPadX,
            rotuloYOffset: cellPadY,
            iconeTam: 0,
            iconeTipo: null,
            valorYOffset: cellPadY + 29,
            valorLinhas,
            valorFonteCss: valFonteCom,
            valorLinhaH: valorLinhaHGrade,
            corBarra:
              idx === 0 ? PALETA_SIGAP.vermelhoInstitucional : PALETA_SIGAP.verdeHistorico,
          });
        });
        metaBlocoH = (opts.compacto ? 8 : 10) + cellH;
      }

      const painelAltTopoH =
        painelAltAtivo && !ehPaisagem
          ? opts.compacto
            ? formato === 'story'
              ? 76
              : formato === 'quadrado'
                ? 48
                : 62
            : formato === 'story'
              ? 92
              : formato === 'quadrado'
                ? 56
                : 74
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
            ? 162
            : temFoto
              ? 198
              : 196
          : opts.compacto
            ? 240
            : 296;
        conteudoTextoH = Math.max(conteudoTextoH, minColH);
      }

      if (ehListaPaisagemColunas && listaBlocoH > 0) {
        conteudoTextoH = Math.max(conteudoTextoH, listaBlocoH);
      }

      const gapAbaixoTopoVisual = opts.compacto ? 12 : 16;

      // Em "aguardando" 4:5 e 9:16: altura acompanha a proporção da foto até ~620 px (4:5) e 630 px (9:16),
      // aproveitando o espaço livre abaixo do cartão sem invadir zona segura nem encostar no rodapé.
      let fotoTopoH = 0;
      if (temFoto && !ehDoisColunasEfetivo) {
        if (ehAguardando) {
          const fotoBoxW = areaW - cardPadX * 2;
          const tetoFotoAguardando = formato === 'story' ? 630 : 620;
          const pisoFotoAguardando = 200;
          const alturaProporcional =
            fotoDimensoes && fotoDimensoes.largura > 0 && fotoDimensoes.altura > 0
              ? Math.round((fotoBoxW * fotoDimensoes.altura) / fotoDimensoes.largura)
              : tetoFotoAguardando;
          const fotoAlvoH = Math.min(
            tetoFotoAguardando,
            Math.max(pisoFotoAguardando, alturaProporcional)
          );
          if (opts.compacto) {
            const espacoDisponivelFoto =
              cardMaxH - (cardPadY * 2 + 6 + gapAbaixoTopoVisual + conteudoTextoH);
            const pisoCompacto = Math.min(fotoAlvoH, 420);
            fotoTopoH = Math.max(
              pisoCompacto,
              Math.min(fotoAlvoH, espacoDisponivelFoto)
            );
          } else {
            fotoTopoH = fotoAlvoH;
          }
        } else {
          fotoTopoH = opts.compacto
            ? formato === 'story'
              ? 260
              : 235
            : formato === 'story'
              ? 320
              : 290;
        }
      }

      const topoVisualH = fotoTopoH > 0 ? fotoTopoH : painelAltTopoH;
      const cardNeededH =
        cardPadY * 2 +
        6 +
        topoVisualH +
        (topoVisualH > 0 ? gapAbaixoTopoVisual : 0) +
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
        linhaUnicaPreCalculada,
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
      for (let f = Math.min(escolhido.tituloFont, tituloInicial); f >= tituloMin; f -= 2) {
        escolhido = medirEstado({
          tituloFont: f,
          compacto: true,
          clamp3: false,
          ocultarDesc: false,
          ocultarPainelAlt: false,
        });
        if (escolhido.cabe) break;
      }
    }

    if (ehAguardando) {
      // Em "aguardando", nunca cortar descrição com reticências: se não couber inteira, omitir inteira
      if (!escolhido.cabe && descOriginal) {
        for (let f = tituloInicial; f >= tituloMin; f -= 2) {
          escolhido = medirEstado({
            tituloFont: f,
            compacto: false,
            clamp3: false,
            ocultarDesc: true,
            ocultarPainelAlt: false,
          });
          if (escolhido.cabe) break;
        }
      }

      if (!escolhido.cabe && descOriginal) {
        for (let f = tituloInicial; f >= tituloMin; f -= 2) {
          escolhido = medirEstado({
            tituloFont: f,
            compacto: true,
            clamp3: false,
            ocultarDesc: true,
            ocultarPainelAlt: false,
          });
          if (escolhido.cabe) break;
        }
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
    } else {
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
    }

    return {
      ocultarBioRodape,
      bioAtiva,
      paisagemRodapeEmLinha,
      paisagemEditorialNoRodape,
      rodEditorialFonteCss,
      rodEditorialW,
      rodPadTop,
      rodTituloFont,
      rodDetalheFont,
      rodBioFont,
      rodTituloH,
      rodDetalheLineH,
      rodBioLineH,
      rodLogoW,
      rodLogoH,
      rodTopY,
      rodChamadaFonteCss,
      rodDetalheFonteCss,
      rodBioFonteCss,
      rodChamadaLinhasTxt,
      rodDetalheLinhasTxt,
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
    if (
      semBio.cabe ||
      semBio.cardNeededH < layoutFinal.cardNeededH ||
      (layoutFinal.ocultarDesc && !semBio.ocultarDesc)
    ) {
      layoutFinal = semBio;
    }
  }

  // Ancoragem vertical intencional por formato
  const blocoTotalH =
    (seloDentroDoCartao
      ? indicadorReservaTopo
      : layoutFinal.seloH + layoutFinal.gapSeloCard) + layoutFinal.cardH;
  const sobraVertical = Math.max(0, layoutFinal.midH - blocoTotalH);
  const deslocamentoTopo = ehPaisagem
    ? Math.round(sobraVertical / 2)
    : formato === 'quadrado'
      ? Math.min(44, Math.round(sobraVertical * 0.3))
      : Math.min(formato === 'story' ? 40 : 34, Math.round(sobraVertical * 0.25));
  const inicioY = layoutFinal.midTop + deslocamentoTopo;

  // Cartão principal branco
  const cardX = padX;
  const cardY = seloDentroDoCartao
    ? inicioY + indicadorReservaTopo
    : inicioY + layoutFinal.seloH + layoutFinal.gapSeloCard;
  const cardW = areaW;
  const cardH = layoutFinal.cardH;
  const cardRaio = ehPaisagem ? 14 : 20;
  const barraTopoW1 = Math.round(
    cardW * TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.proporcaoPrincipal
  );

  let cursorX = cardX + layoutFinal.cardPadX;
  let cursorY = cardY + 6 + layoutFinal.cardPadY;

  // Foto do objeto (4:5 e 9:16 no topo; 1:1 na coluna esquerda; paisagem na coluna direita)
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
  const fotoModoAjuste: 'cover' | 'contain' = ehAguardando ? 'contain' : 'cover';

  // Painel patrimonial alternativo (não exibido em "aguardando")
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

    const etiquetaInstitucional = slide.documentoPessoal
      ? 'SIGILO · LGPD'
      : ehDevolvido
        ? 'VIA LIVRE · SIGAP'
        : 'ACERVO · SIGAP';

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
      corAcento: PALETA_SIGAP.vermelhoInstitucional,
      corSecundaria: PALETA_SIGAP.verdeHistorico,
      corTraco: PALETA_SIGAP.verdeHistorico,
      corTexto: PALETA_SIGAP.textoPrincipal,
      corSubtexto: PALETA_SIGAP.textoSecundario,
      desenhoRotunda: ehPaisagem,
      etiquetaInstitucional,
      tituloSelo: '',
      subtituloTexto: '',
      editorialTexto: null,
      editorialFonteCss: `italic 500 ${ehPaisagem ? 17 : 22}px ${TIPOGRAFIA_SIGAP.editorial.stack}`,
      monoFonteCss: `600 ${ehPaisagem ? 15 : 22}px ${TIPOGRAFIA_SIGAP.mono.stack}`,
      seloFonteCss: `800 ${ehPaisagem ? 17 : 22}px ${TIPOGRAFIA_SIGAP.titulo.stack}`,
      subtituloFonteCss: `500 ${ehPaisagem ? 15 : 22}px ${TIPOGRAFIA_SIGAP.corpo.stack}`,
    };
  }

  if (temFoto) {
    if (layoutFinal.ehDoisColunasEfetivo && !fotoNaDireita) {
      cursorX = cardX + layoutFinal.cardPadX + layoutFinal.fotoColLargura + layoutFinal.colGap;
    } else if (!layoutFinal.ehDoisColunasEfetivo) {
      cursorY += layoutFinal.fotoTopoH + (layoutFinal.compacto ? 12 : 16);
    }
  } else if (layoutFinal.painelAltAtivo && !ehPaisagem && layoutFinal.painelAltTopoH > 0) {
    cursorY += layoutFinal.painelAltTopoH + (layoutFinal.compacto ? 12 : 16);
  }

  const temDimFoto = Boolean(
    temFoto && fotoDimensoes && fotoDimensoes.largura > 0 && fotoDimensoes.altura > 0
  );
  const recorteCover =
    fotoModoAjuste === 'cover' && temDimFoto && fotoDimensoes
      ? calcularRecorteCover(fotoDimensoes.largura, fotoDimensoes.altura, fotoW, fotoH)
      : null;
  const destinoContain =
    fotoModoAjuste === 'contain' && temDimFoto && fotoDimensoes
      ? calcularDestinoContain(
          fotoDimensoes.largura,
          fotoDimensoes.altura,
          fotoX,
          fotoY,
          fotoW,
          fotoH
        )
      : null;

  // Placa do código (piso >= 30px nos 3 formatos prioritários; marcador #B45309 em "aguardando")
  const aguToken = TOKENS_POST_INSTAGRAM_SIGAP.semaforoStatus.aguardando;
  const codTexto = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  const codFontSize = ehPaisagem ? 21 : 30;
  const codFonteCss = `600 ${codFontSize}px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const codTextW = medirTexto(codTexto, codFonteCss);
  const codPadEsq = ehPaisagem ? 30 : 42;
  const codPadDir = ehPaisagem ? 14 : 18;
  const codPlacaW = Math.round(codTextW + codPadEsq + codPadDir);
  const codPlacaX = cursorX;
  const codPlacaY = cursorY;

  const codSubTexto =
    slide.subtituloCodigo ||
    (slide.documentoPessoal ? 'SIGILO LGPD' : ehDevolvido ? 'VIA LIVRE' : '');
  const codSubFonteCss = `600 22px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  const codSubW = !ehPaisagem && !ehAguardando ? medirTexto(codSubTexto, codSubFonteCss) : 0;
  const codSubAtivo =
    !ehPaisagem &&
    !ehAguardando &&
    Boolean(codSubTexto) &&
    codPlacaW + 16 + codSubW <= layoutFinal.textoAreaW;

  // Selo superior (em "aguardando" 4:5 e 9:16 vai dentro do cartão na mesma linha do código)
  const seloAlturaFinal = seloDentroDoCartao ? layoutFinal.codigoH : layoutFinal.seloH;
  const seloX = seloDentroDoCartao
    ? cursorX + layoutFinal.textoAreaW - seloW
    : padX;
  const seloY = seloDentroDoCartao ? codPlacaY : inicioY;

  const seloFundo = ehAguardando
    ? seloDentroDoCartao || ehClaro
      ? aguToken.fundoClaro
      : aguToken.fundoEscuro
    : ehDevolvido
      ? PALETA_SIGAP.verdePrincipalBotao
      : ehClaro
        ? PALETA_SIGAP.verdeProfundo
        : PALETA_SIGAP.branco;
  const seloBorda = ehAguardando
    ? seloDentroDoCartao || ehClaro
      ? aguToken.bordaClara
      : aguToken.acento
    : ehDevolvido
      ? PALETA_SIGAP.verdeHistorico
      : ehClaro
        ? PALETA_SIGAP.verdeHistorico
        : PALETA_SIGAP.areiaArquitetonica;
  const seloCorIcone = ehAguardando
    ? aguToken.acento
    : ehDevolvido
      ? PALETA_SIGAP.branco
      : PALETA_SIGAP.vermelhoInstitucional;
  const seloCorTexto = ehAguardando
    ? seloDentroDoCartao || ehClaro
      ? aguToken.textoClaro
      : aguToken.textoEscuro
    : ehDevolvido
      ? PALETA_SIGAP.branco
      : ehClaro
        ? PALETA_SIGAP.branco
        : PALETA_SIGAP.verdeProfundo;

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

  // Lista de novos objetos cadastrados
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
      : `600 22px ${TIPOGRAFIA_SIGAP.mono.stack}`;
    const nomeItemFonteCss = ehListaPaisagemColunas
      ? `700 19px ${TIPOGRAFIA_SIGAP.titulo.stack}`
      : `700 22px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    const metaItemFonteCss = ehListaPaisagemColunas
      ? `500 16px ${TIPOGRAFIA_SIGAP.corpo.stack}`
      : `500 22px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    const rowBoxH = layoutFinal.listaRowH - (ehListaPaisagemColunas ? 6 : 6);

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
          iconeLocalizacao:
            it.iconeTam > 0
              ? {
                  tipo: it.iconeTipo ?? 'map_pin',
                  x: modulosX + it.iconeRelX,
                  y: modulosY + it.iconeRelY,
                  tamanho: it.iconeTam,
                  corTraco: it.iconeCorTraco ?? PALETA_SIGAP.verdeHistorico,
                  corPonto: PALETA_SIGAP.vermelhoInstitucional,
                }
              : null,
          rotulo: it.rotulo,
          rotuloX: modulosX + it.relX,
          rotuloY: modulosY + it.relY + 2,
          rotuloFonteCss: it.rotuloFonteCss,
          rotuloCor: it.rotuloCor,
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
          iconeLocalizacao:
            it.iconeTam > 0
              ? {
                  x: modulosX,
                  y: modulosY + it.iconeRelY,
                  tamanho: it.iconeTam,
                  corTraco: PALETA_SIGAP.verdeHistorico,
                  corPonto: PALETA_SIGAP.vermelhoInstitucional,
                }
              : null,
          rotulo: it.rotulo,
          rotuloX: modulosX,
          rotuloY: modulosY + it.relY + 2,
          rotuloFonteCss: it.rotuloFonteCss,
          rotuloCor: it.rotuloCor,
          valorLinhas: it.valorLinhas.map((vl) => ({
            texto: vl.texto,
            x: modulosX + vl.relX,
            y: modulosY + vl.relY,
          })),
          valorFonteCss: layoutFinal.metaValFonteCss,
          valorCor: PALETA_SIGAP.textoPrincipal,
        }))
      : [];

  const linhaUnicaCena: CenaPostInstagram['miolo']['modulos']['linhaUnica'] =
    layoutFinal.modoModulos === 'linha_unica_card' && layoutFinal.linhaUnicaPreCalculada
      ? {
          iconeLocalizacao: {
            tipo: 'map_pin',
            x: modulosX,
            y: modulosY + layoutFinal.linhaUnicaPreCalculada.iconeRelY,
            tamanho: layoutFinal.linhaUnicaPreCalculada.iconeTam,
            corTraco: PALETA_SIGAP.verdeHistorico,
            corPonto: PALETA_SIGAP.vermelhoInstitucional,
          },
          rotulo: layoutFinal.linhaUnicaPreCalculada.rotulo,
          rotuloX: modulosX + layoutFinal.linhaUnicaPreCalculada.rotuloRelX,
          rotuloY: modulosY + layoutFinal.linhaUnicaPreCalculada.rotuloRelY,
          rotuloFonteCss: layoutFinal.linhaUnicaPreCalculada.rotuloFonteCss,
          rotuloCor: PALETA_SIGAP.verdeHistorico,
          valorLinhas: layoutFinal.linhaUnicaPreCalculada.valorLinhas.map((vl) => ({
            texto: vl.texto,
            x: modulosX + vl.relX,
            y: modulosY + vl.relY,
          })),
          valorFonteCss: layoutFinal.linhaUnicaPreCalculada.valorFonteCss,
          valorCor: PALETA_SIGAP.textoPrincipal,
          divisorTopo: {
            x1: modulosX,
            x2: modulosX + layoutFinal.textoAreaW,
            y: modulosY,
            cor: supClara.borda,
          },
        }
      : null;

  const celulasGrade: CelulaModuloGradeCena[] = [];
  if (layoutFinal.modoModulos === 'grade_colunas') {
    const cellOffsetY = layoutFinal.compacto ? 6 : 8;
    const celBaseY = modulosY + cellOffsetY;

    layoutFinal.celulasPreCalculadas.forEach((cel) => {
      const cx = modulosX + cel.relX;
      const cy = celBaseY + cel.relY;
      celulasGrade.push({
        x: cx,
        y: cy,
        largura: cel.largura,
        altura: cel.altura,
        raio: 10,
        fundo: supClara.modulo,
        borda: supClara.borda,
        larguraBorda: 1.5,
        barraAcento: {
          x: cx + cel.padX,
          y: cy,
          largura: Math.min(44, cel.largura - cel.padX * 2),
          altura: 4,
          cor: cel.corBarra,
        },
        iconeLocalizacao:
          cel.iconeTam > 0 && cel.iconeTipo
            ? {
                tipo: cel.iconeTipo,
                x: cx + cel.padX,
                y: cy + cel.padY,
                tamanho: cel.iconeTam,
                corTraco: PALETA_SIGAP.verdeHistorico,
                corPonto: PALETA_SIGAP.vermelhoInstitucional,
              }
            : null,
        rotulo: cel.rotuloUpper,
        rotuloX: cx + cel.rotuloXOffset,
        rotuloY: cy + cel.rotuloYOffset,
        rotuloFonteCss: cel.rotuloFonteCss,
        rotuloCor: cel.rotuloCor,
        valorLinhas: cel.valorLinhas.map((lv, lIdx) => ({
          texto: lv,
          x: cx + cel.padX,
          y: cy + cel.valorYOffset + lIdx * cel.valorLinhaH,
        })),
        valorLinhaH: cel.valorLinhaH,
        valorFonteCss: cel.valorFonteCss,
        valorCor: PALETA_SIGAP.textoPrincipal,
      });
    });
  }

  // Divisor simples do cabeçalho (sem "COAPAC · SEAC · SALA D3")
  const trilhoY = ehPaisagem ? cabBottomY - 5 : cabBottomY - 6;

  // Faixa patrimonial dedicada e não-sobreposta (removida em "aguardando" 4:5 e 9:16 e em paisagem)
  const corArch = ehClaro ? supClara.tracoArquitetonico : supEscura.tracoArquitetonico;
  const opArch = ehClaro
    ? TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeFachadasClara
    : TOKENS_POST_INSTAGRAM_SIGAP.grafismos.opacidadeFachadasEscura;

  const faixaTopY = layoutFinal.midBottom + faixaPatrimonialSpec.gapAcima;
  const faixaH = faixaPatrimonialSpec.altura;
  const faixaYPrimario = faixaTopY + faixaH - 14;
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

  // Rodapé posicionado com margem de segurança à direita garantida
  const rodChamadaYInicio = layoutFinal.rodTopY + layoutFinal.rodPadTop;
  const rodDetalheX = padX;
  const rodDetalheY =
    rodChamadaYInicio +
    Math.max(1, layoutFinal.rodChamadaLinhasTxt.length) * layoutFinal.rodTituloH +
    (ehPaisagem ? 2 : 4);
  const rodDetalheLinhasPos = layoutFinal.rodDetalheLinhasTxt.map((ln, idx) => ({
    texto: ln,
    x: rodDetalheX,
    y: rodDetalheY + idx * layoutFinal.rodDetalheLineH,
  }));
  const rodBioY =
    rodDetalheY +
    Math.max(1, layoutFinal.rodDetalheLinhasTxt.length) * layoutFinal.rodDetalheLineH;
  const rodBioFit =
    quebrarLinhas(
      medirTexto,
      layoutFinal.rodBioFonteCss,
      layoutFinal.rodBioBruta,
      layoutFinal.rodTextoMaxW,
      1
    ).linhas[0] || layoutFinal.rodBioBruta;
  const rodAssinaturaRightX =
    W - padX - (layoutFinal.rodLogoW > 0 ? layoutFinal.rodLogoW + 18 : 4);
  const rodAssinaturaY =
    rodChamadaYInicio + Math.max(0, Math.round((layoutFinal.rodTituloH - 20) / 2));

  const descricaoOmitida = Boolean(descOriginal && layoutFinal.ocultarDesc);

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
        tamanhoBraco: ehPaisagem ? 8 : 10,
        // Apenas as 2 cruzetas superiores (cruzetas inferiores removidas para nunca encostar no rodapé)
        pontos: [
          { x: padX - (ehPaisagem ? 14 : 4), y: padTop + (ehPaisagem ? 2 : 8) },
          { x: W - padX + (ehPaisagem ? 14 : 4), y: padTop + (ehPaisagem ? 2 : 8) },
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
        tipo: 'simples',
        y: trilhoY,
        xInicio: padX,
        xFim: W - padX,
        larguraLinha: 2,
        corLinha: ehClaro ? 'rgba(16, 44, 34, 0.22)' : 'rgba(217, 211, 189, 0.28)',
        corMarco: PALETA_SIGAP.vermelhoInstitucional,
        marcoCx: padX,
        marcoRaio: 0,
        janelaCentroX1: padX,
        janelaCentroX2: padX,
        rotulo: '',
        rotuloX: padX,
        rotuloY: trilhoY,
        rotuloFonteCss: subFonteCss,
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
      seloDentroDoCartao,
      seloSuperior: {
        x: seloX,
        y: seloY,
        largura: seloW,
        altura: seloAlturaFinal,
        raio: 10,
        fundo: seloFundo,
        borda: seloBorda,
        larguraBorda: 2,
        ehDevolvido,
        corIcone: seloCorIcone,
        corTexto: seloCorTexto,
        texto: seloTexto,
        fonteCss: seloFonteCss,
        textoX: seloX + seloPadEsq,
        textoY: seloY + seloAlturaFinal / 2 + 1,
        marcador: {
          x: seloX + (ehPaisagem ? 14 : 18),
          y: seloY + (seloAlturaFinal - 14) / 2,
          tamanho: 14,
          raio: 3,
        },
      },
      indicadorLateral: {
        ativo: indicadorAtivo,
        texto: indicadorTexto,
        x: W - padX - indicadorW,
        y: seloDentroDoCartao ? inicioY + 4 : ehPaisagem ? inicioY + 8 : inicioY + 11,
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
        fundoNeutro: ehAguardando ? PALETA_SIGAP.cinzaNeutro : PALETA_SIGAP.papelSuave,
        bordaCor: supClara.papelBorda,
        bordaLargura: 1.5,
        modo: fotoModo,
        modoAjuste: fotoModoAjuste,
        larguraColuna: layoutFinal.fotoColLargura,
        gapColuna: layoutFinal.colGap,
        alturaTopo: layoutFinal.fotoTopoH,
        recorteCover,
        destinoContain,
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
        corMarco: ehAguardando
          ? aguToken.acento
          : ehDevolvido
            ? PALETA_SIGAP.verdeAcao
            : PALETA_SIGAP.vermelhoInstitucional,
        marcoCx: codPlacaX + (ehPaisagem ? 15 : 21),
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
        linhaUnica: linhaUnicaCena,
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
        texto: layoutFinal.rodDetalheLinhasTxt.join(' '),
        linhas: rodDetalheLinhasPos,
        x: rodDetalheX,
        y: rodDetalheY,
        tamanhoPx: layoutFinal.rodDetalheFont,
        alturaLinha: layoutFinal.rodDetalheLineH,
        fonteCss: layoutFinal.rodDetalheFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.verdeClaroMarca,
      },
      bio: {
        ativo: layoutFinal.bioAtiva,
        texto: rodBioFit,
        x: padX,
        y: rodBioY,
        tamanhoPx: layoutFinal.rodBioFont,
        alturaLinha: layoutFinal.rodBioLineH,
        fonteCss: layoutFinal.rodBioFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.verdeClaroMarca,
      },
      assinaturaEditorial: {
        ativo: Boolean(
          ehPaisagem && !ehAguardando && layoutFinal.paisagemEditorialNoRodape
        ),
        texto: 'Entre Trilhos e Memórias',
        x: rodAssinaturaRightX,
        y: rodAssinaturaY,
        alinhamento: 'right',
        tamanhoPx: 17,
        fonteCss: layoutFinal.rodEditorialFonteCss,
        cor: ehClaro ? supClara.textoSecundario : PALETA_SIGAP.areiaArquitetonica,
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
      descricaoOmitida,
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
