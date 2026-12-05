import { AlertCircle, CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { alterarSenhaUsuarioAtual } from '../services/authService';
import type { UsuarioSessao } from '../types/sigap';
import { formatarDataBR, rotuloPerfil } from '../utils/sigapLogic';

interface MinhaContaProps {
  usuario: UsuarioSessao;
  aoNotificar: (msg: string) => void;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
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
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <h3 className="painel-titulo">Perfil de acesso</h3>
          </div>

          <div className="conta-resumo-identidade">
            <div className="conta-avatar-monograma" aria-hidden="true">
              {obterIniciais(usuario.nome)}
            </div>
            <div>
              <p className="conta-resumo-nome">{usuario.nome}</p>
              <p className="conta-resumo-email">{usuario.email}</p>
            </div>
          </div>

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
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <KeyRound size={18} />
            </span>
            <h3 id="titulo-alterar-senha" className="painel-titulo">
              Alterar senha
            </h3>
          </div>

          {erro && (
            <div className="alerta-erro" role="alert">
              <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
              <span>{erro}</span>
            </div>
          )}

          {sucesso && (
            <div className="alerta-aviso" role="status">
              <CheckCircle2 className="alerta-icone" size={17} aria-hidden="true" />
              <span>{sucesso}</span>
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
