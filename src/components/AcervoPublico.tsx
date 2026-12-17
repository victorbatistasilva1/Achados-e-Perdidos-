import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  ChevronDown,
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
import { SALA_ENTREGA, SETORES_SIGLA } from '../config/instituicao';
import { GrafismoPlantaFerroviaria } from './FachadasCampus';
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

const PASSOS_ACERVO = [
  {
    numero: '01',
    titulo: 'Encontre seu objeto',
    descricao: 'Busque pelo nome, descrição, código ou filtre pelo local do campus.',
  },
  {
    numero: '02',
    titulo: 'Clique em É meu e preencha seus dados',
    descricao:
      'Escolha seu vínculo, informe seus dados e descreva algo que só o dono saberia.',
  },
  {
    numero: '03',
    titulo: 'Retire na sala D3 com documento',
    descricao: 'Compareça à Secretaria Acadêmica com documento oficial com foto.',
  },
] as const;

/**
 * Página pública do estudante (/acervo), acessível sem login.
 * Segue integralmente o Design System institucional do SIGAP (cores, tipografia,
 * cabeçalho hero, grade de etiquetas e animações), exibindo apenas objetos aguardando
 * retirada do mais recente ao mais antigo, sem dados pessoais.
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
  const [passosAbertosMobile, setPassosAbertosMobile] = useState(false);
  const [itemSelecionado, setItemSelecionado] =
    useState<ItemAcervoPublico | null>(null);

  const btnOrigemAlegarRef = useRef<HTMLButtonElement | null>(null);

  const carregarAcervo = useCallback(async (silencioso = false) => {
    if (!silencioso) {
      setCarregando(true);
      setErro(null);
    }
    try {
      const lista = await listarAcervoPublicoApi();
      setItens(lista);
      setPendentesSet(new Set());
      setErro(null);
    } catch (err) {
      if (!silencioso) {
        setErro(
          err instanceof Error
            ? err.message
            : 'Não foi possível carregar o acervo no momento.'
        );
      }
    } finally {
      if (!silencioso) {
        setCarregando(false);
      }
    }
  }, []);

  useEffect(() => {
    void carregarAcervo(false);
    let primeiraEmissao = true;
    const cancelarStatus = observarStatusPendentesPublico((ids) => {
      if (primeiraEmissao) {
        primeiraEmissao = false;
        return;
      }
      setPendentesSet(ids);
      void carregarAcervo(true);
    });
    const aoFocar = () => {
      void carregarAcervo(true);
    };
    window.addEventListener('focus', aoFocar);
    return () => {
      cancelarStatus();
      window.removeEventListener('focus', aoFocar);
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

  const temFiltrosAtivos = busca.trim() !== '' || filtroLocal !== 'todos';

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
    <div className="acervo-pagina" data-testid="acervo-publico">
      <section className="objetos-hero-faixa" aria-labelledby="titulo-acervo-publico">
        <GrafismoPlantaFerroviaria className="grafismo-planta-hero" />
        <div className="objetos-hero-interno">
          <div className="objetos-hero-identidade">
            <p className="objetos-hero-kicker">
              <span className="objetos-hero-kicker-local">
                <MapPin size={13} aria-hidden="true" />
                <span>
                  {SETORES_SIGLA} · {SALA_ENTREGA}
                </span>
              </span>
              <span className="objetos-hero-conceito">Entre Trilhos e Memórias</span>
            </p>
            <h1 id="titulo-acervo-publico" className="objetos-hero-titulo">
              Acervo de objetos encontrados
            </h1>
            <p className="objetos-hero-subtitulo">
              <span>
                Perdeu algo no campus? Veja o que foi encontrado e avise a Secretaria se for seu.
              </span>
            </p>
          </div>

          <div className="acervo-hero-lateral">
            <div className="objetos-ind-cartao objetos-ind-aguardando">
              <span className="objetos-ind-icone" aria-hidden="true">
                <Clock size={17} />
              </span>
              <div>
                <span className="objetos-ind-rotulo">Aguardando retirada</span>
                <strong className="objetos-ind-valor">{itensOrdenados.length}</strong>
              </div>
            </div>

            <button
              type="button"
              className="acervo-hero-btn-voltar"
              onClick={aoVoltarSistema}
            >
              <ArrowLeft size={15} aria-hidden="true" />
              <span>{autenticado ? 'Voltar ao painel' : 'Acesso da equipe'}</span>
            </button>
          </div>
        </div>
      </section>

      <main className="conteudo-secao acervo-conteudo-secao">
        <div className="acervo-passos-bloco">
          <button
            type="button"
            className="acervo-passos-toggle"
            aria-expanded={passosAbertosMobile}
            aria-controls="acervo-passos-lista"
            onClick={() => setPassosAbertosMobile((aberto) => !aberto)}
          >
            <span className="acervo-passos-toggle-resumo">
              <span className="acervo-passos-toggle-tag">3 passos</span>
              <span>Como funciona a retirada na {SALA_ENTREGA}</span>
            </span>
            <ChevronDown
              size={16}
              className={passosAbertosMobile ? 'icone-girado' : ''}
              aria-hidden="true"
            />
          </button>

          <ol
            id="acervo-passos-lista"
            className={`acervo-passos-grade ${
              passosAbertosMobile ? 'acervo-passos-mobile-abertos' : ''
            }`.trim()}
            aria-label="Como recuperar seu objeto"
          >
            {PASSOS_ACERVO.map((passo, indice) => (
              <li key={passo.numero} className="acervo-passo-cartao">
                {indice > 0 && (
                  <span className="acervo-passo-conector" aria-hidden="true" />
                )}
                <span className="acervo-passo-numero" aria-hidden="true">
                  {passo.numero}
                </span>
                <div className="acervo-passo-corpo">
                  <strong className="acervo-passo-titulo">{passo.titulo}</strong>
                  <span className="acervo-passo-desc">{passo.descricao}</span>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <section className="painel-lista" aria-label="Objetos disponíveis no acervo">
          <div className="lista-cabecalho">
            <h2 className="lista-titulo">Objetos disponíveis para retirada</h2>
            <span className="lista-contagem" data-testid="acervo-contador">
              {itensOrdenados.length}{' '}
              {itensOrdenados.length === 1 ? 'objeto no acervo' : 'objetos no acervo'}
            </span>
          </div>

          <div className="barra-ferramentas">
            <div className="barra-ferramentas-filtros">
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

            {temFiltrosAtivos && (
              <div className="acervo-barra-limpar">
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
              </div>
            )}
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
              <h3 className="lista-vazia-titulo">Nenhum objeto encontrado</h3>
              <p className="acervo-vazio-texto">
                Nenhum objeto encontrado. Tente outra busca ou volte mais tarde: o acervo é
                atualizado todo dia.
              </p>
              {temFiltrosAtivos && (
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
            <div className="grade-etiquetas" data-testid="acervo-feed-lista">
              {itensOrdenados.map((item) => {
                const temPendente =
                  Boolean(item.temAlegacaoPendente) || pendentesSet.has(item.id);
                const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
                const localExibido = formatarLocalItem(item, true);
                const categoriaExibida =
                  item.local === 'Outro' ? 'Outro local' : item.local;

                return (
                  <article
                    key={item.id}
                    className="etiqueta etiqueta-aguardando"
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
                          className="etiqueta-status acervo-status-analise"
                          data-testid={`badge-analise-${item.codigo}`}
                        >
                          <span className="etiqueta-status-ponto" aria-hidden="true" />
                          <span>Alegação em análise</span>
                        </span>
                      ) : (
                        <span className="etiqueta-status etiqueta-status-aguardando">
                          <span className="etiqueta-status-ponto" aria-hidden="true" />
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

                    <div className="etiqueta-identificacao">
                      <h3 className="etiqueta-nome">{item.nome}</h3>

                      {item.descricao && (
                        <p className="etiqueta-descricao">{item.descricao}</p>
                      )}
                    </div>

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

                    <div className="etiqueta-rodape">
                      <button
                        type="button"
                        className="btn-devolver"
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
      </main>

      {itemSelecionado && (
        <ModalAlegarObjeto
          item={itemSelecionado}
          aoFechar={fecharModalAlegar}
          aoConcluirEnvio={aoConcluirEnvioAlegacao}
        />
      )}
    </div>
  );
}
