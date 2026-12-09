import { AlertCircle, AlertTriangle, Eye, EyeOff, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ItemAchado } from '../types/sigap';
import { sanitizarUrlImagem } from '../utils/sigapLogic';

interface ModalExcluirObjetoProps {
  item: ItemAchado;
  aoFechar: () => void;
  aoConfirmar: (senhaAtual: string) => Promise<void>;
}

/**
 * Janela modal de confirmação definitiva para exclusão de um objeto do acervo,
 * exibindo nome e descrição do item e exigindo a senha do perfil autenticado.
 */
export function ModalExcluirObjeto({
  item,
  aoFechar,
  aoConfirmar,
}: ModalExcluirObjetoProps) {
  const [senhaAtual, setSenhaAtual] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [excluindo, setExcluindo] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const inputSenhaRef = useRef<HTMLInputElement | null>(null);
  const excluindoRef = useRef(false);

  const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
  const descricaoExibida = item.descricao?.trim() || 'Sem descrição cadastrada';

  useEffect(() => {
    inputSenhaRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !excluindo) {
        evento.preventDefault();
        aoFechar();
        return;
      }

      if (evento.key === 'Tab' && modalRef.current) {
        const focaveis = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focaveis.length === 0) return;

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];

        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [aoFechar, excluindo]);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (excluindoRef.current) return;
    setErro(null);

    if (!senhaAtual) {
      setErro('Informe a senha do seu perfil para confirmar a exclusão.');
      inputSenhaRef.current?.focus();
      return;
    }

    excluindoRef.current = true;
    setExcluindo(true);
    try {
      await aoConfirmar(senhaAtual);
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível excluir o objeto do acervo. Tente novamente.'
      );
    } finally {
      excluindoRef.current = false;
      setExcluindo(false);
    }
  }

  return createPortal(
    <div
      className="modal-fundo"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !excluindo) {
          aoFechar();
        }
      }}
    >
      <div
        ref={modalRef}
        className="modal-cartao"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="modal-excluir-titulo"
        aria-describedby="modal-excluir-pergunta"
      >
        <div className="modal-cabecalho">
          <div>
            <span className="exclusao-etapa-indicador">Confirmação obrigatória</span>
            <h2 id="modal-excluir-titulo" className="modal-titulo">
              Excluir objeto do acervo
            </h2>
          </div>
          <button
            type="button"
            className="tutorial-btn-fechar"
            onClick={aoFechar}
            disabled={excluindo}
            aria-label="Cancelar exclusão do objeto"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div id="modal-excluir-pergunta" className="modal-exclusao-destaque">
          <p className="modal-exclusao-pergunta">
            Quer mesmo excluir <strong>{item.nome}</strong>?
          </p>

          <div className="modal-exclusao-ficha">
            {fotoSegura && (
              <img
                src={fotoSegura}
                alt={`Foto de ${item.nome}`}
                className="modal-exclusao-thumb"
                referrerPolicy="no-referrer"
              />
            )}
            <div className="modal-exclusao-info">
              <div className="modal-exclusao-topo">
                <span className="modal-item-codigo">{item.codigo}</span>
                <span className="modal-exclusao-nome">{item.nome}</span>
              </div>
              <p className="modal-exclusao-desc">{descricaoExibida}</p>
            </div>
          </div>
        </div>

        <div className="alerta-atencao" role="note">
          <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
          <span>
            Esta ação remove permanentemente o registro e a foto do acervo do campus e não pode ser desfeita.
          </span>
        </div>

        {erro && (
          <div
            className="alerta-erro"
            role="alert"
            data-testid="alerta-erro-excluir-item"
          >
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erro}</span>
          </div>
        )}

        <form onSubmit={aoEnviar} noValidate>
          <div className="form-grupo">
            <label htmlFor="excluir-objeto-senha" className="form-label">
              Senha do seu perfil
              <span className="form-obrigatorio" aria-hidden="true">*</span>
            </label>
            <div className="campo-senha-wrap">
              <input
                ref={inputSenhaRef}
                id="excluir-objeto-senha"
                type={mostrarSenha ? 'text' : 'password'}
                className="form-input campo-senha-input"
                maxLength={128}
                value={senhaAtual}
                onChange={(e) => {
                  setSenhaAtual(e.target.value);
                  if (erro) setErro(null);
                }}
                placeholder="Digite a senha do seu perfil para confirmar"
                autoComplete="current-password"
                aria-invalid={Boolean(erro)}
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

          <div className="modal-acoes">
            <button
              type="button"
              className="btn-secundario"
              disabled={excluindo}
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-perigo"
              disabled={excluindo}
              data-testid="btn-confirmar-exclusao-objeto"
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>{excluindo ? 'Excluindo...' : 'Confirmar exclusão'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
