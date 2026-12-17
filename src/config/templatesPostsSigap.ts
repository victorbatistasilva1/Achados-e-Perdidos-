import type {
  ItemAchado,
  ModuloInfoPostInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
  TemplatePostInstagram,
} from '../types/sigap';
import {
  construirSlideSeguro,
  detectarDocumentoPessoal,
  formatarDataBrSimples,
  formatarLocalSeguroPost,
} from '../utils/instagramLogic';

export interface DefinicaoTemplateInstagram {
  id: TemplatePostInstagram;
  rotulo: string;
  rotuloCurto: string;
  seloPadrao: string;
  temaPadrao: TemaArteInstagram;
  origemObjetos: 'aguardando' | 'devolvido' | 'lista_novos' | 'comunicacao';
  descricaoStudio: string;
}

export const DEFINICOES_TEMPLATES_INSTAGRAM: readonly DefinicaoTemplateInstagram[] = [
  {
    id: 'aguardando',
    rotulo: 'Objeto aguardando dono',
    rotuloCurto: 'Aguardando',
    seloPadrao: 'AGUARDANDO DONO',
    temaPadrao: 'escuro',
    origemObjetos: 'aguardando',
    descricaoStudio: 'Divulgação individual de objeto catalogado em busca do titular.',
  },
  {
    id: 'devolvido',
    rotulo: 'Objeto devolvido',
    rotuloCurto: 'Devolvido',
    seloPadrao: 'OBJETO DEVOLVIDO',
    temaPadrao: 'claro',
    origemObjetos: 'devolvido',
    descricaoStudio: 'Prestação de contas de devolução concluída na Sala D3 (sem dados pessoais).',
  },
  {
    id: 'novos_cadastrados',
    rotulo: 'Novos objetos cadastrados',
    rotuloCurto: 'Novos itens',
    seloPadrao: 'NOVOS REGISTROS',
    temaPadrao: 'escuro',
    origemObjetos: 'lista_novos',
    descricaoStudio: 'Quadro editorial com os registros mais recentes ou carrossel semanal (+60 dias).',
  },
  {
    id: 'aviso',
    rotulo: 'Avisos e comunicados',
    rotuloCurto: 'Avisos',
    seloPadrao: 'COMUNICADO OFICIAL',
    temaPadrao: 'claro',
    origemObjetos: 'comunicacao',
    descricaoStudio: 'Informes de horário, prazos de guarda, recesso ou avisos operacionais da SEAC.',
  },
  {
    id: 'retirada',
    rotulo: 'Informações sobre retirada',
    rotuloCurto: 'Retirada',
    seloPadrao: 'GUIA DE RETIRADA',
    temaPadrao: 'escuro',
    origemObjetos: 'comunicacao',
    descricaoStudio: 'Local, horários, documentos aceitos e procedimentos para retirar um objeto.',
  },
  {
    id: 'campanha',
    rotulo: 'Campanhas de conscientização',
    rotuloCurto: 'Campanha',
    seloPadrao: 'CAMPANHA SIGAP',
    temaPadrao: 'escuro',
    origemObjetos: 'comunicacao',
    descricaoStudio: 'Incentivo à entrega de itens encontrados no campus e cuidado comunitário.',
  },
  {
    id: 'orientacoes',
    rotulo: 'Orientações de utilização',
    rotuloCurto: 'Como usar',
    seloPadrao: 'COMO USAR O SIGAP',
    temaPadrao: 'claro',
    origemObjetos: 'comunicacao',
    descricaoStudio: 'Passo a passo visual para consultar o acervo, comprovar posse e recuperar itens.',
  },
];

export const MAPA_TEMPLATES_INSTAGRAM: Record<
  TemplatePostInstagram,
  DefinicaoTemplateInstagram
> = DEFINICOES_TEMPLATES_INSTAGRAM.reduce(
  (acc, def) => {
    acc[def.id] = def;
    return acc;
  },
  {} as Record<TemplatePostInstagram, DefinicaoTemplateInstagram>
);

export interface PresetComunicacaoInstagram {
  template: Extract<
    TemplatePostInstagram,
    'aviso' | 'retirada' | 'campanha' | 'orientacoes'
  >;
  id: string;
  nomePreset: string;
  codigoTag: string;
  titulo: string;
  descricao: string;
  modulos: [
    ModuloInfoPostInstagram,
    ModuloInfoPostInstagram,
    ModuloInfoPostInstagram,
  ];
  rodapeChamada: string;
  rodapeDetalhe: string;
}

export const PRESETS_COMUNICACAO_INSTAGRAM: Record<
  PresetComunicacaoInstagram['template'],
  PresetComunicacaoInstagram[]
> = {
  aviso: [
    {
      template: 'aviso',
      id: 'aviso-prazo-guarda',
      nomePreset: 'Prazo de guarda (90 dias)',
      codigoTag: 'COMUNICADO · SEAC',
      titulo: 'Prazo de guarda e atualização do acervo',
      descricao:
        'Objetos não reclamados permanecem sob guarda do SIGAP na Sala D3 por até 90 dias antes do encaminhamento institucional.',
      modulos: [
        { rotulo: 'Localização', valor: 'Sala D3 · SEAC' },
        { rotulo: 'Atendimento', valor: 'Seg–Sex, 07h30–21h00' },
        { rotulo: 'Consulta', valor: 'Acervo online SIGAP' },
      ],
      rodapeChamada: 'VERIFIQUE O ACERVO REGULARMENTE.',
      rodapeDetalhe: 'Dúvidas na Sala D3 · Acervo completo: link na bio',
    },
    {
      template: 'aviso',
      id: 'aviso-horario-especial',
      nomePreset: 'Atualização de atendimento',
      codigoTag: 'AVISO · SALA D3',
      titulo: 'Horário de atendimento para devoluções',
      descricao:
        'A retirada de objetos e documentos é realizada presencialmente na Secretaria Acadêmica com conferência de vínculo.',
      modulos: [
        { rotulo: 'Setor', valor: 'SEAC · Sala D3' },
        { rotulo: 'Turnos', valor: 'Manhã, tarde e noite' },
        { rotulo: 'Horário', valor: '07h30 às 21h00' },
      ],
      rodapeChamada: 'ENCONTRE. IDENTIFIQUE. RECUPERE.',
      rodapeDetalhe: 'Campus Natal – Centro Histórico · link na bio',
    },
  ],
  retirada: [
    {
      template: 'retirada',
      id: 'retirada-padrao',
      nomePreset: 'Regras de retirada na Sala D3',
      codigoTag: 'PROTOCOLO · D3',
      titulo: 'Como retirar seu objeto no SIGAP',
      descricao:
        'Localize o código SIG-XXXX no acervo público, registre sua solicitação ou compareça à Sala D3 para validação presencial.',
      modulos: [
        { rotulo: 'Onde retirar', valor: 'Sala D3 (SEAC)' },
        { rotulo: 'Documento', valor: 'Original com foto' },
        { rotulo: 'Horário', valor: 'Seg–Sex, 07h30–21h00' },
      ],
      rodapeChamada: 'SEGURANÇA E CONFERÊNCIA DOCUMENTAL.',
      rodapeDetalhe: 'Apresente código SIG-XXXX · link na bio',
    },
  ],
  campanha: [
    {
      template: 'campanha',
      id: 'campanha-achou-entregue',
      nomePreset: 'Achou algo no campus?',
      codigoTag: 'ENTRE TRILHOS E MEMÓRIAS',
      titulo: 'Achou um objeto perdido? Entregue na Sala D3',
      descricao:
        'Cada objeto catalogado no SIGAP volta mais rápido para quem precisa. Deixe itens encontrados na recepção ou diretamente na SEAC.',
      modulos: [
        { rotulo: 'Ponto focal', valor: 'Sala D3 · SEAC' },
        { rotulo: 'Sigilo', valor: 'Documentos protegidos' },
        { rotulo: 'Acervo', valor: 'Consulta pública 24h' },
      ],
      rodapeChamada: 'CUIDAR DO OUTRO FORTALECE O CAMPUS.',
      rodapeDetalhe: 'IFRN Campus Natal – Centro Histórico · link na bio',
    },
  ],
  orientacoes: [
    {
      template: 'orientacoes',
      id: 'orientacoes-3-passos',
      nomePreset: 'Passo a passo em 3 etapas',
      codigoTag: 'GUIA · 3 ETAPAS',
      titulo: 'Perdeu algo no campus? Veja como recuperar',
      descricao:
        'O SIGAP organiza cada objeto em etapas simples da catalogação à devolução segura na Sala D3.',
      modulos: [
        { rotulo: '01 · Consultar', valor: 'Busque no acervo (bio)' },
        { rotulo: '02 · Comprovar', valor: 'Informe código SIG-XXXX' },
        { rotulo: '03 · Retirar', valor: 'Sala D3 · documento com foto' },
      ],
      rodapeChamada: 'ENCONTRE. IDENTIFIQUE. RECUPERE.',
      rodapeDetalhe: 'Atendimento seg–sex, 07h30–21h00 · link na bio',
    },
  ],
};

function descreverVinculoSemPii(item: Pick<ItemAchado, 'donoTipo'>): string {
  switch (item.donoTipo) {
    case 'Aluno':
      return 'Restituído a estudante do campus';
    case 'Servidor':
      return 'Restituído a servidor(a) do campus';
    case 'Terceirizado':
      return 'Restituído a colaborador(a) do campus';
    case 'Público externo':
      return 'Restituído ao titular mediante conferência';
    default:
      return 'Devolução confirmada na Sala D3';
  }
}

export function construirSlideDevolvidoSeguro(
  item: ItemAchado,
  tema: TemaArteInstagram = 'claro'
): SlidePostInstagram {
  const docPessoal = detectarDocumentoPessoal(item.nome, item.descricao);
  const dataDev = formatarDataBrSimples(item.devolvidoEm || item.dataAchado);
  const localTexto = formatarLocalSeguroPost(item);

  return {
    itemId: item.id,
    codigo: item.codigo,
    nome: docPessoal ? 'Documento pessoal restituído' : item.nome,
    descricao: `${descreverVinculoSemPii(item)}. Registro encerrado com conferência documental no SIGAP.`,
    local: localTexto,
    turno: item.turno,
    dataAchado: item.dataAchado,
    documentoPessoal: docPessoal,
    template: 'devolvido',
    tema,
    seloTexto: 'OBJETO DEVOLVIDO',
    subtituloCodigo: 'ENTREGA CONFIRMADA',
    rodapeChamada: 'MISSÃO CUMPRIDA · ENTRE TRILHOS E MEMÓRIAS',
    rodapeDetalhe: 'Perdeu algo no campus? Consulte o acervo: link na bio',
    modulosInfo: [
      { rotulo: 'Local onde foi encontrado', valor: localTexto },
      { rotulo: 'Devolvido em', valor: dataDev || formatarDataBrSimples(item.dataAchado) },
      { rotulo: 'Situação', valor: 'Via livre · Sala D3' },
    ],
  };
}

export function construirSlideNovosCadastrados(
  itensRecentes: readonly ItemAchado[],
  tema: TemaArteInstagram = 'escuro'
): SlidePostInstagram {
  const lista = itensRecentes.slice(0, 4).map((it) => {
    const ehDoc = detectarDocumentoPessoal(it.nome, it.descricao);
    const localTxt = formatarLocalSeguroPost(it);
    const dataTxt = formatarDataBrSimples(it.dataAchado);
    return {
      codigo: it.codigo,
      nome: ehDoc ? 'Documento pessoal' : it.nome,
      meta: `${localTxt} · ${dataTxt}`,
    };
  });

  const total = itensRecentes.length;
  const maisRecente = itensRecentes[0];

  return {
    itemId: 'novos-cadastrados',
    codigo: `LOT-${String(total).padStart(2, '0')}`,
    nome:
      total === 1
        ? '1 novo objeto cadastrado no acervo'
        : `${total} novos objetos cadastrados no acervo`,
    descricao:
      'Confira os itens catalogados recentemente no campus. Reconheceu algum código? Retire na Sala D3.',
    local: 'Sala D3 (SEAC)',
    turno: maisRecente?.turno || 'Matutino',
    dataAchado: maisRecente?.dataAchado || new Date().toISOString().slice(0, 10),
    documentoPessoal: false,
    template: 'novos_cadastrados',
    tema,
    seloTexto: 'NOVOS REGISTROS NO ACERVO',
    subtituloCodigo: 'CATALOGAÇÃO RECENTE',
    rodapeChamada: 'ENCONTRE. IDENTIFIQUE. RECUPERE.',
    rodapeDetalhe: 'Sala D3 (SEAC) · seg–sex, 07h30–21h00 · link na bio',
    itensListaResumo: lista,
    modulosInfo: [
      { rotulo: 'Registros', valor: `${total} aguardando dono` },
      { rotulo: 'Retirada', valor: 'Sala D3 · documento com foto' },
    ],
  };
}

export function construirSlideComunicacao(params: {
  template: PresetComunicacaoInstagram['template'];
  tema: TemaArteInstagram;
  codigoTag: string;
  titulo: string;
  descricao: string;
  modulos: ModuloInfoPostInstagram[];
  rodapeChamada: string;
  rodapeDetalhe: string;
}): SlidePostInstagram {
  const def = MAPA_TEMPLATES_INSTAGRAM[params.template];
  return {
    itemId: `template-${params.template}`,
    codigo: params.codigoTag.trim() || def.rotuloCurto.toUpperCase(),
    nome: params.titulo.trim() || def.rotulo,
    descricao: params.descricao.trim(),
    local: 'Sala D3 (SEAC)',
    turno: 'Matutino',
    dataAchado: new Date().toISOString().slice(0, 10),
    documentoPessoal: false,
    template: params.template,
    tema: params.tema,
    seloTexto: def.seloPadrao,
    subtituloCodigo: 'IFRN · CAMPUS NATAL-CH',
    rodapeChamada: params.rodapeChamada.trim() || 'ENCONTRE. IDENTIFIQUE. RECUPERE.',
    rodapeDetalhe:
      params.rodapeDetalhe.trim() ||
      'Sala D3 (SEAC) · seg–sex, 07h30–21h00 · link na bio',
    modulosInfo: params.modulos,
  };
}

export function construirSlideComTemaPadrao(
  item: ItemAchado,
  opcoes: {
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
    fotoUrlOverride?: string;
    tema?: TemaArteInstagram;
  } = {}
): SlidePostInstagram {
  const base = construirSlideSeguro(item, opcoes);
  return {
    ...base,
    template: 'aguardando',
    tema: opcoes.tema || 'escuro',
    seloTexto: 'AGUARDANDO DONO',
    subtituloCodigo: base.documentoPessoal ? 'SIGILO LGPD' : 'CATALOGADO',
  };
}
