import { KeyRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { alterarSenhaUsuarioAtual } from '../services/authService';
import type { UsuarioSessao } from '../types/sigap';
import { formatarDataBR, rotuloPerfil } from '../utils/sigapLogic';

interface MinhaContaProps {
  usuario: UsuarioSessao;
  aoNotificar: (msg: string) => void;
}

/**
 * Página "Minha conta" para visualização de perfil e alteração de senha.
 */
export function MinhaConta({ usuario, aoNotificar }: MinhaContaProps) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);

  async function aoAlterarSenha(evento: FormEvent) {
    evento.preventDefault();
    setErro(null);
    setSucesso(null);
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
      setSalvando(false);
    }
  }

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-minha-conta">
      <div className="secao-cabecalho">
        <div>
          <h2 id="titulo-minha-conta" className="lista-titulo">
            Minha conta
          </h2>
          <p className="secao-subtitulo">
            Dados do seu acesso ao SIGAP e gerenciamento de senha.
          </p>
        </div>
      </div>

      <div className="minha-conta-grade">
        <section className="painel-cartao" aria-label="Informações da conta">
          <h3 className="painel-titulo">Perfil de acesso</h3>
          <dl className="conta-detalhes">
            <div className="conta-linha">
              <dt>Nome</dt>
              <dd>{usuario.nome}</dd>
            </div>
            <div className="conta-linha">
              <dt>E-mail</dt>
              <dd className="celula-mono">{usuario.email}</dd>
            </div>
            <div className="conta-linha">
              <dt>Perfil</dt>
              <dd>
                <span
                  className={`tag-perfil ${
                    usuario.perfil === 'superadmin'
                      ? 'tag-perfil-super'
                      : usuario.perfil === 'admin'
                        ? 'tag-perfil-admin'
                        : 'tag-perfil-bolsista'
                  }`}
                >
                  {rotuloPerfil(usuario.perfil)}
                </span>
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
        </section>

        <section className="painel-cartao" aria-labelledby="titulo-alterar-senha">
          <h3 id="titulo-alterar-senha" className="painel-titulo">
            Alterar senha
          </h3>

          {erro && (
            <div className="alerta-erro" role="alert">
              {erro}
            </div>
          )}

          {sucesso && (
            <div className="alerta-aviso" role="status">
              {sucesso}
            </div>
          )}

          <form onSubmit={aoAlterarSenha} noValidate>
            <div className="form-grupo">
              <label htmlFor="conta-senha-atual" className="form-label">
                Senha atual
              </label>
              <input
                id="conta-senha-atual"
                type="password"
                className="form-input"
                value={senhaAtual}
                onChange={(e) => setSenhaAtual(e.target.value)}
                placeholder="Digite sua senha atual"
                autoComplete="current-password"
                required
              />
            </div>

            <div className="form-grupo">
              <label htmlFor="conta-nova-senha" className="form-label">
                Nova senha
              </label>
              <input
                id="conta-nova-senha"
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
              <label htmlFor="conta-confirmar-senha" className="form-label">
                Confirmar nova senha
              </label>
              <input
                id="conta-confirmar-senha"
                type="password"
                className="form-input"
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                placeholder="Repita a nova senha"
                autoComplete="new-password"
                required
              />
            </div>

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
    </main>
  );
}
