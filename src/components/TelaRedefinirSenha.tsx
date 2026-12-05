import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import {
  concluirRedefinicaoSenha,
  verificarCodigoRedefinicao,
} from '../services/authService';
import { IndicadorCarregamento } from './Ilustracoes3D';

interface TelaRedefinirSenhaProps {
  resetToken?: string | null;
  aoConcluir: () => void;
  tema?: 'claro' | 'escuro';
}

/**
 * Página dedicada para criar nova senha a partir de link de recuperação.
 */
export function TelaRedefinirSenha({
  resetToken,
  aoConcluir,
  tema = 'claro',
}: TelaRedefinirSenhaProps) {
  const [validandoLink, setValidandoLink] = useState(true);
  const [emailAlvo, setEmailAlvo] = useState<string>('');
  const [erroLink, setErroLink] = useState<string | null>(null);

  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [concluido, setConcluido] = useState(false);

  useEffect(() => {
    let ativo = true;
    setValidandoLink(true);
    setErroLink(null);

    void verificarCodigoRedefinicao({ resetToken })
      .then((res) => {
        if (ativo) {
          setEmailAlvo(res.email);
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
    setErroForm(null);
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
          <img
            src={
              tema === 'escuro'
                ? '/assets/logos/logo-campus-negativa.png'
                : '/assets/logos/logo-campus-color.png'
            }
            alt="IFRN Campus Natal - Centro Histórico"
            className="login-logo-ifrn"
            referrerPolicy="no-referrer"
          />
        </div>

        <h2 id="titulo-redefinir-senha" className="login-titulo">
          Definir nova senha
        </h2>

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
              <CheckCircle2 className="alerta-icone" size={17} aria-hidden="true" />
              <span>
                Senha redefinida com sucesso para <strong>{emailAlvo}</strong>. Você já pode entrar com a nova senha.
              </span>
            </div>
            <button type="button" className="btn-primario" onClick={aoConcluir}>
              Ir para o login
            </button>
          </>
        ) : (
          <>
            <p className="login-descricao">
              Crie uma nova senha para a conta <strong>{emailAlvo}</strong>.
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
                </label>
                <input
                  id="reset-nova-senha"
                  type="password"
                  className="form-input"
                  value={novaSenha}
                  onChange={(e) => setNovaSenha(e.target.value)}
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                  required
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="reset-confirmar-senha" className="form-label">
                  Confirmar nova senha
                </label>
                <input
                  id="reset-confirmar-senha"
                  type="password"
                  className="form-input"
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
                  placeholder="Repita a nova senha"
                  autoComplete="new-password"
                  required
                />
              </div>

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
