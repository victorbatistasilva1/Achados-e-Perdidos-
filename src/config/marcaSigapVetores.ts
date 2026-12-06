export type ModoLogoSigap =
  | 'emblema'
  | 'horizontal'
  | 'vertical'
  | 'completo'
  | 'app-icone';

export type VarianteLogoSigap =
  | 'padrao'
  | 'clara'
  | 'mono-verde'
  | 'branca'
  | 'preta';

export interface PaletaLogoSigap {
  primaria: string;
  secundaria: string;
  destaque: string;
  detalheVermelho: string;
  textoNome: string;
  textoLema: string;
  textoCampus: string;
  divisor: string;
}

export type CamadaEmblemaSigap =
  | {
      kind: 'path';
      grupo: 'arco' | 'pino' | 'fachada' | 'trilhos';
      d: string;
      fill: string;
      fillRule?: 'evenodd' | 'nonzero';
    }
  | {
      kind: 'circle';
      grupo: 'pino';
      cx: number;
      cy: number;
      r: number;
      fill: string;
    };

/** Cores sólidas oficiais usadas em arquivos exportados (SVG, PDF, EPS, AI, PNG, JPG, WebP). */
export const PALETA_EXPORTACAO_SIGAP: Record<VarianteLogoSigap, PaletaLogoSigap> = {
  padrao: {
    primaria: '#075234',
    secundaria: '#087B49',
    destaque: '#159957',
    detalheVermelho: '#C52B40',
    textoNome: '#075234',
    textoLema: '#075234',
    textoCampus: '#087B49',
    divisor: '#159957',
  },
  clara: {
    primaria: '#F5F5EF',
    secundaria: '#D5E9DC',
    destaque: '#34D399',
    detalheVermelho: '#F87171',
    textoNome: '#FFFFFF',
    textoLema: '#D5E9DC',
    textoCampus: '#B7DEC9',
    divisor: '#34D399',
  },
  'mono-verde': {
    primaria: '#087B49',
    secundaria: '#087B49',
    destaque: '#087B49',
    detalheVermelho: '#087B49',
    textoNome: '#087B49',
    textoLema: '#087B49',
    textoCampus: '#087B49',
    divisor: '#087B49',
  },
  branca: {
    primaria: '#FFFFFF',
    secundaria: '#FFFFFF',
    destaque: '#FFFFFF',
    detalheVermelho: '#FFFFFF',
    textoNome: '#FFFFFF',
    textoLema: '#FFFFFF',
    textoCampus: '#FFFFFF',
    divisor: '#FFFFFF',
  },
  preta: {
    primaria: '#111827',
    secundaria: '#111827',
    destaque: '#111827',
    detalheVermelho: '#111827',
    textoNome: '#111827',
    textoLema: '#111827',
    textoCampus: '#111827',
    divisor: '#111827',
  },
};

/** Variantes com variáveis CSS na variante padrão para acompanhar o modo claro/escuro da interface. */
export const CORES_UI_SIGAP: Record<
  VarianteLogoSigap,
  Pick<PaletaLogoSigap, 'primaria' | 'secundaria' | 'destaque' | 'detalheVermelho'>
> = {
  padrao: {
    primaria: 'var(--logo-sigap-primaria, #075234)',
    secundaria: 'var(--logo-sigap-secundaria, #087B49)',
    destaque: 'var(--logo-sigap-destaque, #159957)',
    detalheVermelho: 'var(--logo-sigap-vermelho, #C52B40)',
  },
  clara: PALETA_EXPORTACAO_SIGAP.clara,
  'mono-verde': PALETA_EXPORTACAO_SIGAP['mono-verde'],
  branca: PALETA_EXPORTACAO_SIGAP.branca,
  preta: PALETA_EXPORTACAO_SIGAP.preta,
};

export const EMBLEMA_VIEWBOX = '0 0 120 112';
export const EMBLEMA_LARGURA = 120;
export const EMBLEMA_ALTURA = 112;

export const PATH_PINO_SIGAP =
  'M60 6.5C53.37 6.5 48 11.87 48 18.5C48 26.6 60 36.5 60 36.5C60 36.5 72 26.6 72 18.5C72 11.87 66.63 6.5 60 6.5ZM60 13.7A4.8 4.8 0 1 0 60 23.3A4.8 4.8 0 1 0 60 13.7Z';

export const PATH_FACHADA_COMPLETA =
  'M53.2 43.5 C54.2 40.4 56.9 38.8 60 38.8 C63.1 38.8 65.8 40.4 66.8 43.5 H71.2 V46.2 H94.2 V48.4 H92.5 V69 H94.8 V71.5 H25.2 V69 H27.5 V48.4 H25.8 V46.2 H48.8 V43.5 Z M54.8 71.5 V59.2 A5.2 5.2 0 0 1 65.2 59.2 V71.5 Z M56.8 53.6 V48.2 A3.2 3.2 0 0 1 63.2 48.2 V53.6 Z M30.5 49.6 H33.9 V55.6 H30.5 Z M36.6 49.6 H40 V55.6 H36.6 Z M42.7 49.6 H46.1 V55.6 H42.7 Z M30.5 58.6 H33.9 V66.4 H30.5 Z M36.6 58.6 H40 V66.4 H36.6 Z M42.7 58.6 H46.1 V66.4 H42.7 Z M73.9 49.6 H77.3 V55.6 H73.9 Z M80 49.6 H83.4 V55.6 H80 Z M86.1 49.6 H89.5 V55.6 H86.1 Z M73.9 58.6 H77.3 V66.4 H73.9 Z M80 58.6 H83.4 V66.4 H80 Z M86.1 58.6 H89.5 V66.4 H86.1 Z';

export const PATH_FACHADA_SIMPLIFICADA =
  'M53.2 43.5 C54.2 40.4 56.9 38.8 60 38.8 C63.1 38.8 65.8 40.4 66.8 43.5 H71.2 V46.2 H94.2 V48.4 H92.5 V69 H94.8 V71.5 H25.2 V69 H27.5 V48.4 H25.8 V46.2 H48.8 V43.5 Z M54.8 71.5 V59.2 A5.2 5.2 0 0 1 65.2 59.2 V71.5 Z M34 52 H43.5 V64 H34 Z M76.5 52 H86 V64 H76.5 Z';

export const PATHS_ARCO_COMPLETO = [
  {
    d: 'M15.24 59.30 A45 45 0 0 1 19.90 43.57 L28.82 48.11 A35 35 0 0 0 25.19 60.34 Z',
    cor: 'primaria' as const,
  },
  {
    d: 'M21.03 41.50 A45 45 0 0 1 31.68 29.03 L37.97 36.80 A35 35 0 0 0 29.69 46.50 Z',
    cor: 'destaque' as const,
  },
  {
    d: 'M33.55 27.60 A45 45 0 0 1 46.09 21.20 L49.18 30.71 A35 35 0 0 0 39.43 35.69 Z',
    cor: 'secundaria' as const,
  },
  {
    d: 'M73.91 21.20 A45 45 0 0 1 86.45 27.60 L80.57 35.69 A35 35 0 0 0 70.82 30.71 Z',
    cor: 'primaria' as const,
  },
  {
    d: 'M88.32 29.03 A45 45 0 0 1 98.97 41.50 L90.31 46.50 A35 35 0 0 0 82.03 36.80 Z',
    cor: 'primaria' as const,
  },
  {
    d: 'M100.10 43.57 A45 45 0 0 1 104.76 59.30 L94.81 60.34 A35 35 0 0 0 91.18 48.11 Z',
    cor: 'secundaria' as const,
  },
];

export const PATHS_ARCO_SIMPLIFICADO = [
  {
    d: 'M15.44 57.74 A45 45 0 0 1 43.87 22.00 L47.82 32.26 A34 34 0 0 0 26.33 59.27 Z',
    cor: 'destaque' as const,
  },
  {
    d: 'M76.13 22.00 A45 45 0 0 1 104.56 57.74 L93.67 59.27 A34 34 0 0 0 72.18 32.26 Z',
    cor: 'primaria' as const,
  },
];

export const PATHS_TRILHOS_COMPLETO = [
  {
    d: 'M47.8 71.5 C43.5 81 30 92.5 14 101.2 L17.6 102.6 C33.5 93.8 45.8 82.4 50.8 71.5 Z',
    cor: 'secundaria' as const,
  },
  {
    d: 'M57.6 71.5 C53.8 81.8 45.2 93.4 36.2 103.5 L40.6 104 C49.5 94 57.2 82.4 60.8 71.5 Z',
    cor: 'secundaria' as const,
  },
  { d: 'M43.8 74.8 H55.6 L54.6 76.7 H42.1 Z', cor: 'primaria' as const },
  { d: 'M37.8 80.2 H52.4 L51.1 82.5 H35.5 Z', cor: 'primaria' as const },
  { d: 'M30.5 86.2 H48.2 L46.6 89.0 H27.5 Z', cor: 'primaria' as const },
  { d: 'M21.4 93.2 H43.4 L41.4 96.5 H17.4 Z', cor: 'primaria' as const },
  {
    d: 'M64.2 71.5 H94.8 C89.2 82.5 77.6 94.2 63.4 103.8 H44.4 C53.6 94.2 60.4 83.4 64.2 71.5 Z',
    cor: 'primaria' as const,
  },
];

export const PATHS_TRILHOS_SIMPLIFICADO = [
  {
    d: 'M47.8 71.5 C43.5 81 30 92.5 14 101.2 L17.6 102.6 C33.5 93.8 45.8 82.4 50.8 71.5 Z',
    cor: 'secundaria' as const,
  },
  {
    d: 'M57.6 71.5 C53.8 81.8 45.2 93.4 36.2 103.5 L40.6 104 C49.5 94 57.2 82.4 60.8 71.5 Z',
    cor: 'secundaria' as const,
  },
  { d: 'M41.5 76.2 H54.8 L53.4 78.6 H39.2 Z', cor: 'primaria' as const },
  { d: 'M33.2 83.2 H50.2 L48.4 86.2 H29.8 Z', cor: 'primaria' as const },
  { d: 'M21.8 92.2 H44.2 L41.8 95.8 H17.4 Z', cor: 'primaria' as const },
  {
    d: 'M64.2 71.5 H94.8 C89.2 82.5 77.6 94.2 63.4 103.8 H44.4 C53.6 94.2 60.4 83.4 64.2 71.5 Z',
    cor: 'primaria' as const,
  },
];

/**
 * Retorna a lista ordenada de camadas vetoriais do símbolo oficial do SIGAP
 * para renderização em React ou exportação para SVG/PDF/EPS/AI/PNG/JPG/WebP.
 */
export function obterCamadasEmblemaSigap(
  variante: VarianteLogoSigap,
  simplificado = false,
  usarVariaveisCss = false
): CamadaEmblemaSigap[] {
  const paleta = usarVariaveisCss
    ? CORES_UI_SIGAP[variante]
    : PALETA_EXPORTACAO_SIGAP[variante];
  const mostrarDetalheVermelho =
    (variante === 'padrao' || variante === 'clara') && !simplificado;

  const camadas: CamadaEmblemaSigap[] = [];

  const arcos = simplificado ? PATHS_ARCO_SIMPLIFICADO : PATHS_ARCO_COMPLETO;
  for (const seg of arcos) {
    camadas.push({
      kind: 'path',
      grupo: 'arco',
      d: seg.d,
      fill: paleta[seg.cor],
    });
  }

  camadas.push({
    kind: 'path',
    grupo: 'pino',
    d: PATH_PINO_SIGAP,
    fill: paleta.destaque,
    fillRule: 'evenodd',
  });

  if (mostrarDetalheVermelho) {
    camadas.push({
      kind: 'circle',
      grupo: 'pino',
      cx: 60,
      cy: 18.5,
      r: 2.1,
      fill: paleta.detalheVermelho,
    });
  }

  camadas.push({
    kind: 'path',
    grupo: 'fachada',
    d: simplificado ? PATH_FACHADA_SIMPLIFICADA : PATH_FACHADA_COMPLETA,
    fill: paleta.primaria,
    fillRule: 'evenodd',
  });

  const trilhos = simplificado ? PATHS_TRILHOS_SIMPLIFICADO : PATHS_TRILHOS_COMPLETO;
  for (const tr of trilhos) {
    camadas.push({
      kind: 'path',
      grupo: 'trilhos',
      d: tr.d,
      fill: paleta[tr.cor],
    });
  }

  return camadas;
}
