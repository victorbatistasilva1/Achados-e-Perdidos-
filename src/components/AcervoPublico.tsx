import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Clock,
  HandHeart,
  ImageOff,
  MapPin,
  RotateCcw,
  Search,
  ZoomIn,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  listarAcervoPublicoApi,
  observarStatusPendentesPublico,
} from '../services/alegacoesService';
import { LOCAIS_OPCOES, type ItemAcervoPublico, type LocalAchado } from '../types/sigap';
import {
  extrairNumeroCodigo,
  formatarDataBR,
  formatarLocalItem,
  sanitizarUrlImagem,
} from '../utils/sigapLogic';
import { IlustracaoVazia3D, IndicadorCarregamento } from './Ilustracoes3D';
import { ModalAlegarObjeto } from './ModalAlegarObjeto';

interface AcervoPublicoProps {
  autenticado: boolean;
  aoVoltarSistema: () => void;
  aoAmpliarFoto?: (
    item: ItemAcervoPublico,
    url: string,
    origem: HTMLButtonElement
  ) => void;
}

/**
 * Página pública do estudante (/acervo), acessível sem login.
 * Exibe apenas objetos aguardando retirada do mais recente ao mais antigo,
 * sem dados pessoais nem objetos devolvidos.
 */
export function AcervoPublico({
  autenticado,
  aoVoltarSistema,
  aoAmpliarFoto,
}: AcervoPublicoProps) {
  const [itens, setItens] = useState<ItemAcervoPublico[]>([]);
  const [pendentesSet, setPendentesSet] = useState<Set<string>>(() => new Set());
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [busca, setBusca] = useState('');
  const [filtroLocal, setFiltroLocal] = useState<'todos' | LocalAchado>('todos');
  const [falhasFoto, setFalhasFoto] = useState<Record<string, boolean>>({});
  const [itemSelecionado, setItemSelecionado] =
    useState<ItemAcervoPublico | null>(null);

  const btnOrigemAlegarRef = useRef<HTMLButtonElement | null>(null);

  const carregarAcervo = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const lista = await listarAcervoPublicoApi();
      setItens(lista);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar o acervo no momento.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    void carregarAcervo();
    const cancelarStatus = observarStatusPendentesPublico((ids) => {
      setPendentesSet(ids);
    });
    return () => {
      cancelarStatus();
    };
  }, [carregarAcervo]);

  const itensOrdenados = useMemo(() => {
    const apenasAguardando = itens.filter((item) => {
      const statusOpcional = (item as unknown as { status?: string }).status;
      return statusOpcional !== 'devolvido';
    });

    const termo = busca.trim().toLowerCase();
    const filtrados = apenasAguardando.filter((item) => {
      if (filtroLocal !== 'todos' && item.local !== filtroLocal) {
        return false;
      }
      if (!termo) return true;
      const texto = [
        item.codigo,
        item.nome,
        item.descricao,
        item.local,
        item.localOutro || '',
        item.sala,
        item.turno,
      ]
        .join(' ')
        .toLowerCase();
      return texto.includes(termo);
    });

    return filtrados.sort((a, b) => {
      const numA = extrairNumeroCodigo(a.codigo);
      const numB = extrairNumeroCodigo(b.codigo);
      if (numA !== numB) return numB - numA;
      return b.criadoEm.localeCompare(a.criadoEm);
    });
  }, [itens, busca, filtroLocal]);

  function abrirModalAlegar(item: ItemAcervoPublico, origem: HTMLButtonElement) {
    btnOrigemAlegarRef.current = origem;
    setItemSelecionado(item);
  }

  function fecharModalAlegar() {
    setItemSelecionado(null);
    window.setTimeout(() => {
      btnOrigemAlegarRef.current?.focus();
    }, 0);
  }

  function aoConcluirEnvioAlegacao(itemId: string) {
    setPendentesSet((prev) => {
      const proximo = new Set(prev);
      proximo.add(itemId);
      return proximo;
    });
  }

  return (
    <main className="acervo-pagina" data-testid="acervo-publico">
      <section className="acervo-cabecalho" aria-labelledby="titulo-acervo-publico">
        <div className="acervo-faixa-vermelha" aria-hidden="true" />
        <div className="acervo-cabecalho-interno">
          <div className="acervo-cabecalho-topo">
            <button
              type="button"
              className="acervo-btn-voltar"
              onClick={aoVoltarSistema}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{autenticado ? 'Voltar ao painel' : 'Acesso da equipe'}</span>
            </button>
            <span className="acervo-selo-campus">
              IFRN Campus Natal – Centro Histórico · Sala D3
            </span>
          </div>

          <h1 id="titulo-acervo-publico" className="acervo-titulo">
            SIGAP – Acervo de Achados &amp; Perdidos
          </h1>
          <p className="acervo-subtitulo">
            Perdeu algo no campus? Veja o que foi encontrado e avise a Secretaria se for seu.
          </p>

          <ol className="acervo-passos" aria-label="Como recuperar seu objeto">
            <li className="acervo-passo">
              <span className="acervo-passo-numero" aria-hidden="true">1</span>
              <span className="acervo-passo-texto">Encontre seu objeto</span>
            </li>
            <li className="acervo-passo">
              <span className="acervo-passo-numero" aria-hidden="true">2</span>
              <span className="acervo-passo-texto">
                Clique em É meu e preencha seus dados
              </span>
            </li>
            <li className="acervo-passo">
              <span className="acervo-passo-numero" aria-hidden="true">3</span>
              <span className="acervo-passo-texto">
                Retire na sala D3 com documento
              </span>
            </li>
          </ol>
        </div>
      </section>

      <section className="acervo-feed-envoltorio" aria-label="Objetos disponíveis no acervo">
        <div className="acervo-controles">
          <div className="acervo-controles-campos">
            <div className="campo-busca-wrap">
              <label htmlFor="acervo-busca" className="sr-only">
                Buscar objeto por nome, descrição, local ou código
              </label>
              <Search className="campo-busca-icone" size={16} aria-hidden="true" />
              <input
                id="acervo-busca"
                type="search"
                className="form-input campo-busca-input"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar objeto, descrição, local ou código (ex.: SIG-0012)"
              />
            </div>

            <div className="acervo-filtro-local-wrap">
              <label htmlFor="acervo-filtro-local" className="sr-only">
                Filtrar por local
              </label>
              <select
                id="acervo-filtro-local"
                className="form-select"
                value={filtroLocal}
                onChange={(e) =>
                  setFiltroLocal(e.target.value as 'todos' | LocalAchado)
                }
              >
                <option value="todos">Todos os locais</option>
                {LOCAIS_OPCOES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="acervo-contador" data-testid="acervo-contador">
            {itensOrdenados.length}{' '}
            {itensOrdenados.length === 1 ? 'objeto no acervo' : 'objetos no acervo'}
          </p>
        </div>

        {carregando ? (
          <div className="lista-vazia">
            <IndicadorCarregamento mensagem="Carregando objetos encontrados..." />
          </div>
        ) : erro ? (
          <div className="lista-vazia">
            <div className="alerta-erro" role="alert">
              <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
              <span>{erro}</span>
            </div>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => void carregarAcervo()}
            >
              <RotateCcw size={15} aria-hidden="true" />
              <span>Tentar novamente</span>
            </button>
          </div>
        ) : itensOrdenados.length === 0 ? (
          <div className="lista-vazia" data-testid="acervo-vazio">
            <IlustracaoVazia3D />
            <p className="acervo-vazio-texto">
              Nenhum objeto encontrado. Tente outra busca ou volte mais tarde: o acervo é
              atualizado todo dia.
            </p>
            {(busca.trim() !== '' || filtroLocal !== 'todos') && (
              <button
                type="button"
                className="btn-secundario"
                onClick={() => {
                  setBusca('');
                  setFiltroLocal('todos');
                }}
              >
                <RotateCcw size={15} aria-hidden="true" />
                <span>Limpar filtros</span>
              </button>
            )}
          </div>
        ) : (
          <div className="acervo-feed-lista" data-testid="acervo-feed-lista">
            {itensOrdenados.map((item) => {
              const temPendente = pendentesSet.has(item.id);
              const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
              const localExibido = formatarLocalItem(item, true);
              const categoriaExibida =
                item.local === 'Outro' ? 'Outro local' : item.local;

              return (
                <article
                  key={item.id}
                  className="etiqueta etiqueta-aguardando acervo-etiqueta"
                  aria-label={`${item.codigo} - ${item.nome}`}
                >
                  <div className="etiqueta-topo">
                    <div className="etiqueta-codigo-grupo">
                      <span className="etiqueta-carimbo etiqueta-carimbo-aguardando">
                        {item.codigo}
                      </span>
                      <span className="etiqueta-separador" aria-hidden="true">
                        ·
                      </span>
                      <span className="etiqueta-categoria" title={categoriaExibida}>
                        {categoriaExibida}
                      </span>
                    </div>

                    {temPendente ? (
                      <span
                        className="acervo-badge-analise"
                        data-testid={`badge-analise-${item.codigo}`}
                      >
                        <Clock size={14} aria-hidden="true" />
                        <span>Alegação em análise</span>
                      </span>
                    ) : (
                      <span className="etiqueta-status etiqueta-status-aguardando">
                        <Clock size={14} aria-hidden="true" />
                        <span>Aguardando dono</span>
                      </span>
                    )}
                  </div>

                  {fotoSegura && (
                    <div className="etiqueta-foto-wrap">
                      {!falhasFoto[item.id] ? (
                        aoAmpliarFoto ? (
                          <button
                            type="button"
                            className="etiqueta-foto-botao"
                            aria-label={`Ampliar foto do objeto ${item.codigo} ${item.nome}`}
                            onClick={(e) =>
                              aoAmpliarFoto(item, fotoSegura, e.currentTarget)
                            }
                          >
                            <img
                              src={fotoSegura}
                              alt={`Foto do objeto ${item.nome}`}
                              className="etiqueta-foto"
                              loading="lazy"
                              decoding="async"
                              referrerPolicy="no-referrer"
                              onError={() =>
                                setFalhasFoto((prev) => ({ ...prev, [item.id]: true }))
                              }
                            />
                            <span className="etiqueta-foto-zoom-ind" aria-hidden="true">
                              <ZoomIn size={13} />
                              <span>Ampliar</span>
                            </span>
                          </button>
                        ) : (
                          <img
                            src={fotoSegura}
                            alt={`Foto do objeto ${item.nome}`}
                            className="etiqueta-foto"
                            loading="lazy"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFalhasFoto((prev) => ({ ...prev, [item.id]: true }))
                            }
                          />
                        )
                      ) : (
                        <div
                          className="etiqueta-foto-fallback"
                          role="img"
                          aria-label={`Foto indisponível para ${item.nome}`}
                        >
                          <ImageOff size={20} aria-hidden="true" />
                          <span>Imagem indisponível</span>
                        </div>
                      )}
                    </div>
                  )}

                  <h2 className="etiqueta-nome">{item.nome}</h2>

                  {item.descricao && (
                    <p className="etiqueta-descricao">{item.descricao}</p>
                  )}

                  <div className="etiqueta-meta-bloco">
                    <div className="etiqueta-meta-item etiqueta-meta-item-largo">
                      <span className="etiqueta-meta-rotulo">
                        <MapPin size={13} aria-hidden="true" />
                        <span>Localização</span>
                      </span>
                      <span className="etiqueta-meta-valor">{localExibido}</span>
                    </div>

                    <div className="etiqueta-meta-item">
                      <span className="etiqueta-meta-rotulo">
                        <Calendar size={13} aria-hidden="true" />
                        <span>Data do achado</span>
                      </span>
                      <span className="etiqueta-meta-valor">
                        {formatarDataBR(item.dataAchado)}
                      </span>
                    </div>

                    <div className="etiqueta-meta-item">
                      <span className="etiqueta-meta-rotulo">
                        <Clock size={13} aria-hidden="true" />
                        <span>Turno</span>
                      </span>
                      <span className="etiqueta-meta-valor">{item.turno}</span>
                    </div>
                  </div>

                  <div className="acervo-etiqueta-rodape">
                    <button
                      type="button"
                      className="btn-acervo-emeu btn-com-icone"
                      onClick={(e) => abrirModalAlegar(item, e.currentTarget)}
                      data-testid={`btn-emeu-${item.codigo}`}
                    >
                      <HandHeart size={16} aria-hidden="true" />
                      <span>É meu</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {itemSelecionado && (
        <ModalAlegarObjeto
          item={itemSelecionado}
          aoFechar={fecharModalAlegar}
          aoConcluirEnvio={aoConcluirEnvioAlegacao}
        />
      )}
    </main>
  );
}
