import JSZip from 'jszip';
import type {
  FormatoArteInstagram,
  KitTextosInstagram,
  SlidePostInstagram,
  TomLegendaInstagram,
} from '../types/sigap';
import { formatarDataBrSimples } from './instagramLogic';

export interface DimensoesFormatoInstagram {
  largura: number;
  altura: number;
  rotulo: string;
  proporcao: string;
  sufixoArquivo: string;
}

export const FORMATOS_INSTAGRAM_META: Record<
  FormatoArteInstagram,
  DimensoesFormatoInstagram
> = {
  feed: {
    largura: 1080,
    altura: 1350,
    rotulo: 'Feed retrato',
    proporcao: '4:5 · 1080×1350',
    sufixoArquivo: 'feed-4x5',
  },
  quadrado: {
    largura: 1080,
    altura: 1080,
    rotulo: 'Quadrado',
    proporcao: '1:1 · 1080×1080',
    sufixoArquivo: 'quadrado-1x1',
  },
  story: {
    largura: 1080,
    altura: 1920,
    rotulo: 'Story / Reels',
    proporcao: '9:16 · 1080×1920',
    sufixoArquivo: 'story-9x16',
  },
  paisagem: {
    largura: 1080,
    altura: 566,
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

const ROTULOS_TONS: Record<TomLegendaInstagram, string> = {
  completa: 'Completa',
  curta: 'Curta',
  institucional: 'Institucional',
  leve: 'Leve e engajadora',
};

function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Falha ao ler imagem.'));
    reader.readAsDataURL(blob);
  });
}

function carregarElementoImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/**
 * Converte imagem externa via fetch CORS (ou lê data/blob local) e redimensiona
 * para no máximo `maxLado` px (padrão 1400 px), evitando taint de canvas e arquivos pesados.
 */
export async function redimensionarImagemParaPost(
  fonte: string | File,
  maxLado = 1400
): Promise<string | null> {
  if (typeof window === 'undefined') return null;
  let origemUrl: string;
  let precisaRevogar = false;

  if (typeof fonte !== 'string') {
    origemUrl = URL.createObjectURL(fonte);
    precisaRevogar = true;
  } else {
    const limpa = fonte.trim();
    if (!limpa) return null;
    if (limpa.startsWith('data:') || limpa.startsWith('blob:')) {
      origemUrl = limpa;
    } else {
      try {
        const resp = await fetch(limpa, { mode: 'cors', credentials: 'omit' });
        if (!resp.ok) return null;
        const blob = await resp.blob();
        origemUrl = await blobParaDataUrl(blob);
      } catch {
        origemUrl = limpa;
      }
    }
  }

  try {
    const img = await carregarElementoImagem(origemUrl);
    if (!img || !img.naturalWidth || !img.naturalHeight) return null;
    const maior = Math.max(img.naturalWidth, img.naturalHeight);
    const escala = maior > maxLado ? maxLado / maior : 1;
    const largura = Math.max(1, Math.round(img.naturalWidth * escala));
    const altura = Math.max(1, Math.round(img.naturalHeight * escala));

    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, largura, altura);
    ctx.drawImage(img, 0, 0, largura, altura);
    return canvas.toDataURL('image/jpeg', 0.88);
  } catch {
    return null;
  } finally {
    if (precisaRevogar) {
      URL.revokeObjectURL(origemUrl);
    }
  }
}

function retanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const raio = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + raio, y);
  ctx.arcTo(x + w, y, x + w, y + h, raio);
  ctx.arcTo(x + w, y + h, x, y + h, raio);
  ctx.arcTo(x, y + h, x, y, raio);
  ctx.arcTo(x, y, x + w, y, raio);
  ctx.closePath();
}

export type MedidorTexto = (texto: string, fonteCss: string) => number;

function criarMedidorTextoCanvas(ctx: CanvasRenderingContext2D): MedidorTexto {
  return (texto: string, fonteCss: string) => {
    ctx.font = fonteCss;
    return ctx.measureText(texto).width;
  };
}

/**
 * Estimador determinístico de largura de texto para execução em ambiente headless/Node sem Canvas.
 * Retorna uma estimativa conservadora compatível com Plus Jakarta Sans / Manrope / Inter.
 */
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

function quebrarLinhas(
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

function desenharImagemCoverArredondada(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  raio: number
) {
  ctx.save();
  retanguloArredondado(ctx, x, y, w, h, raio);
  ctx.clip();

  ctx.fillStyle = '#D5E9DC';
  ctx.fillRect(x, y, w, h);

  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > boxRatio) {
    sw = img.naturalHeight * boxRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / boxRatio;
    sy = (img.naturalHeight - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

export interface ResultadoAvaliacaoLayoutInstagram {
  transbordou: boolean;
  ocultarBioRodape: boolean;
  logoNoRodape: boolean;
  tituloFontPx540: number;
  clamp3: boolean;
  ocultarDescricao: boolean;
}

export const MENSAGEM_TEXTO_NAO_COUBE =
  'O texto não coube na arte. Edite o nome do objeto para encurtá-lo.';

export function resolverLayoutInstagram(params: {
  medirTexto: MedidorTexto;
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  temFoto: boolean;
  logoCampusDimensoes?: { largura: number; altura: number } | null;
}) {
  const { medirTexto, slide, formato, temFoto, logoCampusDimensoes } = params;
  const spec = FORMATOS_INSTAGRAM_META[formato];
  const W = spec.largura;
  const H = spec.altura;
  const ehPaisagem = formato === 'paisagem';

  const fileteH = ehPaisagem ? 10 : 14;
  const padX = ehPaisagem ? 56 : formato === 'quadrado' ? 64 : 72;
  const padTop =
    formato === 'story' ? 240 : ehPaisagem ? 26 : formato === 'quadrado' ? 56 : 64;
  const padBottom =
    formato === 'story' ? 260 : ehPaisagem ? 20 : formato === 'quadrado' ? 44 : 52;
  const areaW = W - padX * 2;

  // Bloco 1: Cabeçalho (flex: none)
  const logoSize = ehPaisagem ? 48 : 64; // 24px / 32px na escala 540px
  const logoFonte = `800 ${logoSize}px "Plus Jakarta Sans", "Trebuchet MS", sans-serif`;
  const logoW = medirTexto('SIGAP', logoFonte);
  const gapLogoDiv = ehPaisagem ? 16 : 22;
  const divX = padX + logoW + gapLogoDiv;
  const subX = divX + 20;

  const subFontSize = 22; // 11px na escala 540px (mínimo exigido)
  const subLineH = 28;
  const maxLogoCabW = Math.floor(areaW * 0.28);
  let cabLogoW = 0;
  let cabLogoH = 0;
  if (logoCampusDimensoes && logoCampusDimensoes.largura > 0 && logoCampusDimensoes.altura > 0) {
    const hAlvo = ehPaisagem ? 38 : 50;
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

  const subFonte = `500 ${subFontSize}px "Inter", "Segoe UI", sans-serif`;
  const subMaxWComLogo = Math.max(
    100,
    W - padX - subX - (cabLogoW > 0 ? cabLogoW + 20 : 0)
  );
  const subMaxWSemLogo = Math.max(100, W - padX - subX);

  const linhasSubCampusComLogo = quebrarLinhas(
    medirTexto,
    subFonte,
    'IFRN Campus Natal – Centro Histórico',
    subMaxWComLogo,
    6
  ).linhas;

  // Move o logo do IFRN para o rodapé se faltar espaço no cabeçalho (especialmente Quadrado/Paisagem)
  const moverLogoParaRodape =
    Boolean(logoCampusDimensoes && logoCampusDimensoes.largura > 0) &&
    (linhasSubCampusComLogo.length > 2 ||
      ((formato === 'quadrado' || ehPaisagem) && linhasSubCampusComLogo.length > 1));

  const subMaxW = moverLogoParaRodape ? subMaxWSemLogo : subMaxWComLogo;
  const linhasSubCampus = quebrarLinhas(
    medirTexto,
    subFonte,
    'IFRN Campus Natal – Centro Histórico',
    subMaxW,
    3
  ).linhas;
  const linhasSubtitulo = ['Achados & Perdidos', ...linhasSubCampus];
  const subBlocoH = linhasSubtitulo.length * subLineH;
  const divH = Math.max(ehPaisagem ? 38 : 48, subBlocoH - 4);
  const cabContentH = Math.max(logoSize, subBlocoH, moverLogoParaRodape ? 0 : cabLogoH);
  const cabPadBottom = ehPaisagem ? 12 : 20;
  const cabBottomY = padTop + cabContentH + cabPadBottom;

  const tituloTexto = slide.ehCapaResumo
    ? slide.nome
    : slide.documentoPessoal
      ? 'Documento pessoal'
      : slide.nome;

  const descOriginal = slide.ehCapaResumo
    ? slide.descricao
    : slide.documentoPessoal || temFoto || ehPaisagem
      ? ''
      : (slide.descricao || '').trim();

  const tituloInicial = slide.ehCapaResumo
    ? 56
    : formato === 'story'
      ? temFoto
        ? 58
        : 68
      : formato === 'quadrado'
        ? temFoto
          ? 46
          : 54
        : ehPaisagem
          ? 42
          : temFoto
            ? 50
            : 60;

  const tituloMin = 40; // 20px na escala 540px

  function tentarComRodape(ocultarBioRodape: boolean) {
    // Bloco 3: Rodapé (flex: none)
    const rodPadTop = ehPaisagem ? 10 : 18;
    const rodTituloFont = ehPaisagem ? 22 : formato === 'story' ? 32 : 28;
    const rodSubFont = ehPaisagem ? 20 : formato === 'story' ? 28 : 24;
    const rodTituloH = Math.round(rodTituloFont * 1.2);
    const rodSubLineH = Math.round(rodSubFont * 1.32);
    const numSubLinhas = ehPaisagem ? 0 : ocultarBioRodape ? 1 : 2;
    const rodTextosH = rodTituloH + numSubLinhas * rodSubLineH + (numSubLinhas > 0 ? 4 : 0);

    let rodLogoW = 0;
    let rodLogoH = 0;
    if (
      moverLogoParaRodape &&
      logoCampusDimensoes &&
      logoCampusDimensoes.largura > 0 &&
      logoCampusDimensoes.altura > 0
    ) {
      rodLogoH = ehPaisagem ? 32 : 46;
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

    const rodContentH = Math.max(rodTextosH, rodLogoH);
    const rodTopY = H - padBottom - rodContentH - rodPadTop;

    // Bloco 2: Miolo com espaço mínimo de 28px (14px na escala 540px)
    const gapBlocos = 28;
    const midTop = cabBottomY + gapBlocos;
    const midBottom = rodTopY - gapBlocos;
    const midH = Math.max(80, midBottom - midTop);

    const seloH = ehPaisagem ? 32 : 46;
    const fotoColLargura = ehPaisagem ? 240 : 340;
    const colGap = ehPaisagem ? 22 : 34;
    const ehDoisColunas = temFoto && (formato === 'quadrado' || ehPaisagem);

    function medirEstado(opts: {
      tituloFont: number;
      compacto: boolean;
      clamp3: boolean;
      ocultarDesc: boolean;
    }) {
      const gapSeloCard = opts.compacto ? (ehPaisagem ? 10 : 14) : ehPaisagem ? 14 : 22;
      const cardMaxH = Math.max(40, midH - seloH - gapSeloCard);
      const cardPadX = opts.compacto
        ? ehPaisagem
          ? 20
          : 30
        : ehPaisagem
          ? temFoto
            ? 24
            : 32
          : formato === 'quadrado'
            ? 40
            : 44;
      const cardPadY = opts.compacto
        ? ehPaisagem
          ? 14
          : 22
        : ehPaisagem
          ? 18
          : formato === 'quadrado'
            ? 32
            : 38;
      const textoAreaW = ehDoisColunas
        ? areaW - cardPadX * 2 - fotoColLargura - colGap
        : areaW - cardPadX * 2;

      const tituloLineH = Math.round(opts.tituloFont * (opts.compacto ? 1.05 : 1.12));
      const tituloFonte = `800 ${opts.tituloFont}px "Manrope", "Trebuchet MS", sans-serif`;
      const maxLinhas = opts.clamp3 ? 3 : 20;
      const resTitulo = quebrarLinhas(
        medirTexto,
        tituloFonte,
        tituloTexto,
        textoAreaW,
        maxLinhas
      );

      const descFontSize = opts.compacto
        ? formato === 'story'
          ? 28
          : 24
        : formato === 'story'
          ? 32
          : 28;
      const descLineH = Math.round(descFontSize * (opts.compacto ? 1.24 : 1.38));
      const descAtiva = opts.ocultarDesc ? '' : descOriginal;
      const descFonte = `400 ${descFontSize}px "Inter", "Segoe UI", sans-serif`;
      const linhasDesc = descAtiva
        ? quebrarLinhas(medirTexto, descFonte, descAtiva, textoAreaW, 3).linhas
        : [];

      const codigoH = opts.compacto ? (ehPaisagem ? 30 : 42) : ehPaisagem ? 34 : 46;
      const gapCod = opts.compacto ? (ehPaisagem ? 6 : 10) : ehPaisagem ? 10 : 16;
      const gapDesc = opts.compacto ? (ehPaisagem ? 4 : 8) : ehPaisagem ? 6 : 14;
      const gapMeta = opts.compacto ? (ehPaisagem ? 6 : 10) : ehPaisagem ? 8 : 16;

      const metaFontSize = opts.compacto
        ? ehPaisagem
          ? 20
          : 24
        : ehPaisagem
          ? 22
          : formato === 'story'
            ? 30
            : 26;
      const metaLineH = opts.compacto
        ? ehPaisagem
          ? 26
          : 32
        : ehPaisagem
          ? 28
          : formato === 'story'
            ? 40
            : 35;
      const metaPadTop = ehPaisagem ? 4 : opts.compacto ? 10 : 16;

      const dataFmt = formatarDataBrSimples(slide.dataAchado);
      const itensMeta: [string, string][] = [
        ['Achado em:', slide.local],
        ['Turno:', slide.turno],
        ['Data:', dataFmt],
      ];
      const metaRotFonte = `400 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      const metaValFonte = `600 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;

      let metaLinhasCount = 0;
      if (slide.ehCapaResumo) {
        metaLinhasCount = 2;
      } else if (ehPaisagem) {
        let metaX = 0;
        let rows = 0;
        for (const [rotulo, valor] of itensMeta) {
          const wRot = medirTexto(rotulo, metaRotFonte);
          const wVal = medirTexto(valor, metaValFonte);
          const espacoDispLinha = Math.max(40, textoAreaW - wRot - 8);
          if (wRot + 8 + wVal > textoAreaW) {
            if (metaX > 0) rows += 1;
            const linhasVal = Math.max(
              1,
              quebrarLinhas(medirTexto, metaValFonte, valor, espacoDispLinha, 12).linhas
                .length
            );
            rows += linhasVal;
            metaX = 0;
          } else {
            if (rows === 0) rows = 1;
            if (metaX + wRot + 8 + wVal > textoAreaW && metaX > 0) {
              rows += 1;
              metaX = 0;
            }
            metaX += wRot + 8 + wVal + 24;
          }
        }
        metaLinhasCount = Math.max(1, rows);
      } else {
        for (const [rotulo, valor] of itensMeta) {
          const wRot = medirTexto(rotulo, metaRotFonte);
          const espacoVal = Math.max(60, textoAreaW - wRot - 12);
          const linhasVal = Math.max(
            1,
            quebrarLinhas(medirTexto, metaValFonte, valor, espacoVal, 10).linhas.length
          );
          metaLinhasCount += linhasVal;
        }
      }
      const metaBlocoH = metaPadTop + metaLinhasCount * metaLineH;

      const fotoTopoH =
        temFoto && !ehDoisColunas
          ? opts.compacto
            ? formato === 'story'
              ? 360
              : 220
            : formato === 'story'
              ? 440
              : 280
          : 0;

      let conteudoTextoH =
        codigoH +
        gapCod +
        resTitulo.linhas.length * tituloLineH +
        (linhasDesc.length > 0 ? gapDesc + linhasDesc.length * descLineH : 0) +
        gapMeta +
        metaBlocoH;

      if (ehDoisColunas) {
        const minFotoH = ehPaisagem ? 160 : 250;
        conteudoTextoH = Math.max(conteudoTextoH, minFotoH);
      }

      const cardNeededH =
        cardPadY * 2 +
        fotoTopoH +
        (fotoTopoH > 0 ? (opts.compacto ? 12 : 18) : 0) +
        conteudoTextoH;

      const cabe = cardNeededH <= cardMaxH;
      return {
        ...opts,
        cabe,
        gapSeloCard,
        cardMaxH,
        cardNeededH,
        cardH: Math.min(cardMaxH, cardNeededH),
        cardPadX,
        cardPadY,
        textoAreaW,
        tituloLineH,
        linhasTitulo: resTitulo.linhas,
        descFontSize,
        descLineH,
        linhasDesc,
        codigoH,
        gapCod,
        gapDesc,
        gapMeta,
        metaFontSize,
        metaLineH,
        metaPadTop,
        fotoTopoH,
      };
    }

    // Sequência obrigatória de ajuste (1 -> 2 -> 3 -> 4)
    let escolhido = medirEstado({
      tituloFont: tituloInicial,
      compacto: false,
      clamp3: false,
      ocultarDesc: false,
    });

    // (1) Reduzir gradualmente a fonte do nome até o mínimo de 20px (40px @1080w)
    if (!escolhido.cabe) {
      for (let f = tituloInicial - 2; f >= tituloMin; f -= 2) {
        escolhido = medirEstado({
          tituloFont: f,
          compacto: false,
          clamp3: false,
          ocultarDesc: false,
        });
        if (escolhido.cabe) break;
      }
    }

    // (2) Reduzir espaçamentos internos do cartão e entre linhas
    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: false,
        ocultarDesc: false,
      });
    }

    // (3) Limitar o nome a 3 linhas com reticências
    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: false,
      });
    }

    // (4) Ocultar a descrição
    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: true,
      });
    }

    return {
      ocultarBioRodape,
      rodPadTop,
      rodTituloFont,
      rodSubFont,
      rodTituloH,
      rodSubLineH,
      rodLogoW,
      rodLogoH,
      rodTopY,
      midTop,
      midBottom,
      midH,
      seloH,
      ehDoisColunas,
      fotoColLargura,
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

  return {
    W,
    H,
    ehPaisagem,
    fileteH,
    padX,
    padTop,
    padBottom,
    areaW,
    logoSize,
    divX,
    subX,
    subFontSize,
    subLineH,
    linhasSubtitulo,
    divH,
    cabLogoW,
    cabLogoH,
    cabBottomY,
    moverLogoParaRodape,
    ...layoutFinal,
  };
}

/**
 * Avalia se a arte do slide cabe na área útil do formato informado após os 4 passos de ajuste.
 */
export function verificarFitArteInstagram(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
}): ResultadoAvaliacaoLayoutInstagram {
  const temFoto = Boolean(
    !params.slide.documentoPessoal && !params.slide.ehCapaResumo && params.slide.fotoUrl
  );
  let medirTexto: MedidorTexto = estimarLarguraTextoSemCanvas;
  if (typeof document !== 'undefined') {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      medirTexto = criarMedidorTextoCanvas(ctx);
    }
  }
  const layout = resolverLayoutInstagram({
    medirTexto,
    slide: params.slide,
    formato: params.formato,
    temFoto,
    logoCampusDimensoes: { largura: 970, altura: 255 },
  });

  return {
    transbordou: !layout.cabe,
    ocultarBioRodape: layout.ocultarBioRodape,
    logoNoRodape: layout.moverLogoParaRodape,
    tituloFontPx540: Math.round(layout.tituloFont / 2),
    clamp3: layout.clamp3,
    ocultarDescricao: layout.ocultarDesc,
  };
}

export function verificarFitTodosFormatosInstagram(
  slide: SlidePostInstagram
): { valido: boolean; formatosComTransbordo: FormatoArteInstagram[] } {
  const formatosComTransbordo: FormatoArteInstagram[] = [];
  for (const fmt of ORDEM_FORMATOS_INSTAGRAM) {
    const res = verificarFitArteInstagram({ slide, formato: fmt });
    if (res.transbordou) {
      formatosComTransbordo.push(fmt);
    }
  }
  return {
    valido: formatosComTransbordo.length === 0,
    formatosComTransbordo,
  };
}

export async function renderizarArteInstagramCanvas(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
}): Promise<{ canvas: HTMLCanvasElement; transbordou: boolean }> {
  const { slide, formato, indiceSlide, totalSlides } = params;
  const spec = FORMATOS_INSTAGRAM_META[formato];
  const W = spec.largura;
  const H = spec.altura;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // continua com fontes carregadas
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível.');
  }

  // Fundo verde-floresta em degradê 145deg (Manual v3.17.0 / HTML de referência)
  const rad = (145 * Math.PI) / 180;
  const x1 = W * 0.5 - Math.sin(rad) * (W * 0.65);
  const y1 = H * 0.5 - Math.cos(rad) * (H * 0.65);
  const x2 = W * 0.5 + Math.sin(rad) * (W * 0.65);
  const y2 = H * 0.5 + Math.cos(rad) * (H * 0.65);
  const bg = ctx.createLinearGradient(x1, y1, x2, y2);
  bg.addColorStop(0, '#075234');
  bg.addColorStop(0.5, '#0B422B');
  bg.addColorStop(1, '#123629');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const logoCampus = await carregarElementoImagem('/assets/logos/logo-campus-negativa.png');
  const fotoSegura =
    !slide.documentoPessoal && !slide.ehCapaResumo && slide.fotoUrl
      ? await redimensionarImagemParaPost(slide.fotoUrl, 1400)
      : null;
  const imgFoto = fotoSegura ? await carregarElementoImagem(fotoSegura) : null;
  const temFoto = Boolean(imgFoto && imgFoto.naturalWidth > 0);

  const medirTexto = criarMedidorTextoCanvas(ctx);
  const L = resolverLayoutInstagram({
    medirTexto,
    slide,
    formato,
    temFoto,
    logoCampusDimensoes:
      logoCampus && logoCampus.naturalWidth > 0 && logoCampus.naturalHeight > 0
        ? { largura: logoCampus.naturalWidth, altura: logoCampus.naturalHeight }
        : null,
  });

  // Filete tricolor institucional no topo (76% #087B49 / 10% #2C699A / 14% #C52B40)
  ctx.fillStyle = '#087B49';
  ctx.fillRect(0, 0, Math.round(W * 0.76), L.fileteH);
  ctx.fillStyle = '#2C699A';
  ctx.fillRect(Math.round(W * 0.76), 0, Math.round(W * 0.1), L.fileteH);
  ctx.fillStyle = '#C52B40';
  ctx.fillRect(Math.round(W * 0.86), 0, W - Math.round(W * 0.86), L.fileteH);

  // BLOCO 1: Cabeçalho
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${L.logoSize}px "Plus Jakarta Sans", "Trebuchet MS", sans-serif`;
  ctx.fillText('SIGAP', L.padX, L.padTop);

  ctx.fillStyle = '#22C55E';
  ctx.fillRect(L.divX, L.padTop + 4, 4, L.divH);

  ctx.fillStyle = '#CFE6D5';
  ctx.font = `500 ${L.subFontSize}px "Inter", "Segoe UI", sans-serif`;
  L.linhasSubtitulo.forEach((linha, i) => {
    ctx.fillText(linha, L.subX, L.padTop + i * L.subLineH);
  });

  if (!L.moverLogoParaRodape && logoCampus && logoCampus.naturalWidth > 0 && L.cabLogoW > 0) {
    ctx.drawImage(
      logoCampus,
      W - L.padX - L.cabLogoW,
      L.padTop + 2,
      L.cabLogoW,
      L.cabLogoH
    );
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(L.padX, L.cabBottomY);
  ctx.lineTo(W - L.padX, L.cabBottomY);
  ctx.stroke();

  // BLOCO 3: Rodapé (desenhado antes do clip do miolo, garantindo nunca ser coberto)
  if (!L.ehPaisagem) {
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.padX, L.rodTopY);
    ctx.lineTo(W - L.padX, L.rodTopY);
    ctx.stroke();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${L.rodTituloFont}px "Manrope", "Trebuchet MS", sans-serif`;
  ctx.fillText('ENCONTRE. IDENTIFIQUE. RECUPERE.', L.padX, L.rodTopY + L.rodPadTop);

  if (!L.ehPaisagem) {
    ctx.fillStyle = '#CFE6D5';
    ctx.font = `500 ${L.rodSubFont}px "Inter", "Segoe UI", sans-serif`;
    ctx.fillText(
      'É seu? Retire na Sala D3 · seg–sex, 07h30–21h00',
      L.padX,
      L.rodTopY + L.rodPadTop + L.rodTituloH + 4
    );
    if (!L.ocultarBioRodape) {
      ctx.fillText(
        'Acervo completo: link na bio',
        L.padX,
        L.rodTopY + L.rodPadTop + L.rodTituloH + 4 + L.rodSubLineH
      );
    }
  }

  if (L.moverLogoParaRodape && logoCampus && logoCampus.naturalWidth > 0 && L.rodLogoW > 0) {
    ctx.drawImage(
      logoCampus,
      W - L.padX - L.rodLogoW,
      L.rodTopY + L.rodPadTop,
      L.rodLogoW,
      L.rodLogoH
    );
  }

  // BLOCO 2: Miolo (clipado estritamente entre midTop e midBottom)
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, L.midTop, W, L.midH);
  ctx.clip();

  const blocoTotalH = L.seloH + L.gapSeloCard + L.cardH;
  const inicioY = Math.max(L.midTop, L.midTop + Math.round((L.midH - blocoTotalH) / 2));

  const seloTexto = slide.ehCapaResumo
    ? 'RESUMO SEMANAL DO ACERVO'
    : 'AGUARDANDO DONO';
  ctx.font = `700 ${L.ehPaisagem ? 18 : 22}px "Inter", "Segoe UI", sans-serif`;
  const seloTextoW = ctx.measureText(seloTexto).width;
  const seloW = Math.round(seloTextoW + (L.ehPaisagem ? 36 : 52));
  retanguloArredondado(ctx, L.padX, inicioY, seloW, L.seloH, 999);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.strokeStyle = '#F5D9A8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#B45309';
  ctx.textBaseline = 'middle';
  ctx.fillText(seloTexto, L.padX + (L.ehPaisagem ? 18 : 26), inicioY + L.seloH / 2 + 1);
  ctx.textBaseline = 'top';

  if (
    typeof indiceSlide === 'number' &&
    typeof totalSlides === 'number' &&
    totalSlides > 1 &&
    !L.ehPaisagem
  ) {
    const indicador = `Slide ${indiceSlide + 1} de ${totalSlides}`;
    ctx.font = '600 22px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#CFE6D5';
    const wInd = ctx.measureText(indicador).width;
    ctx.fillText(indicador, W - L.padX - wInd, inicioY + 10);
  }

  const cardY = inicioY + L.seloH + L.gapSeloCard;
  ctx.save();
  ctx.shadowColor = 'rgba(7, 82, 52, 0.25)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  retanguloArredondado(ctx, L.padX, cardY, L.areaW, L.cardH, L.ehPaisagem ? 18 : 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  // Clip interno no cartão branco
  ctx.save();
  retanguloArredondado(ctx, L.padX, cardY, L.areaW, L.cardH, L.ehPaisagem ? 18 : 24);
  ctx.clip();

  let cursorX = L.padX + L.cardPadX;
  let cursorY = cardY + L.cardPadY;

  if (temFoto && imgFoto) {
    if (L.ehDoisColunas) {
      const fotoH = Math.max(80, L.cardH - L.cardPadY * 2);
      desenharImagemCoverArredondada(
        ctx,
        imgFoto,
        L.padX + L.cardPadX,
        cardY + L.cardPadY,
        L.fotoColLargura,
        fotoH,
        16
      );
      cursorX = L.padX + L.cardPadX + L.fotoColLargura + L.colGap;
    } else {
      desenharImagemCoverArredondada(
        ctx,
        imgFoto,
        L.padX + L.cardPadX,
        cursorY,
        L.areaW - L.cardPadX * 2,
        L.fotoTopoH,
        16
      );
      cursorY += L.fotoTopoH + (L.compacto ? 12 : 18);
    }
  }

  // Etiqueta código SIG-XXXX
  const codTexto = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  ctx.font = `600 ${L.ehPaisagem ? 22 : 26}px "JetBrains Mono", Consolas, monospace`;
  const codTextW = ctx.measureText(codTexto).width;
  const codPadX = L.ehPaisagem ? 14 : 18;
  retanguloArredondado(ctx, cursorX, cursorY, codTextW + codPadX * 2, L.codigoH, 12);
  ctx.fillStyle = '#D5E9DC';
  ctx.fill();

  ctx.fillStyle = '#075234';
  ctx.textBaseline = 'middle';
  ctx.fillText(codTexto, cursorX + codPadX, cursorY + L.codigoH / 2 + 1);
  ctx.textBaseline = 'top';
  cursorY += L.codigoH + L.gapCod;

  // Nome do objeto
  ctx.fillStyle = '#1E293B';
  ctx.font = `800 ${L.tituloFont}px "Manrope", "Trebuchet MS", sans-serif`;
  for (const linha of L.linhasTitulo) {
    ctx.fillText(linha, cursorX, cursorY);
    cursorY += L.tituloLineH;
  }

  // Descrição
  if (L.linhasDesc.length > 0) {
    cursorY += L.gapDesc;
    ctx.fillStyle = '#475569';
    ctx.font = `400 ${L.descFontSize}px "Inter", "Segoe UI", sans-serif`;
    for (const linha of L.linhasDesc) {
      ctx.fillText(linha, cursorX, cursorY);
      cursorY += L.descLineH;
    }
  }

  // Metadados
  cursorY += L.gapMeta;
  if (!L.ehPaisagem) {
    ctx.strokeStyle = '#DBE2DE';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(cursorX, cursorY);
    ctx.lineTo(cursorX + L.textoAreaW, cursorY);
    ctx.stroke();
    ctx.setLineDash([]);
    cursorY += L.metaPadTop;
  } else {
    cursorY += L.metaPadTop;
  }

  const dataFmt = formatarDataBrSimples(slide.dataAchado);
  if (slide.ehCapaResumo) {
    const linhasCapa = [
      ['Itens no resumo:', `${slide.totalItensResumo ?? 0} objeto(s)`],
      ['Mais de 60 dias:', `${slide.qtdMais60Dias ?? 0} prioritário(s)`],
    ];
    for (const [rotulo, valor] of linhasCapa) {
      ctx.font = `400 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, cursorX, cursorY);
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#1E293B';
      ctx.fillText(valor, cursorX + wRot + 12, cursorY);
      cursorY += L.metaLineH;
    }
  } else if (L.ehPaisagem) {
    let metaX = cursorX;
    const itensMeta = [
      ['Achado em:', slide.local],
      ['Turno:', slide.turno],
      ['Data:', dataFmt],
    ];
    for (const [rotulo, valor] of itensMeta) {
      ctx.font = `400 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      const wVal = ctx.measureText(valor).width;
      if (metaX + wRot + 8 + wVal > cursorX + L.textoAreaW && metaX > cursorX) {
        cursorY += L.metaLineH;
        metaX = cursorX;
      }
      ctx.font = `400 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, metaX, cursorY);
      ctx.font = `600 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#1E293B';
      ctx.fillText(valor, metaX + wRot + 8, cursorY);
      metaX += wRot + 8 + wVal + 24;
    }
  } else {
    const linhasMeta = [
      ['Achado em:', slide.local],
      ['Turno:', slide.turno],
      ['Data:', dataFmt],
    ];
    for (const [rotulo, valor] of linhasMeta) {
      ctx.font = `400 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, cursorX, cursorY);
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#1E293B';
      const disp =
        quebrarLinhas(
          medirTexto,
          `600 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`,
          valor,
          Math.max(80, L.textoAreaW - wRot - 12),
          1
        ).linhas[0] || valor;
      ctx.fillText(disp, cursorX + wRot + 12, cursorY);
      cursorY += L.metaLineH;
    }
  }

  ctx.restore();
  ctx.restore();

  return { canvas, transbordou: !L.cabe };
}

export async function exportarFormatoJpgBlob(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const { canvas, transbordou } = await renderizarArteInstagramCanvas(params);
  if (transbordou) {
    throw new Error(MENSAGEM_TEXTO_NAO_COUBE);
  }
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (!b) {
          reject(new Error('Falha ao converter arte em JPEG.'));
          return;
        }
        resolve(b);
      },
      'image/jpeg',
      0.92
    );
  });

  const meta = FORMATOS_INSTAGRAM_META[params.formato];
  const prefixo = params.slide.ehCapaResumo
    ? 'sigap-resumo-semanal-capa'
    : params.slide.codigo.toLowerCase();
  const sufixoIdx =
    typeof params.indiceSlide === 'number' ? `-slide-${params.indiceSlide + 1}` : '';
  return {
    blob,
    nomeArquivo: `${prefixo}${sufixoIdx}-${meta.sufixoArquivo}.jpg`,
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

export async function gerarPacoteZipInstagram(params: {
  slide: SlidePostInstagram;
  kit: KitTextosInstagram;
  legendasAtuais?: Partial<Record<TomLegendaInstagram, string>>;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const zip = new JSZip();
  const codigoLimpo = params.slide.codigo.toLowerCase();

  for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
    const { blob, nomeArquivo } = await exportarFormatoJpgBlob({
      slide: params.slide,
      formato,
    });
    zip.file(nomeArquivo, blob);
  }

  const conteudoTxt = montarArquivoTextosInstagramTxt(
    params.kit,
    params.legendasAtuais
  );
  zip.file(`${codigoLimpo}-textos.txt`, conteudoTxt);

  const zipBlob = await zip.generateAsync({ type: 'blob' });
  return {
    blob: zipBlob,
    nomeArquivo: `${codigoLimpo}-posts-instagram.zip`,
  };
}

export async function gerarPacoteZipCarrosselSemanal(params: {
  slides: readonly SlidePostInstagram[];
  kit: KitTextosInstagram;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const zip = new JSZip();
  const total = params.slides.length;

  for (let i = 0; i < total; i += 1) {
    const slide = params.slides[i];
    const { blob } = await exportarFormatoJpgBlob({
      slide,
      formato: 'feed',
      indiceSlide: i,
      totalSlides: total,
    });
    const num = String(i + 1).padStart(2, '0');
    const sufixo = slide.ehCapaResumo ? 'capa' : slide.codigo.toLowerCase();
    zip.file(`carrossel-${num}-${sufixo}-1080x1350.jpg`, blob);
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
