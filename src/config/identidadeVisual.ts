/**
 * Fonte única oficial da Identidade Visual & Design System do SIGAP.
 * Versão normativa: v4.0.0 — "Entre Trilhos e Memórias"
 * IFRN Campus Natal – Centro Histórico (SEAC & COAPAC · Sala D3)
 */

export type TuplaRgb = readonly [number, number, number];

export const VERSAO_IDENTIDADE_VISUAL = '4.0.0' as const;
export const ARQUIVO_MANUAL_IDENTIDADE_PDF =
  `SIGAP-Identidade-Visual-v${VERSAO_IDENTIDADE_VISUAL}.pdf` as const;

export const CONCEITO_MARCA_SIGAP = 'Entre Trilhos e Memórias' as const;
export const LEMA_MARCA_SIGAP = 'ENCONTRE. IDENTIFIQUE. RECUPERE.' as const;

export function hexParaRgbTupla(hex: string): [number, number, number] {
  const limpo = hex.replace('#', '').trim();
  const expandido =
    limpo.length === 3
      ? limpo
          .split('')
          .map((c) => c + c)
          .join('')
      : limpo;
  const num = Number.parseInt(expandido, 16);
  if (Number.isNaN(num)) return [16, 44, 34];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Paleta cromática oficial v4.0.0 do SIGAP (60% Base Neutra · 30% Verde · 10% Ação & Vermelho).
 * - Verde dominante: #102C22 (profundo), #174C36 (histórico), #2E8B3C (ação).
 * - Vermelho institucional: #C52B40 (acento identitário), #A61B2B (texto AA claro), #F87171 (tema escuro).
 * - Complementares: #25638D (azul patrimonial), #FFFFFF (branco), #F4F6F8 (cinza neutro).
 */
export const PALETA_SIGAP = {
  // Verdes dominantes
  verdeProfundo: '#102C22',
  verdeHistorico: '#174C36',
  verdeAcao: '#2E8B3C',
  verdePrincipalBotao: '#237432',
  verdeTextoClaro: '#1E6B2D',
  verdeSuave: '#EDF6EF',
  verdeSuaveHover: '#DFEFE3',
  verdeClaroBorda: '#B4D7BC',
  verdeClaroMarca: '#D5E8DA',
  verdeDestaqueEscuro: '#7EE3A8',
  verdeUiEscuro: '#9EEAB9',
  verdeAcaoEscuro: '#247834',

  // Vermelhos institucionais (acento complementar e erro — nunca sucesso)
  vermelhoInstitucional: '#C52B40',
  vermelhoComplementar: '#A61B2B',
  vermelhoClaro: '#F87171',
  vermelhoClaroTexto: '#FCA5A5',
  vermelhoSuave: '#FDF2F4',
  vermelhoBorda: '#F2BCC4',

  // Complementares e superfícies neutras
  azulPatrimonio: '#25638D',
  azulPatrimonioTexto: '#1A4E73',
  azulPatrimonioSuave: '#EFF6FB',
  azulPatrimonioBorda: '#B8D5EA',
  azulPatrimonioEscuro: '#60A5FA',
  azulPatrimonioEscuroInfo: '#BAE6FD',
  branco: '#FFFFFF',
  cinzaNeutro: '#F4F6F8',
  fundoSutil: '#E9EDF1',
  areiaArquitetonica: '#D9D3BD',
  papelArquitetonico: '#F7F5EE',
  papelBorda: '#C8DDD0',
  papelBordaForte: '#97C7A9',
  papelSuave: '#EBF5EE',
  papelTextoSecundario: '#2E4B3E',

  // Semântica funcional (Aguardando / Atenção em âmbar; Devolvido / Sucesso em verde)
  ambar: '#B45309',
  ambarTexto: '#8A3D06',
  ambarSuave: '#FDF7EB',
  ambarBorda: '#E6C98E',
  ambarEscuro: '#F59E0B',

  // Tipografia, bordas e tema escuro
  textoPrincipal: '#102C22',
  textoSecundario: '#2C443A',
  textoSuave: '#4A6058',
  borda: '#D4DCE2',
  bordaForte: '#AEB9C2',
  bordaDivisoria: '#E3E8EC',
  escuroFundo: '#0A1B15',
  escuroCabecalho: '#0E251D',
  escuroSutil: '#153629',
  escuroBorda: '#1F4A39',
  escuroTextoSuave: '#CCD8D1',
  escuroTextoDiscreto: '#A7BAB0',
  pretoOficio: '#111827',
} as const;

export const PALETA_SIGAP_RGB = {
  verdeProfundo: hexParaRgbTupla(PALETA_SIGAP.verdeProfundo),
  verdeHistorico: hexParaRgbTupla(PALETA_SIGAP.verdeHistorico),
  verdeAcao: hexParaRgbTupla(PALETA_SIGAP.verdeAcao),
  verdePrincipalBotao: hexParaRgbTupla(PALETA_SIGAP.verdePrincipalBotao),
  verdeTextoClaro: hexParaRgbTupla(PALETA_SIGAP.verdeTextoClaro),
  verdeSuave: hexParaRgbTupla(PALETA_SIGAP.verdeSuave),
  verdeClaroBorda: hexParaRgbTupla(PALETA_SIGAP.verdeClaroBorda),
  verdeClaroMarca: hexParaRgbTupla(PALETA_SIGAP.verdeClaroMarca),
  verdeDestaqueEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeDestaqueEscuro),
  verdeUiEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeUiEscuro),
  verdeAcaoEscuro: hexParaRgbTupla(PALETA_SIGAP.verdeAcaoEscuro),
  vermelhoInstitucional: hexParaRgbTupla(PALETA_SIGAP.vermelhoInstitucional),
  vermelhoComplementar: hexParaRgbTupla(PALETA_SIGAP.vermelhoComplementar),
  vermelhoClaro: hexParaRgbTupla(PALETA_SIGAP.vermelhoClaro),
  vermelhoSuave: hexParaRgbTupla(PALETA_SIGAP.vermelhoSuave),
  vermelhoBorda: hexParaRgbTupla(PALETA_SIGAP.vermelhoBorda),
  azulPatrimonio: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonio),
  azulPatrimonioSuave: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonioSuave),
  azulPatrimonioEscuro: hexParaRgbTupla(PALETA_SIGAP.azulPatrimonioEscuro),
  branco: hexParaRgbTupla(PALETA_SIGAP.branco),
  cinzaNeutro: hexParaRgbTupla(PALETA_SIGAP.cinzaNeutro),
  fundoSutil: hexParaRgbTupla(PALETA_SIGAP.fundoSutil),
  areiaArquitetonica: hexParaRgbTupla(PALETA_SIGAP.areiaArquitetonica),
  papelArquitetonico: hexParaRgbTupla(PALETA_SIGAP.papelArquitetonico),
  ambar: hexParaRgbTupla(PALETA_SIGAP.ambar),
  ambarTexto: hexParaRgbTupla(PALETA_SIGAP.ambarTexto),
  ambarSuave: hexParaRgbTupla(PALETA_SIGAP.ambarSuave),
  ambarBorda: hexParaRgbTupla(PALETA_SIGAP.ambarBorda),
  ambarEscuro: hexParaRgbTupla(PALETA_SIGAP.ambarEscuro),
  textoPrincipal: hexParaRgbTupla(PALETA_SIGAP.textoPrincipal),
  textoSecundario: hexParaRgbTupla(PALETA_SIGAP.textoSecundario),
  textoSuave: hexParaRgbTupla(PALETA_SIGAP.textoSuave),
  borda: hexParaRgbTupla(PALETA_SIGAP.borda),
  bordaForte: hexParaRgbTupla(PALETA_SIGAP.bordaForte),
  bordaDivisoria: hexParaRgbTupla(PALETA_SIGAP.bordaDivisoria),
  escuroFundo: hexParaRgbTupla(PALETA_SIGAP.escuroFundo),
  escuroSutil: hexParaRgbTupla(PALETA_SIGAP.escuroSutil),
  escuroBorda: hexParaRgbTupla(PALETA_SIGAP.escuroBorda),
  escuroTextoSuave: hexParaRgbTupla(PALETA_SIGAP.escuroTextoSuave),
  pretoOficio: hexParaRgbTupla(PALETA_SIGAP.pretoOficio),
} as const;

export const FILETE_TRICOLOR_SIGAP = [
  { proporcao: 0.78, percentual: '78%', cor: PALETA_SIGAP.verdeAcao, nome: 'Verde de ação' },
  { proporcao: 0.12, percentual: '12%', cor: PALETA_SIGAP.areiaArquitetonica, nome: 'Areia arquitetônica' },
  { proporcao: 0.1, percentual: '10%', cor: PALETA_SIGAP.vermelhoInstitucional, nome: 'Vermelho institucional' },
] as const;

export const TIPOGRAFIA_SIGAP = {
  marca: {
    familia: 'Plus Jakarta Sans',
    pesos: '800',
    token: '--fonte-marca',
    stack: "'Plus Jakarta Sans', 'Manrope', system-ui, sans-serif",
    papel: 'Exclusiva para o nome SIGAP na logomarca, abertura e espécimes da marca.',
  },
  titulo: {
    familia: 'Manrope',
    pesos: '600 · 700 · 800',
    token: '--fonte-titulo',
    stack: "'Manrope', system-ui, sans-serif",
    papel: '800 em títulos principais, 700 em seções e indicadores, 600 em subtítulos e cards.',
  },
  corpo: {
    familia: 'Inter',
    pesos: '400 · 500 · 600 · 700',
    token: '--fonte-corpo',
    stack: "'Inter', system-ui, sans-serif",
    papel:
      'Leitura (400, lh 1.45–1.65), metadados (400/500), formulários, tabelas e botões (600) e destaques operacionais/editoriais (700).',
  },
  mono: {
    familia: 'JetBrains Mono',
    pesos: '500 · 600',
    token: '--fonte-mono',
    stack: "'JetBrains Mono', ui-monospace, monospace",
    papel: 'Restrita a códigos SIG-XXXX, identificadores, versões, hex de cores e números técnicos.',
  },
  editorial: {
    familia: 'Fraunces',
    pesos: '500 Italic',
    token: '--fonte-editorial',
    stack: "'Fraunces', Georgia, serif",
    papel: 'Assinatura editorial restrita exclusivamente à expressão "Entre Trilhos e Memórias".',
  },
  hospedagem: 'local (@fontsource)',
} as const;

/**
 * Tokens visuais consolidados v4.0.0 para peças gráficas do SIGAP (Canvas 2D / estúdio).
 * Derivados exclusivamente de PALETA_SIGAP, FILETE_TRICOLOR_SIGAP e TIPOGRAFIA_SIGAP.
 */
export const TOKENS_POST_INSTAGRAM_SIGAP = {
  dimensoes: {
    quadrado: { largura: 1080, altura: 1080 },
    retrato: { largura: 1080, altura: 1350 },
    story: { largura: 1080, altura: 1920 },
    paisagem: { largura: 1080, altura: 566 },
  },
  zonasSeguras: {
    story: { topoPx: 250, basePx: 350, lateralPx: 64 },
    quadrado: { topoPx: 56, basePx: 44, lateralPx: 64 },
    retrato: { topoPx: 64, basePx: 52, lateralPx: 72 },
    paisagem: { topoPx: 26, basePx: 20, lateralPx: 56 },
  },
  superficies: {
    claro: {
      fundoBase: PALETA_SIGAP.cinzaNeutro,
      cartao: PALETA_SIGAP.branco,
      modulo: PALETA_SIGAP.cinzaNeutro,
      papelArquitetonico: PALETA_SIGAP.papelArquitetonico,
      papelBorda: PALETA_SIGAP.papelBorda,
      borda: PALETA_SIGAP.borda,
      bordaDivisoria: PALETA_SIGAP.bordaDivisoria,
      textoPrincipal: PALETA_SIGAP.textoPrincipal,
      textoSecundario: PALETA_SIGAP.textoSecundario,
      textoSuave: PALETA_SIGAP.textoSuave,
      gradeArquitetonica: PALETA_SIGAP.verdeProfundo,
      tracoArquitetonico: PALETA_SIGAP.verdeHistorico,
      cruzPrancheta: PALETA_SIGAP.vermelhoInstitucional,
    },
    escuro: {
      fundoBase: PALETA_SIGAP.escuroFundo,
      cabecalho: PALETA_SIGAP.escuroCabecalho,
      superficieSutil: PALETA_SIGAP.escuroSutil,
      borda: PALETA_SIGAP.escuroBorda,
      textoPrincipal: PALETA_SIGAP.branco,
      textoSecundario: PALETA_SIGAP.escuroTextoSuave,
      textoDiscreto: PALETA_SIGAP.escuroTextoDiscreto,
      destaqueVerde: PALETA_SIGAP.verdeDestaqueEscuro,
      destaqueUi: PALETA_SIGAP.verdeUiEscuro,
      vermelhoClaro: PALETA_SIGAP.vermelhoClaro,
      gradeArquitetonica: PALETA_SIGAP.areiaArquitetonica,
      tracoArquitetonico: PALETA_SIGAP.areiaArquitetonica,
      cruzPrancheta: PALETA_SIGAP.areiaArquitetonica,
    },
  },
  seloCodigo: {
    claro: {
      fundo: PALETA_SIGAP.verdeSuave,
      borda: PALETA_SIGAP.verdeClaroBorda,
      texto: PALETA_SIGAP.verdeHistorico,
    },
    escuro: {
      fundo: PALETA_SIGAP.escuroSutil,
      borda: PALETA_SIGAP.escuroBorda,
      texto: PALETA_SIGAP.verdeDestaqueEscuro,
    },
  },
  barraTopoCard: {
    proporcaoPrincipal: 0.78,
    proporcaoAcento: 0.22,
    corPrincipalPadrao: PALETA_SIGAP.verdeHistorico,
    corPrincipalDevolvido: PALETA_SIGAP.verdeAcao,
    corAcento: PALETA_SIGAP.vermelhoInstitucional,
  },
  fileteTricolor: FILETE_TRICOLOR_SIGAP,
  modulos: {
    fundoClaro: PALETA_SIGAP.cinzaNeutro,
    bordaClara: PALETA_SIGAP.borda,
    fundoEscuro: PALETA_SIGAP.escuroSutil,
    bordaEscura: PALETA_SIGAP.escuroBorda,
    acentoVerde: PALETA_SIGAP.verdeAcao,
    acentoVermelho: PALETA_SIGAP.vermelhoInstitucional,
    acentoAzulPatrimonio: PALETA_SIGAP.azulPatrimonio,
    acentoAmbar: PALETA_SIGAP.ambar,
  },
  semaforoStatus: {
    aguardando: {
      fundoClaro: PALETA_SIGAP.ambarSuave,
      bordaClara: PALETA_SIGAP.ambarBorda,
      textoClaro: PALETA_SIGAP.ambarTexto,
      acento: PALETA_SIGAP.ambar,
      fundoEscuro: PALETA_SIGAP.escuroSutil,
      textoEscuro: PALETA_SIGAP.ambarEscuro,
    },
    devolvido: {
      fundoClaro: PALETA_SIGAP.verdeSuave,
      bordaClara: PALETA_SIGAP.verdeClaroBorda,
      textoClaro: PALETA_SIGAP.verdeTextoClaro,
      acento: PALETA_SIGAP.verdeAcao,
      fundoEscuro: PALETA_SIGAP.escuroSutil,
      textoEscuro: PALETA_SIGAP.verdeDestaqueEscuro,
    },
  },
  grafismos: {
    opacidadeGradeClara: 0.055,
    opacidadeGradeEscura: 0.065,
    opacidadeArcosClara: 0.12,
    opacidadeArcosEscura: 0.13,
    opacidadeFachadasClara: 0.13,
    opacidadeFachadasEscura: 0.14,
    opacidadeCruzetas: 0.45,
    opacidadeLineArtPrincipal: 1,
    opacidadeLineArtSecundario: 0.82,
    opacidadeLineArtDetalhe: 0.68,
  },
  tipografia: {
    marca: TIPOGRAFIA_SIGAP.marca.familia,
    titulo: TIPOGRAFIA_SIGAP.titulo.familia,
    corpo: TIPOGRAFIA_SIGAP.corpo.familia,
    mono: TIPOGRAFIA_SIGAP.mono.familia,
    editorial: TIPOGRAFIA_SIGAP.editorial.familia,
  },
} as const;

export const PWA_SIGAP_CONFIG = {
  nomeCompleto: 'SIGAP — Achados & Perdidos | IFRN',
  nomeCurto: 'SIGAP',
  themeColor: PALETA_SIGAP.verdeProfundo,
  themeColorEscuro: PALETA_SIGAP.escuroFundo,
  backgroundColor: PALETA_SIGAP.verdeProfundo,
} as const;

/**
 * Especificação normativa oficial da variante para fotografia de perfil do Instagram.
 * Composição quadrada 1080×1080 px (1:1) com emblema oficial centralizado dentro da
 * área segura circular de 80% do diâmetro (Ø 864 px, raio 432 px).
 */
export const LOGO_INSTAGRAM_SIGAP_CONFIG = {
  identificador: 'logo-instagram',
  nomeApresentacao: 'Versão para perfil de Instagram',
  dimensaoPx: 1080,
  proporcao: '1:1',
  diametroAreaSeguraRatio: 0.8,
  diametroAreaSeguraPx: 864,
  raioAreaSeguraPx: 432,
  escalaEmblema: 6.5,
  emblemaOffsetX: 153.71,
  emblemaOffsetY: 184.78,
  fundoPrincipal: PALETA_SIGAP.verdeProfundo,
  fundoContrasteClaro: PALETA_SIGAP.branco,
  coresOficiais: [
    PALETA_SIGAP.verdeProfundo,
    PALETA_SIGAP.verdeHistorico,
    PALETA_SIGAP.verdeAcao,
    PALETA_SIGAP.branco,
    PALETA_SIGAP.areiaArquitetonica,
  ],
} as const;

