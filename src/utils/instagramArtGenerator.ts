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

function quebrarLinhas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  larguraMax: number,
  maxLinhas: number
): string[] {
  const palavras = (texto || '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return [];
  const linhas: string[] = [];
  let atual = '';

  for (const palavra of palavras) {
    const candidato = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(candidato).width <= larguraMax) {
      atual = candidato;
      continue;
    }
    if (atual) {
      linhas.push(atual);
      if (linhas.length >= maxLinhas) {
        const ultima = linhas[maxLinhas - 1];
        let cortada = ultima;
        while (cortada.length > 3 && ctx.measureText(`${cortada}…`).width > larguraMax) {
          cortada = cortada.slice(0, -1).trimEnd();
        }
        linhas[maxLinhas - 1] = `${cortada}…`;
        return linhas;
      }
      atual = palavra;
    } else {
      let pedaco = palavra;
      while (pedaco.length > 3 && ctx.measureText(`${pedaco}…`).width > larguraMax) {
        pedaco = pedaco.slice(0, -1);
      }
      linhas.push(`${pedaco}…`);
      if (linhas.length >= maxLinhas) return linhas;
      atual = '';
    }
  }
  if (atual && linhas.length < maxLinhas) {
    linhas.push(atual);
  }
  return linhas;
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

export async function renderizarArteInstagramCanvas(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
}): Promise<HTMLCanvasElement> {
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

  // Filete tricolor institucional no topo (76% #087B49 / 10% #2C699A / 14% #C52B40)
  const fileteH = formato === 'paisagem' ? 12 : 16;
  ctx.fillStyle = '#087B49';
  ctx.fillRect(0, 0, Math.round(W * 0.76), fileteH);
  ctx.fillStyle = '#2C699A';
  ctx.fillRect(Math.round(W * 0.76), 0, Math.round(W * 0.1), fileteH);
  ctx.fillStyle = '#C52B40';
  ctx.fillRect(Math.round(W * 0.86), 0, W - Math.round(W * 0.86), fileteH);

  // Margens (Story respeita zonas de interface do Instagram ~240px topo / ~280px base)
  const padX = formato === 'paisagem' ? 56 : formato === 'quadrado' ? 72 : 80;
  const padTop =
    formato === 'story' ? 240 : formato === 'paisagem' ? 44 : formato === 'quadrado' ? 74 : 88;
  const padBottom =
    formato === 'story' ? 280 : formato === 'paisagem' ? 28 : formato === 'quadrado' ? 56 : 68;
  const areaW = W - padX * 2;

  // Cabeçalho
  const logoCampus = await carregarElementoImagem('/assets/logos/logo-campus-negativa.png');
  const ehPaisagem = formato === 'paisagem';
  const logoSize = ehPaisagem ? 44 : 68;
  const cabPadBottom = ehPaisagem ? 14 : 28;

  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${logoSize}px "Plus Jakarta Sans", "Trebuchet MS", sans-serif`;
  ctx.fillText('SIGAP', padX, padTop);
  const logoW = ctx.measureText('SIGAP').width;

  const divX = padX + logoW + (ehPaisagem ? 20 : 28);
  const divH = ehPaisagem ? 38 : 54;
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(divX, padTop + 4, 4, divH);

  ctx.fillStyle = '#CFE6D5';
  ctx.font = `500 ${ehPaisagem ? 18 : 22}px "Inter", "Segoe UI", sans-serif`;
  ctx.fillText('Achados & Perdidos', divX + 20, padTop + 2);
  ctx.fillText(
    'IFRN Campus Natal – Centro Histórico',
    divX + 20,
    padTop + (ehPaisagem ? 22 : 30)
  );

  if (logoCampus && logoCampus.naturalWidth > 0) {
    const hLogo = ehPaisagem ? 38 : 56;
    const wLogo = Math.round((logoCampus.naturalWidth / logoCampus.naturalHeight) * hLogo);
    ctx.drawImage(logoCampus, W - padX - wLogo, padTop + 2, wLogo, hLogo);
  }

  const cabBottomY = padTop + Math.max(logoSize, divH) + cabPadBottom;
  ctx.strokeStyle = 'rgba(255,255,255,0.20)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, cabBottomY);
  ctx.lineTo(W - padX, cabBottomY);
  ctx.stroke();

  // Rodapé
  const rodPadTop = ehPaisagem ? 10 : 26;
  const rodTextoH = ehPaisagem ? 26 : 114;
  const rodTopY = H - padBottom - rodTextoH - rodPadTop;

  if (!ehPaisagem) {
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(padX, rodTopY);
    ctx.lineTo(W - padX, rodTopY);
    ctx.stroke();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${ehPaisagem ? 22 : formato === 'story' ? 34 : 30}px "Manrope", "Trebuchet MS", sans-serif`;
  ctx.fillText('ENCONTRE. IDENTIFIQUE. RECUPERE.', padX, rodTopY + rodPadTop);

  if (!ehPaisagem) {
    ctx.fillStyle = '#CFE6D5';
    ctx.font = `500 ${formato === 'story' ? 30 : 26}px "Inter", "Segoe UI", sans-serif`;
    ctx.fillText(
      'É seu? Retire na Sala D3 · seg–sex, 07h30–21h00',
      padX,
      rodTopY + rodPadTop + 42
    );
    ctx.fillText('Acervo completo: link na bio', padX, rodTopY + rodPadTop + 78);
  }

  // Área central entre cabeçalho e rodapé
  const midTop = cabBottomY + (ehPaisagem ? 12 : 24);
  const midBottom = rodTopY - (ehPaisagem ? 12 : 24);
  const midH = Math.max(120, midBottom - midTop);

  // Carrega foto do objeto apenas se existir e NÃO for documento pessoal nem capa de resumo
  const fotoSegura =
    !slide.documentoPessoal && !slide.ehCapaResumo && slide.fotoUrl
      ? await redimensionarImagemParaPost(slide.fotoUrl, 1400)
      : null;
  const imgFoto = fotoSegura ? await carregarElementoImagem(fotoSegura) : null;
  const temFoto = Boolean(imgFoto && imgFoto.naturalWidth > 0);

  // Mede o cartão branco primeiro para centralizar verticalmente na zona central
  const seloH = ehPaisagem ? 34 : 50;
  const gapSeloCard = ehPaisagem ? 12 : 24;

  const ehDoisColunas =
    temFoto && (formato === 'quadrado' || formato === 'paisagem');
  const cardPadX = ehPaisagem ? (temFoto ? 24 : 32) : formato === 'quadrado' ? 44 : 48;
  const cardPadY = ehPaisagem ? (temFoto ? 20 : 24) : formato === 'quadrado' ? 38 : 44;

  const tituloTexto = slide.ehCapaResumo
    ? slide.nome
    : slide.documentoPessoal
      ? 'Documento pessoal'
      : slide.nome;

  const descTexto =
    slide.ehCapaResumo
      ? slide.descricao
      : slide.documentoPessoal || temFoto || ehPaisagem
        ? ''
        : (slide.descricao || '').trim();

  const tituloFontSize = slide.ehCapaResumo
    ? 60
    : formato === 'story'
      ? temFoto
        ? 64
        : 76
      : formato === 'quadrado'
        ? temFoto
          ? 48
          : 58
        : formato === 'paisagem'
          ? temFoto
            ? 34
            : 40
          : temFoto
            ? 54
            : 66;
  const tituloLineH = Math.round(tituloFontSize * 1.12);

  const fotoColLargura = formato === 'paisagem' ? 240 : 340;
  const colGap = formato === 'paisagem' ? 24 : 36;
  const textoAreaW = ehDoisColunas
    ? areaW - cardPadX * 2 - fotoColLargura - colGap
    : areaW - cardPadX * 2;

  ctx.font = `800 ${tituloFontSize}px "Manrope", "Trebuchet MS", sans-serif`;
  const maxLinhasTitulo = ehPaisagem ? 2 : 3;
  const linhasTitulo = quebrarLinhas(ctx, tituloTexto, textoAreaW, maxLinhasTitulo);

  const descFontSize = formato === 'story' ? 32 : 28;
  const descLineH = Math.round(descFontSize * 1.38);
  ctx.font = `400 ${descFontSize}px "Inter", "Segoe UI", sans-serif`;
  const linhasDesc = descTexto ? quebrarLinhas(ctx, descTexto, textoAreaW, 3) : [];

  const codigoH = ehPaisagem ? 36 : 50;
  const metaFontSize = ehPaisagem ? 22 : formato === 'story' ? 31 : 27;
  const metaLineH = ehPaisagem ? 30 : formato === 'story' ? 42 : 36;
  const metaPadTop = ehPaisagem ? 6 : 22;
  const metaBlocoH = slide.ehCapaResumo
    ? metaPadTop + metaLineH * 2
    : ehPaisagem
      ? metaPadTop + metaLineH
      : metaPadTop + metaLineH * 3;

  const fotoTopoH =
    temFoto && !ehDoisColunas ? (formato === 'story' ? 460 : 300) : 0;

  let conteudoTextoH =
    codigoH +
    (ehPaisagem ? 10 : 18) +
    linhasTitulo.length * tituloLineH +
    (linhasDesc.length > 0 ? (ehPaisagem ? 8 : 16) + linhasDesc.length * descLineH : 0) +
    (ehPaisagem ? 8 : 16) +
    metaBlocoH;

  if (ehDoisColunas) {
    const minFotoH = formato === 'paisagem' ? 180 : 280;
    conteudoTextoH = Math.max(conteudoTextoH, minFotoH);
  }

  const cardH = Math.min(
    midH - seloH - gapSeloCard,
    cardPadY * 2 + fotoTopoH + (fotoTopoH > 0 ? 20 : 0) + conteudoTextoH
  );

  const blocoTotalH = seloH + gapSeloCard + cardH;
  const inicioY = Math.max(midTop, midTop + Math.round((midH - blocoTotalH) / 2));

  // Selo âmbar "AGUARDANDO DONO" (ou "RESUMO SEMANAL" na capa)
  const seloTexto = slide.ehCapaResumo
    ? 'RESUMO SEMANAL DO ACERVO'
    : 'AGUARDANDO DONO';
  ctx.font = `700 ${ehPaisagem ? 18 : 24}px "Inter", "Segoe UI", sans-serif`;
  const seloTextoW = ctx.measureText(seloTexto).width;
  const seloW = Math.round(seloTextoW + (ehPaisagem ? 36 : 56));
  retanguloArredondado(ctx, padX, inicioY, seloW, seloH, 999);
  ctx.fillStyle = '#FFFBEB';
  ctx.fill();
  ctx.strokeStyle = '#F5D9A8';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#B45309';
  ctx.textBaseline = 'middle';
  ctx.fillText(seloTexto, padX + (ehPaisagem ? 18 : 28), inicioY + seloH / 2 + 1);
  ctx.textBaseline = 'top';

  if (
    typeof indiceSlide === 'number' &&
    typeof totalSlides === 'number' &&
    totalSlides > 1 &&
    !ehPaisagem
  ) {
    const indicador = `Slide ${indiceSlide + 1} de ${totalSlides}`;
    ctx.font = '600 24px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#CFE6D5';
    const wInd = ctx.measureText(indicador).width;
    ctx.fillText(indicador, W - padX - wInd, inicioY + 12);
  }

  // Cartão branco
  const cardY = inicioY + seloH + gapSeloCard;
  ctx.save();
  ctx.shadowColor = 'rgba(7, 82, 52, 0.25)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 12;
  retanguloArredondado(ctx, padX, cardY, areaW, cardH, ehPaisagem ? 18 : 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  let cursorX = padX + cardPadX;
  let cursorY = cardY + cardPadY;

  if (temFoto && imgFoto) {
    if (ehDoisColunas) {
      const fotoH = cardH - cardPadY * 2;
      desenharImagemCoverArredondada(
        ctx,
        imgFoto,
        padX + cardPadX,
        cardY + cardPadY,
        fotoColLargura,
        fotoH,
        16
      );
      cursorX = padX + cardPadX + fotoColLargura + colGap;
    } else {
      desenharImagemCoverArredondada(
        ctx,
        imgFoto,
        padX + cardPadX,
        cursorY,
        areaW - cardPadX * 2,
        fotoTopoH,
        16
      );
      cursorY += fotoTopoH + 20;
    }
  }

  // Etiqueta código SIG-XXXX (JetBrains Mono)
  const codTexto = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  ctx.font = `600 ${ehPaisagem ? 22 : 28}px "JetBrains Mono", Consolas, monospace`;
  const codTextW = ctx.measureText(codTexto).width;
  const codPadX = ehPaisagem ? 14 : 20;
  retanguloArredondado(ctx, cursorX, cursorY, codTextW + codPadX * 2, codigoH, 12);
  ctx.fillStyle = '#D5E9DC';
  ctx.fill();

  ctx.fillStyle = '#075234';
  ctx.textBaseline = 'middle';
  ctx.fillText(codTexto, cursorX + codPadX, cursorY + codigoH / 2 + 1);
  ctx.textBaseline = 'top';
  cursorY += codigoH + (ehPaisagem ? 10 : 18);

  // Nome do objeto (Manrope 800)
  ctx.fillStyle = '#1E293B';
  ctx.font = `800 ${tituloFontSize}px "Manrope", "Trebuchet MS", sans-serif`;
  for (const linha of linhasTitulo) {
    ctx.fillText(linha, cursorX, cursorY);
    cursorY += tituloLineH;
  }

  // Descrição (apenas quando não houver foto e não for documento pessoal nem paisagem)
  if (linhasDesc.length > 0) {
    cursorY += ehPaisagem ? 6 : 14;
    ctx.fillStyle = '#475569';
    ctx.font = `400 ${descFontSize}px "Inter", "Segoe UI", sans-serif`;
    for (const linha of linhasDesc) {
      ctx.fillText(linha, cursorX, cursorY);
      cursorY += descLineH;
    }
  }

  // Metadados (Achado em / Turno / Data)
  cursorY += ehPaisagem ? 8 : 16;
  if (!ehPaisagem) {
    ctx.strokeStyle = '#DBE2DE';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(cursorX, cursorY);
    ctx.lineTo(cursorX + textoAreaW, cursorY);
    ctx.stroke();
    ctx.setLineDash([]);
    cursorY += 18;
  }

  const dataFmt = formatarDataBrSimples(slide.dataAchado);
  if (slide.ehCapaResumo) {
    const linhasCapa = [
      ['Itens no resumo:', `${slide.totalItensResumo ?? 0} objeto(s)`],
      ['Mais de 60 dias:', `${slide.qtdMais60Dias ?? 0} prioritário(s)`],
    ];
    for (const [rotulo, valor] of linhasCapa) {
      ctx.font = `400 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, cursorX, cursorY);
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#1E293B';
      ctx.fillText(valor, cursorX + wRot + 12, cursorY);
      cursorY += metaLineH;
    }
  } else if (ehPaisagem) {
    // Em Paisagem, mantém a linha compacta lado a lado como no HTML
    let metaX = cursorX;
    const itensMeta = [
      ['Achado em:', slide.local],
      ['Turno:', slide.turno],
      ['Data:', dataFmt],
    ];
    for (const [rotulo, valor] of itensMeta) {
      ctx.font = `400 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      const wVal = ctx.measureText(valor).width;
      if (metaX + wRot + 8 + wVal > cursorX + textoAreaW && metaX > cursorX) {
        cursorY += metaLineH;
        metaX = cursorX;
      }
      ctx.font = `400 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, metaX, cursorY);
      ctx.font = `600 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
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
      ctx.font = `400 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#64748B';
      ctx.fillText(rotulo, cursorX, cursorY);
      const wRot = ctx.measureText(rotulo).width;
      ctx.font = `600 ${metaFontSize}px "Inter", "Segoe UI", sans-serif`;
      ctx.fillStyle = '#1E293B';
      const disp = quebrarLinhas(ctx, valor, Math.max(80, textoAreaW - wRot - 12), 1)[0] || valor;
      ctx.fillText(disp, cursorX + wRot + 12, cursorY);
      cursorY += metaLineH;
    }
  }

  return canvas;
}

export async function exportarFormatoJpgBlob(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide?: number;
  totalSlides?: number;
}): Promise<{ blob: Blob; nomeArquivo: string }> {
  const canvas = await renderizarArteInstagramCanvas(params);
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
