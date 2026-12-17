import { jsPDF } from 'jspdf';
import {
  ARQUIVO_MANUAL_IDENTIDADE_PDF,
  CONCEITO_MARCA_SIGAP,
  LOGO_INSTAGRAM_SIGAP_CONFIG,
  PALETA_SIGAP,
  TIPOGRAFIA_SIGAP,
  VERSAO_IDENTIDADE_VISUAL,
  hexParaRgbTupla,
} from '../config/identidadeVisual';
import {
  type CamadaEmblemaSigap,
  EMBLEMA_ALTURA,
  EMBLEMA_LARGURA,
  type ModoLogoSigap,
  PALETA_EXPORTACAO_SIGAP,
  type PaletaLogoSigap,
  type VarianteLogoSigap,
  obterCamadasEmblemaSigap,
} from '../config/marcaSigapVetores';

export type FormatoLogo = 'svg' | 'pdf' | 'eps' | 'ai' | 'png' | 'jpg' | 'webp';
export type FundoExportacaoLogo = 'auto' | 'transparente' | 'aplicado';

export interface OpcoesExportacaoLogo {
  modo: ModoLogoSigap;
  variante: VarianteLogoSigap;
  simplificado?: boolean;
  fundo?: FundoExportacaoLogo;
  divisorVertical?: boolean;
}

export interface PresetVersaoLogo {
  id: string;
  numero: string;
  titulo: string;
  subtitulo: string;
  arquivoBase: string;
  opcoes: OpcoesExportacaoLogo;
}

export const FORMATOS_LOGO_META: ReadonlyArray<{
  id: FormatoLogo;
  rotulo: string;
  categoria: 'vetor' | 'documento' | 'imagem';
  descricao: string;
}> = [
  {
    id: 'svg',
    rotulo: 'SVG',
    categoria: 'vetor',
    descricao: 'Vetor escalável para web, Figma e edição',
  },
  {
    id: 'pdf',
    rotulo: 'PDF',
    categoria: 'documento',
    descricao: 'Documento vetorial de alta precisão para impressão',
  },
  {
    id: 'eps',
    rotulo: 'EPS',
    categoria: 'vetor',
    descricao: 'PostScript vetorial para gráfica e CorelDRAW',
  },
  {
    id: 'ai',
    rotulo: 'AI',
    categoria: 'vetor',
    descricao: 'Arquivo vetorial compatível com Adobe Illustrator',
  },
  {
    id: 'png',
    rotulo: 'PNG',
    categoria: 'imagem',
    descricao: 'Alta resolução (4x) com fundo transparente',
  },
  {
    id: 'jpg',
    rotulo: 'JPG',
    categoria: 'imagem',
    descricao: 'Imagem comprimida de alta resolução para uso direto',
  },
  {
    id: 'webp',
    rotulo: 'WebP',
    categoria: 'imagem',
    descricao: 'Imagem moderna leve com transparência para web',
  },
];

export const PRESETS_VERSOES_OFICIAIS: ReadonlyArray<PresetVersaoLogo> = [
  {
    id: '01-horizontal-completa',
    numero: '01',
    titulo: 'Logomarca horizontal',
    subtitulo: 'Assinatura principal completa',
    arquivoBase: 'sigap-01-horizontal-completa',
    opcoes: { modo: 'completo', variante: 'padrao' },
  },
  {
    id: '02-vertical',
    numero: '02',
    titulo: 'Logomarca vertical',
    subtitulo: 'Composição centralizada para cartazes',
    arquivoBase: 'sigap-02-vertical',
    opcoes: { modo: 'vertical', variante: 'padrao' },
  },
  {
    id: '03-simbolo-isolado',
    numero: '03',
    titulo: 'Símbolo isolado',
    subtitulo: 'Marca autônoma sem palavra SIGAP',
    arquivoBase: 'sigap-03-simbolo-isolado',
    opcoes: { modo: 'emblema', variante: 'padrao' },
  },
  {
    id: '04-icone-aplicativo',
    numero: '04',
    titulo: 'Ícone de aplicativo e favicon',
    subtitulo: 'Emblema enquadrado verde-floresta oficial',
    arquivoBase: 'sigap-04-icone-app-verde',
    opcoes: { modo: 'app-icone', variante: 'clara' },
  },
  {
    id: '05-monocromatica-verde',
    numero: '05',
    titulo: 'Monocromática verde',
    subtitulo: `Cor única institucional (${PALETA_SIGAP.verdeHistorico})`,
    arquivoBase: 'sigap-05-monocromatica-verde',
    opcoes: { modo: 'vertical', variante: 'mono-verde' },
  },
  {
    id: '06-branca-fundos-escuros',
    numero: '06',
    titulo: 'Branca para fundos escuros',
    subtitulo: 'Reserva em branco puro (#FFFFFF)',
    arquivoBase: 'sigap-06-branca-fundos-escuros',
    opcoes: { modo: 'vertical', variante: 'branca' },
  },
  {
    id: '07-preta-documentos',
    numero: '07',
    titulo: 'Preta para documentos',
    subtitulo: 'Impressões oficiais e ofícios (#111827)',
    arquivoBase: 'sigap-07-preta-documentos',
    opcoes: { modo: 'vertical', variante: 'preta' },
  },
  {
    id: '08-versao-simplificada',
    numero: '08',
    titulo: 'Versão simplificada',
    subtitulo: 'Leitura nítida em 16 px e 32 px',
    arquivoBase: 'sigap-08-simbolo-simplificado',
    opcoes: { modo: 'emblema', variante: 'padrao', simplificado: true },
  },
];

export const EXTRAS_KIT_COMPLETO: ReadonlyArray<PresetVersaoLogo> = [
  {
    id: '04b-icone-app-claro',
    numero: '04B',
    titulo: 'Ícone de aplicativo branco arquitetônico',
    subtitulo: `Emblema verde sobre fundo ${PALETA_SIGAP.papelArquitetonico}`,
    arquivoBase: 'sigap-04b-icone-app-claro',
    opcoes: { modo: 'app-icone', variante: 'padrao' },
  },
  {
    id: '09-horizontal-digital',
    numero: '09',
    titulo: 'Horizontal digital compacta',
    subtitulo: 'Símbolo + SIGAP · Sala D3 com divisor',
    arquivoBase: 'sigap-09-horizontal-digital',
    opcoes: { modo: 'horizontal', variante: 'padrao', divisorVertical: true },
  },
  {
    id: '10-horizontal-clara',
    numero: '10',
    titulo: 'Horizontal clara para fundos escuros',
    subtitulo: 'Assinatura completa para cabeçalhos e fundos escuros',
    arquivoBase: 'sigap-10-horizontal-clara',
    opcoes: { modo: 'completo', variante: 'clara' },
  },
  {
    id: '11-horizontal-branca',
    numero: '11',
    titulo: 'Horizontal branca',
    subtitulo: 'Assinatura horizontal monocromática branca',
    arquivoBase: 'sigap-11-horizontal-branca',
    opcoes: { modo: 'completo', variante: 'branca' },
  },
  {
    id: '12-horizontal-preta',
    numero: '12',
    titulo: 'Horizontal preta',
    subtitulo: 'Assinatura horizontal para ofícios e impressos P&B',
    arquivoBase: 'sigap-12-horizontal-preta',
    opcoes: { modo: 'completo', variante: 'preta' },
  },
  {
    id: '13-horizontal-mono-verde',
    numero: '13',
    titulo: 'Horizontal monocromática verde',
    subtitulo: `Assinatura horizontal em ${PALETA_SIGAP.verdeHistorico}`,
    arquivoBase: 'sigap-13-horizontal-mono-verde',
    opcoes: { modo: 'completo', variante: 'mono-verde' },
  },
  {
    id: '14-logo-instagram',
    numero: '14',
    titulo: 'Versão para perfil de Instagram (principal)',
    subtitulo: `Avatar 1080 × 1080 px sobre verde profundo (${PALETA_SIGAP.verdeProfundo})`,
    arquivoBase: 'sigap-logo-instagram-principal',
    opcoes: { modo: 'logo-instagram', variante: 'clara', fundo: 'aplicado' },
  },
  {
    id: '15-logo-instagram-contraste',
    numero: '15',
    titulo: 'Versão para perfil de Instagram (contraste claro)',
    subtitulo: `Avatar 1080 × 1080 px sobre branco (${PALETA_SIGAP.branco})`,
    arquivoBase: 'sigap-logo-instagram-contraste',
    opcoes: { modo: 'logo-instagram', variante: 'padrao', fundo: 'aplicado' },
  },
];

interface LinhaTipografica {
  texto: string;
  x: number;
  y: number;
  tamanho: number;
  peso: 500 | 600 | 700 | 800;
  espacamento: number;
  alinhamento: 'left' | 'center';
  cor: string;
}

interface GeometriaComposicao {
  largura: number;
  altura: number;
  emblemaX: number;
  emblemaY: number;
  emblemaEscala: number;
  caixaIcone?: {
    x: number;
    y: number;
    tamanho: number;
    raio: number;
    fill: string;
    stroke: string;
  };
  divisorHorizontal?: {
    x: number;
    y: number;
    largura: number;
    altura: number;
    cor: string;
    opacidade: number;
  };
  divisorVertical?: {
    x: number;
    y: number;
    largura: number;
    altura: number;
    cor: string;
    opacidade: number;
  };
  textos: LinhaTipografica[];
}

export type SegmentoVetorial =
  | { tipo: 'M'; x: number; y: number }
  | { tipo: 'L'; x: number; y: number }
  | {
      tipo: 'C';
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      x: number;
      y: number;
    }
  | { tipo: 'Z' };

function hexParaRgb(hex: string): [number, number, number] {
  return hexParaRgbTupla(hex);
}

function escaparXml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function corFundoAplicadoParaVariante(variante: VarianteLogoSigap): string {
  if (variante === 'branca' || variante === 'clara') return PALETA_SIGAP.verdeProfundo;
  if (variante === 'preta' || variante === 'mono-verde') return PALETA_SIGAP.branco;
  return PALETA_SIGAP.papelArquitetonico;
}

export function corFundoInstagramParaVariante(variante: VarianteLogoSigap): string {
  if (variante === 'branca' || variante === 'clara') {
    return LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal;
  }
  return LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro;
}

export function resolverCorFundoExportacao(
  opcoes: OpcoesExportacaoLogo,
  formato: FormatoLogo
): string | null {
  const modoFundo = opcoes.fundo ?? 'auto';

  if (opcoes.modo === 'logo-instagram') {
    const fundoInstagram = corFundoInstagramParaVariante(opcoes.variante);
    if (modoFundo === 'transparente') {
      return formato === 'jpg' ? fundoInstagram : null;
    }
    return fundoInstagram;
  }

  const fundoPadrao = corFundoAplicadoParaVariante(opcoes.variante);

  if (modoFundo === 'aplicado') {
    return fundoPadrao;
  }

  if (modoFundo === 'transparente') {
    if (formato === 'jpg') return fundoPadrao;
    return null;
  }

  // Modo automático inteligente:
  // - JPG não suporta transparência → sempre recebe fundo adequado à variante.
  // - PDF de variante branca/clara recebe fundo verde profundo para não parecer página vazia.
  if (formato === 'jpg') {
    return fundoPadrao;
  }
  if (formato === 'pdf' && (opcoes.variante === 'branca' || opcoes.variante === 'clara')) {
    return PALETA_SIGAP.verdeProfundo;
  }
  return null;
}

export function montarNomeArquivoLogo(
  opcoes: OpcoesExportacaoLogo,
  formato: FormatoLogo | 'zip'
): string {
  const partes =
    opcoes.modo === 'logo-instagram'
      ? ['sigap-logo-instagram', opcoes.variante]
      : ['sigap-logo', opcoes.modo, opcoes.variante];
  if (opcoes.simplificado) {
    partes.push('simplificada');
  }
  return `${partes.join('-')}.${formato}`;
}

function calcularGeometriaComposicao(
  opcoes: OpcoesExportacaoLogo,
  paleta: PaletaLogoSigap
): GeometriaComposicao {
  const { modo, variante, divisorVertical } = opcoes;

  if (modo === 'logo-instagram') {
    return {
      largura: LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx,
      altura: LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx,
      emblemaX: LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetX,
      emblemaY: LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetY,
      emblemaEscala: LOGO_INSTAGRAM_SIGAP_CONFIG.escalaEmblema,
      textos: [],
    };
  }

  if (modo === 'emblema') {
    return {
      largura: 152,
      altura: 152,
      emblemaX: 16,
      emblemaY: 20,
      emblemaEscala: 1,
      textos: [],
    };
  }

  if (modo === 'app-icone') {
    const escuro = variante === 'clara' || variante === 'branca';
    const escala = 0.86;
    const tamanhoCaixa = 128;
    const xCaixa = 12;
    const yCaixa = 12;
    const embW = EMBLEMA_LARGURA * escala;
    const embH = EMBLEMA_ALTURA * escala;

    return {
      largura: 152,
      altura: 152,
      emblemaX: xCaixa + (tamanhoCaixa - embW) / 2,
      emblemaY: yCaixa + (tamanhoCaixa - embH) / 2 + 1.5,
      emblemaEscala: escala,
      caixaIcone: {
        x: xCaixa,
        y: yCaixa,
        tamanho: tamanhoCaixa,
        raio: 30,
        fill: escuro ? PALETA_SIGAP.verdeProfundo : PALETA_SIGAP.papelArquitetonico,
        stroke: escuro ? PALETA_SIGAP.verdeAcao : PALETA_SIGAP.papelBorda,
      },
      textos: [],
    };
  }

  if (modo === 'horizontal') {
    const comDiv = divisorVertical ?? true;
    return {
      largura: 404,
      altura: 136,
      emblemaX: 20,
      emblemaY: 20,
      emblemaEscala: 0.86,
      divisorVertical: comDiv
        ? {
            x: 137,
            y: 34,
            largura: 1.6,
            altura: 68,
            cor: paleta.divisor,
            opacidade: 0.55,
          }
        : undefined,
      textos: [
        {
          texto: 'SIGAP',
          x: comDiv ? 153 : 138,
          y: 66,
          tamanho: 34,
          peso: 800,
          espacamento: 1.4,
          alinhamento: 'left',
          cor: paleta.textoNome,
        },
        {
          texto: 'Achados & Perdidos · Sala D3',
          x: comDiv ? 153 : 138,
          y: 89,
          tamanho: 13.5,
          peso: 600,
          espacamento: 0.25,
          alinhamento: 'left',
          cor: paleta.textoLema,
        },
      ],
    };
  }

  if (modo === 'vertical') {
    const largura = 256;
    const centro = largura / 2;
    return {
      largura,
      altura: 292,
      emblemaX: (largura - EMBLEMA_LARGURA) / 2,
      emblemaY: 24,
      emblemaEscala: 1,
      divisorHorizontal: {
        x: centro - 88,
        y: 192,
        largura: 176,
        altura: 1.8,
        cor: paleta.divisor,
        opacidade: 0.72,
      },
      textos: [
        {
          texto: 'SIGAP',
          x: centro,
          y: 179,
          tamanho: 34,
          peso: 800,
          espacamento: 1.8,
          alinhamento: 'center',
          cor: paleta.textoNome,
        },
        {
          texto: 'SISTEMA DE GESTÃO DE',
          x: centro,
          y: 214,
          tamanho: 9.8,
          peso: 700,
          espacamento: 1.0,
          alinhamento: 'center',
          cor: paleta.textoLema,
        },
        {
          texto: 'ACHADOS & PERDIDOS',
          x: centro,
          y: 228,
          tamanho: 9.8,
          peso: 700,
          espacamento: 1.0,
          alinhamento: 'center',
          cor: paleta.textoLema,
        },
        {
          texto: 'IFRN • CAMPUS NATAL – CENTRO HISTÓRICO',
          x: centro,
          y: 250,
          tamanho: 7.5,
          peso: 600,
          espacamento: 0.4,
          alinhamento: 'center',
          cor: paleta.textoCampus,
        },
      ],
    };
  }

  // Modo 'completo' (assinatura horizontal normativa de 3 linhas)
  return {
    largura: 528,
    altura: 156,
    emblemaX: 24,
    emblemaY: 24,
    emblemaEscala: 0.96,
    divisorHorizontal: {
      x: 158,
      y: 79,
      largura: 342,
      altura: 1.8,
      cor: paleta.divisor,
      opacidade: 0.75,
    },
    textos: [
      {
        texto: 'SIGAP',
        x: 158,
        y: 68,
        tamanho: 39,
        peso: 800,
        espacamento: 1.6,
        alinhamento: 'left',
        cor: paleta.textoNome,
      },
      {
        texto: 'SISTEMA DE GESTÃO DE ACHADOS & PERDIDOS',
        x: 158,
        y: 98,
        tamanho: 11.2,
        peso: 700,
        espacamento: 1.2,
        alinhamento: 'left',
        cor: paleta.textoLema,
      },
      {
        texto: 'IFRN • CAMPUS NATAL – CENTRO HISTÓRICO',
        x: 158,
        y: 116,
        tamanho: 9.8,
        peso: 600,
        espacamento: 1.35,
        alinhamento: 'left',
        cor: paleta.textoCampus,
      },
    ],
  };
}

/**
 * Converte um arco elíptico SVG (rx, ry, phi, largeArc, sweep, x, y) em curvas de Bézier cúbicas
 * seguindo a especificação oficial W3C SVG 1.1 (Apêndice F.6.5 / F.6.6).
 */
export function arcoSvgParaCubicas(
  x1: number,
  y1: number,
  rxIn: number,
  ryIn: number,
  xAxisRotationDeg: number,
  largeArcFlag: number,
  sweepFlag: number,
  x2: number,
  y2: number
): Array<{ x1: number; y1: number; x2: number; y2: number; x: number; y: number }> {
  if (x1 === x2 && y1 === y2) return [];
  let rx = Math.abs(rxIn);
  let ry = Math.abs(ryIn);
  if (rx === 0 || ry === 0) {
    return [{ x1, y1, x2, y2, x: x2, y: y2 }];
  }

  const phi = (xAxisRotationDeg * Math.PI) / 180;
  const cosPhi = Math.cos(phi);
  const sinPhi = Math.sin(phi);

  const dx2 = (x1 - x2) / 2;
  const dy2 = (y1 - y2) / 2;
  const x1p = cosPhi * dx2 + sinPhi * dy2;
  const y1p = -sinPhi * dx2 + cosPhi * dy2;

  const rxSq = rx * rx;
  const rySq = ry * ry;
  const x1pSq = x1p * x1p;
  const y1pSq = y1p * y1p;

  const lambda = x1pSq / rxSq + y1pSq / rySq;
  if (lambda > 1) {
    const fator = Math.sqrt(lambda);
    rx *= fator;
    ry *= fator;
  }

  const rx2 = rx * rx;
  const ry2 = ry * ry;
  const num = Math.max(0, rx2 * ry2 - rx2 * y1pSq - ry2 * x1pSq);
  const den = rx2 * y1pSq + ry2 * x1pSq;
  const coef = den === 0 ? 0 : Math.sqrt(num / den) * (largeArcFlag === sweepFlag ? -1 : 1);

  const cxp = coef * ((rx * y1p) / ry);
  const cyp = coef * -((ry * x1p) / rx);

  const cx = cosPhi * cxp - sinPhi * cyp + (x1 + x2) / 2;
  const cy = sinPhi * cxp + cosPhi * cyp + (y1 + y2) / 2;

  const anguloEntre = (ux: number, uy: number, vx: number, vy: number) => {
    const dot = ux * vx + uy * vy;
    const len = Math.sqrt(ux * ux + uy * uy) * Math.sqrt(vx * vx + vy * vy);
    const ratio = len === 0 ? 1 : Math.min(1, Math.max(-1, dot / len));
    const sign = ux * vy - uy * vx < 0 ? -1 : 1;
    return sign * Math.acos(ratio);
  };

  const ux = (x1p - cxp) / rx;
  const uy = (y1p - cyp) / ry;
  const vx = (-x1p - cxp) / rx;
  const vy = (-y1p - cyp) / ry;

  const theta1 = anguloEntre(1, 0, ux, uy);
  let dTheta = anguloEntre(ux, uy, vx, vy);

  if (sweepFlag === 0 && dTheta > 0) {
    dTheta -= 2 * Math.PI;
  } else if (sweepFlag === 1 && dTheta < 0) {
    dTheta += 2 * Math.PI;
  }

  const segmentos = Math.max(1, Math.ceil(Math.abs(dTheta) / (Math.PI / 2)));
  const passo = dTheta / segmentos;
  const alpha = (4 / 3) * Math.tan(passo / 4);

  const curvas: Array<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    x: number;
    y: number;
  }> = [];

  for (let i = 0; i < segmentos; i += 1) {
    const t1 = theta1 + i * passo;
    const t2 = t1 + passo;

    const cos1 = Math.cos(t1);
    const sin1 = Math.sin(t1);
    const cos2 = Math.cos(t2);
    const sin2 = Math.sin(t2);

    const p1x = cos1 - alpha * sin1;
    const p1y = sin1 + alpha * cos1;
    const p2x = cos2 + alpha * sin2;
    const p2y = sin2 - alpha * cos2;

    const mapear = (px: number, py: number) => ({
      x: cx + cosPhi * rx * px - sinPhi * ry * py,
      y: cy + sinPhi * rx * px + cosPhi * ry * py,
    });

    const cp1 = mapear(p1x, p1y);
    const cp2 = mapear(p2x, p2y);
    const fim = mapear(cos2, sin2);

    curvas.push({
      x1: cp1.x,
      y1: cp1.y,
      x2: cp2.x,
      y2: cp2.y,
      x: fim.x,
      y: fim.y,
    });
  }

  return curvas;
}

/**
 * Converte um atributo `d` de SVG em uma sequência normalizada de segmentos M/L/C/Z
 * (expandindo H, V e arcos A em curvas cúbicas de Bézier).
 */
export function analisarPathSvg(d: string): SegmentoVetorial[] {
  const tokens = d.match(/[a-zA-Z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g) ?? [];
  const segmentos: SegmentoVetorial[] = [];
  let i = 0;
  let cmd = '';
  let curX = 0;
  let curY = 0;
  let startX = 0;
  let startY = 0;

  const proximoNum = () => {
    const val = Number(tokens[i]);
    i += 1;
    return val;
  };

  while (i < tokens.length) {
    const token = tokens[i];
    if (/^[a-zA-Z]$/.test(token)) {
      cmd = token;
      i += 1;
      if (cmd === 'Z' || cmd === 'z') {
        segmentos.push({ tipo: 'Z' });
        curX = startX;
        curY = startY;
        continue;
      }
    }

    switch (cmd) {
      case 'M': {
        curX = proximoNum();
        curY = proximoNum();
        startX = curX;
        startY = curY;
        segmentos.push({ tipo: 'M', x: curX, y: curY });
        cmd = 'L';
        break;
      }
      case 'L': {
        curX = proximoNum();
        curY = proximoNum();
        segmentos.push({ tipo: 'L', x: curX, y: curY });
        break;
      }
      case 'H': {
        curX = proximoNum();
        segmentos.push({ tipo: 'L', x: curX, y: curY });
        break;
      }
      case 'V': {
        curY = proximoNum();
        segmentos.push({ tipo: 'L', x: curX, y: curY });
        break;
      }
      case 'C': {
        const x1 = proximoNum();
        const y1 = proximoNum();
        const x2 = proximoNum();
        const y2 = proximoNum();
        curX = proximoNum();
        curY = proximoNum();
        segmentos.push({ tipo: 'C', x1, y1, x2, y2, x: curX, y: curY });
        break;
      }
      case 'A': {
        const rx = proximoNum();
        const ry = proximoNum();
        const rot = proximoNum();
        const largeArc = proximoNum();
        const sweep = proximoNum();
        const destX = proximoNum();
        const destY = proximoNum();
        const cubicas = arcoSvgParaCubicas(
          curX,
          curY,
          rx,
          ry,
          rot,
          largeArc,
          sweep,
          destX,
          destY
        );
        for (const c of cubicas) {
          segmentos.push({ tipo: 'C', ...c });
        }
        curX = destX;
        curY = destY;
        break;
      }
      default: {
        i += 1;
        break;
      }
    }
  }

  return segmentos;
}

function retanguloArredondadoParaSegmentos(
  x: number,
  y: number,
  w: number,
  h: number,
  rIn: number
): SegmentoVetorial[] {
  const r = Math.min(rIn, w / 2, h / 2);
  const k = r * 0.5522847498;
  return [
    { tipo: 'M', x: x + r, y },
    { tipo: 'L', x: x + w - r, y },
    { tipo: 'C', x1: x + w - r + k, y1: y, x2: x + w, y2: y + r - k, x: x + w, y: y + r },
    { tipo: 'L', x: x + w, y: y + h - r },
    {
      tipo: 'C',
      x1: x + w,
      y1: y + h - r + k,
      x2: x + w - r + k,
      y2: y + h,
      x: x + w - r,
      y: y + h,
    },
    { tipo: 'L', x: x + r, y: y + h },
    { tipo: 'C', x1: x + r - k, y1: y + h, x2: x, y2: y + h - r + k, x, y: y + h - r },
    { tipo: 'L', x, y: y + r },
    { tipo: 'C', x1: x, y1: y + r - k, x2: x + r - k, y2: y, x: x + r, y },
    { tipo: 'Z' },
  ];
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

function gerarSvgInterno(
  opcoes: OpcoesExportacaoLogo,
  fundo: string | null,
  incluirTextos: boolean
): string {
  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const geo = calcularGeometriaComposicao(opcoes, paleta);
  const camadas = obterCamadasEmblemaSigap(
    opcoes.variante,
    Boolean(opcoes.simplificado),
    false
  );

  const partes: string[] = [];
  partes.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${geo.largura}" height="${geo.altura}" viewBox="0 0 ${geo.largura} ${geo.altura}" fill="none">`
  );
  partes.push(
    `  <title>SIGAP — Logomarca Oficial (${opcoes.modo} / ${opcoes.variante})</title>`
  );
  partes.push(
    `  <desc>Sistema de Gestão de Achados e Perdidos — IFRN Campus Natal - Centro Histórico</desc>`
  );

  if (fundo) {
    partes.push(`  <rect width="${geo.largura}" height="${geo.altura}" fill="${fundo}" />`);
  }

  if (geo.caixaIcone) {
    const c = geo.caixaIcone;
    partes.push(
      `  <rect x="${c.x}" y="${c.y}" width="${c.tamanho}" height="${c.tamanho}" rx="${c.raio}" fill="${c.fill}" stroke="${c.stroke}" stroke-width="1.5" />`
    );
  }

  partes.push(
    `  <g transform="translate(${geo.emblemaX.toFixed(2)} ${geo.emblemaY.toFixed(2)}) scale(${geo.emblemaEscala})">`
  );
  for (const camada of camadas) {
    if (camada.kind === 'path') {
      const regra =
        camada.fillRule === 'evenodd'
          ? ' fill-rule="evenodd" clip-rule="evenodd"'
          : '';
      partes.push(`    <path d="${camada.d}" fill="${camada.fill}"${regra} />`);
    } else {
      partes.push(
        `    <circle cx="${camada.cx}" cy="${camada.cy}" r="${camada.r}" fill="${camada.fill}" />`
      );
    }
  }
  partes.push('  </g>');

  if (geo.divisorVertical) {
    const dv = geo.divisorVertical;
    partes.push(
      `  <rect x="${dv.x}" y="${dv.y}" width="${dv.largura}" height="${dv.altura}" fill="${dv.cor}" opacity="${dv.opacidade}" />`
    );
  }

  if (geo.divisorHorizontal) {
    const dh = geo.divisorHorizontal;
    partes.push(
      `  <rect x="${dh.x}" y="${dh.y}" width="${dh.largura}" height="${dh.altura}" fill="${dh.cor}" opacity="${dh.opacidade}" />`
    );
  }

  if (incluirTextos && geo.textos.length > 0) {
    for (const t of geo.textos) {
      const familiaFonte =
        t.texto === 'SIGAP'
          ? TIPOGRAFIA_SIGAP.marca.stack
          : t.peso >= 700
            ? TIPOGRAFIA_SIGAP.titulo.stack
            : TIPOGRAFIA_SIGAP.corpo.stack;
      const ancora = t.alinhamento === 'center' ? 'middle' : 'start';
      partes.push(
        `  <text x="${t.x}" y="${t.y}" fill="${t.cor}" font-family="${escaparXml(familiaFonte)}" font-size="${t.tamanho}" font-weight="${t.peso}" letter-spacing="${t.espacamento}" text-anchor="${ancora}">${escaparXml(t.texto)}</text>`
      );
    }
  }

  partes.push('</svg>');
  return partes.join('\n');
}

/**
 * Gera SVG vetorial oficial e autônomo da logomarca do SIGAP.
 */
export function gerarSvgLogo(opcoes: OpcoesExportacaoLogo): string {
  const fundo = resolverCorFundoExportacao(opcoes, 'svg');
  return gerarSvgInterno(opcoes, fundo, true);
}

export type OrientacaoComposicaoLogo = 'horizontal' | 'quadrada' | 'vertical';

export interface DadosPreviaEstudioLogo {
  largura: number;
  altura: number;
  orientacao: OrientacaoComposicaoLogo;
  proporcaoRotulo: string;
  dimensoesRotulo: string;
  fundoSvg: string | null;
  fundoJpg: string | null;
  fundoPdf: string | null;
  fundoEscuroPrevia: boolean;
  geometria: GeometriaComposicao;
  camadas: CamadaEmblemaSigap[];
  fontes: {
    marca: string;
    titulo: string;
    corpo: string;
  };
  areaSeguraInstagram: {
    centro: number;
    raioRecorte: number;
    raioSegura: number;
    corGuia: string;
  } | null;
}

/**
 * Calcula exatamente os mesmos vetores, coordenadas, fontes, dimensões e fundos
 * utilizados pelos exportadores (SVG, PNG, JPG, WebP, PDF, EPS, AI) para que a
 * pré-visualização da Central de Downloads seja 100% fiel ao arquivo baixado.
 */
export function obterPreviaEstudioLogo(
  opcoes: OpcoesExportacaoLogo
): DadosPreviaEstudioLogo {
  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const geometria = calcularGeometriaComposicao(opcoes, paleta);
  const camadas = obterCamadasEmblemaSigap(
    opcoes.variante,
    Boolean(opcoes.simplificado),
    false
  );
  const fundoSvg = resolverCorFundoExportacao(opcoes, 'svg');
  const fundoJpg = resolverCorFundoExportacao(opcoes, 'jpg');
  const fundoPdf = resolverCorFundoExportacao(opcoes, 'pdf');

  const orientacao: OrientacaoComposicaoLogo =
    geometria.largura === geometria.altura
      ? 'quadrada'
      : geometria.altura > geometria.largura
        ? 'vertical'
        : 'horizontal';

  const proporcaoRotulo =
    orientacao === 'quadrada'
      ? '1:1'
      : orientacao === 'vertical'
        ? 'Vertical'
        : 'Horizontal';

  const dimensoesRotulo =
    opcoes.modo === 'logo-instagram'
      ? `${geometria.largura} × ${geometria.altura} px`
      : `${geometria.largura} × ${geometria.altura} un.`;

  const varianteClara = opcoes.variante === 'branca' || opcoes.variante === 'clara';
  const fundoEscuroPrevia =
    fundoSvg !== null
      ? fundoSvg.toUpperCase() === PALETA_SIGAP.verdeProfundo.toUpperCase()
      : varianteClara;

  return {
    largura: geometria.largura,
    altura: geometria.altura,
    orientacao,
    proporcaoRotulo,
    dimensoesRotulo,
    fundoSvg,
    fundoJpg,
    fundoPdf,
    fundoEscuroPrevia,
    geometria,
    camadas,
    fontes: {
      marca: TIPOGRAFIA_SIGAP.marca.stack,
      titulo: TIPOGRAFIA_SIGAP.titulo.stack,
      corpo: TIPOGRAFIA_SIGAP.corpo.stack,
    },
    areaSeguraInstagram:
      opcoes.modo === 'logo-instagram'
        ? {
            centro: LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx / 2,
            raioRecorte: LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx / 2 - 4,
            raioSegura: LOGO_INSTAGRAM_SIGAP_CONFIG.raioAreaSeguraPx,
            corGuia: fundoEscuroPrevia
              ? PALETA_SIGAP.verdeDestaqueEscuro
              : PALETA_SIGAP.verdeHistorico,
          }
        : null,
  };
}

function desenharSegmentosJsPdf(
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

function gerarDocumentoVetorialJsPdf(
  opcoes: OpcoesExportacaoLogo,
  formato: 'pdf' | 'ai'
): Blob {
  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const geo = calcularGeometriaComposicao(opcoes, paleta);
  const camadas = obterCamadasEmblemaSigap(
    opcoes.variante,
    Boolean(opcoes.simplificado),
    false
  );
  const fundo = resolverCorFundoExportacao(opcoes, formato);

  const doc = new jsPDF({
    orientation: geo.largura >= geo.altura ? 'landscape' : 'portrait',
    unit: 'pt',
    format: [geo.largura, geo.altura],
    compress: false,
  });

  doc.setProperties({
    title: `SIGAP — Logomarca Oficial (${opcoes.modo} / ${opcoes.variante})`,
    subject: 'Identidade Visual Oficial — IFRN Campus Natal - Centro Histórico',
    author: 'SIGAP · IFRN Campus Natal – Centro Histórico',
    creator:
      formato === 'ai'
        ? 'Adobe Illustrator Compatible Vector (SIGAP)'
        : 'SIGAP Brand Kit Exporter',
  });

  if (fundo) {
    const [r, g, b] = hexParaRgb(fundo);
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, geo.largura, geo.altura, 'F');
  }

  if (geo.caixaIcone) {
    const c = geo.caixaIcone;
    const [fr, fg, fb] = hexParaRgb(c.fill);
    const [sr, sg, sb] = hexParaRgb(c.stroke);
    doc.setFillColor(fr, fg, fb);
    doc.setDrawColor(sr, sg, sb);
    doc.setLineWidth(1.5);
    doc.roundedRect(c.x, c.y, c.tamanho, c.tamanho, c.raio, c.raio, 'FD');
  }

  for (const camada of camadas) {
    const [r, g, b] = hexParaRgb(camada.fill);
    doc.setFillColor(r, g, b);
    if (camada.kind === 'path') {
      const segs = analisarPathSvg(camada.d);
      desenharSegmentosJsPdf(
        doc,
        segs,
        geo.emblemaX,
        geo.emblemaY,
        geo.emblemaEscala,
        camada.fillRule ?? 'nonzero'
      );
    } else {
      const segs = circuloParaSegmentos(camada.cx, camada.cy, camada.r);
      desenharSegmentosJsPdf(doc, segs, geo.emblemaX, geo.emblemaY, geo.emblemaEscala);
    }
  }

  if (geo.divisorVertical) {
    const dv = geo.divisorVertical;
    const [r, g, b] = hexParaRgb(dv.cor);
    doc.setFillColor(r, g, b);
    doc.rect(dv.x, dv.y, dv.largura, dv.altura, 'F');
  }

  if (geo.divisorHorizontal) {
    const dh = geo.divisorHorizontal;
    const [r, g, b] = hexParaRgb(dh.cor);
    doc.setFillColor(r, g, b);
    doc.rect(dh.x, dh.y, dh.largura, dh.altura, 'F');
  }

  for (const t of geo.textos) {
    const [r, g, b] = hexParaRgb(t.cor);
    doc.setTextColor(r, g, b);
    doc.setFont('helvetica', t.peso >= 700 ? 'bold' : 'normal');
    doc.setFontSize(t.tamanho);
    doc.text(t.texto, t.x, t.y, {
      align: t.alinhamento === 'center' ? 'center' : 'left',
      charSpace: t.espacamento * 0.45,
    });
  }

  const buffer = doc.output('arraybuffer');
  const mimeType = formato === 'ai' ? 'application/illustrator' : 'application/pdf';
  return new Blob([buffer], { type: mimeType });
}

/**
 * Gera documento PDF vetorial puro editável.
 */
export function gerarPdfLogo(opcoes: OpcoesExportacaoLogo): Blob {
  return gerarDocumentoVetorialJsPdf(opcoes, 'pdf');
}

/**
 * Gera arquivo `.ai` vetorial estruturado em PDF/PostScript compatível com Adobe Illustrator,
 * Affinity Designer, CorelDRAW e Inkscape.
 */
export function gerarAiLogo(opcoes: OpcoesExportacaoLogo): Blob {
  return gerarDocumentoVetorialJsPdf(opcoes, 'ai');
}

function escaparPostScriptLatin1(texto: string): string {
  let out = '';
  for (const ch of texto) {
    const code = ch.charCodeAt(0);
    if (ch === '\\') {
      out += '\\\\';
    } else if (ch === '(') {
      out += '\\(';
    } else if (ch === ')') {
      out += '\\)';
    } else if (code === 0x2022) {
      // Bullet • -> middle dot em Latin1 (\267)
      out += '\\267';
    } else if (code === 0x2013 || code === 0x2014) {
      out += '-';
    } else if (code >= 32 && code <= 126) {
      out += ch;
    } else if (code >= 160 && code <= 255) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else {
      out += ' ';
    }
  }
  return out;
}

function segmentosParaPostScript(
  segmentos: SegmentoVetorial[],
  ox: number,
  oy: number,
  escala: number,
  alturaTotal: number
): string[] {
  const linhas: string[] = ['newpath'];
  const fmt = (n: number) => n.toFixed(3);
  const px = (x: number) => ox + x * escala;
  const py = (y: number) => alturaTotal - (oy + y * escala);

  for (const seg of segmentos) {
    if (seg.tipo === 'M') {
      linhas.push(`  ${fmt(px(seg.x))} ${fmt(py(seg.y))} moveto`);
    } else if (seg.tipo === 'L') {
      linhas.push(`  ${fmt(px(seg.x))} ${fmt(py(seg.y))} lineto`);
    } else if (seg.tipo === 'C') {
      linhas.push(
        `  ${fmt(px(seg.x1))} ${fmt(py(seg.y1))} ${fmt(px(seg.x2))} ${fmt(py(seg.y2))} ${fmt(px(seg.x))} ${fmt(py(seg.y))} curveto`
      );
    } else if (seg.tipo === 'Z') {
      linhas.push('  closepath');
    }
  }
  return linhas;
}

/**
 * Gera arquivo EPS (Encapsulated PostScript Level 2) 100% vetorial para gráficas e editores.
 */
export function gerarEpsLogo(opcoes: OpcoesExportacaoLogo): string {
  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const geo = calcularGeometriaComposicao(opcoes, paleta);
  const camadas = obterCamadasEmblemaSigap(
    opcoes.variante,
    Boolean(opcoes.simplificado),
    false
  );
  const fundo = resolverCorFundoExportacao(opcoes, 'eps');

  const w = Math.ceil(geo.largura);
  const h = Math.ceil(geo.altura);
  const corPs = (hex: string) => {
    const [r, g, b] = hexParaRgb(hex);
    return `${(r / 255).toFixed(4)} ${(g / 255).toFixed(4)} ${(b / 255).toFixed(4)} setrgbcolor`;
  };

  const ps: string[] = [
    '%!PS-Adobe-3.0 EPSF-3.0',
    `%%BoundingBox: 0 0 ${w} ${h}`,
    `%%HiResBoundingBox: 0.0 0.0 ${geo.largura.toFixed(2)} ${geo.altura.toFixed(2)}`,
    `%%Title: SIGAP - Logomarca Oficial (${opcoes.modo} / ${opcoes.variante})`,
    '%%Creator: SIGAP - IFRN Campus Natal - Centro Historico',
    '%%LanguageLevel: 2',
    '%%Pages: 1',
    '%%EndComments',
    '%%BeginProlog',
    '/ReencodeISOLatin1 {',
    '  findfont dup length dict begin',
    '    { 1 index /FID ne { def } { pop pop } ifelse } forall',
    '    /Encoding ISOLatin1Encoding def',
    '    currentdict',
    '  end',
    '  definefont pop',
    '} bind def',
    '/SIGAP-Bold /Helvetica-Bold ReencodeISOLatin1',
    '/SIGAP-Regular /Helvetica ReencodeISOLatin1',
    '%%EndProlog',
    'gsave',
  ];

  if (fundo) {
    ps.push(corPs(fundo));
    ps.push(`newpath 0 0 moveto ${geo.largura} 0 lineto ${geo.largura} ${geo.altura} lineto 0 ${geo.altura} lineto closepath fill`);
  }

  if (geo.caixaIcone) {
    const c = geo.caixaIcone;
    const segs = retanguloArredondadoParaSegmentos(c.x, c.y, c.tamanho, c.tamanho, c.raio);
    ps.push(corPs(c.fill));
    ps.push(...segmentosParaPostScript(segs, 0, 0, 1, geo.altura));
    ps.push('gsave fill grestore');
    ps.push(corPs(c.stroke));
    ps.push('1.5 setlinewidth stroke');
  }

  for (const camada of camadas) {
    ps.push(corPs(camada.fill));
    if (camada.kind === 'path') {
      const segs = analisarPathSvg(camada.d);
      ps.push(
        ...segmentosParaPostScript(segs, geo.emblemaX, geo.emblemaY, geo.emblemaEscala, geo.altura)
      );
      ps.push(camada.fillRule === 'evenodd' ? 'eofill' : 'fill');
    } else {
      const segs = circuloParaSegmentos(camada.cx, camada.cy, camada.r);
      ps.push(
        ...segmentosParaPostScript(segs, geo.emblemaX, geo.emblemaY, geo.emblemaEscala, geo.altura)
      );
      ps.push('fill');
    }
  }

  if (geo.divisorVertical) {
    const dv = geo.divisorVertical;
    const yBottom = geo.altura - (dv.y + dv.altura);
    ps.push(corPs(dv.cor));
    ps.push(
      `newpath ${dv.x} ${yBottom} moveto ${dv.x + dv.largura} ${yBottom} lineto ${dv.x + dv.largura} ${yBottom + dv.altura} lineto ${dv.x} ${yBottom + dv.altura} lineto closepath fill`
    );
  }

  if (geo.divisorHorizontal) {
    const dh = geo.divisorHorizontal;
    const yBottom = geo.altura - (dh.y + dh.altura);
    ps.push(corPs(dh.cor));
    ps.push(
      `newpath ${dh.x} ${yBottom} moveto ${dh.x + dh.largura} ${yBottom} lineto ${dh.x + dh.largura} ${yBottom + dh.altura} lineto ${dh.x} ${yBottom + dh.altura} lineto closepath fill`
    );
  }

  for (const t of geo.textos) {
    const fontePs = t.peso >= 700 ? '/SIGAP-Bold' : '/SIGAP-Regular';
    const textoPs = escaparPostScriptLatin1(t.texto);
    const yPs = (geo.altura - t.y).toFixed(2);
    ps.push(corPs(t.cor));
    ps.push(`${fontePs} findfont ${t.tamanho} scalefont setfont`);
    if (t.alinhamento === 'center') {
      ps.push(
        `(${textoPs}) dup stringwidth pop 2 div ${t.x.toFixed(2)} exch sub ${yPs} moveto show`
      );
    } else {
      ps.push(`${t.x.toFixed(2)} ${yPs} moveto (${textoPs}) show`);
    }
  }

  ps.push('grestore', '%%Trailer', '%%EOF');
  return ps.join('\n');
}

function carregarImagemDeSvg(svgTexto: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgTexto], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Falha ao rasterizar emblema SVG para imagem.'));
    };
    img.src = url;
  });
}

/**
 * Renderiza a logomarca em HTML5 Canvas (4x DPI) com tipografia carregada no documento
 * e exporta em PNG, JPG ou WebP.
 */
export async function gerarImagemLogo(
  opcoes: OpcoesExportacaoLogo,
  formato: 'png' | 'jpg' | 'webp'
): Promise<Blob> {
  if (typeof document === 'undefined') {
    throw new Error('Exportação raster requer ambiente de navegador.');
  }

  if (document.fonts?.ready) {
    await document.fonts.ready;
  }

  const paleta = PALETA_EXPORTACAO_SIGAP[opcoes.variante];
  const geo = calcularGeometriaComposicao(opcoes, paleta);
  const fundo = resolverCorFundoExportacao(opcoes, formato);
  const escala =
    opcoes.modo === 'logo-instagram'
      ? 1
      : opcoes.modo === 'emblema' || opcoes.modo === 'app-icone'
        ? 6
        : 4;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(geo.largura * escala);
  canvas.height = Math.round(geo.altura * escala);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível para exportar imagem da logomarca.');
  }
  ctx.scale(escala, escala);

  // Renderiza apenas geometria vetorial (sem <text>) via SVG para nitidez absoluta,
  // evitando perda de fontes externas dentro de SVG isolado.
  const svgSomenteFormas = gerarSvgInterno(opcoes, fundo, false);
  const img = await carregarImagemDeSvg(svgSomenteFormas);
  ctx.drawImage(img, 0, 0, geo.largura, geo.altura);

  const ctxComTracking = ctx as CanvasRenderingContext2D & { letterSpacing?: string };

  for (const t of geo.textos) {
    const familiaFonte =
      t.texto === 'SIGAP'
        ? TIPOGRAFIA_SIGAP.marca.stack
        : t.peso >= 700
          ? TIPOGRAFIA_SIGAP.titulo.stack
          : TIPOGRAFIA_SIGAP.corpo.stack;
    ctx.fillStyle = t.cor;
    ctx.textAlign = t.alinhamento;
    ctx.textBaseline = 'alphabetic';
    ctx.font = `${t.peso} ${t.tamanho}px ${familiaFonte}`;
    if ('letterSpacing' in ctxComTracking) {
      ctxComTracking.letterSpacing = `${t.espacamento}px`;
    }
    ctx.fillText(t.texto, t.x, t.y);
  }

  const mime =
    formato === 'png' ? 'image/png' : formato === 'jpg' ? 'image/jpeg' : 'image/webp';
  const qualidade = formato === 'png' ? undefined : 0.96;

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Falha ao codificar imagem ${formato.toUpperCase()}.`));
          return;
        }
        resolve(blob);
      },
      mime,
      qualidade
    );
  });
}

/**
 * Gera o Blob pronto para download de qualquer formato suportado da logomarca.
 */
export async function gerarArquivoLogo(
  opcoes: OpcoesExportacaoLogo,
  formato: FormatoLogo
): Promise<Blob> {
  switch (formato) {
    case 'svg':
      return new Blob([gerarSvgLogo(opcoes)], {
        type: 'image/svg+xml;charset=utf-8',
      });
    case 'pdf':
      return gerarPdfLogo(opcoes);
    case 'ai':
      return gerarAiLogo(opcoes);
    case 'eps':
      return new Blob([gerarEpsLogo(opcoes)], {
        type: 'application/postscript;charset=utf-8',
      });
    case 'png':
    case 'jpg':
    case 'webp':
      return gerarImagemLogo(opcoes, formato);
  }
}

const TABELA_CRC32 = (() => {
  const tabela = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    tabela[n] = c >>> 0;
  }
  return tabela;
})();

function calcularCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    crc = TABELA_CRC32[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

export interface EntradaZip {
  caminho: string;
  dados: Uint8Array;
}

/**
 * Empacota arquivos em um arquivo PKZIP padrão (método Store + CRC-32 + UTF-8)
 * sem dependências externas.
 */
export function criarPacoteZip(entradas: EntradaZip[]): Blob {
  const encoder = new TextEncoder();
  const agora = new Date();
  const dosTempo =
    ((agora.getHours() & 0x1f) << 11) |
    ((agora.getMinutes() & 0x3f) << 5) |
    ((agora.getSeconds() >> 1) & 0x1f);
  const dosData =
    (((Math.max(1980, agora.getFullYear()) - 1980) & 0x7f) << 9) |
    (((agora.getMonth() + 1) & 0xf) << 5) |
    (agora.getDate() & 0x1f);

  const partesLocais: Uint8Array[] = [];
  const partesCentrais: Uint8Array[] = [];
  let offset = 0;

  for (const entrada of entradas) {
    const nomeBytes = encoder.encode(entrada.caminho);
    const dados = entrada.dados;
    const crc = calcularCrc32(dados);

    // Local File Header (30 bytes + nome)
    const cabLocal = new Uint8Array(30 + nomeBytes.length);
    const dvLocal = new DataView(cabLocal.buffer);
    dvLocal.setUint32(0, 0x04034b50, true);
    dvLocal.setUint16(4, 20, true); // versão mínima 2.0
    dvLocal.setUint16(6, 0x0800, true); // UTF-8
    dvLocal.setUint16(8, 0, true); // Store (sem compressão)
    dvLocal.setUint16(10, dosTempo, true);
    dvLocal.setUint16(12, dosData, true);
    dvLocal.setUint32(14, crc, true);
    dvLocal.setUint32(18, dados.length, true);
    dvLocal.setUint32(22, dados.length, true);
    dvLocal.setUint16(26, nomeBytes.length, true);
    dvLocal.setUint16(28, 0, true);
    cabLocal.set(nomeBytes, 30);

    partesLocais.push(cabLocal, dados);

    // Central Directory Header (46 bytes + nome)
    const cabCentral = new Uint8Array(46 + nomeBytes.length);
    const dvCentral = new DataView(cabCentral.buffer);
    dvCentral.setUint32(0, 0x02014b50, true);
    dvCentral.setUint16(4, 20, true);
    dvCentral.setUint16(6, 20, true);
    dvCentral.setUint16(8, 0x0800, true);
    dvCentral.setUint16(10, 0, true);
    dvCentral.setUint16(12, dosTempo, true);
    dvCentral.setUint16(14, dosData, true);
    dvCentral.setUint32(16, crc, true);
    dvCentral.setUint32(20, dados.length, true);
    dvCentral.setUint32(24, dados.length, true);
    dvCentral.setUint16(28, nomeBytes.length, true);
    dvCentral.setUint16(30, 0, true);
    dvCentral.setUint16(32, 0, true);
    dvCentral.setUint16(34, 0, true);
    dvCentral.setUint16(36, 0, true);
    dvCentral.setUint32(38, 0, true);
    dvCentral.setUint32(42, offset, true);
    cabCentral.set(nomeBytes, 46);

    partesCentrais.push(cabCentral);
    offset += cabLocal.length + dados.length;
  }

  let tamanhoCentral = 0;
  for (const parte of partesCentrais) {
    tamanhoCentral += parte.length;
  }

  const fimCentral = new Uint8Array(22);
  const dvFim = new DataView(fimCentral.buffer);
  dvFim.setUint32(0, 0x06054b50, true);
  dvFim.setUint16(4, 0, true);
  dvFim.setUint16(6, 0, true);
  dvFim.setUint16(8, entradas.length, true);
  dvFim.setUint16(10, entradas.length, true);
  dvFim.setUint32(12, tamanhoCentral, true);
  dvFim.setUint32(16, offset, true);
  dvFim.setUint16(20, 0, true);

  const blobParts: BlobPart[] = [...partesLocais, ...partesCentrais, fimCentral].map(
    (u8) => u8.slice().buffer
  );
  return new Blob(blobParts, { type: 'application/zip' });
}

/**
 * Gera um ZIP contendo todos os 7 formatos (SVG, PDF, EPS, AI, PNG, JPG, WebP)
 * de uma versão/variante específica da logomarca.
 */
export async function gerarPacoteZipVersao(
  opcoes: OpcoesExportacaoLogo,
  nomePasta = 'sigap-logo'
): Promise<Blob> {
  const formatos: FormatoLogo[] = ['svg', 'pdf', 'eps', 'ai', 'png', 'jpg', 'webp'];
  const entradas: EntradaZip[] = [];

  for (const formato of formatos) {
    const blob = await gerarArquivoLogo(opcoes, formato);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    entradas.push({
      caminho: `${nomePasta}/${montarNomeArquivoLogo(opcoes, formato)}`,
      dados: bytes,
    });
  }

  return criarPacoteZip(entradas);
}

/**
 * Gera o Kit Completo da Marca SIGAP em ZIP organizado por pastas com todas as
 * 8 versões normativas + variações complementares em SVG, PDF, EPS, AI, PNG, JPG e WebP.
 */
export async function gerarKitCompletoMarcaZip(
  aoProgresso?: (atual: number, total: number) => void
): Promise<Blob> {
  const todosPresets = [...PRESETS_VERSOES_OFICIAIS, ...EXTRAS_KIT_COMPLETO];
  const formatos: FormatoLogo[] = ['svg', 'pdf', 'eps', 'ai', 'png', 'jpg', 'webp'];
  const total = todosPresets.length * formatos.length;
  let atual = 0;

  const entradas: EntradaZip[] = [];
  const encoder = new TextEncoder();

  const guiaTexto = [
    `KIT OFICIAL DE IDENTIDADE VISUAL — SIGAP v${VERSAO_IDENTIDADE_VISUAL}`,
    'Sistema de Gestão de Achados & Perdidos — IFRN Campus Natal - Centro Histórico',
    `Conceito: "${CONCEITO_MARCA_SIGAP}"`,
    '================================================================================',
    '',
    'CONTEÚDO DO PACOTE:',
    ...todosPresets.map(
      (p) => `- ${p.id}/ (${p.titulo}: ${p.subtitulo})`
    ),
    '',
    'FORMATOS INCLUSOS EM CADA PASTA:',
    '- .svg  : Vetor escalável web e edição livre (Figma, Illustrator, Inkscape)',
    '- .pdf  : Documento vetorial de alta precisão para impressão',
    '- .eps  : PostScript vetorial para gráficas e CorelDRAW',
    '- .ai   : Arquivo vetorial compatível com Adobe Illustrator',
    '- .png  : Imagem raster em alta resolução (4x/6x) com fundo transparente',
    '- .jpg  : Imagem raster em alta resolução com fundo aplicado',
    '- .webp : Imagem moderna leve com transparência para web',
    '',
    `PALETA CROMÁTICA OFICIAL v${VERSAO_IDENTIDADE_VISUAL}:`,
    `- Verde profundo      : ${PALETA_SIGAP.verdeProfundo} (superfícies escuras / PWA / fundo claro-sobre-escuro)`,
    `- Verde histórico     : ${PALETA_SIGAP.verdeHistorico} (estrutura da marca e cabeçalhos)`,
    `- Verde de ação       : ${PALETA_SIGAP.verdeAcao} (ações primárias e destaques)`,
    `- Vermelho institucional: ${PALETA_SIGAP.vermelhoInstitucional} (acento complementar e pino SIGAP)`,
    `- Vermelho complementar: ${PALETA_SIGAP.vermelhoComplementar} (texto e destaques AA no tema claro)`,
    `- Vermelho claro      : ${PALETA_SIGAP.vermelhoClaro} (destaques sobre verde profundo no tema escuro)`,
    `- Azul patrimonial    : ${PALETA_SIGAP.azulPatrimonio} (informação e conferência)`,
    `- Branco / Cinza neutro: ${PALETA_SIGAP.branco} / ${PALETA_SIGAP.cinzaNeutro} (superfícies do tema claro)`,
    `- Areia arquitetônica : ${PALETA_SIGAP.areiaArquitetonica} (assinaturas editoriais e filete tricolor)`,
    '',
    'SISTEMA TIPOGRÁFICO (5 FAMÍLIAS):',
    '- Plus Jakarta Sans (800): Palavra SIGAP e assinatura da marca',
    '- Manrope (600, 700, 800): Títulos principais, seções e subtítulos',
    '- Inter (400, 500, 600): Textos, formulários, botões e metadados',
    '- JetBrains Mono (500–700): Códigos SIG-XXXX, IDs, versões e hexes',
    `- Fraunces (500 Italic): Restrita a "${CONCEITO_MARCA_SIGAP}"`,
    '',
    'Criado e desenvolvido por Victor Batista e Erick Santana — SEAC & COAPAC (Sala D3).',
  ].join('\n');

  entradas.push({
    caminho: 'kit-marca-sigap/LEIA-ME-GUIA-DE-USO.txt',
    dados: encoder.encode(guiaTexto),
  });

  for (const preset of todosPresets) {
    for (const formato of formatos) {
      const blob = await gerarArquivoLogo(preset.opcoes, formato);
      const bytes = new Uint8Array(await blob.arrayBuffer());
      entradas.push({
        caminho: `kit-marca-sigap/${preset.id}/${preset.arquivoBase}.${formato}`,
        dados: bytes,
      });
      atual += 1;
      aoProgresso?.(atual, total);
    }
  }

  return criarPacoteZip(entradas);
}

/**
 * Dispara o download de um Blob no navegador de forma segura.
 */
export function dispararDownloadArquivo(blob: Blob, nomeArquivo: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = nomeArquivo;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Baixa o PDF oficial da Identidade Visual do SIGAP via Blob,
 * evitando bloqueios de navegação em iframe ou interceptação por Service Worker.
 */
export async function baixarGuiaIdentidadeVisualPdf(): Promise<void> {
  const nomeArquivo = ARQUIVO_MANUAL_IDENTIDADE_PDF;
  const fontes = [
    '/api/identidade-visual.pdf',
    `/${nomeArquivo}`,
  ];

  for (const url of fontes) {
    try {
      const resp = await fetch(url, { cache: 'no-store' });
      if (!resp.ok) continue;
      const bytes = await resp.arrayBuffer();
      const cabecalho = new TextDecoder('ascii').decode(bytes.slice(0, 5));
      if (cabecalho !== '%PDF-') continue;

      const blob = new Blob([bytes], { type: 'application/pdf' });
      dispararDownloadArquivo(blob, nomeArquivo);
      return;
    } catch {
      // tenta a próxima fonte
    }
  }

  throw new Error('Não foi possível baixar o PDF da Identidade Visual.');
}

