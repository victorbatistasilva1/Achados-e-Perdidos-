import { PALETA_SIGAP } from './identidadeVisual';

export type ModoLogoSigap =
  | 'emblema'
  | 'horizontal'
  | 'vertical'
  | 'completo'
  | 'app-icone'
  | 'logo-instagram';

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

/** Cores sólidas oficiais v4.0.0 usadas em arquivos exportados (SVG, PDF, EPS, AI, PNG, JPG, WebP). */
export const PALETA_EXPORTACAO_SIGAP: Record<VarianteLogoSigap, PaletaLogoSigap> = {
  padrao: {
    primaria: PALETA_SIGAP.verdeHistorico,
    secundaria: PALETA_SIGAP.verdeProfundo,
    destaque: PALETA_SIGAP.verdeAcao,
    detalheVermelho: PALETA_SIGAP.vermelhoInstitucional,
    textoNome: PALETA_SIGAP.verdeProfundo,
    textoLema: PALETA_SIGAP.verdeHistorico,
    textoCampus: PALETA_SIGAP.textoSecundario,
    divisor: PALETA_SIGAP.verdeAcao,
  },
  clara: {
    primaria: PALETA_SIGAP.branco,
    secundaria: PALETA_SIGAP.verdeClaroMarca,
    destaque: PALETA_SIGAP.verdeDestaqueEscuro,
    detalheVermelho: PALETA_SIGAP.vermelhoClaro,
    textoNome: PALETA_SIGAP.branco,
    textoLema: PALETA_SIGAP.verdeClaroMarca,
    textoCampus: PALETA_SIGAP.escuroTextoDiscreto,
    divisor: PALETA_SIGAP.verdeDestaqueEscuro,
  },
  'mono-verde': {
    primaria: PALETA_SIGAP.verdeHistorico,
    secundaria: PALETA_SIGAP.verdeHistorico,
    destaque: PALETA_SIGAP.verdeHistorico,
    detalheVermelho: PALETA_SIGAP.verdeHistorico,
    textoNome: PALETA_SIGAP.verdeHistorico,
    textoLema: PALETA_SIGAP.verdeHistorico,
    textoCampus: PALETA_SIGAP.verdeHistorico,
    divisor: PALETA_SIGAP.verdeHistorico,
  },
  branca: {
    primaria: PALETA_SIGAP.branco,
    secundaria: PALETA_SIGAP.branco,
    destaque: PALETA_SIGAP.branco,
    detalheVermelho: PALETA_SIGAP.branco,
    textoNome: PALETA_SIGAP.branco,
    textoLema: PALETA_SIGAP.branco,
    textoCampus: PALETA_SIGAP.branco,
    divisor: PALETA_SIGAP.branco,
  },
  preta: {
    primaria: PALETA_SIGAP.pretoOficio,
    secundaria: PALETA_SIGAP.pretoOficio,
    destaque: PALETA_SIGAP.pretoOficio,
    detalheVermelho: PALETA_SIGAP.pretoOficio,
    textoNome: PALETA_SIGAP.pretoOficio,
    textoLema: PALETA_SIGAP.pretoOficio,
    textoCampus: PALETA_SIGAP.pretoOficio,
    divisor: PALETA_SIGAP.pretoOficio,
  },
};

/** Variantes com variáveis CSS na variante padrão para acompanhar o modo claro/escuro da interface. */
export const CORES_UI_SIGAP: Record<
  VarianteLogoSigap,
  Pick<PaletaLogoSigap, 'primaria' | 'secundaria' | 'destaque' | 'detalheVermelho'>
> = {
  padrao: {
    primaria: `var(--logo-sigap-primaria, ${PALETA_SIGAP.verdeHistorico})`,
    secundaria: `var(--logo-sigap-secundaria, ${PALETA_SIGAP.verdeTextoClaro})`,
    destaque: `var(--logo-sigap-destaque, ${PALETA_SIGAP.verdeAcao})`,
    detalheVermelho: `var(--logo-sigap-vermelho, ${PALETA_SIGAP.vermelhoInstitucional})`,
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
  'M60 5.5 C53.1 5.5 47.5 11.1 47.5 18.0 C47.5 26.2 60 36.2 60 36.2 C60 36.2 72.5 26.2 72.5 18.0 C72.5 11.1 66.9 5.5 60 5.5 Z M60 13.0 A5.0 5.0 0 1 0 60 23.0 A5.0 5.0 0 1 0 60 13.0 Z';

export const PATH_FACHADA_COMPLETA =
  'M50.5 43.5 C52.2 40.0 55.6 38.6 60 38.6 C64.4 38.6 67.8 40.0 69.5 43.5 H89.5 V47.0 H88 V71 H32 V47.0 H30.5 V43.5 Z M52.5 71 V58.5 A7.5 7.5 0 0 1 67.5 58.5 V71 Z M36.5 67.5 V57.5 A5.25 5.25 0 0 1 47 57.5 V67.5 Z M73 67.5 V57.5 A5.25 5.25 0 0 1 83.5 57.5 V67.5 Z';

export const PATH_FACHADA_SIMPLIFICADA =
  'M50 43 C51.8 39.2 55.4 37.8 60 37.8 C64.6 37.8 68.2 39.2 70 43 H89.5 V47.2 H88 V72 H32 V47.2 H30.5 V43 Z M52 72 V58.5 A8 8 0 0 1 68 58.5 V72 Z M36 67 V57.5 A5.25 5.25 0 0 1 46.5 57.5 V67 Z M73.5 67 V57.5 A5.25 5.25 0 0 1 84 57.5 V67 Z';

export const PATHS_ARCO_COMPLETO = [
  {
    d: 'M16.34 47.11 A45 45 0 0 1 25.53 29.07 L33.95 36.15 A34 34 0 0 0 27.01 49.77 Z',
    cor: 'primaria' as const,
  },
  {
    d: 'M28.74 25.63 A45 45 0 0 1 42.42 16.58 L46.72 26.70 A34 34 0 0 0 36.38 33.54 Z',
    cor: 'destaque' as const,
  },
  {
    d: 'M77.58 16.58 A45 45 0 0 1 91.26 25.63 L83.62 33.54 A34 34 0 0 0 73.28 26.70 Z',
    cor: 'primaria' as const,
  },
  {
    d: 'M94.47 29.07 A45 45 0 0 1 103.66 47.11 L92.99 49.77 A34 34 0 0 0 86.05 36.15 Z',
    cor: 'secundaria' as const,
  },
];

export const PATHS_ARCO_SIMPLIFICADO = [
  {
    d: 'M16.34 47.11 A45 45 0 0 1 42.42 16.58 L47.50 28.54 A32 32 0 0 0 28.95 50.26 Z',
    cor: 'destaque' as const,
  },
  {
    d: 'M77.58 16.58 A45 45 0 0 1 103.66 47.11 L91.05 50.26 A32 32 0 0 0 72.50 28.54 Z',
    cor: 'primaria' as const,
  },
];

export const PATHS_TRILHOS_COMPLETO = [
  {
    d: 'M49.2 71 C44.2 81.4 31.0 92.6 15.2 101.0 L19.0 102.6 C34.8 93.8 47.0 82.6 52.4 71 Z',
    cor: 'secundaria' as const,
  },
  {
    d: 'M58.4 71 C54.4 81.8 45.8 93.4 36.8 103.2 L41.4 103.8 C50.4 93.8 58.0 82.4 61.8 71 Z',
    cor: 'secundaria' as const,
  },
  { d: 'M43.0 75.2 H56.6 L55.4 77.8 H41.2 Z', cor: 'primaria' as const },
  { d: 'M34.8 82.8 H51.8 L50.1 85.8 H32.2 Z', cor: 'primaria' as const },
  { d: 'M23.8 92.0 H45.4 L43.0 95.6 H19.6 Z', cor: 'primaria' as const },
  {
    d: 'M66.5 71 H88.0 C83.0 82.4 73.8 94.0 61.5 103.6 H45.0 C54.2 94.0 62.0 83.2 66.5 71 Z',
    cor: 'primaria' as const,
  },
];

export const PATHS_TRILHOS_SIMPLIFICADO = [
  {
    d: 'M48.2 72 C43.0 82.2 30.0 93.2 14.8 101.4 L19.4 103.4 C35.0 94.8 46.8 83.4 51.6 72 Z',
    cor: 'secundaria' as const,
  },
  {
    d: 'M58.0 72 C54.0 82.6 45.6 94.0 36.8 103.8 L42.0 104.4 C50.8 94.4 58.4 83.0 62.2 72 Z',
    cor: 'secundaria' as const,
  },
  { d: 'M39.2 78.8 H55.2 L53.4 82.8 H36.0 Z', cor: 'primaria' as const },
  { d: 'M24.8 90.6 H47.0 L44.0 95.4 H19.4 Z', cor: 'primaria' as const },
  {
    d: 'M66.5 72 H88.0 C83.0 83.2 73.8 94.6 61.5 104.0 H45.0 C54.2 94.6 62.0 83.8 66.5 72 Z',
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
      cy: 18.0,
      r: 2.2,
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

export type TemaSuperficieMarcaSigap = 'claro' | 'escuro';

export const VARIANTE_LOGO_POR_TEMA: Record<TemaSuperficieMarcaSigap, VarianteLogoSigap> = {
  claro: 'padrao',
  escuro: 'clara',
};

/**
 * Resolve a variante oficial sólida da logomarca para fundos claros ou escuros.
 */
export function resolverVarianteLogoPorTema(
  tema: TemaSuperficieMarcaSigap
): VarianteLogoSigap {
  return VARIANTE_LOGO_POR_TEMA[tema];
}

/**
 * Retorna a paleta estática (valores hexadecimais sólidos, sem variáveis CSS `:root`)
 * para renderização determinística em Canvas 2D e exportações vetoriais/raster.
 */
export function obterPaletaEstaticaMarcaSigap(
  variante: VarianteLogoSigap
): Readonly<PaletaLogoSigap> {
  return { ...PALETA_EXPORTACAO_SIGAP[variante] };
}

/**
 * Retorna as camadas vetoriais do emblema oficial SIGAP sempre com cores sólidas estáticas,
 * garantindo independência total do estado `:root.dark` da interface.
 */
export function obterCamadasEmblemaEstaticoSigap(
  variante: VarianteLogoSigap,
  simplificado = false
): CamadaEmblemaSigap[] {
  return obterCamadasEmblemaSigap(variante, simplificado, false);
}
