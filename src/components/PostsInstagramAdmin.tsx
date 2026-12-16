import {
  AlertTriangle,
  Archive,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Image as ImageIcon,
  Layers,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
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

const OPCOES_TOM: { valor: TomLegendaInstagram; rotulo: string }[] = [
  { valor: 'completa', rotulo: 'Completa' },
  { valor: 'curta', rotulo: 'Curta' },
  { valor: 'institucional', rotulo: 'Institucional' },
  { valor: 'leve', rotulo: 'Leve e engajadora' },
];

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
        .sort((a, b) => String(b.criadoEm || '').localeCompare(String(a.criadoEm || ''))),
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
  const [fotosExtrasPorItem, setFotosExtrasPorItem] = useState<Record<string, string[]>>({});
  const [fotoIndiceSelecionado, setFotoIndiceSelecionado] = useState(0);
  const [fotosRedimensionadas, setFotosRedimensionadas] = useState<Record<string, string>>({});
  const [confirmouFotoSemPii, setConfirmouFotoSemPii] = useState(false);
  const [transbordoDom, setTransbordoDom] = useState(false);
  const [transbordoResumoDom, setTransbordoResumoDom] = useState(false);

  const [tomSelecionado, setTomSelecionado] =
    useState<TomLegendaInstagram>('completa');
  const [kitTextos, setKitTextos] = useState<KitTextosInstagram | null>(null);
  const [variacaoIa, setVariacaoIa] = useState(0);
  const [gerandoIa, setGerandoIa] = useState(false);
  const [baixando, setBaixando] = useState<'jpg' | 'zip' | 'carrossel' | null>(
    null
  );
  const [slideResumoAtivo, setSlideResumoAtivo] = useState(0);
  const [campoCopiado, setCampoCopiado] = useState<string | null>(null);

  const reqSeqRef = useRef(0);
  const inputFotoRef = useRef<HTMLInputElement | null>(null);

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
    const existe = itensAguardando.find((it) => it.id === itemSelecionadoInicialId);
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
    setIncluirFoto(!ehDoc && Boolean(itemAtual.fotoUrl || (fotosExtrasPorItem[itemAtual.id]?.length ?? 0) > 0));
    setFotoIndiceSelecionado(0);
    setConfirmouFotoSemPii(false);
    setTransbordoDom(false);
    setVariacaoIa(0);
  }, [itemAtual?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const fotoBrutaSelecionada =
    fotosDisponiveisItem[fotoIndiceSelecionado] ?? fotosDisponiveisItem[0] ?? '';
  const fotoProcessada =
    fotoBrutaSelecionada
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
    () => (slideAtual ? verificarFitArteInstagram({ slide: slideAtual, formato }) : null),
    [slideAtual, formato]
  );

  const fitTodosFormatos = useMemo(
    () =>
      slideAtual
        ? verificarFitTodosFormatosInstagram(slideAtual)
        : { valido: true, formatosComTransbordo: [] as FormatoArteInstagram[] },
    [slideAtual]
  );

  const transbordoFormatoAtual = transbordoDom || Boolean(fitFormatoAtual?.transbordou);
  const transbordoEmAlgumFormatoZip = transbordoDom || !fitTodosFormatos.valido;

  // Carrossel semanal opcional (+60 dias priorizados)
  const itensResumo = useMemo(
    () => selecionarItensResumoSemanal(itensAguardando),
    [itensAguardando]
  );

  const slidesResumoSemanal: SlidePostInstagram[] = useMemo(() => {
    if (itensResumo.length === 0) return [];
    const slidesItens = itensResumo.map((it) => {
      const f = it.fotoUrl ? fotosRedimensionadas[it.fotoUrl] || it.fotoUrl : undefined;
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
  }, [
    itemAtual?.id,
    documentoPessoal,
    temFotoAtiva,
    modoResumoSemanal,
  ]); // eslint-disable-line react-hooks/exhaustive-deps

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
      aoNotificar(
        'Confirme que a foto não mostra rostos, documentos ou dados pessoais antes de baixar.'
      );
      return;
    }
    if (
      transbordoDom ||
      verificarFitArteInstagram({ slide: slideAtual, formato }).transbordou
    ) {
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    setBaixando('jpg');
    try {
      const { blob, nomeArquivo } = await exportarFormatoJpgBlob({
        slide: slideAtual,
        formato,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (itemAtual) {
        await registrarBaixaObjeto(itemAtual.id);
      }
      aoNotificar(`Imagem ${nomeArquivo} baixada (JPG 92%).`);
    } catch (err) {
      aoNotificar(
        err instanceof Error ? err.message : 'Erro ao gerar imagem JPG.'
      );
    } finally {
      setBaixando(null);
    }
  }

  async function aoBaixarTodosZip() {
    if (!slideAtual || !kitTextos || baixando) return;
    if (temFotoAtiva && !confirmouFotoSemPii) {
      aoNotificar(
        'Confirme que a foto não mostra rostos, documentos ou dados pessoais antes de baixar.'
      );
      return;
    }
    const checagemZip = verificarFitTodosFormatosInstagram(slideAtual);
    if (transbordoDom || !checagemZip.valido) {
      aoNotificar(MENSAGEM_TEXTO_NAO_COUBE);
      return;
    }
    setBaixando('zip');
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipInstagram({
        slide: slideAtual,
        kit: kitTextos,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      if (itemAtual) {
        await registrarBaixaObjeto(itemAtual.id);
      }
      aoNotificar(
        `Pacote ${nomeArquivo} baixado com os 4 formatos JPG e os textos.`
      );
    } catch (err) {
      aoNotificar(
        err instanceof Error ? err.message : 'Erro ao gerar pacote ZIP.'
      );
    } finally {
      setBaixando(null);
    }
  }

  async function aoBaixarCarrosselSemanalZip() {
    if (slidesResumoSemanal.length === 0 || !kitTextos || baixando) return;
    if (resumoTemAlgumaFoto && !confirmouFotoSemPii) {
      aoNotificar(
        'Confirme que as fotos dos objetos não exibem rostos, documentos ou dados pessoais.'
      );
      return;
    }
    setBaixando('carrossel');
    try {
      const { blob, nomeArquivo } = await gerarPacoteZipCarrosselSemanal({
        slides: slidesResumoSemanal,
        kit: kitTextos,
      });
      baixarBlobArquivo(blob, nomeArquivo);
      aoNotificar(`Carrossel semanal (${nomeArquivo}) baixado.`);
    } catch (err) {
      aoNotificar(
        err instanceof Error ? err.message : 'Erro ao gerar carrossel semanal.'
      );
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

  return (
    <section
      className="ig-admin-secao"
      aria-label="Central de Posts para o Instagram"
      data-testid="central-posts-instagram"
    >
      <div className="ig-admin-topo-barra">
        <div className="ig-admin-status-info">
          <span className="ig-status-badge ig-status-manual">
            Publicação manual no Instagram
          </span>
          <span className="ig-admin-token-nota">
            O SIGAP gera as artes JPG (92%) e os textos para você baixar e postar
            manualmente. {itensAguardando.length}{' '}
            {itensAguardando.length === 1
              ? 'objeto aguardando dono'
              : 'objetos aguardando dono'}
            .
          </span>
        </div>

        <div className="ig-admin-filtros-linha">
          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              !modoResumoSemanal ? 'ig-btn-modo-ativo' : ''
            }`}
            onClick={() => setModoResumoSemanal(false)}
          >
            <ImageIcon size={15} aria-hidden="true" />
            <span>Post individual</span>
          </button>

          <button
            type="button"
            className={`btn-secundario btn-compacto btn-com-icone ${
              modoResumoSemanal ? 'ig-btn-modo-ativo' : ''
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
              Resumo semanal (+60 dias{qtdMais60 > 0 ? `: ${qtdMais60}` : ''})
            </span>
          </button>
        </div>
      </div>

      {itensAguardando.length === 0 ? (
        <div className="cartao-tabela lista-vazia">
          <p className="lista-vazia-titulo">
            Nenhum objeto aguardando retirada no momento
          </p>
          <p className="lista-vazia-texto">
            Somente objetos com status &ldquo;Aguardando dono&rdquo; aparecem aqui
            para criação de posts. Objetos já devolvidos saem da Central de Posts.
          </p>
        </div>
      ) : (
        <div className="ig-admin-grade">
          {/* Coluna esquerda: lista de objetos aguardando com busca e filtro por turno */}
          <aside
            className="ig-fila-coluna"
            aria-label="Objetos aguardando dono disponíveis para post"
          >
            <div className="ig-fila-filtros">
              <div className="ig-busca-wrap">
                <Search size={15} className="ig-busca-icone" aria-hidden="true" />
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

              <div className="ig-turnos-filtros" role="group" aria-label="Filtrar por turno">
                <button
                  type="button"
                  className={`ig-turno-chip ${
                    filtroTurno === 'todos' ? 'ig-turno-chip-ativo' : ''
                  }`}
                  onClick={() => setFiltroTurno('todos')}
                >
                  Todos
                </button>
                {TURNOS_OPCOES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`ig-turno-chip ${
                      filtroTurno === t ? 'ig-turno-chip-ativo' : ''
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
                      className={`ig-fila-item ${ativo ? 'ig-fila-item-ativo' : ''}`}
                      onClick={() => {
                        setModoResumoSemanal(false);
                        setItemSelecionadoId(it.id);
                      }}
                      data-testid={`ig-objeto-item-${it.codigo}`}
                    >
                      <div className="ig-fila-item-topo">
                        <span className="modal-item-codigo">{it.codigo}</span>
                        {statusDl.baixadoRecentemente && (
                          <span
                            className="ig-status-badge ig-status-baixado"
                            data-testid={`badge-post-baixado-${it.codigo}`}
                            title={`Baixado em ${formatarDataBrSimples(statusDl.baixadoEm)} por ${
                              statusDl.baixadoPor || 'Admin'
                            }`}
                          >
                            Post baixado
                          </span>
                        )}
                      </div>
                      <strong className="ig-fila-item-titulo">
                        {ehDoc ? 'Documento pessoal' : it.nome}
                      </strong>
                      <div className="ig-fila-item-meta">
                        <span>{it.local}</span>
                        <span>·</span>
                        <span>{it.turno}</span>
                        <span>·</span>
                        <span>{formatarDataBrSimples(it.dataAchado)}</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Coluna direita: estúdio de arte e textos */}
          <div className="ig-studio-painel">
            {modoResumoSemanal ? (
              <div className="ig-studio-colunas">
                <div className="ig-studio-previa-col">
                  <div className="ig-studio-controles-topo">
                    <p className="ig-editor-auditoria" style={{ margin: 0 }}>
                      Carrossel semanal <strong>4:5 · 1080×1350</strong> com capa e até{' '}
                      {slidesResumoSemanal.length - 1} objetos mais antigos (objetos de
                      +60 dias em primeiro lugar).
                    </p>
                  </div>

                  {resumoTemAlgumaFoto && (
                    <div className="ig-aviso-foto-confirmacao">
                      <div className="ig-aviso-foto-texto">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <span>
                          Confira se nenhuma foto do carrossel mostra rostos, documentos
                          ou textos com dados pessoais.
                        </span>
                      </div>
                      <label className="ig-check-privacidade">
                        <input
                          type="checkbox"
                          checked={confirmouFotoSemPii}
                          onChange={(e) => setConfirmouFotoSemPii(e.target.checked)}
                          data-testid="check-confirmar-foto-sem-pii"
                        />
                        <span>
                          Confirmo que conferi as fotos e não há dados pessoais visíveis.
                        </span>
                      </label>
                    </div>
                  )}

                  <InstagramPostPreview
                    slides={slidesResumoSemanal}
                    formato="feed"
                    slideAtivo={slideResumoAtivo}
                    aoMudarSlide={setSlideResumoAtivo}
                    aoAlterarEstadoAjuste={(st) => setTransbordoResumoDom(st.transbordou)}
                  />
                </div>

                <div className="ig-studio-editor-col">
                  <div className="ig-editor-cab">
                    <span className="ig-editor-rotulo">
                      Carrossel semanal ({slidesResumoSemanal.length} slides)
                    </span>
                    <p className="ig-editor-auditoria">
                      Capa institucional + itens mais antigos do acervo aguardando dono.
                    </p>
                  </div>

                  {transbordoResumoDom && (
                    <div className="ig-alerta-transbordo" role="alert">
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>{MENSAGEM_TEXTO_NAO_COUBE}</span>
                    </div>
                  )}

                  <div className="ig-acoes-principais">
                    <button
                      type="button"
                      className="btn-primario btn-com-icone"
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
                          : 'Baixar carrossel (ZIP)'}
                      </span>
                    </button>
                  </div>

                  {kitTextos && (
                    <EditorTextosInstagram
                      kit={kitTextos}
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
              </div>
            ) : !itemAtual || !slideAtual ? (
              <div className="lista-vazia">
                <p className="lista-vazia-titulo">Selecione um objeto</p>
                <p className="lista-vazia-texto">
                  Escolha um objeto na lista ao lado para visualizar as artes e gerar os
                  textos do Instagram.
                </p>
              </div>
            ) : (
              <div className="ig-studio-colunas">
                {/* Coluna da prévia + controles de privacidade, foto e formato */}
                <div className="ig-studio-previa-col">
                  {statusDownloadAtual?.baixadoRecentemente && (
                    <div
                      className="ig-alerta-repeticao"
                      role="status"
                      data-testid="ig-alerta-baixado-7dias"
                    >
                      <AlertTriangle size={16} aria-hidden="true" />
                      <span>
                        <strong>Post baixado</strong> em{' '}
                        {formatarDataBrSimples(statusDownloadAtual.baixadoEm)} por{' '}
                        {statusDownloadAtual.baixadoPor || 'administrador'}. Evite
                        repetir a postagem em menos de 7 dias (faltam{' '}
                        {statusDownloadAtual.diasRestantes}{' '}
                        {statusDownloadAtual.diasRestantes === 1 ? 'dia' : 'dias'}).
                      </span>
                    </div>
                  )}

                  <div className="ig-studio-controles-topo">
                    <label className="ig-check-privacidade">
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
                        Documento pessoal (exibe só &ldquo;Documento pessoal&rdquo;,
                        sem foto nem detalhes)
                      </span>
                    </label>

                    {!documentoPessoal && (
                      <div className="ig-nome-editavel-grupo">
                        <div className="ig-nome-editavel-cab">
                          <label htmlFor="ig-nome-arte-input" className="form-label">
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
                    )}

                    {!documentoPessoal && (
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
                                Incluir foto no post (oculta a descrição no cartão para
                                ajustar o layout)
                              </span>
                            </label>

                            {fotosDisponiveisItem.length > 1 && incluirFoto && (
                              <div className="ig-seletor-fotos">
                                <span className="ig-nota-pequena">
                                  Foto exibida ({fotoIndiceSelecionado + 1} de{' '}
                                  {fotosDisponiveisItem.length}):
                                </span>
                                <div className="ig-seletor-fotos-btns">
                                  {fotosDisponiveisItem.map((_, idx) => (
                                    <button
                                      key={idx}
                                      type="button"
                                      className={`ig-turno-chip ${
                                        fotoIndiceSelecionado === idx
                                          ? 'ig-turno-chip-ativo'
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
                          <p className="ig-nota-pequena" style={{ margin: 0 }}>
                            Este objeto não possui foto anexada: o post usa apenas o
                            cartão tipográfico.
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
                    )}

                    <fieldset className="ig-campo-formato">
                      <legend className="form-label">Formato da imagem</legend>
                      <div className="ig-chips-grid">
                        {ORDEM_FORMATOS_INSTAGRAM.map((fmt) => {
                          const meta = FORMATOS_INSTAGRAM_META[fmt];
                          return (
                            <label
                              key={fmt}
                              className={`ig-chip-opcao ${
                                formato === fmt ? 'ig-chip-opcao-ativa' : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name="ig-formato-arte"
                                value={fmt}
                                checked={formato === fmt}
                                onChange={() => setFormato(fmt)}
                                data-testid={`ig-formato-${fmt}`}
                              />
                              <strong>{meta.rotulo}</strong>
                              <small>{meta.proporcao}</small>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  </div>

                  {temFotoAtiva && (
                    <div
                      className="ig-aviso-foto-confirmacao"
                      role="alert"
                      data-testid="ig-aviso-confirmar-foto"
                    >
                      <div className="ig-aviso-foto-texto">
                        <AlertTriangle size={16} aria-hidden="true" />
                        <span>
                          Confira se a foto não mostra rostos, documentos ou textos com
                          dados pessoais.
                        </span>
                      </div>
                      <label className="ig-check-privacidade">
                        <input
                          type="checkbox"
                          checked={confirmouFotoSemPii}
                          onChange={(e) => setConfirmouFotoSemPii(e.target.checked)}
                          data-testid="check-confirmar-foto-sem-pii"
                        />
                        <span>
                          Confirmo que conferi a foto e ela não exibe dados pessoais.
                        </span>
                      </label>
                    </div>
                  )}

                  <InstagramPostPreview
                    slides={[slideAtual]}
                    formato={formato}
                    slideAtivo={0}
                    aoAlterarEstadoAjuste={(st) => setTransbordoDom(st.transbordou)}
                  />
                </div>

                {/* Coluna de download e textos para copiar */}
                <div className="ig-studio-editor-col">
                  <div className="ig-editor-cab">
                    <span className="ig-editor-rotulo">
                      {itemAtual.codigo} ·{' '}
                      {documentoPessoal
                        ? 'Documento pessoal'
                        : nomeArteEditado.trim() || itemAtual.nome}
                    </span>
                    <p className="ig-editor-auditoria">
                      {statusDownloadAtual?.baixadoEm
                        ? `Último download em ${formatarDataBrSimples(
                            statusDownloadAtual.baixadoEm
                          )} por ${statusDownloadAtual.baixadoPor || 'administrador'}`
                        : 'Ainda não baixado para publicação manual.'}
                    </p>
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
                            <span style={{ display: 'block', marginTop: 2, fontWeight: 500 }}>
                              Formatos afetados no ZIP:{' '}
                              {fitTodosFormatos.formatosComTransbordo
                                .map((fmt) => FORMATOS_INSTAGRAM_META[fmt].rotulo)
                                .join(', ')}
                              .
                            </span>
                          )}
                      </div>
                    </div>
                  )}

                  <div className="ig-acoes-principais">
                    <button
                      type="button"
                      className="btn-primario btn-com-icone"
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
                          ? 'Gerando JPG...'
                          : 'Baixar este formato (JPG)'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="btn-secundario btn-com-icone"
                      disabled={
                        Boolean(baixando) ||
                        !kitTextos ||
                        downloadBloqueadoPorFoto ||
                        transbordoEmAlgumFormatoZip
                      }
                      onClick={() => void aoBaixarTodosZip()}
                      data-testid="btn-ig-baixar-zip"
                    >
                      <Archive size={16} aria-hidden="true" />
                      <span>
                        {baixando === 'zip'
                          ? 'Gerando ZIP...'
                          : 'Baixar todos (ZIP)'}
                      </span>
                    </button>
                  </div>

                  {downloadBloqueadoPorFoto && (
                    <p className="ig-nota-bloqueio-foto">
                      Marque a confirmação acima após conferir a foto para liberar o
                      download.
                    </p>
                  )}

                  {kitTextos && (
                    <EditorTextosInstagram
                      kit={kitTextos}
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
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

interface EditorTextosInstagramProps {
  kit: KitTextosInstagram;
  tom: TomLegendaInstagram;
  gerandoIa: boolean;
  campoCopiado: string | null;
  aoMudarTom: (tom: TomLegendaInstagram) => void;
  aoAlterarKit: (novoKit: KitTextosInstagram) => void;
  aoGerarOutraVersao: () => void;
  aoCopiar: (chave: string, texto: string) => void;
}

function EditorTextosInstagram({
  kit,
  tom,
  gerandoIa,
  campoCopiado,
  aoMudarTom,
  aoAlterarKit,
  aoGerarOutraVersao,
  aoCopiar,
}: EditorTextosInstagramProps) {
  return (
    <div className="ig-textos-bloco">
      <div className="ig-textos-cab">
        <div>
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
          <Sparkles size={15} aria-hidden="true" />
          <span>{gerandoIa ? 'Gerando...' : 'Gerar outra versão'}</span>
        </button>
      </div>

      <span className="ig-origem-legenda">
        {kit.origem === 'ia'
          ? 'Sugestão gerada com IA (editável)'
          : 'Modelo institucional SIGAP (editável)'}
      </span>

      <div>
        <div className="ig-label-linha">
          <label htmlFor="ig-campo-legenda" className="form-label">
            Legenda
          </label>
          <button
            type="button"
            className="btn-link-inline btn-com-icone"
            onClick={() => aoCopiar('legenda', kit.legendas[tom] || '')}
            data-testid="btn-ig-copiar-legenda"
          >
            {campoCopiado === 'legenda' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'legenda' ? 'Copiada' : 'Copiar'}</span>
          </button>
        </div>
        <textarea
          id="ig-campo-legenda"
          className="form-input ig-textarea-legenda"
          value={kit.legendas[tom] || ''}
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
      </div>

      <div>
        <div className="ig-label-linha">
          <label htmlFor="ig-campo-hashtags" className="form-label">
            Hashtags (5 a 8)
          </label>
          <button
            type="button"
            className="btn-link-inline btn-com-icone"
            onClick={() => aoCopiar('hashtags', kit.hashtags)}
            data-testid="btn-ig-copiar-hashtags"
          >
            {campoCopiado === 'hashtags' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'hashtags' ? 'Copiadas' : 'Copiar'}</span>
          </button>
        </div>
        <textarea
          id="ig-campo-hashtags"
          className="form-input"
          rows={2}
          value={kit.hashtags}
          onChange={(e) => aoAlterarKit({ ...kit, hashtags: e.target.value })}
          data-testid="ig-textarea-hashtags"
        />
      </div>

      <div>
        <div className="ig-label-linha">
          <label htmlFor="ig-campo-story" className="form-label">
            Texto curto para Story
          </label>
          <button
            type="button"
            className="btn-link-inline btn-com-icone"
            onClick={() => aoCopiar('story', kit.textoStory)}
            data-testid="btn-ig-copiar-story"
          >
            {campoCopiado === 'story' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'story' ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
        <textarea
          id="ig-campo-story"
          className="form-input"
          rows={3}
          value={kit.textoStory}
          onChange={(e) => aoAlterarKit({ ...kit, textoStory: e.target.value })}
          data-testid="ig-textarea-story"
        />
      </div>

      <div>
        <div className="ig-label-linha">
          <label htmlFor="ig-campo-alt" className="form-label">
            Texto alternativo da imagem
          </label>
          <button
            type="button"
            className="btn-link-inline btn-com-icone"
            onClick={() => aoCopiar('alt', kit.altText)}
            data-testid="btn-ig-copiar-alt"
          >
            {campoCopiado === 'alt' ? (
              <Check size={14} aria-hidden="true" />
            ) : (
              <Copy size={14} aria-hidden="true" />
            )}
            <span>{campoCopiado === 'alt' ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
        <textarea
          id="ig-campo-alt"
          className="form-input"
          rows={3}
          value={kit.altText}
          onChange={(e) => aoAlterarKit({ ...kit, altText: e.target.value })}
          data-testid="ig-textarea-alt"
        />
      </div>

      <p className="ig-nota-pequena" style={{ margin: 0 }}>
        <CheckCircle2
          size={13}
          style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }}
          aria-hidden="true"
        />
        Revise a arte e os textos antes de postar manualmente. Nunca publique nome ou
        matrícula de quem alegou ser dono.
      </p>
    </div>
  );
}
