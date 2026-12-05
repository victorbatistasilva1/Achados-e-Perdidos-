import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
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

/**
 * Painel administrativo exclusivo para "superadmin" e "admin".
 */
export function PainelAdmin({ usuarioAtual, aoNotificar }: PainelAdminProps) {
  const temPermissao =
    usuarioAtual.perfil === 'superadmin' || usuarioAtual.perfil === 'admin';

  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);

  // Modal de cadastro (admin ou bolsista)
  const [tipoCadastro, setTipoCadastro] = useState<'admin' | 'bolsista' | null>(null);
  const [nomeNovo, setNomeNovo] = useState('');
  const [emailNovo, setEmailNovo] = useState('');
  const [validadeNovo, setValidadeNovo] = useState(() => adicionarDiasISO(90));
  const [senhaInicial, setSenhaInicial] = useState('');
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  // Edição da validade de bolsista
  const [bolsistaEditando, setBolsistaEditando] = useState<UsuarioSistema | null>(null);
  const [novaValidade, setNovaValidade] = useState('');
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);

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

  if (!temPermissao) {
    return (
      <main className="conteudo-secao">
        <div className="alerta-erro" role="alert">
          Acesso restrito a administradores.
        </div>
      </main>
    );
  }

  function recarregarUsuarios() {
    setUsuarios(listarUsuariosLocal());
  }

  function abrirCadastro(tipo: 'admin' | 'bolsista') {
    setTipoCadastro(tipo);
    setNomeNovo('');
    setEmailNovo('');
    setValidadeNovo(adicionarDiasISO(90));
    setSenhaInicial('');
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
    try {
      alternarAtivoUsuarioLocal(atorRbac, u.id, !u.ativo);
      recarregarUsuarios();
      aoNotificar(!u.ativo ? 'Acesso reativado' : 'Acesso desativado');
    } catch (err) {
      aoNotificar(err instanceof Error ? err.message : 'Operação não permitida.');
    }
  }

  function aoRemover(u: UsuarioSistema) {
    try {
      removerUsuarioLocal(atorRbac, u.id);
      recarregarUsuarios();
      aoNotificar('Usuário removido');
    } catch (err) {
      aoNotificar(err instanceof Error ? err.message : 'Não foi possível remover.');
    }
  }

  const contagemBolsistasAlerta = useMemo(() => {
    let expirados = 0;
    let perto = 0;
    for (const u of usuarios) {
      if (u.perfil !== 'bolsista') continue;
      const st = obterStatusVisualBolsista(u.acessoValidoAte, u.ativo);
      if (st.status === 'expirado') expirados += 1;
      if (st.status === 'perto_expirar') perto += 1;
    }
    return { expirados, perto };
  }, [usuarios]);

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-painel-admin">
      <div className="secao-cabecalho">
        <div>
          <h2 id="titulo-painel-admin" className="lista-titulo">
            Painel administrativo
          </h2>
          <p className="secao-subtitulo">
            Gerencie administradores e o período de validade dos bolsistas da Secretaria Acadêmica.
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

      {(contagemBolsistasAlerta.expirados > 0 || contagemBolsistasAlerta.perto > 0) && (
        <div className="alerta-atencao" role="status">
          <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
          <div>
            {contagemBolsistasAlerta.expirados > 0 && (
              <span>
                <strong>{contagemBolsistasAlerta.expirados}</strong>{' '}
                {contagemBolsistasAlerta.expirados === 1
                  ? 'bolsista com acesso expirado'
                  : 'bolsistas com acesso expirado'}
                .{' '}
              </span>
            )}
            {contagemBolsistasAlerta.perto > 0 && (
              <span>
                <strong>{contagemBolsistasAlerta.perto}</strong>{' '}
                {contagemBolsistasAlerta.perto === 1
                  ? 'bolsista perto de expirar'
                  : 'bolsistas perto de expirar'}
                .
              </span>
            )}
          </div>
        </div>
      )}

      <section className="cartao-tabela" aria-label="Lista de usuários">
        {carregando ? (
          <div className="lista-vazia">
            <IndicadorCarregamento mensagem="Carregando usuários..." />
          </div>
        ) : usuarios.length === 0 ? (
          <div className="lista-vazia">
            <IlustracaoVazia3D />
            <h3 className="lista-vazia-titulo">Nenhum usuário cadastrado</h3>
            <p>Cadastre administradores ou bolsistas pelos botões acima.</p>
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
                {usuarios.map((u) => {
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
                      <td>
                        <div className="usuario-celula-nome">
                          <span>{u.nome}</span>
                          {u.email === usuarioAtual.email && (
                            <span className="tag-voce">· Você</span>
                          )}
                        </div>
                      </td>
                      <td className="celula-mono">{u.email}</td>
                      <td>
                        <span
                          className={`tag-perfil ${
                            ehSuper
                              ? 'tag-perfil-super'
                              : u.perfil === 'admin'
                                ? 'tag-perfil-admin'
                                : 'tag-perfil-bolsista'
                          }`}
                        >
                          {rotuloPerfil(u.perfil)}
                        </span>
                      </td>
                      <td>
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
                      <td className="celula-mono">
                        {u.perfil === 'bolsista' && u.acessoValidoAte
                          ? formatarDataBR(u.acessoValidoAte)
                          : '—'}
                      </td>
                      <td>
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
                                onClick={() => aoRemover(u)}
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

      {tipoCadastro && (
        <div
          className="modal-fundo"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-cadastro-usuario"
        >
          <div className="modal-cartao">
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
                </label>
                <input
                  id="admin-cad-nome"
                  type="text"
                  className="form-input"
                  maxLength={80}
                  value={nomeNovo}
                  onChange={(e) => setNomeNovo(e.target.value)}
                  placeholder="Ex.: Lucas Ferreira"
                  required
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="admin-cad-email" className="form-label">
                  E-mail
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
                <input
                  id="admin-cad-senha"
                  type="password"
                  className="form-input"
                  value={senhaInicial}
                  onChange={(e) => setSenhaInicial(e.target.value)}
                  placeholder="Mínimo 6 caracteres (ou definida no primeiro acesso)"
                />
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
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-validade"
        >
          <div className="modal-cartao">
            <h3 id="titulo-modal-validade" className="modal-titulo">
              Editar validade do bolsista
            </h3>
            <p className="modal-subtitulo">
              {bolsistaEditando.nome} ({bolsistaEditando.email})
            </p>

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
                </label>
                <input
                  id="admin-edit-validade"
                  type="date"
                  className="form-input"
                  value={novaValidade}
                  onChange={(e) => setNovaValidade(e.target.value)}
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
    </main>
  );
}
