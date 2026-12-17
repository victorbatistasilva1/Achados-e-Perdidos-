import type {
  FormatoArteInstagram,
  ItemAchado,
  KitTextosInstagram,
  SlidePostInstagram,
} from '../types/sigap';

export const DIAS_JANELA_REPETICAO_INSTAGRAM = 7;
export const MAX_SLIDES_CARROSSEL_INSTAGRAM = 10;

const REGEX_DOCUMENTO_PESSOAL =
  /\b(rg|cnh|cpf|passaporte|identidade|crach[aá]|carteirinha|cart[aã]o|documento|t[ií]tulo\s+de\s+eleitor|carteira\s+de\s+(estudante|trabalho|identidade|motorista|habilita[cç][aã]o|vacina[cç][aã]o)|bilhete\s+[uú]nico|vale[\s-]+transporte|passe\s+estudantil)\b/i;

export const HASHTAGS_BASE_INSTAGRAM = [
  '#SIGAP',
  '#AchadosEPerdidos',
  '#IFRN',
  '#IFRNNatal',
  '#CampusNatalCentroHistorico',
];

export function formatarDataBrSimples(valor?: string | null): string {
  if (!valor) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor.trim());
  if (match) {
    return `${match[3]}/${match[2]}/${match[1]}`;
  }
  const dt = new Date(valor);
  if (Number.isNaN(dt.getTime())) return '';
  return `${String(dt.getDate()).padStart(2, '0')}/${String(dt.getMonth() + 1).padStart(2, '0')}/${dt.getFullYear()}`;
}

export function formatarLocalSeguroPost(item: {
  local?: string | null;
  localOutro?: string | null;
  sala?: string | null;
}): string {
  const localBruto = (item.local || '').trim();
  const outroBruto = (item.localOutro || '').trim();
  const base = localBruto === 'Outro' ? outroBruto : localBruto;
  const salaLimpa = (item.sala || '').trim();
  if (!base && !salaLimpa) return 'Local não informado';
  if (!base && salaLimpa) return `Sala ${salaLimpa}`;
  if (!salaLimpa) return base;
  if (base.toLowerCase() === 'sala de aula') {
    return `Sala ${salaLimpa}`;
  }
  return `${base} (${salaLimpa})`;
}

/**
 * Detecta se o objeto aparenta ser documento pessoal ou cartão/identificação
 * para aplicar sigilo automático (sem nome, sem foto e sem detalhes).
 */
export function detectarDocumentoPessoal(
  nome: string,
  descricao?: string
): boolean {
  const texto = `${nome || ''} ${descricao || ''}`
    .normalize('NFKC')
    .trim();
  if (!texto) return false;
  return REGEX_DOCUMENTO_PESSOAL.test(texto);
}

export function calcularDiasNoAcervoISO(
  dataAchadoISO: string,
  agora: Date = new Date()
): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dataAchadoISO || '').trim());
  if (!match) return 0;
  const achado = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  );
  const hoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const diffDias = Math.floor(
    (hoje.getTime() - achado.getTime()) / (24 * 60 * 60 * 1000)
  );
  return Math.max(0, diffDias);
}

export interface StatusDownloadInstagram {
  elegivel: boolean;
  motivo?: string;
  baixadoRecentemente: boolean;
  diasRestantes?: number;
  baixadoEm?: string;
  baixadoPor?: string;
}

/**
 * Verifica elegibilidade de um item para a Central de Posts e sinaliza
 * se o material já foi baixado há menos de 7 dias ("Post baixado").
 */
export function obterStatusDownloadInstagram(
  item: Pick<ItemAchado, 'status' | 'baixadoEm' | 'baixadoPor'>,
  agora: Date = new Date()
): StatusDownloadInstagram {
  if (item.status !== 'aguardando') {
    return {
      elegivel: false,
      motivo: 'Objetos já devolvidos não ficam disponíveis na Central de Posts.',
      baixadoRecentemente: false,
    };
  }

  if (!item.baixadoEm) {
    return { elegivel: true, baixadoRecentemente: false };
  }

  const dtBaixa = new Date(item.baixadoEm);
  if (Number.isNaN(dtBaixa.getTime())) {
    return { elegivel: true, baixadoRecentemente: false };
  }

  const diffMs = agora.getTime() - dtBaixa.getTime();
  const janelaMs = DIAS_JANELA_REPETICAO_INSTAGRAM * 24 * 60 * 60 * 1000;
  if (diffMs >= 0 && diffMs < janelaMs) {
    const diasRestantes = Math.max(
      1,
      Math.ceil((janelaMs - diffMs) / (24 * 60 * 60 * 1000))
    );
    return {
      elegivel: true,
      baixadoRecentemente: true,
      diasRestantes,
      baixadoEm: item.baixadoEm,
      baixadoPor: item.baixadoPor,
    };
  }

  return {
    elegivel: true,
    baixadoRecentemente: false,
    baixadoEm: item.baixadoEm,
    baixadoPor: item.baixadoPor,
  };
}

/**
 * Constrói um slide sanitizado para o Instagram, garantindo remoção integral de
 * dados pessoais e exibindo apenas "Documento pessoal" (sem foto nem detalhes) quando marcado.
 */
export function construirSlideSeguro(
  item: Pick<
    ItemAchado,
    | 'id'
    | 'codigo'
    | 'nome'
    | 'descricao'
    | 'local'
    | 'localOutro'
    | 'sala'
    | 'turno'
    | 'dataAchado'
    | 'fotoUrl'
  >,
  opcoes: {
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
    fotoUrlOverride?: string;
    agora?: Date;
  } = {}
): SlidePostInstagram {
  const docPessoal =
    typeof opcoes.documentoPessoal === 'boolean'
      ? opcoes.documentoPessoal
      : detectarDocumentoPessoal(item.nome, item.descricao);
  const incluirFoto = !docPessoal && opcoes.incluirFoto !== false;
  const fonteFoto = opcoes.fotoUrlOverride ?? item.fotoUrl;
  const fotoSegura = incluirFoto && fonteFoto ? fonteFoto : undefined;

  return {
    itemId: item.id,
    codigo: item.codigo,
    nome: docPessoal ? 'Documento pessoal' : item.nome,
    descricao: docPessoal ? '' : (item.descricao || '').trim(),
    local: formatarLocalSeguroPost(item),
    turno: item.turno,
    dataAchado: item.dataAchado,
    documentoPessoal: docPessoal,
    ...(fotoSegura ? { fotoUrl: fotoSegura } : {}),
    diasNoAcervo: calcularDiasNoAcervoISO(item.dataAchado, opcoes.agora),
  };
}

/**
 * Seleciona até 10 itens aguardando retirada para o resumo semanal em carrossel,
 * priorizando os objetos há mais tempo no acervo (+60 dias primeiro).
 */
export function selecionarItensResumoSemanal<
  T extends Pick<
    ItemAchado,
    'id' | 'status' | 'dataAchado' | 'criadoEm' | 'baixadoEm'
  >,
>(
  itens: readonly T[],
  agora: Date = new Date(),
  max = MAX_SLIDES_CARROSSEL_INSTAGRAM
): T[] {
  return itens
    .filter((item) => item.status === 'aguardando')
    .map((item) => ({
      item,
      dias: calcularDiasNoAcervoISO(item.dataAchado, agora),
    }))
    .sort((a, b) => {
      const a60 = a.dias >= 60 ? 1 : 0;
      const b60 = b.dias >= 60 ? 1 : 0;
      if (a60 !== b60) return b60 - a60;
      if (a.dias !== b.dias) return b.dias - a.dias;
      return String(a.item.criadoEm || '').localeCompare(
        String(b.item.criadoEm || '')
      );
    })
    .slice(0, max)
    .map((entry) => entry.item);
}

export function normalizarHashtagsInstagram(
  tagsBrutas?: string,
  documentoPessoal = false
): string {
  const encontradas = (tagsBrutas || '')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => /^#[A-Za-zÀ-ÿ0-9_]{2,40}$/.test(t));

  const conjunto: string[] = [];
  const vistos = new Set<string>();

  for (const base of HASHTAGS_BASE_INSTAGRAM) {
    const chave = base.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(base);
    }
  }

  for (const tag of encontradas) {
    if (conjunto.length >= 8) break;
    const chave = tag.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(tag);
    }
  }

  const extras = documentoPessoal
    ? ['#DocumentoEncontrado', '#NatalRN']
    : ['#ObjetosEncontrados', '#NatalRN'];
  for (const extra of extras) {
    if (conjunto.length >= 7) break;
    const chave = extra.toLowerCase();
    if (!vistos.has(chave)) {
      vistos.add(chave);
      conjunto.push(extra);
    }
  }

  return conjunto.slice(0, 8).join(' ');
}

export function gerarAltTextAguardandoInstagram(params: {
  slide: SlidePostInstagram;
  formato?: FormatoArteInstagram;
  temFoto?: boolean;
}): string {
  const { slide } = params;
  const formato = params.formato ?? 'feed';
  const ehClaro = slide.tema === 'claro';
  const comFoto = Boolean(
    (params.temFoto ?? Boolean(slide.fotoUrl)) && !slide.documentoPessoal
  );
  const temFachadas = formato === 'quadrado';
  const temEntreTrilhos = formato === 'quadrado';
  const seloAlt = slide.seloTexto || 'Aguardando dono';
  const dataBR = formatarDataBrSimples(slide.dataAchado);
  const turnoLower = slide.turno.toLowerCase();
  const localObjeto = (slide.local || '').trim() || 'Local não informado';

  const partesVisuais = [
    ehClaro
      ? 'tema claro editorial (#F4F6F8)'
      : 'tema escuro verde profundo (#102C22)',
    'filete tricolor',
    'cartão branco',
  ];
  if (temFachadas) {
    partesVisuais.push('traços das fachadas (Prédio Histórico e Rotunda das Rocas)');
  }
  if (temEntreTrilhos) {
    partesVisuais.push('assinatura "Entre Trilhos e Memórias"');
  }
  const descricaoVisual = `em ${partesVisuais.slice(0, -1).join(', ')} e ${partesVisuais[partesVisuais.length - 1]}`;

  if (slide.documentoPessoal) {
    return `Arte do SIGAP ${descricaoVisual}, selo "${seloAlt}", sem foto nem detalhes pessoais: Documento pessoal, código ${slide.codigo}, local onde foi encontrado: ${localObjeto}, turno ${turnoLower}, em ${dataBR}. Retirada na Sala D3.`;
  }

  return `Arte do SIGAP ${descricaoVisual}, selo "${seloAlt}"${
    comFoto ? ', com a foto do objeto' : ''
  }: ${slide.nome}, código ${slide.codigo}, local onde foi encontrado: ${localObjeto}, turno ${turnoLower}, em ${dataBR}. Retirada na Sala D3.`;
}

/**
 * Gera os 4 tons de legenda, hashtags (5 a 8), texto curto para Story e texto alternativo
 * seguindo rigorosamente o padrão visual e de privacidade do SIGAP.
 */
export function gerarKitTextosFallbackInstagram(params: {
  slide: SlidePostInstagram;
  temFoto?: boolean;
  variacao?: number;
  formato?: FormatoArteInstagram;
}): KitTextosInstagram {
  const { slide, variacao = 0 } = params;
  const comFoto = Boolean((params.temFoto ?? Boolean(slide.fotoUrl)) && !slide.documentoPessoal);
  const dataBR = formatarDataBrSimples(slide.dataAchado);
  const turnoLower = slide.turno.toLowerCase();
  const localObjeto = (slide.local || '').trim() || 'Local não informado';
  const obj = slide.documentoPessoal ? 'um documento pessoal' : slide.nome;
  const onde =
    localObjeto === 'Local não informado'
      ? `Registrado sem local específico informado (turno ${turnoLower}), em ${dataBR}.`
      : `Local onde foi encontrado: ${localObjeto} (turno ${turnoLower}), em ${dataBR}.`;
  const comoRetirar =
    'É seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00).';

  const aberturasCompleta = [
    slide.documentoPessoal
      ? 'Um documento pessoal foi encontrado no campus e está guardado em segurança.'
      : `Achado no IFRN Campus Natal – Centro Histórico: ${slide.nome}.`,
    slide.documentoPessoal
      ? 'Recolhemos um documento pessoal no campus e ele aguarda retirada na Secretaria Acadêmica.'
      : `Item aguardando dono no acervo: ${slide.nome}.`,
  ];
  const abCompleta = aberturasCompleta[Math.abs(variacao) % aberturasCompleta.length];

  const completas = [
    `${abCompleta}\n\n${onde} Código ${slide.codigo}.\n\n${comoRetirar} Acervo completo: link na bio.`,
    `${abCompleta} O registro ${slide.codigo} teve local registrado como ${localObjeto}, turno ${turnoLower} (${dataBR}).\n\n${comoRetirar} Acervo completo: link na bio.`,
  ];

  const curtas = [
    `Achado: ${obj} (${slide.codigo}). ${onde} É seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00). Acervo completo: link na bio.`,
    `${slide.codigo} · ${slide.documentoPessoal ? 'Documento pessoal' : slide.nome} — local: ${localObjeto} (${turnoLower}, ${dataBR}). É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
  ];

  const institucionais = [
    `A SEAC do IFRN Campus Natal – Centro Histórico (Rocas, Natal/RN) informa que ${obj} (${slide.codigo}) encontra-se sob guarda do SIGAP. ${onde}\n\nÉ seu? Retire na Sala D3 com documento com foto, de segunda a sexta, das 07h30 às 21h00. Acervo completo: link na bio.`,
    `Comunicado SIGAP — IFRN Campus Natal – Centro Histórico (Rocas, Natal/RN): ${obj} (${slide.codigo}) foi registrado com localização "${localObjeto}", turno ${turnoLower}, em ${dataBR}.\n\nÉ seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00). Acervo completo: link na bio.`,
  ];

  const tituloAguardando = slide.documentoPessoal ? 'Documento pessoal' : slide.nome;
  const leves = [
    `Será que alguém está procurando este achado? ${tituloAguardando} aguarda o dono na Sala D3!\n\n${onde} Código ${slide.codigo}.\n\nCompartilhe nos stories para ajudar! É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
    `Alô, Campus Natal – Centro Histórico! Novo achado no acervo: ${tituloAguardando} (${slide.codigo}) aguarda o dono na Sala D3 — local: ${localObjeto}, turno ${turnoLower} (${dataBR}).\n\nAjude a espalhar: é seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
  ];

  const idx = Math.abs(variacao) % 2;
  const hashtags = normalizarHashtagsInstagram('', slide.documentoPessoal);
  const textoStory = slide.documentoPessoal
    ? `ACHADO: Documento pessoal\n${slide.codigo} · ${localObjeto}\nRetire na Sala D3`
    : `ACHADO: ${slide.nome}\n${slide.codigo} · ${localObjeto}\nRetire na Sala D3`;

  const altTema =
    slide.tema === 'claro'
      ? 'em fundo claro editorial (#F4F6F8) com traços arquitetônicos do campus, filete tricolor (#2E8B3C, #D9D3BD e #C52B40) e cartão branco'
      : 'em verde profundo institucional (#102C22) com traços da fachada histórica e Rotunda das Rocas, filete tricolor e cartão branco';

  if (slide.template && slide.template !== 'aguardando') {
    const listaResumoTxt = (slide.itensListaResumo || [])
      .map((it) => `• ${it.codigo}: ${it.nome} (${it.meta})`)
      .join('\n');
    const modulosTxt = (slide.modulosInfo || [])
      .map((m) => `• ${m.rotulo}: ${m.valor}`)
      .join('\n');

    const nomeSeguro = slide.documentoPessoal ? 'Documento pessoal' : slide.nome;
    const isDevolvido = slide.template === 'devolvido';
    const isNovos = slide.template === 'novos_cadastrados';

    const compTmpl = isDevolvido
      ? `Mais uma entrega confirmada no SIGAP! ${nomeSeguro} (${slide.codigo}) foi devolvido com segurança após conferência na Sala D3.\n\n${slide.descricao}\n\nPerdeu algo no campus? Consulte o acervo completo: link na bio.`
      : isNovos
        ? `Novos objetos catalogados no SIGAP — IFRN Campus Natal – Centro Histórico!\n\n${listaResumoTxt || slide.descricao}\n\n${comoRetirar} Acervo completo: link na bio.`
        : `${slide.nome}\n\n${slide.descricao}\n\n${modulosTxt ? `${modulosTxt}\n\n` : ''}${comoRetirar} Acervo completo: link na bio.`;

    const curtaTmpl = isDevolvido
      ? `Via livre: ${nomeSeguro} (${slide.codigo}) devolvido na Sala D3! Perdeu algo? Consulte o acervo: link na bio.`
      : isNovos
        ? `${slide.nome}. Confira os códigos e retire na Sala D3 (seg–sex, 07h30–21h00). Acervo completo: link na bio.`
        : `${slide.nome} — ${slide.descricao} Sala D3 (seg–sex, 07h30–21h00). Link na bio.`;

    const instTmpl = `SIGAP — IFRN Campus Natal – Centro Histórico (SEAC · Sala D3):\n\n${slide.nome}${slide.codigo ? ` (${slide.codigo})` : ''}. ${slide.descricao}${
      listaResumoTxt ? `\n\n${listaResumoTxt}` : modulosTxt ? `\n\n${modulosTxt}` : ''
    }\n\nAtendimento presencial na Sala D3, de segunda a sexta, das 07h30 às 21h00. Acervo completo: link na bio.`;

    const leveTmpl = isDevolvido
      ? `Notícia boa no campus! O registro ${slide.codigo} (${nomeSeguro}) já voltou para quem o perdeu.\n\nConhece alguém procurando algo? Avise para conferir o acervo no link na bio!`
      : `${slide.nome}\n\n${slide.descricao}\n\nCompartilhe para ajudar a comunidade do Campus Natal – Centro Histórico! Atendimento na Sala D3 · link na bio.`;

    const hashtagsTmpl = normalizarHashtagsInstagram(
      isDevolvido
        ? '#ObjetoDevolvido #ViaLivre #NatalRN'
        : isNovos
          ? '#NovosRegistros #ObjetosEncontrados #NatalRN'
          : '#SalaD3 #ComunicadoIFRN #NatalRN',
      slide.documentoPessoal
    );

    const storyTmpl = isDevolvido
      ? `DEVOLVIDO: ${nomeSeguro}\n${slide.codigo} · Via livre na Sala D3`
      : `${(slide.seloTexto || 'SIGAP INFORMA').toUpperCase()}\n${slide.nome}\nSala D3 · seg–sex, 07h30–21h00`;

    const altTmpl = `Peça gráfica institucional do SIGAP ${altTema}: selo "${slide.seloTexto || 'SIGAP'}", destaque "${nomeSeguro}"${
      slide.codigo ? ` (${slide.codigo})` : ''
    }, ${slide.descricao}. Rodapé com chamada "${slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.'}".`;

    return {
      legendas: {
        completa: compTmpl,
        curta: curtaTmpl,
        institucional: instTmpl,
        leve: leveTmpl,
      },
      hashtags: hashtagsTmpl,
      textoStory: storyTmpl,
      altText: altTmpl,
      origem: 'modelo',
    };
  }

  const altText = gerarAltTextAguardandoInstagram({
    slide,
    formato: params.formato,
    temFoto: comFoto,
  });

  return {
    legendas: {
      completa: completas[idx],
      curta: curtas[idx],
      institucional: institucionais[idx],
      leve: leves[idx],
    },
    hashtags,
    textoStory,
    altText,
    origem: 'modelo',
  };
}

export function gerarKitTextosResumoSemanalFallback(
  slides: readonly SlidePostInstagram[]
): KitTextosInstagram {
  const qtdMais60 = slides.filter((s) => (s.diasNoAcervo ?? 0) >= 60).length;
  const resumoLista = slides
    .slice(0, 6)
    .map(
      (s) =>
        `• ${s.codigo}: ${s.documentoPessoal ? 'Documento pessoal' : s.nome} (${(s.local || '').trim() || 'Local não informado'}, ${formatarDataBrSimples(s.dataAchado)})`
    )
    .join('\n');
  const trecho60 =
    qtdMais60 > 0
      ? ` Priorizando ${qtdMais60} ${
          qtdMais60 === 1 ? 'item que já passou de 60 dias' : 'itens que já passaram de 60 dias'
        } no acervo.`
      : '';

  const legendaBase = `Resumo semanal do SIGAP! Reunimos ${slides.length} ${
    slides.length === 1 ? 'objeto encontrado' : 'objetos encontrados'
  } no IFRN Campus Natal – Centro Histórico que ainda aguardam retirada.${trecho60}\n\n${resumoLista}\n\nÉ seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00). Acervo completo: link na bio.`;

  return {
    legendas: {
      completa: legendaBase,
      curta: `Resumo semanal SIGAP: ${slides.length} itens aguardando dono na Sala D3 (prioridade +60 dias). É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
      institucional: `A SEAC do IFRN Campus Natal – Centro Histórico divulga o resumo semanal do SIGAP com ${slides.length} objetos antigos aguardando retirada.\n\n${resumoLista}\n\nÉ seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00). Acervo completo: link na bio.`,
      leve: `Olha a lista da semana do SIGAP! ${slides.length} objetos ainda procuram quem os perdeu pelo campus.${trecho60}\n\nArraste para ver os códigos! É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.`,
    },
    hashtags: normalizarHashtagsInstagram('#ResumoSemanal #NatalRN', false),
    textoStory: `RESUMO SEMANAL SIGAP\n${slides.length} objetos aguardando dono\nRetire na Sala D3`,
    altText: `Carrossel institucional do SIGAP em verde-escuro com capa de resumo semanal e ${slides.length} cards de objetos antigos aguardando retirada na Sala D3.`,
    origem: 'modelo',
  };
}

/**
 * Garante que nenhum dado pessoal proibido apareça no texto gerado.
 */
export function textoContemPiiProibida(
  texto: string,
  item?: Partial<
    Pick<
      ItemAchado,
      | 'donoNome'
      | 'donoMatricula'
      | 'donoCpf'
      | 'donoContato'
      | 'encontradoPor'
      | 'encontradoPorMatricula'
    >
  >
): boolean {
  if (!texto) return false;
  if (/\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/.test(texto)) return true;
  if (!item) return false;
  const candidatos = [
    item.donoNome,
    item.donoMatricula,
    item.donoCpf,
    item.donoContato,
    item.encontradoPor,
    item.encontradoPorMatricula,
  ]
    .map((v) => (v || '').trim())
    .filter((v) => v.length >= 4);

  const textoNorm = texto.toLowerCase();
  return candidatos.some((c) => textoNorm.includes(c.toLowerCase()));
}
