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
  Search,
  ShieldCheck,
  Sparkles,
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
  type SlidePostInstagram,
  type TomLegendaInstagram,
  type Turno,
} from '../types/sigap';
import {
  FORMATOS_INSTAGRAM_META,
  MENSAGEM_TEXTO_NAO_COUBE,
  ORDEM_FORMATOS_INSTAGRAM,
  baixarBlobArquivo,
  exportarFormatoJpgBlob,
  gerarPacoteZipCarrosselSemanal,
  gerarPacoteZipInstagram,
  redimensionarImagemParaPost,
  verificarFitArteInstagram,
  verificarFitTodosFormatosInstagram,
} from '../utils/instagramArtGenerator';
import {
  construirSlideSeguro,
  detectarDocumentoPessoal,
  formatarDataBrSimples,
  gerarKitTextosFallbackInstagram,
  gerarKitTextosResumoSemanalFallback,
  obterStatusDownloadInstagram,
  selecionarItensResumoSemanal,
} from '../utils/instagramLogic';
import { InstagramPostPreview } from './InstagramPostPreview';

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

  const [busca, setBusca] = useState('');
  const [filtroTurno, setFiltroTurno] = useState<'todos' | Turno>('todos');
  const [modoResumoSemanal, setModoResumoSemanal] = useState(false);
  const [itemSelecionadoId, setItemSelecionadoId] = useState<string>('');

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
  const [confirmouFotoSemPii, setConfirmouFotoSemPii] = useState(false);
  const [transbordoDom, setTransbordoDom] = useState(false);
  const [transbordoResumoDom, setTransbordoResumoDom] = useState(false);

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
  const inputFotoRef = useRef<HTMLInputElement | null>(null);
  const modalZoomRef = useRef<HTMLDivElement | null>(null);
  const btnFecharZoomRef = useRef<HTMLButtonElement | null>(null);

  useFocusTrap({
    ativo: modalZoomAberto,
    containerRef: modalZoomRef,
    aoFechar: () => setModalZoomAberto(false),
    focoInicialRef: btnFecharZoomRef,
  });

  const itensFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return itensAguardando.filter((it) => {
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
  }, [itensAguardando, busca, filtroTurno]);

  // Aplica item inicial quando vindo do botão "Posts do Instagram" no catálogo
  useEffect(() => {
    if (!itemSelecionadoInicialId) return;
    const existe = itensAguardando.find(
      (it) => it.id === itemSelecionadoInicialId
    );
    if (existe) {
      setModoResumoSemanal(false);
      setItemSelecionadoId(existe.id);
    }
    aoLimparItemInicial?.();
  }, [itemSelecionadoInicialId, itensAguardando, aoLimparItemInicial]);

  // Garante um item selecionado quando há itens aguardando
  useEffect(() => {
    if (modoResumoSemanal) return;
    if (itensFiltrados.length === 0) {
      if (!itensAguardando.some((i) => i.id === itemSelecionadoId)) {
        setItemSelecionadoId('');
      }
      return;
    }
    if (!itensAguardando.some((i) => i.id === itemSelecionadoId)) {
      setItemSelecionadoId(itensFiltrados[0].id);
    }
  }, [itensFiltrados, itensAguardando, itemSelecionadoId, modoResumoSemanal]);

  const itemAtual = useMemo(
    () => itensAguardando.find((it) => it.id === itemSelecionadoId) || null,
    [itensAguardando, itemSelecionadoId]
  );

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

  // Redimensiona automaticamente fotos para no máximo 1400px e evita canvas contaminado
  useEffect(() => {
    if (fotosDisponiveisItem.length === 0) return;
    let ativo = true;
    for (const src of fotosDisponiveisItem) {
      if (fotosRedimensionadas[src]) continue;
      void redimensionarImagemParaPost(src, 1400).then((dataUrl) => {
        if (!ativo || !dataUrl) return;
        setFotosRedimensionadas((prev) =>
          prev[src] ? prev : { ...prev, [src]: dataUrl }
        );
      });
    }
    return () => {
      ativo = false;
    };
  }, [fotosDisponiveisItem, fotosRedimensionadas]);

  // Ao trocar de objeto, inicializa estado de privacidade, nome editável e foto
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
    setVariacaoIa(0);
    setEstadoExportacao('pronto');
    setDetalheEstadoExportacao('');
  }, [itemAtual?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reseta status visual de exportação quando há alterações na arte
  useEffect(() => {
    setEstadoExportacao((prev) => (prev === 'gerando' ? prev : 'pronto'));
    setDetalheEstadoExportacao('');
  }, [
    formato,
    nomeArteEditado,
    documentoPessoal,
    incluirFoto,
    fotoIndiceSelecionado,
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
    Boolean(itemAtual && !documentoPessoal && incluirFoto && fotoProcessada);

  const slideAtual: SlidePostInstagram | null = useMemo(() => {
    if (!itemAtual) return null;
    const nomeParaArte = nomeArteEditado.trim() || itemAtual.nome;
    return construirSlideSeguro(
      { ...itemAtual, nome: nomeParaArte },
      {
        documentoPessoal,
        incluirFoto: !documentoPessoal && incluirFoto,
        fotoUrlOverride: fotoProcessada,
      }
    );
  }, [itemAtual, nomeArteEditado, documentoPessoal, incluirFoto, fotoProcessada]);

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
          },
    [slideAtual]
  );

  const transbordoFormatoAtual =
    transbordoDom || Boolean(fitFormatoAtual?.transbordou);
  const transbordoEmAlgumFormatoZip = transbordoDom || !fitTodosFormatos.valido;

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
      return construirSlideSeguro(it, {
        incluirFoto: true,
        fotoUrlOverride: f,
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
      ehCapaResumo: true,
      totalItensResumo: slidesItens.length,
      qtdMais60Dias: qtd60,
    };
    return [capa, ...slidesItens];
  }, [itensResumo, fotosRedimensionadas]);

  // Garante redimensionamento das fotos do resumo semanal quando ativo
  useEffect(() => {
    if (!modoResumoSemanal) return;
    let ativo = true;
    for (const it of itensResumo) {
      if (it.fotoUrl && !fotosRedimensionadas[it.fotoUrl]) {
        const src = it.fotoUrl;
        void redimensionarImagemParaPost(src, 1400).then((dataUrl) => {
          if (!ativo || !dataUrl) return;
          setFotosRedimensionadas((prev) =>
            prev[src] ? prev : { ...prev, [src]: dataUrl }
          );
        });
      }
    }
    return () => {
      ativo = false;
    };
  }, [modoResumoSemanal, itensResumo, fotosRedimensionadas]);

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

      if (!itemAtual || !slideAtual) {
        setKitTextos(null);
        return;
      }

      setKitTextos(
        gerarKitTextosFallbackInstagram({
          slide: slideAtual,
          temFoto: temFotoAtiva,
          variacao: proxVar,
        })
      );

      if (!opcoes.usarApi) return;
      setGerandoIa(true);
      try {
        const kit = await gerarKitTextosInstagramApi({
          itemId: itemAtual.id,
          documentoPessoal,
          temFoto: temFotoAtiva,
          variacao: proxVar,
        });
        if (reqSeqRef.current === reqId) {
          setKitTextos(kit);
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
      itemAtual,
      slideAtual,
      temFotoAtiva,
      documentoPessoal,
    ]
  );

  // Atualiza textos ao mudar item, privacidade, presença de foto ou modo
  useEffect(() => {
    void carregarKitTextos({ usarApi: true, novaVariacao: 0 });
  }, [itemAtual?.id, documentoPessoal, temFotoAtiva, modoResumoSemanal]); // eslint-disable-line react-hooks/exhaustive-deps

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
    if (!arquivo.type.startsWith('image/')) {
      aoNotificar('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).');
      return;
    }

    const reduzida = await redimensionarImagemParaPost(arquivo, 1400);
    if (!reduzida) {
      aoNotificar('Não foi possível processar essa imagem.');
      return;
    }

    setFotosRedimensionadas((prev) => ({ ...prev, [reduzida]: reduzida }));
    setFotosExtrasPorItem((prev) => {
      const atuais = prev[itemAtual.id] || [];
      const proxLista = [...atuais, reduzida];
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
    if (
      transbordoDom ||
      verificarFitArteInstagram({ slide: slideAtual, formato }).transbordou
    ) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(MENSAGEM_TEXTO_NAO_COUBE);
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    setBaixando('jpg');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao('Renderizando arte JPG em qualidade 92%...');
    try {
      const { blob, nomeArquivo } = await exportarFormatoJpgBlob({
        slide: slideAtual,
        formato,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (itemAtual) {
        await registrarBaixaObjeto(itemAtual.id);
      }
      setEstadoExportacao('concluido');
      setDetalheEstadoExportacao(`${nomeArquivo} salvo com sucesso.`);
      aoNotificar(`Imagem ${nomeArquivo} baixada (JPG 92%).`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar imagem JPG.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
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
    const checagemZip = verificarFitTodosFormatosInstagram(slideAtual);
    if (transbordoDom || !checagemZip.valido) {
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(MENSAGEM_TEXTO_NAO_COUBE);
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    setBaixando('zip');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao('Gerando pacote ZIP com os 4 formatos e textos...');
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipInstagram({
        slide: slideAtual,
        kit: kitTextos,
        legendasAtuais: kitTextos.legendas,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (itemAtual) {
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
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar pacote ZIP.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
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
    setBaixando('carrossel');
    setEstadoExportacao('gerando');
    setDetalheEstadoExportacao(
      `Gerando carrossel com ${slidesResumoSemanal.length} slides...`
    );
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipCarrosselSemanal({
        slides: slidesResumoSemanal,
        kit: kitTextos,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      setEstadoExportacao('concluido');
      setDetalheEstadoExportacao(`${nomeArquivo} salvo com sucesso.`);
      aoNotificar(`Carrossel semanal (${nomeArquivo}) baixado.`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Erro ao gerar carrossel semanal.';
      setEstadoExportacao('erro');
      setDetalheEstadoExportacao(msg);
      aoNotificar(msg);
    } finally {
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

  const statusDownloadAtual = itemAtual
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

  const passo1Concluido = Boolean(modoResumoSemanal || itemAtual);
  const passo2Concluido = modoResumoSemanal
    ? !transbordoResumoDom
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
      (modoResumoSemanal && transbordoResumoDom) ||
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
    transbordoResumoDom,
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

      {/* Indicador compacto de fluxo em 3 etapas */}
      {itensAguardando.length > 0 && (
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
            <span className="ig-passo-texto">1. Selecionar objeto</span>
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
      )}

      {itensAguardando.length === 0 ? (
        <div className="cartao-tabela lista-vazia">
          <p className="lista-vazia-titulo">
            Nenhum objeto aguardando retirada no momento
          </p>
          <p className="lista-vazia-texto">
            Somente objetos com status &ldquo;Aguardando dono&rdquo; aparecem
            aqui para criação de posts. Objetos já devolvidos saem do estúdio.
          </p>
        </div>
      ) : (
        <div className="ig-studio-grid">
          {/* ZONA 1: Seleção de objeto */}
          <aside
            className="ig-zona-selecao"
            aria-label="Etapa 1: Selecionar objeto aguardando dono"
          >
            <div className="ig-bloco-cabecalho">
              <div className="ig-bloco-etapa">
                <span className="ig-etapa-indice">1</span>
                <h3 className="ig-bloco-titulo">Selecionar objeto</h3>
              </div>
              <span className="ig-bloco-contagem ig-num-tabular">
                {itensFiltrados.length}{' '}
                {itensFiltrados.length === 1 ? 'item' : 'itens'}
              </span>
            </div>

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
                  aria-label="Buscar objeto aguardando dono"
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
                  Nenhum objeto aguardando corresponde aos filtros atuais.
                </div>
              ) : (
                itensFiltrados.map((it) => {
                  const ehDoc = detectarDocumentoPessoal(it.nome, it.descricao);
                  const statusDl = obterStatusDownloadInstagram(it);
                  const ativo = !modoResumoSemanal && itemAtual?.id === it.id;

                  return (
                    <button
                      key={it.id}
                      type="button"
                      className={`ig-fila-item ${
                        ativo ? 'ig-fila-item-ativo' : ''
                      }`}
                      onClick={() => {
                        setModoResumoSemanal(false);
                        setItemSelecionadoId(it.id);
                      }}
                      data-testid={`ig-objeto-item-${it.codigo}`}
                    >
                      <div className="ig-fila-item-topo">
                        <span className="modal-item-codigo ig-num-tabular">
                          {it.codigo}
                        </span>

                        <div className="ig-fila-item-status-grupo">
                          {statusDl.baixadoRecentemente ? (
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
                        {ehDoc ? 'Documento pessoal' : it.nome}
                      </strong>

                      <div className="ig-fila-item-meta ig-num-tabular">
                        <span>{it.local}</span>
                        <span aria-hidden="true">·</span>
                        <span>{it.turno}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatarDataBrSimples(it.dataAchado)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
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
                      aoMudarSlide={setSlideResumoAtivo}
                      aoAlterarEstadoAjuste={(st) =>
                        setTransbordoResumoDom(st.transbordou)
                      }
                    />
                  </div>

                  {transbordoResumoDom && (
                    <div className="ig-alerta-transbordo" role="alert">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>{MENSAGEM_TEXTO_NAO_COUBE}</span>
                    </div>
                  )}
                </div>
              </>
            ) : !itemAtual || !slideAtual ? (
              <div className="ig-studio-bloco ig-bloco-previa">
                <div className="lista-vazia">
                  <p className="lista-vazia-titulo">Selecione um objeto</p>
                  <p className="lista-vazia-texto">
                    Escolha um objeto na lista para personalizar a arte e
                    preparar a publicação no Instagram.
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Configuração da arte (Formatos visuais, nome e foto) */}
                <div className="ig-studio-bloco ig-bloco-config">
                  <div className="ig-bloco-cabecalho">
                    <div className="ig-bloco-etapa">
                      <span className="ig-etapa-indice">2</span>
                      <h3 className="ig-bloco-titulo">Personalizar arte</h3>
                    </div>
                    <span className="ig-bloco-codigo-ativo ig-num-tabular">
                      {itemAtual.codigo}
                    </span>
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

                  {!documentoPessoal && (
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
                              <span>
                                Exibir foto do objeto na arte (oculta a
                                descrição no cartão)
                              </span>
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
                      aoAlterarEstadoAjuste={(st) =>
                        setTransbordoDom(st.transbordou)
                      }
                    />
                  </div>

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
          {(modoResumoSemanal || (itemAtual && slideAtual)) && (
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

                {!modoResumoSemanal && itemAtual && (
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

                {modoResumoSemanal ? (
                  <div className="ig-download-acoes">
                    <button
                      type="button"
                      className="btn-primario ig-btn-export-primario"
                      disabled={
                        Boolean(baixando) ||
                        downloadBloqueadoPorFoto ||
                        transbordoResumoDom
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
      )}

      {/* Modal de prévia ampliada */}
      {modalZoomAberto && slidesParaZoom.length > 0 && (
        <div
          className="modal-fundo"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalZoomAberto(false);
          }}
        >
          <div
            ref={modalZoomRef}
            className="modal-cartao ig-modal-zoom-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ig-modal-zoom-titulo"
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
                className="btn-fechar-modal"
                onClick={() => setModalZoomAberto(false)}
                aria-label="Fechar pré-visualização ampliada"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="ig-modal-zoom-palco">
              <InstagramPostPreview
                slides={slidesParaZoom}
                formato={modoResumoSemanal ? 'feed' : formato}
                slideAtivo={slideAtivoParaZoom}
                larguraMaxima={540}
                aoMudarSlide={
                  modoResumoSemanal ? setSlideResumoAtivo : undefined
                }
              />
            </div>
          </div>
        </div>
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
