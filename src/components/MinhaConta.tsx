import {
  AlertCircle,
  AlertTriangle,
  Check,
  Circle,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  KeyRound,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { SinalFerroviarioSucesso } from './GrafismosSigap';
import {
  SALA_ENTREGA,
  SETORES_SIGLA,
  TAMANHO_MINIMO_SENHA,
} from '../config/instituicao';
import {
  alterarSenhaUsuarioAtual,
  atualizarPerfilUsuarioAtual,
  excluirPropriaConta,
} from '../services/authService';
import type { UsuarioSessao } from '../types/sigap';
import {
  formatarDataBR,
  obterIdentificadorUsuario,
  obterRotuloIdentificador,
  rotuloFuncaoUsuario,
  rotuloPerfil,
} from '../utils/sigapLogic';

interface MinhaContaProps {
  usuario: UsuarioSessao;
  aoNotificar: (msg: string) => void;
  aoAbrirPrivacidade?: () => void;
  aoAbrirTermos?: () => void;
  aoAbrirTitular?: () => void;
  aoExcluirConta?: (mensagem: string) => void;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

/**
 * Página "Minha conta" para visualização de perfil, alteração de senha e exclusão de conta (LGPD).
 */
export function MinhaConta({
  usuario,
  aoNotificar,
  aoAbrirPrivacidade,
  aoAbrirTermos,
  aoAbrirTitular,
  aoExcluirConta,
}: MinhaContaProps) {
  const [nomePerfil, setNomePerfil] = useState(usuario.nome);
  const [funcaoPerfil, setFuncaoPerfil] = useState(usuario.funcao || '');
  const [salvandoPerfil, setSalvandoPerfil] = useState(false);
  const [erroPerfil, setErroPerfil] = useState<string | null>(null);
  const [sucessoPerfil, setSucessoPerfil] = useState<string | null>(null);
  const salvandoPerfilRef = useRef(false);

  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const salvandoRef = useRef(false);

  useEffect(() => {
    setNomePerfil(usuario.nome);
    setFuncaoPerfil(usuario.funcao || '');
  }, [usuario.nome, usuario.funcao]);

  // Estado do fluxo em duas etapas para exclusão da própria conta
  const [modalExclusaoAberto, setModalExclusaoAberto] = useState(false);
  const [etapaExclusao, setEtapaExclusao] = useState<1 | 2>(1);
  const [senhaExclusao, setSenhaExclusao] = useState('');
  const [mostrarSenhaExclusao, setMostrarSenhaExclusao] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);
  const [excluindoConta, setExcluindoConta] = useState(false);
  const [erroExclusao, setErroExclusao] = useState<string | null>(null);
  const excluindoRef = useRef(false);
  const modalExclusaoRef = useRef<HTMLDivElement | null>(null);
  const btnFecharExclusaoRef = useRef<HTMLButtonElement | null>(null);
  const inputSenhaExclusaoRef = useRef<HTMLInputElement | null>(null);

  const senhaTemMinimo = novaSenha.length >= TAMANHO_MINIMO_SENHA;
  const senhaTemLetraENumero =
    /[A-Za-z]/.test(novaSenha) && /[0-9]/.test(novaSenha);
  const confirmacaoConfere =
    novaSenha.length > 0 && novaSenha === confirmarSenha;

  useFocusTrap({
    ativo: modalExclusaoAberto,
    containerRef: modalExclusaoRef,
    aoFechar: () => setModalExclusaoAberto(false),
    podeFechar: !excluindoConta,
    focoInicialRef:
      etapaExclusao === 2 ? inputSenhaExclusaoRef : btnFecharExclusaoRef,
    focoChave: etapaExclusao,
  });

  async function aoSalvarPerfil(evento: FormEvent) {
    evento.preventDefault();
    if (salvandoPerfilRef.current) return;
    setErroPerfil(null);
    setSucessoPerfil(null);
    salvandoPerfilRef.current = true;
    setSalvandoPerfil(true);

    try {
      const atualizada = await atualizarPerfilUsuarioAtual({
        nome: nomePerfil,
        funcao: funcaoPerfil,
      });
      setNomePerfil(atualizada.nome);
      setFuncaoPerfil(atualizada.funcao || '');
      setSucessoPerfil('Nome e função atualizados com sucesso.');
      aoNotificar('Nome e função atualizados com sucesso');
    } catch (err) {
      setErroPerfil(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar seus dados.'
      );
    } finally {
      salvandoPerfilRef.current = false;
      setSalvandoPerfil(false);
    }
  }

  async function aoAlterarSenha(evento: FormEvent) {
    evento.preventDefault();
    if (salvandoRef.current) return;
    setErro(null);
    setSucesso(null);
    salvandoRef.current = true;
    setSalvando(true);

    try {
      await alterarSenhaUsuarioAtual({
        usuario,
        senhaAtual,
        novaSenha,
        confirmarSenha,
      });
      setSenhaAtual('');
      setNovaSenha('');
      setConfirmarSenha('');
      setSucesso('Senha atualizada com sucesso.');
      aoNotificar('Senha alterada com sucesso');
    } catch (err) {
      setErro(
        err instanceof Error ? err.message : 'Não foi possível alterar a senha.'
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  function abrirModalExclusao() {
    setEtapaExclusao(1);
    setSenhaExclusao('');
    setMostrarSenhaExclusao(false);
    setConfirmarExclusao(false);
    setErroExclusao(null);
    setModalExclusaoAberto(true);
  }

  function avancarParaSegundaEtapaExclusao() {
    setErroExclusao(null);
    if (!confirmarExclusao) {
      setErroExclusao(
        'Marque a caixa acima confirmando que você entende que a exclusão é definitiva.'
      );
      return;
    }
    setEtapaExclusao(2);
  }

  async function aoConfirmarExclusaoConta(evento: FormEvent) {
    evento.preventDefault();
    if (excluindoRef.current) return;
    setErroExclusao(null);

    if (!confirmarExclusao) {
      setEtapaExclusao(1);
      setErroExclusao(
        'Confirme na primeira etapa que você entende que a exclusão é definitiva.'
      );
      return;
    }
    if (!senhaExclusao) {
      setErroExclusao('Digite sua senha atual para concluir a exclusão.');
      return;
    }

    excluindoRef.current = true;
    setExcluindoConta(true);
    try {
      const mensagem = await excluirPropriaConta({
        senhaAtual: senhaExclusao,
        confirmarExclusao: true,
      });
      setModalExclusaoAberto(false);
      aoExcluirConta?.(mensagem);
    } catch (err) {
      setErroExclusao(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir sua conta neste momento.'
      );
    } finally {
      excluindoRef.current = false;
      setExcluindoConta(false);
    }
  }

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-minha-conta">
      <div className="secao-cabecalho">
        <div>
          <h1 id="titulo-minha-conta" className="lista-titulo">
            Minha conta
          </h1>
          <p className="secao-subtitulo">
            Dados do seu acesso ao SIGAP, alteração de senha e controle de privacidade.
          </p>
        </div>
      </div>

      <div className="minha-conta-grade">
        <section className="painel-cartao" aria-label="Informações da conta">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <h2 className="painel-titulo">Perfil de acesso</h2>
          </div>

          <div className="conta-resumo-identidade">
            <div className="conta-avatar-monograma" aria-hidden="true">
              {obterIniciais(usuario.nome)}
            </div>
            <div className="conta-resumo-textos">
              <p className="conta-resumo-nome">{usuario.nome}</p>
              <p className="conta-resumo-email">
                {obterIdentificadorUsuario(usuario)}
              </p>
              <span
                className={`tag-perfil ${
                  usuario.perfil === 'superadmin'
                    ? 'tag-perfil-super'
                    : usuario.perfil === 'admin'
                      ? 'tag-perfil-admin'
                      : 'tag-perfil-bolsista'
                }`}
              >
                {usuario.perfil === 'superadmin' ? (
                  <ShieldAlert size={13} aria-hidden="true" />
                ) : usuario.perfil === 'admin' ? (
                  <ShieldCheck size={13} aria-hidden="true" />
                ) : (
                  <GraduationCap size={13} aria-hidden="true" />
                )}
                <span>{rotuloFuncaoUsuario(usuario)}</span>
              </span>
            </div>
          </div>

          <dl className="conta-detalhes">
            <div className="conta-linha">
              <dt>Nome</dt>
              <dd>{usuario.nome}</dd>
            </div>
            <div className="conta-linha">
              <dt>Função</dt>
              <dd>{rotuloFuncaoUsuario(usuario)}</dd>
            </div>
            <div className="conta-linha">
              <dt>{obterRotuloIdentificador(usuario.perfil)}</dt>
              <dd className="celula-mono">
                {obterIdentificadorUsuario(usuario)}
              </dd>
            </div>
            <div className="conta-linha">
              <dt>Perfil de acesso</dt>
              <dd>{rotuloPerfil(usuario.perfil)}</dd>
            </div>
            <div className="conta-linha">
              <dt>Situação do acesso</dt>
              <dd className="tag-status tag-status-ativo">
                <Check size={13} aria-hidden="true" />
                <span>Ativa · acesso regular</span>
              </dd>
            </div>
            <div className="conta-linha">
              <dt>Unidade</dt>
              <dd>
                {SETORES_SIGLA} · {SALA_ENTREGA}
              </dd>
            </div>
            {usuario.perfil === 'bolsista' && (
              <div className="conta-linha">
                <dt>Acesso válido até</dt>
                <dd className="celula-mono">
                  {usuario.acessoValidoAte
                    ? formatarDataBR(usuario.acessoValidoAte)
                    : '—'}
                </dd>
              </div>
            )}
          </dl>

          <form
            onSubmit={aoSalvarPerfil}
            noValidate
            className="conta-editar-perfil-form"
            aria-label="Editar nome e função"
          >
            <h3 className="conta-editar-perfil-titulo">Editar nome e função</h3>

            {erroPerfil && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroPerfil}</span>
              </div>
            )}

            {sucessoPerfil && (
              <div className="alerta-aviso" role="status">
                <SinalFerroviarioSucesso tamanho={20} className="alerta-icone" />
                <span>{sucessoPerfil}</span>
              </div>
            )}

            <div className="form-grupo">
              <label htmlFor="conta-nome-exibicao" className="form-label">
                Nome de exibição
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="conta-nome-exibicao"
                type="text"
                className="form-input"
                maxLength={80}
                value={nomePerfil}
                onChange={(e) => setNomePerfil(e.target.value)}
                placeholder="Seu nome completo"
                required
              />
            </div>

            <div className="form-grupo">
              <label htmlFor="conta-funcao-exibicao" className="form-label">
                Função / cargo
              </label>
              <input
                id="conta-funcao-exibicao"
                type="text"
                className="form-input"
                maxLength={80}
                value={funcaoPerfil}
                onChange={(e) => setFuncaoPerfil(e.target.value)}
                placeholder={`Ex.: ${
                  usuario.perfil === 'superadmin'
                    ? 'Desenvolvedor e Administrador Geral'
                    : usuario.perfil === 'admin'
                      ? 'Servidor(a) da SEAC / COAPAC'
                      : 'Bolsista de apoio acadêmico'
                }`}
              />
            </div>

            <button
              type="submit"
              className="btn-primario btn-com-icone"
              disabled={salvandoPerfil}
            >
              <UserCheck size={16} aria-hidden="true" />
              <span>{salvandoPerfil ? 'Salvando...' : 'Salvar nome e função'}</span>
            </button>
          </form>
        </section>

        <section className="painel-cartao" aria-labelledby="titulo-alterar-senha">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <KeyRound size={18} />
            </span>
            <h2 id="titulo-alterar-senha" className="painel-titulo">
              Alterar senha
            </h2>
          </div>

          {erro && (
            <div className="alerta-erro" role="alert">
              <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
              <span>{erro}</span>
            </div>
          )}

          {sucesso && (
            <div className="alerta-aviso" role="status">
              <SinalFerroviarioSucesso tamanho={20} className="alerta-icone" />
              <span>{sucesso}</span>
            </div>
          )}

          <form onSubmit={aoAlterarSenha} noValidate>
            <div className="form-grupo">
              <label htmlFor="conta-senha-atual" className="form-label">
                Senha atual
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <div className="campo-senha-wrap">
                <input
                  id="conta-senha-atual"
                  type={mostrarSenhaAtual ? 'text' : 'password'}
                  className="form-input campo-senha-input"
                  value={senhaAtual}
                  onChange={(e) => setSenhaAtual(e.target.value)}
                  placeholder="Digite sua senha atual"
                  autoComplete="current-password"
                  required
                />
                <button
                  type="button"
                  className="btn-ver-senha"
                  onClick={() => setMostrarSenhaAtual((v) => !v)}
                  aria-label={mostrarSenhaAtual ? 'Ocultar senha atual' : 'Mostrar senha atual'}
                >
                  {mostrarSenhaAtual ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="form-grupo">
              <label htmlFor="conta-nova-senha" className="form-label">
                Nova senha
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <div className="campo-senha-wrap">
                <input
                  id="conta-nova-senha"
                  type={mostrarNovaSenha ? 'text' : 'password'}
                  className="form-input campo-senha-input"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder={`Mínimo de ${TAMANHO_MINIMO_SENHA} caracteres (letras e números)`}
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="btn-ver-senha"
                  onClick={() => setMostrarNovaSenha((v) => !v)}
                  aria-label={mostrarNovaSenha ? 'Ocultar nova senha' : 'Mostrar nova senha'}
                >
                  {mostrarNovaSenha ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="form-grupo">
              <label htmlFor="conta-confirmar-senha" className="form-label">
                Confirmar nova senha
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <div className="campo-senha-wrap">
                <input
                  id="conta-confirmar-senha"
                  type={mostrarConfirmarSenha ? 'text' : 'password'}
                  className="form-input campo-senha-input"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="btn-ver-senha"
                  onClick={() => setMostrarConfirmarSenha((v) => !v)}
                  aria-label={
                    mostrarConfirmarSenha
                      ? 'Ocultar confirmação de senha'
                      : 'Mostrar confirmação de senha'
                  }
                >
                  {mostrarConfirmarSenha ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <ul className="senha-requisitos-lista" aria-label="Requisitos da nova senha">
              <li className={`senha-req-item ${senhaTemMinimo ? 'senha-req-ok' : ''}`}>
                {senhaTemMinimo ? (
                  <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Circle size={8} aria-hidden="true" />
                )}
                <span>Mínimo de {TAMANHO_MINIMO_SENHA} caracteres</span>
              </li>
              <li className={`senha-req-item ${senhaTemLetraENumero ? 'senha-req-ok' : ''}`}>
                {senhaTemLetraENumero ? (
                  <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Circle size={8} aria-hidden="true" />
                )}
                <span>Combinação de letras e números</span>
              </li>
              <li className={`senha-req-item ${confirmacaoConfere ? 'senha-req-ok' : ''}`}>
                {confirmacaoConfere ? (
                  <Check size={13} strokeWidth={2.6} aria-hidden="true" />
                ) : (
                  <Circle size={8} aria-hidden="true" />
                )}
                <span>Confirmação igual à nova senha</span>
              </li>
            </ul>

            <button
              type="submit"
              className="btn-primario btn-com-icone"
              disabled={salvando}
            >
              <KeyRound size={16} aria-hidden="true" />
              <span>{salvando ? 'Atualizando...' : 'Atualizar senha'}</span>
            </button>
          </form>
        </section>
      </div>

      <section
        className="painel-cartao conta-exclusao-cartao"
        aria-labelledby="titulo-privacidade-exclusao"
      >
        <div className="painel-titulo-linha">
          <span className="painel-titulo-icone" aria-hidden="true">
            <Trash2 size={18} />
          </span>
          <div>
            <h2 id="titulo-privacidade-exclusao" className="painel-titulo">
              Privacidade e exclusão da conta (LGPD)
            </h2>
            <p className="painel-subtitulo-form">
              Consulte nossos documentos legais, envie pedidos como titular ou encerre sua própria conta.
            </p>
          </div>
        </div>

        <p className="sobre-texto">
          Se você não quiser mais usar o SIGAP, pode apagar sua conta aqui em duas etapas.
          Seus dados de cadastro, senha e sessões serão removidos no servidor, sem alterar
          contas de outros usuários. Os objetos perdidos e fotos do campus continuam no
          catálogo com seu nome trocado por <em>“Usuário removido (LGPD)”</em>.
        </p>

        <div className="legal-acoes-bloco">
          {aoAbrirPrivacidade && (
            <a
              href="/privacidade"
              className="btn-secundario"
              onClick={(e) => {
                e.preventDefault();
                aoAbrirPrivacidade();
              }}
            >
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Política de Privacidade</span>
            </a>
          )}
          {aoAbrirTermos && (
            <a
              href="/termos"
              className="btn-secundario"
              onClick={(e) => {
                e.preventDefault();
                aoAbrirTermos();
              }}
            >
              <FileText size={16} aria-hidden="true" />
              <span>Termos de Uso</span>
            </a>
          )}
          {aoAbrirTitular && (
            <a
              href="/titular"
              className="btn-secundario"
              onClick={(e) => {
                e.preventDefault();
                aoAbrirTitular();
              }}
            >
              <Mail size={16} aria-hidden="true" />
              <span>Canal do Titular (LGPD)</span>
            </a>
          )}
          <button
            type="button"
            className="btn-perigo"
            onClick={abrirModalExclusao}
            data-testid="btn-abrir-exclusao-conta"
          >
            <Trash2 size={16} aria-hidden="true" />
            <span>Excluir minha conta</span>
          </button>
        </div>
      </section>

      {modalExclusaoAberto &&
        createPortal(
          <div
            className="modal-fundo"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget && !excluindoConta) {
                setModalExclusaoAberto(false);
              }
            }}
          >
            <div
              ref={modalExclusaoRef}
              className="modal-cartao"
              role="alertdialog"
              aria-modal="true"
              aria-labelledby="titulo-modal-excluir-conta"
              aria-describedby="desc-modal-excluir-conta"
            >
              <div className="modal-cabecalho">
                <div>
                  <span className="exclusao-etapa-indicador">
                    Etapa {etapaExclusao} de 2
                  </span>
                  <h3 id="titulo-modal-excluir-conta" className="modal-titulo">
                    {etapaExclusao === 1
                      ? 'Confirmar exclusão da conta'
                      : 'Digite sua senha para excluir'}
                  </h3>
                  <p id="desc-modal-excluir-conta" className="modal-subtitulo">
                    {etapaExclusao === 1
                      ? 'Veja o que vai acontecer antes de seguir para a confirmação final.'
                      : 'Esta é a última etapa. Ao confirmar, sua conta será apagada imediatamente no servidor.'}
                  </p>
                </div>
                <button
                  ref={btnFecharExclusaoRef}
                  type="button"
                  className="tutorial-btn-fechar"
                  onClick={() => setModalExclusaoAberto(false)}
                  disabled={excluindoConta}
                  aria-label="Cancelar exclusão da conta"
                >
                  <X size={17} aria-hidden="true" />
                </button>
              </div>

              {erroExclusao && (
                <div
                  className="alerta-erro"
                  role="alert"
                  data-testid="alerta-erro-excluir-conta"
                >
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>{erroExclusao}</span>
                </div>
              )}

              {etapaExclusao === 1 ? (
                <div>
                  <div className="alerta-atencao" role="note">
                    <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
                    <div>
                      <strong>O que será removido e o que será mantido:</strong>
                      <ul className="legal-lista-pontos">
                        <li>
                          Seu cadastro pessoal (nome, CPF/matrícula/e-mail, senha e
                          sessões ativas) será excluído definitivamente.
                        </li>
                        <li>
                          Os objetos perdidos e fotos cadastrados para o campus ficam
                          preservados com o operador anonimizado.
                        </li>
                        <li>
                          Caso você seja o único Administrador Geral ativo, a exclusão é
                          bloqueada para não travar o sistema do campus.
                        </li>
                      </ul>
                    </div>
                  </div>

                  <label
                    className="checkbox-termos-wrap"
                    htmlFor="confirmar-exclusao-conta"
                  >
                    <input
                      id="confirmar-exclusao-conta"
                      type="checkbox"
                      checked={confirmarExclusao}
                      onChange={(e) => setConfirmarExclusao(e.target.checked)}
                      data-testid="checkbox-confirmar-exclusao"
                    />
                    <span>
                      Entendo que a exclusão da minha conta é definitiva e não pode ser
                      desfeita.
                    </span>
                  </label>

                  <div className="modal-acoes">
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() => setModalExclusaoAberto(false)}
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      className="btn-perigo"
                      onClick={avancarParaSegundaEtapaExclusao}
                      data-testid="btn-avancar-exclusao-conta"
                    >
                      <span>Continuar para etapa 2</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={aoConfirmarExclusaoConta} noValidate>
                  <div className="form-grupo">
                    <label htmlFor="excluir-conta-senha" className="form-label">
                      Sua senha atual
                      <span className="form-obrigatorio" aria-hidden="true">*</span>
                    </label>
                    <div className="campo-senha-wrap">
                      <input
                        ref={inputSenhaExclusaoRef}
                        id="excluir-conta-senha"
                        type={mostrarSenhaExclusao ? 'text' : 'password'}
                        className="form-input campo-senha-input"
                        value={senhaExclusao}
                        onChange={(e) => setSenhaExclusao(e.target.value)}
                        placeholder="Digite sua senha atual para confirmar"
                        autoComplete="current-password"
                        required
                      />
                      <button
                        type="button"
                        className="btn-ver-senha"
                        onClick={() => setMostrarSenhaExclusao((v) => !v)}
                        aria-label={
                          mostrarSenhaExclusao ? 'Ocultar senha' : 'Mostrar senha'
                        }
                      >
                        {mostrarSenhaExclusao ? (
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
                      onClick={() => {
                        setErroExclusao(null);
                        setEtapaExclusao(1);
                      }}
                      disabled={excluindoConta}
                    >
                      Voltar
                    </button>
                    <button
                      type="submit"
                      className="btn-perigo"
                      disabled={excluindoConta}
                      data-testid="btn-confirmar-exclusao-conta"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                      <span>
                        {excluindoConta
                          ? 'Excluindo conta...'
                          : 'Confirmar exclusão definitiva'}
                      </span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>,
          document.body
        )}
    </main>
  );
}
