import {
  AlertCircle,
  Compass,
  Eye,
  EyeOff,
  FolderKanban,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  Tag,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CAMPUS_NOME,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import {
  configurarSuperAdminInicial,
  consultarStatusBootstrap,
  entrarComEmailSenha,
  solicitarPrimeiroAcesso,
  solicitarRecuperacaoSenha,
  type ResultadoAuth,
} from '../services/authService';
import {
  formatarCpf,
  sanitizarTexto,
  validarCpf,
  validarEmail,
  validarForcaSenha,
  validarIdentificadorLogin,
} from '../utils/sigapLogic';
import { baixarGuiaIdentidadeVisualPdf } from '../utils/exportLogoSigap';
import { ComposicaoFachadasCampus, GrafismoPlantaFerroviaria } from './FachadasCampus';
import { SinalFerroviarioSucesso } from './GrafismosSigap';
import { IlustracaoLogin3D, IndicadorCarregamento } from './Ilustracoes3D';

interface TelaLoginProps {
  aoAutenticar: (resultado: ResultadoAuth) => void;
  mensagemBloqueio?: string | null;
  tema?: 'claro' | 'escuro';
  aoAbrirSobre?: () => void;
  aoAbrirAcervo?: () => void;
  aoAbrirPrivacidade?: () => void;
  aoAbrirTermos?: () => void;
  aoAbrirTitular?: () => void;
}

type ModoTelaLogin = 'entrar' | 'cadastro' | 'recuperar';

/**
 * Tela de login e configuração inicial do SIGAP com autenticação verificada no servidor.
 */
export function TelaLogin({
  aoAutenticar,
  mensagemBloqueio,
  tema = 'claro',
  aoAbrirSobre,
  aoAbrirAcervo,
  aoAbrirPrivacidade,
  aoAbrirTermos,
  aoAbrirTitular,
}: TelaLoginProps) {
  const [verificandoBootstrap, setVerificandoBootstrap] = useState(true);
  const [precisaBootstrap, setPrecisaBootstrap] = useState(false);

  const [modo, setModo] = useState<ModoTelaLogin>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [identificador, setIdentificador] = useState('');
  const [cpfCadastro, setCpfCadastro] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmarSenhaBootstrap, setConfirmarSenhaBootstrap] = useState('');
  const [aceitouTermos, setAceitouTermos] = useState(false);
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(mensagemBloqueio || null);
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);
  const submetendoRef = useRef(false);

  useEffect(() => {
    setErro(mensagemBloqueio || null);
  }, [mensagemBloqueio]);

  useEffect(() => {
    let ativo = true;
    void consultarStatusBootstrap()
      .then((res) => {
        if (ativo) {
          setPrecisaBootstrap(res.precisaBootstrap);
          setVerificandoBootstrap(false);
        }
      })
      .catch((err) => {
        if (ativo) {
          setVerificandoBootstrap(false);
          if (!mensagemBloqueio && err instanceof Error && err.message) {
            setErro(err.message);
          }
        }
      });
    return () => {
      ativo = false;
    };
  }, [mensagemBloqueio]);

  const erroExibido = erro;

  function trocarModo(novoModo: ModoTelaLogin) {
    setModo(novoModo);
    setErro(null);
    setAvisoSucesso(null);
    setAceitouTermos(false);
  }

  async function executarBootstrap(evento: FormEvent) {
    evento.preventDefault();
    if (submetendoRef.current) return;
    setErro(null);
    setAvisoSucesso(null);

    const nomeLimpo = sanitizarTexto(nome, 80);
    if (!nomeLimpo) {
      setErro('Informe o nome completo do Administrador Geral.');
      return;
    }

    const emailCheck = validarEmail(email);
    if (!emailCheck.valido) {
      setErro(emailCheck.erro || 'E-mail inválido.');
      return;
    }

    const forca = validarForcaSenha(senha);
    if (!forca.valido) {
      setErro(forca.erro || 'Senha inválida.');
      return;
    }

    if (senha !== confirmarSenhaBootstrap) {
      setErro('A confirmação da senha não confere.');
      return;
    }

    submetendoRef.current = true;
    setCarregando(true);
    try {
      const resultado = await configurarSuperAdminInicial({
        nome: nomeLimpo,
        email: emailCheck.emailNormalizado,
        senha,
      });
      setPrecisaBootstrap(false);
      aoAutenticar(resultado);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível concluir a configuração inicial.'
      );
    } finally {
      submetendoRef.current = false;
      setCarregando(false);
    }
  }

  async function executarLogin() {
    if (submetendoRef.current) return;
    setErro(null);
    setAvisoSucesso(null);

    if (modo === 'cadastro') {
      if (!sanitizarTexto(nome, 80)) {
        setErro('Informe seu nome completo para solicitar acesso.');
        return;
      }
      const cpfCheck = validarCpf(cpfCadastro);
      if (!cpfCheck.valido) {
        setErro(cpfCheck.erro || 'Informe um CPF válido com 11 dígitos.');
        return;
      }
      const forca = validarForcaSenha(senha);
      if (!forca.valido) {
        setErro(forca.erro || 'Senha inválida.');
        return;
      }
      if (!aceitouTermos) {
        setErro(
          'É necessário ler e concordar com os Termos de Uso e a Política de Privacidade para solicitar acesso.'
        );
        return;
      }

      submetendoRef.current = true;
      setCarregando(true);
      try {
        const res = await solicitarPrimeiroAcesso({
          nome,
          cpf: cpfCheck.cpfFormatado,
          senha,
          aceitouTermos: true,
        });
        setSenha('');
        setIdentificador(cpfCheck.cpfFormatado);
        setCpfCadastro('');
        setAceitouTermos(false);
        setAvisoSucesso(res.mensagem);
        setModo('entrar');
      } catch (err) {
        setErro(err instanceof Error ? err.message : 'Falha ao enviar solicitação.');
      } finally {
        submetendoRef.current = false;
        setCarregando(false);
      }
      return;
    }

    const identCheck = validarIdentificadorLogin(identificador);
    if (!identCheck.valido) {
      setErro(identCheck.erro || 'Usuário inválido.');
      return;
    }
    if (!senha) {
      setErro('Informe sua senha.');
      return;
    }

    submetendoRef.current = true;
    setCarregando(true);
    try {
      const resultado = await entrarComEmailSenha({
        identificador: identCheck.identificadorNormalizado,
        senha,
      });
      aoAutenticar(resultado);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao entrar no sistema.');
    } finally {
      submetendoRef.current = false;
      setCarregando(false);
    }
  }

  async function executarRecuperacao(evento: FormEvent) {
    evento.preventDefault();
    if (submetendoRef.current) return;
    setErro(null);
    setAvisoSucesso(null);

    const check = validarIdentificadorLogin(identificador);
    if (!check.valido) {
      setErro(check.erro || 'Informe seu e-mail, matrícula ou CPF válido.');
      return;
    }

    submetendoRef.current = true;
    setCarregando(true);
    try {
      const msg = await solicitarRecuperacaoSenha(check.identificadorNormalizado);
      setAvisoSucesso(msg);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a solicitação.'
      );
    } finally {
      submetendoRef.current = false;
      setCarregando(false);
    }
  }

  function aoEnviarFormulario(evento: FormEvent) {
    evento.preventDefault();
    if (modo === 'recuperar') {
      void executarRecuperacao(evento);
      return;
    }
    void executarLogin();
  }

  return (
    <main className="login-conteudo">
      <div className="login-palco">
        <aside className="login-vitrine" aria-label="Apresentação do SIGAP">
          <GrafismoPlantaFerroviaria className="grafismo-planta-vitrine" />
          <div className="login-vitrine-conteudo">
            <p className="login-vitrine-kicker">
              <MapPin size={14} aria-hidden="true" />
              <span>
                {SETORES_SIGLA} · {SALA_ENTREGA}
              </span>
            </p>
            <p className="login-vitrine-conceito">Entre Trilhos e Memórias</p>
            <h1 className="login-vitrine-titulo">
              Gestão organizada de objetos encontrados no campus
            </h1>
            <p className="login-vitrine-texto">
              Controle completo dos pertences entregues na {SETORES_COMPLETOS} do{' '}
              {CAMPUS_NOME}, unindo a memória ferroviária das Rocas à agilidade na
              identificação e devolução.
            </p>
          </div>

          <ComposicaoFachadasCampus className="login-fachadas-campus" />

          <div className="login-vitrine-ilustracao">
            <IlustracaoLogin3D />
          </div>

          <ul className="login-vitrine-pilares">
            <li>
              <strong>
                <Tag size={14} aria-hidden="true" />
                <span>Identificação</span>
              </strong>
              <span>Etiqueta automática SIG-XXXX para cada item.</span>
            </li>
            <li>
              <strong>
                <Compass size={14} aria-hidden="true" />
                <span>Localização</span>
              </strong>
              <span>Registro do local, sala e turno do achado.</span>
            </li>
            <li>
              <strong>
                <FolderKanban size={14} aria-hidden="true" />
                <span>Organização</span>
              </strong>
              <span>Filtros, fotografias e relatórios multiformato.</span>
            </li>
            <li>
              <strong>
                <PackageCheck size={14} aria-hidden="true" />
                <span>Recuperação</span>
              </strong>
              <span>Conferência de matrícula na Sala D3.</span>
            </li>
          </ul>
        </aside>

        <section className="login-cartao" aria-labelledby="titulo-login">
          <div className="login-marca-ifrn">
            <a
              href={PORTAL_CAMPUS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link-logo-campus"
              aria-label={`Abrir site oficial do ${CAMPUS_NOME}`}
              title={`Abrir site oficial do ${CAMPUS_NOME}`}
            >
              <img
                src={
                  tema === 'escuro'
                    ? '/assets/logos/logo-campus-negativa.png'
                    : '/assets/logos/logo-campus-color.png'
                }
                alt={CAMPUS_NOME}
                width={970}
                height={255}
                decoding="async"
                fetchPriority="high"
                className="login-logo-ifrn"
                referrerPolicy="no-referrer"
              />
            </a>
          </div>

          {verificandoBootstrap ? (
            <IndicadorCarregamento mensagem="Verificando configuração do sistema..." />
          ) : precisaBootstrap ? (
            <>
              <h2 id="titulo-login" className="login-titulo">
                Configuração inicial do SIGAP
              </h2>
              <p className="login-descricao">
                Nenhum Administrador Geral foi configurado ainda. Defina o primeiro
                administrador para habilitar o acesso e gerenciar bolsistas da SEAC e
                COAPAC.
              </p>

              <div className="alerta-aviso" role="status">
                <ShieldCheck className="alerta-icone" size={17} aria-hidden="true" />
                <span>
                  Esta etapa ocorre uma única vez no primeiro uso do servidor.
                </span>
              </div>

              {erroExibido && (
                <div className="alerta-erro" role="alert" data-testid="alerta-erro-login">
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>{erroExibido}</span>
                </div>
              )}

              <form onSubmit={executarBootstrap} noValidate data-testid="form-bootstrap-superadmin">
                <div className="form-grupo">
                  <label htmlFor="bootstrap-nome" className="form-label">
                    Nome completo
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="bootstrap-nome"
                    type="text"
                    className="form-input"
                    maxLength={80}
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Erick Santana"
                    autoComplete="name"
                    required
                  />
                </div>

                <div className="form-grupo">
                  <label htmlFor="bootstrap-email" className="form-label">
                    E-mail do Administrador Geral
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="bootstrap-email"
                    type="email"
                    className="form-input"
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@ifrn.edu.br"
                    autoComplete="email"
                    required
                  />
                </div>

                <div className="form-grupo">
                  <label htmlFor="bootstrap-senha" className="form-label">
                    Senha de acesso
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <div className="campo-senha-wrap">
                    <input
                      id="bootstrap-senha"
                      type={mostrarSenha ? 'text' : 'password'}
                      className="form-input campo-senha-input"
                      value={senha}
                      onChange={(e) => setSenha(e.target.value)}
                      placeholder="Mínimo 8 caracteres (letras e números)"
                      autoComplete="new-password"
                      required
                    />
                    <button
                      type="button"
                      className="btn-ver-senha"
                      onClick={() => setMostrarSenha((v) => !v)}
                      aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                    >
                      {mostrarSenha ? (
                        <EyeOff size={16} aria-hidden="true" />
                      ) : (
                        <Eye size={16} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="form-grupo">
                  <label htmlFor="bootstrap-confirmar" className="form-label">
                    Confirmar senha
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="bootstrap-confirmar"
                    type={mostrarSenha ? 'text' : 'password'}
                    className="form-input"
                    value={confirmarSenhaBootstrap}
                    onChange={(e) => setConfirmarSenhaBootstrap(e.target.value)}
                    placeholder="Repita a senha"
                    autoComplete="new-password"
                    required
                  />
                </div>

                <button type="submit" className="btn-primario" disabled={carregando}>
                  {carregando
                    ? 'Configurando...'
                    : 'Definir Administrador Geral e entrar'}
                </button>
              </form>
            </>
          ) : (
            <>
              <h2 id="titulo-login" className="login-titulo">
                {modo === 'recuperar'
                  ? 'Recuperar senha'
                  : modo === 'cadastro'
                    ? 'Solicitar acesso ao SIGAP'
                    : 'Acesso ao SIGAP'}
              </h2>
              <p className="login-descricao">
                {modo === 'recuperar'
                  ? 'Informe seu usuário (e-mail do Administrador Geral, matrícula ou CPF) para solicitar redefinição de senha.'
                  : modo === 'cadastro'
                    ? 'Envie sua solicitação de acesso como bolsista informando seu CPF. A liberação e validade serão definidas por um administrador.'
                    : 'Entre com e-mail (Admin Geral), matrícula de servidor (Administrador) ou CPF (Bolsista) e sua senha.'}
              </p>

              {modo !== 'recuperar' && (
                <div className="login-abas" role="tablist" aria-label="Tipo de acesso">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modo === 'entrar'}
                    className={`login-aba ${modo === 'entrar' ? 'login-aba-ativa' : ''}`}
                    onClick={() => trocarModo('entrar')}
                  >
                    Entrar
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modo === 'cadastro'}
                    className={`login-aba ${modo === 'cadastro' ? 'login-aba-ativa' : ''}`}
                    onClick={() => trocarModo('cadastro')}
                  >
                    Solicitar acesso
                  </button>
                </div>
              )}

              {erroExibido && (
                <div className="alerta-erro" role="alert" data-testid="alerta-erro-login">
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>{erroExibido}</span>
                </div>
              )}

              {avisoSucesso && (
                <div
                  className="alerta-aviso"
                  role="status"
                  data-testid="alerta-sucesso-recuperacao"
                >
                  <SinalFerroviarioSucesso tamanho={20} className="alerta-icone" />
                  <span>{avisoSucesso}</span>
                </div>
              )}

              <form onSubmit={aoEnviarFormulario} noValidate>
                {modo === 'cadastro' ? (
                  <>
                    <div className="form-grupo">
                      <label htmlFor="login-nome" className="form-label">
                        Nome completo
                        <span className="form-obrigatorio" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="login-nome"
                        type="text"
                        className="form-input"
                        maxLength={80}
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                        placeholder="Ex.: Ana Paula Oliveira"
                        autoComplete="name"
                        required
                      />
                    </div>

                    <div className="form-grupo">
                      <label htmlFor="login-cpf" className="form-label">
                        CPF (usuário de acesso)
                        <span className="form-obrigatorio" aria-hidden="true">*</span>
                      </label>
                      <input
                        id="login-cpf"
                        type="text"
                        inputMode="numeric"
                        className="form-input"
                        maxLength={14}
                        value={cpfCadastro}
                        onChange={(e) => setCpfCadastro(formatarCpf(e.target.value))}
                        placeholder="000.000.000-00"
                        autoComplete="off"
                        required
                      />
                    </div>
                  </>
                ) : (
                  <div className="form-grupo">
                    <label htmlFor="login-usuario" className="form-label">
                      Usuário
                      <span className="form-obrigatorio" aria-hidden="true">*</span>
                    </label>
                    <input
                      id="login-usuario"
                      type="text"
                      className="form-input"
                      maxLength={160}
                      value={identificador}
                      onChange={(e) => setIdentificador(e.target.value)}
                      placeholder="E-mail (Admin Geral), matrícula (Admin) ou CPF (Bolsista)"
                      autoComplete="username"
                      required
                    />
                  </div>
                )}

                {modo !== 'recuperar' && (
                  <div className="form-grupo">
                    <div className="login-senha-topo">
                      <label htmlFor="login-senha" className="form-label">
                        Senha
                        <span className="form-obrigatorio" aria-hidden="true">*</span>
                      </label>
                      {modo === 'entrar' && (
                        <button
                          type="button"
                          className="btn-link-inline"
                          onClick={() => trocarModo('recuperar')}
                        >
                          Esqueci minha senha
                        </button>
                      )}
                    </div>
                    <div className="campo-senha-wrap">
                      <input
                        id="login-senha"
                        type={mostrarSenha ? 'text' : 'password'}
                        className="form-input campo-senha-input"
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                        placeholder={
                          modo === 'cadastro'
                            ? 'Mínimo 8 caracteres (letras e números)'
                            : 'Digite sua senha'
                        }
                        autoComplete={
                          modo === 'cadastro' ? 'new-password' : 'current-password'
                        }
                        required
                      />
                      <button
                        type="button"
                        className="btn-ver-senha"
                        onClick={() => setMostrarSenha((v) => !v)}
                        aria-label={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                      >
                        {mostrarSenha ? (
                          <EyeOff size={16} aria-hidden="true" />
                        ) : (
                          <Eye size={16} aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {modo === 'cadastro' && (
                  <label className="checkbox-termos-wrap" htmlFor="login-aceite-termos">
                    <input
                      id="login-aceite-termos"
                      type="checkbox"
                      checked={aceitouTermos}
                      onChange={(e) => setAceitouTermos(e.target.checked)}
                      required
                      data-testid="checkbox-aceite-termos"
                    />
                    <span>
                      Li e concordo com os{' '}
                      {aoAbrirTermos ? (
                        <a
                          href="/termos"
                          className="btn-link-inline"
                          onClick={(e) => {
                            e.preventDefault();
                            aoAbrirTermos();
                          }}
                        >
                          Termos de Uso
                        </a>
                      ) : (
                        <strong>Termos de Uso</strong>
                      )}{' '}
                      e com a{' '}
                      {aoAbrirPrivacidade ? (
                        <a
                          href="/privacidade"
                          className="btn-link-inline"
                          onClick={(e) => {
                            e.preventDefault();
                            aoAbrirPrivacidade();
                          }}
                        >
                          Política de Privacidade
                        </a>
                      ) : (
                        <strong>Política de Privacidade</strong>
                      )}{' '}
                      do SIGAP.
                    </span>
                  </label>
                )}

                <button type="submit" className="btn-primario" disabled={carregando}>
                  {carregando
                    ? 'Processando...'
                    : modo === 'recuperar'
                      ? 'Enviar solicitação'
                      : modo === 'cadastro'
                        ? 'Enviar solicitação de acesso'
                        : 'Entrar no SIGAP'}
                </button>
              </form>

              {modo === 'recuperar' && (
                <div className="login-acoes-extras login-acoes-topo">
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => trocarModo('entrar')}
                  >
                    Voltar para o login
                  </button>
                </div>
              )}
            </>
          )}

          {aoAbrirAcervo && (
            <div className="login-atalho-estudante">
              <p>Perdeu algo no campus? Não precisa de senha para consultar.</p>
              <a
                href="/acervo"
                className="btn-secundario btn-com-icone"
                onClick={(e) => {
                  e.preventDefault();
                  aoAbrirAcervo();
                }}
                data-testid="login-link-acervo"
              >
                <Search size={15} aria-hidden="true" />
                <span>Ver acervo público (/acervo)</span>
              </a>
            </div>
          )}

          {(aoAbrirSobre || aoAbrirPrivacidade || aoAbrirTermos || aoAbrirTitular) && (
            <div className="login-rodape-link">
              <div className="login-rodape-links-legais">
                {aoAbrirSobre && (
                  <a
                    href="/sobre"
                    className="btn-link-inline"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirSobre();
                    }}
                  >
                    Sobre o SIGAP
                  </a>
                )}
                <button
                  type="button"
                  className="btn-link-inline"
                  onClick={() => {
                    void baixarGuiaIdentidadeVisualPdf();
                  }}
                  data-testid="login-btn-guia-visual-pdf"
                >
                  Guia Visual (PDF)
                </button>
                {aoAbrirPrivacidade && (
                  <a
                    href="/privacidade"
                    className="btn-link-inline"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirPrivacidade();
                    }}
                    data-testid="login-link-privacidade"
                  >
                    Política de Privacidade
                  </a>
                )}
                {aoAbrirTermos && (
                  <a
                    href="/termos"
                    className="btn-link-inline"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirTermos();
                    }}
                    data-testid="login-link-termos"
                  >
                    Termos de Uso
                  </a>
                )}
                {aoAbrirTitular && (
                  <a
                    href="/titular"
                    className="btn-link-inline"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirTitular();
                    }}
                    data-testid="login-link-titular"
                  >
                    Canal do Titular (LGPD)
                  </a>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
