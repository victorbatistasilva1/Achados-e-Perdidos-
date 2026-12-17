import {
  CASARAO_LINEART_GRUPOS,
  type GrupoLineArtFachada,
  ROTUNDA_LINEART_GRUPOS,
} from '../components/FachadasCampus';
import { obterCamadasEmblemaEstaticoSigap } from '../config/marcaSigapVetores';
import { ErroAssetPost, type ImagemAssetCarregada } from './carregadorAssetsPost';
import {
  type CenaPostInstagram,
  type IconeLocalizacaoCena,
  calcularDestinoContain,
  calcularRecorteCover,
} from './instagramCena';

export interface AssetsRenderizacaoCena {
  readonly foto?: ImagemAssetCarregada | null;
  readonly logoCampus?: ImagemAssetCarregada | null;
  readonly fotoErro?: ErroAssetPost | null;
}

export interface OpcoesRenderizadorCenaCanvas {
  readonly criarCanvas?: (largura: number, altura: number) => HTMLCanvasElement;
  readonly criarPath2D?: (d: string) => Path2D;
}

export interface ParametrosRenderizarCenaPostCanvas {
  readonly cena: CenaPostInstagram;
  readonly assets?: AssetsRenderizacaoCena;
  readonly canvasDestino?: HTMLCanvasElement;
  readonly opcoes?: OpcoesRenderizadorCenaCanvas;
}

export interface ResultadoRenderizacaoCenaCanvas {
  readonly canvas: HTMLCanvasElement;
  readonly transbordou: boolean;
}

function criarPath(
  d: string,
  criarPath2D?: (d: string) => Path2D
): Path2D | null {
  if (criarPath2D) return criarPath2D(d);
  if (typeof Path2D !== 'undefined') return new Path2D(d);
  return null;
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

const LUCIDE_MAP_PIN_PATH =
  'M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0';
const LUCIDE_CLOCK_HANDS_PATH = 'M12 7v5l3.2 1.8';
const LUCIDE_CALENDAR_LINES_PATH = 'M8 2.5v4M16 2.5v4M3 9.5h18';

function desenharIconeModuloCanvas(
  ctx: CanvasRenderingContext2D,
  icone: IconeLocalizacaoCena,
  criarPath2DFn?: (d: string) => Path2D
) {
  const escala = icone.tamanho / 24;
  const tipo = icone.tipo ?? 'map_pin';
  ctx.save();
  ctx.translate(icone.x, icone.y);
  ctx.scale(escala, escala);
  ctx.strokeStyle = icone.corTraco;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (tipo === 'clock') {
    ctx.beginPath();
    ctx.arc(12, 12, 9.5, 0, Math.PI * 2);
    ctx.stroke();

    const p = criarPath(LUCIDE_CLOCK_HANDS_PATH, criarPath2DFn);
    if (p) {
      ctx.stroke(p);
    } else {
      ctx.beginPath();
      ctx.moveTo(12, 7);
      ctx.lineTo(12, 12);
      ctx.lineTo(15.2, 13.8);
      ctx.stroke();
    }
  } else if (tipo === 'calendar') {
    retanguloArredondado(ctx, 3, 4.5, 18, 16.5, 2.2);
    ctx.stroke();

    const p = criarPath(LUCIDE_CALENDAR_LINES_PATH, criarPath2DFn);
    if (p) {
      ctx.stroke(p);
    } else {
      ctx.beginPath();
      ctx.moveTo(8, 2.5);
      ctx.lineTo(8, 6.5);
      ctx.moveTo(16, 2.5);
      ctx.lineTo(16, 6.5);
      ctx.moveTo(3, 9.5);
      ctx.lineTo(21, 9.5);
      ctx.stroke();
    }
  } else {
    const p = criarPath(LUCIDE_MAP_PIN_PATH, criarPath2DFn);
    if (p) {
      ctx.stroke(p);
    } else {
      ctx.beginPath();
      ctx.arc(12, 10, 8, Math.PI, 0, false);
      ctx.lineTo(12, 22);
      ctx.lineTo(4, 10);
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(12, 10, 3, 0, Math.PI * 2);
    ctx.fillStyle = icone.corPonto;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  ctx.restore();
}

function desenharGruposLineArtCanvas(
  ctx: CanvasRenderingContext2D,
  grupos: readonly GrupoLineArtFachada[],
  cor: string,
  opacidadeGrupo: number,
  x: number,
  y: number,
  escala: number,
  criarPath2DFn?: (d: string) => Path2D
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  ctx.strokeStyle = cor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const grupo of grupos) {
    ctx.globalAlpha = opacidadeGrupo * (grupo.strokeOpacity ?? 1);
    ctx.lineWidth = (grupo.strokeWidth * 2) / Math.max(0.1, escala);

    for (const prim of grupo.primitivas) {
      if (prim.kind === 'rect') {
        ctx.strokeRect(prim.x, prim.y, prim.width, prim.height);
      } else if (prim.kind === 'line') {
        ctx.beginPath();
        ctx.moveTo(prim.x1, prim.y1);
        ctx.lineTo(prim.x2, prim.y2);
        ctx.stroke();
      } else {
        const p = criarPath(prim.d, criarPath2DFn);
        if (p) {
          ctx.stroke(p);
        }
      }
    }
  }

  ctx.restore();
}

function desenharEmblemaSigapCanvas(
  ctx: CanvasRenderingContext2D,
  emblema: CenaPostInstagram['cabecalho']['emblema'],
  criarPath2DFn?: (d: string) => Path2D
) {
  const camadas = obterCamadasEmblemaEstaticoSigap(
    emblema.variante,
    emblema.simplificado
  );
  const escala = emblema.largura / 120;
  ctx.save();
  ctx.translate(emblema.x, emblema.y);
  ctx.scale(escala, escala);
  for (const c of camadas) {
    ctx.fillStyle = c.fill;
    if (c.kind === 'path') {
      const p = criarPath(c.d, criarPath2DFn);
      if (p) {
        ctx.fill(p, c.fillRule || 'nonzero');
      }
    } else {
      ctx.beginPath();
      ctx.arc(c.cx, c.cy, c.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function desenharSubstratoCanvas(
  ctx: CanvasRenderingContext2D,
  cena: CenaPostInstagram,
  criarPath2DFn?: (d: string) => Path2D
) {
  const { largura: W, altura: H, substrato } = cena;

  // Grade arquitetônica discreta
  ctx.save();
  ctx.globalAlpha = substrato.grade.opacidade;
  ctx.strokeStyle = substrato.grade.cor;
  ctx.lineWidth = substrato.grade.larguraLinha;
  ctx.beginPath();
  for (let gx = substrato.grade.passo; gx < W; gx += substrato.grade.passo) {
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
  }
  for (let gy = substrato.grade.passo; gy < H; gy += substrato.grade.passo) {
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
  }
  ctx.stroke();
  ctx.restore();

  // Arcos radiais da Rotunda no topo direito
  if (substrato.arcos.ativo) {
    ctx.save();
    ctx.globalAlpha = substrato.arcos.opacidade;
    ctx.strokeStyle = substrato.arcos.cor;
    for (const anel of substrato.arcos.aneis) {
      ctx.lineWidth = anel.larguraLinha;
      ctx.setLineDash(anel.tracejado ? [...anel.tracejado] : []);
      ctx.beginPath();
      ctx.arc(substrato.arcos.cx, substrato.arcos.cy, anel.raio, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.restore();
  }

  // Cruzetas técnicas nos vértices da área segura
  ctx.save();
  ctx.globalAlpha = substrato.cruzetas.opacidade;
  ctx.strokeStyle = substrato.cruzetas.cor;
  ctx.lineWidth = substrato.cruzetas.larguraLinha;
  const cs = substrato.cruzetas.tamanhoBraco;
  ctx.beginPath();
  for (const pt of substrato.cruzetas.pontos) {
    ctx.moveTo(pt.x - cs, pt.y);
    ctx.lineTo(pt.x + cs, pt.y);
    ctx.moveTo(pt.x, pt.y - cs);
    ctx.lineTo(pt.x, pt.y + cs);
  }
  ctx.stroke();
  ctx.restore();

  // Desenho técnico linear das fachadas históricas (Prédio Histórico + Rotunda das Rocas)
  if (substrato.fachadas) {
    const f = substrato.fachadas;
    desenharGruposLineArtCanvas(
      ctx,
      CASARAO_LINEART_GRUPOS,
      f.corTraco,
      f.opacidadeGrupo,
      f.casarao.x,
      f.casarao.y,
      f.casarao.escala,
      criarPath2DFn
    );
    desenharGruposLineArtCanvas(
      ctx,
      ROTUNDA_LINEART_GRUPOS,
      f.corTraco,
      f.opacidadeGrupo,
      f.rotunda.x,
      f.rotunda.y,
      f.rotunda.escala,
      criarPath2DFn
    );

    ctx.save();
    ctx.globalAlpha = f.opacidadeGrupo;
    ctx.strokeStyle = f.corTraco;
    ctx.lineWidth = f.trilhos.larguraPrimario;
    ctx.beginPath();
    ctx.moveTo(f.trilhos.x1, f.trilhos.yPrimario);
    ctx.lineTo(f.trilhos.x2, f.trilhos.yPrimario);
    ctx.stroke();

    ctx.lineWidth = f.trilhos.larguraSecundario;
    ctx.beginPath();
    ctx.moveTo(f.trilhos.subX1, f.trilhos.ySecundario);
    ctx.lineTo(f.trilhos.subX2, f.trilhos.ySecundario);
    ctx.stroke();

    ctx.fillStyle = f.corMarco;
    const ladoMarcoTrilho = f.trilhos.marcoRaio * 2;
    retanguloArredondado(
      ctx,
      f.trilhos.marcoCx - f.trilhos.marcoRaio,
      f.trilhos.marcoCy - f.trilhos.marcoRaio,
      ladoMarcoTrilho,
      ladoMarcoTrilho,
      2
    );
    ctx.fill();
    ctx.restore();

    if (f.assinaturaEditorial) {
      ctx.save();
      ctx.fillStyle = f.assinaturaEditorial.cor;
      ctx.font = f.assinaturaEditorial.fonteCss;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(
        f.assinaturaEditorial.texto,
        f.assinaturaEditorial.x,
        f.assinaturaEditorial.y
      );
      ctx.restore();
    }
  }
}

function desenharPainelAlternativoPatrimonial(
  ctx: CanvasRenderingContext2D,
  painel: NonNullable<CenaPostInstagram['miolo']['painelAlternativo']>,
  criarPath2DFn?: (d: string) => Path2D
) {
  const { x, y, largura: w, altura: h, raio } = painel;

  ctx.save();
  retanguloArredondado(ctx, x, y, w, h, raio);
  ctx.fillStyle = painel.fundo;
  ctx.fill();
  ctx.strokeStyle = painel.bordaCor;
  ctx.lineWidth = painel.bordaLargura;
  ctx.stroke();

  // Clip estritamente interno ao painel gráfico alternativo
  retanguloArredondado(ctx, x, y, w, h, raio);
  ctx.clip();

  // Faixa de acento vertical esquerda (vermelho/verde conforme template)
  ctx.fillStyle = painel.corAcento;
  ctx.fillRect(x, y, 6, h);

  if (painel.modo === 'painel_lateral') {
    // Painel horizontal direito (Paisagem sem fotografia): etiqueta curta + Rotunda subordinada + trilho
    const padP = 18;
    ctx.fillStyle = painel.corAcento;
    retanguloArredondado(ctx, x + padP, y + padP + 2, 10, 10, 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = painel.monoFonteCss;
    ctx.fillStyle = painel.corSecundaria;
    ctx.fillText(painel.etiquetaInstitucional, x + padP + 18, y + padP);

    if (painel.desenhoRotunda) {
      const escalaRot = Math.min(0.86, (w - padP * 2) / 224);
      const rotW = 224 * escalaRot;
      const rotH = 54 * escalaRot;
      const rotX = x + Math.round((w - rotW) / 2);
      const topoLivre = y + padP + 28;
      const baseLivre = y + h - (painel.editorialTexto ? padP + 28 : padP + 10);
      const rotY = Math.round(
        topoLivre + Math.max(4, (baseLivre - topoLivre - rotH - 12) / 2)
      );
      desenharGruposLineArtCanvas(
        ctx,
        ROTUNDA_LINEART_GRUPOS,
        painel.corTraco,
        0.44,
        rotX,
        rotY,
        escalaRot,
        criarPath2DFn
      );

      const linhaTrilhoY = Math.round(rotY + rotH + 10);
      ctx.save();
      ctx.strokeStyle = painel.corTraco;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + padP, linhaTrilhoY);
      ctx.lineTo(x + w - padP, linhaTrilhoY);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = painel.corAcento;
      retanguloArredondado(ctx, x + w / 2 - 4, linhaTrilhoY - 4, 8, 8, 2);
      ctx.fill();
    }

    if (painel.editorialTexto) {
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.font = painel.editorialFonteCss;
      ctx.fillStyle = painel.corSecundaria;
      ctx.fillText(painel.editorialTexto, x + w / 2, y + h - padP + 2);
    }
  } else {
    // Faixa arquitetônica interna compacta (Feed / Quadrado / Stories sem foto): círculos da Rotunda + filete vermelho
    const arcCx = x + w - Math.max(36, Math.round(h * 0.62));
    const arcCy = y + h / 2;
    const raios = [
      Math.round(h * 0.42),
      Math.round(h * 0.72),
      Math.round(h * 1.05),
    ];
    ctx.save();
    ctx.strokeStyle = painel.corTraco;
    ctx.globalAlpha = 0.18;
    for (let i = 0; i < raios.length; i += 1) {
      ctx.lineWidth = i === 1 ? 1.8 : 1.4;
      ctx.beginPath();
      ctx.arc(arcCx, arcCy, raios[i], 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const padX = 24;
    const temDetalhesExtras = Boolean(painel.tituloSelo || painel.subtituloTexto);
    if (!temDetalhesExtras) {
      ctx.fillStyle = painel.corAcento;
      retanguloArredondado(ctx, x + padX, arcCy - 5, 10, 10, 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = painel.monoFonteCss;
      ctx.fillStyle = painel.corSecundaria;
      ctx.fillText(painel.etiquetaInstitucional, x + padX + 18, arcCy + 1);
      ctx.textBaseline = 'top';
    } else {
      const padY = Math.max(10, Math.round((h - 76) / 2));

      ctx.fillStyle = painel.corAcento;
      retanguloArredondado(ctx, x + padX, y + padY + 2, 12, 12, 2);
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = painel.monoFonteCss;
      ctx.fillStyle = painel.corSecundaria;
      ctx.fillText(painel.etiquetaInstitucional, x + padX + 20, y + padY);

      if (painel.tituloSelo) {
        ctx.font = painel.seloFonteCss;
        ctx.fillStyle = painel.corTexto;
        ctx.fillText(painel.tituloSelo, x + padX, y + padY + 24);
      }

      if (painel.subtituloTexto) {
        ctx.font = painel.subtituloFonteCss;
        ctx.fillStyle = painel.corSubtexto;
        ctx.fillText(painel.subtituloTexto, x + padX, y + padY + 54);
      }
    }
  }

  ctx.restore();
}

function desenharImagemFotoArredondada(
  ctx: CanvasRenderingContext2D,
  fotoCfg: CenaPostInstagram['miolo']['foto'],
  fotoAsset: ImagemAssetCarregada
) {
  const {
    x,
    y,
    largura: w,
    altura: h,
    raio,
    fundoNeutro,
    bordaCor,
    bordaLargura,
  } = fotoCfg;
  const imgW = fotoAsset.largura;
  const imgH = fotoAsset.altura;

  ctx.save();
  retanguloArredondado(ctx, x, y, w, h, raio);
  ctx.clip();

  // Superfície neutra de composição apenas no instante final de desenho
  ctx.fillStyle = fundoNeutro;
  ctx.fillRect(x, y, w, h);

  if (fotoCfg.modoAjuste === 'contain') {
    const dest =
      fotoCfg.destinoContain ??
      calcularDestinoContain(imgW, imgH, x, y, w, h);
    ctx.drawImage(
      fotoAsset.elemento,
      0,
      0,
      imgW,
      imgH,
      dest.x,
      dest.y,
      dest.largura,
      dest.altura
    );
  } else {
    const recorte =
      fotoCfg.recorteCover ?? calcularRecorteCover(imgW, imgH, w, h);
    ctx.drawImage(
      fotoAsset.elemento,
      recorte.sx,
      recorte.sy,
      recorte.sw,
      recorte.sh,
      x,
      y,
      w,
      h
    );
  }
  ctx.restore();

  if (bordaLargura > 0 && bordaCor) {
    ctx.save();
    retanguloArredondado(ctx, x, y, w, h, raio);
    ctx.strokeStyle = bordaCor;
    ctx.lineWidth = bordaLargura;
    ctx.stroke();
    ctx.restore();
  }
}

function desenharSeloSuperiorCanvas(
  ctx: CanvasRenderingContext2D,
  selo: CenaPostInstagram['miolo']['seloSuperior']
) {
  retanguloArredondado(ctx, selo.x, selo.y, selo.largura, selo.altura, selo.raio);
  ctx.fillStyle = selo.fundo;
  ctx.fill();
  ctx.strokeStyle = selo.borda;
  ctx.lineWidth = selo.larguraBorda;
  ctx.stroke();

  if (selo.ehDevolvido) {
    ctx.save();
    ctx.strokeStyle = selo.corIcone;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cyS = selo.y + selo.altura / 2;
    ctx.beginPath();
    ctx.moveTo(selo.x + 16, cyS);
    ctx.lineTo(selo.x + 22, cyS + 6);
    ctx.lineTo(selo.x + 33, cyS - 6);
    ctx.stroke();
    ctx.restore();
  } else {
    ctx.fillStyle = selo.corIcone;
    retanguloArredondado(
      ctx,
      selo.marcador.x,
      selo.marcador.y,
      selo.marcador.tamanho,
      selo.marcador.tamanho,
      selo.marcador.raio
    );
    ctx.fill();
  }

  ctx.fillStyle = selo.corTexto;
  ctx.font = selo.fonteCss;
  ctx.textBaseline = 'middle';
  ctx.fillText(selo.texto, selo.textoX, selo.textoY);
  ctx.textBaseline = 'top';
}

/**
 * Renderizador único Canvas 2D orientado a cena na resolução nativa (1080 × H).
 * Desenha estritamente o grafo calculado por `resolverCenaPostInstagram`, sem
 * reinterpretar regras de layout, fontes ou cores.
 */
export function renderizarCenaPostCanvas(
  params: ParametrosRenderizarCenaPostCanvas
): ResultadoRenderizacaoCenaCanvas {
  const { cena, assets, canvasDestino, opcoes } = params;

  if (cena.miolo.foto.ativo && cena.miolo.foto.obrigatoria) {
    if (assets?.fotoErro) {
      throw assets.fotoErro;
    }
    if (!assets?.foto?.elemento) {
      throw new ErroAssetPost({
        tipo: 'vazio',
        mensagem:
          'Foto do objeto não carregada ou inválida para renderização da arte.',
        fonte: cena.miolo.foto.fonteUrl || undefined,
      });
    }
  }

  let canvas: HTMLCanvasElement;
  if (canvasDestino) {
    canvas = canvasDestino;
  } else if (opcoes?.criarCanvas) {
    canvas = opcoes.criarCanvas(cena.largura, cena.altura);
  } else if (typeof document !== 'undefined') {
    canvas = document.createElement('canvas');
  } else {
    throw new ErroAssetPost({
      tipo: 'ambiente',
      mensagem: 'Canvas HTML indisponível neste ambiente.',
    });
  }

  if (canvas.width !== cena.largura) {
    canvas.width = cena.largura;
  }
  if (canvas.height !== cena.altura) {
    canvas.height = cena.altura;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new ErroAssetPost({
      tipo: 'ambiente',
      mensagem: 'Contexto Canvas 2D indisponível.',
    });
  }

  const W = cena.largura;
  const H = cena.altura;
  const criarPath2DFn = opcoes?.criarPath2D;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // 1. Fundo opaco integral (garante compatibilidade direta com exportação JPEG)
  ctx.fillStyle = cena.fundo.corSolidaFallback;
  ctx.fillRect(0, 0, W, H);

  const rad = (cena.fundo.anguloGraus * Math.PI) / 180;
  const x1 = W * 0.5 - Math.sin(rad) * (W * 0.65);
  const y1 = H * 0.5 - Math.cos(rad) * (H * 0.65);
  const x2 = W * 0.5 + Math.sin(rad) * (W * 0.65);
  const y2 = H * 0.5 + Math.cos(rad) * (H * 0.65);
  const grad = ctx.createLinearGradient(x1, y1, x2, y2);
  for (const parada of cena.fundo.paradas) {
    grad.addColorStop(parada.offset, parada.cor);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // 2. Substrato arquitetônico e cartográfico
  desenharSubstratoCanvas(ctx, cena, criarPath2DFn);

  // 3. Filete tricolor oficial (78% #2E8B3C · 12% #D9D3BD · 10% #C52B40)
  for (const seg of cena.fileteTricolor.segmentos) {
    ctx.fillStyle = seg.cor;
    ctx.fillRect(seg.x, seg.y, seg.largura, seg.altura);
  }

  // 4. Cabeçalho institucional
  const { cabecalho } = cena;
  desenharEmblemaSigapCanvas(ctx, cabecalho.emblema, criarPath2DFn);

  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = cabecalho.marcaTexto.cor;
  ctx.font = cabecalho.marcaTexto.fonteCss;
  ctx.fillText(
    cabecalho.marcaTexto.texto,
    cabecalho.marcaTexto.x,
    cabecalho.marcaTexto.y
  );

  ctx.fillStyle = cabecalho.divisor.cor;
  ctx.fillRect(
    cabecalho.divisor.x,
    cabecalho.divisor.y,
    cabecalho.divisor.largura,
    cabecalho.divisor.altura
  );

  ctx.fillStyle = cabecalho.subtitulo.cor;
  ctx.font = cabecalho.subtitulo.fonteCss;
  cabecalho.subtitulo.linhas.forEach((linha, idx) => {
    ctx.fillText(
      linha,
      cabecalho.subtitulo.x,
      cabecalho.subtitulo.yInicio + idx * cabecalho.subtitulo.alturaLinha
    );
  });

  if (
    cabecalho.logoCampus.ativo &&
    !cabecalho.logoCampus.noRodape &&
    assets?.logoCampus?.elemento
  ) {
    ctx.drawImage(
      assets.logoCampus.elemento,
      cabecalho.logoCampus.x,
      cabecalho.logoCampus.y,
      cabecalho.logoCampus.largura,
      cabecalho.logoCampus.altura
    );
  }

  const trilho = cabecalho.divisorTrilho;
  if (trilho.tipo === 'ferroviario') {
    ctx.strokeStyle = trilho.corLinha;
    ctx.lineWidth = trilho.larguraLinha;
    ctx.beginPath();
    ctx.moveTo(trilho.xInicio, trilho.y);
    ctx.lineTo(trilho.janelaCentroX1, trilho.y);
    ctx.moveTo(trilho.janelaCentroX2, trilho.y);
    ctx.lineTo(trilho.xFim, trilho.y);
    ctx.stroke();

    ctx.fillStyle = trilho.corMarco;
    ctx.beginPath();
    ctx.arc(trilho.marcoCx, trilho.y, trilho.marcoRaio, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = trilho.rotuloFonteCss;
    ctx.fillStyle = trilho.rotuloCor;
    ctx.textBaseline = 'middle';
    ctx.fillText(trilho.rotulo, trilho.rotuloX, trilho.rotuloY);
    ctx.textBaseline = 'top';
  } else {
    ctx.strokeStyle = trilho.corLinha;
    ctx.lineWidth = trilho.larguraLinha;
    ctx.beginPath();
    ctx.moveTo(trilho.xInicio, trilho.y);
    ctx.lineTo(trilho.xFim, trilho.y);
    ctx.stroke();
  }

  // 5. Rodapé institucional
  const { rodape } = cena;
  if (rodape.divisor.ativo) {
    ctx.strokeStyle = rodape.divisor.cor;
    ctx.lineWidth = rodape.divisor.larguraLinha;
    ctx.beginPath();
    ctx.moveTo(rodape.divisor.x1, rodape.divisor.y);
    ctx.lineTo(rodape.divisor.x2, rodape.divisor.y);
    ctx.stroke();

    ctx.fillStyle = rodape.divisor.acento.cor;
    ctx.fillRect(
      rodape.divisor.acento.x,
      rodape.divisor.acento.y,
      rodape.divisor.acento.largura,
      rodape.divisor.acento.altura
    );
  }

  ctx.fillStyle = rodape.chamada.cor;
  ctx.font = rodape.chamada.fonteCss;
  for (const ln of rodape.chamada.linhas) {
    ctx.fillText(ln.texto, ln.x, ln.y);
  }

  if (rodape.detalhe.ativo) {
    ctx.fillStyle = rodape.detalhe.cor;
    ctx.font = rodape.detalhe.fonteCss;
    if (rodape.detalhe.linhas && rodape.detalhe.linhas.length > 0) {
      for (const ln of rodape.detalhe.linhas) {
        ctx.fillText(ln.texto, ln.x, ln.y);
      }
    } else {
      ctx.fillText(rodape.detalhe.texto, rodape.detalhe.x, rodape.detalhe.y);
    }
  }

  if (rodape.bio.ativo) {
    ctx.fillStyle = rodape.bio.cor;
    ctx.font = rodape.bio.fonteCss;
    ctx.fillText(rodape.bio.texto, rodape.bio.x, rodape.bio.y);
  }

  if (rodape.assinaturaEditorial?.ativo) {
    ctx.save();
    ctx.fillStyle = rodape.assinaturaEditorial.cor;
    ctx.font = rodape.assinaturaEditorial.fonteCss;
    ctx.textAlign = rodape.assinaturaEditorial.alinhamento;
    ctx.textBaseline = 'top';
    ctx.fillText(
      rodape.assinaturaEditorial.texto,
      rodape.assinaturaEditorial.x,
      rodape.assinaturaEditorial.y
    );
    ctx.restore();
  }

  if (rodape.logoCampus.ativo && assets?.logoCampus?.elemento) {
    ctx.drawImage(
      assets.logoCampus.elemento,
      rodape.logoCampus.x,
      rodape.logoCampus.y,
      rodape.logoCampus.largura,
      rodape.logoCampus.altura
    );
  }

  // 6. Miolo (clipado estritamente entre midTop e midBottom)
  const { miolo } = cena;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, miolo.topY, W, miolo.alturaDisponivel);
  ctx.clip();

  // Selo superior (quando fora do cartão)
  if (!miolo.seloDentroDoCartao) {
    desenharSeloSuperiorCanvas(ctx, miolo.seloSuperior);
  }

  if (miolo.indicadorLateral.ativo) {
    ctx.font = miolo.indicadorLateral.fonteCss;
    ctx.fillStyle = miolo.indicadorLateral.cor;
    ctx.fillText(
      miolo.indicadorLateral.texto,
      miolo.indicadorLateral.x,
      miolo.indicadorLateral.y
    );
  }

  // Cartão branco de contraste
  const card = miolo.cartao;
  ctx.save();
  ctx.shadowColor = card.sombraCor;
  ctx.shadowBlur = card.sombraBlur;
  ctx.shadowOffsetY = card.sombraOffsetY;
  retanguloArredondado(ctx, card.x, card.y, card.largura, card.altura, card.raio);
  ctx.fillStyle = card.fundo;
  ctx.fill();
  ctx.restore();

  if (card.bordaCor && card.bordaLargura > 0) {
    ctx.save();
    retanguloArredondado(ctx, card.x, card.y, card.largura, card.altura, card.raio);
    ctx.strokeStyle = card.bordaCor;
    ctx.lineWidth = card.bordaLargura;
    ctx.stroke();
    ctx.restore();
  }

  // Clip interno no cartão branco
  ctx.save();
  retanguloArredondado(ctx, card.x, card.y, card.largura, card.altura, card.raio);
  ctx.clip();

  // Barra superior do cartão (78% principal · 22% vermelho)
  ctx.fillStyle = card.barraTopo.corPrincipal;
  ctx.fillRect(
    card.x,
    card.barraTopo.y,
    card.barraTopo.larguraPrincipal,
    card.barraTopo.altura
  );
  ctx.fillStyle = card.barraTopo.corAcento;
  ctx.fillRect(
    card.x + card.barraTopo.larguraPrincipal,
    card.barraTopo.y,
    card.barraTopo.larguraAcento,
    card.barraTopo.altura
  );

  // Foto validada (recorte cover ou contain) ou painel patrimonial alternativo oficial
  if (miolo.foto.ativo && assets?.foto) {
    desenharImagemFotoArredondada(ctx, miolo.foto, assets.foto);
  } else if (miolo.painelAlternativo) {
    desenharPainelAlternativoPatrimonial(ctx, miolo.painelAlternativo, criarPath2DFn);
  }

  // Placa de código SIG-XXXX (tokens oficiais: #EDF6EF / #B4D7BC / #174C36)
  const cod = miolo.codigoPlaca;
  retanguloArredondado(ctx, cod.x, cod.y, cod.largura, cod.altura, cod.raio);
  ctx.fillStyle = cod.fundo;
  ctx.fill();
  ctx.strokeStyle = cod.borda;
  ctx.lineWidth = cod.larguraBorda;
  ctx.stroke();

  const ladoMarcoCod = cod.marcoRaio * 2;
  ctx.fillStyle = cod.corMarco;
  retanguloArredondado(
    ctx,
    cod.marcoCx - cod.marcoRaio,
    cod.marcoCy - cod.marcoRaio,
    ladoMarcoCod,
    ladoMarcoCod,
    2
  );
  ctx.fill();

  ctx.fillStyle = cod.corTexto;
  ctx.font = cod.fonteCss;
  ctx.textBaseline = 'middle';
  ctx.fillText(cod.texto, cod.textoX, cod.textoY);

  if (cod.subtitulo.ativo) {
    ctx.font = cod.subtitulo.fonteCss;
    ctx.fillStyle = cod.subtitulo.cor;
    ctx.fillText(cod.subtitulo.texto, cod.subtitulo.x, cod.subtitulo.y);
  }
  ctx.textBaseline = 'top';

  if (miolo.seloDentroDoCartao) {
    desenharSeloSuperiorCanvas(ctx, miolo.seloSuperior);
  }

  // Título
  ctx.fillStyle = miolo.titulo.cor;
  ctx.font = miolo.titulo.fonteCss;
  miolo.titulo.linhas.forEach((linha, idx) => {
    ctx.fillText(
      linha,
      miolo.titulo.x,
      miolo.titulo.y + idx * miolo.titulo.alturaLinha
    );
  });

  // Descrição
  if (miolo.descricao.ativo) {
    ctx.fillStyle = miolo.descricao.cor;
    ctx.font = miolo.descricao.fonteCss;
    miolo.descricao.linhas.forEach((linha, idx) => {
      ctx.fillText(
        linha,
        miolo.descricao.x,
        miolo.descricao.y + idx * miolo.descricao.alturaLinha
      );
    });
  }

  // Lista de novos objetos cadastrados (inclui itemRes.meta)
  if (miolo.listaNovos.ativo) {
    for (const itemRes of miolo.listaNovos.itens) {
      retanguloArredondado(
        ctx,
        itemRes.x,
        itemRes.y,
        itemRes.largura,
        itemRes.altura,
        itemRes.raio
      );
      ctx.fillStyle = itemRes.fundo;
      ctx.fill();
      ctx.strokeStyle = itemRes.borda;
      ctx.lineWidth = itemRes.larguraBorda;
      ctx.stroke();

      ctx.textBaseline = 'middle';
      ctx.font = itemRes.codigoFonteCss;
      ctx.fillStyle = itemRes.codigoCor;
      ctx.fillText(itemRes.codigo, itemRes.codigoX, itemRes.codigoY);

      ctx.font = itemRes.nomeFonteCss;
      ctx.fillStyle = itemRes.nomeCor;
      ctx.fillText(itemRes.nome, itemRes.nomeX, itemRes.nomeY);

      if (itemRes.meta) {
        ctx.font = itemRes.metaFonteCss;
        ctx.fillStyle = itemRes.metaCor;
        ctx.fillText(itemRes.meta, itemRes.metaX, itemRes.metaY);
      }
    }
    ctx.textBaseline = 'top';
  }

  // Módulos informativos
  const { modulos } = miolo;
  if (modulos.modo === 'paisagem_inline') {
    for (const item of modulos.paisagemItens) {
      if (item.iconeLocalizacao) {
        desenharIconeModuloCanvas(ctx, item.iconeLocalizacao, criarPath2DFn);
      }
      ctx.font = item.rotuloFonteCss;
      ctx.fillStyle = item.rotuloCor;
      ctx.fillText(item.rotulo, item.rotuloX, item.rotuloY);

      ctx.font = item.valorFonteCss;
      ctx.fillStyle = item.valorCor;
      for (const vl of item.valorLinhas) {
        ctx.fillText(vl.texto, vl.x, vl.y);
      }
    }
  } else if (modulos.modo === 'lista_duas_colunas') {
    if (modulos.divisorTracejado) {
      ctx.strokeStyle = modulos.divisorTracejado.cor;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(modulos.divisorTracejado.x1, modulos.divisorTracejado.y);
      ctx.lineTo(modulos.divisorTracejado.x2, modulos.divisorTracejado.y);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (const item of modulos.listaColunaItens) {
      if (item.iconeLocalizacao) {
        desenharIconeModuloCanvas(ctx, item.iconeLocalizacao, criarPath2DFn);
      }
      ctx.font = item.rotuloFonteCss;
      ctx.fillStyle = item.rotuloCor;
      ctx.fillText(item.rotulo, item.rotuloX, item.rotuloY);

      ctx.font = item.valorFonteCss;
      ctx.fillStyle = item.valorCor;
      for (const vl of item.valorLinhas) {
        ctx.fillText(vl.texto, vl.x, vl.y);
      }
    }
  } else if (modulos.modo === 'linha_unica_card' && modulos.linhaUnica) {
    const lu = modulos.linhaUnica;
    if (lu.divisorTopo) {
      ctx.save();
      ctx.strokeStyle = lu.divisorTopo.cor;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(lu.divisorTopo.x1, lu.divisorTopo.y);
      ctx.lineTo(lu.divisorTopo.x2, lu.divisorTopo.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }
    if (lu.iconeLocalizacao) {
      desenharIconeModuloCanvas(ctx, lu.iconeLocalizacao, criarPath2DFn);
    }
    ctx.font = lu.rotuloFonteCss;
    ctx.fillStyle = lu.rotuloCor;
    ctx.fillText(lu.rotulo, lu.rotuloX, lu.rotuloY);

    ctx.font = lu.valorFonteCss;
    ctx.fillStyle = lu.valorCor;
    for (const vl of lu.valorLinhas) {
      ctx.fillText(vl.texto, vl.x, vl.y);
    }
  } else {
    for (const cel of modulos.celulas) {
      retanguloArredondado(ctx, cel.x, cel.y, cel.largura, cel.altura, cel.raio);
      ctx.fillStyle = cel.fundo;
      ctx.fill();
      ctx.strokeStyle = cel.borda;
      ctx.lineWidth = cel.larguraBorda;
      ctx.stroke();

      ctx.fillStyle = cel.barraAcento.cor;
      ctx.fillRect(
        cel.barraAcento.x,
        cel.barraAcento.y,
        cel.barraAcento.largura,
        cel.barraAcento.altura
      );

      if (cel.iconeLocalizacao) {
        desenharIconeModuloCanvas(ctx, cel.iconeLocalizacao, criarPath2DFn);
      }

      ctx.font = cel.rotuloFonteCss;
      ctx.fillStyle = cel.rotuloCor;
      ctx.fillText(cel.rotulo, cel.rotuloX, cel.rotuloY);

      ctx.font = cel.valorFonteCss;
      ctx.fillStyle = cel.valorCor;
      for (const vl of cel.valorLinhas) {
        ctx.fillText(vl.texto, vl.x, vl.y);
      }
    }
  }

  ctx.restore(); // Fim clip cartão
  ctx.restore(); // Fim clip miolo
  ctx.restore(); // Fim estado global

  return {
    canvas,
    transbordou: cena.metricasFit.transbordou,
  };
}
