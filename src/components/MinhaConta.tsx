import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import {
  SALA_ENTREGA,
  SETORES_SIGLA,
  TAMANHO_MINIMO_SENHA,
} from '../config/instituicao';
import { alterarSenhaUsuarioAtual } from '../services/authService';
import type { UsuarioSessao } from '../types/sigap';
import {
  formatarDataBR,
  obterIdentificadorUsuario,
  obterRotuloIdentificador,
  rotuloPerfil,
} from '../utils/sigapLogic';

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
  const [mostrarSenhaAtual, setMostrarSenhaAtual] = useState(false);
  const [mostrarNovaSenha, setMostrarNovaSenha] = useState(false);
  const [mostrarConfirmarSenha, setMostrarConfirmarSenha] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState<string | null>(null);
  const salvandoRef = useRef(false);

  const senhaTemMinimo = novaSenha.length >= TAMANHO_MINIMO_SENHA;
  const senhaTemLetraENumero =
    /[A-Za-z]/.test(novaSenha) && /[0-9]/.test(novaSenha);
  const confirmacaoConfere =
    novaSenha.length > 0 && novaSenha === confirmarSenha;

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

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-minha-conta">
      <div className="secao-cabecalho">
        <div>
          <h1 id="titulo-minha-conta" className="lista-titulo">
            Minha conta
          </h1>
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
                <span>{rotuloPerfil(usuario.perfil)}</span>
              </span>
            </div>
          </div>

          <dl className="conta-detalhes">
            <div className="conta-linha">
              <dt>Nome</dt>
              <dd>{usuario.nome}</dd>
            </div>
            <div className="conta-linha">
              <dt>{obterRotuloIdentificador(usuario.perfil)}</dt>
              <dd className="celula-mono">
                {obterIdentificadorUsuario(usuario)}
              </dd>
            </div>
            <div className="conta-linha">
              <dt>Perfil</dt>
              <dd>{rotuloPerfil(usuario.perfil)}</dd>
            </div>
            <div className="conta-linha">
              <dt>Situação do acesso</dt>
              <dd className="tag-status tag-status-ativo">Ativa · acesso regular</dd>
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
              <CheckCircle2 className="alerta-icone" size={17} aria-hidden="true" />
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
              <li className={senhaTemMinimo ? 'senha-req-ok' : ''}>
                {senhaTemMinimo ? '✓ ' : '· '}Mínimo de {TAMANHO_MINIMO_SENHA} caracteres
              </li>
              <li className={senhaTemLetraENumero ? 'senha-req-ok' : ''}>
                {senhaTemLetraENumero ? '✓ ' : '· '}Combinação de letras e números
              </li>
              <li className={confirmacaoConfere ? 'senha-req-ok' : ''}>
                {confirmacaoConfere ? '✓ ' : '· '}Confirmação igual à nova senha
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
    </main>
  );
}
