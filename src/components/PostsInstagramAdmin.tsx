import {
  AlertCircle,
  AlertTriangle,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Instagram,
  Loader2,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  aprovarPostInstagramApi,
  atualizarPostInstagramApi,
  descartarPostInstagramApi,
  enviarMidiaJpegInstagramApi,
  gerarResumoSemanalInstagramApi,
  listarPostsInstagramApi,
  obterStatusInstagramApi,
  publicarPostInstagramApi,
} from '../services/instagramService';
import type {
  FormatoPostInstagram,
  PostInstagram,
  StatusIntegracaoInstagram,
  StatusPostInstagram,
} from '../types/sigap';
import { gerarJpegsPostInstagram } from '../utils/instagramArtGenerator';
import { IndicadorCarregamento } from './Ilustracoes3D';
import { InstagramPostPreview } from './InstagramPostPreview';

interface PostsInstagramAdminProps {
  aoNotificar: (mensagem: string) => void;
  aoAtualizarContadores?: (contagem: { rascunhos: number }) => void;
}

type FiltroStatusPost = 'todos' | StatusPostInstagram;

function formatarDataHora(iso?: string): string {
  if (!iso) return '';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function rotuloTipoPost(tipo: PostInstagram['tipo']): string {
  switch (tipo) {
    case 'resumo_semanal':
      return 'Resumo semanal';
    case 'voltou_para_casa':
      return 'Voltou para casa';
    default:
      return 'Objeto achado';
  }
}

function rotuloStatusPost(status: StatusPostInstagram): string {
  switch (status) {
    case 'aprovado':
      return 'Aprovado';
    case 'publicado':
      return 'Publicado';
    case 'descartado':
      return 'Descartado';
    default:
      return 'Rascunho';
  }
}

function rotuloFormato(formato: FormatoPostInstagram): string {
  switch (formato) {
    case 'carrossel':
      return 'Carrossel 4:5';
    case 'story':
      return 'Story 9:16';
    default:
      return 'Feed 4:5';
  }
}

export function PostsInstagramAdmin({
  aoNotificar,
  aoAtualizarContadores,
}: PostsInstagramAdminProps) {
  const [posts, setPosts] = useState<PostInstagram[]>([]);
  const [statusApi, setStatusApi] = useState<StatusIntegracaoInstagram | null>(
    null
  );
  const [carregando, setCarregando] = useState(true);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatusPost>('todos');
  const [selecionadoId, setSelecionadoId] = useState<string | null>(null);

  // Estado editável do post selecionado
  const [legendaEdit, setLegendaEdit] = useState('');
  const [altTextEdit, setAltTextEdit] = useState('');
  const [ocupadoAcao, setOcupadoAcao] = useState<string | null>(null);
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const carregarDados = useCallback(async () => {
    setCarregando(true);
    setErroLista(null);
    try {
      const [lista, st] = await Promise.all([
        listarPostsInstagramApi(),
        obterStatusInstagramApi(),
      ]);
      setPosts(lista);
      setStatusApi(st);
      aoAtualizarContadores?.({
        rascunhos: lista.filter((p) => p.status === 'rascunho').length,
      });
    } catch (err) {
      setErroLista(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os posts do Instagram.'
      );
    } finally {
      setCarregando(false);
    }
  }, [aoAtualizarContadores]);

  useEffect(() => {
    void carregarDados();
  }, [carregarDados]);

  const contagens = useMemo(() => {
    const c = {
      todos: posts.length,
      rascunho: 0,
      aprovado: 0,
      publicado: 0,
      descartado: 0,
    };
    for (const p of posts) {
      c[p.status] += 1;
    }
    return c;
  }, [posts]);

  const postsFiltrados = useMemo(() => {
    if (filtroStatus === 'todos') return posts;
    return posts.filter((p) => p.status === filtroStatus);
  }, [posts, filtroStatus]);

  const postSelecionado = useMemo(() => {
    if (postsFiltrados.length === 0) return null;
    if (selecionadoId) {
      const achado = postsFiltrados.find((p) => p.id === selecionadoId);
      if (achado) return achado;
    }
    return postsFiltrados[0];
  }, [postsFiltrados, selecionadoId]);

  useEffect(() => {
    if (postSelecionado) {
      setLegendaEdit(postSelecionado.legenda);
      setAltTextEdit(postSelecionado.altText);
      setErroAcao(null);
    }
  }, [postSelecionado?.id, postSelecionado?.legenda, postSelecionado?.altText]);

  const aplicarPostAtualizado = useCallback(
    (atualizado: PostInstagram) => {
      setPosts((prev) => {
        const existe = prev.some((p) => p.id === atualizado.id);
        const proxima = existe
          ? prev.map((p) => (p.id === atualizado.id ? atualizado : p))
          : [atualizado, ...prev];
        aoAtualizarContadores?.({
          rascunhos: proxima.filter((p) => p.status === 'rascunho').length,
        });
        return proxima;
      });
      setSelecionadoId(atualizado.id);
    },
    [aoAtualizarContadores]
  );

  async function aoGerarResumoSemanal() {
    if (ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao('resumo');
    try {
      const novo = await gerarResumoSemanalInstagramApi();
      aplicarPostAtualizado(novo);
      setFiltroStatus('rascunho');
      aoNotificar(
        `Resumo semanal criado com ${novo.slides.length} slide(s) para revisão.`
      );
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar o resumo semanal.'
      );
    } finally {
      setOcupadoAcao(null);
    }
  }

  async function aoAtualizarCampos(
    patch: Parameters<typeof atualizarPostInstagramApi>[1],
    chave: string,
    mensagemSucesso?: string
  ) {
    if (!postSelecionado || ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao(chave);
    try {
      const atualizado = await atualizarPostInstagramApi(postSelecionado.id, patch);
      aplicarPostAtualizado(atualizado);
      if (mensagemSucesso) {
        aoNotificar(mensagemSucesso);
      }
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o rascunho.'
      );
    } finally {
      setOcupadoAcao(null);
    }
  }

  async function aoBaixarJpg() {
    if (!postSelecionado || ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao('baixar');
    try {
      const arquivos = await gerarJpegsPostInstagram(postSelecionado);
      for (const arq of arquivos) {
        const url = URL.createObjectURL(arq.blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = arq.arquivoSugerido;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
      aoNotificar(
        arquivos.length > 1
          ? `${arquivos.length} imagens JPEG baixadas.`
          : 'Imagem JPEG (1080px) baixada.'
      );
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível exportar a imagem JPEG.'
      );
    } finally {
      setOcupadoAcao(null);
    }
  }

  async function aoCopiarLegenda() {
    if (!legendaEdit.trim()) return;
    try {
      await navigator.clipboard.writeText(legendaEdit);
      aoNotificar('Legenda copiada para a área de transferência.');
    } catch {
      setErroAcao('Não foi possível copiar automaticamente. Selecione o texto e use Ctrl+C.');
    }
  }

  async function aoAprovar() {
    if (!postSelecionado || ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao('aprovar');
    try {
      const houveEdicao =
        legendaEdit.trim() !== postSelecionado.legenda.trim() ||
        altTextEdit.trim() !== postSelecionado.altText.trim();
      if (houveEdicao) {
        await atualizarPostInstagramApi(postSelecionado.id, {
          legenda: legendaEdit,
          altText: altTextEdit,
        });
      }
      const aprovado = await aprovarPostInstagramApi(postSelecionado.id);
      aplicarPostAtualizado(aprovado);
      aoNotificar(`Post ${aprovado.codigoPrincipal} aprovado para publicação.`);
    } catch (err) {
      setErroAcao(
        err instanceof Error ? err.message : 'Não foi possível aprovar o post.'
      );
    } finally {
      setOcupadoAcao(null);
    }
  }

  async function aoPublicar(modo: 'automatico' | 'manual') {
    if (!postSelecionado || ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao(`publicar-${modo}`);
    try {
      let arquivos: string[] | undefined;
      if (modo === 'automatico') {
        const jpegs = await gerarJpegsPostInstagram(postSelecionado);
        const enviados: string[] = [];
        for (const item of jpegs) {
          const upload = await enviarMidiaJpegInstagramApi(item.dataUrl);
          enviados.push(upload.arquivo);
        }
        arquivos = enviados;
      }

      const publicado = await publicarPostInstagramApi(postSelecionado.id, {
        modo,
        arquivos,
      });
      aplicarPostAtualizado(publicado);
      const st = await obterStatusInstagramApi().catch(() => null);
      if (st) setStatusApi(st);
      aoNotificar(
        modo === 'automatico'
          ? `Post ${publicado.codigoPrincipal} publicado no Instagram.`
          : `Post ${publicado.codigoPrincipal} marcado como publicado.`
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível publicar o post.';
      setErroAcao(msg);
      const st = await obterStatusInstagramApi().catch(() => null);
      if (st) setStatusApi(st);
    } finally {
      setOcupadoAcao(null);
    }
  }

  async function aoDescartar() {
    if (!postSelecionado || ocupadoAcao) return;
    setErroAcao(null);
    setOcupadoAcao('descartar');
    try {
      const descartado = await descartarPostInstagramApi(postSelecionado.id);
      aplicarPostAtualizado(descartado);
      aoNotificar(`Post ${descartado.codigoPrincipal} descartado.`);
    } catch (err) {
      setErroAcao(
        err instanceof Error ? err.message : 'Não foi possível descartar o post.'
      );
    } finally {
      setOcupadoAcao(null);
    }
  }

  const alteracoesNaoSalvas = Boolean(
    postSelecionado &&
      (legendaEdit !== postSelecionado.legenda ||
        altTextEdit !== postSelecionado.altText)
  );

  const temFotoVisivel = Boolean(
    postSelecionado &&
      !postSelecionado.documentoPessoal &&
      postSelecionado.incluirFoto &&
      postSelecionado.slides.some((s) => Boolean(s.fotoUrl) && !s.documentoPessoal)
  );

  const editavel =
    postSelecionado !== null && postSelecionado.status !== 'publicado';

  return (
    <section className="ig-admin-secao sigap-aba-conteudo" aria-label="Posts do Instagram">
      <div className="ig-admin-topo-barra">
        <div className="ig-admin-status-info">
          <span
            className={`tag-status ${
              statusApi?.autoPublicacaoAtiva
                ? 'tag-status-ativo'
                : 'tag-status-inativo'
            }`}
          >
            <Instagram size={14} aria-hidden="true" />
            <span>
              {statusApi?.autoPublicacaoAtiva
                ? 'Publicação automática ativa'
                : 'Publicação automática desligada (fluxo manual)'}
            </span>
          </span>
          {statusApi?.mensagemToken && (
            <span className="ig-admin-token-nota">{statusApi.mensagemToken}</span>
          )}
        </div>

        <button
          type="button"
          className="btn-primario btn-com-icone"
          disabled={Boolean(ocupadoAcao)}
          onClick={() => void aoGerarResumoSemanal()}
          data-testid="btn-gerar-resumo-semanal"
        >
          {ocupadoAcao === 'resumo' ? (
            <Loader2 size={16} className="girar-icone" aria-hidden="true" />
          ) : (
            <CalendarPlus size={16} aria-hidden="true" />
          )}
          <span>
            {ocupadoAcao === 'resumo'
              ? 'Gerando carrossel...'
              : 'Gerar resumo semanal'}
          </span>
        </button>
      </div>

      {statusApi && (statusApi.avisoTokenExpirando || statusApi.tokenExpirado) && (
        <div className="alerta-atencao" role="alert">
          <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
          <span>{statusApi.mensagemToken}</span>
        </div>
      )}

      {statusApi && statusApi.falhasPublicacao.length > 0 && (
        <div className="alerta-erro" role="alert">
          <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
          <span>
            {statusApi.falhasPublicacao.length}{' '}
            {statusApi.falhasPublicacao.length === 1
              ? 'publicação automática falhou'
              : 'publicações automáticas falharam'}
            . Utilize o download manual de JPG enquanto verifica o token.
          </span>
        </div>
      )}

      <div className="ig-admin-filtros-linha">
        <div className="filtro-segmentado" role="group" aria-label="Filtrar posts por situação">
          {(
            [
              { id: 'todos', rotulo: `Todos (${contagens.todos})` },
              { id: 'rascunho', rotulo: `Rascunhos (${contagens.rascunho})` },
              { id: 'aprovado', rotulo: `Aprovados (${contagens.aprovado})` },
              { id: 'publicado', rotulo: `Publicados (${contagens.publicado})` },
              { id: 'descartado', rotulo: `Descartados (${contagens.descartado})` },
            ] as const
          ).map((op) => (
            <button
              key={op.id}
              type="button"
              aria-pressed={filtroStatus === op.id}
              className={`filtro-seg-btn ${
                filtroStatus === op.id ? 'filtro-seg-ativo' : ''
              }`}
              onClick={() => setFiltroStatus(op.id)}
            >
              {op.rotulo}
            </button>
          ))}
        </div>
      </div>

      {carregando ? (
        <div className="cartao-tabela lista-vazia">
          <IndicadorCarregamento mensagem="Carregando fila de posts do Instagram..." />
        </div>
      ) : erroLista ? (
        <div className="cartao-tabela lista-vazia">
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroLista}</span>
          </div>
          <button
            type="button"
            className="btn-secundario"
            onClick={() => void carregarDados()}
          >
            Tentar novamente
          </button>
        </div>
      ) : postsFiltrados.length === 0 ? (
        <div className="cartao-tabela lista-vazia">
          <Instagram size={32} aria-hidden="true" />
          <h2 className="lista-vazia-titulo">Nenhum post nesta fila</h2>
          <p>
            Novos rascunhos são criados automaticamente ao registrar objetos no SIGAP, pelo botão &ldquo;Gerar post&rdquo; dos cards ou clicando em &ldquo;Gerar resumo semanal&rdquo;.
          </p>
        </div>
      ) : (
        <div className="ig-admin-grade">
          <aside className="ig-fila-lista" aria-label="Lista de posts gerados">
            {postsFiltrados.map((post) => {
              const ativo = postSelecionado?.id === post.id;
              const tituloResumo =
                post.tipo === 'resumo_semanal'
                  ? `Resumo semanal (${post.slides.length} itens)`
                  : post.slides[0]?.documentoPessoal
                    ? 'Documento pessoal encontrado'
                    : post.slides[0]?.nome || post.codigoPrincipal;

              return (
                <button
                  key={post.id}
                  type="button"
                  className={`ig-fila-item ${ativo ? 'ig-fila-item-ativo' : ''}`}
                  onClick={() => setSelecionadoId(post.id)}
                  data-testid={`ig-fila-item-${post.codigoPrincipal}`}
                >
                  <div className="ig-fila-item-topo">
                    <span className="modal-item-codigo">{post.codigoPrincipal}</span>
                    <span className={`ig-status-badge ig-status-${post.status}`}>
                      {rotuloStatusPost(post.status)}
                    </span>
                  </div>
                  <strong className="ig-fila-item-titulo">{tituloResumo}</strong>
                  <div className="ig-fila-item-meta">
                    <span>{rotuloTipoPost(post.tipo)}</span>
                    <span>·</span>
                    <span>{rotuloFormato(post.formato)}</span>
                  </div>
                  {post.erroPublicacao && (
                    <span className="ig-fila-item-erro">
                      Erro na publicação automática
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {postSelecionado && (
            <div className="ig-studio-painel">
              {erroAcao && (
                <div className="alerta-erro" role="alert">
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>{erroAcao}</span>
                </div>
              )}

              {postSelecionado.erroPublicacao && (
                <div className="alerta-erro" role="alert">
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>
                    Falha na última tentativa automática: {postSelecionado.erroPublicacao}. Você pode baixar o JPG e copiar a legenda manualmente.
                  </span>
                </div>
              )}

              {temFotoVisivel && (
                <div className="alerta-atencao" role="status">
                  <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>
                    <strong>Conferência de privacidade obrigatória:</strong> este post inclui fotografia. Confirme na prévia abaixo que não aparece rosto, documento pessoal ou texto legível com dados pessoais.
                  </span>
                </div>
              )}

              <div className="ig-studio-colunas">
                <div className="ig-studio-previa-col">
                  <div className="ig-studio-controles-topo">
                    <div className="form-grupo ig-campo-formato">
                      <label htmlFor="ig-formato-select" className="form-label">
                        Formato da arte
                      </label>
                      <select
                        id="ig-formato-select"
                        className="form-select"
                        disabled={!editavel || Boolean(ocupadoAcao)}
                        value={postSelecionado.formato}
                        onChange={(e) =>
                          void aoAtualizarCampos(
                            { formato: e.target.value as FormatoPostInstagram },
                            'formato'
                          )
                        }
                      >
                        {postSelecionado.slides.length > 1 ? (
                          <option value="carrossel">
                            Carrossel Feed (1080 × 1350 px · 4:5)
                          </option>
                        ) : (
                          <>
                            <option value="feed">
                              Feed (1080 × 1350 px · 4:5)
                            </option>
                            <option value="story">
                              Story (1080 × 1920 px · 9:16)
                            </option>
                          </>
                        )}
                      </select>
                    </div>

                    <label className="ig-check-privacidade">
                      <input
                        type="checkbox"
                        checked={postSelecionado.documentoPessoal}
                        disabled={!editavel || Boolean(ocupadoAcao)}
                        onChange={(e) =>
                          void aoAtualizarCampos(
                            { documentoPessoal: e.target.checked },
                            'doc',
                            e.target.checked
                              ? 'Marcado como documento pessoal (nome, foto e detalhes ocultados).'
                              : 'Marcação de documento pessoal removida.'
                          )
                        }
                        data-testid="ig-check-documento-pessoal"
                      />
                      <span>
                        Documento pessoal (exibe só &ldquo;Documento pessoal encontrado&rdquo;, sem foto, nome nem detalhes)
                      </span>
                    </label>

                    <label className="ig-check-privacidade">
                      <input
                        type="checkbox"
                        checked={
                          postSelecionado.incluirFoto &&
                          !postSelecionado.documentoPessoal
                        }
                        disabled={
                          !editavel ||
                          postSelecionado.documentoPessoal ||
                          Boolean(ocupadoAcao)
                        }
                        onChange={(e) =>
                          void aoAtualizarCampos(
                            { incluirFoto: e.target.checked },
                            'foto'
                          )
                        }
                      />
                      <span>Incluir foto do objeto quando disponível (sem caixa vazia)</span>
                    </label>
                  </div>

                  <InstagramPostPreview post={postSelecionado} />
                </div>

                <div className="ig-studio-editor-col">
                  <div className="ig-editor-cab">
                    <div>
                      <span className="ig-editor-rotulo">
                        {rotuloTipoPost(postSelecionado.tipo)} ·{' '}
                        {postSelecionado.codigoPrincipal}
                      </span>
                      <p className="ig-editor-auditoria">
                        Criado em {formatarDataHora(postSelecionado.criadoEm)}
                        {postSelecionado.aprovadoPor && postSelecionado.aprovadoEm
                          ? ` · Aprovado por ${postSelecionado.aprovadoPor} em ${formatarDataHora(postSelecionado.aprovadoEm)}`
                          : ''}
                        {postSelecionado.publicadoEm
                          ? ` · Publicado em ${formatarDataHora(postSelecionado.publicadoEm)} (${postSelecionado.modoPublicacao === 'automatico' ? 'API Instagram' : 'manual'})`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="form-grupo">
                    <div className="ig-label-linha">
                      <label htmlFor="ig-legenda-textarea" className="form-label">
                        Legenda para o Instagram
                      </label>
                      <span className="ig-origem-legenda">
                        {postSelecionado.origemLegenda === 'ia'
                          ? 'Gerada com IA (Gemini)'
                          : postSelecionado.origemLegenda === 'manual'
                            ? 'Editada manualmente'
                            : 'Modelo institucional'}
                      </span>
                    </div>
                    <textarea
                      id="ig-legenda-textarea"
                      className="form-input ig-textarea-legenda"
                      rows={9}
                      maxLength={2200}
                      disabled={!editavel || Boolean(ocupadoAcao)}
                      value={legendaEdit}
                      onChange={(e) => setLegendaEdit(e.target.value)}
                    />
                  </div>

                  <div className="form-grupo">
                    <label htmlFor="ig-alt-input" className="form-label">
                      Texto alternativo (acessibilidade / alt_text)
                    </label>
                    <input
                      id="ig-alt-input"
                      type="text"
                      className="form-input"
                      maxLength={1000}
                      disabled={!editavel || Boolean(ocupadoAcao)}
                      value={altTextEdit}
                      onChange={(e) => setAltTextEdit(e.target.value)}
                    />
                  </div>

                  <div className="ig-acoes-principais">
                    <button
                      type="button"
                      className="btn-secundario btn-com-icone"
                      disabled={Boolean(ocupadoAcao)}
                      onClick={() => void aoBaixarJpg()}
                      data-testid="btn-ig-baixar-jpg"
                    >
                      {ocupadoAcao === 'baixar' ? (
                        <Loader2 size={15} className="girar-icone" aria-hidden="true" />
                      ) : (
                        <Download size={15} aria-hidden="true" />
                      )}
                      <span>Baixar JPG</span>
                    </button>

                    <button
                      type="button"
                      className="btn-secundario btn-com-icone"
                      disabled={Boolean(ocupadoAcao)}
                      onClick={() => void aoCopiarLegenda()}
                      data-testid="btn-ig-copiar-legenda"
                    >
                      <Copy size={15} aria-hidden="true" />
                      <span>Copiar legenda</span>
                    </button>

                    {editavel && (
                      <button
                        type="button"
                        className="btn-secundario btn-com-icone"
                        disabled={Boolean(ocupadoAcao)}
                        onClick={() =>
                          void aoAtualizarCampos(
                            { regerarLegenda: true },
                            'regerar',
                            'Legenda e texto alternativo atualizados.'
                          )
                        }
                      >
                        {ocupadoAcao === 'regerar' ? (
                          <Loader2 size={15} className="girar-icone" aria-hidden="true" />
                        ) : (
                          <Sparkles size={15} aria-hidden="true" />
                        )}
                        <span>Regerar legenda (IA)</span>
                      </button>
                    )}

                    {editavel && alteracoesNaoSalvas && (
                      <button
                        type="button"
                        className="btn-secundario btn-com-icone"
                        disabled={Boolean(ocupadoAcao)}
                        onClick={() =>
                          void aoAtualizarCampos(
                            { legenda: legendaEdit, altText: altTextEdit },
                            'salvar',
                            'Alterações salvas no rascunho.'
                          )
                        }
                      >
                        <Check size={15} aria-hidden="true" />
                        <span>Salvar edição</span>
                      </button>
                    )}
                  </div>

                  {postSelecionado.status !== 'publicado' && (
                    <div className="ig-acoes-fluxo">
                      {(postSelecionado.status === 'rascunho' ||
                        postSelecionado.status === 'descartado') && (
                        <button
                          type="button"
                          className="btn-primario btn-com-icone"
                          disabled={Boolean(ocupadoAcao)}
                          onClick={() => void aoAprovar()}
                          data-testid="btn-ig-aprovar"
                        >
                          <CheckCircle2 size={16} aria-hidden="true" />
                          <span>
                            {ocupadoAcao === 'aprovar'
                              ? 'Aprovando...'
                              : 'Aprovar'}
                          </span>
                        </button>
                      )}

                      {postSelecionado.status === 'aprovado' && (
                        <>
                          {statusApi?.autoPublicacaoAtiva && (
                            <button
                              type="button"
                              className="btn-primario btn-com-icone"
                              disabled={Boolean(ocupadoAcao)}
                              onClick={() => void aoPublicar('automatico')}
                              data-testid="btn-ig-publicar-auto"
                            >
                              {ocupadoAcao === 'publicar-automatico' ? (
                                <Loader2
                                  size={16}
                                  className="girar-icone"
                                  aria-hidden="true"
                                />
                              ) : (
                                <Send size={16} aria-hidden="true" />
                              )}
                              <span>
                                {ocupadoAcao === 'publicar-automatico'
                                  ? 'Publicando...'
                                  : 'Publicar no Instagram'}
                              </span>
                            </button>
                          )}

                          <button
                            type="button"
                            className="btn-secundario btn-com-icone"
                            disabled={Boolean(ocupadoAcao)}
                            onClick={() => void aoPublicar('manual')}
                            data-testid="btn-ig-marcar-publicado"
                          >
                            <CheckCircle2 size={16} aria-hidden="true" />
                            <span>Marcar como publicado</span>
                          </button>
                        </>
                      )}

                      {postSelecionado.status !== 'descartado' && (
                        <button
                          type="button"
                          className="btn-perigo btn-com-icone"
                          disabled={Boolean(ocupadoAcao)}
                          onClick={() => void aoDescartar()}
                          data-testid="btn-ig-descartar"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          <span>Descartar</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
