import { AlertCircle, Loader2, PackageCheck, X } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  VINCULOS_DONO,
  type DevolucaoInput,
  type ItemAchado,
  type TipoDono,
} from '../types/sigap';
import { formatarCpf, validarDevolucao } from '../utils/sigapLogic';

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
  const [gerarPostDevolucao, setGerarPostDevolucao] = useState(false);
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

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current) return;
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
      await aoConfirmar({
        ...validacao.dadosLimpos,
        gerarPostDevolucao,
      });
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

        {erroEnvio && (
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroEnvio}</span>
          </div>
        )}

        <form onSubmit={aoEnviar} noValidate>
          <div className="form-grupo">
            <span id="rotulo-dono-vinculo" className="form-label">
              Vínculo do dono<span className="form-obrigatorio" aria-hidden="true">*</span>
            </span>
            <div
              className="turnos-grupo turnos-grupo-quatro"
              role="radiogroup"
              aria-labelledby="rotulo-dono-vinculo"
              aria-required="true"
            >
              {VINCULOS_DONO.map((opcao, indice) => {
                const selecionado = donoTipo === opcao;
                return (
                  <button
                    key={opcao}
                    ref={indice === 0 ? primeiroVinculoRef : undefined}
                    type="button"
                    role="radio"
                    aria-checked={selecionado}
                    className={`btn-turno ${selecionado ? 'btn-turno-ativo' : ''}`}
                    onClick={() => aoSelecionarTipo(opcao)}
                  >
                    {opcao}
                  </button>
                );
              })}
            </div>
            {erros.donoTipo && (
              <p className="form-erro" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.donoTipo}</span>
              </p>
            )}
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-dono-nome" className="form-label">
              Nome completo<span className="form-obrigatorio" aria-hidden="true">*</span>
            </label>
            <input
              id="campo-dono-nome"
              type="text"
              className={`form-input ${
                donoNome.trim().length >= 2 && !erros.donoNome ? 'form-campo-valido' : ''
              }`.trim()}
              maxLength={80}
              value={donoNome}
              onChange={(e) => {
                setDonoNome(e.target.value);
                if (erros.donoNome) setErros((prev) => ({ ...prev, donoNome: undefined }));
              }}
              placeholder="Ex.: Maria Oliveira da Silva"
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

          {donoTipo === 'Aluno' && (
            <div className="form-grupo form-subcampo-animado">
              <label htmlFor="campo-dono-matricula" className="form-label">
                Matrícula<span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="campo-dono-matricula"
                type="text"
                inputMode="numeric"
                className={`form-input ${
                  donoMatricula.trim().length >= 5 && !erros.donoMatricula
                    ? 'form-campo-valido'
                    : ''
                }`.trim()}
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
          )}

          {donoTipo === 'Público externo' && (
            <div className="form-subcampo-animado">
              <div className="form-grupo">
                <label htmlFor="campo-dono-cpf" className="form-label">
                  CPF<span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="campo-dono-cpf"
                  type="text"
                  inputMode="numeric"
                  className={`form-input ${
                    donoCpf.replace(/\D/g, '').length === 11 && !erros.donoCpf
                      ? 'form-campo-valido'
                      : ''
                  }`.trim()}
                  maxLength={14}
                  value={donoCpf}
                  onChange={(e) => {
                    setDonoCpf(formatarCpf(e.target.value));
                    if (erros.donoCpf) {
                      setErros((prev) => ({ ...prev, donoCpf: undefined }));
                    }
                  }}
                  placeholder="000.000.000-00"
                  aria-invalid={Boolean(erros.donoCpf)}
                  required
                />
                {erros.donoCpf && (
                  <p className="form-erro" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{erros.donoCpf}</span>
                  </p>
                )}
              </div>

              <div className="form-grupo">
                <label htmlFor="campo-dono-contato" className="form-label">
                  Contato (e-mail ou telefone)
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="campo-dono-contato"
                  type="text"
                  className={`form-input ${
                    donoContato.trim().length >= 5 && !erros.donoContato
                      ? 'form-campo-valido'
                      : ''
                  }`.trim()}
                  maxLength={160}
                  value={donoContato}
                  onChange={(e) => {
                    setDonoContato(e.target.value);
                    if (erros.donoContato) {
                      setErros((prev) => ({ ...prev, donoContato: undefined }));
                    }
                  }}
                  placeholder="Ex.: nome@exemplo.com ou (84) 99999-9999"
                  aria-invalid={Boolean(erros.donoContato)}
                  required
                />
                {erros.donoContato && (
                  <p className="form-erro" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{erros.donoContato}</span>
                  </p>
                )}
              </div>
            </div>
          )}

          {(donoTipo === 'Servidor' || donoTipo === 'Terceirizado') && (
            <p className="form-situacao-inicial form-subcampo-animado">
              Confira um documento oficial com foto ou crachá funcional antes de confirmar a entrega na Sala D3.
            </p>
          )}

          <label className="modal-check-devolucao">
            <input
              type="checkbox"
              checked={gerarPostDevolucao}
              disabled={enviando}
              onChange={(e) => setGerarPostDevolucao(e.target.checked)}
              data-testid="check-gerar-post-devolucao"
            />
            <span>
              Gerar rascunho &ldquo;Voltou para casa&rdquo; para o Instagram (sem dados pessoais)
            </span>
          </label>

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
              disabled={enviando}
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
