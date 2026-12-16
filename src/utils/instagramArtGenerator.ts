import type {
  FormatoPostInstagram,
  PostInstagram,
  SlidePostInstagram,
  TipoPostInstagram,
} from '../types/sigap';
import { formatarDataBR } from './sigapLogic';

const LARGURA_ARTE = 1080;
const ALTURA_FEED = 1350;
const ALTURA_STORY = 1920;
const QUALIDADE_JPEG = 0.92;
const LIMITE_BYTES_INSTAGRAM = 8 * 1024 * 1024;

function carregarImagem(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (!src.startsWith('data:') && !src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function retanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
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
  const palavras = texto.trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return [];
  const linhas: string[] = [];
  let atual = '';

  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(tentativa).width <= larguraMax) {
      atual = tentativa;
    } else {
      if (atual) {
        linhas.push(atual);
        if (linhas.length >= maxLinhas) {
          const ultima = linhas[linhas.length - 1];
          linhas[linhas.length - 1] = `${ultima.slice(0, Math.max(1, ultima.length - 1))}…`;
          return linhas;
        }
        atual = palavra;
      } else {
        linhas.push(`${palavra.slice(0, 26)}…`);
        if (linhas.length >= maxLinhas) return linhas;
        atual = '';
      }
    }
  }
  if (atual && linhas.length < maxLinhas) {
    linhas.push(atual);
  }
  return linhas;
}

function desenharImagemCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  raio: number
): void {
  ctx.save();
  retanguloArredondado(ctx, x, y, w, h, raio);
  ctx.clip();
  const proporcaoAlvo = w / h;
  const proporcaoImg = img.width / img.height;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (proporcaoImg > proporcaoAlvo) {
    sw = img.height * proporcaoAlvo;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / proporcaoAlvo;
    sy = (img.height - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
  ctx.restore();
}

export async function renderizarSlideCanvasInstagram(params: {
  slide: SlidePostInstagram;
  tipo: TipoPostInstagram;
  formato: FormatoPostInstagram;
  indiceSlide?: number;
  totalSlides?: number;
}): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const ehStory = params.formato === 'story';
  const largura = LARGURA_ARTE;
  const altura = ehStory ? ALTURA_STORY : ALTURA_FEED;

  const canvas = document.createElement('canvas');
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto Canvas 2D indisponível para gerar a arte.');
  }

  // Fundo em degradê 145deg fiel ao Manual v3.17.0 / HTML referência (#075234)
  const rad = (145 * Math.PI) / 180;
  const cx = largura / 2;
  const cy = altura / 2;
  const diag = Math.hypot(largura, altura) / 2;
  const dx = Math.sin(rad) * diag;
  const dy = -Math.cos(rad) * diag;
  const grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  grad.addColorStop(0, '#075234');
  grad.addColorStop(0.5, '#0B422B');
  grad.addColorStop(1, '#123629');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, largura, altura);

  // Textura sutil geométrica ferroviária ao fundo (muito discreta)
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
  ctx.lineWidth = 2;
  for (let offset = -200; offset < altura + 200; offset += 140) {
    ctx.beginPath();
    ctx.moveTo(0, offset);
    ctx.lineTo(largura, offset - 260);
    ctx.stroke();
  }
  ctx.restore();

  // Filete tricolor superior (76% #087B49 / 10% #2C699A / 14% #C52B40)
  const alturaFilete = 16;
  ctx.fillStyle = '#087B49';
  ctx.fillRect(0, 0, largura * 0.76, alturaFilete);
  ctx.fillStyle = '#2C699A';
  ctx.fillRect(largura * 0.76, 0, largura * 0.1, alturaFilete);
  ctx.fillStyle = '#C52B40';
  ctx.fillRect(largura * 0.86, 0, largura * 0.14, alturaFilete);

  const padX = 80;
  const topY = ehStory ? 116 : 88;
  const bottomPad = ehStory ? 110 : 68;
  const larguraUtil = largura - padX * 2;

  // Cabeçalho institucional: "SIGAP" exclusivo em Plus Jakarta Sans 800
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 68px "Plus Jakarta Sans", "Trebuchet MS", sans-serif';
  const sigapLargura = ctx.measureText('SIGAP').width;
  ctx.fillText('SIGAP', padX, topY);

  const divX = padX + sigapLargura + 26;
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(divX, topY + 6, 4, 56);

  ctx.fillStyle = '#CFE6D5';
  ctx.font = '600 22px "Inter", "Segoe UI", sans-serif';
  ctx.fillText('Achados & Perdidos', divX + 22, topY + 6);
  ctx.fillText('IFRN Campus Natal – Centro Histórico', divX + 22, topY + 35);

  // Logo oficial do campus no canto direito (se disponível localmente)
  const logoImg = await carregarImagem('/assets/logos/logo-campus-negativa.png');
  if (logoImg && logoImg.width > 0 && logoImg.height > 0) {
    const logoH = 54;
    const logoW = (logoImg.width / logoImg.height) * logoH;
    ctx.drawImage(logoImg, largura - padX - logoW, topY + 6, logoW, logoH);
  }

  // Linha divisória do cabeçalho
  const headerBottomY = topY + 96;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, headerBottomY);
  ctx.lineTo(largura - padX, headerBottomY);
  ctx.stroke();

  // Rodapé institucional
  const footerHeight = 140;
  const footerTopY = altura - bottomPad - footerHeight;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(padX, footerTopY);
  ctx.lineTo(largura - padX, footerTopY);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Manrope", "Trebuchet MS", sans-serif';
  ctx.fillText('ENCONTRE. IDENTIFIQUE. RECUPERE.', padX, footerTopY + 26);

  ctx.fillStyle = '#CFE6D5';
  ctx.font = '500 26px "Inter", "Segoe UI", sans-serif';
  ctx.fillText(
    'É seu? Retire na Sala D3 · seg–sex, 07h30–21h00',
    padX,
    footerTopY + 72
  );
  ctx.fillText('Acervo completo: link na bio', padX, footerTopY + 108);

  // Área central (selo + cartão branco)
  const midTop = headerBottomY + 36;
  const midBottom = footerTopY - 36;

  const ehVoltou = params.tipo === 'voltou_para_casa';
  const textoSelo = ehVoltou ? 'VOLTOU PARA CASA' : 'AGUARDANDO DONO';

  // Mede conteúdo do card antes de posicionar verticalmente no centro da área útil
  const slide = params.slide;
  const docPessoal = slide.documentoPessoal;
  const tituloTexto = docPessoal ? 'Documento pessoal encontrado' : slide.nome;
  const descTexto = docPessoal ? '' : (slide.descricao || '').trim();
  const temFoto = !docPessoal && Boolean(slide.fotoUrl);
  const imgFoto = temFoto && slide.fotoUrl ? await carregarImagem(slide.fotoUrl) : null;
  const exibirFotoNoCard = Boolean(imgFoto && imgFoto.width > 0);

  const cardPadX = 52;
  const cardPadTop = 48;
  const cardPadBottom = 42;
  const cardInternoW = larguraUtil - cardPadX * 2;

  const fotoAltura = exibirFotoNoCard ? (ehStory ? 440 : 310) : 0;
  const fotoEspaco = exibirFotoNoCard ? fotoAltura + 28 : 0;

  ctx.font = '800 58px "Manrope", "Trebuchet MS", sans-serif';
  const linhasTitulo = quebrarLinhas(ctx, tituloTexto, cardInternoW, 3);
  const tituloAltura = linhasTitulo.length * 68;

  ctx.font = '400 29px "Inter", "Segoe UI", sans-serif';
  const linhasDesc = descTexto ? quebrarLinhas(ctx, descTexto, cardInternoW, 3) : [];
  const descAltura = linhasDesc.length > 0 ? linhasDesc.length * 40 + 18 : 0;

  const codigoAltura = 50;
  const metaAltura = 176;
  const cardHeight =
    cardPadTop +
    codigoAltura +
    22 +
    fotoEspaco +
    tituloAltura +
    descAltura +
    26 +
    metaAltura +
    cardPadBottom;

  const seloHeight = 52;
  const gapSeloCard = 26;
  const totalBlocoMid = seloHeight + gapSeloCard + cardHeight;
  const disponivelMid = midBottom - midTop;
  const blocoStartY =
    midTop + Math.max(0, Math.round((disponivelMid - totalBlocoMid) / 2));

  // Desenha selo superior
  ctx.font = '700 23px "Inter", "Segoe UI", sans-serif';
  const seloW = ctx.measureText(textoSelo).width + 54;
  ctx.save();
  retanguloArredondado(ctx, padX, blocoStartY, seloW, seloHeight, 26);
  ctx.fillStyle = ehVoltou ? '#ECFDF5' : '#FFFBEB';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = ehVoltou ? '#A7F3D0' : '#F5D9A8';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = ehVoltou ? '#047857' : '#B45309';
  ctx.textBaseline = 'middle';
  ctx.fillText(textoSelo, padX + 27, blocoStartY + seloHeight / 2 + 1);

  // Indicador de slide em carrossel ou +60 dias
  const ehCarrossel = (params.totalSlides || 1) > 1;
  const diasAcervo = slide.diasNoAcervo ?? 0;
  if (ehCarrossel || diasAcervo >= 60) {
    const infoExtra = [
      ehCarrossel
        ? `Slide ${(params.indiceSlide ?? 0) + 1} de ${params.totalSlides}`
        : null,
      diasAcervo >= 60 ? `+60 dias no acervo` : null,
    ]
      .filter(Boolean)
      .join(' · ');
    ctx.font = '600 22px "Inter", "Segoe UI", sans-serif';
    const extraW = ctx.measureText(infoExtra).width;
    ctx.fillStyle = '#CFE6D5';
    ctx.fillText(infoExtra, largura - padX - extraW, blocoStartY + seloHeight / 2 + 1);
  }

  // Cartão branco principal
  const cardY = blocoStartY + seloHeight + gapSeloCard;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.22)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  retanguloArredondado(ctx, padX, cardY, larguraUtil, cardHeight, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  let cursorY = cardY + cardPadTop;
  const contentX = padX + cardPadX;

  // Código SIG-XXXX em JetBrains Mono
  ctx.textBaseline = 'middle';
  ctx.font = '600 28px "JetBrains Mono", Consolas, monospace';
  const codW = ctx.measureText(slide.codigo).width + 40;
  ctx.save();
  retanguloArredondado(ctx, contentX, cursorY, codW, codigoAltura, 12);
  ctx.fillStyle = '#D5E9DC';
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#075234';
  ctx.fillText(slide.codigo, contentX + 20, cursorY + codigoAltura / 2 + 1);
  cursorY += codigoAltura + 24;

  // Foto do item SOMENTE quando houver foto e não for documento pessoal (sem caixa vazia!)
  if (exibirFotoNoCard && imgFoto) {
    desenharImagemCover(
      ctx,
      imgFoto,
      contentX,
      cursorY,
      cardInternoW,
      fotoAltura,
      16
    );
    cursorY += fotoAltura + 26;
  }

  // Título (Manrope 800)
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#1E293B';
  ctx.font = '800 58px "Manrope", "Trebuchet MS", sans-serif';
  for (const linha of linhasTitulo) {
    ctx.fillText(linha, contentX, cursorY);
    cursorY += 68;
  }

  // Descrição (Inter 400) — oculta para documento pessoal
  if (linhasDesc.length > 0) {
    cursorY += 14;
    ctx.fillStyle = '#475569';
    ctx.font = '400 29px "Inter", "Segoe UI", sans-serif';
    for (const linha of linhasDesc) {
      ctx.fillText(linha, contentX, cursorY);
      cursorY += 40;
    }
  }

  cursorY += 26;

  // Linha tracejada separadora dos metadados
  ctx.save();
  ctx.setLineDash([8, 8]);
  ctx.strokeStyle = '#DBE2DE';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(contentX, cursorY);
  ctx.lineTo(contentX + cardInternoW, cursorY);
  ctx.stroke();
  ctx.restore();

  cursorY += 28;

  const linhasMeta: Array<[string, string]> = [
    ['Achado em:', slide.local],
    ['Turno:', slide.turno],
    ['Data:', formatarDataBR(slide.dataAchado)],
  ];

  for (const [rotulo, valor] of linhasMeta) {
    ctx.font = '500 27px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.fillText(rotulo, contentX, cursorY);
    const rotuloW = ctx.measureText(rotulo).width;

    ctx.font = '600 27px "Inter", "Segoe UI", sans-serif';
    ctx.fillStyle = '#1E293B';
    ctx.fillText(valor, contentX + rotuloW + 14, cursorY);
    cursorY += 48;
  }

  return canvas;
}

export async function canvasParaJpegBlob(
  canvas: HTMLCanvasElement
): Promise<Blob> {
  const converter = (qualidade: number) =>
    new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Falha ao exportar imagem JPEG.'));
        },
        'image/jpeg',
        qualidade
      );
    });

  let blob = await converter(QUALIDADE_JPEG);
  if (blob.size > LIMITE_BYTES_INSTAGRAM) {
    blob = await converter(0.84);
  }
  return blob;
}

export async function blobParaDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo JPEG.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsDataURL(blob);
  });
}

export async function gerarJpegsPostInstagram(
  post: PostInstagram
): Promise<Array<{ arquivoSugerido: string; blob: Blob; dataUrl: string }>> {
  const saida: Array<{ arquivoSugerido: string; blob: Blob; dataUrl: string }> =
    [];
  const slides = post.slides;

  for (let i = 0; i < slides.length; i += 1) {
    const canvas = await renderizarSlideCanvasInstagram({
      slide: slides[i],
      tipo: post.tipo,
      formato: post.formato,
      indiceSlide: i,
      totalSlides: slides.length,
    });
    const blob = await canvasParaJpegBlob(canvas);
    const dataUrl = await blobParaDataUrl(blob);
    const sufixo =
      slides.length > 1 ? `-slide-${String(i + 1).padStart(2, '0')}` : '';
    const arquivoSugerido = `${post.codigoPrincipal.toLowerCase()}-${post.formato}${sufixo}-instagram.jpg`;
    saida.push({ arquivoSugerido, blob, dataUrl });
  }

  return saida;
}
