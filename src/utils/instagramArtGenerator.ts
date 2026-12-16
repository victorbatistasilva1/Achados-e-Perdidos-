import JSZip from 'jszip';
import { CASARAO_PATHS, ROTUNDA_PATH } from '../components/FachadasCampus';
import { obterCamadasEmblemaSigap } from '../config/marcaSigapVetores';
import type {
  FormatoArteInstagram,
  KitTextosInstagram,
  ModuloInfoPostInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
  TemplatePostInstagram,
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

  ctx.fillStyle = '#EBF5EE';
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

function obterModulosSlide(slide: SlidePostInstagram): ModuloInfoPostInstagram[] {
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

function resolverSeloTextoCanvas(slide: SlidePostInstagram): string {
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
  const templateAtivo: TemplatePostInstagram = slide.template || 'aguardando';
  const temaAtivo: TemaArteInstagram = slide.tema || 'escuro';

  const fileteH = ehPaisagem ? 10 : 14;
  const padX = ehPaisagem ? 56 : formato === 'quadrado' ? 64 : 72;
  const padTop =
    formato === 'story' ? 240 : ehPaisagem ? 26 : formato === 'quadrado' ? 56 : 64;
  const padBottom =
    formato === 'story' ? 260 : ehPaisagem ? 20 : formato === 'quadrado' ? 44 : 52;
  const areaW = W - padX * 2;

  // Bloco 1: Cabeçalho institucional (Emblema oficial + SIGAP + Campus Natal-CH + IFRN)
  const emblemaW = ehPaisagem ? 48 : 64;
  const emblemaH = Math.round((emblemaW * 112) / 120);
  const gapEmblemaNome = ehPaisagem ? 10 : 14;
  const logoSize = ehPaisagem ? 42 : 56;
  const logoFonte = `800 ${logoSize}px "Plus Jakarta Sans", "Trebuchet MS", sans-serif`;
  const logoW = medirTexto('SIGAP', logoFonte);
  const gapLogoDiv = ehPaisagem ? 14 : 18;
  const divX = padX + emblemaW + gapEmblemaNome + logoW + gapLogoDiv;
  const subX = divX + 18;

  const subFontSize = 22; // 11px na escala 540px
  const subLineH = 28;
  const maxLogoCabW = Math.floor(areaW * 0.28);
  let cabLogoW = 0;
  let cabLogoH = 0;
  if (logoCampusDimensoes && logoCampusDimensoes.largura > 0 && logoCampusDimensoes.altura > 0) {
    const hAlvo = ehPaisagem ? 36 : 48;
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
    W - padX - subX - (cabLogoW > 0 ? cabLogoW + 18 : 0)
  );
  const subMaxWSemLogo = Math.max(100, W - padX - subX);

  const linhasSubCampusComLogo = quebrarLinhas(
    medirTexto,
    subFonte,
    'IFRN Campus Natal – Centro Histórico',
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
    subFonte,
    'IFRN Campus Natal – Centro Histórico',
    subMaxW,
    3
  ).linhas;
  const linhasSubtitulo = ['Achados & Perdidos', ...linhasSubCampus];
  const subBlocoH = linhasSubtitulo.length * subLineH;
  const divH = Math.max(ehPaisagem ? 38 : 48, subBlocoH - 4);
  const cabContentH = Math.max(
    emblemaH,
    logoSize,
    subBlocoH,
    moverLogoParaRodape ? 0 : cabLogoH
  );
  const cabPadBottom = ehPaisagem ? 10 : 18;
  const trilhoCabH = ehPaisagem ? 0 : 18;
  const cabBottomY = padTop + cabContentH + cabPadBottom + trilhoCabH;

  const temLista = Boolean(
    slide.itensListaResumo && slide.itensListaResumo.length > 0 && !ehPaisagem
  );

  const tituloTexto = slide.ehCapaResumo
    ? slide.nome
    : slide.documentoPessoal
      ? templateAtivo === 'devolvido'
        ? 'Documento pessoal restituído'
        : 'Documento pessoal'
      : slide.nome;

  const descOriginal =
    slide.ehCapaResumo || templateAtivo !== 'aguardando'
      ? (slide.descricao || '').trim()
      : slide.documentoPessoal || temFoto || ehPaisagem
        ? ''
        : (slide.descricao || '').trim();

  const tituloInicial = slide.ehCapaResumo
    ? 54
    : temLista
      ? formato === 'story'
        ? 52
        : 44
      : formato === 'story'
        ? temFoto
          ? 56
          : 66
        : formato === 'quadrado'
          ? temFoto
            ? 44
            : 52
          : ehPaisagem
            ? 42
            : temFoto
              ? 48
              : 58;

  const tituloMin = 40;
  const modulos = obterModulosSlide(slide);

  function tentarComRodape(ocultarBioRodape: boolean) {
    const rodPadTop = ehPaisagem ? 10 : 18;
    const rodTituloFont = ehPaisagem ? 22 : formato === 'story' ? 30 : 26;
    const rodSubFont = ehPaisagem ? 20 : formato === 'story' ? 26 : 22;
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
      rodLogoH = ehPaisagem ? 30 : 44;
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

    const gapBlocos = 28;
    const midTop = cabBottomY + gapBlocos;
    const midBottom = rodTopY - gapBlocos;
    const midH = Math.max(80, midBottom - midTop);

    const seloH = ehPaisagem ? 32 : 46;
    const fotoColLargura = ehPaisagem ? 240 : 330;
    const colGap = ehPaisagem ? 22 : 32;
    const ehDoisColunas = temFoto && (formato === 'quadrado' || ehPaisagem);

    function medirEstado(opts: {
      tituloFont: number;
      compacto: boolean;
      clamp3: boolean;
      ocultarDesc: boolean;
    }) {
      const gapSeloCard = opts.compacto ? (ehPaisagem ? 10 : 14) : ehPaisagem ? 14 : 20;
      const cardMaxH = Math.max(40, midH - seloH - gapSeloCard);
      const cardPadX = opts.compacto
        ? ehPaisagem
          ? 20
          : 28
        : ehPaisagem
          ? temFoto
            ? 24
            : 30
          : formato === 'quadrado'
            ? 38
            : 42;
      const cardPadY = opts.compacto
        ? ehPaisagem
          ? 14
          : 20
        : ehPaisagem
          ? 16
          : formato === 'quadrado'
            ? 30
            : 34;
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
          ? 26
          : 23
        : formato === 'story'
          ? 30
          : 26;
      const descLineH = Math.round(descFontSize * (opts.compacto ? 1.24 : 1.38));
      const descAtiva = opts.ocultarDesc ? '' : descOriginal;
      const descFonte = `400 ${descFontSize}px "Inter", "Segoe UI", sans-serif`;
      const linhasDesc = descAtiva
        ? quebrarLinhas(medirTexto, descFonte, descAtiva, textoAreaW, 3).linhas
        : [];

      const codigoH = opts.compacto ? (ehPaisagem ? 30 : 40) : ehPaisagem ? 34 : 44;
      const gapCod = opts.compacto ? (ehPaisagem ? 6 : 10) : ehPaisagem ? 10 : 14;
      const gapDesc = opts.compacto ? (ehPaisagem ? 4 : 8) : ehPaisagem ? 6 : 12;
      const gapMeta = opts.compacto ? (ehPaisagem ? 6 : 10) : ehPaisagem ? 8 : 14;

      const listaRows = temLista ? Math.min(4, slide.itensListaResumo?.length || 0) : 0;
      const listaRowH = opts.compacto ? 52 : 62;
      const listaBlocoH = listaRows > 0 ? listaRows * listaRowH + (opts.compacto ? 10 : 14) : 0;

      const metaFontSize = opts.compacto
        ? ehPaisagem
          ? 20
          : 22
        : ehPaisagem
          ? 22
          : formato === 'story'
            ? 26
            : 23;
      const metaLabelSize = opts.compacto ? 16 : 18;
      const metaLineH = opts.compacto ? 28 : 32;

      const metaRotFonte = `600 ${metaLabelSize}px "Inter", "Segoe UI", sans-serif`;
      const metaValFonte = `700 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;

      let metaBlocoH = 0;
      if (ehPaisagem) {
        let metaX = 0;
        let rows = 0;
        for (const m of modulos) {
          const rot = `${m.rotulo}:`;
          const wRot = medirTexto(rot, metaRotFonte);
          const wVal = medirTexto(m.valor, metaValFonte);
          const espDisp = Math.max(40, textoAreaW - wRot - 8);
          if (wRot + 8 + wVal > textoAreaW) {
            if (metaX > 0) rows += 1;
            rows += Math.max(
              1,
              quebrarLinhas(medirTexto, metaValFonte, m.valor, espDisp, 10).linhas.length
            );
            metaX = 0;
          } else {
            if (rows === 0) rows = 1;
            if (metaX + wRot + 8 + wVal > textoAreaW && metaX > 0) {
              rows += 1;
              metaX = 0;
            }
            metaX += wRot + 8 + wVal + 20;
          }
        }
        metaBlocoH = 6 + Math.max(1, rows) * metaLineH;
      } else {
        // Módulos organizados em grade de até 3 colunas
        const cols = ehDoisColunas ? 1 : Math.min(3, Math.max(1, modulos.length));
        if (cols === 1) {
          let totalH = 0;
          for (const m of modulos) {
            const wRot = medirTexto(`${m.rotulo}:`, metaRotFonte);
            const esp = Math.max(60, textoAreaW - wRot - 12);
            const ln = Math.max(
              1,
              quebrarLinhas(medirTexto, metaValFonte, m.valor, esp, 8).linhas.length
            );
            totalH += ln * metaLineH;
          }
          metaBlocoH = 12 + totalH;
        } else {
          const colGapMeta = 12;
          const cellW = Math.floor((textoAreaW - colGapMeta * (cols - 1)) / cols);
          let maxLinesCell = 1;
          for (const m of modulos) {
            const ln = quebrarLinhas(
              medirTexto,
              metaValFonte,
              m.valor,
              Math.max(60, cellW - 24),
              4
            ).linhas.length;
            maxLinesCell = Math.max(maxLinesCell, ln);
          }
          const cellPadY = opts.compacto ? 12 : 16;
          metaBlocoH =
            (opts.compacto ? 10 : 14) +
            cellPadY * 2 +
            22 +
            4 +
            maxLinesCell * Math.round(metaFontSize * 1.22);
        }
      }

      const fotoTopoH =
        temFoto && !ehDoisColunas
          ? opts.compacto
            ? formato === 'story'
              ? 340
              : 205
            : formato === 'story'
              ? 420
              : 260
          : 0;

      let conteudoTextoH =
        codigoH +
        gapCod +
        resTitulo.linhas.length * tituloLineH +
        (linhasDesc.length > 0 ? gapDesc + linhasDesc.length * descLineH : 0) +
        (listaBlocoH > 0 ? gapDesc + listaBlocoH : 0) +
        gapMeta +
        metaBlocoH;

      if (ehDoisColunas) {
        const minFotoH = ehPaisagem ? 155 : 240;
        conteudoTextoH = Math.max(conteudoTextoH, minFotoH);
      }

      const cardNeededH =
        cardPadY * 2 +
        6 +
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
        listaRows,
        listaRowH,
        listaBlocoH,
        metaFontSize,
        metaLabelSize,
        metaLineH,
        metaBlocoH,
        fotoTopoH,
      };
    }

    let escolhido = medirEstado({
      tituloFont: tituloInicial,
      compacto: false,
      clamp3: false,
      ocultarDesc: false,
    });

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

    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: false,
        ocultarDesc: false,
      });
    }

    if (!escolhido.cabe) {
      escolhido = medirEstado({
        tituloFont: Math.min(escolhido.tituloFont, tituloMin),
        compacto: true,
        clamp3: true,
        ocultarDesc: false,
      });
    }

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
    templateAtivo,
    temaAtivo,
    modulos,
    fileteH,
    padX,
    padTop,
    padBottom,
    areaW,
    emblemaW,
    emblemaH,
    gapEmblemaNome,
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
    trilhoCabH,
    moverLogoParaRodape,
    ...layoutFinal,
  };
}

export function verificarFitArteInstagram(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
}): ResultadoAvaliacaoLayoutInstagram {
  const temFoto = Boolean(
    !params.slide.documentoPessoal &&
      !params.slide.ehCapaResumo &&
      (params.slide.template || 'aguardando') === 'aguardando' &&
      params.slide.fotoUrl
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

function desenharEmblemaSigapCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  largura: number,
  tema: TemaArteInstagram,
  simplificado: boolean
) {
  if (typeof Path2D === 'undefined') return;
  const camadas = obterCamadasEmblemaSigap(
    tema === 'claro' ? 'padrao' : 'clara',
    simplificado,
    false
  );
  const escala = largura / 120;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  for (const c of camadas) {
    ctx.fillStyle = c.fill;
    if (c.kind === 'path') {
      const p = new Path2D(c.d);
      ctx.fill(p, c.fillRule || 'nonzero');
    } else {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function desenharSubstratoArquitetonicoCanvas(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  L: ReturnType<typeof resolverLayoutInstagram>
) {
  const ehClaro = L.temaAtivo === 'claro';
  const gridCor = ehClaro ? 'rgba(16, 44, 34, 0.048)' : 'rgba(217, 211, 189, 0.068)';
  const archCor = ehClaro ? 'rgba(23, 76, 54, 0.11)' : 'rgba(217, 211, 189, 0.14)';
  const passo = 54;

  // Grade discreta de planta arquitetônica
  ctx.save();
  ctx.strokeStyle = gridCor;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let gx = passo; gx < W; gx += passo) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
  }
  for (let gy = passo; gy < H; gy += passo) {
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
  }
  ctx.stroke();

  // Arcos radiais da Rotunda no topo direito
  if (!L.ehPaisagem) {
    ctx.strokeStyle = archCor;
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 8]);
    ctx.beginPath();
    ctx.arc(W - 72, L.padTop + 36, 156, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(W - 72, L.padTop + 36, 212, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cruzetas técnicas nos cantos da área segura
  ctx.strokeStyle = ehClaro ? 'rgba(197, 43, 64, 0.48)' : 'rgba(217, 211, 189, 0.45)';
  ctx.lineWidth = 2;
  const cs = 10;
  const pontos: [number, number][] = [
    [L.padX - 4, L.padTop + 8],
    [W - L.padX + 4, L.padTop + 8],
    [L.padX - 4, H - L.padBottom - 8],
    [W - L.padX + 4, H - L.padBottom - 8],
  ];
  ctx.beginPath();
  for (const [cx, cy] of pontos) {
    ctx.moveTo(cx - cs, cy);
    ctx.lineTo(cx + cs, cy);
    ctx.moveTo(cx, cy - cs);
    ctx.lineTo(cx, cy + cs);
  }
  ctx.stroke();

  // Silhuetas oficiais (Prédio Histórico + Rotunda das Rocas) ligadas por trilho acima do rodapé
  if (!L.ehPaisagem && typeof Path2D !== 'undefined') {
    const baseY = H - L.padBottom - 172;
    ctx.save();
    ctx.fillStyle = archCor;
    ctx.save();
    ctx.translate(52, baseY + 24);
    ctx.scale(1.24, 1.24);
    for (const d of CASARAO_PATHS) {
      ctx.fill(new Path2D(d));
    }
    ctx.restore();

    ctx.save();
    ctx.translate(732, baseY + 40);
    ctx.scale(1.28, 1.28);
    ctx.fill(new Path2D(ROTUNDA_PATH));
    ctx.restore();

    ctx.strokeStyle = archCor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(32, baseY + 106);
    ctx.lineTo(W - 32, baseY + 106);
    ctx.stroke();

    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(64, baseY + 112);
    ctx.lineTo(W - 64, baseY + 112);
    ctx.stroke();

    ctx.fillStyle = '#C52B40';
    ctx.beginPath();
    ctx.arc(W / 2, baseY + 106, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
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
  const temaAtivo: TemaArteInstagram = slide.tema || 'escuro';
  const ehClaro = temaAtivo === 'claro';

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

  // Fundo institucional (Escuro #102C22→#174C36 ou Claro #F4F6F8→#FFFFFF)
  const rad = (152 * Math.PI) / 180;
  const x1 = W * 0.5 - Math.sin(rad) * (W * 0.65);
  const y1 = H * 0.5 - Math.cos(rad) * (H * 0.65);
  const x2 = W * 0.5 + Math.sin(rad) * (W * 0.65);
  const y2 = H * 0.5 + Math.cos(rad) * (H * 0.65);
  const bg = ctx.createLinearGradient(x1, y1, x2, y2);
  if (ehClaro) {
    bg.addColorStop(0, '#F4F6F8');
    bg.addColorStop(0.58, '#FFFFFF');
    bg.addColorStop(1, '#EEF2F5');
  } else {
    bg.addColorStop(0, '#102C22');
    bg.addColorStop(0.52, '#143A2B');
    bg.addColorStop(1, '#174C36');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const logoSrc = ehClaro
    ? '/assets/logos/logo-campus-color.png'
    : '/assets/logos/logo-campus-negativa.png';
  const logoCampus = await carregarElementoImagem(logoSrc);
  const fotoSegura =
    !slide.documentoPessoal &&
    !slide.ehCapaResumo &&
    (slide.template || 'aguardando') === 'aguardando' &&
    slide.fotoUrl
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

  // Substrato arquitetônico e cartográfico
  desenharSubstratoArquitetonicoCanvas(ctx, W, H, L);

  // Filete tricolor oficial sem terracota (64% #174C36 · 14% #D9D3BD · 22% #C52B40)
  const seg1 = Math.round(W * 0.64);
  const seg2 = Math.round(W * 0.14);
  ctx.fillStyle = '#174C36';
  ctx.fillRect(0, 0, seg1, L.fileteH);
  ctx.fillStyle = '#D9D3BD';
  ctx.fillRect(seg1, 0, seg2, L.fileteH);
  ctx.fillStyle = '#C52B40';
  ctx.fillRect(seg1 + seg2, 0, W - seg1 - seg2, L.fileteH);

  // BLOCO 1: Cabeçalho (Emblema oficial SIGAP + wordmark + divisor vermelho #C52B40 + subtítulo + IFRN)
  desenharEmblemaSigapCanvas(
    ctx,
    L.padX,
    L.padTop + Math.max(0, Math.round((L.logoSize - L.emblemaH) / 2)),
    L.emblemaW,
    temaAtivo,
    L.ehPaisagem
  );

  ctx.textBaseline = 'top';
  ctx.fillStyle = ehClaro ? '#102C22' : '#FFFFFF';
  ctx.font = `800 ${L.logoSize}px "Plus Jakarta Sans", "Trebuchet MS", sans-serif`;
  ctx.fillText('SIGAP', L.padX + L.emblemaW + L.gapEmblemaNome, L.padTop);

  ctx.fillStyle = '#C52B40';
  ctx.fillRect(L.divX, L.padTop + 4, 4, L.divH);

  ctx.fillStyle = ehClaro ? '#2C443A' : '#D5E8DA';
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

  // Divisor ferroviário logo abaixo do cabeçalho
  if (!L.ehPaisagem) {
    const trilhoY = L.cabBottomY - 8;
    const trilhoCor = ehClaro ? 'rgba(16, 44, 34, 0.22)' : 'rgba(217, 211, 189, 0.28)';
    const centroRotulo = 'COAPAC · SEAC · SALA D3';
    ctx.font = '600 18px "JetBrains Mono", Consolas, monospace';
    const rotW = ctx.measureText(centroRotulo).width + 34;
    const cx = W / 2;

    ctx.strokeStyle = trilhoCor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.padX, trilhoY);
    ctx.lineTo(cx - rotW / 2, trilhoY);
    ctx.moveTo(cx + rotW / 2, trilhoY);
    ctx.lineTo(W - L.padX, trilhoY);
    ctx.stroke();

    ctx.fillStyle = '#C52B40';
    ctx.beginPath();
    ctx.arc(cx - rotW / 2 + 12, trilhoY, 4.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = ehClaro ? '#2C443A' : '#D9D3BD';
    ctx.textBaseline = 'middle';
    ctx.fillText(centroRotulo, cx - rotW / 2 + 24, trilhoY + 1);
    ctx.textBaseline = 'top';
  } else {
    ctx.strokeStyle = ehClaro ? 'rgba(16, 44, 34, 0.16)' : 'rgba(217, 211, 189, 0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.padX, L.cabBottomY);
    ctx.lineTo(W - L.padX, L.cabBottomY);
    ctx.stroke();
  }

  // BLOCO 3: Rodapé
  const rodChamada = slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.';
  const rodDetalhe =
    slide.rodapeDetalhe || 'Retire na Sala D3 (SEAC) · seg–sex, 07h30–21h00';

  if (!L.ehPaisagem) {
    ctx.strokeStyle = ehClaro ? 'rgba(16, 44, 34, 0.18)' : 'rgba(217, 211, 189, 0.24)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(L.padX, L.rodTopY);
    ctx.lineTo(W - L.padX, L.rodTopY);
    ctx.stroke();
    ctx.fillStyle = '#C52B40';
    ctx.fillRect(L.padX, L.rodTopY - 2, 72, 4);
  }

  ctx.fillStyle = ehClaro ? '#102C22' : '#FFFFFF';
  ctx.font = `800 ${L.rodTituloFont}px "Manrope", "Trebuchet MS", sans-serif`;
  ctx.fillText(rodChamada, L.padX, L.rodTopY + L.rodPadTop);

  if (!L.ehPaisagem) {
    ctx.fillStyle = ehClaro ? '#2C443A' : '#D5E8DA';
    ctx.font = `500 ${L.rodSubFont}px "Inter", "Segoe UI", sans-serif`;
    ctx.fillText(
      rodDetalhe,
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

  // Selo arquitetônico (sem cápsulas genéricas)
  const seloTexto = resolverSeloTextoCanvas(slide);
  const ehDevolvido = L.templateAtivo === 'devolvido';
  ctx.font = `700 ${L.ehPaisagem ? 18 : 21}px "Inter", "Segoe UI", sans-serif`;
  const seloTextoW = ctx.measureText(seloTexto).width;
  const seloPadEsq = L.ehPaisagem ? 36 : 44;
  const seloPadDir = L.ehPaisagem ? 18 : 24;
  const seloW = Math.round(seloTextoW + seloPadEsq + seloPadDir);

  retanguloArredondado(ctx, L.padX, inicioY, seloW, L.seloH, 10);
  if (ehDevolvido) {
    ctx.fillStyle = '#2E8B3C';
    ctx.fill();
    ctx.strokeStyle = '#174C36';
  } else if (ehClaro) {
    ctx.fillStyle = '#102C22';
    ctx.fill();
    ctx.strokeStyle = '#174C36';
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.strokeStyle = '#D9D3BD';
  }
  ctx.lineWidth = 2;
  ctx.stroke();

  if (ehDevolvido) {
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cyS = inicioY + L.seloH / 2;
    ctx.beginPath();
    ctx.moveTo(L.padX + 16, cyS);
    ctx.lineTo(L.padX + 22, cyS + 6);
    ctx.lineTo(L.padX + 33, cyS - 6);
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
  } else {
    ctx.fillStyle = '#C52B40';
    retanguloArredondado(
      ctx,
      L.padX + (L.ehPaisagem ? 14 : 18),
      inicioY + (L.seloH - 14) / 2,
      14,
      14,
      3
    );
    ctx.fill();
    ctx.fillStyle = ehClaro ? '#FFFFFF' : '#102C22';
  }

  ctx.textBaseline = 'middle';
  ctx.fillText(seloTexto, L.padX + seloPadEsq, inicioY + L.seloH / 2 + 1);
  ctx.textBaseline = 'top';

  if (!L.ehPaisagem) {
    const indicador =
      typeof indiceSlide === 'number' && typeof totalSlides === 'number' && totalSlides > 1
        ? `SLIDE ${String(indiceSlide + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`
        : "5°47′S · ROCAS";
    ctx.font = '600 20px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = ehClaro ? '#2C443A' : '#D9D3BD';
    const wInd = ctx.measureText(indicador).width;
    ctx.fillText(indicador, W - L.padX - wInd, inicioY + 11);
  }

  // Cartão principal branco de contraste
  const cardY = inicioY + L.seloH + L.gapSeloCard;
  ctx.save();
  ctx.shadowColor = ehClaro ? 'rgba(16, 44, 34, 0.12)' : 'rgba(8, 22, 17, 0.36)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  retanguloArredondado(ctx, L.padX, cardY, L.areaW, L.cardH, L.ehPaisagem ? 14 : 20);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  if (ehClaro) {
    ctx.save();
    retanguloArredondado(ctx, L.padX, cardY, L.areaW, L.cardH, L.ehPaisagem ? 14 : 20);
    ctx.strokeStyle = '#D4DCE2';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Clip interno no cartão branco
  ctx.save();
  retanguloArredondado(ctx, L.padX, cardY, L.areaW, L.cardH, L.ehPaisagem ? 14 : 20);
  ctx.clip();

  // Filete superior do cartão branco (78% #174C36 / 22% #C52B40)
  const cardBarraW1 = Math.round(L.areaW * 0.78);
  ctx.fillStyle = ehDevolvido ? '#2E8B3C' : '#174C36';
  ctx.fillRect(L.padX, cardY, cardBarraW1, 6);
  ctx.fillStyle = '#C52B40';
  ctx.fillRect(L.padX + cardBarraW1, cardY, L.areaW - cardBarraW1, 6);

  let cursorX = L.padX + L.cardPadX;
  let cursorY = cardY + 6 + L.cardPadY;

  if (temFoto && imgFoto) {
    if (L.ehDoisColunas) {
      const fotoH = Math.max(80, L.cardH - 6 - L.cardPadY * 2);
      desenharImagemCoverArredondada(
        ctx,
        imgFoto,
        L.padX + L.cardPadX,
        cardY + 6 + L.cardPadY,
        L.fotoColLargura,
        fotoH,
        14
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
        14
      );
      cursorY += L.fotoTopoH + (L.compacto ? 12 : 18);
    }
  }

  // Placa de código SIG-XXXX + etiqueta arquivística à direita
  const codTexto = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  ctx.font = `700 ${L.ehPaisagem ? 21 : 25}px "JetBrains Mono", Consolas, monospace`;
  const codTextW = ctx.measureText(codTexto).width;
  const codPadEsq = L.ehPaisagem ? 30 : 38;
  const codPadDir = L.ehPaisagem ? 14 : 18;
  retanguloArredondado(
    ctx,
    cursorX,
    cursorY,
    codTextW + codPadEsq + codPadDir,
    L.codigoH,
    8
  );
  ctx.fillStyle = '#102C22';
  ctx.fill();

  ctx.fillStyle = ehDevolvido ? '#2E8B3C' : '#C52B40';
  ctx.beginPath();
  ctx.arc(cursorX + (L.ehPaisagem ? 15 : 19), cursorY + L.codigoH / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.textBaseline = 'middle';
  ctx.fillText(codTexto, cursorX + codPadEsq, cursorY + L.codigoH / 2 + 1);

  if (!L.ehPaisagem) {
    const codSub =
      slide.subtituloCodigo ||
      (slide.documentoPessoal ? 'SIGILO LGPD' : ehDevolvido ? 'VIA LIVRE' : 'CATALOGADO');
    ctx.font = '600 18px "JetBrains Mono", Consolas, monospace';
    ctx.fillStyle = '#4A6058';
    const wSub = ctx.measureText(codSub).width;
    if (codTextW + codPadEsq + codPadDir + 16 + wSub <= L.textoAreaW) {
      ctx.fillText(codSub, cursorX + L.textoAreaW - wSub, cursorY + L.codigoH / 2 + 1);
    }
  }
  ctx.textBaseline = 'top';
  cursorY += L.codigoH + L.gapCod;

  // Título principal
  ctx.fillStyle = '#102C22';
  ctx.font = `800 ${L.tituloFont}px "Manrope", "Trebuchet MS", sans-serif`;
  for (const linha of L.linhasTitulo) {
    ctx.fillText(linha, cursorX, cursorY);
    cursorY += L.tituloLineH;
  }

  // Descrição complementar
  if (L.linhasDesc.length > 0) {
    cursorY += L.gapDesc;
    ctx.fillStyle = '#2C443A';
    ctx.font = `400 ${L.descFontSize}px "Inter", "Segoe UI", sans-serif`;
    for (const linha of L.linhasDesc) {
      ctx.fillText(linha, cursorX, cursorY);
      cursorY += L.descLineH;
    }
  }

  // Lista de novos objetos cadastrados (template 'novos_cadastrados')
  if (L.listaRows > 0 && slide.itensListaResumo) {
    cursorY += L.gapDesc;
    const itensVisiveis = slide.itensListaResumo.slice(0, L.listaRows);
    for (const itemRes of itensVisiveis) {
      retanguloArredondado(ctx, cursorX, cursorY, L.textoAreaW, L.listaRowH - 8, 10);
      ctx.fillStyle = '#F4F6F8';
      ctx.fill();
      ctx.strokeStyle = '#D4DCE2';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.font = '700 20px "JetBrains Mono", Consolas, monospace';
      ctx.fillStyle = '#174C36';
      const wC = ctx.measureText(itemRes.codigo).width;
      ctx.textBaseline = 'middle';
      ctx.fillText(itemRes.codigo, cursorX + 16, cursorY + (L.listaRowH - 8) / 2);

      ctx.font = '700 21px "Manrope", "Trebuchet MS", sans-serif';
      ctx.fillStyle = '#102C22';
      const maxNomeW = Math.max(80, L.textoAreaW - wC - 48);
      const nomeFit =
        quebrarLinhas(
          medirTexto,
          '700 21px "Manrope", "Trebuchet MS", sans-serif',
          itemRes.nome,
          maxNomeW,
          1
        ).linhas[0] || itemRes.nome;
      ctx.fillText(nomeFit, cursorX + 16 + wC + 16, cursorY + (L.listaRowH - 8) / 2);
      ctx.textBaseline = 'top';
      cursorY += L.listaRowH;
    }
  }

  // Módulos organizados (Localização / Turno / Data ou módulos do template)
  cursorY += L.gapMeta;
  if (L.ehPaisagem) {
    cursorY += 6;
    let metaX = cursorX;
    for (const mod of L.modulos) {
      const rot = `${mod.rotulo}:`;
      ctx.font = `600 ${L.metaLabelSize}px "Inter", "Segoe UI", sans-serif`;
      const wRot = ctx.measureText(rot).width;
      ctx.font = `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      const wVal = ctx.measureText(mod.valor).width;
      if (metaX + wRot + 8 + wVal > cursorX + L.textoAreaW && metaX > cursorX) {
        cursorY += L.metaLineH;
        metaX = cursorX;
      }
      ctx.font = `600 ${L.metaLabelSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#4A6058';
      ctx.fillText(rot, metaX, cursorY + 2);
      ctx.font = `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#102C22';
      ctx.fillText(mod.valor, metaX + wRot + 8, cursorY);
      metaX += wRot + 8 + wVal + 20;
    }
  } else if (L.ehDoisColunas) {
    ctx.strokeStyle = '#D4DCE2';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(cursorX, cursorY);
    ctx.lineTo(cursorX + L.textoAreaW, cursorY);
    ctx.stroke();
    ctx.setLineDash([]);
    cursorY += 12;

    for (const mod of L.modulos) {
      const rot = `${mod.rotulo}:`;
      ctx.font = `600 ${L.metaLabelSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#4A6058';
      ctx.fillText(rot, cursorX, cursorY + 2);
      const wRot = ctx.measureText(rot).width;
      ctx.font = `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#102C22';
      const disp =
        quebrarLinhas(
          medirTexto,
          `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`,
          mod.valor,
          Math.max(60, L.textoAreaW - wRot - 12),
          1
        ).linhas[0] || mod.valor;
      ctx.fillText(disp, cursorX + wRot + 12, cursorY);
      cursorY += L.metaLineH;
    }
  } else {
    cursorY += L.compacto ? 10 : 14;
    const cols = Math.min(3, Math.max(1, L.modulos.length));
    const colGapMeta = 12;
    const cellW = Math.floor((L.textoAreaW - colGapMeta * (cols - 1)) / cols);
    const cellH = Math.max(64, L.metaBlocoH - (L.compacto ? 10 : 14));

    L.modulos.slice(0, 3).forEach((mod, idx) => {
      const cx = cursorX + idx * (cellW + colGapMeta);
      retanguloArredondado(ctx, cx, cursorY, cellW, cellH, 10);
      ctx.fillStyle = '#F4F6F8';
      ctx.fill();
      ctx.strokeStyle = '#D4DCE2';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Barra de acento no topo da célula modular
      ctx.fillStyle = idx === 0 ? '#C52B40' : '#174C36';
      ctx.fillRect(cx + 12, cursorY, Math.min(36, cellW - 24), 4);

      const cellPadY = L.compacto ? 12 : 16;
      ctx.font = `700 ${L.metaLabelSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#4A6058';
      ctx.fillText(mod.rotulo.toUpperCase(), cx + 12, cursorY + cellPadY);

      ctx.font = `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#102C22';
      const linhasVal = quebrarLinhas(
        medirTexto,
        `700 ${L.metaFontSize}px "Inter", "Segoe UI", sans-serif`,
        mod.valor,
        Math.max(40, cellW - 24),
        2
      ).linhas;
      linhasVal.forEach((lv, lIdx) => {
        ctx.fillText(
          lv,
          cx + 12,
          cursorY + cellPadY + 24 + lIdx * Math.round(L.metaFontSize * 1.2)
        );
      });
    });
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
    : params.slide.template && params.slide.template !== 'aguardando'
      ? `sigap-${params.slide.template}`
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
  const baseSlug =
    params.slide.template && params.slide.template !== 'aguardando'
      ? `sigap-${params.slide.template}`
      : params.slide.codigo.toLowerCase();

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
