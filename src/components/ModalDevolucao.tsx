import { AlertCircle, AlertTriangle, Loader2, PackageCheck, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  type DevolucaoInput,
  type ItemAchado,
  type TipoDono,
} from '../types/sigap';
import { ehFotoRealValida, validarDevolucao } from '../utils/sigapLogic';
import { CamposIdentificacaoDono } from './CamposIdentificacaoDono';

interface ModalDevolucaoProps {
  item: ItemAchado;
  aoFechar: () => void;
  aoConfirmar: (dados: DevolucaoInput) => Promise<void>;
}

/**
 * Janela modal acessível para registrar a devolução de um objeto ao dono,
 * adaptando os campos obrigatórios conforme o vínculo (Aluno, Servidor,
 * Terceirizado ou Público externo).
 */
export function ModalDevolucao({ item, aoFechar, aoConfirmar }: ModalDevolucaoProps) {
  const [donoTipo, setDonoTipo] = useState<TipoDono | ''>('');
  const [donoNome, setDonoNome] = useState('');
  const [donoMatricula, setDonoMatricula] = useState('');
  const [donoCpf, setDonoCpf] = useState('');
  const [donoContato, setDonoContato] = useState('');
  const [erros, setErros] = useState<Partial<Record<keyof DevolucaoInput, string>>>({});
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const primeiroVinculoRef = useRef<HTMLButtonElement | null>(null);
  const enviandoRef = useRef(false);

  useEffect(() => {
    primeiroVinculoRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !enviando) {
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
  }, [aoFechar, enviando]);

  function aoSelecionarTipo(opcao: TipoDono) {
    setDonoTipo(opcao);
    setErros((prev) => ({
      ...prev,
      donoTipo: undefined,
      ...(opcao !== 'Aluno' ? { donoMatricula: undefined } : {}),
      ...(opcao !== 'Público externo'
        ? { donoCpf: undefined, donoContato: undefined }
        : {}),
    }));

    if (opcao !== 'Aluno') {
      setDonoMatricula('');
    }
    if (opcao !== 'Público externo') {
      setDonoCpf('');
      setDonoContato('');
    }
  }

  const itemSemFotoValida = !ehFotoRealValida(item.fotoUrl);

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current || itemSemFotoValida) return;
    setErroEnvio(null);

    const validacao = validarDevolucao({
      donoTipo,
      donoNome,
      donoMatricula: donoTipo === 'Aluno' ? donoMatricula : '',
      donoCpf: donoTipo === 'Público externo' ? donoCpf : '',
      donoContato: donoTipo === 'Público externo' ? donoContato : '',
    });

    if (!validacao.valido || !validacao.dadosLimpos) {
      setErros(validacao.erros);
      return;
    }

    setErros({});
    enviandoRef.current = true;
    setEnviando(true);
    try {
      await aoConfirmar(validacao.dadosLimpos);
    } catch (err) {
      setErroEnvio(
        err instanceof Error
          ? err.message
          : 'Não foi possível confirmar a devolução. Tente novamente.'
      );
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  return createPortal(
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
        <div className="modal-cabecalho">
          <div>
            <h2 id="modal-devolver-titulo" className="modal-titulo">
              Devolver objeto
            </h2>
            <p className="modal-subtitulo">
              Selecione o vínculo e confirme os dados de quem está retirando o pertence na Sala D3.
            </p>
          </div>
          <button
            type="button"
            className="tutorial-btn-fechar"
            onClick={aoFechar}
            disabled={enviando}
            aria-label="Fechar janela de devolução"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-item-resumo">
          <span className="modal-item-codigo">{item.codigo}</span>
          <span className="modal-item-nome">{item.nome}</span>
        </div>

        {itemSemFotoValida && (
          <div className="alerta-atencao" role="alert" data-testid="aviso-devolucao-sem-foto">
            <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
            <span>
              Este registro legado ainda não possui fotografia válida. Use a opção Editar para anexar uma fotografia real antes de concluir a devolução.
            </span>
          </div>
        )}

        {erroEnvio && (
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroEnvio}</span>
          </div>
        )}

        <form onSubmit={aoEnviar} noValidate>
          <CamposIdentificacaoDono
            idPrefixo="campo-dono"
            rotuloVinculo="Vínculo do dono"
            donoTipo={donoTipo}
            donoNome={donoNome}
            donoMatricula={donoMatricula}
            donoCpf={donoCpf}
            donoContato={donoContato}
            erros={erros}
            mensagemVinculoSemNumero="Confira um documento oficial com foto ou crachá funcional antes de confirmar a entrega na Sala D3."
            primeiroVinculoRef={primeiroVinculoRef}
            aoSelecionarTipo={aoSelecionarTipo}
            aoMudarNome={(valor) => {
              setDonoNome(valor);
              if (erros.donoNome) setErros((prev) => ({ ...prev, donoNome: undefined }));
            }}
            aoMudarMatricula={(valor) => {
              setDonoMatricula(valor);
              if (erros.donoMatricula) {
                setErros((prev) => ({ ...prev, donoMatricula: undefined }));
              }
            }}
            aoMudarCpf={(valor) => {
              setDonoCpf(valor);
              if (erros.donoCpf) setErros((prev) => ({ ...prev, donoCpf: undefined }));
            }}
            aoMudarContato={(valor) => {
              setDonoContato(valor);
              if (erros.donoContato) {
                setErros((prev) => ({ ...prev, donoContato: undefined }));
              }
            }}
          />

          <div className="modal-acoes">
            <button
              type="button"
              className="btn-secundario"
              disabled={enviando}
              onClick={aoFechar}
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="btn-primario btn-com-icone"
              disabled={enviando || itemSemFotoValida}
            >
              {enviando ? (
                <Loader2 size={16} className="girar-icone" aria-hidden="true" />
              ) : (
                <PackageCheck size={16} aria-hidden="true" />
              )}
              <span>{enviando ? 'Confirmando...' : 'Confirmar devolução'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
