import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Instagram,
  PackageCheck,
  RefreshCw,
  ShieldCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  aprovarEDevolverAlegacaoApi,
  recusarAlegacaoApi,
} from '../services/alegacoesService';
import type {
  AlegacaoItem,
  ItemAchado,
  StatusIntegracaoInstagram,
  UsuarioSessao,
} from '../types/sigap';
import {
  calcularDiasNoAcervo,
  formatarDataBR,
  formatarLocalItem,
  rotuloPerfil,
} from '../utils/sigapLogic';

interface NotificacoesAdminProps {
  aberto: boolean;
  aoFechar: () => void;
  alegacoes: AlegacaoItem[];
  carregandoAlegacoes: boolean;
  erroAlegacoes: string | null;
  aoRecarregarAlegacoes: () => Promise<void>;
  itensMaisDe60Dias: ItemAchado[];
  statusInstagram?: StatusIntegracaoInstagram | null;
  aoAbrirPostsInstagram?: () => void;
  usuarioSessao: UsuarioSessao;
  aoAtualizarAposAcao: (params: {
    alegacoes: AlegacaoItem[];
    itemDevolvido?: ItemAchado;
  }) => void;
  aoNotificar: (mensagem: string) => void;
}

function formatarDataHoraBR(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return formatarDataBR(iso);
  return dt.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function rotuloSituacaoAlegacao(situacao: AlegacaoItem['situacao']): string {
  switch (situacao) {
    case 'aprovada':
      return 'Aprovada e devolvida';
    case 'recusada':
      return 'Recusada';
    case 'encerrada':
      return 'Encerrada';
    default:
      return 'Pendente';
  }
}

export function NotificacoesAdmin({
  aberto,
  aoFechar,
  alegacoes,
  carregandoAlegacoes,
  erroAlegacoes,
  aoRecarregarAlegacoes,
  itensMaisDe60Dias,
  statusInstagram = null,
  aoAbrirPostsInstagram,
  usuarioSessao,
  aoAtualizarAposAcao,
  aoNotificar,
}: NotificacoesAdminProps) {
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [recusandoId, setRecusandoId] = useState<string | null>(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const [erroAcao, setErroAcao] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const btnFecharRef = useRef<HTMLButtonElement | null>(null);

  const pendentes = useMemo(
    () => alegacoes.filter((a) => a.situacao === 'pendente'),
    [alegacoes]
  );

  const historico = useMemo(
    () => alegacoes.filter((a) => a.situacao !== 'pendente').slice(0, 8),
    [alegacoes]
  );

  useEffect(() => {
    if (!aberto) return;
    btnFecharRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !processandoId) {
        evento.preventDefault();
        aoFechar();
        return;
      }

      if (evento.key === 'Tab' && modalRef.current) {
        const focaveis = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focaveis.length === 0) return;
        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [aberto, aoFechar, processandoId]);

  if (!aberto) return null;

  async function aoAprovarEDevolver(alegacao: AlegacaoItem) {
    if (processandoId) return;
    setErroAcao(null);
    setProcessandoId(alegacao.id);
    try {
      const res = await aprovarEDevolverAlegacaoApi(alegacao.id);
      aoAtualizarAposAcao({
        alegacoes: res.alegacoes,
        itemDevolvido: res.item,
      });
      aoNotificar(
        `Alegação de ${alegacao.nome} aprovada e ${alegacao.codigoItem} devolvido.`
      );
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível aprovar e devolver o objeto.'
      );
    } finally {
      setProcessandoId(null);
    }
  }

  async function aoConfirmarRecusa(alegacao: AlegacaoItem) {
    if (processandoId) return;
    setErroAcao(null);
    setProcessandoId(alegacao.id);
    try {
      const res = await recusarAlegacaoApi(alegacao.id, motivoRecusa);
      setRecusandoId(null);
      setMotivoRecusa('');
      aoAtualizarAposAcao({
        alegacoes: res.alegacoes,
      });
      aoNotificar(`Alegação de ${alegacao.nome} marcada como recusada.`);
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar a recusa.'
      );
    } finally {
      setProcessandoId(null);
    }
  }

  return createPortal(
    <div
      className="modal-fundo"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !processandoId) {
          aoFechar();
        }
      }}
    >
      <div
        ref={modalRef}
        className="modal-cartao modal-notificacoes-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-alegacoes-recebidas"
        data-testid="painel-alegacoes-recebidas"
      >
        <div className="modal-cabecalho">
          <div>
            <h2 id="titulo-alegacoes-recebidas" className="modal-titulo">
              Alegações recebidas
            </h2>
            <p className="modal-subtitulo">
              Confira automaticamente as reivindicações dos estudantes e avisos de prazo do acervo.
            </p>
          </div>
          <button
            ref={btnFecharRef}
            type="button"
            className="tutorial-btn-fechar"
            onClick={aoFechar}
            disabled={Boolean(processandoId)}
            aria-label="Fechar painel de alegações recebidas"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="notif-sessao-google">
          <span className="notif-sessao-status">
            <ShieldCheck size={15} aria-hidden="true" />
            <span>
              Conectado como <strong>{usuarioSessao.nome}</strong> (
              {rotuloPerfil(usuarioSessao.perfil)})
            </span>
          </span>
          <button
            type="button"
            className="btn-link-inline btn-com-icone"
            disabled={carregandoAlegacoes || Boolean(processandoId)}
            onClick={() => void aoRecarregarAlegacoes()}
          >
            <RefreshCw size={13} aria-hidden="true" />
            <span>{carregandoAlegacoes ? 'Atualizando...' : 'Atualizar'}</span>
          </button>
        </div>

        {erroAcao && (
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroAcao}</span>
          </div>
        )}

        {statusInstagram &&
          (statusInstagram.avisoTokenExpirando ||
            statusInstagram.tokenExpirado ||
            statusInstagram.falhasPublicacao.length > 0) && (
            <section
              className={`notif-ig-alerta ${
                statusInstagram.falhasPublicacao.length > 0 || statusInstagram.tokenExpirado
                  ? 'notif-ig-alerta-erro'
                  : 'notif-ig-alerta-atencao'
              }`}
              aria-label="Alertas do Instagram do SIGAP"
              data-testid="notif-alertas-instagram"
            >
              <div className="notif-revisao-topo">
                <Instagram size={17} aria-hidden="true" />
                <strong>Alertas da integração com o Instagram</strong>
              </div>
              {(statusInstagram.avisoTokenExpirando || statusInstagram.tokenExpirado) &&
                statusInstagram.mensagemToken && (
                  <p className="notif-ig-texto">{statusInstagram.mensagemToken}</p>
                )}
              {statusInstagram.falhasPublicacao.length > 0 && (
                <ul className="notif-revisao-lista">
                  {statusInstagram.falhasPublicacao.slice(0, 5).map((falha) => (
                    <li key={falha.postId}>
                      <span className="modal-item-codigo">{falha.codigoPrincipal}</span>
                      <span>{falha.erro}</span>
                    </li>
                  ))}
                </ul>
              )}
              {aoAbrirPostsInstagram && (
                <div className="notif-ig-acoes">
                  <button
                    type="button"
                    className="btn-secundario btn-compacto"
                    onClick={aoAbrirPostsInstagram}
                  >
                    Abrir Posts do Instagram
                  </button>
                </div>
              )}
            </section>
          )}

        {itensMaisDe60Dias.length > 0 && (
          <section
            className="notif-revisao-60dias"
            aria-label="Objetos aguardando há mais de 60 dias"
          >
            <div className="notif-revisao-topo">
              <AlertTriangle size={17} aria-hidden="true" />
              <strong>
                Revisão de destino: {itensMaisDe60Dias.length}{' '}
                {itensMaisDe60Dias.length === 1
                  ? 'objeto está no acervo há mais de 60 dias'
                  : 'objetos estão no acervo há mais de 60 dias'}
              </strong>
            </div>
            <ul className="notif-revisao-lista">
              {itensMaisDe60Dias.slice(0, 6).map((item) => (
                <li key={item.id}>
                  <span className="modal-item-codigo">{item.codigo}</span>
                  <span>
                    {item.nome} · {formatarLocalItem(item, false)} ·{' '}
                    {calcularDiasNoAcervo(item.dataAchado)} dias
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {erroAlegacoes ? (
          <div className="notif-google-box notif-google-erro">
            <div className="notif-google-texto">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>Não foi possível carregar as alegações</strong>
                <p>{erroAlegacoes}</p>
              </div>
            </div>
            <div className="notif-google-acoes">
              <button
                type="button"
                className="btn-secundario btn-com-icone"
                disabled={carregandoAlegacoes}
                onClick={() => void aoRecarregarAlegacoes()}
              >
                <RefreshCw size={15} aria-hidden="true" />
                <span>Tentar novamente</span>
              </button>
            </div>
          </div>
        ) : carregandoAlegacoes && alegacoes.length === 0 ? (
          <div className="notif-estado-vazio">
            <Clock size={22} aria-hidden="true" />
            <p>Carregando alegações registradas...</p>
          </div>
        ) : pendentes.length === 0 ? (
          <div className="notif-estado-vazio">
            <CheckCircle2 size={22} aria-hidden="true" />
            <p>Nenhuma alegação pendente de análise no momento.</p>
          </div>
        ) : (
          <div className="notif-alegacoes-lista" data-testid="lista-alegacoes-pendentes">
            {pendentes.map((aleg) => {
              const emProcessamento = processandoId === aleg.id;
              const exibindoRecusa = recusandoId === aleg.id;
              return (
                <article key={aleg.id} className="notif-alegacao-card">
                  <div className="notif-alegacao-topo">
                    <div className="notif-alegacao-item">
                      <span className="modal-item-codigo">{aleg.codigoItem}</span>
                      <strong>{aleg.nomeItem}</strong>
                    </div>
                    <span className="notif-alegacao-data">
                      <Clock size={13} aria-hidden="true" />
                      <span>{formatarDataHoraBR(aleg.criadoEm)}</span>
                    </span>
                  </div>

                  <div className="notif-alegacao-aluno">
                    <User size={14} aria-hidden="true" />
                    <span>
                      <strong>{aleg.nome}</strong> · Matrícula{' '}
                      <span className="notif-matricula-mono">{aleg.matricula}</span>
                    </span>
                  </div>

                  <div className="notif-alegacao-prova">
                    <span className="notif-prova-rotulo">Prova informada pelo aluno:</span>
                    <p>{aleg.prova}</p>
                  </div>

                  {exibindoRecusa ? (
                    <div className="notif-recusa-box">
                      <label
                        htmlFor={`motivo-recusa-${aleg.id}`}
                        className="form-label"
                      >
                        Motivo curto da recusa
                      </label>
                      <input
                        id={`motivo-recusa-${aleg.id}`}
                        type="text"
                        className="form-input"
                        maxLength={200}
                        value={motivoRecusa}
                        onChange={(e) => setMotivoRecusa(e.target.value)}
                        placeholder="Ex.: Características não conferem com o objeto guardado."
                      />
                      <div className="notif-alegacao-acoes">
                        <button
                          type="button"
                          className="btn-secundario"
                          disabled={emProcessamento}
                          onClick={() => {
                            setRecusandoId(null);
                            setMotivoRecusa('');
                          }}
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          className="btn-perigo btn-com-icone"
                          disabled={emProcessamento}
                          onClick={() => void aoConfirmarRecusa(aleg)}
                        >
                          <XCircle size={15} aria-hidden="true" />
                          <span>
                            {emProcessamento ? 'Recusando...' : 'Confirmar recusa'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="notif-alegacao-acoes">
                      <button
                        type="button"
                        className="btn-secundario btn-com-icone"
                        disabled={Boolean(processandoId)}
                        onClick={() => {
                          setRecusandoId(aleg.id);
                          setMotivoRecusa('');
                          setErroAcao(null);
                        }}
                      >
                        <XCircle size={15} aria-hidden="true" />
                        <span>Recusar</span>
                      </button>
                      <button
                        type="button"
                        className="btn-primario btn-com-icone"
                        disabled={Boolean(processandoId)}
                        onClick={() => void aoAprovarEDevolver(aleg)}
                      >
                        <PackageCheck size={15} aria-hidden="true" />
                        <span>
                          {emProcessamento
                            ? 'Processando...'
                            : 'Aprovar e devolver'}
                        </span>
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {historico.length > 0 && (
          <details className="notif-historico-bloco">
            <summary>Últimas alegações analisadas ({historico.length})</summary>
            <ul className="notif-historico-lista">
              {historico.map((aleg) => (
                <li key={aleg.id}>
                  <div>
                    <span className="modal-item-codigo">{aleg.codigoItem}</span>{' '}
                    <strong>{aleg.nomeItem}</strong> — {aleg.nome} ({aleg.matricula})
                  </div>
                  <span className={`notif-hist-status notif-hist-${aleg.situacao}`}>
                    {rotuloSituacaoAlegacao(aleg.situacao)}
                    {aleg.motivoRecusa ? `: ${aleg.motivoRecusa}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </div>,
    document.body
  );
}
