import { AlertCircle } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import type { DevolucaoInput, ItemAchado } from '../types/sigap';
import { validarDevolucao } from '../utils/sigapLogic';

interface ModalDevolucaoProps {
  item: ItemAchado;
  aoFechar: () => void;
  aoConfirmar: (dados: DevolucaoInput) => Promise<void>;
}

/**
 * Janela modal acessível para registrar a devolução de um objeto ao dono.
 * Implementa foco preso (focus trap) e fechamento com a tecla Esc.
 */
export function ModalDevolucao({ item, aoFechar, aoConfirmar }: ModalDevolucaoProps) {
  const [donoNome, setDonoNome] = useState('');
  const [donoMatricula, setDonoMatricula] = useState('');
  const [erros, setErros] = useState<Partial<Record<keyof DevolucaoInput, string>>>({});
  const [enviando, setEnviando] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const inputNomeRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputNomeRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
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
  }, [aoFechar]);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    const validacao = validarDevolucao({ donoNome, donoMatricula });
    if (!validacao.valido) {
      setErros(validacao.erros);
      return;
    }

    setErros({});
    setEnviando(true);
    try {
      await aoConfirmar({
        donoNome: validacao.dadosLimpos!.donoNome,
        donoMatricula: validacao.dadosLimpos!.donoMatricula,
      });
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div
      className="modal-fundo"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) {
          aoFechar();
        }
      }}
    >
      <div
        ref={modalRef}
        className="modal-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-devolver-titulo"
      >
        <h2 id="modal-devolver-titulo" className="modal-titulo">
          Devolver objeto
        </h2>
        <p className="modal-subtitulo">
          <strong>{item.codigo}</strong> — {item.nome}
        </p>

        <form onSubmit={aoEnviar} noValidate>
          <div className="form-grupo">
            <label htmlFor="campo-dono-nome" className="form-label">
              Nome de quem disse ser o dono
            </label>
            <input
              ref={inputNomeRef}
              id="campo-dono-nome"
              type="text"
              className="form-input"
              maxLength={80}
              value={donoNome}
              onChange={(e) => {
                setDonoNome(e.target.value);
                if (erros.donoNome) setErros((prev) => ({ ...prev, donoNome: undefined }));
              }}
              aria-invalid={Boolean(erros.donoNome)}
              required
            />
            {erros.donoNome && (
              <p className="form-erro" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.donoNome}</span>
              </p>
            )}
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-dono-matricula" className="form-label">
              Matrícula
            </label>
            <input
              id="campo-dono-matricula"
              type="text"
              inputMode="numeric"
              className="form-input"
              maxLength={15}
              value={donoMatricula}
              onChange={(e) => {
                setDonoMatricula(e.target.value);
                if (erros.donoMatricula) {
                  setErros((prev) => ({ ...prev, donoMatricula: undefined }));
                }
              }}
              placeholder="Ex.: 20241012345"
              aria-invalid={Boolean(erros.donoMatricula)}
              required
            />
            {erros.donoMatricula && (
              <p className="form-erro" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.donoMatricula}</span>
              </p>
            )}
          </div>

          <div className="modal-acoes">
            <button
              type="button"
              className="btn-secundario"
              disabled={enviando}
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button type="submit" className="btn-primario" disabled={enviando}>
              {enviando ? 'Confirmando...' : 'Confirmar devolução'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
