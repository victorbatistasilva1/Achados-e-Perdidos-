import {
  AlertCircle,
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  LogIn,
  LogOut,
  PackageCheck,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  aprovarEDevolverAlegacao,
  recusarAlegacao,
} from '../services/alegacoesService';
import {
  entrarComGoogleFirebase,
  sairFirebase,
} from '../services/firebaseClient';
import type { AlegacaoItem, ItemAchado, UsuarioSessao } from '../types/sigap';
import {
  calcularDiasNoAcervo,
  formatarDataBR,
  formatarLocalItem,
} from '../utils/sigapLogic';

interface NotificacoesAdminProps {
  aberto: boolean;
  aoFechar: () => void;
  alegacoes: AlegacaoItem[];
  itensMaisDe60Dias: ItemAchado[];
  firebaseUser: FirebaseUser | null;
  firebaseAuthReady: boolean;
  erroFirestore: string | null;
  usuarioSessao: UsuarioSessao;
  aoConcluirDevolucaoAlegacao: (itemAtualizado: ItemAchado) => void;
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
  itensMaisDe60Dias,
  firebaseUser,
  firebaseAuthReady,
  erroFirestore,
  usuarioSessao,
  aoConcluirDevolucaoAlegacao,
  aoNotificar,
}: NotificacoesAdminProps) {
  const [processandoId, setProcessandoId] = useState<string | null>(null);
  const [recusandoId, setRecusandoId] = useState<string | null>(null);
  const [motivoRecusa, setMotivoRecusa] = useState('');
  const [erroAcao, setErroAcao] = useState<string | null>(null);
  const [conectandoGoogle, setConectandoGoogle] = useState(false);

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

  async function aoConectarGoogle() {
    setErroAcao(null);
    setConectandoGoogle(true);
    try {
      await entrarComGoogleFirebase();
    } catch (err) {
      setErroAcao(
        err instanceof Error
          ? err.message
          : 'Não foi possível conectar com o Google.'
      );
    } finally {
      setConectandoGoogle(false);
    }
  }

  async function aoAprovarEDevolver(alegacao: AlegacaoItem) {
    if (processandoId) return;
    setErroAcao(null);
    setProcessandoId(alegacao.id);
    try {
      const { itemAtualizado } = await aprovarEDevolverAlegacao({
        alegacao,
        todasAlegacoes: alegacoes,
        analisadaPor: usuarioSessao.nome || usuarioSessao.email,
      });
      aoConcluirDevolucaoAlegacao(itemAtualizado);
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
      await recusarAlegacao({
        alegacao,
        todasAlegacoes: alegacoes,
        motivoRecusa,
        analisadaPor: usuarioSessao.nome || usuarioSessao.email,
      });
      setRecusandoId(null);
      setMotivoRecusa('');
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
              Confira em tempo real as reivindicações dos estudantes e avisos de prazo do acervo.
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

        {erroAcao && (
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroAcao}</span>
          </div>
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

        {!firebaseAuthReady ? (
          <p className="notif-estado-vazio">Verificando conexão em tempo real...</p>
        ) : !firebaseUser ? (
          <div className="notif-google-box">
            <div className="notif-google-texto">
              <Bell size={18} aria-hidden="true" />
              <div>
                <strong>Ativar leitura em tempo real das alegações</strong>
                <p>
                  Conecte a conta Google administrativa autorizada para visualizar dados dos
                  alunos e aprovar ou recusar alegações diretamente aqui.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn-primario btn-com-icone"
              onClick={() => void aoConectarGoogle()}
              disabled={conectandoGoogle}
            >
              <LogIn size={15} aria-hidden="true" />
              <span>
                {conectandoGoogle
                  ? 'Conectando...'
                  : 'Conectar Google (tempo real)'}
              </span>
            </button>
          </div>
        ) : erroFirestore ? (
          <div className="notif-google-box notif-google-erro">
            <div className="notif-google-texto">
              <AlertCircle size={18} aria-hidden="true" />
              <div>
                <strong>Conta Google sem permissão administrativa no Firestore</strong>
                <p>
                  Conectado como {firebaseUser.email || firebaseUser.uid}. Entre com a conta
                  Google do Administrador Geral ou solicite liberação do seu UID nas regras
                  administrativas.
                </p>
              </div>
            </div>
            <div className="notif-google-acoes">
              <button
                type="button"
                className="btn-secundario btn-com-icone"
                onClick={() => void aoConectarGoogle()}
              >
                <LogIn size={15} aria-hidden="true" />
                <span>Trocar conta Google</span>
              </button>
              <button
                type="button"
                className="btn-secundario btn-com-icone"
                onClick={() => void sairFirebase()}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Desconectar</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="notif-sessao-google">
              <span>
                Tempo real ativo via <strong>{firebaseUser.email}</strong>
              </span>
              <button
                type="button"
                className="btn-link-inline"
                onClick={() => void sairFirebase()}
              >
                Desconectar Google
              </button>
            </div>

            {pendentes.length === 0 ? (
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
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
