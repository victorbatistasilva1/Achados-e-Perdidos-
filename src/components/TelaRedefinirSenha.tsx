import { AlertCircle, Check, Circle, Eye, EyeOff } from 'lucide-react';
import { SinalFerroviarioSucesso } from './GrafismosSigap';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  concluirRedefinicaoSenha,
  verificarCodigoRedefinicao,
} from '../services/authService';
import {
  CAMPUS_NOME,
  PORTAL_CAMPUS_URL,
  TAMANHO_MINIMO_SENHA,
} from '../config/instituicao';
import { IndicadorCarregamento } from './Ilustracoes3D';

interface TelaRedefinirSenhaProps {
  resetToken?: string | null;
  aoConcluir: () => void;
  tema?: 'claro' | 'escuro';
}

/**
 * Página dedicada para criar nova senha a partir de link seguro de ativação/recuperação.
 */
export function TelaRedefinirSenha({
  resetToken,
  aoConcluir,
  tema = 'claro',
}: TelaRedefinirSenhaProps) {
  const [validandoLink, setValidandoLink] = useState(true);
  const [emailMascarado, setEmailMascarado] = useState<string>('');
  const [erroLink, setErroLink] = useState<string | null>(null);

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [concluido, setConcluido] = useState(false);
  const salvandoRef = useRef(false);

  const senhaTemMinimo = novaSenha.length >= TAMANHO_MINIMO_SENHA;
  const senhaTemLetraENumero =
    /[A-Za-z]/.test(novaSenha) && /[0-9]/.test(novaSenha);
  const confirmacaoConfere =
    novaSenha.length > 0 && novaSenha === confirmarSenha;

  useEffect(() => {
    let ativo = true;
    setValidandoLink(true);
    setErroLink(null);

    void verificarCodigoRedefinicao({ resetToken })
      .then((res) => {
        if (ativo) {
          setEmailMascarado(res.identificadorMascarado || res.emailMascarado);
          setValidandoLink(false);
        }
      })
      .catch((err) => {
        if (ativo) {
          setErroLink(
            err instanceof Error
              ? err.message
              : 'Link de redefinição inválido ou expirado.'
          );
          setValidandoLink(false);
        }
      });

    return () => {
      ativo = false;
    };
  }, [resetToken]);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (salvandoRef.current) return;
    setErroForm(null);
    salvandoRef.current = true;
    setSalvando(true);

    try {
      await concluirRedefinicaoSenha({
        resetToken,
        novaSenha,
        confirmarSenha,
      });
      setConcluido(true);
    } catch (err) {
      setErroForm(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar a nova senha.'
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  return (
    <main className="login-conteudo">
      <section
        className="login-cartao login-cartao-centralizado"
        aria-labelledby="titulo-redefinir-senha"
      >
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
              className="login-logo-ifrn"
              referrerPolicy="no-referrer"
            />
          </a>
        </div>

        <h1 id="titulo-redefinir-senha" className="login-titulo">
          Definir nova senha
        </h1>

        {validandoLink ? (
          <IndicadorCarregamento mensagem="Validando link de redefinição..." />
        ) : erroLink ? (
          <>
            <div className="alerta-erro" role="alert">
              <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
              <span>{erroLink}</span>
            </div>
            <button type="button" className="btn-primario" onClick={aoConcluir}>
              Voltar para o login
            </button>
          </>
        ) : concluido ? (
          <>
            <div className="alerta-aviso" role="status">
              <SinalFerroviarioSucesso tamanho={20} className="alerta-icone" />
              <span>
                Senha redefinida com sucesso para <strong>{emailMascarado}</strong>.
                Você já pode entrar com a nova senha.
              </span>
            </div>
            <button type="button" className="btn-primario" onClick={aoConcluir}>
              Ir para o login
            </button>
          </>
        ) : (
          <>
            <p className="login-descricao">
              Crie uma nova senha para a conta <strong>{emailMascarado}</strong>.
            </p>

            {erroForm && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroForm}</span>
              </div>
            )}

            <form onSubmit={aoEnviar} noValidate>
              <div className="form-grupo">
                <label htmlFor="reset-nova-senha" className="form-label">
                  Nova senha
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <div className="campo-senha-wrap">
                  <input
                    id="reset-nova-senha"
                    type={mostrarNovaSenha ? 'text' : 'password'}
                    className={`form-input campo-senha-input ${
                      senhaTemMinimo && senhaTemLetraENumero ? 'form-campo-valido' : ''
                    }`.trim()}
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
                <label htmlFor="reset-confirmar-senha" className="form-label">
                  Confirmar nova senha
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <div className="campo-senha-wrap">
                  <input
                    id="reset-confirmar-senha"
                    type={mostrarConfirmarSenha ? 'text' : 'password'}
                    className={`form-input campo-senha-input ${
                      confirmacaoConfere ? 'form-campo-valido' : ''
                    }`.trim()}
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

              <div className="login-acoes-extras">
                <button type="submit" className="btn-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar nova senha'}
                </button>
                <button type="button" className="btn-secundario" onClick={aoConcluir}>
                  Cancelar
                </button>
              </div>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
