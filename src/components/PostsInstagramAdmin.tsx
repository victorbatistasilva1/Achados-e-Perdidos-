import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Loader2,
  Maximize2,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  DEFINICOES_TEMPLATES_INSTAGRAM,
  MAPA_TEMPLATES_INSTAGRAM,
  PRESETS_COMUNICACAO_INSTAGRAM,
  construirSlideComTemaPadrao,
  construirSlideComunicacao,
  construirSlideDevolvidoSeguro,
  construirSlideNovosCadastrados,
  type PresetComunicacaoInstagram,
} from '../config/templatesPostsSigap';
import { useFocusTrap } from '../hooks/useFocusTrap';
import {
  gerarKitTextosInstagramApi,
  gerarKitTextosResumoSemanalApi,
  registrarDownloadPostInstagramApi,
} from '../services/instagramService';
import {
  TURNOS_OPCOES,
  type FormatoArteInstagram,
  type ItemAchado,
  type KitTextosInstagram,
  type ModuloInfoPostInstagram,
  type SlidePostInstagram,
  type TemaArteInstagram,
  type TemplatePostInstagram,
  type TomLegendaInstagram,
  type Turno,
} from '../types/sigap';
import {
  ErroAssetPost,
  FORMATOS_INSTAGRAM_META,
  MENSAGEM_ERRO_FONTES_SIMPLES,
  MENSAGEM_TEXTO_NAO_COUBE,
  ORDEM_FORMATOS_INSTAGRAM,
  baixarBlobArquivo,
  carregadorAssetsPostPadrao,
  exportarFormatoJpgBlob,
  gerarPacoteZipCarrosselSemanal,
  gerarPacoteZipInstagram,
  verificarFitArteInstagram,
  verificarFitTodosFormatosInstagram,
} from '../utils/instagramArtGenerator';
import {
  detectarDocumentoPessoal,
  formatarDataBrSimples,
  formatarLocalSeguroPost,
  gerarAltTextAguardandoInstagram,
  gerarKitTextosFallbackInstagram,
  gerarKitTextosResumoSemanalFallback,
  obterStatusDownloadInstagram,
  selecionarItensResumoSemanal,
} from '../utils/instagramLogic';
import {
  type EstadoAjustePreviewInstagram,
  InstagramPostPreview,
} from './InstagramPostPreview';

interface PostsInstagramAdminProps {
  itens: ItemAchado[];
  itemSelecionadoInicialId?: string | null;
  aoLimparItemInicial?: () => void;
  aoItemAtualizado: (item: ItemAchado) => void;
  aoNotificar: (msg: string) => void;
}

type AbaConteudoInstagram = 'legenda' | 'hashtags' | 'story' | 'alt';

type EstadoExportacaoInstagram = 'pronto' | 'gerando' | 'concluido' | 'erro';

const OPCOES_TOM: { valor: TomLegendaInstagram; rotulo: string }[] = [
  { valor: 'completa', rotulo: 'Completa' },
  { valor: 'curta', rotulo: 'Curta' },
  { valor: 'institucional', rotulo: 'Institucional' },
  { valor: 'leve', rotulo: 'Leve e engajadora' },
];

const ABAS_CONTEUDO_META: {
  id: AbaConteudoInstagram;
  rotulo: string;
  titulo: string;
  descricao: string;
}[] = [
  {
    id: 'legenda',
    rotulo: 'Legenda',
    titulo: 'Legenda principal',
    descricao:
      'Escolha o tom institucional e ajuste o texto antes de copiar para a publicação.',
  },
  {
    id: 'hashtags',
    rotulo: 'Hashtags',
    titulo: 'Hashtags sugeridas',
    descricao:
      'De 5 a 8 etiquetas relevantes para ampliar o alcance entre estudantes e servidores.',
  },
  {
    id: 'story',
    rotulo: 'Stories',
    titulo: 'Texto curto para Stories',
    descricao:
      'Chamada direta para acompanhar a arte 9:16 ou repostar o card do feed.',
  },
  {
    id: 'alt',
    rotulo: 'Texto alt',
    titulo: 'Texto alternativo (acessibilidade)',
    descricao:
      'Descrição objetiva da imagem para leitores de tela no campo de acessibilidade do Instagram.',
  },
];

function DiagramaProporcaoFormato({
  formato,
}: {
  formato: FormatoArteInstagram;
}) {
  switch (formato) {
    case 'quadrado':
      return (
        <svg
          viewBox="0 0 36 36"
          className="ig-fmt-diagram"
          aria-hidden="true"
        >
          <rect x="6" y="6" width="24" height="24" rx="2.5" />
          <line x1="10" y1="13" x2="26" y2="13" />
          <rect x="10" y="16" width="16" height="10" rx="1.5" />
        </svg>
      );
    case 'story':
      return (
        <svg
          viewBox="0 0 36 36"
          className="ig-fmt-diagram"
          aria-hidden="true"
        >
          <rect x="10" y="3" width="16" height="30" rx="2.5" />
          <line x1="13" y1="8" x2="23" y2="8" />
          <rect x="12.5" y="11" width="11" height="14" rx="1.5" />
          <line x1="13" y1="28" x2="23" y2="28" />
        </svg>
      );
    case 'paisagem':
      return (
        <svg
          viewBox="0 0 36 36"
          className="ig-fmt-diagram"
          aria-hidden="true"
        >
          <rect x="3" y="10" width="30" height="16" rx="2.5" />
          <rect x="6" y="13" width="9" height="10" rx="1.5" />
          <line x1="18" y1="15.5" x2="29" y2="15.5" />
          <line x1="18" y1="20.5" x2="26" y2="20.5" />
        </svg>
      );
    default:
      return (
        <svg
          viewBox="0 0 36 36"
          className="ig-fmt-diagram"
          aria-hidden="true"
        >
          <rect x="7" y="4" width="22" height="28" rx="2.5" />
          <rect x="10.5" y="9" width="15" height="9" rx="1.5" />
          <line x1="10.5" y1="22" x2="25.5" y2="22" />
          <line x1="10.5" y1="26" x2="21" y2="26" />
        </svg>
      );
  }
}

export function PostsInstagramAdmin({
  itens,
  itemSelecionadoInicialId = null,
  aoLimparItemInicial,
  aoItemAtualizado,
  aoNotificar,
}: PostsInstagramAdminProps) {
  const itensAguardando = useMemo(
    () =>
      itens
        .filter((it) => it.status === 'aguardando')
        .sort((a, b) =>
          String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))
        ),
    [itens]
  );

  const itensDevolvidos = useMemo(
    () =>
      itens
        .filter((it) => it.status === 'devolvido')
        .sort((a, b) =>
          String(b.devolvidoEm || b.criadoEm || '').localeCompare(
            String(a.devolvidoEm || a.criadoEm || '')
          )
        ),
    [itens]
  );

  const [templateAtivo, setTemplateAtivo] =
    useState<TemplatePostInstagram>('aguardando');
  const [temaArte, setTemaArte] = useState<TemaArteInstagram>('escuro');
  const [busca, setBusca] = useState('');
  const [filtroTurno, setFiltroTurno] = useState<'todos' | Turno>('todos');
  const [modoResumoSemanal, setModoResumoSemanal] = useState(false);
  const [itemSelecionadoId, setItemSelecionadoId] = useState<string>('');
  const [itemDevolvidoId, setItemDevolvidoId] = useState<string>('');
  const [novosIdsSelecionados, setNovosIdsSelecionados] = useState<string[]>([]);

  const presetInicialComunicacao = PRESETS_COMUNICACAO_INSTAGRAM.aviso[0];
  const [comunicacaoPresetId, setComunicacaoPresetId] = useState(
    presetInicialComunicacao.id
  );
  const [comCodigoTag, setComCodigoTag] = useState(
    presetInicialComunicacao.codigoTag
  );
  const [comTitulo, setComTitulo] = useState(presetInicialComunicacao.titulo);
  const [comDescricao, setComDescricao] = useState(
    presetInicialComunicacao.descricao
  );
  const [comModulos, setComModulos] = useState<ModuloInfoPostInstagram[]>(
    presetInicialComunicacao.modulos
  );
  const [comRodapeChamada, setComRodapeChamada] = useState(
    presetInicialComunicacao.rodapeChamada
  );
  const [comRodapeDetalhe, setComRodapeDetalhe] = useState(
    presetInicialComunicacao.rodapeDetalhe
  );

  const [formato, setFormato] = useState<FormatoArteInstagram>('feed');
  const [documentoPessoal, setDocumentoPessoal] = useState(false);
  const [nomeArteEditado, setNomeArteEditado] = useState('');
  const [incluirFoto, setIncluirFoto] = useState(true);
  const [fotosExtrasPorItem, setFotosExtrasPorItem] = useState<
    Record<string, string[]>
  >({});
  const [fotoIndiceSelecionado, setFotoIndiceSelecionado] = useState(0);
  const [fotosRedimensionadas, setFotosRedimensionadas] = useState<
    Record<string, string>
  >({});
  const [errosFotosPorFonte, setErrosFotosPorFonte] = useState<
    Record<string, ErroAssetPost>
  >({});
  const [confirmouFotoSemPii, setConfirmouFotoSemPii] = useState(false);
  const [transbordoDom, setTransbordoDom] = useState(false);
  const [transbordoResumoDom, setTransbordoResumoDom] = useState(false);
  const [erroFotoPreview, setErroFotoPreview] = useState<ErroAssetPost | null>(
    null
  );
  const [erroFontePreview, setErroFontePreview] = useState<string | null>(null);
  const [confirmouDownloadSemFontes, setConfirmouDownloadSemFontes] =
    useState(false);
  const [tentandoFontes, setTentandoFontes] = useState(false);
  const [revisaoFontes, setRevisaoFontes] = useState(0);

  const [abaConteudo, setAbaConteudo] =
    useState<AbaConteudoInstagram>('legenda');
  const [tomSelecionado, setTomSelecionado] =
    useState<TomLegendaInstagram>('completa');
  const [kitTextos, setKitTextos] = useState<KitTextosInstagram | null>(null);
  const [variacaoIa, setVariacaoIa] = useState(0);
  const [gerandoIa, setGerandoIa] = useState(false);
  const [baixando, setBaixando] = useState<'jpg' | 'zip' | 'carrossel' | null>(
    null
  );
  const [estadoExportacao, setEstadoExportacao] =
    useState<EstadoExportacaoInstagram>('pronto');
  const [detalheEstadoExportacao, setDetalheEstadoExportacao] = useState('');
  const [slideResumoAtivo, setSlideResumoAtivo] = useState(0);
  const [campoCopiado, setCampoCopiado] = useState<string | null>(null);
  const [modalZoomAberto, setModalZoomAberto] = useState(false);

  const reqSeqRef = useRef(0);
  const exportAbortRef = useRef<AbortController | null>(null);
  const inputFotoRef = useRef<HTMLInputElement | null>(null);
  const modalZoomRef = useRef<HTMLDivElement | null>(null);
  const btnFecharZoomRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return () => {
      exportAbortRef.current?.abort();
    };
  }, []);

  useFocusTrap({
    ativo: modalZoomAberto,
    containerRef: modalZoomRef,
    aoFechar: () => setModalZoomAberto(false),
    focoInicialRef: btnFecharZoomRef,
  });

  const aplicarPresetComunicacao = useCallback(
    (preset: PresetComunicacaoInstagram) => {
      setComunicacaoPresetId(preset.id);
      setComCodigoTag(preset.codigoTag);
      setComTitulo(preset.titulo);
      setComDescricao(preset.descricao);
      setComModulos(preset.modulos.map((m) => ({ ...m })));
      setComRodapeChamada(preset.rodapeChamada);
      setComRodapeDetalhe(preset.rodapeDetalhe);
    },
    []
  );

  const aoSelecionarTemplate = useCallback(
    (novoTemplate: TemplatePostInstagram) => {
      setModoResumoSemanal(false);
      setTemplateAtivo(novoTemplate);
      setTemaArte(MAPA_TEMPLATES_INSTAGRAM[novoTemplate].temaPadrao);
      setConfirmouFotoSemPii(false);
      setTransbordoDom(false);
      setVariacaoIa(0);
      if (
        novoTemplate === 'aviso' ||
        novoTemplate === 'retirada' ||
        novoTemplate === 'campanha' ||
        novoTemplate === 'orientacoes'
      ) {
        const primeiroPreset = PRESETS_COMUNICACAO_INSTAGRAM[novoTemplate][0];
        if (primeiroPreset) aplicarPresetComunicacao(primeiroPreset);
      }
    },
    [aplicarPresetComunicacao]
  );

  const itensFiltrados = useMemo(() => {
    const base =
      templateAtivo === 'devolvido' ? itensDevolvidos : itensAguardando;
    const termo = busca.trim().toLowerCase();
    return base.filter((it) => {
      if (filtroTurno !== 'todos' && it.turno !== filtroTurno) return false;
      if (!termo) return true;
      const doc = detectarDocumentoPessoal(it.nome, it.descricao);
      const nomeSeguro = doc ? 'documento pessoal' : it.nome;
      return (
        it.codigo.toLowerCase().includes(termo) ||
        nomeSeguro.toLowerCase().includes(termo) ||
        it.local.toLowerCase().includes(termo) ||
        (it.localOutro || '').toLowerCase().includes(termo)
      );
    });
  }, [templateAtivo, itensAguardando, itensDevolvidos, busca, filtroTurno]);

  // Aplica item inicial quando vindo do botão "Posts do Instagram" no catálogo
  useEffect(() => {
    if (!itemSelecionadoInicialId) return;
    const existe = itensAguardando.find(
      (it) => it.id === itemSelecionadoInicialId
    );
    if (existe) {
      setModoResumoSemanal(false);
      setTemplateAtivo('aguardando');
      setTemaArte('escuro');
      setItemSelecionadoId(existe.id);
    }
    aoLimparItemInicial?.();
  }, [itemSelecionadoInicialId, itensAguardando, aoLimparItemInicial]);

  // Garante seleção automática ao alternar templates
  useEffect(() => {
    if (modoResumoSemanal) return;
    if (templateAtivo === 'aguardando') {
      if (itensFiltrados.length === 0) {
        if (!itensAguardando.some((i) => i.id === itemSelecionadoId)) {
          setItemSelecionadoId('');
        }
        return;
      }
      if (!itensAguardando.some((i) => i.id === itemSelecionadoId)) {
        setItemSelecionadoId(itensFiltrados[0].id);
      }
    } else if (templateAtivo === 'devolvido') {
      if (itensFiltrados.length === 0) {
        if (!itensDevolvidos.some((i) => i.id === itemDevolvidoId)) {
          setItemDevolvidoId('');
        }
        return;
      }
      if (!itensDevolvidos.some((i) => i.id === itemDevolvidoId)) {
        setItemDevolvidoId(itensFiltrados[0].id);
      }
    }
  }, [
    templateAtivo,
    itensFiltrados,
    itensAguardando,
    itensDevolvidos,
    itemSelecionadoId,
    itemDevolvidoId,
    modoResumoSemanal,
  ]);

  // Mantém seleção padrão dos 4 objetos mais recentes para o template "Novos objetos cadastrados"
  useEffect(() => {
    const validos = novosIdsSelecionados.filter((id) =>
      itensAguardando.some((it) => it.id === id)
    );
    if (validos.length === 0 && itensAguardando.length > 0) {
      setNovosIdsSelecionados(itensAguardando.slice(0, 4).map((it) => it.id));
    } else if (validos.length !== novosIdsSelecionados.length) {
      setNovosIdsSelecionados(validos);
    }
  }, [itensAguardando, novosIdsSelecionados]);

  const itemAtual = useMemo(
    () => itensAguardando.find((it) => it.id === itemSelecionadoId) || null,
    [itensAguardando, itemSelecionadoId]
  );

  const itemDevolvidoAtual = useMemo(
    () => itensDevolvidos.find((it) => it.id === itemDevolvidoId) || null,
    [itensDevolvidos, itemDevolvidoId]
  );

  const itensNovosSelecionados = useMemo(() => {
    const selecionados = itensAguardando.filter((it) =>
      novosIdsSelecionados.includes(it.id)
    );
    return selecionados.length > 0
      ? selecionados.slice(0, 4)
      : itensAguardando.slice(0, 4);
  }, [itensAguardando, novosIdsSelecionados]);

  // Lista de fotos disponíveis do item (foto original + extras adicionadas no estúdio)
  const fotosDisponiveisItem = useMemo(() => {
    if (!itemAtual) return [];
    const lista: string[] = [];
    if (itemAtual.fotoUrl) {
      lista.push(itemAtual.fotoUrl);
    }
    const extras = fotosExtrasPorItem[itemAtual.id] || [];
    for (const ex of extras) {
      if (ex && !lista.includes(ex)) lista.push(ex);
    }
    return lista;
  }, [itemAtual, fotosExtrasPorItem]);

  // Valida e otimiza fotos (até 1400px) preservando transparência e classificando falhas
  useEffect(() => {
    if (fotosDisponiveisItem.length === 0) return;
    let ativo = true;
    const ctrl = new AbortController();
    for (const src of fotosDisponiveisItem) {
      if (fotosRedimensionadas[src] || errosFotosPorFonte[src]) continue;
      void carregadorAssetsPostPadrao
        .carregarImagemValidada(src, {
          maxLado: 1400,
          exportarDataUrl: true,
          signal: ctrl.signal,
        })
        .then((asset) => {
          if (!ativo || !asset.dataUrl) return;
          setFotosRedimensionadas((prev) =>
            prev[src] ? prev : { ...prev, [src]: asset.dataUrl! }
          );
          setErrosFotosPorFonte((prev) => {
            if (!prev[src]) return prev;
            const copia = { ...prev };
            delete copia[src];
            return copia;
          });
        })
        .catch((erro) => {
          if (!ativo) return;
          if (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') return;
          const erroClassificado =
            erro instanceof ErroAssetPost
              ? erro
              : new ErroAssetPost({
                  tipo: 'decodificacao',
                  mensagem: 'Falha ao validar fotografia do objeto.',
                  fonte: src,
                  causa: erro,
                });
          setErrosFotosPorFonte((prev) => ({ ...prev, [src]: erroClassificado }));
        });
    }
    return () => {
      ativo = false;
      ctrl.abort();
    };
  }, [fotosDisponiveisItem, fotosRedimensionadas, errosFotosPorFonte]);

  // Ao trocar ou atualizar um objeto cadastrado, sincroniza estado de privacidade, nome e foto
  useEffect(() => {
    if (!itemAtual) return;
    const ehDoc = detectarDocumentoPessoal(itemAtual.nome, itemAtual.descricao);
    setDocumentoPessoal(ehDoc);
    setNomeArteEditado(itemAtual.nome);
    setIncluirFoto(
      !ehDoc &&
        Boolean(
          itemAtual.fotoUrl ||
            (fotosExtrasPorItem[itemAtual.id]?.length ?? 0) > 0
        )
    );
    setFotoIndiceSelecionado(0);
    setConfirmouFotoSemPii(false);
    setTransbordoDom(false);
    setErroFotoPreview(null);
    setVariacaoIa(0);
    setEstadoExportacao('pronto');
    setDetalheEstadoExportacao('');
  }, [
    itemAtual?.id,
    itemAtual?.atualizadoEm,
    itemAtual?.nome,
    itemAtual?.descricao,
    itemAtual?.fotoUrl,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reseta status visual de exportação quando há alterações na arte
  useEffect(() => {
    setEstadoExportacao((prev) => (prev === 'gerando' ? prev : 'pronto'));
    setDetalheEstadoExportacao('');
  }, [
    templateAtivo,
    temaArte,
    formato,
    nomeArteEditado,
    documentoPessoal,
    incluirFoto,
    fotoIndiceSelecionado,
    itemDevolvidoId,
    novosIdsSelecionados,
    comCodigoTag,
    comTitulo,
    comDescricao,
    comModulos,
    comRodapeChamada,
    comRodapeDetalhe,
    modoResumoSemanal,
  ]);

  const fotoBrutaSelecionada =
    fotosDisponiveisItem[fotoIndiceSelecionado] ??
    fotosDisponiveisItem[0] ??
    '';
  const fotoProcessada = fotoBrutaSelecionada
    ? fotosRedimensionadas[fotoBrutaSelecionada] || fotoBrutaSelecionada
    : undefined;

  const temFotoAtiva =
    !modoResumoSemanal &&
    templateAtivo === 'aguardando' &&
    Boolean(itemAtual && !documentoPessoal && incluirFoto && fotoProcessada);

  const slideAtual: SlidePostInstagram | null = useMemo(() => {
    if (templateAtivo === 'aguardando') {
      if (!itemAtual) return null;
      const nomeParaArte = nomeArteEditado.trim() || itemAtual.nome;
      return construirSlideComTemaPadrao(
        { ...itemAtual, nome: nomeParaArte },
        {
          documentoPessoal,
          incluirFoto: !documentoPessoal && incluirFoto,
          fotoUrlOverride: fotoProcessada,
          tema: temaArte,
        }
      );
    }

    if (templateAtivo === 'devolvido') {
      if (!itemDevolvidoAtual) return null;
      return construirSlideDevolvidoSeguro(itemDevolvidoAtual, temaArte);
    }

    if (templateAtivo === 'novos_cadastrados') {
      if (itensNovosSelecionados.length === 0) return null;
      return construirSlideNovosCadastrados(itensNovosSelecionados, temaArte);
    }

    return construirSlideComunicacao({
      template: templateAtivo,
      tema: temaArte,
      codigoTag: comCodigoTag,
      titulo: comTitulo,
      descricao: comDescricao,
      modulos: comModulos,
      rodapeChamada: comRodapeChamada,
      rodapeDetalhe: comRodapeDetalhe,
    });
  }, [
    templateAtivo,
    temaArte,
    itemAtual,
    nomeArteEditado,
    documentoPessoal,
    incluirFoto,
    fotoProcessada,
    itemDevolvidoAtual,
    itensNovosSelecionados,
    comCodigoTag,
    comTitulo,
    comDescricao,
    comModulos,
    comRodapeChamada,
    comRodapeDetalhe,
  ]);

  const fitFormatoAtual = useMemo(
    () =>
      slideAtual
        ? verificarFitArteInstagram({ slide: slideAtual, formato })
        : null,
    [slideAtual, formato]
  );

  const fitTodosFormatos = useMemo(
    () =>
      slideAtual
        ? verificarFitTodosFormatosInstagram(slideAtual)
        : {
            valido: true,
            formatosComTransbordo: [] as FormatoArteInstagram[],
            formatosComDescricaoOmitida: [] as FormatoArteInstagram[],
          },
    [slideAtual]
  );

  const transbordoFormatoAtual =
    transbordoDom || Boolean(fitFormatoAtual?.transbordou);
  const transbordoEmAlgumFormatoZip = transbordoDom || !fitTodosFormatos.valido;
  const descricaoOmitidaAtual = Boolean(fitFormatoAtual?.descricaoOmitida);
  const descricaoOmitidaEmAlgumFormato =
    descricaoOmitidaAtual ||
    fitTodosFormatos.formatosComDescricaoOmitida.length > 0;

  // Carrossel semanal opcional (+60 dias priorizados)
  const itensResumo = useMemo(
    () => selecionarItensResumoSemanal(itensAguardando),
    [itensAguardando]
  );

  const slidesResumoSemanal: SlidePostInstagram[] = useMemo(() => {
    if (itensResumo.length === 0) return [];
    const slidesItens = itensResumo.map((it) => {
      const f = it.fotoUrl
        ? fotosRedimensionadas[it.fotoUrl] || it.fotoUrl
        : undefined;
      return construirSlideComTemaPadrao(it, {
        incluirFoto: true,
        fotoUrlOverride: f,
        tema: temaArte,
      });
    });
    const qtd60 = slidesItens.filter((s) => (s.diasNoAcervo ?? 0) >= 60).length;
    const capa: SlidePostInstagram = {
      itemId: 'capa-resumo',
      codigo: 'SIGAP',
      nome: 'Objetos procurando seus donos',
      descricao:
        qtd60 > 0
          ? `Prioridade para ${qtd60} item(ns) há mais de 60 dias no acervo. Arraste para conferir os códigos.`
          : 'Confira os objetos recolhidos recentemente no campus que ainda aguardam retirada.',
      local: 'Sala D3 (SEAC)',
      turno: 'Matutino',
      dataAchado: new Date().toISOString().slice(0, 10),
      documentoPessoal: false,
      template: 'novos_cadastrados',
      tema: temaArte,
      ehCapaResumo: true,
      totalItensResumo: slidesItens.length,
      qtdMais60Dias: qtd60,
    };
    return [capa, ...slidesItens];
  }, [itensResumo, fotosRedimensionadas, temaArte]);

  // Garante validação e redimensionamento das fotos do resumo semanal quando ativo
  useEffect(() => {
    if (!modoResumoSemanal) return;
    let ativo = true;
    const ctrl = new AbortController();
    for (const it of itensResumo) {
      if (
        it.fotoUrl &&
        !fotosRedimensionadas[it.fotoUrl] &&
        !errosFotosPorFonte[it.fotoUrl]
      ) {
        const src = it.fotoUrl;
        void carregadorAssetsPostPadrao
          .carregarImagemValidada(src, {
            maxLado: 1400,
            exportarDataUrl: true,
            signal: ctrl.signal,
          })
          .then((asset) => {
            if (!ativo || !asset.dataUrl) return;
            setFotosRedimensionadas((prev) =>
              prev[src] ? prev : { ...prev, [src]: asset.dataUrl! }
            );
          })
          .catch((erro) => {
            if (!ativo) return;
            if (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') return;
            const erroClassificado =
              erro instanceof ErroAssetPost
                ? erro
                : new ErroAssetPost({
                    tipo: 'decodificacao',
                    mensagem: 'Falha ao validar fotografia do resumo semanal.',
                    fonte: src,
                    causa: erro,
                  });
            setErrosFotosPorFonte((prev) => ({
              ...prev,
              [src]: erroClassificado,
            }));
          });
      }
    }
    return () => {
      ativo = false;
      ctrl.abort();
    };
  }, [modoResumoSemanal, itensResumo, fotosRedimensionadas, errosFotosPorFonte]);

  const slidesResumoComTransbordo = useMemo(() => {
    if (!modoResumoSemanal || slidesResumoSemanal.length === 0) return [];
    return slidesResumoSemanal
      .map((s, idx) => ({
        indice: idx + 1,
        codigo: s.codigo,
        transbordou: verificarFitArteInstagram({ slide: s, formato: 'feed' })
          .transbordou,
      }))
      .filter((r) => r.transbordou);
  }, [modoResumoSemanal, slidesResumoSemanal]);

  const slidesResumoComErroFoto = useMemo(() => {
    if (!modoResumoSemanal || slidesResumoSemanal.length === 0) return [];
    return slidesResumoSemanal
      .map((s, idx) => ({
        indice: idx + 1,
        codigo: s.codigo,
        erro: s.fotoUrl ? errosFotosPorFonte[s.fotoUrl] : undefined,
      }))
      .filter((r) => Boolean(r.erro));
  }, [modoResumoSemanal, slidesResumoSemanal, errosFotosPorFonte]);

  const resumoTemTransbordo =
    transbordoResumoDom || slidesResumoComTransbordo.length > 0;

  const resumoTemAlgumaFoto = useMemo(
    () =>
      modoResumoSemanal &&
      slidesResumoSemanal.some(
        (s) => !s.ehCapaResumo && !s.documentoPessoal && Boolean(s.fotoUrl)
      ),
    [modoResumoSemanal, slidesResumoSemanal]
  );

  // Atualiza textos imediatamente com modelo local e solicita enriquecimento opcional
  const carregarKitTextos = useCallback(
    async (opcoes: { usarApi: boolean; novaVariacao?: number }) => {
      const proxVar = opcoes.novaVariacao ?? variacaoIa;
      const reqId = ++reqSeqRef.current;

      if (modoResumoSemanal) {
        const apenasItens = slidesResumoSemanal.filter((s) => !s.ehCapaResumo);
        setKitTextos(gerarKitTextosResumoSemanalFallback(apenasItens));
        if (!opcoes.usarApi || apenasItens.length === 0) return;
        setGerandoIa(true);
        try {
          const res = await gerarKitTextosResumoSemanalApi(proxVar);
          if (reqSeqRef.current === reqId) {
            setKitTextos(res.kit);
          }
        } catch {
          // mantém fallback local já exibido
        } finally {
          if (reqSeqRef.current === reqId) setGerandoIa(false);
        }
        return;
      }

      if (!slideAtual) {
        setKitTextos(null);
        return;
      }

      setKitTextos(
        gerarKitTextosFallbackInstagram({
          slide: slideAtual,
          temFoto: temFotoAtiva,
          variacao: proxVar,
          formato,
        })
      );

      if (!opcoes.usarApi || templateAtivo !== 'aguardando' || !itemAtual) {
        return;
      }
      setGerandoIa(true);
      try {
        const kit = await gerarKitTextosInstagramApi({
          itemId: itemAtual.id,
          documentoPessoal,
          temFoto: temFotoAtiva,
          variacao: proxVar,
          formato,
          tema: temaArte,
        });
        if (reqSeqRef.current === reqId) {
          setKitTextos({
            ...kit,
            altText: gerarAltTextAguardandoInstagram({
              slide: slideAtual,
              formato,
              temFoto: temFotoAtiva,
            }),
          });
        }
      } catch {
        // mantém fallback local
      } finally {
        if (reqSeqRef.current === reqId) setGerandoIa(false);
      }
    },
    [
      variacaoIa,
      modoResumoSemanal,
      slidesResumoSemanal,
      templateAtivo,
      itemAtual,
      slideAtual,
      temFotoAtiva,
      documentoPessoal,
      formato,
      temaArte,
    ]
  );

  // Atualiza textos ao mudar template, item, edição de comunicação, privacidade ou modo
  useEffect(() => {
    void carregarKitTextos({
      usarApi: templateAtivo === 'aguardando' || modoResumoSemanal,
      novaVariacao: 0,
    });
  }, [
    templateAtivo,
    itemAtual?.id,
    itemAtual?.atualizadoEm,
    itemDevolvidoAtual?.id,
    itemDevolvidoAtual?.atualizadoEm,
    novosIdsSelecionados,
    comCodigoTag,
    comTitulo,
    comDescricao,
    comModulos,
    documentoPessoal,
    temFotoAtiva,
    modoResumoSemanal,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

  // Mantém o altText (e textos locais no modo modelo) sincronizado com formato, tema e título em "aguardando"
  useEffect(() => {
    if (modoResumoSemanal || templateAtivo !== 'aguardando' || !slideAtual) return;
    setKitTextos((prev) => {
      if (!prev) return prev;
      if (prev.origem === 'modelo') {
        return gerarKitTextosFallbackInstagram({
          slide: slideAtual,
          temFoto: temFotoAtiva,
          variacao: variacaoIa,
          formato,
        });
      }
      const altAtualizado = gerarAltTextAguardandoInstagram({
        slide: slideAtual,
        formato,
        temFoto: temFotoAtiva,
      });
      if (prev.altText === altAtualizado) return prev;
      return {
        ...prev,
        altText: altAtualizado,
      };
    });
  }, [
    modoResumoSemanal,
    templateAtivo,
    slideAtual,
    formato,
    temaArte,
    nomeArteEditado,
    temFotoAtiva,
    variacaoIa,
  ]);

  async function aoGerarOutraVersao() {
    const prox = variacaoIa + 1;
    setVariacaoIa(prox);
    await carregarKitTextos({ usarApi: true, novaVariacao: prox });
    aoNotificar('Nova variação de legendas gerada.');
  }

  async function aoAnexarFotoLocal(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = '';
    if (!arquivo || !itemAtual) return;

    let reduzida: string | undefined;
    try {
      const asset = await carregadorAssetsPostPadrao.carregarImagemValidada(
        arquivo,
        {
          maxLado: 1400,
          exportarDataUrl: true,
          forcarRecarga: true,
        }
      );
      reduzida = asset.dataUrl;
    } catch (erro) {
      const msg =
        erro instanceof Error
          ? erro.message
          : 'Não foi possível processar essa imagem.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }

    if (!reduzida) {
      aoNotificar('Não foi possível processar essa imagem.');
      return;
    }

    const fotoReduzida = reduzida;
    setErroFotoPreview(null);
    setFotosRedimensionadas((prev) => ({ ...prev, [fotoReduzida]: fotoReduzida }));
    setFotosExtrasPorItem((prev) => {
      const atuais = prev[itemAtual.id] || [];
      const proxLista = [...atuais, fotoReduzida];
      const baseCount = itemAtual.fotoUrl ? 1 : 0;
      setFotoIndiceSelecionado(baseCount + proxLista.length - 1);
      return { ...prev, [itemAtual.id]: proxLista };
    });

    if (!documentoPessoal) {
      setIncluirFoto(true);
      setConfirmouFotoSemPii(false);
    }
    aoNotificar('Foto adicionada e ajustada para até 1400 px.');
  }

  function aoRemoverFotoExtraOuOcultar() {
    if (!itemAtual) return;
    setIncluirFoto(false);
    setConfirmouFotoSemPii(false);
    setErroFotoPreview(null);
  }

  const aoAtualizarEstadoPreview = useCallback(
    (st: EstadoAjustePreviewInstagram) => {
      setTransbordoDom(st.transbordou);
      setErroFotoPreview(st.erroFoto ?? null);
      setErroFontePreview(st.erroFonte ?? null);
      if (!st.erroFonte) {
        setConfirmouDownloadSemFontes(false);
      }
    },
    []
  );

  const aoAtualizarEstadoPreviewResumo = useCallback(
    (st: EstadoAjustePreviewInstagram) => {
      setTransbordoResumoDom(st.transbordou);
      setErroFontePreview(st.erroFonte ?? null);
      if (!st.erroFonte) {
        setConfirmouDownloadSemFontes(false);
      }
    },
    []
  );

  const aoLimparConfirmacaoFontes = useCallback(() => {
    setErroFontePreview(null);
    setConfirmouDownloadSemFontes(false);
  }, []);

  async function aoTentarRecarregarFontes() {
    if (tentandoFontes) return;
    setTentandoFontes(true);
    setErroFontePreview(null);
    setConfirmouDownloadSemFontes(false);
    try {
      carregadorAssetsPostPadrao.invalidarFontes();
      const estado = await carregadorAssetsPostPadrao.garantirFontesCarregadas({
        forcar: true,
        exigirTodas: false,
      });
      setRevisaoFontes((v) => v + 1);
      if (estado.disponivel && !estado.prontas) {
        setErroFontePreview(MENSAGEM_ERRO_FONTES_SIMPLES);
        aoNotificar(MENSAGEM_ERRO_FONTES_SIMPLES);
      } else {
        setErroFontePreview(null);
        aoNotificar('Fontes carregadas com sucesso.');
      }
    } finally {
      setTentandoFontes(false);
    }
  }

  async function registrarBaixaObjeto(alvoId: string) {
    try {
      const atualizado = await registrarDownloadPostInstagramApi(alvoId);
      aoItemAtualizado(atualizado);
    } catch {
      // download já concluído no navegador
    }
  }

  const downloadBloqueadoPorFoto =
    (temFotoAtiva || resumoTemAlgumaFoto) && !confirmouFotoSemPii;
  const downloadBloqueadoPorFontes =
    Boolean(erroFontePreview) && !confirmouDownloadSemFontes;

  async function aoBaixarFormatoAtual() {
    if (!slideAtual || baixando) return;
    if (temFotoAtiva && !confirmouFotoSemPii) {
      const msg =
        'Confirme que a foto não mostra rostos, documentos ou dados pessoais antes de baixar.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }
    if (erroFontePreview && !confirmouDownloadSemFontes) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(erroFontePreview);
      aoNotificar(erroFontePreview);
      return;
    }
    if (erroFotoPreview && temFotoAtiva) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(erroFotoPreview.message);
      aoNotificar(erroFotoPreview.message);
      return;
    }
    if (
      transbordoDom ||
      verificarFitArteInstagram({ slide: slideAtual, formato }).transbordou
    ) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(MENSAGEM_TEXTO_NAO_COUBE);
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    exportAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    exportAbortRef.current = abortCtrl;
    setBaixando('jpg');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao(
      'Verificando fontes e renderizando arte JPG em qualidade 92%...'
    );
    try {
      const { blob, nomeArquivo } = await exportarFormatoJpgBlob({
        slide: slideAtual,
        formato,
        opcoes: {
          signal: abortCtrl.signal,
          exigirFontes: !confirmouDownloadSemFontes,
        },
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (templateAtivo === 'aguardando' && itemAtual) {
        await registrarBaixaObjeto(itemAtual.id);
      }
      setEstadoExportacao('concluido');
      setDetalheEstadoExportacao(`${nomeArquivo} salvo com sucesso.`);
      aoNotificar(`Imagem ${nomeArquivo} baixada (JPG 92%).`);
    } catch (err) {
      if (err instanceof ErroAssetPost && err.tipo === 'cancelado') return;
      if (err instanceof ErroAssetPost && err.tipo === 'fonte') {
        setErroFontePreview(err.message);
        setConfirmouDownloadSemFontes(false);
      }
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar imagem JPG.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
      if (exportAbortRef.current === abortCtrl) {
        exportAbortRef.current = null;
      }
      setBaixando(null);
    }
  }

  async function aoBaixarTodosZip() {
    if (!slideAtual || !kitTextos || baixando) return;
    if (temFotoAtiva && !confirmouFotoSemPii) {
      const msg =
        'Confirme que a foto não mostra rostos, documentos ou dados pessoais antes de baixar.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }
    if (erroFontePreview && !confirmouDownloadSemFontes) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(erroFontePreview);
      aoNotificar(erroFontePreview);
      return;
    }
    if (erroFotoPreview && temFotoAtiva) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(erroFotoPreview.message);
      aoNotificar(erroFotoPreview.message);
      return;
    }
    const checagemZip = verificarFitTodosFormatosInstagram(slideAtual);
    if (transbordoDom || !checagemZip.valido) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(MENSAGEM_TEXTO_NAO_COUBE);
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    exportAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    exportAbortRef.current = abortCtrl;
    setBaixando('zip');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao(
      'Verificando fontes e gerando pacote ZIP com os 4 formatos e textos...'
    );
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipInstagram({
        slide: slideAtual,
        kit: kitTextos,
        legendasAtuais: kitTextos.legendas,
        opcoes: {
          signal: abortCtrl.signal,
          exigirFontes: !confirmouDownloadSemFontes,
        },
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (templateAtivo === 'aguardando' && itemAtual) {
        await registrarBaixaObjeto(itemAtual.id);
      }
      setEstadoExportacao('concluido');
      setDetalheEstadoExportacao(
        `${nomeArquivo} baixado com 4 artes e arquivo de textos.`
      );
      aoNotificar(
        `Pacote ${nomeArquivo} baixado com os 4 formatos JPG e os textos.`
      );
    } catch (err) {
      if (err instanceof ErroAssetPost && err.tipo === 'cancelado') return;
      if (err instanceof ErroAssetPost && err.tipo === 'fonte') {
        setErroFontePreview(err.message);
        setConfirmouDownloadSemFontes(false);
      }
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar pacote ZIP.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
      if (exportAbortRef.current === abortCtrl) {
        exportAbortRef.current = null;
      }
      setBaixando(null);
    }
  }

  async function aoBaixarCarrosselSemanalZip() {
    if (slidesResumoSemanal.length === 0 || !kitTextos || baixando) return;
    if (resumoTemAlgumaFoto && !confirmouFotoSemPii) {
      const msg =
        'Confirme que as fotos dos objetos não exibem rostos, documentos ou dados pessoais.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }
    if (erroFontePreview && !confirmouDownloadSemFontes) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(erroFontePreview);
      aoNotificar(erroFontePreview);
      return;
    }
    if (slidesResumoComErroFoto.length > 0) {
      const afetadosFoto = slidesResumoComErroFoto
        .map((r) => `Slide ${r.indice} (${r.codigo})`)
        .join(', ');
      const msg = `Há fotografias indisponíveis ou bloqueadas por CORS nos slides: ${afetadosFoto}.`;
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }
    if (resumoTemTransbordo) {
      const afetados = slidesResumoComTransbordo
        .map((r) => `Slide ${r.indice} (${r.codigo})`)
        .join(', ');
      const msg = afetados
        ? `${MENSAGEM_TEXTO_NAO_COUBE} Slides afetados: ${afetados}.`
        : MENSAGEM_TEXTO_NAO_COUBE;
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
      return;
    }
    exportAbortRef.current?.abort();
    const abortCtrl = new AbortController();
    exportAbortRef.current = abortCtrl;
    setBaixando('carrossel');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao(
      `Verificando fontes e gerando carrossel com ${slidesResumoSemanal.length} slides...`
    );
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipCarrosselSemanal({
        slides: slidesResumoSemanal,
        kit: kitTextos,
        opcoes: {
          signal: abortCtrl.signal,
          exigirFontes: !confirmouDownloadSemFontes,
        },
      });
      baixarBlobArquivo(blob, nomeArquivo);
      setEstadoExportacao('concluido');
      setDetalheEstadoExportacao(`${nomeArquivo} salvo com sucesso.`);
      aoNotificar(`Carrossel semanal (${nomeArquivo}) baixado.`);
    } catch (err) {
      if (err instanceof ErroAssetPost && err.tipo === 'cancelado') return;
      if (err instanceof ErroAssetPost && err.tipo === 'fonte') {
        setErroFontePreview(err.message);
        setConfirmouDownloadSemFontes(false);
      }
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar carrossel semanal.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
      if (exportAbortRef.current === abortCtrl) {
        exportAbortRef.current = null;
      }
      setBaixando(null);
    }
  }

  async function aoCopiarCampo(chave: string, texto: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setCampoCopiado(chave);
      aoNotificar('Texto copiado para a área de transferência.');
      window.setTimeout(() => {
        setCampoCopiado((atual) => (atual === chave ? null : atual));
      }, 2200);
    } catch {
      aoNotificar('Não foi possível copiar automaticamente. Use Ctrl+C.');
    }
  }

  const statusDownloadAtual =
    templateAtivo === 'aguardando' && itemAtual
      ? obterStatusDownloadInstagram(itemAtual)
      : null;
  const qtdMais60 = useMemo(
    () =>
      itensResumo.filter((it) => {
        const diff =
          (Date.now() - new Date(`${it.dataAchado}T00:00:00`).getTime()) /
          (24 * 60 * 60 * 1000);
        return diff >= 60;
      }).length,
    [itensResumo]
  );

  const formatoMetaAtivo = modoResumoSemanal
    ? FORMATOS_INSTAGRAM_META.feed
    : FORMATOS_INSTAGRAM_META[formato];

  const definicaoTemplateAtivo = MAPA_TEMPLATES_INSTAGRAM[templateAtivo];
  const ehTemplateComunicacao =
    templateAtivo === 'aviso' ||
    templateAtivo === 'retirada' ||
    templateAtivo === 'campanha' ||
    templateAtivo === 'orientacoes';

  const passo1Concluido = Boolean(modoResumoSemanal || slideAtual);
  const passo2Concluido = modoResumoSemanal
    ? !resumoTemTransbordo
    : Boolean(slideAtual && !transbordoFormatoAtual);

  const resumoExportStatus = useMemo(() => {
    if (estadoExportacao === 'gerando') {
      return {
        classe: 'ig-export-status-gerando',
        titulo: 'Gerando...',
        detalhe: detalheEstadoExportacao || 'Preparando arquivo para download.',
      };
    }
    if (estadoExportacao === 'concluido') {
      return {
        classe: 'ig-export-status-concluido',
        titulo: 'Download concluído',
        detalhe:
          detalheEstadoExportacao ||
          'Material salvo no dispositivo para publicação manual.',
      };
    }
    if (estadoExportacao === 'erro') {
      return {
        classe: 'ig-export-status-erro',
        titulo: 'Erro na geração',
        detalhe:
          detalheEstadoExportacao ||
          'Verifique os avisos acima e tente novamente.',
      };
    }
    if (
      (!modoResumoSemanal && erroFotoPreview && temFotoAtiva) ||
      (modoResumoSemanal && slidesResumoComErroFoto.length > 0)
    ) {
      const detalheFoto = modoResumoSemanal
        ? `Slides com falha na foto: ${slidesResumoComErroFoto
            .map((r) => `Slide ${r.indice} (${r.codigo})`)
            .join(', ')}.`
        : `${erroFotoPreview?.message || 'Falha ao carregar foto.'} Anexe um arquivo local ou oculte a foto.`;
      return {
        classe: 'ig-export-status-erro',
        titulo: 'Falha na fotografia',
        detalhe: detalheFoto,
      };
    }
    if (erroFontePreview && !confirmouDownloadSemFontes) {
      return {
        classe: 'ig-export-status-atencao',
        titulo: 'Fontes não carregadas',
        detalhe: erroFontePreview,
      };
    }
    if (
      (modoResumoSemanal && resumoTemTransbordo) ||
      (!modoResumoSemanal && transbordoFormatoAtual)
    ) {
      return {
        classe: 'ig-export-status-erro',
        titulo: 'Ajuste necessário na arte',
        detalhe: 'Encurte o nome do objeto para liberar o download.',
      };
    }
    if (downloadBloqueadoPorFoto) {
      return {
        classe: 'ig-export-status-atencao',
        titulo: 'Revisão de foto pendente',
        detalhe:
          'Confirme na verificação LGPD que não há dados pessoais visíveis.',
      };
    }
    return {
      classe: 'ig-export-status-pronto',
      titulo: 'Pronto para baixar',
      detalhe: modoResumoSemanal
        ? `Carrossel 4:5 · ${slidesResumoSemanal.length} slides em JPG 92%.`
        : `${formatoMetaAtivo.rotulo} (${formatoMetaAtivo.largura}×${formatoMetaAtivo.altura} px · JPG 92%).`,
    };
  }, [
    estadoExportacao,
    detalheEstadoExportacao,
    modoResumoSemanal,
    erroFotoPreview,
    temFotoAtiva,
    slidesResumoComErroFoto,
    erroFontePreview,
    confirmouDownloadSemFontes,
    resumoTemTransbordo,
    transbordoFormatoAtual,
    downloadBloqueadoPorFoto,
    slidesResumoSemanal.length,
    formatoMetaAtivo,
  ]);

  const slidesParaZoom = modoResumoSemanal
    ? slidesResumoSemanal
    : slideAtual
      ? [slideAtual]
      : [];
  const slideAtivoParaZoom = modoResumoSemanal ? slideResumoAtivo : 0;

  return (
    <section
      className="ig-admin-secao"
      aria-label="SIGAP Studio — Estúdio de Publicações para o Instagram"
      data-testid="central-posts-instagram"
    >
      {/* Cabeçalho do Estúdio + Alternador de Modo */}
      <header className="ig-studio-topo">
        <div className="ig-studio-identidade">
          <div className="ig-studio-filete-marca" aria-hidden="true" />
          <div className="ig-studio-titulos">
            <span className="ig-studio-kicker">
              SIGAP STUDIO · ESTÚDIO DE PUBLICAÇÕES
            </span>
            <h2 className="ig-studio-titulo">
              Comunicação, Patrimônio e Memória
            </h2>
            <p className="ig-studio-subtitulo">
              Geração de artes em JPG (92%) e textos institucionais para
              publicação manual no Instagram ·{' '}
              <span className="ig-num-tabular">
                {itensAguardando.length}{' '}
                {itensAguardando.length === 1
                  ? 'objeto aguardando dono'
                  : 'objetos aguardando dono'}
              </span>
            </p>
          </div>
        </div>

        <div
          className="ig-studio-modo-switch"
          role="group"
          aria-label="Modo de criação"
        >
          <button
            type="button"
            className={`ig-modo-btn ${
              !modoResumoSemanal ? 'ig-modo-btn-ativo' : ''
            }`}
            onClick={() => setModoResumoSemanal(false)}
          >
            <ImageIcon size={15} aria-hidden="true" />
            <span>Post individual</span>
          </button>

          <button
            type="button"
            className={`ig-modo-btn ${
              modoResumoSemanal ? 'ig-modo-btn-ativo' : ''
            }`}
            disabled={itensResumo.length === 0}
            onClick={() => {
              setModoResumoSemanal(true);
              setSlideResumoAtivo(0);
              setConfirmouFotoSemPii(false);
            }}
            data-testid="btn-ig-modo-resumo"
          >
            <Layers size={15} aria-hidden="true" />
            <span>
              Resumo semanal (+60 dias
              {qtdMais60 > 0 ? `: ${qtdMais60}` : ''})
            </span>
          </button>
        </div>
      </header>

      {/* Barra de família editorial dos 7 templates */}
      {!modoResumoSemanal && (
        <nav
          className="ig-studio-templates-bar"
          aria-label="Modelos gráficos institucionais"
          data-testid="ig-templates-bar"
        >
          {DEFINICOES_TEMPLATES_INSTAGRAM.map((def) => {
            const ativo = templateAtivo === def.id;
            return (
              <button
                key={def.id}
                type="button"
                className={`ig-template-chip ${
                  ativo ? 'ig-template-chip-ativo' : ''
                }`}
                onClick={() => aoSelecionarTemplate(def.id)}
                data-testid={`ig-template-${def.id}`}
                aria-pressed={ativo}
              >
                <span className="ig-template-chip-titulo">
                  {def.rotuloCurto}
                </span>
                <span className="ig-template-chip-selo">{def.seloPadrao}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Indicador compacto de fluxo em 3 etapas */}
      <nav
        className="ig-studio-passos"
        aria-label="Etapas de produção do post"
      >
        <div
          className={`ig-passo-item ${
            passo1Concluido ? 'ig-passo-concluido' : 'ig-passo-ativo'
          }`}
        >
          <span className="ig-passo-num" aria-hidden="true">
            {passo1Concluido ? <Check size={12} /> : '1'}
          </span>
          <span className="ig-passo-texto">
            {ehTemplateComunicacao
              ? '1. Configurar conteúdo'
              : templateAtivo === 'novos_cadastrados'
                ? '1. Selecionar lote'
                : '1. Selecionar objeto'}
          </span>
        </div>

        <span className="ig-passo-separador" aria-hidden="true" />

        <div
          className={`ig-passo-item ${
            passo2Concluido && passo1Concluido
              ? 'ig-passo-concluido'
              : passo1Concluido
                ? 'ig-passo-ativo'
                : ''
          }`}
        >
          <span className="ig-passo-num" aria-hidden="true">
            {passo2Concluido && passo1Concluido ? <Check size={12} /> : '2'}
          </span>
          <span className="ig-passo-texto">2. Personalizar arte</span>
        </div>

        <span className="ig-passo-separador" aria-hidden="true" />

        <div
          className={`ig-passo-item ${
            estadoExportacao === 'concluido'
              ? 'ig-passo-concluido'
              : passo1Concluido
                ? 'ig-passo-ativo'
                : ''
          }`}
        >
          <span className="ig-passo-num" aria-hidden="true">
            {estadoExportacao === 'concluido' ? <Check size={12} /> : '3'}
          </span>
          <span className="ig-passo-texto">3. Preparar publicação</span>
        </div>
      </nav>

      <div className="ig-studio-grid">
        {/* ZONA 1: Conteúdo ou seleção contextual conforme o template */}
        <aside
          className="ig-zona-selecao"
          aria-label={`Etapa 1: ${definicaoTemplateAtivo.rotulo}`}
        >
          {(templateAtivo === 'aguardando' || templateAtivo === 'devolvido') && (
            <>
              <div className="ig-bloco-cabecalho">
                <div className="ig-bloco-etapa">
                  <span className="ig-etapa-indice">1</span>
                  <h3 className="ig-bloco-titulo">
                    {templateAtivo === 'devolvido'
                      ? 'Selecionar devolvido'
                      : 'Selecionar objeto'}
                  </h3>
                </div>
                <span className="ig-bloco-contagem ig-num-tabular">
                  {itensFiltrados.length}{' '}
                  {itensFiltrados.length === 1 ? 'item' : 'itens'}
                </span>
              </div>

              {templateAtivo === 'devolvido' && (
                <p className="ig-nota-pequena ig-nota-sem-margem">
                  Privacidade LGPD: dados do titular são removidos
                  automaticamente da arte e da legenda.
                </p>
              )}

              <div className="ig-fila-filtros">
                <div className="ig-busca-wrap">
                  <Search
                    size={15}
                    className="ig-busca-icone"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    className="form-input ig-busca-input"
                    placeholder="Buscar código, item ou local..."
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    aria-label={
                      templateAtivo === 'devolvido'
                        ? 'Buscar objeto devolvido'
                        : 'Buscar objeto aguardando dono'
                    }
                    data-testid="ig-busca-objetos"
                  />
                </div>

                <div
                  className="ig-turnos-filtros"
                  role="group"
                  aria-label="Filtrar por turno"
                >
                  <button
                    type="button"
                    className={`ig-turno-btn ${
                      filtroTurno === 'todos' ? 'ig-turno-btn-ativo' : ''
                    }`}
                    onClick={() => setFiltroTurno('todos')}
                  >
                    Todos
                  </button>
                  {TURNOS_OPCOES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className={`ig-turno-btn ${
                        filtroTurno === t ? 'ig-turno-btn-ativo' : ''
                      }`}
                      onClick={() => setFiltroTurno(t)}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ig-fila-lista" data-testid="ig-lista-objetos">
                {itensFiltrados.length === 0 ? (
                  <div className="ig-lista-vazia-filtro">
                    {templateAtivo === 'devolvido'
                      ? 'Nenhum objeto devolvido corresponde aos filtros atuais.'
                      : 'Nenhum objeto aguardando corresponde aos filtros atuais.'}
                  </div>
                ) : (
                  itensFiltrados.map((it) => {
                    const ehDoc = detectarDocumentoPessoal(
                      it.nome,
                      it.descricao
                    );
                    const statusDl =
                      templateAtivo === 'aguardando'
                        ? obterStatusDownloadInstagram(it)
                        : null;
                    const ativo =
                      !modoResumoSemanal &&
                      (templateAtivo === 'devolvido'
                        ? itemDevolvidoAtual?.id === it.id
                        : itemAtual?.id === it.id);

                    return (
                      <button
                        key={it.id}
                        type="button"
                        className={`ig-fila-item ${
                          ativo ? 'ig-fila-item-ativo' : ''
                        }`}
                        onClick={() => {
                          setModoResumoSemanal(false);
                          if (templateAtivo === 'devolvido') {
                            setItemDevolvidoId(it.id);
                          } else {
                            setItemSelecionadoId(it.id);
                          }
                        }}
                        data-testid={`ig-objeto-item-${it.codigo}`}
                      >
                        <div className="ig-fila-item-topo">
                          <span className="modal-item-codigo ig-num-tabular">
                            {it.codigo}
                          </span>

                          <div className="ig-fila-item-status-grupo">
                            {templateAtivo === 'devolvido' ? (
                              <span className="ig-status-texto">Devolvido</span>
                            ) : statusDl?.baixadoRecentemente ? (
                              <span
                                className="ig-status-texto ig-status-texto-baixado"
                                data-testid={`badge-post-baixado-${it.codigo}`}
                                title={`Baixado em ${formatarDataBrSimples(
                                  statusDl.baixadoEm
                                )} por ${statusDl.baixadoPor || 'Admin'}`}
                              >
                                Post baixado
                              </span>
                            ) : (
                              <span className="ig-status-texto">Aguardando</span>
                            )}

                            {ativo && (
                              <span
                                className="ig-fila-selecionado-marca"
                                aria-label="Selecionado"
                              >
                                <Check size={13} aria-hidden="true" />
                              </span>
                            )}
                          </div>
                        </div>

                        <strong className="ig-fila-item-titulo">
                          {ehDoc
                            ? templateAtivo === 'devolvido'
                              ? 'Documento pessoal restituído'
                              : 'Documento pessoal'
                            : it.nome}
                        </strong>

                        <div className="ig-fila-item-meta ig-num-tabular">
                          <span>{formatarLocalSeguroPost(it)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{it.turno}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {formatarDataBrSimples(
                              templateAtivo === 'devolvido'
                                ? it.devolvidoEm || it.dataAchado
                                : it.dataAchado
                            )}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </>
          )}

          {templateAtivo === 'novos_cadastrados' && (
            <>
              <div className="ig-bloco-cabecalho">
                <div className="ig-bloco-etapa">
                  <span className="ig-etapa-indice">1</span>
                  <h3 className="ig-bloco-titulo">Lote de novos registros</h3>
                </div>
                <span className="ig-bloco-contagem ig-num-tabular">
                  {itensNovosSelecionados.length}/4
                </span>
              </div>

              <p className="ig-nota-pequena ig-nota-sem-margem">
                Escolha até 4 objetos aguardando retirada para compor o quadro
                editorial de novos registros no acervo.
              </p>

              <div className="ig-fila-lista">
                {itensAguardando.length === 0 ? (
                  <div className="ig-lista-vazia-filtro">
                    Nenhum objeto aguardando retirada para listar no quadro.
                  </div>
                ) : (
                  itensAguardando.slice(0, 14).map((it) => {
                    const ehDoc = detectarDocumentoPessoal(
                      it.nome,
                      it.descricao
                    );
                    const marcado = novosIdsSelecionados.includes(it.id);
                    return (
                      <label
                        key={it.id}
                        className={`ig-fila-item ig-fila-item-check ${
                          marcado ? 'ig-fila-item-ativo' : ''
                        }`}
                      >
                        <div className="ig-fila-item-topo">
                          <span className="modal-item-codigo ig-num-tabular">
                            {it.codigo}
                          </span>
                          <input
                            type="checkbox"
                            checked={marcado}
                            onChange={(e) => {
                              setNovosIdsSelecionados((prev) => {
                                if (e.target.checked) {
                                  return [...prev.slice(-3), it.id];
                                }
                                return prev.length > 1
                                  ? prev.filter((id) => id !== it.id)
                                  : prev;
                              });
                            }}
                          />
                        </div>
                        <strong className="ig-fila-item-titulo">
                          {ehDoc ? 'Documento pessoal' : it.nome}
                        </strong>
                        <div className="ig-fila-item-meta ig-num-tabular">
                          <span>{formatarLocalSeguroPost(it)}</span>
                          <span aria-hidden="true">·</span>
                          <span>{formatarDataBrSimples(it.dataAchado)}</span>
                        </div>
                      </label>
                    );
                  })
                )}
              </div>
            </>
          )}

          {ehTemplateComunicacao && (
            <>
              <div className="ig-bloco-cabecalho">
                <div className="ig-bloco-etapa">
                  <span className="ig-etapa-indice">1</span>
                  <h3 className="ig-bloco-titulo">Conteúdo institucional</h3>
                </div>
                <span className="ig-bloco-contagem">
                  {definicaoTemplateAtivo.rotuloCurto}
                </span>
              </div>

              <div className="ig-comunicacao-editor">
                {PRESETS_COMUNICACAO_INSTAGRAM[templateAtivo].length > 1 && (
                  <div className="ig-presets-grupo">
                    <span className="form-label">Modelo sugerido</span>
                    <div className="ig-presets-lista">
                      {PRESETS_COMUNICACAO_INSTAGRAM[templateAtivo].map(
                        (preset) => (
                          <button
                            key={preset.id}
                            type="button"
                            className={`ig-turno-btn ${
                              comunicacaoPresetId === preset.id
                                ? 'ig-turno-btn-ativo'
                                : ''
                            }`}
                            onClick={() => aplicarPresetComunicacao(preset)}
                          >
                            {preset.nomePreset}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="ig-campo-stack">
                  <label htmlFor="ig-com-codigo" className="form-label">
                    Etiqueta / Referência
                  </label>
                  <input
                    id="ig-com-codigo"
                    type="text"
                    className="form-input"
                    value={comCodigoTag}
                    onChange={(e) => setComCodigoTag(e.target.value)}
                    maxLength={28}
                  />
                </div>

                <div className="ig-campo-stack">
                  <label htmlFor="ig-com-titulo" className="form-label">
                    Título principal da arte
                  </label>
                  <input
                    id="ig-com-titulo"
                    type="text"
                    className="form-input"
                    value={comTitulo}
                    onChange={(e) => setComTitulo(e.target.value)}
                    maxLength={85}
                    data-testid="ig-input-titulo-comunicacao"
                  />
                </div>

                <div className="ig-campo-stack">
                  <label htmlFor="ig-com-desc" className="form-label">
                    Texto complementar
                  </label>
                  <textarea
                    id="ig-com-desc"
                    rows={3}
                    className="form-input"
                    value={comDescricao}
                    onChange={(e) => setComDescricao(e.target.value)}
                    maxLength={220}
                  />
                </div>

                <div className="ig-modulos-editores">
                  <span className="form-label">Módulos informativos</span>
                  {comModulos.map((mod, idx) => (
                    <div key={idx} className="ig-modulo-editor-linha">
                      <input
                        type="text"
                        className="form-input"
                        aria-label={`Rótulo do módulo ${idx + 1}`}
                        value={mod.rotulo}
                        onChange={(e) => {
                          const prox = [...comModulos];
                          prox[idx] = { ...prox[idx], rotulo: e.target.value };
                          setComModulos(prox);
                        }}
                        maxLength={24}
                      />
                      <input
                        type="text"
                        className="form-input"
                        aria-label={`Valor do módulo ${idx + 1}`}
                        value={mod.valor}
                        onChange={(e) => {
                          const prox = [...comModulos];
                          prox[idx] = { ...prox[idx], valor: e.target.value };
                          setComModulos(prox);
                        }}
                        maxLength={36}
                      />
                    </div>
                  ))}
                </div>

                <div className="ig-campo-stack">
                  <label htmlFor="ig-com-rodape" className="form-label">
                    Chamada de rodapé
                  </label>
                  <input
                    id="ig-com-rodape"
                    type="text"
                    className="form-input"
                    value={comRodapeChamada}
                    onChange={(e) => setComRodapeChamada(e.target.value)}
                    maxLength={54}
                  />
                </div>

                <div className="ig-campo-stack">
                  <label htmlFor="ig-com-rodape-detalhe" className="form-label">
                    Detalhe do rodapé
                  </label>
                  <input
                    id="ig-com-rodape-detalhe"
                    type="text"
                    className="form-input"
                    value={comRodapeDetalhe}
                    onChange={(e) => setComRodapeDetalhe(e.target.value)}
                    maxLength={80}
                  />
                </div>
              </div>
            </>
          )}
        </aside>

        {/* ZONA 2: Personalizar arte & Palco de Pré-visualização */}
        <div className="ig-zona-palco">
          {modoResumoSemanal ? (
            <>
              <div className="ig-studio-bloco ig-bloco-config">
                <div className="ig-bloco-cabecalho">
                  <div className="ig-bloco-etapa">
                    <span className="ig-etapa-indice">2</span>
                    <h3 className="ig-bloco-titulo">Personalizar arte</h3>
                  </div>
                  <span className="ig-bloco-contagem ig-num-tabular">
                    4:5 · 1080×1350 px
                  </span>
                </div>

                <div
                  className="ig-tema-switch"
                  role="group"
                  aria-label="Edição de cor da arte"
                >
                  <button
                    type="button"
                    className={`ig-tema-btn ${
                      temaArte === 'escuro' ? 'ig-tema-btn-ativo' : ''
                    }`}
                    onClick={() => setTemaArte('escuro')}
                    data-testid="ig-tema-escuro"
                  >
                    <Moon size={14} aria-hidden="true" />
                    <span>Edição escura (#102C22)</span>
                  </button>
                  <button
                    type="button"
                    className={`ig-tema-btn ${
                      temaArte === 'claro' ? 'ig-tema-btn-ativo' : ''
                    }`}
                    onClick={() => setTemaArte('claro')}
                    data-testid="ig-tema-claro"
                  >
                    <Sun size={14} aria-hidden="true" />
                    <span>Edição clara (#F4F6F8)</span>
                  </button>
                </div>

                <p className="ig-config-resumo-nota">
                  Carrossel institucional automático no formato Feed Retrato
                  com capa e até{' '}
                  <strong>{slidesResumoSemanal.length - 1}</strong> objetos
                  prioritários (itens com +60 dias no acervo aparecem
                  primeiro).
                </p>
              </div>

              <div className="ig-studio-bloco ig-bloco-previa">
                <div className="ig-previa-barra">
                  <div className="ig-previa-barra-texto">
                    <span className="ig-previa-kicker">
                      PRÉ-VISUALIZAÇÃO DA ARTE
                    </span>
                    <span className="ig-previa-dimensao ig-num-tabular">
                      Slide {slideResumoAtivo + 1} de{' '}
                      {slidesResumoSemanal.length} · 1080×1350
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secundario btn-compacto btn-com-icone"
                    onClick={() => setModalZoomAberto(true)}
                  >
                    <Maximize2 size={14} aria-hidden="true" />
                    <span>Ampliar prévia</span>
                  </button>
                </div>

                <div className="ig-previa-superficie">
                  <InstagramPostPreview
                    slides={slidesResumoSemanal}
                    formato="feed"
                    slideAtivo={slideResumoAtivo}
                    larguraMaxima={460}
                    revisaoFontes={revisaoFontes}
                    aoMudarSlide={setSlideResumoAtivo}
                    aoAlterarEstadoAjuste={aoAtualizarEstadoPreviewResumo}
                    aoSolicitarRecarregarFontes={aoLimparConfirmacaoFontes}
                  />
                </div>

                {resumoTemTransbordo && (
                  <div className="ig-alerta-transbordo" role="alert">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <div>
                      <span>{MENSAGEM_TEXTO_NAO_COUBE}</span>
                      {slidesResumoComTransbordo.length > 0 && (
                        <span className="ig-alerta-transbordo-detalhe">
                          Slides afetados:{' '}
                          {slidesResumoComTransbordo
                            .map((r) => `Slide ${r.indice} (${r.codigo})`)
                            .join(', ')}
                          .
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {slidesResumoComErroFoto.length > 0 && (
                  <div className="ig-alerta-transbordo" role="alert">
                    <AlertTriangle size={16} aria-hidden="true" />
                    <div>
                      <span>
                        Há fotografias indisponíveis ou bloqueadas por CORS no
                        carrossel semanal.
                      </span>
                      <span className="ig-alerta-transbordo-detalhe">
                        Slides afetados:{' '}
                        {slidesResumoComErroFoto
                          .map((r) => `Slide ${r.indice} (${r.codigo})`)
                          .join(', ')}
                        .
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : !slideAtual ? (
            <div className="ig-studio-bloco ig-bloco-previa">
              <div className="lista-vazia">
                <p className="lista-vazia-titulo">
                  {templateAtivo === 'devolvido'
                    ? 'Nenhum objeto devolvido disponível'
                    : 'Selecione um objeto ou modelo'}
                </p>
                <p className="lista-vazia-texto">
                  {templateAtivo === 'devolvido'
                    ? 'Quando houver objetos marcados como devolvidos, você poderá gerar artes de prestação de contas aqui.'
                    : 'Escolha um item na lista ao lado ou alterne para um dos modelos de comunicado institucional.'}
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Configuração da arte (Formatos visuais, edição claro/escuro, nome e foto) */}
              <div className="ig-studio-bloco ig-bloco-config">
                <div className="ig-bloco-cabecalho">
                  <div className="ig-bloco-etapa">
                    <span className="ig-etapa-indice">2</span>
                    <h3 className="ig-bloco-titulo">Personalizar arte</h3>
                  </div>
                  <span className="ig-bloco-codigo-ativo ig-num-tabular">
                    {slideAtual.codigo}
                  </span>
                </div>

                <div className="ig-campo-tema">
                  <span className="form-label">Edição cromática da peça</span>
                  <div
                    className="ig-tema-switch"
                    role="group"
                    aria-label="Edição de cor da arte"
                  >
                    <button
                      type="button"
                      className={`ig-tema-btn ${
                        temaArte === 'escuro' ? 'ig-tema-btn-ativo' : ''
                      }`}
                      onClick={() => setTemaArte('escuro')}
                      data-testid="ig-tema-escuro"
                    >
                      <Moon size={14} aria-hidden="true" />
                      <span>Fundo escuro (#102C22)</span>
                    </button>
                    <button
                      type="button"
                      className={`ig-tema-btn ${
                        temaArte === 'claro' ? 'ig-tema-btn-ativo' : ''
                      }`}
                      onClick={() => setTemaArte('claro')}
                      data-testid="ig-tema-claro"
                    >
                      <Sun size={14} aria-hidden="true" />
                      <span>Fundo claro (#F4F6F8)</span>
                    </button>
                  </div>
                </div>

                  <fieldset className="ig-campo-formato">
                    <legend className="form-label">Formato da publicação</legend>
                    <div className="ig-formato-cards-grid">
                      {ORDEM_FORMATOS_INSTAGRAM.map((fmt) => {
                        const meta = FORMATOS_INSTAGRAM_META[fmt];
                        const ativo = formato === fmt;
                        return (
                          <label
                            key={fmt}
                            className={`ig-formato-card ${
                              ativo ? 'ig-formato-card-ativo' : ''
                            }`}
                          >
                            <input
                              type="radio"
                              name="ig-formato-arte"
                              value={fmt}
                              checked={ativo}
                              onChange={() => setFormato(fmt)}
                              data-testid={`ig-formato-${fmt}`}
                            />
                            <div className="ig-formato-card-visual">
                              <DiagramaProporcaoFormato formato={fmt} />
                            </div>
                            <div className="ig-formato-card-info">
                              <strong>{meta.rotulo}</strong>
                              <span className="ig-num-tabular">
                                {meta.proporcao}
                              </span>
                              <small className="ig-num-tabular">
                                {meta.largura}×{meta.altura} px
                              </small>
                            </div>
                            {ativo && (
                              <span
                                className="ig-formato-card-check"
                                aria-hidden="true"
                              >
                                <Check size={12} />
                              </span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>

                  {templateAtivo === 'aguardando' && itemAtual && !documentoPessoal && (
                    <div className="ig-config-campos-duplos">
                      <div className="ig-nome-editavel-grupo">
                        <div className="ig-nome-editavel-cab">
                          <label
                            htmlFor="ig-nome-arte-input"
                            className="form-label"
                          >
                            Nome do objeto na arte
                          </label>
                          {nomeArteEditado !== itemAtual.nome && (
                            <button
                              type="button"
                              className="btn-link-inline"
                              onClick={() => setNomeArteEditado(itemAtual.nome)}
                            >
                              Restaurar original
                            </button>
                          )}
                        </div>
                        <input
                          id="ig-nome-arte-input"
                          type="text"
                          className="form-input"
                          value={nomeArteEditado}
                          onChange={(e) => setNomeArteEditado(e.target.value)}
                          placeholder={itemAtual.nome}
                          data-testid="ig-input-nome-arte"
                        />
                      </div>

                      <div className="ig-foto-controles">
                        {fotosDisponiveisItem.length > 0 ? (
                          <>
                            <label className="ig-check-privacidade">
                              <input
                                type="checkbox"
                                checked={incluirFoto}
                                onChange={(e) => {
                                  setIncluirFoto(e.target.checked);
                                  setConfirmouFotoSemPii(false);
                                }}
                                data-testid="ig-check-incluir-foto"
                              />
                              <span>Exibir foto do objeto na arte</span>
                            </label>

                            {fotosDisponiveisItem.length > 1 && incluirFoto && (
                              <div className="ig-seletor-fotos">
                                <span className="ig-nota-pequena ig-num-tabular">
                                  Foto selecionada ({fotoIndiceSelecionado + 1}{' '}
                                  de {fotosDisponiveisItem.length}):
                                </span>
                                <div className="ig-seletor-fotos-btns">
                                  {fotosDisponiveisItem.map((_, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      className={`ig-turno-btn ${
                                        fotoIndiceSelecionado === idx
                                          ? 'ig-turno-btn-ativo'
                                          : ''
                                      }`}
                                      onClick={() => {
                                        setFotoIndiceSelecionado(idx);
                                        setConfirmouFotoSemPii(false);
                                      }}
                                    >
                                      Foto {idx + 1}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <p className="ig-nota-pequena ig-nota-sem-margem">
                            Sem foto anexada: a arte utiliza o cartão
                            tipográfico institucional.
                          </p>
                        )}

                        <div className="ig-foto-acoes-linha">
                          <input
                            ref={inputFotoRef}
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => void aoAnexarFotoLocal(e)}
                          />
                          <button
                            type="button"
                            className="btn-secundario btn-compacto btn-com-icone"
                            onClick={() => inputFotoRef.current?.click()}
                          >
                            <Upload size={14} aria-hidden="true" />
                            <span>
                              {fotosDisponiveisItem.length > 0
                                ? 'Adicionar outra foto'
                                : 'Anexar foto (opcional)'}
                            </span>
                          </button>

                          {incluirFoto && fotosDisponiveisItem.length > 0 && (
                            <button
                              type="button"
                              className="btn-link-inline btn-com-icone"
                              onClick={aoRemoverFotoExtraOuOcultar}
                            >
                              <Trash2 size={14} aria-hidden="true" />
                              <span>Ocultar foto</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Palco de Pré-visualização */}
                <div className="ig-studio-bloco ig-bloco-previa">
                  <div className="ig-previa-barra">
                    <div className="ig-previa-barra-texto">
                      <span className="ig-previa-kicker">
                        PRÉ-VISUALIZAÇÃO DA ARTE
                      </span>
                      <span className="ig-previa-dimensao ig-num-tabular">
                        {formatoMetaAtivo.rotulo} · {formatoMetaAtivo.proporcao}{' '}
                        ({formatoMetaAtivo.largura}×{formatoMetaAtivo.altura})
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn-secundario btn-compacto btn-com-icone"
                      onClick={() => setModalZoomAberto(true)}
                    >
                      <Maximize2 size={14} aria-hidden="true" />
                      <span>Ampliar prévia</span>
                    </button>
                  </div>

                  {statusDownloadAtual?.baixadoRecentemente && (
                    <div
                      className="ig-alerta-repeticao"
                      role="status"
                      data-testid="ig-alerta-baixado-7dias"
                    >
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>
                        <strong>Post baixado</strong> em{' '}
                        <span className="ig-num-tabular">
                          {formatarDataBrSimples(statusDownloadAtual.baixadoEm)}
                        </span>{' '}
                        por {statusDownloadAtual.baixadoPor || 'administrador'}.
                        Evite repetir em menos de 7 dias (faltam{' '}
                        <span className="ig-num-tabular">
                          {statusDownloadAtual.diasRestantes}
                        </span>{' '}
                        {statusDownloadAtual.diasRestantes === 1
                          ? 'dia'
                          : 'dias'}
                        ).
                      </span>
                    </div>
                  )}

                  <div className="ig-previa-superficie">
                    <InstagramPostPreview
                      slides={[slideAtual]}
                      formato={formato}
                      slideAtivo={0}
                      larguraMaxima={
                        formato === 'story'
                          ? 340
                          : formato === 'quadrado'
                            ? 430
                            : 480
                      }
                      revisaoFontes={revisaoFontes}
                      aoAlterarEstadoAjuste={aoAtualizarEstadoPreview}
                      aoSolicitarOcultarFotoComErro={aoRemoverFotoExtraOuOcultar}
                      aoSolicitarAnexarFotoLocal={() =>
                        inputFotoRef.current?.click()
                      }
                      aoSolicitarRecarregarFontes={aoLimparConfirmacaoFontes}
                    />
                  </div>

                  {descricaoOmitidaEmAlgumFormato && !transbordoFormatoAtual && (
                    <div
                      className="ig-alerta-repeticao"
                      role="status"
                      data-testid="ig-alerta-descricao-omitida"
                    >
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>
                        <strong>Descrição omitida na arte</strong> para preservar a
                        leitura integral sem cortes por reticências.{' '}
                        {fitTodosFormatos.formatosComDescricaoOmitida.length > 0
                          ? `Formatos afetados: ${fitTodosFormatos.formatosComDescricaoOmitida
                              .map((fmt) => FORMATOS_INSTAGRAM_META[fmt].rotulo)
                              .join(', ')}. `
                          : ''}
                        O download continua liberado e a legenda mantém o texto
                        completo.
                      </span>
                    </div>
                  )}

                  {(transbordoFormatoAtual || transbordoEmAlgumFormatoZip) && (
                    <div
                      className="ig-alerta-transbordo"
                      role="alert"
                      data-testid="ig-alerta-transbordo"
                    >
                      <AlertTriangle size={16} aria-hidden="true" />
                      <div>
                        <span>{MENSAGEM_TEXTO_NAO_COUBE}</span>
                        {!transbordoFormatoAtual &&
                          fitTodosFormatos.formatosComTransbordo.length > 0 && (
                            <span className="ig-alerta-transbordo-detalhe">
                              Formatos afetados no ZIP:{' '}
                              {fitTodosFormatos.formatosComTransbordo
                                .map(
                                  (fmt) => FORMATOS_INSTAGRAM_META[fmt].rotulo
                                )
                                .join(', ')}
                              .
                            </span>
                          )}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* ZONA 3: Preparar publicação (Conteúdo, Privacidade e Exportação) */}
          {(modoResumoSemanal || Boolean(slideAtual)) && (
            <div className="ig-zona-publicacao">
              {/* Bloco 3A: Painel de Conteúdos em Abas */}
              <div className="ig-studio-bloco ig-bloco-conteudo">
                <div className="ig-bloco-cabecalho">
                  <div className="ig-bloco-etapa">
                    <span className="ig-etapa-indice">3</span>
                    <h3 className="ig-bloco-titulo">Preparar publicação</h3>
                  </div>
                  {kitTextos && (
                    <span className="ig-origem-legenda">
                      {kitTextos.origem === 'ia'
                        ? 'Sugestão IA editável'
                        : 'Modelo SIGAP editável'}
                    </span>
                  )}
                </div>

                {kitTextos && (
                  <EditorTextosEmAbas
                    kit={kitTextos}
                    abaAtiva={abaConteudo}
                    aoMudarAba={setAbaConteudo}
                    tom={tomSelecionado}
                    gerandoIa={gerandoIa}
                    campoCopiado={campoCopiado}
                    aoMudarTom={setTomSelecionado}
                    aoAlterarKit={setKitTextos}
                    aoGerarOutraVersao={() => void aoGerarOutraVersao()}
                    aoCopiar={(chave, txt) => void aoCopiarCampo(chave, txt)}
                  />
                )}
              </div>

              {/* Bloco 3B: Privacidade & LGPD */}
              <div className="ig-studio-bloco ig-bloco-privacidade">
                <div className="ig-privacidade-cab">
                  <ShieldCheck size={16} aria-hidden="true" />
                  <h4 className="ig-privacidade-titulo">
                    Privacidade e proteção de dados (LGPD)
                  </h4>
                </div>

                {!modoResumoSemanal &&
                  templateAtivo === 'aguardando' &&
                  itemAtual && (
                    <label className="ig-check-privacidade ig-check-doc-destaque">
                      <input
                        type="checkbox"
                        checked={documentoPessoal}
                        onChange={(e) => {
                          const prox = e.target.checked;
                          setDocumentoPessoal(prox);
                          if (prox) {
                            setIncluirFoto(false);
                            setConfirmouFotoSemPii(false);
                          } else if (fotosDisponiveisItem.length > 0) {
                            setIncluirFoto(true);
                          }
                        }}
                        data-testid="ig-check-documento-pessoal"
                      />
                      <span>
                        <strong>Documento pessoal</strong> — exibe somente
                        &ldquo;Documento pessoal&rdquo;, sem foto nem detalhes
                        identificáveis.
                      </span>
                    </label>
                  )}

                <p className="ig-privacidade-regras">
                  Posts públicos nunca devem expor matrícula, CPF, telefones,
                  e-mails pessoais, nomes de possíveis donos ou imagens de
                  documentos.
                </p>

                {(temFotoAtiva || resumoTemAlgumaFoto) && (
                  <div
                    className="ig-aviso-foto-confirmacao"
                    role="alert"
                    data-testid="ig-aviso-confirmar-foto"
                  >
                    <div className="ig-aviso-foto-texto">
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>
                        {modoResumoSemanal
                          ? 'Confira se nenhuma foto do carrossel mostra rostos, documentos ou dados pessoais.'
                          : 'Confira se a foto não mostra rostos, documentos ou textos com dados pessoais.'}
                      </span>
                    </div>
                    <label className="ig-check-privacidade">
                      <input
                        type="checkbox"
                        checked={confirmouFotoSemPii}
                        onChange={(e) =>
                          setConfirmouFotoSemPii(e.target.checked)
                        }
                        data-testid="check-confirmar-foto-sem-pii"
                      />
                      <span>
                        Confirmo que conferi a(s) imagem(ns) e não há dados
                        pessoais visíveis.
                      </span>
                    </label>
                  </div>
                )}
              </div>

              {/* Bloco 3C: Download e Exportação */}
              <div className="ig-studio-bloco ig-bloco-download">
                <div className="ig-download-cab">
                  <div className="ig-download-titulos">
                    <h4 className="ig-download-titulo">
                      Exportar material para o Instagram
                    </h4>
                    <p className="ig-download-auditoria ig-num-tabular">
                      {modoResumoSemanal
                        ? `${slidesResumoSemanal.length} slides (JPG 92%) + arquivo .txt`
                        : statusDownloadAtual?.baixadoEm
                          ? `Último download em ${formatarDataBrSimples(
                              statusDownloadAtual.baixadoEm
                            )} por ${
                              statusDownloadAtual.baixadoPor || 'administrador'
                            }`
                          : 'Ainda não baixado para publicação manual.'}
                    </p>
                  </div>
                </div>

                <div
                  className={`ig-export-status ${resumoExportStatus.classe}`}
                  role="status"
                  aria-live="polite"
                >
                  <div className="ig-export-status-linha">
                    {estadoExportacao === 'gerando' ? (
                      <Loader2
                        size={15}
                        className="ig-icone-girando"
                        aria-hidden="true"
                      />
                    ) : estadoExportacao === 'concluido' ? (
                      <CheckCircle2 size={15} aria-hidden="true" />
                    ) : estadoExportacao === 'erro' ? (
                      <AlertTriangle size={15} aria-hidden="true" />
                    ) : (
                      <CheckCircle2 size={15} aria-hidden="true" />
                    )}
                    <strong>{resumoExportStatus.titulo}</strong>
                  </div>
                  <span>{resumoExportStatus.detalhe}</span>
                </div>

                {erroFontePreview && (
                  <div
                    className="ig-aviso-foto-confirmacao"
                    role="alert"
                    data-testid="ig-aviso-confirmar-fontes"
                  >
                    <div className="ig-aviso-foto-texto">
                      <AlertTriangle size={15} aria-hidden="true" />
                      <span>{erroFontePreview}</span>
                    </div>
                    <div className="ig-preview-erro-acoes">
                      <button
                        type="button"
                        className="btn-secundario btn-compacto"
                        disabled={tentandoFontes || Boolean(baixando)}
                        onClick={() => void aoTentarRecarregarFontes()}
                        data-testid="btn-ig-export-tentar-fontes"
                      >
                        {tentandoFontes
                          ? 'Tentando novamente...'
                          : 'Tentar novamente'}
                      </button>
                    </div>
                    <label className="ig-check-privacidade">
                      <input
                        type="checkbox"
                        checked={confirmouDownloadSemFontes}
                        onChange={(e) =>
                          setConfirmouDownloadSemFontes(e.target.checked)
                        }
                        data-testid="check-confirmar-download-sem-fontes"
                      />
                      <span>
                        Confirmo que desejo baixar mesmo assim, ciente de que a
                        imagem pode sair com a tipografia diferente.
                      </span>
                    </label>
                  </div>
                )}

                {modoResumoSemanal ? (
                  <div className="ig-download-acoes">
                    <button
                      type="button"
                      className="btn-primario ig-btn-export-primario"
                      disabled={
                        Boolean(baixando) ||
                        downloadBloqueadoPorFoto ||
                        downloadBloqueadoPorFontes ||
                        resumoTemTransbordo
                      }
                      onClick={() => void aoBaixarCarrosselSemanalZip()}
                      data-testid="btn-ig-baixar-carrossel-zip"
                    >
                      <Archive size={16} aria-hidden="true" />
                      <span>
                        {baixando === 'carrossel'
                          ? 'Gerando carrossel...'
                          : 'Baixar carrossel semanal (ZIP)'}
                      </span>
                    </button>
                  </div>
                ) : (
                  <div className="ig-download-acoes">
                    <button
                      type="button"
                      className="btn-primario ig-btn-export-primario"
                      disabled={
                        Boolean(baixando) ||
                        downloadBloqueadoPorFoto ||
                        downloadBloqueadoPorFontes ||
                        transbordoFormatoAtual
                      }
                      onClick={() => void aoBaixarFormatoAtual()}
                      data-testid="btn-ig-baixar-formato"
                    >
                      <Download size={16} aria-hidden="true" />
                      <span>
                        {baixando === 'jpg'
                          ? 'Gerando arte JPG...'
                          : 'Baixar arte no formato selecionado'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="btn-secundario ig-btn-export-secundario"
                      disabled={
                        Boolean(baixando) ||
                        !kitTextos ||
                        downloadBloqueadoPorFoto ||
                        downloadBloqueadoPorFontes ||
                        transbordoEmAlgumFormatoZip
                      }
                      onClick={() => void aoBaixarTodosZip()}
                      data-testid="btn-ig-baixar-zip"
                    >
                      <Archive size={15} aria-hidden="true" />
                      <span>
                        {baixando === 'zip'
                          ? 'Gerando pacote ZIP...'
                          : 'Baixar pacote completo ZIP'}
                      </span>
                    </button>
                    <p className="ig-download-ajuda">
                      O pacote ZIP reúne os 4 formatos em JPG (4:5, 1:1, 9:16 e
                      1,91:1) e o arquivo <code>.txt</code> com todas as
                      legendas, hashtags, Stories e texto alternativo.
                    </p>
                  </div>
                )}

                <p className="ig-revisao-discreta">
                  Revise a arte e os textos antes de postar manualmente no
                  Instagram oficial.
                </p>
              </div>
            </div>
          )}
        </div>

      {/* Modal de prévia ampliada */}
      {modalZoomAberto &&
        slidesParaZoom.length > 0 &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="modal-fundo ig-modal-zoom-fundo"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) setModalZoomAberto(false);
            }}
            data-testid="ig-modal-zoom-fundo"
          >
            <div
              ref={modalZoomRef}
              className="modal-cartao ig-modal-zoom-cartao"
              role="dialog"
              aria-modal="true"
              aria-labelledby="ig-modal-zoom-titulo"
              data-testid="ig-modal-zoom-cartao"
            >
              <div className="modal-cabecalho">
                <div>
                  <h2 id="ig-modal-zoom-titulo" className="modal-titulo">
                    Pré-visualização ampliada
                  </h2>
                  <p className="modal-subtitulo ig-num-tabular">
                    {formatoMetaAtivo.rotulo} · {formatoMetaAtivo.largura}×
                    {formatoMetaAtivo.altura} px (JPG 92%)
                  </p>
                </div>
                <button
                  ref={btnFecharZoomRef}
                  type="button"
                  className="tutorial-btn-fechar"
                  onClick={() => setModalZoomAberto(false)}
                  aria-label="Fechar pré-visualização ampliada"
                  data-testid="btn-fechar-modal-zoom"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <div className="ig-modal-zoom-palco">
                <InstagramPostPreview
                  slides={slidesParaZoom}
                  formato={modoResumoSemanal ? 'feed' : formato}
                  slideAtivo={slideAtivoParaZoom}
                  larguraMaxima={
                    !modoResumoSemanal && formato === 'paisagem' ? 640 : 560
                  }
                  modoModalZoom
                  revisaoFontes={revisaoFontes}
                  aoMudarSlide={
                    modoResumoSemanal ? setSlideResumoAtivo : undefined
                  }
                  aoSolicitarRecarregarFontes={aoLimparConfirmacaoFontes}
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}

interface EditorTextosEmAbasProps {
  kit: KitTextosInstagram;
  abaAtiva: AbaConteudoInstagram;
  aoMudarAba: (aba: AbaConteudoInstagram) => void;
  tom: TomLegendaInstagram;
  gerandoIa: boolean;
  campoCopiado: string | null;
  aoMudarTom: (tom: TomLegendaInstagram) => void;
  aoAlterarKit: (novoKit: KitTextosInstagram) => void;
  aoGerarOutraVersao: () => void;
  aoCopiar: (chave: string, texto: string) => void;
}

function EditorTextosEmAbas({
  kit,
  abaAtiva,
  aoMudarAba,
  tom,
  gerandoIa,
  campoCopiado,
  aoMudarTom,
  aoAlterarKit,
  aoGerarOutraVersao,
  aoCopiar,
}: EditorTextosEmAbasProps) {
  const legendaAtual = kit.legendas[tom] || '';
  const hashtagsAtuais = kit.hashtags || '';
  const storyAtual = kit.textoStory || '';
  const altAtual = kit.altText || '';

  return (
    <div className="ig-textos-bloco">
      <div
        className="ig-conteudo-tabs"
        role="tablist"
        aria-label="Campos de texto da publicação"
      >
        {ABAS_CONTEUDO_META.map((aba) => {
          const ativa = abaAtiva === aba.id;
          return (
            <button
              key={aba.id}
              type="button"
              role="tab"
              id={`ig-tab-${aba.id}`}
              aria-selected={ativa}
              aria-controls={`ig-panel-${aba.id}`}
              className={`ig-conteudo-tab ${
                ativa ? 'ig-conteudo-tab-ativa' : ''
              }`}
              onClick={() => aoMudarAba(aba.id)}
            >
              {aba.rotulo}
            </button>
          );
        })}
      </div>

      {/* Painel: Legenda */}
      <div
        role="tabpanel"
        id="ig-panel-legenda"
        aria-labelledby="ig-tab-legenda"
        hidden={abaAtiva !== 'legenda'}
        className="ig-conteudo-painel"
      >
        <div className="ig-conteudo-cab">
          <div>
            <h4 className="ig-conteudo-titulo">
              {ABAS_CONTEUDO_META[0].titulo}
            </h4>
            <p className="ig-conteudo-desc">
              {ABAS_CONTEUDO_META[0].descricao}
            </p>
          </div>
        </div>

        <div className="ig-textos-cab">
          <div className="ig-tom-campo">
            <label htmlFor="ig-tom-legenda" className="form-label">
              Tom da legenda
            </label>
            <select
              id="ig-tom-legenda"
              className="form-input"
              value={tom}
              onChange={(e) => aoMudarTom(e.target.value as TomLegendaInstagram)}
              data-testid="ig-select-tom"
            >
              {OPCOES_TOM.map((op) => (
                <option key={op.valor} value={op.valor}>
                  {op.rotulo}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="btn-secundario btn-compacto btn-com-icone"
            disabled={gerandoIa}
            onClick={aoGerarOutraVersao}
            data-testid="btn-ig-regerar-textos"
          >
            <Sparkles size={14} aria-hidden="true" />
            <span>{gerandoIa ? 'Gerando...' : 'Gerar outra versão'}</span>
          </button>
        </div>

        <textarea
          id="ig-campo-legenda"
          aria-label="Legenda da publicação"
          className="form-input ig-textarea-legenda"
          value={legendaAtual}
          onChange={(e) =>
            aoAlterarKit({
              ...kit,
              legendas: {
                ...kit.legendas,
                [tom]: e.target.value,
              },
            })
          }
          data-testid="ig-textarea-legenda"
        />

        <div className="ig-conteudo-rodape">
          <span className="ig-char-contador ig-num-tabular">
            {legendaAtual.length} caracteres
          </span>
          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              campoCopiado === 'legenda' ? 'ig-btn-copiado' : ''
            }`}
            onClick={() => aoCopiar('legenda', legendaAtual)}
            data-testid="btn-ig-copiar-legenda"
          >
            {campoCopiado === 'legenda' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'legenda' ? 'Copiado' : 'Copiar legenda'}</span>
          </button>
        </div>
      </div>

      {/* Painel: Hashtags */}
      <div
        role="tabpanel"
        id="ig-panel-hashtags"
        aria-labelledby="ig-tab-hashtags"
        hidden={abaAtiva !== 'hashtags'}
        className="ig-conteudo-painel"
      >
        <div className="ig-conteudo-cab">
          <div>
            <h4 className="ig-conteudo-titulo">
              {ABAS_CONTEUDO_META[1].titulo}
            </h4>
            <p className="ig-conteudo-desc">
              {ABAS_CONTEUDO_META[1].descricao}
            </p>
          </div>
        </div>

        <textarea
          id="ig-campo-hashtags"
          aria-label="Hashtags sugeridas"
          className="form-input ig-textarea-apoio"
          rows={4}
          value={hashtagsAtuais}
          onChange={(e) => aoAlterarKit({ ...kit, hashtags: e.target.value })}
          data-testid="ig-textarea-hashtags"
        />

        <div className="ig-conteudo-rodape">
          <span className="ig-char-contador ig-num-tabular">
            {hashtagsAtuais.length} caracteres
          </span>
          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              campoCopiado === 'hashtags' ? 'ig-btn-copiado' : ''
            }`}
            onClick={() => aoCopiar('hashtags', hashtagsAtuais)}
            data-testid="btn-ig-copiar-hashtags"
          >
            {campoCopiado === 'hashtags' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>
              {campoCopiado === 'hashtags' ? 'Copiado' : 'Copiar hashtags'}
            </span>
          </button>
        </div>
      </div>

      {/* Painel: Stories */}
      <div
        role="tabpanel"
        id="ig-panel-story"
        aria-labelledby="ig-tab-story"
        hidden={abaAtiva !== 'story'}
        className="ig-conteudo-painel"
      >
        <div className="ig-conteudo-cab">
          <div>
            <h4 className="ig-conteudo-titulo">
              {ABAS_CONTEUDO_META[2].titulo}
            </h4>
            <p className="ig-conteudo-desc">
              {ABAS_CONTEUDO_META[2].descricao}
            </p>
          </div>
        </div>

        <textarea
          id="ig-campo-story"
          aria-label="Texto curto para Stories"
          className="form-input ig-textarea-apoio"
          rows={4}
          value={storyAtual}
          onChange={(e) => aoAlterarKit({ ...kit, textoStory: e.target.value })}
          data-testid="ig-textarea-story"
        />

        <div className="ig-conteudo-rodape">
          <span className="ig-char-contador ig-num-tabular">
            {storyAtual.length} caracteres
          </span>
          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              campoCopiado === 'story' ? 'ig-btn-copiado' : ''
            }`}
            onClick={() => aoCopiar('story', storyAtual)}
            data-testid="btn-ig-copiar-story"
          >
            {campoCopiado === 'story' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'story' ? 'Copiado' : 'Copiar texto'}</span>
          </button>
        </div>
      </div>

      {/* Painel: Texto alternativo */}
      <div
        role="tabpanel"
        id="ig-panel-alt"
        aria-labelledby="ig-tab-alt"
        hidden={abaAtiva !== 'alt'}
        className="ig-conteudo-painel"
      >
        <div className="ig-conteudo-cab">
          <div>
            <h4 className="ig-conteudo-titulo">
              {ABAS_CONTEUDO_META[3].titulo}
            </h4>
            <p className="ig-conteudo-desc">
              {ABAS_CONTEUDO_META[3].descricao}
            </p>
          </div>
        </div>

        <textarea
          id="ig-campo-alt"
          aria-label="Texto alternativo da imagem"
          className="form-input ig-textarea-apoio"
          rows={4}
          value={altAtual}
          onChange={(e) => aoAlterarKit({ ...kit, altText: e.target.value })}
          data-testid="ig-textarea-alt"
        />

        <div className="ig-conteudo-rodape">
          <span className="ig-char-contador ig-num-tabular">
            {altAtual.length} caracteres
          </span>
          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              campoCopiado === 'alt' ? 'ig-btn-copiado' : ''
            }`}
            onClick={() => aoCopiar('alt', altAtual)}
            data-testid="btn-ig-copiar-alt"
          >
            {campoCopiado === 'alt' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>
              {campoCopiado === 'alt' ? 'Copiado' : 'Copiar texto alt'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
