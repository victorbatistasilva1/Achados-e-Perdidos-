import fs from 'node:fs';
import path from 'node:path';
import { jsPDF } from 'jspdf';
import {
  EMBLEMA_ALTURA,
  EMBLEMA_LARGURA,
  type VarianteLogoSigap,
  obterCamadasEmblemaSigap,
} from '../src/config/marcaSigapVetores.ts';
import { analisarPathSvg, type SegmentoVetorial } from '../src/utils/exportLogoSigap.ts';

const ARQUIVO_SAIDA = path.resolve(
  process.cwd(),
  'public/SIGAP-Identidade-Visual-v3.17.0.pdf'
);

const LARGURA_PAGINA = 210;
const ALTURA_PAGINA = 297;
const MARGEM_X = 14;
const LARGURA_CONTEUDO = LARGURA_PAGINA - MARGEM_X * 2; // 182mm

type RGB = [number, number, number];

const CORES = {
  verdeFloresta: [7, 82, 52] as RGB,
  verdeInstitucional: [8, 123, 73] as RGB,
  verdeEsmeralda: [21, 153, 87] as RGB,
  verdeClaro: [213, 233, 220] as RGB,
  verdeSuave: [237, 246, 240] as RGB,
  verdeClaroBorda: [183, 220, 197] as RGB,
  brancoArq: [245, 245, 239] as RGB,
  vermelho: [197, 43, 64] as RGB,
  vermelhoSuave: [254, 242, 243] as RGB,
  vermelhoBorda: [254, 205, 211] as RGB,
  vermelhoTexto: [176, 32, 52] as RGB,
  azulPatrimonio: [44, 105, 154] as RGB,
  azulSuave: [238, 245, 250] as RGB,
  ambar: [217, 119, 6] as RGB,
  ambarSuave: [255, 251, 235] as RGB,
  ambarBorda: [253, 230, 138] as RGB,
  ambarTexto: [180, 83, 9] as RGB,
  grafite: [30, 41, 59] as RGB,
  textoSec: [71, 85, 105] as RGB,
  textoSuave: [100, 116, 139] as RGB,
  fundoPagina: [244, 246, 245] as RGB,
  fundoSutil: [234, 239, 236] as RGB,
  borda: [219, 226, 222] as RGB,
  bordaForte: [191, 201, 196] as RGB,
  sidebarEscura: [23, 32, 28] as RGB,
  fundoAppIcon: [8, 82, 51] as RGB,
  branco: [255, 255, 255] as RGB,
  escuroFundo: [11, 16, 14] as RGB,
  escuroCard: [18, 26, 22] as RGB,
};

function hexParaRgb(hex: string): RGB {
  const limpo = hex.replace('#', '');
  const n = Number.parseInt(limpo, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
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

function setFill(doc: jsPDF, rgb: RGB) {
  doc.setFillColor(rgb[0], rgb[1], rgb[2]);
}

function setDraw(doc: jsPDF, rgb: RGB) {
  doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
}

function setText(doc: jsPDF, rgb: RGB) {
  doc.setTextColor(rgb[0], rgb[1], rgb[2]);
}

function desenharFileteSuperior(doc: jsPDF, y = 0) {
  setFill(doc, CORES.verdeFloresta);
  doc.rect(0, y, LARGURA_PAGINA * 0.82, 1.5, 'F');
  setFill(doc, CORES.vermelho);
  doc.rect(LARGURA_PAGINA * 0.82, y, LARGURA_PAGINA * 0.18, 1.5, 'F');
}

function desenharCabecalhoInterno(doc: jsPDF) {
  desenharFileteSuperior(doc, 0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.2);
  setText(doc, CORES.verdeFloresta);
  doc.text('SIGAP — Identidade Visual & Design System (v3.17.0)', MARGEM_X, 9.5);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.8);
  setText(doc, CORES.textoSuave);
  doc.text('IFRN Campus Natal – Centro Histórico · Sala D3', LARGURA_PAGINA - MARGEM_X, 9.5, {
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
  doc.roundedRect(MARGEM_X, y, 7.5, 5.6, 1.4, 1.4, 'F');
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(8);
  setText(doc, CORES.branco);
  doc.text(numero, MARGEM_X + 3.75, y + 3.9, { align: 'center' });

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(12);
  setText(doc, CORES.grafite);
  doc.text(titulo, MARGEM_X + 10, y + 4.3);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(8.3);
  setText(doc, CORES.textoSec);
  doc.text(subtitulo, MARGEM_X, y + 9.2);

  return y + 12.5;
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
    title: 'SIGAP — Identidade Visual & Design System (v3.17.0)',
    subject:
      'Guia Completo da Identidade Visual do SIGAP — Entre Trilhos e Memórias | IFRN Campus Natal – Centro Histórico',
    author: 'SIGAP · IFRN Campus Natal – Centro Histórico (SEAC / COAPAC)',
    keywords: 'SIGAP, IFRN, Identidade Visual, Design System, Achados e Perdidos, Rocas',
    creator: 'SIGAP Design System Documentation Generator v3.17.0',
  });

  const logoCampusNegativaB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/assets/logos/logo-campus-negativa.png'))
    .toString('base64');
  const pwaIconB64 = fs
    .readFileSync(path.resolve(process.cwd(), 'public/pwa-192x192.png'))
    .toString('base64');

  // =========================================================================
  // PÁGINA 1 — CAPA INSTITUCIONAL + SEÇÃO 1 + SEÇÃO 2 (PARTE 1: NÚCLEO)
  // =========================================================================
  setFill(doc, CORES.verdeFloresta);
  doc.rect(0, 0, LARGURA_PAGINA, 56, 'F');
  setFill(doc, [11, 66, 43]);
  doc.rect(128, 0, LARGURA_PAGINA - 128, 56, 'F');
  desenharFileteSuperior(doc, 0);
  setFill(doc, CORES.vermelho);
  doc.rect(0, 56, LARGURA_PAGINA, 1.4, 'F');

  // Emblema oficial claro dentro de placa sutil
  setFill(doc, [12, 92, 59]);
  setDraw(doc, [52, 211, 153]);
  doc.setLineWidth(0.3);
  doc.roundedRect(MARGEM_X, 9.5, 34, 34, 3.5, 3.5, 'FD');
  desenharEmblemaSigap(doc, MARGEM_X + 3.8, 13.6, 26.4, 'clara', false);

  // Títulos da capa
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(7.6);
  setText(doc, [110, 231, 183]);
  doc.text('MANUAL DE IDENTIDADE VISUAL & DESIGN SYSTEM · v3.17.0', MARGEM_X + 39, 14.5);

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(20);
  setText(doc, CORES.branco);
  doc.text('SIGAP', MARGEM_X + 39, 23.2);

  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(10.6);
  setText(doc, CORES.brancoArq);
  doc.text('Sistema de Gestão de Achados & Perdidos', MARGEM_X + 39, 29.3);

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(8.5);
  setText(doc, CORES.verdeClaro);
  doc.text('Conceito: "Entre Trilhos e Memórias — Patrimônio das Rocas"', MARGEM_X + 39, 35.6);
  doc.text('Lema: Encontre · Identifique · Recupere · Sala D3', MARGEM_X + 39, 41.0);

  // Logo negativa oficial do campus no canto direito do banner
  doc.addImage(
    `data:image/png;base64,${logoCampusNegativaB64}`,
    'PNG',
    LARGURA_PAGINA - MARGEM_X - 42,
    37.5,
    42,
    11.04
  );

  let y = 64;

  // SEÇÃO 1
  y = desenharTituloSecao(
    doc,
    '01',
    'Conceito, Propósito e Dados Institucionais',
    'Referências arquitetônicas, culturais e parâmetros operacionais do sistema no Campus Natal – Centro Histórico.',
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

  const larguraMeia = (LARGURA_CONTEUDO - 4) / 2;
  cardsConceito.forEach((c, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cx = MARGEM_X + col * (larguraMeia + 4);
    const cy = y + row * 19.5;
    desenharCard(doc, cx, cy, larguraMeia, 17.5, CORES.branco, CORES.borda, 2.2);
    setFill(doc, c.borda);
    doc.rect(cx, cy + 2.5, 1.3, 12.5, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.8);
    setText(doc, CORES.grafite);
    doc.text(c.titulo, cx + 4.2, cy + 5.8);
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.6);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, c.desc, cx + 4.2, cy + 10.0, larguraMeia - 7, 3.4);
  });

  y += 40.5;

  // Bloco institucional compacto
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 16.5, CORES.fundoPagina, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8);
  setText(doc, CORES.verdeFloresta);
  doc.text('DADOS INSTITUCIONAIS E ATENDIMENTO', MARGEM_X + 4, y + 5.2);
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.7);
  setText(doc, CORES.grafite);
  doc.text(
    'Instituição: IFRN Campus Natal – Centro Histórico  ·  Setores: SEAC e COAPAC  ·  Atendimento: Sala D3 (Seg–Sex, 07h30–21h00)',
    MARGEM_X + 4,
    y + 9.8
  );
  setText(doc, CORES.textoSec);
  doc.text(
    'Endereço: R. das Donzelas, 135 - Rocas, Natal - RN, 59012-190  ·  Assinatura curta: Achados & Perdidos · Sala D3',
    MARGEM_X + 4,
    y + 14.0
  );

  y += 22.5;

  // SEÇÃO 2 (PARTE 1)
  y = desenharTituloSecao(
    doc,
    '02',
    'Paleta Cromática — Proporção e Núcleo Normativo',
    'Regra estrutural: 60% Canvas Neutro SUAP · 30% Superfícies & Bordas · 10% Verde SUAP & Carmim IFRN.',
    y
  );

  // Barra de proporção 60 / 30 / 10
  const barraY = y;
  const w60 = LARGURA_CONTEUDO * 0.6;
  const w30 = LARGURA_CONTEUDO * 0.3;
  const w10g = LARGURA_CONTEUDO * 0.07;
  const w10r = LARGURA_CONTEUDO * 0.03;

  setFill(doc, CORES.fundoPagina);
  setDraw(doc, CORES.bordaForte);
  doc.setLineWidth(0.2);
  doc.rect(MARGEM_X, barraY, w60, 5.5, 'FD');
  setFill(doc, CORES.fundoSutil);
  doc.rect(MARGEM_X + w60, barraY, w30, 5.5, 'FD');
  setFill(doc, CORES.verdeInstitucional);
  doc.rect(MARGEM_X + w60 + w30, barraY, w10g, 5.5, 'F');
  setFill(doc, CORES.vermelho);
  doc.rect(MARGEM_X + w60 + w30 + w10g, barraY, w10r, 5.5, 'F');

  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.8);
  setText(doc, CORES.grafite);
  doc.text('60% Canvas Neutro (#F4F6F5)', MARGEM_X + 2.5, barraY + 3.8);
  doc.text('30% Superfícies & Bordas', MARGEM_X + w60 + 2.5, barraY + 3.8);
  setText(doc, CORES.branco);
  doc.text('10%', MARGEM_X + w60 + w30 + 2, barraY + 3.8);

  y += 9;

  // Grade 3x3 de cores do núcleo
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
      nome: 'Verde-floresta',
      token: '--verde-floresta',
      hexClaro: '#075234',
      papel: 'Estrutura principal, hero e fundos escuros',
      rgb: [7, 82, 52],
    },
    {
      nome: 'Verde institucional',
      token: '--verde-institucional',
      hexClaro: '#087B49',
      hexEscuro: '#159957',
      papel: 'Cor primária, botões e versão monocromática',
      rgb: [8, 123, 73],
    },
    {
      nome: 'Verde-esmeralda',
      token: '--verde-esmeralda',
      hexClaro: '#159957',
      hexEscuro: '#22C55E',
      papel: 'Pino da marca, acento e status Devolvido',
      rgb: [21, 153, 87],
    },
    {
      nome: 'Verde-claro',
      token: '--verde-claro-marca',
      hexClaro: '#D5E9DC',
      papel: 'Superfícies suaves e variante clara da marca',
      rgb: [213, 233, 220],
      bordaEscura: true,
    },
    {
      nome: 'Branco arquitetônico',
      token: '--branco-arquitetonico',
      hexClaro: '#F5F5EF',
      papel: 'Pranchas expositivas e fachada clara',
      rgb: [245, 245, 239],
      bordaEscura: true,
    },
    {
      nome: 'Vermelho institucional',
      token: '--vermelho-institucional',
      hexClaro: '#C52B40',
      hexEscuro: '#F87171',
      papel: 'Centro do pino, filete IFRN, erros e sino',
      rgb: [197, 43, 64],
    },
    {
      nome: 'Azul Patrimonial',
      token: '--azul-patrimonio',
      hexClaro: '#2C699A',
      hexEscuro: '#5AA3DB',
      papel: 'Informação (--cor-info) e estudos visuais',
      rgb: [44, 105, 154],
    },
    {
      nome: 'Grafite Tipográfico',
      token: '--grafite-tipografico',
      hexClaro: '#1E293B',
      hexEscuro: '#EEF2F6',
      papel: 'Texto principal e contraste editorial',
      rgb: [30, 41, 59],
    },
    {
      nome: 'Verde App Ícone (PWA)',
      token: 'background_color',
      hexClaro: '#085233',
      papel: 'Fundo sólido do ícone na tela inicial',
      rgb: [8, 82, 51],
    },
  ];

  const colW = (LARGURA_CONTEUDO - 6) / 3;
  const cardH = 26.5;
  swatchesNucleo.forEach((sw, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const sx = MARGEM_X + col * (colW + 3);
    const sy = y + row * (cardH + 2.8);

    desenharCard(doc, sx, sy, colW, cardH, CORES.branco, CORES.borda, 2.0);
    setFill(doc, sw.rgb);
    setDraw(doc, sw.bordaEscura ? CORES.bordaForte : sw.rgb);
    doc.setLineWidth(0.25);
    doc.roundedRect(sx + 2.5, sy + 2.5, colW - 5, 7.2, 1.2, 1.2, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.0);
    setText(doc, CORES.grafite);
    doc.text(sw.nome, sx + 2.5, sy + 13.4);

    doc.setFont('sigap-mono', 'bold');
    doc.setFontSize(6.9);
    setText(doc, CORES.verdeFloresta);
    const hexLabel = sw.hexEscuro ? `${sw.hexClaro} · Esc: ${sw.hexEscuro}` : sw.hexClaro;
    doc.text(hexLabel, sx + 2.5, sy + 17.0);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.2);
    setText(doc, CORES.textoSuave);
    doc.text(sw.token, sx + 2.5, sy + 20.1);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.8);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, sw.papel, sx + 2.5, sy + 23.3, colW - 5, 2.8);
  });

  // =========================================================================
  // PÁGINA 2 — TOKENS SEMÂNTICOS + SUPERFÍCIES + SEÇÃO 3 (TIPOGRAFIA)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '02B',
    'Tokens Semânticos, Status e Superfícies (Claro & Escuro)',
    'Mapeamento completo das variáveis CSS do sistema para manter contraste e consistência nos dois temas.',
    y
  );

  // Tabela de Tokens Semânticos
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
      claroHex: '#087B49 (hover #075234)',
      escuroHex: '#159957 (hover #087B49)',
      claroRgb: [8, 123, 73],
      escuroRgb: [21, 153, 87],
      uso: 'Botões principais, links ativos e foco',
    },
    {
      nome: 'Sucesso / Devolvido',
      token: '--cor-sucesso',
      claroHex: '#159957 (card #F7FBF8)',
      escuroHex: '#22C55E (card #111D16)',
      claroRgb: [21, 153, 87],
      escuroRgb: [34, 197, 94],
      uso: 'Status "Devolvido", borda #C2E2CD / #244A32',
    },
    {
      nome: 'Atenção / Aguardando',
      token: '--cor-atencao',
      claroHex: '#D97706 (bg #FFFBEB)',
      escuroHex: '#F59E0B (txt #FBBF24)',
      claroRgb: [217, 119, 6],
      escuroRgb: [245, 158, 11],
      uso: 'Status "Aguardando dono", avisos offline e +60d',
    },
    {
      nome: 'Erro / Crítico',
      token: '--cor-erro',
      claroHex: '#C52B40 (bg #FEF2F3)',
      escuroHex: '#EF4444 (txt #FCA5A5)',
      claroRgb: [197, 43, 64],
      escuroRgb: [239, 68, 68],
      uso: 'Exclusões, erros de validação, badge do sino',
    },
    {
      nome: 'Informação',
      token: '--cor-info',
      claroHex: '#2C699A (txt #1E527C)',
      escuroHex: '#5AA3DB (txt #8BC8F7)',
      claroRgb: [44, 105, 154],
      escuroRgb: [90, 163, 219],
      uso: 'Apoio informacional e destaques patrimoniais',
    },
  ];

  // Cabeçalho tabela semântica
  setFill(doc, CORES.verdeFloresta);
  doc.roundedRect(MARGEM_X, y, LARGURA_CONTEUDO, 6.8, 1.5, 1.5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.4);
  setText(doc, CORES.branco);
  doc.text('Papel Semântico / Token', MARGEM_X + 3, y + 4.5);
  doc.text('Modo Claro', MARGEM_X + 54, y + 4.5);
  doc.text('Modo Escuro', MARGEM_X + 98, y + 4.5);
  doc.text('Aplicação', MARGEM_X + 141, y + 4.5);
  y += 7.3;

  tokensSemanticos.forEach((t, i) => {
    const rowH = 9.5;
    setFill(doc, i % 2 === 0 ? CORES.branco : CORES.fundoPagina);
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.18);
    doc.rect(MARGEM_X, y, LARGURA_CONTEUDO, rowH, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.6);
    setText(doc, CORES.grafite);
    doc.text(t.nome, MARGEM_X + 3, y + 4.0);
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.4);
    setText(doc, CORES.textoSuave);
    doc.text(t.token, MARGEM_X + 3, y + 7.4);

    // Claro
    setFill(doc, t.claroRgb);
    doc.roundedRect(MARGEM_X + 54, y + 2.4, 4.2, 4.2, 0.8, 0.8, 'F');
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.4);
    setText(doc, CORES.grafite);
    doc.text(t.claroHex, MARGEM_X + 59.5, y + 5.3);

    // Escuro
    setFill(doc, t.escuroRgb);
    doc.roundedRect(MARGEM_X + 98, y + 2.4, 4.2, 4.2, 0.8, 0.8, 'F');
    doc.text(t.escuroHex, MARGEM_X + 103.5, y + 5.3);

    // Uso
    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(6.8);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, t.uso, MARGEM_X + 141, y + 4.0, 39, 3.0);

    y += rowH;
  });

  y += 5.5;

  // Tabela de Superfícies & Textos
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
      claro: '#F4F6F5',
      escuro: '#0B100E',
      rgbClaro: [244, 246, 245],
      rgbEscuro: [11, 16, 14],
    },
    {
      nome: 'Cartões e superfícies',
      token: '--cartao-branco',
      claro: '#FFFFFF',
      escuro: '#121A16',
      rgbClaro: [255, 255, 255],
      rgbEscuro: [18, 26, 22],
    },
    {
      nome: 'Fundo sutil / badges',
      token: '--fundo-sutil',
      claro: '#EAEFEC',
      escuro: '#19231E',
      rgbClaro: [234, 239, 236],
      rgbEscuro: [25, 35, 30],
    },
    {
      nome: 'Bordas / bordas fortes',
      token: '--borda / --borda-forte',
      claro: '#DBE2DE / #BFC9C4',
      escuro: '#223029 / #31443A',
      rgbClaro: [219, 226, 222],
      rgbEscuro: [34, 48, 41],
    },
    {
      nome: 'Barra lateral fixa',
      token: '--sidebar-fundo',
      claro: '#17201C (borda #26332C)',
      escuro: '#0E1411 (borda #1F2B24)',
      rgbClaro: [23, 32, 28],
      rgbEscuro: [14, 20, 17],
    },
    {
      nome: 'Vitrine / Hero (145deg)',
      token: '--cartao-vitrine',
      claro: '#075234 → #0B422B → #123629',
      escuro: '#0B1D15 → #102A1E → #153728',
      rgbClaro: [7, 82, 52],
      rgbEscuro: [11, 29, 21],
    },
    {
      nome: 'Texto principal / sec. / suave',
      token: '--texto / -secundario / -suave',
      claro: '#1E293B / #475569 / #64748B',
      escuro: '#EEF2F6 / #B8C4CF / #8897A6',
      rgbClaro: [30, 41, 59],
      rgbEscuro: [238, 242, 246],
    },
  ];

  setFill(doc, CORES.sidebarEscura);
  doc.roundedRect(MARGEM_X, y, LARGURA_CONTEUDO, 6.8, 1.5, 1.5, 'F');
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(7.4);
  setText(doc, CORES.branco);
  doc.text('Superfície / Estrutura', MARGEM_X + 3, y + 4.5);
  doc.text('Token CSS', MARGEM_X + 49, y + 4.5);
  doc.text('Modo Claro', MARGEM_X + 95, y + 4.5);
  doc.text('Modo Escuro', MARGEM_X + 140, y + 4.5);
  y += 7.3;

  superficies.forEach((s, i) => {
    const rowH = 7.4;
    setFill(doc, i % 2 === 0 ? CORES.branco : CORES.fundoPagina);
    setDraw(doc, CORES.borda);
    doc.setLineWidth(0.18);
    doc.rect(MARGEM_X, y, LARGURA_CONTEUDO, rowH, 'FD');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.1);
    setText(doc, CORES.grafite);
    doc.text(s.nome, MARGEM_X + 3, y + 4.8);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.9);
    setText(doc, CORES.textoSuave);
    doc.text(s.token, MARGEM_X + 49, y + 4.8);

    setFill(doc, s.rgbClaro);
    setDraw(doc, CORES.bordaForte);
    doc.roundedRect(MARGEM_X + 95, y + 1.8, 3.4, 3.4, 0.7, 0.7, 'FD');
    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(5.8);
    setText(doc, CORES.grafite);
    doc.text(s.claro, MARGEM_X + 99.6, y + 4.7);

    setFill(doc, s.rgbEscuro);
    doc.roundedRect(MARGEM_X + 140, y + 1.8, 3.4, 3.4, 0.7, 0.7, 'FD');
    doc.text(s.escuro, MARGEM_X + 144.6, y + 4.7);

    y += rowH;
  });

  y += 7.5;

  // SEÇÃO 3 — TIPOGRAFIA
  y = desenharTituloSecao(
    doc,
    '03',
    'Tipografia e Hierarquia Editorial',
    'Quatro famílias tipográficas carregadas via Google Fonts com papéis funcionais bem definidos.',
    y
  );

  const fontesSpec = [
    {
      familia: 'Plus Jakarta Sans',
      peso: '800 (ExtraBold)',
      token: 'Logomarca',
      amostra: 'SIGAP — Achados & Perdidos',
      uso: 'Exclusiva para a palavra SIGAP na assinatura oficial da marca e no banner principal.',
      mono: false,
      destaque: true,
    },
    {
      familia: 'Manrope',
      peso: '600 · 700 · 800',
      token: '--fonte-titulo',
      amostra: 'Entre Trilhos e Memórias · Acervo Público',
      uso: 'Títulos de páginas, cabeçalhos de seção, modais e contadores numéricos em destaque.',
      mono: false,
      destaque: false,
    },
    {
      familia: 'Inter',
      peso: '400 · 500 · 600 · 700',
      token: '--fonte-corpo',
      amostra: 'Objeto catalogado e disponível para retirada na Sala D3.',
      uso: 'Corpo de texto, formulários, tabelas, botões, badges e leitura confortável na UI.',
      mono: false,
      destaque: false,
    },
    {
      familia: 'JetBrains Mono',
      peso: '500 · 600 · tabular-nums',
      token: '--fonte-mono',
      amostra: 'SIG-0042  ·  SALA D3  ·  #075234  ·  202410110012',
      uso: 'Códigos SIG-XXXX, referências de sala, matrículas, CPFs, códigos hex e versões.',
      mono: true,
      destaque: false,
    },
  ];

  fontesSpec.forEach((f) => {
    const hCard = 19.5;
    desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, hCard, CORES.branco, CORES.borda, 2.2);

    // Coluna esquerda: meta da fonte
    setFill(doc, CORES.verdeSuave);
    doc.roundedRect(MARGEM_X + 2.5, y + 2.5, 48, hCard - 5, 1.5, 1.5, 'F');
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.4);
    setText(doc, CORES.verdeFloresta);
    doc.text(f.familia, MARGEM_X + 5, y + 7.2);

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.6);
    setText(doc, CORES.verdeInstitucional);
    doc.text(f.peso, MARGEM_X + 5, y + 11.4);
    setText(doc, CORES.textoSuave);
    doc.text(f.token, MARGEM_X + 5, y + 15.2);

    // Coluna direita: espécime e uso
    doc.setFont(f.mono ? 'sigap-mono' : 'sigap-sans', f.destaque || f.mono ? 'bold' : 'bold');
    doc.setFontSize(f.destaque ? 12.2 : f.mono ? 8.8 : 9.6);
    setText(doc, CORES.grafite);
    doc.text(f.amostra, MARGEM_X + 54, y + 8.5);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.5);
    setText(doc, CORES.textoSec);
    textoComQuebra(doc, f.uso, MARGEM_X + 54, y + 13.6, LARGURA_CONTEUDO - 58, 3.3);

    y += hCard + 2.6;
  });

  // =========================================================================
  // PÁGINA 3 — SEÇÃO 4: LOGOMARCA OFICIAL, VARIANTES E REGRAS NORMATIVAS
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '04',
    'Logomarca Oficial, Variantes e Regras Normativas',
    'Emblema vetorial em viewBox 0 0 120 112 com 4 camadas, 5 modos, 5 variantes cromáticas e 8 aplicações normativas.',
    y
  );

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
      sub: 'Fundos claros (#F5F5EF)',
      variante: 'padrao',
      fundo: CORES.brancoArq,
      borda: CORES.bordaForte,
      textoEscuro: true,
    },
    {
      titulo: 'Variante Clara',
      sub: 'Fundos escuros (#075234)',
      variante: 'clara',
      fundo: CORES.verdeFloresta,
      borda: CORES.verdeFloresta,
      textoEscuro: false,
    },
    {
      titulo: 'Monocromática Verde',
      sub: 'Cor única (#087B49)',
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
      sub: 'Uso entre 16 px e 38 px',
      variante: 'padrao',
      simplificado: true,
      fundo: CORES.verdeSuave,
      borda: CORES.verdeClaroBorda,
      textoEscuro: true,
    },
  ];

  const vW = (LARGURA_CONTEUDO - 6) / 3;
  const vH = 34;
  variantesShowcase.forEach((v, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const vx = MARGEM_X + col * (vW + 3);
    const vy = y + row * (vH + 3);

    desenharCard(doc, vx, vy, vW, vH, v.fundo, v.borda, 2.2);
    const tamEmb = v.simplificado ? 15 : 20;
    const embX = vx + (vW - tamEmb) / 2;
    const embY = vy + (v.simplificado ? 5.2 : 3.2);
    desenharEmblemaSigap(doc, embX, embY, tamEmb, v.variante, Boolean(v.simplificado));

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.8);
    setText(doc, v.textoEscuro ? CORES.grafite : CORES.branco);
    doc.text(v.titulo, vx + vW / 2, vy + 26.8, { align: 'center' });

    doc.setFont('sigap-mono', 'normal');
    doc.setFontSize(6.3);
    setText(doc, v.textoEscuro ? CORES.textoSuave : CORES.verdeClaro);
    doc.text(v.sub, vx + vW / 2, vy + 30.8, { align: 'center' });
  });

  y += 74;

  // Anatomia & Modos de composição (2 colunas)
  desenharCard(doc, MARGEM_X, y, larguraMeia, 44, CORES.branco, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.6);
  setText(doc, CORES.verdeFloresta);
  doc.text('Anatomia do Símbolo (4 camadas)', MARGEM_X + 3.5, y + 5.8);

  const camadasLista = [
    '1. arco — Arco segmentado da Rotunda das Rocas (6 segmentos no padrão / 2 blocos no simplificado).',
    '2. fachada — Prédio Histórico do campus com frontão, arco pleno e ritmo simétrico de janelas.',
    '3. trilhos — Ferrovia em perspectiva (4 dormentes no padrão / 2 no simplificado) rumo à Sala D3.',
    '4. pino — Marcador verde-esmeralda (#159957) com núcleo circular vermelho (#C52B40).',
  ];
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.2);
  setText(doc, CORES.textoSec);
  let yCam = y + 10.8;
  for (const item of camadasLista) {
    yCam = textoComQuebra(doc, item, MARGEM_X + 3.5, yCam, larguraMeia - 7, 3.2) + 1.2;
  }

  const xDir = MARGEM_X + larguraMeia + 4;
  desenharCard(doc, xDir, y, larguraMeia, 44, CORES.branco, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.6);
  setText(doc, CORES.verdeFloresta);
  doc.text('5 Modos de Composição (LogoSigap)', xDir + 3.5, y + 5.8);

  const modosLista = [
    '• emblema — Símbolo isolado autônomo.',
    '• horizontal — Emblema + divisor vertical opcional + SIGAP + "Achados & Perdidos · Sala D3".',
    '• vertical — Composição centralizada para cartazes e banners.',
    '• completo — Emblema + 3 linhas ("SIGAP", nome completo e "IFRN • Campus Natal – Centro Histórico").',
    '• app-icone — Emblema enquadrado em container arredondado.',
  ];
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.2);
  setText(doc, CORES.textoSec);
  let yMod = y + 10.8;
  for (const item of modosLista) {
    yMod = textoComQuebra(doc, item, xDir + 3.5, yMod, larguraMeia - 7, 3.2) + 0.9;
  }

  y += 48;

  // 8 Aplicações normativas + Formatos de exportação
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 53, CORES.fundoPagina, CORES.borda, 2.2);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.6);
  setText(doc, CORES.grafite);
  doc.text(
    '8 Aplicações Normativas do Manual da Marca + Formatos de Exportação',
    MARGEM_X + 3.8,
    y + 5.8
  );

  const versoesNormativas = [
    '01. Logomarca horizontal completa (principal)',
    '02. Logomarca vertical (cartazes e banners)',
    '03. Símbolo isolado (marca autônoma sem texto)',
    '04. Ícone de app e favicon (#085233 + 04B claro)',
    '05. Monocromática verde (#087B49)',
    '06. Branca para fundos escuros (#FFFFFF)',
    '07. Preta para documentos e ofícios (#111827)',
    '08. Versão simplificada (16 px a 38 px)',
  ];

  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.1);
  setText(doc, CORES.textoSec);
  versoesNormativas.forEach((v, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    doc.text(v, MARGEM_X + 3.8 + col * 89, y + 11.4 + row * 5.2);
  });

  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.9);
  setText(doc, CORES.verdeFloresta);
  doc.text(
    'Formatos da Central de Downloads: SVG · PDF · EPS · AI · PNG (4x) · JPG · WebP · Pacote completo (.zip)',
    MARGEM_X + 3.8,
    y + 35.2
  );
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.1);
  setText(doc, CORES.textoSec);
  doc.text(
    'Extras no kit completo: 04B Ícone de aplicativo branco arquitetônico (#F5F5EF), 09 Horizontal digital compacta e 10 Horizontal clara.',
    MARGEM_X + 3.8,
    y + 40.2
  );
  doc.text(
    'Zona de respiro: 1x em todos os lados (x = 1/4 da altura do emblema).',
    MARGEM_X + 3.8,
    y + 45.2
  );
  doc.text(
    'Reduções mínimas: Assinatura completa 140 px / 38 mm  ·  Símbolo completo 28 px / 10 mm  ·  Simplificado 18 px / 7 mm.',
    MARGEM_X + 3.8,
    y + 49.6
  );

  // =========================================================================
  // PÁGINA 4 — SEÇÃO 5 (PWA & ÍCONE DO APP) + SEÇÃO 6 (ILUSTRAÇÕES & LOGOS)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '05',
    'Ícone de Aplicativo e Identidade PWA (v3.17.0)',
    'Configuração para instalação como aplicativo dedicado e atalho na tela inicial de smartphones e desktops.',
    y
  );

  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 56, CORES.branco, CORES.borda, 2.4);

  // Bloco com ícone real do PWA
  setFill(doc, CORES.fundoPagina);
  setDraw(doc, CORES.borda);
  doc.roundedRect(MARGEM_X + 4, y + 4, 48, 48, 2.4, 2.4, 'FD');
  doc.addImage(`data:image/png;base64,${pwaIconB64}`, 'PNG', MARGEM_X + 10.5, y + 6.5, 35, 35);
  doc.setFont('sigap-mono', 'bold');
  doc.setFontSize(6.6);
  setText(doc, CORES.verdeFloresta);
  doc.text('pwa-192x192.png · #085233', MARGEM_X + 28, y + 46.5, { align: 'center' });
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(6.4);
  setText(doc, CORES.textoSuave);
  doc.text('Atalho oficial na tela inicial', MARGEM_X + 28, y + 50.0, { align: 'center' });

  // Especificações PWA à direita
  const px = MARGEM_X + 56;
  const pw = LARGURA_CONTEUDO - 60;
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8.8);
  setText(doc, CORES.grafite);
  doc.text('Especificações Técnicas de Manifest e Ícones', px, y + 8.5);

  const linhasPwa = [
    '• Visual do ícone: squircle em verde escuro #085233 com borda verde sutil, emblema claro no centro e ponto vermelho no pino.',
    '• Arquivos gerados em /public/: favicon.svg, pwa-192x192.png (any), pwa-512x512.png (any), pwa-maskable-512x512.png (maskable, full-bleed #085233) e apple-touch-icon.png (180x180, #085233).',
    '• Manifest: short_name: "SIGAP" · name: "SIGAP — Achados & Perdidos | IFRN" · display: "standalone" · theme_color: "#075234" · background_color: "#085233".',
    '• Fluxo de instalação na UI: botão "Instalar app" / "Atalho no iPhone" no cabeçalho e menu lateral, incluindo modal passo a passo para Safari (iOS/iPadOS) e aviso discreto offline em âmbar.',
  ];
  doc.setFont('sigap-sans', 'normal');
  doc.setFontSize(7.4);
  setText(doc, CORES.textoSec);
  let py = y + 13.5;
  for (const lp of linhasPwa) {
    py = textoComQuebra(doc, lp, px, py, pw, 3.4) + 1.5;
  }

  y += 63;

  // SEÇÃO 6 — ILUSTRAÇÕES PATRIMONIAIS, SILHUETAS E LOGOS DO CAMPUS
  y = desenharTituloSecao(
    doc,
    '06',
    'Ilustrações Patrimoniais, Silhuetas 2D/3D e Logos do Campus',
    'Recursos visuais proprietários para vitrines, estados vazios, carregamentos e identificação oficial do IFRN.',
    y
  );

  const blocosPatrimonio = [
    {
      titulo: 'Fachadas e Silhuetas Vetoriais (FachadasCampus.tsx)',
      itens: [
        'SilhuetaCasaraoIFRN — Traço arquitetônico do Prédio Histórico do campus.',
        'SilhuetaRotundaIFRN — Traço da Rotunda Ferroviária das Rocas.',
        'ComposicaoFachadasCampus — Vitrine do Login unindo os dois edifícios via arco e trilho até a Sala D3.',
        'PainelFachadasPatrimonio — Prancha panorâmica institucional exibida em "Sobre o SIGAP".',
        'EmblemaRotundaRadial, IlustracaoFachadaLinear e IlustracaoAcervoRocas — Estudos de geometria e patrimônio.',
      ],
    },
    {
      titulo: 'Ilustrações 3D Isométricas e Carregamento (Ilustracoes3D.tsx)',
      itens: [
        'IlustracaoLogin3D — Caixa da Sala D3, mochila, chave e etiqueta sob o arco da Rotunda.',
        'IlustracaoConceitualSigap3D — Cartão catalográfico e selo em perspectiva para "Sobre o SIGAP".',
        'IlustracaoVazia3D — Caixa aberta sob arco duplo da Rotunda com lupa vermelha para listas vazias.',
        'IndicadorCarregamento — Spinner radial inspirado nos raios da Rotunda com centro verde e ponto vermelho.',
        'EsqueletoObjetos & MarcaGeometricaIFRN — Skeletons de carregamento e matriz modular geométrica.',
      ],
    },
    {
      titulo: 'Animação de Entrada e Logos Oficiais do Campus',
      itens: [
        'AnimacaoEntradaSigap.tsx — Tela de abertura com horizonte do Casarão e da Rotunda, trilho horizontal, emblema claro animado, conceito "Entre Trilhos e Memórias", logo negativa do campus e botão "Pular apresentação" (respeita prefers-reduced-motion).',
        'Logos do Campus: /assets/logos/logo-campus-color.png (tema claro), /assets/logos/logo-campus-negativa.png (tema escuro e entrada) e logo negativa horizontal completa no rodapé escuro.',
      ],
    },
  ];

  blocosPatrimonio.forEach((b) => {
    const alturaEst = 11 + b.itens.length * 6.8;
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
      iy = textoComQuebra(doc, `• ${item}`, MARGEM_X + 3.8, iy, LARGURA_CONTEUDO - 7.6, 3.2) + 1.0;
    }
    y += alturaEst + 3.5;
  });

  // =========================================================================
  // PÁGINA 5 — SEÇÃO 7 (ARQUITETURA UI/UX) + SEÇÃO 8 (REGRAS DE OURO)
  // =========================================================================
  doc.addPage();
  desenharCabecalhoInterno(doc);
  y = 18;

  y = desenharTituloSecao(
    doc,
    '07',
    'Arquitetura de Layout, Componentes e Motion',
    'Regras estruturais de espaçamento, navegação, grade de objetos, acervo público e adaptação aos temas.',
    y
  );

  // Tokens de Geometria e Motion
  desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, 14.5, CORES.verdeSuave, CORES.verdeClaroBorda, 2.0);
  doc.setFont('sigap-sans', 'bold');
  doc.setFontSize(8);
  setText(doc, CORES.verdeFloresta);
  doc.text('RAIOS DE BORDA & MOTION', MARGEM_X + 3.8, y + 5.2);
  doc.setFont('sigap-mono', 'normal');
  doc.setFontSize(7.0);
  setText(doc, CORES.grafite);
  doc.text(
    '--raio-xl: 12px · --raio-lg: 10px · --raio-md: 8px · --raio-sm: 6px · --curva-padrao: cubic-bezier(0.16, 1, 0.3, 1)',
    MARGEM_X + 3.8,
    y + 10.2
  );
  y += 18;

  const blocosUi = [
    {
      titulo: 'Shell Global (Barra Lateral + Cabeçalho + Rodapé)',
      desc: 'Menu lateral recolhível à esquerda (74 px recolhido / 268 px aberto) sempre em grafite escuro #17201C, virando gaveta no mobile (<= 860 px), com alternador de tema Claro/Escuro e prevenção de flash inicial via /theme-init.js. Cabeçalho com filete institucional IFRN no topo, logo do campus clicável, botão PWA, sino administrativo em tempo real (contador vermelho + selo +60d) e placa escura com LogoSigap horizontal clara. Rodapé institucional escuro com filete no topo, 4 colunas, logo negativa completa e créditos (Victor Batista e Erick Santana · Apache-2.0).',
    },
    {
      titulo: 'Painel Principal de Objetos (Formulário 4 Etapas + Catálogo em 2 Colunas)',
      desc: 'Faixa hero em degradê verde-floresta ("SEAC · COAPAC · sala D3 · Entre Trilhos e Memórias") com contadores de situação. No desktop, formulário à esquerda em 4 etapas numeradas (01. Identificação, 02. Características, 03. Localização e data, 04. Registro e situação) com separadores discretos e contador de caracteres. À direita, cards de objetos em grade de 2 colunas amplas (3 apenas em larguras maiores), destacando o nome do objeto, código SIG-XXXX em JetBrains Mono, metadados agrupados (local, data e turno), miniatura de foto apenas quando existir imagem (com lightbox para ampliação) e selos semânticos (âmbar = Aguardando dono; verde = Devolvido). Barra de ferramentas flexível em até 2 linhas para manter a busca larga, com menu de exportação separado (PDF, PNG, JPG, XLSX, CSV, JSON e HTML incluindo fotos).',
    },
    {
      titulo: 'Acervo Público (/acervo) e Demais Telas Integradas',
      desc: 'A rota pública /acervo segue integralmente o mesmo Design System: cabeçalho institucional, hero verde-floresta, tipografia Manrope/Inter/JetBrains Mono, grade responsiva de cartões sem expor dados pessoais, 3 passos de retirada na Sala D3 e modal acessível "É meu" com foco preso e fechamento por Esc. Inclui ainda Tela de Login em 2 colunas, Painel Administrativo, Minha Conta em 2 colunas simétricas e modais acessíveis (devolução, exclusão com senha, novidades, tutorial, notificações e guia iOS).',
    },
  ];

  blocosUi.forEach((b) => {
    const linhas = doc.splitTextToSize(b.desc, LARGURA_CONTEUDO - 7.6) as string[];
    const h = 10.5 + linhas.length * 3.45;
    desenharCard(doc, MARGEM_X, y, LARGURA_CONTEUDO, h, CORES.branco, CORES.borda, 2.2);
    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(8.4);
    setText(doc, CORES.verdeFloresta);
    doc.text(b.titulo, MARGEM_X + 3.8, y + 5.6);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.4);
    setText(doc, CORES.textoSec);
    doc.text(linhas, MARGEM_X + 3.8, y + 10.2);
    y += h + 3.4;
  });

  y += 4;

  // SEÇÃO 8 — REGRAS DE OURO (O QUE EVITAR)
  y = desenharTituloSecao(
    doc,
    '08',
    'Regras de Ouro — O que EVITAR',
    'Restrições normativas para preservar legibilidade, contraste institucional e coerência visual em novas evoluções.',
    y
  );

  const regrasEvitar = [
    {
      titulo: 'Zero marcas d’água atrás de conteúdo',
      texto: 'Nunca dispersar silhuetas das fachadas ou o símbolo do SIGAP como fundo de tabelas, formulários ou cabeçalhos operacionais.',
    },
    {
      titulo: 'Sem mistura arbitrária de verdes',
      texto: 'Não criar novos tons de verde sem papel semântico definido nos tokens oficiais (#075234, #087B49, #159957, #D5E9DC).',
    },
    {
      titulo: 'Não distorcer ou sombrear a marca',
      texto: 'Jamais esticar, rotacionar, aplicar sombras pesadas ou desrespeitar a zona de respiro (1x = 1/4 da altura) e reduções mínimas.',
    },
    {
      titulo: 'Sem espaços vazios artificiais para fotos',
      texto: 'Em cards de objetos sem fotografia registrada, não exibir placeholders vazios ou caixas vazias artificiais.',
    },
    {
      titulo: 'Não comprimir a barra de pesquisa',
      texto: 'Permitir quebra em até duas linhas na barra de ferramentas em vez de espremer o campo de busca ao lado dos filtros.',
    },
    {
      titulo: 'Interface livre de telemetria técnica',
      texto: 'Não exibir logs internos, diagnósticos técnicos ou contadores de sistema na interface dos usuários.',
    },
  ];

  const rw = (LARGURA_CONTEUDO - 4) / 2;
  const rh = 19.5;
  regrasEvitar.forEach((r, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const rx = MARGEM_X + col * (rw + 4);
    const ry = y + row * (rh + 2.6);

    desenharCard(doc, rx, ry, rw, rh, CORES.vermelhoSuave, CORES.vermelhoBorda, 2.0);
    setFill(doc, CORES.vermelho);
    doc.rect(rx, ry + 2.5, 1.3, rh - 5, 'F');

    doc.setFont('sigap-sans', 'bold');
    doc.setFontSize(7.9);
    setText(doc, CORES.vermelhoTexto);
    doc.text(r.titulo, rx + 4, ry + 5.8);

    doc.setFont('sigap-sans', 'normal');
    doc.setFontSize(7.1);
    setText(doc, CORES.grafite);
    textoComQuebra(doc, r.texto, rx + 4, ry + 9.8, rw - 6.8, 3.2);
  });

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
      'SIGAP v3.17.0 · Entre Trilhos e Memórias — Patrimônio das Rocas · IFRN Campus Natal – Centro Histórico',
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
