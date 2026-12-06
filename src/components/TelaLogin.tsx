import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Eye,
  EyeOff,
  FolderKanban,
  MapPin,
  PackageCheck,
  Tag,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CAMPUS_NOME,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import {
  entrarComEmailSenha,
  solicitarRecuperacaoSenha,
  type ResultadoAuth,
} from '../services/authService';
import { sanitizarTexto, validarEmail } from '../utils/sigapLogic';
import { ComposicaoFachadasCampus } from './FachadasCampus';
import {
  IlustracaoLogin3D,
  MarcaGeometricaIFRN,
} from './Ilustracoes3D';

interface TelaLoginProps {
  aoAutenticar: (resultado: ResultadoAuth) => void;
  mensagemBloqueio?: string | null;
  tema?: 'claro' | 'escuro';
  aoAbrirSobre?: () => void;
}

type ModoTelaLogin = 'entrar' | 'cadastro' | 'recuperar';

/**
 * Tela de login aberta a qualquer domínio de e-mail válido,
 * com suporte a E-mail/Senha, Primeiro Acesso e Recuperação de Senha.
 */
export function TelaLogin({
  aoAutenticar,
  mensagemBloqueio,
  tema = 'claro',
  aoAbrirSobre,
}: TelaLoginProps) {
  const [modo, setModo] = useState<ModoTelaLogin>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(mensagemBloqueio || null);
  const [avisoSucesso, setAvisoSucesso] = useState<string | null>(null);

  const erroExibido = erro || mensagemBloqueio || null;

  function trocarModo(novoModo: ModoTelaLogin) {
    setModo(novoModo);
    setErro(null);
    setAvisoSucesso(null);
  }

  async function executarLogin() {
    setErro(null);
    setAvisoSucesso(null);

    const check = validarEmail(email);
    if (!check.valido) {
      setErro(check.erro || 'E-mail inválido.');
      return;
    }

    if (!senha || senha.length < 6) {
      setErro('Informe uma senha com pelo menos 6 caracteres.');
      return;
    }

    if (modo === 'cadastro' && !sanitizarTexto(nome, 80)) {
      setErro('Informe seu nome completo para criar a conta.');
      return;
    }

    setCarregando(true);
    try {
      const resultado = await entrarComEmailSenha({
        email: check.emailNormalizado,
        senha,
        nome,
        modoCadastro: modo === 'cadastro',
      });
      aoAutenticar(resultado);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Falha ao entrar no sistema.');
    } finally {
      setCarregando(false);
    }
  }

  async function executarRecuperacao(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setAvisoSucesso(null);

    const check = validarEmail(email);
    if (!check.valido) {
      setErro(check.erro || 'Digite um endereço de e-mail válido.');
      return;
    }

    setCarregando(true);
    try {
      const msg = await solicitarRecuperacaoSenha(check.emailNormalizado);
      setAvisoSucesso(msg);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível processar a solicitação.'
      );
    } finally {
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
          <MarcaGeometricaIFRN className="cabecalho-ifrn-geometria" />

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
                className="login-logo-ifrn"
                referrerPolicy="no-referrer"
              />
            </a>
          </div>

          <h2 id="titulo-login" className="login-titulo">
            {modo === 'recuperar'
              ? 'Recuperar senha'
              : modo === 'cadastro'
                ? 'Criar conta no SIGAP'
                : 'Acesso ao SIGAP'}
          </h2>
          <p className="login-descricao">
            {modo === 'recuperar'
              ? 'Informe seu e-mail cadastrado para receber instruções de redefinição de senha.'
              : 'Entre com qualquer e-mail válido e sua senha para gerenciar achados e perdidos na sala D3.'}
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
                Primeiro acesso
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
              <CheckCircle2 className="alerta-icone" size={17} aria-hidden="true" />
              <span>{avisoSucesso}</span>
            </div>
          )}

          <form onSubmit={aoEnviarFormulario} noValidate>
            {modo === 'cadastro' && (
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
            )}

            <div className="form-grupo">
              <label htmlFor="login-email" className="form-label">
                E-mail
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                className="form-input"
                maxLength={160}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seuemail@exemplo.com"
                autoComplete="email"
                required
              />
            </div>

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
                    placeholder="Mínimo de 6 caracteres"
                    autoComplete={modo === 'cadastro' ? 'new-password' : 'current-password'}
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

            <button type="submit" className="btn-primario" disabled={carregando}>
              {carregando
                ? 'Processando...'
                : modo === 'recuperar'
                  ? 'Enviar solicitação'
                  : modo === 'cadastro'
                    ? 'Criar conta'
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

          {aoAbrirSobre && (
            <div className="login-rodape-link">
              <button
                type="button"
                className="btn-link-inline"
                onClick={aoAbrirSobre}
              >
                Saiba mais sobre o projeto SIGAP
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
