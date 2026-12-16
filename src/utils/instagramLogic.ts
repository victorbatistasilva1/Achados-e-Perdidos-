import type {
  ItemAchado,
  SlidePostInstagram,
  TipoPostInstagram,
} from '../types/sigap';

export const DIAS_COOLDOWN_POST_INSTAGRAM = 7;
export const MAX_SLIDES_CARROSSEL_INSTAGRAM = 10;

const REGEX_DOCUMENTO_PESSOAL =
  /\b(rg|cnh|cpf|passaporte|identidade|crach[aá]|carteirinha|cart[aã]o|documento|t[ií]tulo\s+de\s+eleitor|carteira\s+de\s+(estudante|trabalho|identidade|motorista|habilita[cç][aã]o|vacina[cç][aã]o)|bilhete\s+[uú]nico|vale[\s-]+transporte|passe\s+estudantil)\b/i;

const HASHTAGS_BASE = [
  '#SIGAP',
  '#AchadosEPerdidos',
  '#IFRN',
  '#IFRNNatal',
  '#CampusNatalCentroHistorico',
];

function formatarDataBrSimples(valor?: string | null): string {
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
  local: string;
  localOutro?: string;
  sala?: string;
}): string {
  const base =
    item.local === 'Outro' && item.localOutro ? item.localOutro : item.local;
  const salaLimpa = (item.sala || '').trim();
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

export function podeGerarPostParaItem(
  item: Pick<ItemAchado, 'status' | 'postadoEm'>,
  agora: Date = new Date()
): { permitido: boolean; diasRestantes?: number; motivo?: string } {
  if (item.status !== 'aguardando') {
    return {
      permitido: false,
      motivo: 'Este objeto já foi devolvido e saiu da fila de publicações.',
    };
  }
  if (!item.postadoEm) {
    return { permitido: true };
  }
  const dtPost = new Date(item.postadoEm);
  if (Number.isNaN(dtPost.getTime())) {
    return { permitido: true };
  }
  const diffMs = agora.getTime() - dtPost.getTime();
  const limiteMs = DIAS_COOLDOWN_POST_INSTAGRAM * 24 * 60 * 60 * 1000;
  if (diffMs < limiteMs) {
    const diasRestantes = Math.max(
      1,
      Math.ceil((limiteMs - diffMs) / (24 * 60 * 60 * 1000))
    );
    return {
      permitido: false,
      diasRestantes,
      motivo: `Este objeto já recebeu um post recentemente. Aguarde ${diasRestantes} ${
        diasRestantes === 1 ? 'dia' : 'dias'
      } para evitar repetição em menos de 7 dias.`,
    };
  }
  return { permitido: true };
}

/**
 * Constrói um slide sanitizado para o Instagram, garantindo remoção integral de
 * dados pessoais (dono, quem encontrou, alegações) e mascaramento completo para documentos.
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
    agora?: Date;
  } = {}
): SlidePostInstagram {
  const docPessoal =
    typeof opcoes.documentoPessoal === 'boolean'
      ? opcoes.documentoPessoal
      : detectarDocumentoPessoal(item.nome, item.descricao);
  const incluirFoto = !docPessoal && opcoes.incluirFoto !== false;
  const fotoSegura = incluirFoto && item.fotoUrl ? item.fotoUrl : undefined;

  return {
    itemId: item.id,
    codigo: item.codigo,
    nome: docPessoal ? 'Documento pessoal encontrado' : item.nome,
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
 * priorizando os objetos há mais tempo no acervo (começando pelos de +60 dias).
 */
export function selecionarItensResumoSemanal<
  T extends Pick<
    ItemAchado,
    'id' | 'status' | 'dataAchado' | 'criadoEm' | 'postadoEm'
  >,
>(itens: readonly T[], agora: Date = new Date(), max = MAX_SLIDES_CARROSSEL_INSTAGRAM): T[] {
  return itens
    .filter(
      (item) =>
        item.status === 'aguardando' && podeGerarPostParaItem(item, agora).permitido
    )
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

export function gerarLegendaFallbackInstagram(params: {
  tipo: TipoPostInstagram;
  slides: readonly SlidePostInstagram[];
}): string {
  const { tipo, slides } = params;
  if (slides.length === 0) {
    return [
      'Confira os objetos que aguardam retirada no setor de Achados & Perdidos do IFRN Campus Natal – Centro Histórico.',
      'É seu? Retire na Sala D3 com documento com foto.',
      'Acervo completo: link na bio.',
      HASHTAGS_BASE.join(' '),
    ].join('\n\n');
  }

  if (tipo === 'voltou_para_casa') {
    const s = slides[0];
    const rotulo = s.documentoPessoal ? 'Documento pessoal' : s.nome;
    const tags = [...HASHTAGS_BASE, '#VoltouParaCasa', '#Devolvido'].join(' ');
    return [
      `Mais um item voltou para casa! O registro ${s.codigo} (${rotulo}), encontrado em ${s.local} no turno ${s.turno.toLowerCase()} em ${formatarDataBrSimples(s.dataAchado)}, já foi devolvido com segurança.`,
      'Perdeu algo pelo campus? Passe na Sala D3 (SEAC, seg–sex, 07h30–21h00) ou acompanhe o acervo completo: link na bio.',
      tags,
    ].join('\n\n');
  }

  if (tipo === 'resumo_semanal') {
    const qtdMais60 = slides.filter((s) => (s.diasNoAcervo ?? 0) >= 60).length;
    const resumoItens = slides
      .slice(0, 5)
      .map(
        (s) =>
          `• ${s.codigo}: ${s.documentoPessoal ? 'Documento pessoal encontrado' : s.nome} (${s.local}, ${formatarDataBrSimples(s.dataAchado)})`
      )
      .join('\n');
    const trechoMais60 =
      qtdMais60 > 0
        ? ` Dando prioridade aos ${qtdMais60} ${
            qtdMais60 === 1 ? 'item que já passa de 60 dias' : 'itens que já passam de 60 dias'
          } aguardando retirada.`
        : '';
    const tags = [...HASHTAGS_BASE, '#ResumoSemanal', '#NatalRN'].join(' ');
    return [
      `Resumo semanal do SIGAP! Reunimos ${slides.length} ${
        slides.length === 1 ? 'objeto encontrado' : 'objetos encontrados'
      } no campus que ainda procuram quem os perdeu.${trechoMais60}`,
      resumoItens,
      'É seu? Retire na Sala D3 com documento com foto (seg–sex, 07h30–21h00). Acervo completo: link na bio.',
      tags,
    ].join('\n\n');
  }

  const s = slides[0];
  const dataFmt = formatarDataBrSimples(s.dataAchado);
  const chamada = s.documentoPessoal
    ? `Um documento pessoal encontrado foi recolhido pela equipe do campus no espaço ${s.local}, durante o turno ${s.turno.toLowerCase()}, em ${dataFmt} (${s.codigo}).`
    : `Encontramos este item por aqui: ${s.nome}. Ele foi recolhido em ${s.local}, no turno ${s.turno.toLowerCase()}, em ${dataFmt} (código ${s.codigo}).`;

  const tags = [
    ...HASHTAGS_BASE,
    s.documentoPessoal ? '#DocumentoEncontrado' : '#ObjetosEncontrados',
    '#NatalRN',
  ].join(' ');

  return [
    `${chamada} Por cuidado e respeito à privacidade, sua retirada é confirmada presencialmente.`,
    'É seu? Retire na Sala D3 com documento com foto, de segunda a sexta, das 07h30 às 21h00. Acervo completo: link na bio.',
    tags,
  ].join('\n\n');
}

export function gerarAltTextFallbackInstagram(params: {
  tipo: TipoPostInstagram;
  slides: readonly SlidePostInstagram[];
}): string {
  const { tipo, slides } = params;
  if (slides.length === 0) {
    return 'Card institucional do SIGAP IFRN Campus Natal – Centro Histórico informando sobre objetos no acervo de Achados e Perdidos.';
  }

  if (tipo === 'voltou_para_casa') {
    const s = slides[0];
    const objeto = s.documentoPessoal ? 'Documento pessoal' : s.nome;
    return `Card verde institucional do SIGAP com o selo Voltou para casa informando que o registro ${s.codigo} (${objeto}), encontrado em ${s.local} em ${formatarDataBrSimples(s.dataAchado)}, foi devolvido na Sala D3.`;
  }

  if (tipo === 'resumo_semanal') {
    const codigos = slides.map((s) => s.codigo).join(', ');
    return `Carrossel institucional do SIGAP com ${slides.length} cards em fundo verde do IFRN destacando objetos aguardando retirada na Sala D3 (${codigos}).`;
  }

  const s = slides[0];
  if (s.documentoPessoal) {
    return `Card institucional do SIGAP em fundo verde com o selo Aguardando dono, código ${s.codigo}, texto Documento pessoal encontrado em ${s.local} no turno ${s.turno} em ${formatarDataBrSimples(s.dataAchado)}, sem foto nem dados pessoais, orientando retirada na Sala D3.`;
  }
  const obsFoto = s.fotoUrl ? ' com foto do item' : '';
  return `Card institucional do SIGAP em fundo verde com o selo Aguardando dono${obsFoto}, código ${s.codigo}, título ${s.nome}, encontrado em ${s.local} no turno ${s.turno} em ${formatarDataBrSimples(s.dataAchado)}, orientando retirada na Sala D3.`;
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
