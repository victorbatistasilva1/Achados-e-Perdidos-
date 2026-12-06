import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  alternarAtivoUsuarioLocal,
  atualizarValidadeBolsistaLocal,
  cadastrarUsuarioAdminLocal,
  listarUsuariosLocal,
  removerUsuarioLocal,
} from '../services/localStorageRepo';
import type { UsuarioSessao, UsuarioSistema } from '../types/sigap';
import {
  adicionarDiasISO,
  ehSuperAdminEmail,
  formatarDataBR,
  obterStatusVisualBolsista,
  podeGerenciarUsuario,
  rotuloPerfil,
} from '../utils/sigapLogic';
import { IlustracaoVazia3D, IndicadorCarregamento } from './Ilustracoes3D';

interface PainelAdminProps {
  usuarioAtual: UsuarioSessao;
  aoNotificar: (msg: string) => void;
}

type FiltroPerfilAdmin = 'todos' | 'admin' | 'bolsista';

interface ConfirmacaoAcaoAdmin {
  tipo: 'remover' | 'desativar';
  usuario: UsuarioSistema;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function descreverValidadeDetalhe(diasRestantes: number | null, ativo: boolean): string {
  if (!ativo) return 'Acesso suspenso manualmente';
  if (diasRestantes === null) return 'Sem data válida';
  if (diasRestantes < 0) {
    const atraso = Math.abs(diasRestantes);
    return `Vencido há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`;
  }
  if (diasRestantes === 0) return 'Vence hoje';
  return `Restam ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`;
}

/**
 * Painel administrativo exclusivo para "superadmin" e "admin".
 */
export function PainelAdmin({ usuarioAtual, aoNotificar }: PainelAdminProps) {
  const temPermissao =
    usuarioAtual.perfil === 'superadmin' || usuarioAtual.perfil === 'admin';

  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [filtroPerfil, setFiltroPerfil] = useState<FiltroPerfilAdmin>('todos');

  // Modal de cadastro (admin ou bolsista)
  const [tipoCadastro, setTipoCadastro] = useState<'admin' | 'bolsista' | null>(null);
  const [nomeNovo, setNomeNovo] = useState('');
  const [emailNovo, setEmailNovo] = useState('');
  const [validadeNovo, setValidadeNovo] = useState(() => adicionarDiasISO(90));
  const [senhaInicial, setSenhaInicial] = useState('');
  const [mostrarSenhaInicial, setMostrarSenhaInicial] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Edição da validade de bolsista
  const [bolsistaEditando, setBolsistaEditando] = useState<UsuarioSistema | null>(null);
  const [novaValidade, setNovaValidade] = useState('');
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);

  // Modal de confirmação para ações críticas (desativar ou remover)
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoAcaoAdmin | null>(null);
  const ultimoFocoRef = useRef<HTMLElement | null>(null);

  const atorRbac = useMemo(
    () => ({ email: usuarioAtual.email, perfil: usuarioAtual.perfil }),
    [usuarioAtual.email, usuarioAtual.perfil]
  );

  useEffect(() => {
    if (!temPermissao) {
      setCarregando(false);
      return;
    }

    setUsuarios(listarUsuariosLocal());
    setCarregando(false);
  }, [temPermissao]);

  const algumModalAberto = Boolean(tipoCadastro || bolsistaEditando || confirmacao);

  useEffect(() => {
    if (!algumModalAberto) {
      if (ultimoFocoRef.current && typeof ultimoFocoRef.current.focus === 'function') {
        ultimoFocoRef.current.focus();
        ultimoFocoRef.current = null;
      }
      return;
    }

    function aoPressionarEsc(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !salvando) {
        evento.preventDefault();
        setTipoCadastro(null);
        setBolsistaEditando(null);
        setConfirmacao(null);
      }
    }

    document.addEventListener('keydown', aoPressionarEsc);
    return () => document.removeEventListener('keydown', aoPressionarEsc);
  }, [algumModalAberto, salvando]);

  if (!temPermissao) {
    return (
      <main className="conteudo-secao">
        <div className="alerta-erro" role="alert">
          Acesso restrito a administradores.
        </div>
      </main>
    );
  }

  function guardarFocoAtual() {
    if (document.activeElement instanceof HTMLElement) {
      ultimoFocoRef.current = document.activeElement;
    }
  }

  function recarregarUsuarios() {
    setUsuarios(listarUsuariosLocal());
  }

  function abrirCadastro(tipo: 'admin' | 'bolsista') {
    guardarFocoAtual();
    setTipoCadastro(tipo);
    setNomeNovo('');
    setEmailNovo('');
    setValidadeNovo(adicionarDiasISO(90));
    setSenhaInicial('');
    setMostrarSenhaInicial(false);
    setErroForm(null);
  }

  async function aoSalvarCadastro(evento: FormEvent) {
    evento.preventDefault();
    if (!tipoCadastro) return;
    setErroForm(null);
    setSalvando(true);

    try {
      await cadastrarUsuarioAdminLocal(
        {
          nome: nomeNovo,
          email: emailNovo,
          perfil: tipoCadastro,
          acessoValidoAte: tipoCadastro === 'bolsista' ? validadeNovo : null,
          senha: senhaInicial || undefined,
        },
        usuarioAtual.email
      );
      recarregarUsuarios();
      aoNotificar(
        tipoCadastro === 'admin'
          ? 'Administrador cadastrado com sucesso'
          : 'Bolsista cadastrado com sucesso'
      );
      setTipoCadastro(null);
    } catch (err) {
      setErroForm(
        err instanceof Error ? err.message : 'Não foi possível cadastrar o usuário.'
      );
    } finally {
      setSalvando(false);
    }
  }

  function abrirEdicaoValidade(u: UsuarioSistema) {
    guardarFocoAtual();
    setBolsistaEditando(u);
    setNovaValidade(u.acessoValidoAte || adicionarDiasISO(30));
    setErroEdicao(null);
  }

  async function aoSalvarValidade(evento: FormEvent) {
    evento.preventDefault();
    if (!bolsistaEditando) return;
    setErroEdicao(null);
    setSalvando(true);

    try {
      atualizarValidadeBolsistaLocal(atorRbac, bolsistaEditando.id, novaValidade);
      recarregarUsuarios();
      setBolsistaEditando(null);
      aoNotificar('Data de validade atualizada');
    } catch (err) {
      setErroEdicao(
        err instanceof Error ? err.message : 'Falha ao atualizar validade.'
      );
    } finally {
      setSalvando(false);
    }
  }

  function aoAlternarAtivo(u: UsuarioSistema) {
    if (u.ativo) {
      guardarFocoAtual();
      setConfirmacao({ tipo: 'desativar', usuario: u });
      return;
    }

    try {
      alternarAtivoUsuarioLocal(atorRbac, u.id, true);
      recarregarUsuarios();
      aoNotificar('Acesso reativado');
    } catch (err) {
      aoNotificar(err instanceof Error ? err.message : 'Operação não permitida.');
    }
  }

  function solicitarRemocao(u: UsuarioSistema) {
    guardarFocoAtual();
    setConfirmacao({ tipo: 'remover', usuario: u });
  }

  function aoConfirmarAcaoCritica() {
    if (!confirmacao) return;

    try {
      if (confirmacao.tipo === 'remover') {
        removerUsuarioLocal(atorRbac, confirmacao.usuario.id);
        recarregarUsuarios();
        aoNotificar('Usuário removido');
      } else {
        alternarAtivoUsuarioLocal(atorRbac, confirmacao.usuario.id, false);
        recarregarUsuarios();
        aoNotificar('Acesso desativado');
      }
    } catch (err) {
      aoNotificar(
        err instanceof Error ? err.message : 'Não foi possível concluir a operação.'
      );
    } finally {
      setConfirmacao(null);
    }
  }

  const resumo = useMemo(() => {
    let totalAdmins = 0;
    let bolsistasAtivos = 0;
    let expirados = 0;
    let perto = 0;

    for (const u of usuarios) {
      if (u.perfil === 'superadmin' || u.perfil === 'admin') {
        totalAdmins += 1;
        continue;
      }
      if (u.perfil === 'bolsista') {
        const st = obterStatusVisualBolsista(u.acessoValidoAte, u.ativo);
        if (st.status === 'ativo') bolsistasAtivos += 1;
        if (st.status === 'expirado') expirados += 1;
        if (st.status === 'perto_expirar') perto += 1;
      }
    }

    return {
      total: usuarios.length,
      totalAdmins,
      bolsistasAtivos,
      expirados,
      perto,
      alertas: expirados + perto,
    };
  }, [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    const termo = buscaUsuario.trim().toLowerCase();
    return usuarios.filter((u) => {
      if (
        filtroPerfil === 'admin' &&
        u.perfil !== 'admin' &&
        u.perfil !== 'superadmin'
      ) {
        return false;
      }
      if (filtroPerfil === 'bolsista' && u.perfil !== 'bolsista') {
        return false;
      }
      if (!termo) return true;
      return `${u.nome} ${u.email} ${rotuloPerfil(u.perfil)}`
        .toLowerCase()
        .includes(termo);
    });
  }, [usuarios, buscaUsuario, filtroPerfil]);

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-painel-admin">
      <div className="secao-cabecalho">
        <div>
          <h1 id="titulo-painel-admin" className="lista-titulo">
            Painel administrativo
          </h1>
          <p className="secao-subtitulo">
            Gerencie administradores e o período de validade dos bolsistas da SEAC e da COAPAC.
          </p>
        </div>

        <div className="admin-acoes-topo">
          <button
            type="button"
            className="btn-secundario"
            onClick={() => abrirCadastro('admin')}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Cadastrar administrador</span>
          </button>
          <button
            type="button"
            className="btn-primario btn-primario-auto"
            onClick={() => abrirCadastro('bolsista')}
          >
            <UserPlus size={16} aria-hidden="true" />
            <span>Cadastrar bolsista</span>
          </button>
        </div>
      </div>

      {!carregando && (
        <section className="admin-resumo-grade" aria-label="Resumo de contas cadastradas">
          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Total de usuários</span>
              <strong className="admin-resumo-valor">{resumo.total}</strong>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <Users size={18} />
            </span>
          </article>

          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Administradores</span>
              <strong className="admin-resumo-valor">{resumo.totalAdmins}</strong>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
          </article>

          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Bolsistas regulares</span>
              <strong className="admin-resumo-valor">{resumo.bolsistasAtivos}</strong>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <GraduationCap size={18} />
            </span>
          </article>

          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Prazos em atenção</span>
              <strong className="admin-resumo-valor">{resumo.alertas}</strong>
            </div>
            <span
              className={`admin-resumo-icone ${
                resumo.expirados > 0
                  ? 'admin-resumo-icone-vermelho'
                  : resumo.perto > 0
                    ? 'admin-resumo-icone-atencao'
                    : ''
              }`}
              aria-hidden="true"
            >
              <Clock size={18} />
            </span>
          </article>
        </section>
      )}

      {(resumo.expirados > 0 || resumo.perto > 0) && (
        <div className="alerta-atencao" role="status">
          <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
          <div>
            {resumo.expirados > 0 && (
              <span>
                <strong>{resumo.expirados}</strong>{' '}
                {resumo.expirados === 1
                  ? 'bolsista com acesso expirado'
                  : 'bolsistas com acesso expirado'}
                .{' '}
              </span>
            )}
            {resumo.perto > 0 && (
              <span>
                <strong>{resumo.perto}</strong>{' '}
                {resumo.perto === 1
                  ? 'bolsista perto de expirar'
                  : 'bolsistas perto de expirar'}
                .
              </span>
            )}
          </div>
        </div>
      )}

      <section className="cartao-tabela" aria-label="Lista de usuários">
        {!carregando && usuarios.length > 0 && (
          <div className="admin-barra-filtro">
            <div className="campo-busca-wrap admin-busca-wrap">
              <Search size={15} className="campo-busca-icone" aria-hidden="true" />
              <input
                type="search"
                className="form-input campo-busca-input"
                value={buscaUsuario}
                onChange={(e) => setBuscaUsuario(e.target.value)}
                placeholder="Buscar por nome ou e-mail..."
                aria-label="Buscar usuário por nome ou e-mail"
              />
            </div>

            <div className="filtro-segmentado" role="group" aria-label="Filtrar por perfil">
              {(
                [
                  { id: 'todos', rotulo: 'Todos' },
                  { id: 'admin', rotulo: 'Administradores' },
                  { id: 'bolsista', rotulo: 'Bolsistas' },
                ] as const
              ).map((opcao) => (
                <button
                  key={opcao.id}
                  type="button"
                  className={`filtro-seg-btn ${
                    filtroPerfil === opcao.id ? 'filtro-seg-ativo' : ''
                  }`}
                  onClick={() => setFiltroPerfil(opcao.id)}
                >
                  {opcao.rotulo}
                </button>
              ))}
            </div>
          </div>
        )}

        {carregando ? (
          <div className="lista-vazia">
            <IndicadorCarregamento mensagem="Carregando usuários..." />
          </div>
        ) : usuarios.length === 0 ? (
          <div className="lista-vazia">
            <IlustracaoVazia3D />
            <h2 className="lista-vazia-titulo">Nenhum usuário cadastrado</h2>
            <p>Cadastre administradores ou bolsistas pelos botões acima.</p>
          </div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="lista-vazia">
            <IlustracaoVazia3D />
            <h2 className="lista-vazia-titulo">Nenhum usuário encontrado</h2>
            <p>Limpe a busca ou troque o filtro de perfil para ver todas as contas.</p>
          </div>
        ) : (
          <div className="tabela-scroll">
            <table className="tabela-usuarios">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Perfil</th>
                  <th>Status</th>
                  <th>Acesso válido até</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u) => {
                  const ehSuper = u.perfil === 'superadmin' || ehSuperAdminEmail(u.email);
                  const statusBolsista =
                    u.perfil === 'bolsista'
                      ? obterStatusVisualBolsista(u.acessoValidoAte, u.ativo)
                      : null;
                  const podeEditar = podeGerenciarUsuario(atorRbac, u, 'editar');
                  const podeRemover = podeGerenciarUsuario(atorRbac, u, 'remover');

                  return (
                    <tr
                      key={u.id}
                      className={
                        statusBolsista?.status === 'expirado'
                          ? 'linha-expirada'
                          : statusBolsista?.status === 'perto_expirar'
                            ? 'linha-perto-expirar'
                            : ''
                      }
                    >
                      <td data-label="Nome">
                        <div className="usuario-celula-identidade">
                          <span className="tabela-avatar" aria-hidden="true">
                            {obterIniciais(u.nome)}
                          </span>
                          <div className="usuario-celula-nome">
                            <span>{u.nome}</span>
                            {u.email === usuarioAtual.email && (
                              <span className="tag-voce">· Você</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-label="E-mail" className="celula-mono">
                        {u.email}
                      </td>
                      <td data-label="Perfil">
                        <span
                          className={`tag-perfil ${
                            ehSuper
                              ? 'tag-perfil-super'
                              : u.perfil === 'admin'
                                ? 'tag-perfil-admin'
                                : 'tag-perfil-bolsista'
                          }`}
                        >
                          {ehSuper ? (
                            <ShieldAlert size={14} aria-hidden="true" />
                          ) : u.perfil === 'admin' ? (
                            <ShieldCheck size={14} aria-hidden="true" />
                          ) : (
                            <GraduationCap size={14} aria-hidden="true" />
                          )}
                          <span>{rotuloPerfil(u.perfil)}</span>
                        </span>
                      </td>
                      <td data-label="Status">
                        {u.perfil === 'bolsista' && statusBolsista ? (
                          <span
                            className={`tag-status tag-status-${statusBolsista.status}`}
                          >
                            {statusBolsista.status === 'ativo' ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : statusBolsista.status === 'perto_expirar' ? (
                              <Clock size={14} aria-hidden="true" />
                            ) : (
                              <XCircle size={14} aria-hidden="true" />
                            )}
                            <span>{statusBolsista.rotulo}</span>
                          </span>
                        ) : u.ativo ? (
                          <span className="tag-status tag-status-ativo">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            <span>Ativo</span>
                          </span>
                        ) : (
                          <span className="tag-status tag-status-inativo">
                            <XCircle size={14} aria-hidden="true" />
                            <span>Inativo</span>
                          </span>
                        )}
                      </td>
                      <td data-label="Acesso válido até" className="celula-mono">
                        {u.perfil === 'bolsista' && u.acessoValidoAte ? (
                          <div className="validade-celula">
                            <span>{formatarDataBR(u.acessoValidoAte)}</span>
                            {statusBolsista && (
                              <span className="validade-sub">
                                {descreverValidadeDetalhe(
                                  statusBolsista.diasRestantes,
                                  u.ativo
                                )}
                              </span>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Ações">
                        {ehSuper ? (
                          <span className="texto-protegido">
                            <UserCheck size={14} aria-hidden="true" />
                            <span>Protegido</span>
                          </span>
                        ) : (
                          <div className="acoes-linha">
                            {u.perfil === 'bolsista' && podeEditar && (
                              <button
                                type="button"
                                className="btn-tabela"
                                onClick={() => abrirEdicaoValidade(u)}
                              >
                                Editar validade
                              </button>
                            )}
                            {podeEditar && (
                              <button
                                type="button"
                                className="btn-tabela"
                                onClick={() => aoAlternarAtivo(u)}
                              >
                                {u.ativo ? 'Desativar' : 'Ativar'}
                              </button>
                            )}
                            {podeRemover && (
                              <button
                                type="button"
                                className="btn-tabela btn-tabela-perigo"
                                onClick={() => solicitarRemocao(u)}
                              >
                                Remover
                              </button>
                            )}
                            {!podeEditar && !podeRemover && (
                              <span className="texto-secundario-tabela">
                                <Users size={14} aria-hidden="true" />
                                <span>Somente leitura</span>
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {algumModalAberto &&
        createPortal(
          <>
            {tipoCadastro && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setTipoCadastro(null);
            }
          }}
        >
          <div
            className="modal-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-cadastro-usuario"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-cadastro-usuario" className="modal-titulo">
                  {tipoCadastro === 'admin'
                    ? 'Cadastrar administrador'
                    : 'Cadastrar bolsista'}
                </h3>
                <p className="modal-subtitulo">
                  {tipoCadastro === 'admin'
                    ? 'Qualquer e-mail válido pode ser autorizado como administrador.'
                    : 'Defina a data limite em que o bolsista poderá acessar o sistema.'}
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setTipoCadastro(null)}
                disabled={salvando}
                aria-label="Fechar janela de cadastro"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {erroForm && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroForm}</span>
              </div>
            )}

            <form onSubmit={aoSalvarCadastro} noValidate>
              <div className="form-grupo">
                <label htmlFor="admin-cad-nome" className="form-label">
                  Nome completo
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="admin-cad-nome"
                  type="text"
                  className="form-input"
                  maxLength={80}
                  value={nomeNovo}
                  onChange={(e) => setNomeNovo(e.target.value)}
                  placeholder="Ex.: Lucas Ferreira"
                  autoFocus
                  required
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="admin-cad-email" className="form-label">
                  E-mail
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="admin-cad-email"
                  type="email"
                  className="form-input"
                  maxLength={160}
                  value={emailNovo}
                  onChange={(e) => setEmailNovo(e.target.value)}
                  placeholder="usuario@exemplo.com"
                  required
                />
              </div>

              {tipoCadastro === 'bolsista' && (
                <div className="form-grupo">
                  <label htmlFor="admin-cad-validade" className="form-label">
                    Acesso válido até
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="admin-cad-validade"
                    type="date"
                    className="form-input"
                    value={validadeNovo}
                    onChange={(e) => setValidadeNovo(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-grupo">
                <label htmlFor="admin-cad-senha" className="form-label">
                  Senha inicial <span className="form-opcional">(opcional)</span>
                </label>
                <div className="campo-senha-wrap">
                  <input
                    id="admin-cad-senha"
                    type={mostrarSenhaInicial ? 'text' : 'password'}
                    className="form-input campo-senha-input"
                    value={senhaInicial}
                    onChange={(e) => setSenhaInicial(e.target.value)}
                    placeholder="Mínimo 6 caracteres (ou definida no primeiro acesso)"
                  />
                  <button
                    type="button"
                    className="btn-ver-senha"
                    onClick={() => setMostrarSenhaInicial((v) => !v)}
                    aria-label={mostrarSenhaInicial ? 'Ocultar senha inicial' : 'Mostrar senha inicial'}
                  >
                    {mostrarSenhaInicial ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setTipoCadastro(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Confirmar cadastro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bolsistaEditando && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setBolsistaEditando(null);
            }
          }}
        >
          <div
            className="modal-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-validade"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-validade" className="modal-titulo">
                  Editar validade do bolsista
                </h3>
                <p className="modal-subtitulo">
                  {bolsistaEditando.nome} ({bolsistaEditando.email})
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setBolsistaEditando(null)}
                disabled={salvando}
                aria-label="Fechar edição de validade"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {erroEdicao && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroEdicao}</span>
              </div>
            )}

            <form onSubmit={aoSalvarValidade} noValidate>
              <div className="form-grupo">
                <label htmlFor="admin-edit-validade" className="form-label">
                  Acesso válido até
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="admin-edit-validade"
                  type="date"
                  className="form-input"
                  value={novaValidade}
                  onChange={(e) => setNovaValidade(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setBolsistaEditando(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar nova data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmacao && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setConfirmacao(null);
            }
          }}
        >
          <div
            className="modal-cartao"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-confirmacao"
            aria-describedby="desc-modal-confirmacao"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-confirmacao" className="modal-titulo">
                  {confirmacao.tipo === 'remover'
                    ? 'Remover usuário do sistema'
                    : 'Desativar acesso do usuário'}
                </h3>
                <p id="desc-modal-confirmacao" className="modal-subtitulo">
                  {confirmacao.tipo === 'remover'
                    ? 'A conta será excluída permanentemente e perderá acesso imediato ao SIGAP.'
                    : 'A conta permanecerá registrada, mas ficará impedida de entrar até ser reativada.'}
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setConfirmacao(null)}
                aria-label="Cancelar e fechar confirmação"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="modal-item-resumo">
              <span className="modal-item-codigo">
                {rotuloPerfil(confirmacao.usuario.perfil)}
              </span>
              <span className="modal-item-nome">
                {confirmacao.usuario.nome} · {confirmacao.usuario.email}
              </span>
            </div>

            <div className="modal-acoes">
              <button
                type="button"
                className="btn-secundario"
                onClick={() => setConfirmacao(null)}
                autoFocus
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-perigo"
                onClick={aoConfirmarAcaoCritica}
              >
                {confirmacao.tipo === 'remover' ? (
                  <>
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Confirmar remoção</span>
                  </>
                ) : (
                  <>
                    <XCircle size={15} aria-hidden="true" />
                    <span>Confirmar desativação</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
          </>,
          document.body
        )}
    </main>
  );
}
