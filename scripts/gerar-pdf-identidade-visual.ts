import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import {
  EMBLEMA_ALTURA,
  EMBLEMA_LARGURA,
  PALETA_EXPORTACAO_SIGAP,
  PATH_FACHADA_COMPLETA,
  PATH_PINO_SIGAP,
  PATHS_ARCO_COMPLETO,
  PATHS_TRILHOS_COMPLETO,
  type VarianteLogoSigap,
  obterCamadasEmblemaSigap,
} from '../src/config/marcaSigapVetores.ts';
import {
  ARQUIVO_MANUAL_IDENTIDADE_PDF,
  CONCEITO_MARCA_SIGAP,
  FILETE_TRICOLOR_SIGAP,
  LEMA_MARCA_SIGAP,
  LOGO_INSTAGRAM_SIGAP_CONFIG,
  PALETA_SIGAP,
  PALETA_SIGAP_RGB,
  PWA_SIGAP_CONFIG,
  VERSAO_IDENTIDADE_VISUAL,
  hexParaRgbTupla,
} from '../src/config/identidadeVisual.ts';
import { analisarPathSvg, type SegmentoVetorial } from '../src/utils/exportLogoSigap.ts';

const ARQUIVO_SAIDA = path.resolve(
  process.cwd(),
  `public/${ARQUIVO_MANUAL_IDENTIDADE_PDF}`
);

const LARGURA_PAGINA = 210;
const ALTURA_PAGINA = 297;
const MARGEM_X = 14;
const LARGURA_CONTEUDO = LARGURA_PAGINA - MARGEM_X * 2; // 182mm

type RGB = [number, number, number];

const CORES = {
  verdeProfundo: [...PALETA_SIGAP_RGB.verdeProfundo] as RGB,
  verdeHistorico: [...PALETA_SIGAP_RGB.verdeHistorico] as RGB,
  verdeAcao: [...PALETA_SIGAP_RGB.verdeAcao] as RGB,
  verdeFloresta: [...PALETA_SIGAP_RGB.verdeHistorico] as RGB,
  verdeInstitucional: [...PALETA_SIGAP_RGB.verdeAcao] as RGB,
  verdeEsmeralda: [...PALETA_SIGAP_RGB.verdeAcao] as RGB,
  verdePrincipal: [...PALETA_SIGAP_RGB.verdePrincipalBotao] as RGB,
  verdeClaro: [...PALETA_SIGAP_RGB.verdeClaroMarca] as RGB,
  verdeSuave: [...PALETA_SIGAP_RGB.verdeSuave] as RGB,
  verdeClaroBorda: [...PALETA_SIGAP_RGB.verdeClaroBorda] as RGB,
  areiaArq: [...PALETA_SIGAP_RGB.areiaArquitetonica] as RGB,
  brancoArq: [...PALETA_SIGAP_RGB.papelArquitetonico] as RGB,
  vermelho: [...PALETA_SIGAP_RGB.vermelhoInstitucional] as RGB,
  vermelhoSuave: [...PALETA_SIGAP_RGB.vermelhoSuave] as RGB,
  vermelhoBorda: [...PALETA_SIGAP_RGB.vermelhoBorda] as RGB,
  vermelhoTexto: [...PALETA_SIGAP_RGB.vermelhoComplementar] as RGB,
  vermelhoClaro: [...PALETA_SIGAP_RGB.vermelhoClaro] as RGB,
  azulPatrimonio: [...PALETA_SIGAP_RGB.azulPatrimonio] as RGB,
  azulSuave: [...PALETA_SIGAP_RGB.azulPatrimonioSuave] as RGB,
  ambar: [...PALETA_SIGAP_RGB.ambar] as RGB,
  ambarSuave: [...PALETA_SIGAP_RGB.ambarSuave] as RGB,
  ambarBorda: [...PALETA_SIGAP_RGB.ambarBorda] as RGB,
  ambarTexto: [...PALETA_SIGAP_RGB.ambarTexto] as RGB,
  grafite: [...PALETA_SIGAP_RGB.textoPrincipal] as RGB,
  textoSec: [...PALETA_SIGAP_RGB.textoSecundario] as RGB,
  textoSuave: [...PALETA_SIGAP_RGB.textoSuave] as RGB,
  fundoPagina: [...PALETA_SIGAP_RGB.cinzaNeutro] as RGB,
  fundoSutil: [...PALETA_SIGAP_RGB.fundoSutil] as RGB,
  borda: [...PALETA_SIGAP_RGB.borda] as RGB,
  bordaForte: [...PALETA_SIGAP_RGB.bordaForte] as RGB,
  sidebarEscura: [...PALETA_SIGAP_RGB.verdeProfundo] as RGB,
  fundoAppIcon: [...PALETA_SIGAP_RGB.verdeProfundo] as RGB,
  branco: [...PALETA_SIGAP_RGB.branco] as RGB,
  escuroFundo: [...PALETA_SIGAP_RGB.escuroFundo] as RGB,
  escuroCard: [...PALETA_SIGAP_RGB.verdeProfundo] as RGB,
  pretoOficio: [...PALETA_SIGAP_RGB.pretoOficio] as RGB,
};

function hexParaRgb(hex: string): RGB {
  return hexParaRgbTupla(hex);
}

function registrarFontes(doc: jsPDF) {
  const fontes = [
    {
      caminho: '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',
      vfs: 'DejaVuSans.ttf',
      familia: 'sigap-sans',
      estilo: 'normal',
    },
    {
      caminho: '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',
      vfs: 'DejaVuSans-Bold.ttf',
      familia: 'sigap-sans',
      estilo: 'bold',
    },
    {
      caminho: '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Regular.ttf',
      vfs: 'JetBrainsMono-Regular.ttf',
      familia: 'sigap-mono',
      estilo: 'normal',
    },
    {
      caminho: '/usr/share/fonts/truetype/jetbrains-mono/JetBrainsMono-Bold.ttf',
      vfs: 'JetBrainsMono-Bold.ttf',
      familia: 'sigap-mono',
      estilo: 'bold',
    },
  ];

  for (const f of fontes) {
    const b64 = fs.readFileSync(f.caminho).toString('base64');
    doc.addFileToVFS(f.vfs, b64);
    doc.addFont(f.vfs, f.familia, f.estilo);
  }
}

function circuloParaSegmentos(cx: number, cy: number, r: number): SegmentoVetorial[] {
  const k = r * 0.5522847498;
  return [
    { tipo: 'M', x: cx, y: cy - r },
    { tipo: 'C', x1: cx + k, y1: cy - r, x2: cx + r, y2: cy - k, x: cx + r, y: cy },
    { tipo: 'C', x1: cx + r, y1: cy + k, x2: cx + k, y2: cy + r, x: cx, y: cy + r },
    { tipo: 'C', x1: cx - k, y1: cy + r, x2: cx - r, y2: cy + k, x: cx - r, y: cy },
    { tipo: 'C', x1: cx - r, y1: cy - k, x2: cx - k, y2: cy - r, x: cx, y: cy - r },
    { tipo: 'Z' },
  ];
}

function desenharSegmentos(
  doc: jsPDF,
  segmentos: SegmentoVetorial[],
  ox: number,
  oy: number,
  escala: number,
  fillRule: 'evenodd' | 'nonzero' = 'nonzero'
) {
  for (const seg of segmentos) {
    if (seg.tipo === 'M') {
      doc.moveTo(ox + seg.x * escala, oy + seg.y * escala);
    } else if (seg.tipo === 'L') {
      doc.lineTo(ox + seg.x * escala, oy + seg.y * escala);
    } else if (seg.tipo === 'C') {
      doc.curveTo(
        ox + seg.x1 * escala,
        oy + seg.y1 * escala,
        ox + seg.x2 * escala,
        oy + seg.y2 * escala,
        ox + seg.x * escala,
        oy + seg.y * escala
      );
    } else if (seg.tipo === 'Z') {
      doc.close();
    }
  }
  if (fillRule === 'evenodd') {
    doc.fillEvenOdd();
  } else {
    doc.fill();
  }
}

function desenharEmblemaSigap(
  doc: jsPDF,
  x: number,
  y: number,
  larguraMm: number,
  variante: VarianteLogoSigap,
  simplificado = false
) {
  const escala = larguraMm / EMBLEMA_LARGURA;
  const camadas = obterCamadasEmblemaSigap(variante, simplificado, false);

  for (const camada of camadas) {
    const [r, g, b] = hexParaRgb(camada.fill);
    doc.setFillColor(r, g, b);
    if (camada.kind === 'path') {
      const segs = analisarPathSvg(camada.d);
      desenharSegmentos(doc, segs, x, y, escala, camada.fillRule ?? 'nonzero');
    } else {
      const segs = circuloParaSegmentos(camada.cx, camada.cy, camada.r);
      desenharSegmentos(doc, segs, x, y, escala);
    }
  }
}

/**
 * Desenha a variante oficial para perfil do Instagram (1:1) em modo quadrado ou recorte circular.
 */
function desenharAvatarInstagramPdf(
  doc: jsPDF,
  x: number,
  y: number,
  tamanhoMm: number,
  variante: VarianteLogoSigap,
  formato: 'quadrado' | 'circular' = 'quadrado'
) {
  const fundoHex =
    variante === 'clara' || variante === 'branca'
      ? LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal
      : LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro;
  const fundoRgb = hexParaRgb(fundoHex);
  const temBordaClara = fundoHex.toUpperCase() === '#FFFFFF';

  setFill(doc, fundoRgb);
  if (temBordaClara) {
    setDraw(doc, CORES.bordaForte);
    doc.setLineWidth(0.25);
  }

  if (formato === 'circular') {
    const r = tamanhoMm / 2;
    doc.circle(x + r, y + r, r, temBordaClara ? 'FD' : 'F');
  } else {
    doc.roundedRect(x, y, tamanhoMm, tamanhoMm, 1.4, 1.4, temBordaClara ? 'FD' : 'F');
  }

  const dim = LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx;
  const embX = x + (LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetX / dim) * tamanhoMm;
  const embY = y + (LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetY / dim) * tamanhoMm;
  const embW = ((EMBLEMA_LARGURA * LOGO_INSTAGRAM_SIGAP_CONFIG.escalaEmblema) / dim) * tamanhoMm;
  desenharEmblemaSigap(doc, embX, embY, embW, variante, false);
}

/**
 * Desenha uma assinatura completa (horizontal, completo ou vertical) usando as cores oficiais da variante.
 */
function desenharAssinaturaSigap(
  doc: jsPDF,
  opcoes: {
    x: number;
    y: number;
    modo: 'horizontal' | 'completo' | 'vertical';
    variante: VarianteLogoSigap;
    escala?: number;
    divisorVertical?: boolean;
  }
) {
  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const s = opcoes.escala ?? 1;
  const x = opcoes.x;
  const y = opcoes.y;

  if (opcoes.modo === 'horizontal') {
    const embW = 14 * s;
    desenharEmblemaSigap(doc, x, y, embW, opcoes.variante, false);

    let tx = x + embW + 2.4 * s;
    if (opcoes.divisorVertical !== false) {
      setFill(doc, hexParaRgb(paleta.divisor));
      doc.rect(x + embW + 1.4 * s, y + 1.8 * s, 0.35 * s, 9.5 * s, 'F');
      tx = x + embW + 3.2 * s;
    }

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(12.2 * s);
    setText(doc, hexParaRgb(paleta.textoNome));
    doc.text('SIGAP', tx, y + 6.4 * s);

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(5.0 * s);
    setText(doc, hexParaRgb(paleta.textoLema));
    doc.text('Achados & Perdidos · Sala D3', tx, y + 10.1 * s);
    return;
  }

  if (opcoes.modo === 'vertical') {
    const embW = 16 * s;
    const cx = x + (42 * s) / 2;
    desenharEmblemaSigap(doc, cx - embW / 2, y, embW, opcoes.variante, false);

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(11.5 * s);
    setText(doc, hexParaRgb(paleta.textoNome));
    doc.text('SIGAP', cx, y + 19.6 * s, { align: 'center' });

    setFill(doc, hexParaRgb(paleta.divisor));
    doc.rect(cx - 14 * s, y + 21.1 * s, 28 * s, 0.35 * s, 'F');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(3.6 * s);
    setText(doc, hexParaRgb(paleta.textoLema));
    doc.text('SISTEMA DE GESTÃO DE ACHADOS & PERDIDOS', cx, y + 24.1 * s, {
      align: 'center',
    });

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(3.3 * s);
    setText(doc, hexParaRgb(paleta.textoCampus));
    doc.text('IFRN • CAMPUS NATAL – CENTRO HISTÓRICO', cx, y + 27.1 * s, {
      align: 'center',
    });
    return;
  }

  // completo
  const embW = 16.5 * s;
  desenharEmblemaSigap(doc, x, y + 0.5 * s, embW, opcoes.variante, false);
  const tx = x + embW + 3.0 * s;

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(13.2 * s);
  setText(doc, hexParaRgb(paleta.textoNome));
  doc.text('SIGAP', tx, y + 6.5 * s);

  setFill(doc, hexParaRgb(paleta.divisor));
  doc.rect(tx, y + 8.0 * s, 44 * s, 0.35 * s, 'F');

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(4.2 * s);
  setText(doc, hexParaRgb(paleta.textoLema));
  doc.text('SISTEMA DE GESTÃO DE ACHADOS & PERDIDOS', tx, y + 11.4 * s);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(3.8 * s);
  setText(doc, hexParaRgb(paleta.textoCampus));
  doc.text('IFRN • CAMPUS NATAL – CENTRO HISTÓRICO', tx, y + 14.6 * s);
}

function setFill(doc: jsPDF, rgb: RGB) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setDraw(doc: jsPDF, rgb: RGB) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

function setText(doc: jsPDF, rgb: RGB) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

/**
 * Filete tricolor institucional fiel à classe CSS `.cabecalho-borda-institucional`:
 * 78% Verde de Ação (#2E8B3C) · 12% Areia Arquitetônica (#D9D3BD) · 10% Vermelho (#C52B40)
 */
function desenharFileteTricolor(doc: jsPDF, y = 0, x = 0, largura = LARGURA_PAGINA, altura = 1.5) {
  const wVerde = largura * 0.78;
  const wAreia = largura * 0.12;
  const wVermelho = largura * 0.1;
  setFill(doc, CORES.verdeAcao);
  doc.rect(x, y, wVerde, altura, 'F');
  setFill(doc, CORES.areiaArq);
  doc.rect(x + wVerde, y, wAreia, altura, 'F');
  setFill(doc, CORES.vermelho);
  doc.rect(x + wVerde + wAreia, y, wVermelho, altura, 'F');
}

function desenharCabecalhoInterno(doc: jsPDF) {
  desenharFileteTricolor(doc, 0, 0, LARGURA_PAGINA, 1.5);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.4);
  setText(doc, CORES.verdeFloresta);
  doc.text(`SIGAP · Identidade Visual & Design System (v${VERSAO_IDENTIDADE_VISUAL})`, MARGEM_X, 9.5);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.2);
  setText(doc, CORES.textoSuave);
  doc.text('IFRN Natal – Centro Histórico · SEAC / COAPAC · Sala D3', LARGURA_PAGINA - MARGEM_X, 9.5, {
    align: 'right',
  });

  setDraw(doc, CORES.borda);
  doc.setLineWidth(0.25);
  doc.line(MARGEM_X, 12.2, LARGURA_PAGINA - MARGEM_X, 12.2);
}

function desenharTituloSecao(
  doc: jsPDF,
  numero: string,
  titulo: string,
  subtitulo: string,
  y: number
): number {
  setFill(doc, CORES.verdeFloresta);
  doc.roundedRect(MARGEM_X, y, 8.2, 5.6, 1.4, 1.4, 'F');
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(7.8);
  setText(doc, CORES.branco);
  doc.text(numero, MARGEM_X + 4.1, y + 3.9, { align: 'center' });

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(11.8);
  setText(doc, CORES.grafite);
  doc.text(titulo, MARGEM_X + 10.6, y + 4.3);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(8.1);
  setText(doc, CORES.textoSec);
  doc.text(subtitulo, MARGEM_X, y + 9.2);

  return y + 12.2;
}

function desenharCard(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  fundo: RGB = CORES.branco,
  borda: RGB = CORES.borda,
  raio = 2.4
) {
  setFill(doc, fundo);
  setDraw(doc, borda);
  doc.setLineWidth(0.28);
  doc.roundedRect(x, y, w, h, raio, raio, 'FD');
}

function textoComQuebra(
  doc: jsPDF,
  texto: string,
  x: number,
  y: number,
  larguraMax: number,
  alturaLinha = 3.8
): number {
  const linhas = doc.splitTextToSize(texto, larguraMax) as string[];
  doc.text(linhas, x, y);
  return y + linhas.length * alturaLinha;
}

function gerarPdfIdentidadeVisual() {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  registrarFontes(doc);

  doc.setProperties({
    title: `SIGAP — Manual de Identidade Visual & Design System (v${VERSAO_IDENTIDADE_VISUAL})`,
    subject:
      `Guia Completo da Identidade Visual do SIGAP — ${CONCEITO_MARCA_SIGAP} | IFRN Campus Natal – Centro Histórico`,
    author: 'SIGAP · IFRN Campus Natal – Centro Histórico (SEAC / COAPAC)',
    keywords: 'SIGAP, IFRN, Identidade Visual, Design System, Achados e Perdidos, Rocas',
    creator: `SIGAP Design System Documentation Generator v${VERSAO_IDENTIDADE_VISUAL}`,
  });

  const logoCampusColorB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/logos/logo-campus-color.png'))
    .toString('base64');
  const logoCampusNegativaB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/logos/logo-campus-negativa.png'))
    .toString('base64');
  const logoCampusCompletaB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/logos/logo-campus-completa.png'))
    .toString('base64');
  const pwaIconB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/pwa-192x192.png'))
    .toString('base64');

  const larguraMeia = (LARGURA_CONTEUDO - 4) / 2;

  // =========================================================================
  // PÁGINA 1 — CAPA + SEÇÃO 01 (CONCEITO) + SEÇÃO 02A (PALETA NÚCLEO)
  // =========================================================================
  setFill(doc, CORES.verdeProfundo);
  doc.rect(0, 0, LARGURA_PAGINA, 56, 'F');
  setFill(doc, CORES.verdeHistorico);
  doc.rect(128, 0, LARGURA_PAGINA - 128, 56, 'F');
  desenharFileteTricolor(doc, 0, 0, LARGURA_PAGINA, 1.8);
  setFill(doc, CORES.vermelho);
  doc.rect(0, 56, LARGURA_PAGINA, 1.3, 'F');

  // Emblema oficial claro dentro de placa sutil
  setFill(doc, CORES.verdeHistorico);
  setDraw(doc, [126, 227, 168]);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGEM_X, 9.5, 34, 34, 3.5, 3.5, 'FD');
  desenharEmblemaSigap(doc, MARGEM_X + 3.8, 13.6, 26.4, 'clara', false);

  // Títulos da capa
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(7.5);
  setText(doc, [...PALETA_SIGAP_RGB.verdeDestaqueEscuro]);
  doc.text(`MANUAL OFICIAL DE IDENTIDADE VISUAL & DESIGN SYSTEM · v${VERSAO_IDENTIDADE_VISUAL}`, MARGEM_X + 39, 14.5);

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(20);
  setText(doc, CORES.branco);
  doc.text('SIGAP', MARGEM_X + 39, 23.2);

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(10.6);
  setText(doc, CORES.brancoArq);
  doc.text('Sistema de Gestão de Achados & Perdidos', MARGEM_X + 39, 29.3);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeClaro);
  doc.text(`Conceito: "${CONCEITO_MARCA_SIGAP} — Patrimônio das Rocas"`, MARGEM_X + 39, 35.6);
  doc.text(`Lema: ${LEMA_MARCA_SIGAP} · Sala D3`, MARGEM_X + 39, 41.0);

  doc.addImage(
    `data:image/png;base64,${logoCampusNegativaB64}`,
    'PNG',
    LARGURA_PAGINA - MARGEM_X - 42,
    37.5,
    42,
    11.04
  );

  let y = 63;

  // SEÇÃO 01
  y = desenharTituloSecao(
    doc,
    '01',
    'Conceito, Propósito e Dados Institucionais',
    'Referências arquitetônicas, memória ferroviária das Rocas e parâmetros operacionais do campus.',
    y
  );

  const cardsConceito = [
    {
      titulo: 'Prédio Histórico do Campus',
      desc: 'Frontão central, entrada em arco pleno, cornijas horizontais e ritmo simétrico de janelas em dois pavimentos.',
      borda: CORES.verdeEsmeralda,
    },
    {
      titulo: 'Rotunda Ferroviária das Rocas',
      desc: 'Arcos concêntricos e geometria radial inspirados na memória ferroviária do bairro das Rocas.',
      borda: CORES.verdeInstitucional,
    },
    {
      titulo: 'Trilhos e Conexão',
      desc: 'Linhas paralelas e dormentes em perspectiva guiando o retorno de cada item catalogado até a Sala D3.',
      borda: CORES.azulPatrimonio,
    },
    {
      titulo: 'Estética SUAP (IFRN)',
      desc: 'Sobriedade institucional, alta legibilidade, cards limpos e proporção cromática 60% / 30% / 10%.',
      borda: CORES.vermelho,
    },
  ];

  cardsConceito.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGEM_X + col * (larguraMeia + 4);
    const cy = y + row * 19.0;
    desenharCard(doc, cx, cy, larguraMeia, 17.2, CORES.branco, CORES.borda, 2.2);
    setFill(doc, c.borda);
    doc.rect(cx, cy + 2.4, 1.3, 12.4, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.7);
    setText(doc, CORES.grafite);
    doc.text(c.titulo, cx + 4.2, cy + 5.6);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.5);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, c.desc, cx + 4.2, cy + 9.8, larguraMeia - 7, 3.3);
  });

  y += 39.5;

  // Bloco institucional completo
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 21.5, CORES.fundoPagina, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.9);
  setText(doc, CORES.verdeFloresta);
  doc.text('DADOS INSTITUCIONAIS, CANAIS OFICIAIS E AUTORIA', MARGEM_X + 4, y + 5.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.4);
  setText(doc, CORES.grafite);
  doc.text(
    'Instituição: IFRN Campus Natal – Centro Histórico  ·  Atendimento: Sala D3 (Seg–Sex, 07h30–21h00)',
    MARGEM_X + 4,
    y + 9.4
  );
  setText(doc, CORES.textoSec);
  doc.text(
    'SEAC: seac.ch@ifrn.edu.br · (84) 4005-0960 / 0962 / 0963   |   COAPAC: coapac.ch@ifrn.edu.br · (84) 4005-0982',
    MARGEM_X + 4,
    y + 13.6
  );
  doc.text(
    'Endereço: R. das Donzelas, 135 - Rocas, Natal - RN, 59012-190  ·  Criadores: Victor Batista e Erick Santana (Apache-2.0)',
    MARGEM_X + 4,
    y + 17.8
  );

  y += 26.5;

  // SEÇÃO 02A
  y = desenharTituloSecao(
    doc,
    '02A',
    'Paleta Cromática — Proporção 60/30/10, Filete Tricolor e Núcleo Oficial',
    'Regra estrutural: 60% Base Neutra (#F4F6F8 / #FFFFFF) · 30% Verde Institucional · 10% Ação & Vermelho.',
    y
  );

  // Barra de proporção 60 / 30 / 10 + Filete Tricolor
  const barraY = y;
  const w60 = LARGURA_CONTEUDO * 0.6;
  const w30 = LARGURA_CONTEUDO * 0.3;
  const w10g = LARGURA_CONTEUDO * 0.065;
  const w10r = LARGURA_CONTEUDO * 0.035;

  setFill(doc, CORES.fundoPagina);
  setDraw(doc, CORES.bordaForte);
  doc.setLineWidth(0.2);
  doc.rect(MARGEM_X, barraY, w60, 5.2, 'FD');
  setFill(doc, CORES.verdeProfundo);
  doc.rect(MARGEM_X + w60, barraY, w30, 5.2, 'FD');
  setFill(doc, CORES.verdeAcao);
  doc.rect(MARGEM_X + w60 + w30, barraY, w10g, 5.2, 'F');
  setFill(doc, CORES.vermelho);
  doc.rect(MARGEM_X + w60 + w30 + w10g, barraY, w10r, 5.2, 'F');

  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.5);
  setText(doc, CORES.grafite);
  doc.text('60% Base Neutra (#F4F6F8 / #FFFFFF)', MARGEM_X + 2.5, barraY + 3.6);
  setText(doc, CORES.branco);
  doc.text('30% Verde (#102C22 / #174C36)', MARGEM_X + w60 + 2.5, barraY + 3.6);
  doc.text('10%', MARGEM_X + w60 + w30 + 2, barraY + 3.6);

  // Filete tricolor do cabeçalho documentado
  const fileteY = barraY + 6.6;
  desenharFileteTricolor(doc, fileteY, MARGEM_X, LARGURA_CONTEUDO, 2.2);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(6.1);
  setText(doc, CORES.textoSuave);
  doc.text(
    `Filete tricolor do cabeçalho (.cabecalho-borda-institucional): ${FILETE_TRICOLOR_SIGAP.map((f) => `${f.percentual} ${f.cor}`).join(' · ')}`,
    MARGEM_X,
    fileteY + 5.2
  );

  y += 14.5;

  const swatchesNucleo: Array<{
    nome: string;
    token: string;
    hexClaro: string;
    hexEscuro?: string;
    papel: string;
    rgb: RGB;
    bordaEscura?: boolean;
  }> = [
    {
      nome: 'Verde profundo',
      token: '--verde-profundo',
      hexClaro: '#102C22',
      hexEscuro: '#0A1B15',
      papel: 'Barra lateral, superfícies escuras e texto principal',
      rgb: [16, 44, 34],
    },
    {
      nome: 'Verde histórico',
      token: '--verde-historico',
      hexClaro: '#174C36',
      papel: 'Estrutura da marca, cabeçalhos e destaque institucional',
      rgb: [23, 76, 54],
    },
    {
      nome: 'Verde de ação',
      token: '--verde-acao',
      hexClaro: '#2E8B3C',
      hexEscuro: '#66D993',
      papel: 'Ações primárias (#237432 em botões), seleções e ícones',
      rgb: [46, 139, 60],
    },
    {
      nome: 'Branco puro & Neutro',
      token: '--branco-puro / --cinza-neutro',
      hexClaro: '#FFFFFF / #F4F6F8',
      papel: 'Cartões limpos (#FFFFFF) e canvas base (#F4F6F8)',
      rgb: [244, 246, 248],
      bordaEscura: true,
    },
    {
      nome: 'Areia arquitetônica',
      token: '--areia-arquitetonica',
      hexClaro: '#D9D3BD',
      hexEscuro: '#1A352A',
      papel: 'Apoio complementar em papéis (#F7F5EE) e selos',
      rgb: [217, 211, 189],
      bordaEscura: true,
    },
    {
      nome: 'Vermelho institucional',
      token: '--vermelho-institucional',
      hexClaro: '#C52B40',
      hexEscuro: '#F87171',
      papel: 'Acento complementar da marca, pino, filete e alertas',
      rgb: [197, 43, 64],
    },
    {
      nome: 'Vermelho complementar',
      token: '--vermelho-complementar',
      hexClaro: '#A61B2B',
      hexEscuro: '#FCA5A5',
      papel: 'Contraste AA de textos, códigos e selos sobre claro',
      rgb: [166, 27, 43],
    },
    {
      nome: 'Azul Patrimonial',
      token: '--azul-patrimonio',
      hexClaro: '#25638D',
      hexEscuro: '#60A5FA',
      papel: 'Estados informativos (--cor-info) e conferência',
      rgb: [37, 99, 141],
    },
    {
      nome: 'Sistema Unificado / PWA',
      token: 'PALETA_EXPORTACAO_SIGAP',
      hexClaro: `${PALETA_SIGAP.verdeProfundo} / ${PALETA_SIGAP.verdeHistorico}`,
      hexEscuro: PALETA_SIGAP.verdeDestaqueEscuro,
      papel: 'Fonte única v4.0.0 para vetores, PDFs, planilhas e ícone PWA',
      rgb: [...PALETA_SIGAP_RGB.verdeHistorico] as RGB,
    },
  ];

  const colW = (LARGURA_CONTEUDO - 6) / 3;
  const cardH = 24.5;
  swatchesNucleo.forEach((sw, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const sx = MARGEM_X + col * (colW + 3);
    const sy = y + row * (cardH + 2.4);

    desenharCard(doc, sx, sy, colW, cardH, CORES.branco, CORES.borda, 2.0);
    setFill(doc, sw.rgb);
    setDraw(doc, sw.bordaEscura ? CORES.bordaForte : sw.rgb);
    doc.setLineWidth(0.25);
    doc.roundedRect(sx + 2.4, sy + 2.2, colW - 4.8, 6.2, 1.2, 1.2, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.8);
    setText(doc, CORES.grafite);
    doc.text(sw.nome, sx + 2.4, sy + 12.0);

    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.5);
    setText(doc, CORES.verdeFloresta);
    const hexLabel = sw.hexEscuro ? `${sw.hexClaro} · Esc: ${sw.hexEscuro}` : sw.hexClaro;
    doc.text(hexLabel, sx + 2.4, sy + 15.4);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.9);
    setText(doc, CORES.textoSuave);
    doc.text(sw.token, sx + 2.4, sy + 18.3);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.5);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, sw.papel, sx + 2.4, sy + 21.3, colW - 4.8, 2.6);
  });

  // =========================================================================
  // PÁGINA 2 — SEÇÃO 02B (TOKENS & TEMAS) + SEÇÃO 03 (TIPOGRAFIA)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '02B',
    'Tokens Semânticos, Superfícies e Temas (Claro & Escuro)',
    'Mapeamento completo das variáveis CSS em src/index.css para garantir contraste AA/AAA nos dois temas.',
    y
  );

  const tokensSemanticos: Array<{
    nome: string;
    token: string;
    claroHex: string;
    escuroHex: string;
    claroRgb: RGB;
    escuroRgb: RGB;
    uso: string;
  }> = [
    {
      nome: 'Primária',
      token: '--cor-primaria',
      claroHex: '#237432 (hover #174C36)',
      escuroHex: '#247834 (hover #1B5E28)',
      claroRgb: [35, 116, 50],
      escuroRgb: [36, 120, 52],
      uso: 'Botões principais, links ativos e foco AA',
    },
    {
      nome: 'Sucesso / Devolvido',
      token: '--cor-sucesso',
      claroHex: '#2E8B3C (card #F2F8F4)',
      escuroHex: '#4ADE80 (card #133326)',
      claroRgb: [46, 139, 60],
      escuroRgb: [74, 222, 128],
      uso: 'Status "Devolvido", borda #B7D9C0 / #2C684E',
    },
    {
      nome: 'Atenção / Aguardando',
      token: '--cor-atencao',
      claroHex: '#B45309 (bg #FDF7EB)',
      escuroHex: '#F59E0B (txt #FCD34D)',
      claroRgb: [180, 83, 9],
      escuroRgb: [245, 158, 11],
      uso: 'Status "Aguardando dono", offline e +60d',
    },
    {
      nome: 'Vermelho Identidade / Erro',
      token: '--vermelho-institucional',
      claroHex: '#C52B40 (txt #A61B2B)',
      escuroHex: '#F87171 (txt #FCA5A5)',
      claroRgb: [197, 43, 64],
      escuroRgb: [248, 113, 113],
      uso: 'Acento complementar, erros, exclusões e sino',
    },
    {
      nome: 'Informação',
      token: '--cor-info',
      claroHex: '#25638D (txt #1A4E73)',
      escuroHex: '#60A5FA (txt #BAE6FD)',
      claroRgb: [37, 99, 141],
      escuroRgb: [96, 165, 250],
      uso: 'Apoio informacional e conferências',
    },
    {
      nome: 'Marca em UI',
      token: '--logo-sigap-*',
      claroHex: '#174C36 / #2E8B3C / #C52B40',
      escuroHex: '#9EEAB9 / #66D993 / #F87171',
      claroRgb: [23, 76, 54],
      escuroRgb: [158, 234, 185],
      uso: 'Adaptação automática da variante padrão no tema',
    },
  ];

  setFill(doc, CORES.verdeProfundo);
  doc.roundedRect(MARGEM_X, y, LARGURA_CONTEUDO, 6.2, 1.5, 1.5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.1);
  setText(doc, CORES.branco);
  doc.text('Papel Semântico / Token', MARGEM_X + 3, y + 4.2);
  doc.text('Modo Claro', MARGEM_X + 52, y + 4.2);
  doc.text('Modo Escuro', MARGEM_X + 98, y + 4.2);
  doc.text('Aplicação', MARGEM_X + 143, y + 4.2);
  y += 6.5;

  tokensSemanticos.forEach((t, i) => {
    const rowH = 7.9;
    setFill(doc, i % 2 === 0 ? CORES.branco : CORES.fundoPagina);
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.18);
    doc.rect(MARGEM_X, y, LARGURA_CONTEUDO, rowH, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.1);
    setText(doc, CORES.grafite);
    doc.text(t.nome, MARGEM_X + 3, y + 3.4);
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.9);
    setText(doc, CORES.textoSuave);
    doc.text(t.token, MARGEM_X + 3, y + 6.4);

    setFill(doc, t.claroRgb);
    doc.roundedRect(MARGEM_X + 52, y + 2.0, 3.6, 3.6, 0.7, 0.7, 'F');
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.8);
    setText(doc, CORES.grafite);
    doc.text(t.claroHex, MARGEM_X + 56.8, y + 4.7);

    setFill(doc, t.escuroRgb);
    doc.roundedRect(MARGEM_X + 98, y + 2.0, 3.6, 3.6, 0.7, 0.7, 'F');
    doc.text(t.escuroHex, MARGEM_X + 102.8, y + 4.7);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.4);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, t.uso, MARGEM_X + 143, y + 3.4, 37, 2.7);

    y += rowH;
  });

  y += 3.5;

  const superficies: Array<{
    nome: string;
    token: string;
    claro: string;
    escuro: string;
    rgbClaro: RGB;
    rgbEscuro: RGB;
  }> = [
    {
      nome: 'Fundo da página',
      token: '--fundo-pagina',
      claro: '#F4F6F8',
      escuro: '#0A1B15',
      rgbClaro: [244, 246, 248],
      rgbEscuro: [10, 27, 21],
    },
    {
      nome: 'Cartões e cabeçalho',
      token: '--cartao-branco / --cabecalho-fundo',
      claro: '#FFFFFF',
      escuro: '#102C22 / #0E251D',
      rgbClaro: [255, 255, 255],
      rgbEscuro: [16, 44, 34],
    },
    {
      nome: 'Fundo sutil / hover / input',
      token: '--fundo-sutil / -hover / -input',
      claro: '#E9EDF1 / #EEF2F5 / #FFFFFF',
      escuro: '#153629 / #174030 / #0D231B',
      rgbClaro: [233, 237, 241],
      rgbEscuro: [21, 54, 41],
    },
    {
      nome: 'Bordas / bordas fortes',
      token: '--borda / --borda-forte',
      claro: '#D4DCE2 / #AEB9C2',
      escuro: '#1F4A39 / #2E6850',
      rgbClaro: [212, 220, 226],
      rgbEscuro: [31, 74, 57],
    },
    {
      nome: 'Barra lateral fixa',
      token: '--sidebar-fundo',
      claro: '#102C22 (borda #1C4435)',
      escuro: '#081711 (borda #1B4132)',
      rgbClaro: [16, 44, 34],
      rgbEscuro: [8, 23, 17],
    },
    {
      nome: 'Vitrine / Hero institucional',
      token: '--cartao-vitrine / --superficie-escura',
      claro: '#102C22 / #174C36',
      escuro: '#0E251D / #102C22',
      rgbClaro: [23, 76, 54],
      rgbEscuro: [14, 37, 29],
    },
    {
      nome: 'Linhas de alerta (Admin)',
      token: '--linha-expirada / -perto-expirar',
      claro: '#FDF3F4 / #FDF8EC',
      escuro: 'rgba(239,68,68,.11)/(245,158,11,.11)',
      rgbClaro: [253, 243, 244],
      rgbEscuro: [45, 24, 24],
    },
    {
      nome: 'Texto principal / sec. / suave',
      token: '--texto / -secundario / -suave',
      claro: '#102C22 / #2C443A / #4A6058',
      escuro: '#F4F6F8 / #CFDAD4 / #A5B9AE',
      rgbClaro: [16, 44, 34],
      rgbEscuro: [244, 246, 248],
    },
  ];

  setFill(doc, CORES.sidebarEscura);
  doc.roundedRect(MARGEM_X, y, LARGURA_CONTEUDO, 6.0, 1.5, 1.5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.1);
  setText(doc, CORES.branco);
  doc.text('Superfície / Estrutura', MARGEM_X + 3, y + 4.1);
  doc.text('Token CSS', MARGEM_X + 49, y + 4.1);
  doc.text('Modo Claro', MARGEM_X + 95, y + 4.1);
  doc.text('Modo Escuro', MARGEM_X + 137, y + 4.1);
  y += 6.3;

  superficies.forEach((s, i) => {
    const rowH = 6.3;
    setFill(doc, i % 2 === 0 ? CORES.branco : CORES.fundoPagina);
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.18);
    doc.rect(MARGEM_X, y, LARGURA_CONTEUDO, rowH, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(6.7);
    setText(doc, CORES.grafite);
    doc.text(s.nome, MARGEM_X + 3, y + 4.2);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.5);
    setText(doc, CORES.textoSuave);
    doc.text(s.token, MARGEM_X + 49, y + 4.2);

    setFill(doc, s.rgbClaro);
    setDraw(doc, CORES.bordaForte);
    doc.roundedRect(MARGEM_X + 95, y + 1.4, 3.0, 3.0, 0.7, 0.7, 'FD');
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.2);
    setText(doc, CORES.grafite);
    doc.text(s.claro, MARGEM_X + 99.0, y + 4.1);

    setFill(doc, s.rgbEscuro);
    doc.roundedRect(MARGEM_X + 137, y + 1.4, 3.0, 3.0, 0.7, 0.7, 'FD');
    doc.text(s.escuro, MARGEM_X + 141.0, y + 4.1);

    y += rowH;
  });

  y += 4.8;

  // SEÇÃO 03 — TIPOGRAFIA (5 FAMÍLIAS · 8 NÍVEIS)
  y = desenharTituloSecao(
    doc,
    '03',
    'Tipografia e Hierarquia Editorial (5 Famílias · 8 Níveis)',
    'Cinco famílias tipográficas com papéis exclusivos e escala padronizada em tokens CSS.',
    y
  );

  const fontesSpec = [
    {
      familia: 'Plus Jakarta Sans',
      peso: '800 · --fonte-marca',
      amostra: 'SIGAP',
      uso: 'Exclusiva para o nome SIGAP na logomarca, abertura e espécimes da marca.',
      mono: false,
      destaque: true,
    },
    {
      familia: 'Manrope',
      peso: '600 · 700 · 800 · --fonte-titulo',
      amostra: 'Títulos Principais, Seções, Subtítulos e Cards',
      uso: '800 em títulos principais, 700 em seções e indicadores, 600 em subtítulos e cards.',
      mono: false,
      destaque: false,
    },
    {
      familia: 'Inter',
      peso: '400 · 500 · 600 · --fonte-corpo',
      amostra: 'Objeto catalogado e disponível para retirada na Sala D3.',
      uso: 'Leitura (400, lh 1.45–1.65), metadados (400/500), formulários, tabelas e botões (600).',
      mono: false,
      destaque: false,
    },
    {
      familia: 'JetBrains Mono',
      peso: '500 · 600 · 700 · --fonte-mono',
      amostra: `SIG-0042  ·  ${PALETA_SIGAP.verdeProfundo}  ·  v${VERSAO_IDENTIDADE_VISUAL}  ·  202410110012`,
      uso: 'Restrita a códigos SIG-XXXX, identificadores, versões, hex de cores e números técnicos.',
      mono: true,
      destaque: false,
    },
    {
      familia: 'Fraunces',
      peso: '500 Italic · --fonte-editorial',
      amostra: 'Entre Trilhos e Memórias',
      uso: 'Assinatura editorial restrita exclusivamente à expressão "Entre Trilhos e Memórias".',
      mono: false,
      destaque: false,
    },
  ];

  fontesSpec.forEach((f) => {
    const hCard = 13.8;
    desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, hCard, CORES.branco, CORES.borda, 2.0);

    setFill(doc, CORES.verdeSuave);
    doc.roundedRect(MARGEM_X + 2.0, y + 1.8, 49, hCard - 3.6, 1.4, 1.4, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.7);
    setText(doc, CORES.verdeHistorico);
    doc.text(f.familia, MARGEM_X + 4.2, y + 5.7);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.7);
    setText(doc, CORES.verdeAcao);
    doc.text(f.peso, MARGEM_X + 4.2, y + 9.8);

    doc.setFont(f.mono ? 'sigap-mono' : 'sigap-sans', 'bold');
    doc.setFontSize(f.destaque ? 10.6 : f.mono ? 7.8 : 8.5);
    setText(doc, CORES.grafite);
    doc.text(f.amostra, MARGEM_X + 53.5, y + 5.8);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.8);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, f.uso, MARGEM_X + 53.5, y + 10.0, LARGURA_CONTEUDO - 56.5, 2.8);

    y += hCard + 1.7;
  });

  // Bloco compacto dos 8 níveis padronizados
  y += 1.0;
  const hEscala = 34.5;
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, hEscala, CORES.brancoArq, CORES.bordaForte, 2.0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.4);
  setText(doc, CORES.verdeHistorico);
  doc.text('ESCALA PADRONIZADA EM 8 NÍVEIS (TOKENS CSS)', MARGEM_X + 3.4, y + 4.8);

  const niveisEscala = [
    ['01', 'Display e marca', 'Plus Jakarta Sans 800 · 1.38–1.95rem'],
    ['02', 'Título principal', 'Manrope 800 · 1.5–2.05rem · lh 1.15'],
    ['03', 'Título de seção', 'Manrope 700 · 1.125–1.35rem · lh 1.24'],
    ['04', 'Subtítulo e cards', 'Manrope 600 · 0.95–1.06rem · lh 1.36'],
    ['05', 'Texto principal', 'Inter 400 · 0.9375rem · lh 1.58'],
    ['06', 'Metadados e descrições', 'Inter 400 / 500 · 0.8125rem · lh 1.48'],
    ['07', 'Botões, selos e controles', 'Inter 600 · 0.75–0.875rem · lh 1.3'],
    ['08', 'Identificadores e códigos', 'JetBrains Mono 600 · 0.8125rem'],
  ];

  niveisEscala.forEach(([num, nome, spec], idx) => {
    const col = idx < 4 ? 0 : 1;
    const row = idx % 4;
    const nx = MARGEM_X + 3.4 + col * 87.5;
    const ny = y + 9.4 + row * 5.1;

    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.2);
    setText(doc, CORES.vermelhoTexto);
    doc.text(num, nx, ny);

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(6.3);
    setText(doc, CORES.grafite);
    doc.text(nome, nx + 4.8, ny);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.5);
    setText(doc, CORES.textoSec);
    doc.text(spec, nx + 42.2, ny);
  });

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.4);
  setText(doc, CORES.textoSec);
  doc.text(
    'Governança: Fraunces atua apenas como assinatura editorial complementar ("Entre Trilhos e Memórias"), sem criar um 9º nível funcional.',
    MARGEM_X + 3.4,
    y + 31.8
  );

  // =========================================================================
  // PÁGINA 3 — SEÇÃO 04A: EQUAÇÃO CONSTRUTIVA, VARIANTES & PALETAS DE EXPORTAÇÃO
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '04A',
    'Anatomia do Símbolo, Equação Construtiva e Variantes Cromáticas',
    'Emblema vetorial em viewBox 0 0 120 112 composto por 4 camadas ordenadas (arco, pino, fachada e trilhos).',
    y
  );

  // Equação Construtiva Visual (5 caixas com os vetores reais)
  const boxEqW = 30.8;
  const boxEqH = 34;
  const gapEq = 7.0; // espaço para + e =
  const pecasEq = [
    {
      titulo: '1. Fachada',
      sub: 'Prédio Histórico',
      desenhar: (ox: number, oy: number) => {
        const esc = 22 / EMBLEMA_LARGURA;
        setFill(doc, CORES.verdeFloresta);
        desenharSegmentos(doc, analisarPathSvg(PATH_FACHADA_COMPLETA), ox, oy - 3.5, esc, 'evenodd');
      },
    },
    {
      titulo: '2. Arco',
      sub: 'Rotunda das Rocas',
      desenhar: (ox: number, oy: number) => {
        const esc = 22 / EMBLEMA_LARGURA;
        const pal = PALETA_EXPORTACAO_SIGAP.padrao;
        for (const p of PATHS_ARCO_COMPLETO) {
          setFill(doc, hexParaRgb(pal[p.cor]));
          desenharSegmentos(doc, analisarPathSvg(p.d), ox, oy + 1.5, esc);
        }
      },
    },
    {
      titulo: '3. Trilhos',
      sub: 'Ferrovia & retorno',
      desenhar: (ox: number, oy: number) => {
        const esc = 22 / EMBLEMA_LARGURA;
        const pal = PALETA_EXPORTACAO_SIGAP.padrao;
        for (const t of PATHS_TRILHOS_COMPLETO) {
          setFill(doc, hexParaRgb(pal[t.cor]));
          desenharSegmentos(doc, analisarPathSvg(t.d), ox, oy - 9.0, esc);
        }
      },
    },
    {
      titulo: '4. Pino',
      sub: 'Localização D3',
      desenhar: (ox: number, oy: number) => {
        const esc = 30 / EMBLEMA_LARGURA;
        setFill(doc, CORES.verdeEsmeralda);
        desenharSegmentos(doc, analisarPathSvg(PATH_PINO_SIGAP), ox - 4, oy + 2.2, esc, 'evenodd');
        setFill(doc, CORES.vermelho);
        desenharSegmentos(doc, circuloParaSegmentos(60, 18.0, 2.2), ox - 4, oy + 2.2, esc);
      },
    },
    {
      titulo: 'Símbolo SIGAP',
      sub: 'Marca autônoma',
      destaque: true,
      desenhar: (ox: number, oy: number) => {
        desenharEmblemaSigap(doc, ox + 1.0, oy - 1.5, 20, 'padrao', false);
      },
    },
  ];

  pecasEq.forEach((p, idx) => {
    const px = MARGEM_X + idx * (boxEqW + gapEq);
    desenharCard(
      doc,
      px,
      y,
      boxEqW,
      boxEqH,
      p.destaque ? CORES.verdeSuave : CORES.brancoArq,
      p.destaque ? CORES.verdeInstitucional : CORES.bordaForte,
      2.2
    );
    p.desenhar(px + (boxEqW - 22) / 2, y + 4.5);

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.2);
    setText(doc, p.destaque ? CORES.verdeFloresta : CORES.grafite);
    doc.text(p.titulo, px + boxEqW / 2, y + 27.6, { align: 'center' });

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.2);
    setText(doc, CORES.textoSec);
    doc.text(p.sub, px + boxEqW / 2, y + 31.3, { align: 'center' });

    if (idx < pecasEq.length - 1) {
      doc.setFont('sigap-sans', 'bold');
      doc.setFontSize(12);
      setText(doc, idx === pecasEq.length - 2 ? CORES.verdeInstitucional : CORES.textoSuave);
      doc.text(idx === pecasEq.length - 2 ? '=' : '+', px + boxEqW + gapEq / 2, y + 17.5, {
        align: 'center',
      });
    }
  });

  y += boxEqH + 6.5;

  // Showcase das 6 variantes reais desenhadas em vetor
  const variantesShowcase: Array<{
    titulo: string;
    sub: string;
    variante: VarianteLogoSigap;
    simplificado?: boolean;
    fundo: RGB;
    borda: RGB;
    textoEscuro: boolean;
  }> = [
    {
      titulo: 'Padrão Oficial',
      sub: `Fundos claros (${PALETA_SIGAP.papelArquitetonico})`,
      variante: 'padrao',
      fundo: CORES.brancoArq,
      borda: CORES.bordaForte,
      textoEscuro: true,
    },
    {
      titulo: 'Variante Clara',
      sub: `Fundos escuros (${PALETA_SIGAP.verdeProfundo})`,
      variante: 'clara',
      fundo: CORES.verdeProfundo,
      borda: CORES.verdeProfundo,
      textoEscuro: false,
    },
    {
      titulo: 'Monocromática Verde',
      sub: `Cor única (${PALETA_SIGAP.verdeHistorico})`,
      variante: 'mono-verde',
      fundo: CORES.branco,
      borda: CORES.bordaForte,
      textoEscuro: true,
    },
    {
      titulo: 'Branca Pura',
      sub: 'Reserva (#FFFFFF)',
      variante: 'branca',
      fundo: CORES.sidebarEscura,
      borda: CORES.sidebarEscura,
      textoEscuro: false,
    },
    {
      titulo: 'Preta para Ofícios',
      sub: 'Documentos (#111827)',
      variante: 'preta',
      fundo: CORES.branco,
      borda: CORES.bordaForte,
      textoEscuro: true,
    },
    {
      titulo: 'Simplificada (Micro)',
      sub: 'Leitura em 16 px e 32 px',
      variante: 'padrao',
      simplificado: true,
      fundo: CORES.verdeSuave,
      borda: CORES.verdeClaroBorda,
      textoEscuro: true,
    },
  ];

  const vW = (LARGURA_CONTEUDO - 6) / 3;
  const vH = 33.5;
  variantesShowcase.forEach((v, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const vx = MARGEM_X + col * (vW + 3);
    const vy = y + row * (vH + 3);

    desenharCard(doc, vx, vy, vW, vH, v.fundo, v.borda, 2.2);
    const tamEmb = v.simplificado ? 15 : 20;
    const embX = vx + (vW - tamEmb) / 2;
    const embY = vy + (v.simplificado ? 5.0 : 3.0);
    desenharEmblemaSigap(doc, embX, embY, tamEmb, v.variante, Boolean(v.simplificado));

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.8);
    setText(doc, v.textoEscuro ? CORES.grafite : CORES.branco);
    doc.text(v.titulo, vx + vW / 2, vy + 26.4, { align: 'center' });

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.2);
    setText(doc, v.textoEscuro ? CORES.textoSuave : CORES.verdeClaro);
    doc.text(v.sub, vx + vW / 2, vy + 30.3, { align: 'center' });
  });

  y += 74;

  // Tabela PALETA_EXPORTACAO_SIGAP (todas as cores exatas por variante)
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(9.2);
  setText(doc, CORES.verdeFloresta);
  doc.text('Especificação Exata das Paletas de Exportação (PALETA_EXPORTACAO_SIGAP)', MARGEM_X, y);
  y += 3.5;

  setFill(doc, CORES.verdeFloresta);
  doc.roundedRect(MARGEM_X, y, LARGURA_CONTEUDO, 6.4, 1.4, 1.4, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(6.8);
  setText(doc, CORES.branco);
  doc.text('Variante', MARGEM_X + 2.5, y + 4.2);
  doc.text('Primária / Fachada', MARGEM_X + 32, y + 4.2);
  doc.text('Secundária / Trilhos', MARGEM_X + 66, y + 4.2);
  doc.text('Destaque / Pino', MARGEM_X + 100, y + 4.2);
  doc.text('Detalhe Verm.', MARGEM_X + 131, y + 4.2);
  doc.text('Textos / Divisor', MARGEM_X + 157, y + 4.2);
  y += 6.7;

  const linhasPaleta: Array<{ rotulo: string; varId: VarianteLogoSigap }> = [
    { rotulo: 'padrao', varId: 'padrao' },
    { rotulo: 'clara', varId: 'clara' },
    { rotulo: 'mono-verde', varId: 'mono-verde' },
    { rotulo: 'branca', varId: 'branca' },
    { rotulo: 'preta', varId: 'preta' },
  ];

  linhasPaleta.forEach((item, idx) => {
    const pal = PALETA_EXPORTACAO_SIGAP[item.varId];
    const rowH = 7.4;
    setFill(doc, idx % 2 === 0 ? CORES.branco : CORES.fundoPagina);
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.18);
    doc.rect(MARGEM_X, y, LARGURA_CONTEUDO, rowH, 'FD');

    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.5);
    setText(doc, CORES.grafite);
    doc.text(item.rotulo, MARGEM_X + 2.5, y + 4.7);

    const cols = [
      { hex: pal.primaria, x: MARGEM_X + 32 },
      { hex: pal.secundaria, x: MARGEM_X + 66 },
      { hex: pal.destaque, x: MARGEM_X + 100 },
      { hex: pal.detalheVermelho, x: MARGEM_X + 131 },
    ];
    cols.forEach((c) => {
      setFill(doc, hexParaRgb(c.hex));
      setDraw(doc, CORES.bordaForte);
      doc.roundedRect(c.x, y + 1.9, 3.3, 3.3, 0.6, 0.6, 'FD');
      doc.setFont('sigap-mono', 'normal');
      doc.setFontSize(6.1);
      setText(doc, CORES.grafite);
      doc.text(c.hex, c.x + 4.4, y + 4.6);
    });

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.5);
    setText(doc, CORES.textoSec);
    doc.text(`${pal.textoNome} / ${pal.divisor}`, MARGEM_X + 157, y + 4.6);
    y += rowH;
  });

  y += 4.5;
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 22, CORES.fundoPagina, CORES.borda, 2.0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.8);
  setText(doc, CORES.verdeFloresta);
  doc.text('ARQUITETURA VETORIAL: VERSÃO COMPLETA × VERSÃO SIMPLIFICADA', MARGEM_X + 3.5, y + 5.2);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.1);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    '• Padrão (≥ 64 px): coroa radial em 4 módulos, arcada da Rotunda com frontão e 3 vãos negativos, 3 dormentes convergentes e detalhe circular vermelho (#C52B40 / #F87171) no centro do pino (apenas em padrão e clara).',
    MARGEM_X + 3.5,
    y + 9.6,
    LARGURA_CONTEUDO - 7,
    3.2
  );
  textoComQuebra(
    doc,
    '• Simplificada (16–32 px): coroa reduzida a 2 asas robustas, arcada de 3 vãos ampliados, 2 dormentes espessos e pino sem ponto vermelho interno para nitidez absoluta em favicons e menu lateral recolhido.',
    MARGEM_X + 3.5,
    y + 16.4,
    LARGURA_CONTEUDO - 7,
    3.2
  );

  // =========================================================================
  // PÁGINA 4 — SEÇÃO 04B: 5 MODOS, ÁREA DE PROTEÇÃO 1X, REDUÇÃO MÍNIMA & FORMATOS
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '04B',
    'Modos de Composição, Área de Proteção (1x) e Reduções Mínimas',
    'Geometria oficial das 5 composições da marca, zona de respiro modular e limites de redução digital/impresso.',
    y
  );

  // 5 modos desenhados em vetor (2 linhas: 2 em cima largos + 3 embaixo)
  const wModoSup = (LARGURA_CONTEUDO - 4) / 2;
  desenharCard(doc, MARGEM_X, y, wModoSup, 31, CORES.brancoArq, CORES.bordaForte, 2.2);
  desenharAssinaturaSigap(doc, {
    x: MARGEM_X + 6,
    y: y + 5.0,
    modo: 'completo',
    variante: 'padrao',
    escala: 1.0,
  });
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.3);
  setText(doc, CORES.verdeFloresta);
  doc.text('modo: "completo" · 528 × 156 pt · 3 linhas institucionais', MARGEM_X + 4, y + 27.8);

  const xModo2 = MARGEM_X + wModoSup + 4;
  desenharCard(doc, xModo2, y, wModoSup, 31, CORES.brancoArq, CORES.bordaForte, 2.2);
  desenharAssinaturaSigap(doc, {
    x: xModo2 + 12,
    y: y + 6.5,
    modo: 'horizontal',
    variante: 'padrao',
    escala: 1.05,
    divisorVertical: true,
  });
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.3);
  setText(doc, CORES.verdeFloresta);
  doc.text('modo: "horizontal" · 404 × 136 pt · Divisor vertical', xModo2 + 4, y + 27.8);

  y += 34;

  const wModoInf = (LARGURA_CONTEUDO - 6) / 3;
  // Vertical
  desenharCard(doc, MARGEM_X, y, wModoInf, 36, CORES.brancoArq, CORES.bordaForte, 2.2);
  desenharAssinaturaSigap(doc, {
    x: MARGEM_X + (wModoInf - 40) / 2,
    y: y + 2.5,
    modo: 'vertical',
    variante: 'padrao',
    escala: 0.95,
  });
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.1);
  setText(doc, CORES.verdeFloresta);
  doc.text('modo: "vertical" · 256 × 292 pt', MARGEM_X + wModoInf / 2, y + 33.4, {
    align: 'center',
  });

  // Emblema
  const xModEm = MARGEM_X + wModoInf + 3;
  desenharCard(doc, xModEm, y, wModoInf, 36, CORES.brancoArq, CORES.bordaForte, 2.2);
  desenharEmblemaSigap(doc, xModEm + (wModoInf - 22) / 2, y + 4.5, 22, 'padrao', false);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.1);
  setText(doc, CORES.verdeFloresta);
  doc.text('modo: "emblema" · 152 × 152 pt', xModEm + wModoInf / 2, y + 33.4, {
    align: 'center',
  });

  // App-icone
  const xModApp = MARGEM_X + (wModoInf + 3) * 2;
  desenharCard(doc, xModApp, y, wModoInf, 36, CORES.brancoArq, CORES.bordaForte, 2.2);
  setFill(doc, CORES.verdeFloresta);
  setDraw(doc, CORES.verdeInstitucional);
  doc.roundedRect(xModApp + (wModoInf - 22) / 2, y + 4.2, 22, 22, 4.8, 4.8, 'FD');
  desenharEmblemaSigap(doc, xModApp + (wModoInf - 16) / 2, y + 7.2, 16, 'clara', false);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.1);
  setText(doc, CORES.verdeFloresta);
  doc.text('modo: "app-icone" · 152 × 152 pt', xModApp + wModoInf / 2, y + 33.4, {
    align: 'center',
  });

  y += 41;

  // Área de proteção (1x) + Redução mínima lado a lado
  const hNorma = 62;
  desenharCard(doc, MARGEM_X, y, larguraMeia, hNorma, CORES.brancoArq, CORES.bordaForte, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Área de Proteção (Zona de Respiro = 1x)', MARGEM_X + 3.5, y + 5.6);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    'Unidade modular x = 1/4 da altura do emblema. Nenhum texto, selo ou borda pode invadir a margem de 1x.',
    MARGEM_X + 3.5,
    y + 10.0,
    larguraMeia - 7,
    3.0
  );

  // Diagrama visual de respiro 1x
  const diagX = MARGEM_X + 12;
  const diagY = y + 20.5;
  const diagW = larguraMeia - 24;
  const diagH = 31;
  setFill(doc, CORES.verdeSuave);
  setDraw(doc, CORES.verdeEsmeralda);
  doc.setLineDashPattern([1.2, 1.0], 0);
  doc.setLineWidth(0.3);
  doc.rect(diagX, diagY, diagW, diagH, 'FD');
  doc.setLineDashPattern([], 0);

  // Caixa interna
  const inX = diagX + 7.5;
  const inY = diagY + 6.8;
  const inW = diagW - 15;
  const inH = diagH - 13.6;
  setFill(doc, CORES.brancoArq);
  setDraw(doc, CORES.verdeFloresta);
  doc.setLineWidth(0.25);
  doc.rect(inX, inY, inW, inH, 'FD');
  desenharAssinaturaSigap(doc, {
    x: inX + 3.5,
    y: inY + 3.0,
    modo: 'horizontal',
    variante: 'padrao',
    escala: 0.85,
  });

  // Cotas 1x
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.5);
  setText(doc, CORES.vermelho);
  doc.text('1x', diagX + diagW / 2, diagY + 4.4, { align: 'center' });
  doc.text('1x', diagX + diagW / 2, diagY + diagH - 2.2, { align: 'center' });
  doc.text('1x', diagX + 3.8, diagY + diagH / 2 + 1.0, { align: 'center' });
  doc.text('1x', diagX + diagW - 3.8, diagY + diagH / 2 + 1.0, { align: 'center' });

  // Painel direito: Redução mínima recomendada
  const xRed = MARGEM_X + larguraMeia + 4;
  desenharCard(doc, xRed, y, larguraMeia, hNorma, CORES.branco, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Redução Mínima Recomendada', xRed + 3.5, y + 5.6);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    'A partir de 64 px (20 mm), aplica-se o emblema completo; entre 16 px e 32 px (6–12 mm), use a versão simplificada.',
    xRed + 3.5,
    y + 10.0,
    larguraMeia - 7,
    3.0
  );

  // 3 degraus visuais de redução mínima
  const reducoes = [
    {
      y: y + 18.5,
      h: 13.0,
      titulo: 'Assinatura completa',
      cota: 'Digital: 140 px · Impresso: 38 mm',
      desenhar: (bx: number, by: number) =>
        desenharAssinaturaSigap(doc, {
          x: bx + 2.0,
          y: by + 2.8,
          modo: 'completo',
          variante: 'padrao',
          escala: 0.46,
        }),
    },
    {
      y: y + 33.2,
      h: 12.2,
      titulo: 'Símbolo completo (64 px+)',
      cota: 'Digital: 64 px · Impresso: 20 mm',
      desenhar: (bx: number, by: number) =>
        desenharEmblemaSigap(doc, bx + 13.5, by + 1.5, 9.5, 'padrao', false),
    },
    {
      y: y + 47.0,
      h: 12.0,
      titulo: 'Símbolo simplificado (32 / 16 px)',
      cota: 'Digital: 32/16 px · Impresso: 10–6 mm',
      desenhar: (bx: number, by: number) =>
        desenharEmblemaSigap(doc, bx + 15.0, by + 2.8, 6.8, 'padrao', true),
    },
  ];

  reducoes.forEach((r) => {
    desenharCard(doc, xRed + 3.5, r.y, larguraMeia - 7, r.h, CORES.brancoArq, CORES.borda, 1.5);
    r.desenhar(xRed + 3.5, r.y);
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(6.9);
    setText(doc, CORES.grafite);
    doc.text(r.titulo, xRed + 38.5, r.y + 4.8);
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.7);
    setText(doc, CORES.verdeFloresta);
    doc.text(r.cota, xRed + 38.5, r.y + 9.0);
  });

  y += hNorma + 6;

  // Bloco 8 aplicações normativas + extras + formatos
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 66, CORES.fundoPagina, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.6);
  setText(doc, CORES.grafite);
  doc.text(
    'Central de Downloads: 8 Aplicações Normativas + Extras do Kit + 7 Formatos',
    MARGEM_X + 3.8,
    y + 5.8
  );

  const versoesNormativas = [
    '01. Logomarca horizontal completa (sigap-01-horizontal-completa)',
    '02. Logomarca vertical (sigap-02-vertical)',
    '03. Símbolo isolado autônomo (sigap-03-simbolo-isolado)',
    `04. Ícone de app e favicon (${PALETA_SIGAP.verdeProfundo} + 04B claro ${PALETA_SIGAP.papelArquitetonico})`,
    `05. Monocromática verde histórico (${PALETA_SIGAP.verdeHistorico})`,
    `06. Branca para fundos escuros (${PALETA_SIGAP.branco})`,
    `07. Preta para documentos e ofícios (${PALETA_SIGAP.pretoOficio})`,
    '08. Versão simplificada micro (16 px e 32 px)',
  ];

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.0);
  setText(doc, CORES.textoSec);
  versoesNormativas.forEach((v, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    doc.text(v, MARGEM_X + 3.8 + col * 89, y + 11.4 + row * 5.0);
  });

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.3);
  setText(doc, CORES.verdeFloresta);
  doc.text('Variações Extras no Pacote Completo (.zip):', MARGEM_X + 3.8, y + 34.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    `04B Ícone de app branco arquitetônico (${PALETA_SIGAP.papelArquitetonico}) · 09 Horizontal digital compacta · 10–13 Horizontais (clara/branca/preta/mono) · 14 Perfil Instagram principal (${PALETA_SIGAP.verdeProfundo}) · 15 Perfil Instagram contraste (${PALETA_SIGAP.branco}).`,
    MARGEM_X + 3.8,
    y + 38.2,
    LARGURA_CONTEUDO - 7.6,
    3.2
  );

  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.9);
  setText(doc, CORES.verdeFloresta);
  doc.text(
    'Formatos: SVG (vetor web) · PDF (impressão) · EPS (PostScript/Corel) · AI (Illustrator) · PNG (4x/6x) · JPG · WebP · ZIP',
    MARGEM_X + 3.8,
    y + 47.2
  );
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    `Modo de fundo inteligente na exportação: "Automático" preserva transparência em SVG/PNG/EPS/AI/WebP, mas aplica ${PALETA_SIGAP.verdeProfundo} automaticamente em PDF/JPG das variantes branca e clara para evitar arquivos invisíveis.`,
    MARGEM_X + 3.8,
    y + 52.2,
    LARGURA_CONTEUDO - 7.6,
    3.2
  );

  // =========================================================================
  // PÁGINA 5 — SEÇÃO 05: APLICAÇÕES EM CONTEXTO (VETOR) & LOGOS DO CAMPUS (PNG)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '05',
    'Aplicações em Contexto & Logos Oficiais do Campus',
    'Exemplos oficiais sobre fundos normativos, barra superior do sistema, cartões de acesso, ofícios e marcas do IFRN.',
    y
  );

  const appW = (LARGURA_CONTEUDO - 4) / 2;
  const appH = 38;

  // App 1: Sobre fundo verde-floresta
  desenharCard(doc, MARGEM_X, y, appW, appH, CORES.verdeFloresta, CORES.verdeFloresta, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.verdeClaro);
  doc.text('SOBRE VERDE HISTÓRICO (#174C36)', MARGEM_X + 4, y + 5.5);
  desenharAssinaturaSigap(doc, {
    x: MARGEM_X + 8,
    y: y + 12.5,
    modo: 'completo',
    variante: 'clara',
    escala: 0.96,
  });

  // App 2: Sobre branco arquitetônico
  const xApp2 = MARGEM_X + appW + 4;
  desenharCard(doc, xApp2, y, appW, appH, CORES.brancoArq, CORES.bordaForte, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSuave);
  doc.text('SOBRE PAPEL CLARO (#F7F5EE)', xApp2 + 4, y + 5.5);
  desenharAssinaturaSigap(doc, {
    x: xApp2 + 8,
    y: y + 12.5,
    modo: 'completo',
    variante: 'padrao',
    escala: 0.96,
  });

  y += appH + 4;

  // App 3: Em cabeçalho de sistema digital
  desenharCard(doc, MARGEM_X, y, appW, appH, CORES.brancoArq, CORES.bordaForte, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSuave);
  doc.text('EM CABEÇALHO DE SISTEMA DIGITAL', MARGEM_X + 4, y + 5.5);
  // Mockup do cabeçalho
  const mCabX = MARGEM_X + 4;
  const mCabY = y + 9.5;
  const mCabW = appW - 8;
  desenharCard(doc, mCabX, mCabY, mCabW, 22, CORES.branco, CORES.borda, 1.8);
  desenharFileteTricolor(doc, mCabY, mCabX, mCabW, 1.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.2);
  setText(doc, CORES.grafite);
  doc.text('IFRN · Centro Histórico', mCabX + 3, mCabY + 10.5);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(5.8);
  setText(doc, CORES.textoSuave);
  doc.text('SEAC · COAPAC · Sala D3', mCabX + 3, mCabY + 14.8);
  // Placa escura à direita
  setFill(doc, CORES.sidebarEscura);
  doc.roundedRect(mCabX + mCabW - 41, mCabY + 4.0, 38.5, 14.5, 1.6, 1.6, 'F');
  desenharAssinaturaSigap(doc, {
    x: mCabX + mCabW - 39,
    y: mCabY + 6.4,
    modo: 'horizontal',
    variante: 'clara',
    escala: 0.72,
    divisorVertical: true,
  });

  // App 4: Em cartão de acesso e login
  desenharCard(doc, xApp2, y, appW, appH, CORES.brancoArq, CORES.bordaForte, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSuave);
  doc.text('EM CARTÃO DE ACESSO E LOGIN', xApp2 + 4, y + 5.5);
  const mLogX = xApp2 + 12;
  const mLogY = y + 8.8;
  const mLogW = appW - 24;
  desenharCard(doc, mLogX, mLogY, mLogW, 25, CORES.branco, CORES.borda, 1.8);
  desenharAssinaturaSigap(doc, {
    x: mLogX + 5,
    y: mLogY + 3.0,
    modo: 'horizontal',
    variante: 'padrao',
    escala: 0.74,
    divisorVertical: true,
  });
  setFill(doc, CORES.fundoSutil);
  doc.roundedRect(mLogX + 5, mLogY + 14.2, mLogW - 10, 3.6, 0.8, 0.8, 'F');
  setFill(doc, CORES.verdeInstitucional);
  doc.roundedRect(mLogX + 5, mLogY + 19.2, mLogW - 10, 3.8, 0.8, 0.8, 'F');

  y += appH + 4;

  // App 5: Em ícone de aplicativo e favicon
  desenharCard(doc, MARGEM_X, y, appW, appH, CORES.brancoArq, CORES.bordaForte, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSuave);
  doc.text('EM ÍCONE DE APLICATIVO E FAVICON', MARGEM_X + 4, y + 5.5);
  // App escuro
  setFill(doc, CORES.fundoAppIcon);
  setDraw(doc, CORES.verdeInstitucional);
  doc.roundedRect(MARGEM_X + 12, y + 11, 20, 20, 4.4, 4.4, 'FD');
  desenharEmblemaSigap(doc, MARGEM_X + 15, y + 14.0, 14, 'clara', false);
  // App claro
  setFill(doc, CORES.brancoArq);
  setDraw(doc, CORES.verdeClaroBorda);
  doc.roundedRect(MARGEM_X + 38, y + 11, 20, 20, 4.4, 4.4, 'FD');
  desenharEmblemaSigap(doc, MARGEM_X + 41, y + 14.0, 14, 'padrao', false);
  // Favicon 16px
  setFill(doc, CORES.branco);
  setDraw(doc, CORES.borda);
  doc.roundedRect(MARGEM_X + 64, y + 15, 11, 11, 2.0, 2.0, 'FD');
  desenharEmblemaSigap(doc, MARGEM_X + 66.5, y + 17.6, 6.0, 'padrao', true);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(5.8);
  setText(doc, CORES.textoSuave);
  doc.text('16 / 32 px', MARGEM_X + 69.5, y + 30.0, { align: 'center' });

  // App 6: Em documento oficial e ofício (preta)
  desenharCard(doc, xApp2, y, appW, appH, CORES.brancoArq, CORES.bordaForte, 2.4);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSuave);
  doc.text('EM DOCUMENTO OFICIAL E OFÍCIO (P&B)', xApp2 + 4, y + 5.5);
  const mOfX = xApp2 + 6;
  const mOfY = y + 9.2;
  const mOfW = appW - 12;
  desenharCard(doc, mOfX, mOfY, mOfW, 24.5, CORES.branco, CORES.bordaForte, 1.5);
  desenharAssinaturaSigap(doc, {
    x: mOfX + 3.5,
    y: mOfY + 2.8,
    modo: 'horizontal',
    variante: 'preta',
    escala: 0.65,
    divisorVertical: true,
  });
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(5.8);
  setText(doc, CORES.pretoOficio);
  doc.text('SIG-0042 · SALA D3', mOfX + mOfW - 3.5, mOfY + 7.5, { align: 'right' });
  setFill(doc, CORES.borda);
  doc.rect(mOfX + 3.5, mOfY + 13.5, mOfW - 7, 1.2, 'F');
  doc.rect(mOfX + 3.5, mOfY + 16.5, mOfW - 18, 1.2, 'F');
  doc.rect(mOfX + 3.5, mOfY + 19.5, mOfW - 12, 1.2, 'F');

  y += appH + 8;

  // Logos Oficiais do Campus (PNGs reais)
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(9.5);
  setText(doc, CORES.verdeFloresta);
  doc.text('Logos Oficiais do IFRN Campus Natal – Centro Histórico (public/assets/logos/)', MARGEM_X, y);
  y += 4.0;

  const wLogoCol = (LARGURA_CONTEUDO - 4) / 2;
  // Colorida (970x255 -> 44 x 11.57)
  desenharCard(doc, MARGEM_X, y, wLogoCol, 34, CORES.branco, CORES.borda, 2.2);
  doc.addImage(`data:image/png;base64,${logoCampusColorB64}`, 'PNG', MARGEM_X + 6, y + 4.5, 48, 12.62);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('logo-campus-color.png · 970 × 255 px', MARGEM_X + 6, y + 23.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.textoSec);
  doc.text('Uso no cabeçalho e tela de login em tema claro.', MARGEM_X + 6, y + 28.0);

  // Negativa (970x255)
  const xLogo2 = MARGEM_X + wLogoCol + 4;
  desenharCard(doc, xLogo2, y, wLogoCol, 34, CORES.sidebarEscura, CORES.sidebarEscura, 2.2);
  doc.addImage(`data:image/png;base64,${logoCampusNegativaB64}`, 'PNG', xLogo2 + 6, y + 4.5, 48, 12.62);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.4);
  setText(doc, CORES.verdeClaro);
  doc.text('logo-campus-negativa.png · 970 × 255 px', xLogo2 + 6, y + 23.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.brancoArq);
  doc.text('Uso no cabeçalho/login escuros e abertura animada.', xLogo2 + 6, y + 28.0);

  y += 37.5;

  // Completa positiva (1538x242 -> 76 x 11.96)
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 28, CORES.branco, CORES.borda, 2.2);
  doc.addImage(`data:image/png;base64,${logoCampusCompletaB64}`, 'PNG', MARGEM_X + 6, y + 4.2, 76, 11.96);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('logo-campus-completa.png (e variante Negat Hor Compl) · 1538 × 242 px', MARGEM_X + 6, y + 20.8);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.0);
  setText(doc, CORES.textoSec);
  doc.text(
    'Assinatura horizontal completa (versão negativa aplicada no rodapé escuro); todas as logos linkam para o portal do campus.',
    MARGEM_X + 6,
    y + 24.8
  );

  // =========================================================================
  // PÁGINA 6 — SEÇÃO 06: PWA & ÍCONE DO APP + ILUSTRAÇÕES 2D/3D & ANIMAÇÃO
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '06',
    'Ícone de Aplicativo (PWA), Ilustrações Patrimoniais 2D/3D e Entrada',
    'Configuração para instalação dedicada e coleção de ilustrações proprietárias do SIGAP.',
    y
  );

  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 56, CORES.branco, CORES.borda, 2.4);

  setFill(doc, CORES.fundoPagina);
  setDraw(doc, CORES.borda);
  doc.roundedRect(MARGEM_X + 4, y + 4, 48, 48, 2.4, 2.4, 'FD');
  doc.addImage(`data:image/png;base64,${pwaIconB64}`, 'PNG', MARGEM_X + 10.5, y + 6.5, 35, 35);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.6);
  setText(doc, CORES.verdeFloresta);
  doc.text(`pwa-192x192.png · ${PWA_SIGAP_CONFIG.themeColor}`, MARGEM_X + 28, y + 46.5, { align: 'center' });
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.4);
  setText(doc, CORES.textoSuave);
  doc.text('Atalho oficial na tela inicial', MARGEM_X + 28, y + 50.0, { align: 'center' });

  const px = MARGEM_X + 56;
  const pw = LARGURA_CONTEUDO - 60;
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.8);
  setText(doc, CORES.grafite);
  doc.text('Especificações Técnicas de Manifest, Ícones e Fluxo PWA', px, y + 8.5);

  const linhasPwa = [
    `• Visual do ícone: squircle em verde profundo ${PWA_SIGAP_CONFIG.themeColor} com borda verde de ação ${PALETA_SIGAP.verdeAcao}, emblema claro no centro e ponto vermelho ${PALETA_SIGAP.vermelhoClaro} no pino.`,
    `• Arquivos em /public/: favicon.svg, pwa-192x192.png (any), pwa-512x512.png (any), pwa-maskable-512x512.png (maskable, full-bleed ${PWA_SIGAP_CONFIG.backgroundColor}) e apple-touch-icon.png (180x180, ${PWA_SIGAP_CONFIG.backgroundColor}).`,
    `• Manifest: short_name: "${PWA_SIGAP_CONFIG.nomeCurto}" · name: "${PWA_SIGAP_CONFIG.nomeCompleto}" · display: "standalone" · theme_color: "${PWA_SIGAP_CONFIG.themeColor}" · background_color: "${PWA_SIGAP_CONFIG.backgroundColor}".`,
    '• UI de instalação: botão "Instalar app" / "Atalho no iPhone" no cabeçalho e menu lateral, modal passo a passo para Safari (iOS/iPadOS) e aviso discreto offline em âmbar.',
  ];
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.4);
  setText(doc, CORES.textoSec);
  let py = y + 13.5;
  for (const lp of linhasPwa) {
    py = textoComQuebra(doc, lp, px, py, pw, 3.4) + 1.5;
  }

  y += 63;

  const blocosPatrimonio = [
    {
      titulo: 'Fachadas e Silhuetas Vetoriais (src/components/FachadasCampus.tsx)',
      itens: [
        'SilhuetaCasaraoIFRN — Traço arquitetônico do Prédio Histórico do campus (frontão, arcos e ritmo de janelas).',
        'SilhuetaRotundaIFRN — Traço da Rotunda Ferroviária das Rocas com arcada e lanternim.',
        'ComposicaoFachadasCampus — Vitrine do Login unindo os dois edifícios via arco e trilho até a Sala D3.',
        'PainelFachadasPatrimonio — Prancha panorâmica institucional exibida em "Sobre o SIGAP".',
        'EmblemaRotundaRadial, IlustracaoFachadaLinear e IlustracaoAcervoRocas — Estudos de geometria radial e patrimônio.',
      ],
    },
    {
      titulo: 'Ilustrações 3D Isométricas e Carregamento (src/components/Ilustracoes3D.tsx)',
      itens: [
        'IlustracaoLogin3D — Caixa da Sala D3, mochila, chave e etiqueta sob o arco da Rotunda.',
        'IlustracaoConceitualSigap3D — Cartão catalográfico e selo em perspectiva para "Sobre o SIGAP".',
        'IlustracaoVazia3D — Caixa aberta sob arco duplo da Rotunda com lupa vermelha para listas vazias.',
        'IndicadorCarregamento — Spinner radial inspirado nos raios da Rotunda com centro verde e ponto vermelho.',
        'EsqueletoObjetos & MarcaGeometricaIFRN — Skeletons de carregamento (--esqueleto-base/brilho) e matriz geométrica.',
      ],
    },
    {
      titulo: 'Animação de Entrada (src/components/AnimacaoEntradaSigap.tsx)',
      itens: [
        'Tela de abertura executada 1 vez por sessão (sessionStorage) apresentando o horizonte do Casarão e da Rotunda, trilho horizontal, emblema claro animado, conceito "Entre Trilhos e Memórias", logo negativa do campus e botão "Pular apresentação".',
        'Respeita integralmente prefers-reduced-motion para usuários com sensibilidade a movimento.',
      ],
    },
  ];

  blocosPatrimonio.forEach((b) => {
    const alturaEst = 11 + b.itens.length * 8.4;
    desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, alturaEst, CORES.branco, CORES.borda, 2.2);
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.4);
    setText(doc, CORES.verdeFloresta);
    doc.text(b.titulo, MARGEM_X + 3.8, y + 5.6);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.3);
    setText(doc, CORES.textoSec);
    let iy = y + 10.2;
    for (const item of b.itens) {
      iy = textoComQuebra(doc, `• ${item}`, MARGEM_X + 3.8, iy, LARGURA_CONTEUDO - 7.6, 3.3) + 1.4;
    }
    y += alturaEst + 4.0;
  });

  // =========================================================================
  // PÁGINA 7 — SEÇÃO 07 (ARQUITETURA UI/UX & ACESSIBILIDADE) + SEÇÃO 08 (BOAS PRÁTICAS vs EVITAR)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '07',
    'Arquitetura de Layout, Geometria, Motion e Acessibilidade',
    'Tokens espaciais, sombras, curva de transição, responsividade mobile-first e requisitos de acessibilidade.',
    y
  );

  // Tokens de Geometria, Sombras e Motion
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 25.5, CORES.verdeSuave, CORES.verdeClaroBorda, 2.0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.0);
  setText(doc, CORES.verdeFloresta);
  doc.text('RAIOS DE BORDA, MOTION, SOMBRAS & ACESSIBILIDADE', MARGEM_X + 3.8, y + 5.2);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(6.4);
  setText(doc, CORES.grafite);
  doc.text(
    'Raios: --raio-xl: 12px · --raio-lg: 10px · --raio-md: 8px · --raio-sm: 6px  |  Motion: cubic-bezier(0.16, 1, 0.3, 1)',
    MARGEM_X + 3.8,
    y + 10.0
  );
  doc.text(
    'Sombras: --sombra-cartao (cards) · --sombra-elevada (menus) · --sombra-modal (modais)  |  Container Query: palco',
    MARGEM_X + 3.8,
    y + 14.0
  );
  textoComQuebra(
    doc,
    'Acessibilidade: :focus-visible 2.5px solid #2E8B3C · Gaveta mobile <= 860px · Modais com foco preso e Esc · Prevenção de flash (/theme-init.js)',
    MARGEM_X + 3.8,
    y + 18.0,
    LARGURA_CONTEUDO - 7.6,
    3.2
  );
  y += 28.5;

  const blocosUi = [
    {
      titulo: 'Shell Global (Barra Lateral + Cabeçalho + Rodapé)',
      desc: 'Menu lateral recolhível à esquerda (74 px recolhido / 268 px aberto) sempre em verde profundo #102C22, virando gaveta no mobile (<= 860 px), com alternador de tema Claro/Escuro e atalho para o PDF da Identidade Visual. Cabeçalho com filete tricolor (78%/12%/10%), logo do campus clicável, botão PWA, sino administrativo em tempo real (contador vermelho #C52B40 + selo +60d) e placa escura com LogoSigap horizontal clara. Rodapé escuro com 4 colunas, logo negativa completa e créditos (Victor Batista e Erick Santana · Apache-2.0).',
    },
    {
      titulo: 'Painel Principal de Objetos (Formulário 4 Etapas + Catálogo em 2 Colunas)',
      desc: 'Faixa hero em verde profundo/histórico ("SEAC · COAPAC · sala D3 · Entre Trilhos e Memórias") com contadores de situação. No desktop, formulário à esquerda em 4 etapas numeradas (01. Identificação, 02. Características, 03. Localização e data, 04. Registro e situação). À direita, cards de objetos em grade de 2 colunas amplas (3 em telas maiores), destacando nome em Manrope Semibold, código SIG-XXXX em JetBrains Mono, metadados agrupados em Inter (local, data, turno), miniatura de foto apenas quando existir imagem (com lightbox) e selos semânticos (âmbar = Aguardando dono; verde = Devolvido). Barra de ferramentas flexível em até 2 linhas com exportação em 7 formatos.',
    },
    {
      titulo: 'Acervo Público (/acervo), Telas Operacionais e Exportação Documental',
      desc: 'A rota pública /acervo segue integralmente o mesmo Design System: cabeçalho institucional, hero verde profundo, tipografia oficial em 8 níveis (Manrope, Inter e JetBrains Mono), grade responsiva de cartões sem expor dados pessoais, 3 passos de retirada na Sala D3 e modal acessível "É meu". Inclui ainda Tela de Login em 2 colunas, Painel Administrativo, Minha Conta simétrica, páginas LGPD (/privacidade, /termos, /titular) e modais acessíveis renderizados via Portal.',
    },
  ];

  blocosUi.forEach((b) => {
    const linhas = doc.splitTextToSize(b.desc, LARGURA_CONTEUDO - 7.6) as string[];
    const h = 10.2 + linhas.length * 3.3;
    desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, h, CORES.branco, CORES.borda, 2.2);
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.2);
    setText(doc, CORES.verdeFloresta);
    doc.text(b.titulo, MARGEM_X + 3.8, y + 5.4);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.2);
    setText(doc, CORES.textoSec);
    doc.text(linhas, MARGEM_X + 3.8, y + 9.8);
    y += h + 3.0;
  });

  y += 3.5;

  // SEÇÃO 08 — BOAS PRÁTICAS vs O QUE EVITAR
  y = desenharTituloSecao(
    doc,
    '08',
    'Boas Práticas e Regras de Ouro — O que FAZER vs. O que EVITAR',
    'Diretrizes normativas obrigatórias para preservar legibilidade, contraste institucional e integridade da marca.',
    y
  );

  const comparativoRegras = [
    {
      fazerTitulo: 'FAZER: Fundo limpo e contraste direto',
      fazerDesc: 'Aplicar versão padrão sobre #F7F5EE/#FFFFFF e versão clara/branca sobre #102C22/#174C36.',
      evitarTitulo: 'EVITAR: Marcas d’água atrás de conteúdo',
      evitarDesc: 'Nunca dispersar silhuetas das fachadas ou o símbolo do SIGAP sob tabelas, formulários ou textos.',
    },
    {
      fazerTitulo: 'FAZER: Preservar proporção e micro-símbolo',
      fazerDesc: 'Usar versão completa a partir de 64 px, versão simplificada em 16–32 px e respeitar zona de respiro 1x.',
      evitarTitulo: 'EVITAR: Distorcer, rotacionar ou sombrear',
      evitarDesc: 'Jamais esticar o emblema, aplicar sombras pesadas ou misturar verdes fora da paleta normativa.',
    },
    {
      fazerTitulo: 'FAZER: Busca larga e semântica clara',
      fazerDesc: 'Permitir quebra em até 2 linhas na barra de filtros, usar âmbar/verde para status e omitir caixa de foto vazia.',
      evitarTitulo: 'EVITAR: Placeholders vazios e telemetria',
      evitarDesc: 'Não exibir caixas "sem foto" artificiais em cards nem logs técnicos ou diagnósticos na interface.',
    },
  ];

  const rw = (LARGURA_CONTEUDO - 4) / 2;
  const rh = 20.5;
  comparativoRegras.forEach((par, idx) => {
    const ry = y + idx * (rh + 2.6);

    // Coluna esquerda: FAZER
    desenharCard(doc, MARGEM_X, ry, rw, rh, CORES.verdeSuave, CORES.verdeClaroBorda, 2.0);
    setFill(doc, CORES.verdeEsmeralda);
    doc.rect(MARGEM_X, ry + 2.5, 1.3, rh - 5, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.6);
    setText(doc, CORES.verdeFloresta);
    doc.text(par.fazerTitulo, MARGEM_X + 3.8, ry + 5.8);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.0);
    setText(doc, CORES.grafite);
    textoComQuebra(doc, par.fazerDesc, MARGEM_X + 3.8, ry + 10.0, rw - 6.6, 3.2);

    // Coluna direita: EVITAR
    const xEv = MARGEM_X + rw + 4;
    desenharCard(doc, xEv, ry, rw, rh, CORES.vermelhoSuave, CORES.vermelhoBorda, 2.0);
    setFill(doc, CORES.vermelho);
    doc.rect(xEv, ry + 2.5, 1.3, rh - 5, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.6);
    setText(doc, CORES.vermelhoTexto);
    doc.text(par.evitarTitulo, xEv + 3.8, ry + 5.8);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.0);
    setText(doc, CORES.grafite);
    textoComQuebra(doc, par.evitarDesc, xEv + 3.8, ry + 10.0, rw - 6.6, 3.2);
  });

  // =========================================================================
  // PÁGINA 8 — SEÇÃO 09: APLICAÇÕES DIGITAIS — PERFIL DO INSTAGRAM
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '09',
    'Aplicações Digitais — Perfil do Instagram',
    'Variante derivada (logo-instagram · Versão para perfil de Instagram) em 1080 × 1080 px (1:1) para avatar circular.',
    y
  );

  // Linha 1: Arte final (principal + contraste) | Recorte circular + Miniaturas
  const hInstaRow1 = 68;
  desenharCard(doc, MARGEM_X, y, larguraMeia, hInstaRow1, CORES.brancoArq, CORES.bordaForte, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Versão para perfil de Instagram (Arte Final 1:1)', MARGEM_X + 3.5, y + 5.6);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(5.9);
  setText(doc, CORES.textoSuave);
  doc.text('ID: logo-instagram · Emblema isolado sem guias técnicas', MARGEM_X + 3.5, y + 10.0);

  // Arte Principal (#102C22)
  const sqSize = 29;
  const xSq1 = MARGEM_X + 10;
  const ySq = y + 14.5;
  desenharAvatarInstagramPdf(doc, xSq1, ySq, sqSize, 'clara', 'quadrado');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.1);
  setText(doc, CORES.grafite);
  doc.text('Aplicação Principal', xSq1 + sqSize / 2, ySq + sqSize + 4.4, { align: 'center' });
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(5.9);
  setText(doc, CORES.verdeFloresta);
  doc.text(`${LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal} · 1080×1080`, xSq1 + sqSize / 2, ySq + sqSize + 8.0, {
    align: 'center',
  });

  // Arte Contraste Claro (#FFFFFF)
  const xSq2 = xSq1 + sqSize + 11;
  desenharAvatarInstagramPdf(doc, xSq2, ySq, sqSize, 'padrao', 'quadrado');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.1);
  setText(doc, CORES.grafite);
  doc.text('Contraste Claro', xSq2 + sqSize / 2, ySq + sqSize + 4.4, { align: 'center' });
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(5.9);
  setText(doc, CORES.verdeFloresta);
  doc.text(`${LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro} · 1080×1080`, xSq2 + sqSize / 2, ySq + sqSize + 8.0, {
    align: 'center',
  });

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.7);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    'Aplicação derivada da identidade SIGAP: não substitui a assinatura horizontal/vertical institucional.',
    MARGEM_X + 3.5,
    y + 59.5,
    larguraMeia - 7,
    3.1
  );

  // Painel Direito Row 1: Recorte Circular + Miniaturas
  const xInstR1 = MARGEM_X + larguraMeia + 4;
  desenharCard(doc, xInstR1, y, larguraMeia, hInstaRow1, CORES.branco, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Recorte Circular & Miniaturas de Avatar', xInstR1 + 3.5, y + 5.6);

  // Simulação de cabeçalho de perfil do Instagram
  const mockX = xInstR1 + 3.5;
  const mockY = y + 9.2;
  const mockW = larguraMeia - 7;
  desenharCard(doc, mockX, mockY, mockW, 21, CORES.fundoPagina, CORES.borda, 1.8);
  desenharAvatarInstagramPdf(doc, mockX + 3.5, mockY + 2.5, 16, 'clara', 'circular');
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.3);
  setText(doc, CORES.verdeAcao);
  doc.text('@sigap.ifrn', mockX + 22.5, mockY + 7.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.6);
  setText(doc, CORES.grafite);
  doc.text('SIGAP · Achados & Perdidos', mockX + 22.5, mockY + 11.8);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.2);
  setText(doc, CORES.textoSec);
  doc.text('IFRN Campus Natal – Centro Histórico · Sala D3', mockX + 22.5, mockY + 16.0);

  // Miniaturas em tamanho reduzido
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(6.8);
  setText(doc, CORES.textoSuave);
  doc.text('SIMULAÇÃO EM TAMANHOS REDUZIDOS (AVATAR CIRCULAR)', xInstR1 + 3.5, y + 36.2);

  const miniaturas = [
    { rotulo: '150 px', papel: 'Perfil', diam: 14.5 },
    { rotulo: '64 px', papel: 'Destaque', diam: 10.5 },
    { rotulo: '44 px', papel: 'Story', diam: 7.8 },
    { rotulo: '32 px', papel: 'Feed/DM', diam: 5.8 },
  ];
  const baseLinhaMinY = y + 54.5;
  miniaturas.forEach((m, idx) => {
    const cxMin = xInstR1 + 14 + idx * 20;
    const bxMin = cxMin - m.diam / 2;
    const byMin = baseLinhaMinY - m.diam;
    desenharAvatarInstagramPdf(doc, bxMin, byMin, m.diam, 'clara', 'circular');
    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.0);
    setText(doc, CORES.grafite);
    doc.text(m.rotulo, cxMin, baseLinhaMinY + 4.2, { align: 'center' });
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(5.5);
    setText(doc, CORES.textoSuave);
    doc.text(m.papel, cxMin, baseLinhaMinY + 7.6, { align: 'center' });
  });

  y += hInstaRow1 + 4;

  // Linha 2: Dimensões & Área de Segurança | Paleta Oficial & Formatos de Exportação
  const hInstaRow2 = 76;
  desenharCard(doc, MARGEM_X, y, larguraMeia, hInstaRow2, CORES.brancoArq, CORES.bordaForte, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Dimensões & Área de Segurança Circular (80%)', MARGEM_X + 3.5, y + 5.6);

  // Diagrama técnico 46×46 mm
  const dSize = 46;
  const dx = MARGEM_X + 3.5;
  const dy = y + 10.2;
  desenharAvatarInstagramPdf(doc, dx, dy, dSize, 'clara', 'quadrado');

  const dcx = dx + dSize / 2;
  const dcy = dy + dSize / 2;

  // Eixos centrais pontilhados (areia)
  setDraw(doc, CORES.areiaArq);
  doc.setLineDashPattern([1.0, 1.0], 0);
  doc.setLineWidth(0.18);
  doc.line(dcx, dy, dcx, dy + dSize);
  doc.line(dx, dcy, dx + dSize, dcy);

  // Círculo de recorte Instagram (100%)
  doc.setLineDashPattern([], 0);
  doc.setLineWidth(0.26);
  doc.circle(dcx, dcy, dSize * 0.495, 'S');

  // Círculo de área segura (80% = Ø 864 px)
  setDraw(doc, [...PALETA_SIGAP_RGB.verdeDestaqueEscuro]);
  doc.setLineDashPattern([1.6, 1.1], 0);
  doc.setLineWidth(0.42);
  doc.circle(dcx, dcy, dSize * 0.4, 'S');
  doc.setLineDashPattern([], 0);

  // Especificações numéricas à direita do diagrama
  const sx = dx + dSize + 3.5;
  const sw = larguraMeia - dSize - 10.5;
  const specsInsta = [
    { k: 'Dimensão', v: '1080 × 1080 px (1:1)' },
    { k: 'Recorte circular', v: 'Ø 1080 px (100%)' },
    { k: 'Área segura (verde)', v: 'Ø 864 px (80% · r=432)' },
    { k: 'Emblema central', v: '575 × 639 px (77,1%)' },
  ];
  specsInsta.forEach((sp, idx) => {
    const sy = dy + idx * 11.4;
    desenharCard(doc, sx, sy, sw, 9.8, CORES.branco, CORES.borda, 1.4);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(5.7);
    setText(doc, CORES.textoSuave);
    doc.text(sp.k, sx + 2.2, sy + 3.8);
    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.2);
    setText(doc, CORES.verdeFloresta);
    doc.text(sp.v, sx + 2.2, sy + 7.8);
  });

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.6);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    'Orientação técnica: o círculo tracejado indica a margem segura no manual e não é exportado no arquivo final.',
    MARGEM_X + 3.5,
    y + 62.5,
    larguraMeia - 7,
    3.1
  );

  // Painel Direito Row 2: Paleta Oficial + Formatos Exportáveis
  desenharCard(doc, xInstR1, y, larguraMeia, hInstaRow2, CORES.branco, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.4);
  setText(doc, CORES.verdeFloresta);
  doc.text('Cores Utilizadas & Formatos de Exportação', xInstR1 + 3.5, y + 5.6);

  const coresInsta = [
    { nome: 'Verde profundo', hex: PALETA_SIGAP.verdeProfundo, papel: 'Fundo principal e contraste claro' },
    { nome: 'Verde histórico', hex: PALETA_SIGAP.verdeHistorico, papel: 'Estrutura do emblema (fundo claro)' },
    { nome: 'Verde de ação', hex: PALETA_SIGAP.verdeAcao, papel: 'Pino e módulo ativo da coroa' },
    { nome: 'Branco', hex: PALETA_SIGAP.branco, papel: 'Emblema principal e fundo contraste' },
    { nome: 'Areia', hex: PALETA_SIGAP.areiaArquitetonica, papel: 'Apoio institucional da paleta' },
  ];

  coresInsta.forEach((c, idx) => {
    const cy = y + 9.5 + idx * 8.6;
    setFill(doc, hexParaRgb(c.hex));
    setDraw(doc, CORES.bordaForte);
    doc.setLineWidth(0.22);
    doc.roundedRect(xInstR1 + 3.5, cy, 8.5, 6.2, 1.0, 1.0, 'FD');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(6.6);
    setText(doc, CORES.grafite);
    doc.text(`${c.nome} (${c.hex})`, xInstR1 + 14.0, cy + 2.8);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(5.9);
    setText(doc, CORES.textoSuave);
    doc.text(c.papel, xInstR1 + 14.0, cy + 5.7);
  });

  desenharCard(doc, xInstR1 + 3.5, y + 53.5, larguraMeia - 7, 19.0, CORES.verdeSuave, CORES.verdeClaroBorda, 1.6);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(6.8);
  setText(doc, CORES.verdeFloresta);
  doc.text('Exportação Integrada (Central de Downloads & Kit ZIP)', xInstR1 + 6.0, y + 58.2);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(5.9);
  setText(doc, CORES.grafite);
  doc.text('PNG: 1080 × 1080 px (pronto para upload no Instagram)', xInstR1 + 6.0, y + 62.6);
  doc.text('SVG: vetorial puro 1080 × 1080 (sem fontes externas)', xInstR1 + 6.0, y + 66.5);
  doc.text('Arquivos: sigap-logo-instagram-clara / -padrao (.png/.svg/.zip)', xInstR1 + 6.0, y + 70.4);

  y += hInstaRow2 + 4;

  // Linha 3: Orientações de Uso vs Restrições de Aplicação
  const hInstaRegra = 34;
  desenharCard(doc, MARGEM_X, y, larguraMeia, hInstaRegra, CORES.verdeSuave, CORES.verdeClaroBorda, 2.0);
  setFill(doc, CORES.verdeEsmeralda);
  doc.rect(MARGEM_X, y + 2.5, 1.3, hInstaRegra - 5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.8);
  setText(doc, CORES.verdeFloresta);
  doc.text('FAZER — Orientações de Uso', MARGEM_X + 3.8, y + 6.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.grafite);
  textoComQuebra(
    doc,
    '• Publicar o arquivo 1080 × 1080 px sem aplicar zoom manual.\n• Priorizar a aplicação principal (#102C22) para destaque nos modos claro e escuro.\n• Usar a versão de contraste (#FFFFFF) apenas quando fundo claro for exigido.',
    MARGEM_X + 3.8,
    y + 10.6,
    larguraMeia - 7.0,
    3.5
  );

  desenharCard(doc, xInstR1, y, larguraMeia, hInstaRegra, CORES.vermelhoSuave, CORES.vermelhoBorda, 2.0);
  setFill(doc, CORES.vermelho);
  doc.rect(xInstR1, y + 2.5, 1.3, hInstaRegra - 5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.8);
  setText(doc, CORES.vermelhoTexto);
  doc.text('EVITAR — Restrições de Aplicação', xInstR1 + 3.8, y + 6.0);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.9);
  setText(doc, CORES.grafite);
  textoComQuebra(
    doc,
    '• Não substituir a assinatura horizontal/vertical oficial em ofícios ou cabeçalhos.\n• Não inserir textos pequenos, bordas circulares, sombras ou mascotes.\n• Não ultrapassar a área segura de 80% (Ø 864 px) nem alterar cores oficiais.',
    xInstR1 + 3.8,
    y + 10.6,
    larguraMeia - 7.0,
    3.5
  );

  y += hInstaRegra + 4;

  // Nota de preservação normativa
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 21, CORES.fundoPagina, CORES.borda, 2.0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.6);
  setText(doc, CORES.verdeFloresta);
  doc.text('Governança e Preservação das Versões Oficiais', MARGEM_X + 3.8, y + 5.8);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.0);
  setText(doc, CORES.textoSec);
  textoComQuebra(
    doc,
    'A Versão para perfil de Instagram integra o sistema vetorial único do SIGAP como aplicação derivada para redes sociais. Todas as 8 versões oficiais anteriores (01 a 08), o ícone de aplicativo PWA, cabeçalhos, etiquetas e relatórios permanecem inalterados.',
    MARGEM_X + 3.8,
    y + 10.6,
    LARGURA_CONTEUDO - 7.6,
    3.4
  );

  // =========================================================================
  // RODAPÉ EM TODAS AS PÁGINAS
  // =========================================================================
  const totalPaginas = doc.getNumberOfPages();
  for (let p = 1; p <= totalPaginas; p += 1) {
    doc.setPage(p);
    const yRodape = ALTURA_PAGINA - 8.5;
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.22);
    doc.line(MARGEM_X, yRodape - 3.2, LARGURA_PAGINA - MARGEM_X, yRodape - 3.2);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.2);
    setText(doc, CORES.textoSuave);
    doc.text(
      `SIGAP v${VERSAO_IDENTIDADE_VISUAL} · ${CONCEITO_MARCA_SIGAP} — Patrimônio das Rocas · IFRN Campus Natal – Centro Histórico`,
      MARGEM_X,
      yRodape
    );

    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(7.2);
    setText(doc, CORES.verdeFloresta);
    doc.text(`Página ${p} de ${totalPaginas}`, LARGURA_PAGINA - MARGEM_X, yRodape, {
      align: 'right',
    });
  }

  const arrayBuffer = doc.output('arraybuffer');
  fs.writeFileSync(ARQUIVO_SAIDA, Buffer.from(arrayBuffer));
  console.log(`PDF gerado com sucesso: ${ARQUIVO_SAIDA} (${totalPaginas} páginas)`);
}

gerarPdfIdentidadeVisual();
