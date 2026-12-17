import { AlertCircle, HandHeart, ShieldAlert, X } from 'lucide-react';
import { SinalFerroviarioSucesso } from './GrafismosSigap';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  enviarAlegacaoPublica,
  interpretarErroEnvioAlegacao,
} from '../services/alegacoesService';
import type { ItemAcervoPublico, TipoDono } from '../types/sigap';
import {
  formatarLocalItem,
  validarAlegacaoCompleta,
  type CampoErroAlegacao,
} from '../utils/sigapLogic';
import { CamposIdentificacaoDono } from './CamposIdentificacaoDono';

interface ModalAlegarObjetoProps {
  item: ItemAcervoPublico;
  aoFechar: () => void;
  aoConcluirEnvio: (itemId: string) => void;
}

/**
 * Janela modal acessível ("Este objeto é meu") com seleção obrigatória de
 * vínculo (Aluno, Servidor, Terceirizado ou Público externo) reutilizando os
 * mesmos campos, máscaras e validações do fluxo de devolução na Sala D3.
 */
export function ModalAlegarObjeto({
  item,
  aoFechar,
  aoConcluirEnvio,
}: ModalAlegarObjetoProps) {
  const [tipo, setTipo] = useState<TipoDono | ''>('');
  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [cpf, setCpf] = useState('');
  const [contato, setContato] = useState('');
  const [prova, setProva] = useState('');
  const [declarouVerdade, setDeclarouVerdade] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [errosCampos, setErrosCampos] = useState<
    Partial<Record<CampoErroAlegacao, string>>
  >({});
  const [enviando, setEnviando] = useState(false);
  const [enviadoSucesso, setEnviadoSucesso] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const primeiroVinculoRef = useRef<HTMLButtonElement | null>(null);
  const btnSucessoRef = useRef<HTMLButtonElement | null>(null);
  const enviandoRef = useRef(false);

  useEffect(() => {
    if (enviadoSucesso) {
      btnSucessoRef.current?.focus();
    } else {
      primeiroVinculoRef.current?.focus();
    }
  }, [enviadoSucesso]);

  useEffect(() => {
    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !enviando) {
        evento.preventDefault();
        aoFechar();
        return;
      }

      if (evento.key === 'Tab' && modalRef.current) {
        const focaveis = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'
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
    setTipo(opcao);
    setErros([]);
    setErrosCampos((prev) => ({
      ...prev,
      tipo: undefined,
      ...(opcao !== 'Aluno' ? { matricula: undefined } : {}),
      ...(opcao !== 'Público externo'
        ? { cpf: undefined, contato: undefined }
        : {}),
    }));
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current || enviadoSucesso) return;

    const validacao = validarAlegacaoCompleta({
      tipo,
      nome,
      matricula: tipo === 'Aluno' ? matricula : '',
      cpf: tipo === 'Público externo' ? cpf : '',
      contato: tipo === 'Público externo' ? contato : '',
      prova,
      declarouVerdade,
    });

    if (!validacao.valido || !validacao.dadosLimpos) {
      setErros(validacao.erros);
      setErrosCampos(validacao.errosCampos);
      return;
    }

    setErros([]);
    setErrosCampos({});
    enviandoRef.current = true;
    setEnviando(true);

    try {
      await enviarAlegacaoPublica({
        item,
        tipo: validacao.dadosLimpos.tipo,
        nome: validacao.dadosLimpos.nome,
        matricula: validacao.dadosLimpos.matricula,
        cpf: validacao.dadosLimpos.cpf,
        contato: validacao.dadosLimpos.contato,
        prova: validacao.dadosLimpos.prova,
        declarouVerdade: true,
      });
      setEnviadoSucesso(true);
      aoConcluirEnvio(item.id);
    } catch (err) {
      setErros([interpretarErroEnvioAlegacao(err)]);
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
        className="modal-cartao modal-alegacao-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-alegar-titulo"
        data-testid="modal-alegar-objeto"
      >
        <div className="modal-cabecalho">
          <div>
            <h2 id="modal-alegar-titulo" className="modal-titulo">
              Este objeto é meu
            </h2>
            <p className="modal-subtitulo">
              Informe seu vínculo e seus dados para que a equipe da Secretaria Acadêmica faça a conferência.
            </p>
          </div>
          <button
            type="button"
            className="tutorial-btn-fechar"
            onClick={aoFechar}
            disabled={enviando}
            aria-label="Fechar janela de alegação"
          >
            <X size={17} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-item-resumo">
          <span className="modal-item-codigo">{item.codigo}</span>
          <span className="modal-item-nome">
            {item.nome} · {formatarLocalItem(item, true)}
          </span>
        </div>

        {enviadoSucesso ? (
          <div className="alegacao-sucesso-bloco" role="status" data-testid="alegacao-sucesso">
            <div className="alegacao-sucesso-icone" aria-hidden="true">
              <SinalFerroviarioSucesso tamanho={26} />
            </div>
            <p className="alegacao-sucesso-texto">
              Solicitação enviada. A equipe do SIGAP foi avisada e fará a conferência dos
              seus dados. Compareça à Secretaria Acadêmica (sala D3) com um documento
              oficial com foto para validação e retirada do objeto.
            </p>
            <div className="modal-acoes">
              <button
                ref={btnSucessoRef}
                type="button"
                className="btn-primario"
                onClick={aoFechar}
              >
                Entendido, voltar ao acervo
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={aoEnviar} noValidate>
            <CamposIdentificacaoDono
              idPrefixo="alegacao"
              rotuloVinculo="Seu vínculo"
              donoTipo={tipo}
              donoNome={nome}
              donoMatricula={matricula}
              donoCpf={cpf}
              donoContato={contato}
              erros={{
                donoTipo: errosCampos.tipo,
                donoNome: errosCampos.nome,
                donoMatricula: errosCampos.matricula,
                donoCpf: errosCampos.cpf,
                donoContato: errosCampos.contato,
              }}
              mensagemVinculoSemNumero="Na retirada presencial na Sala D3, apresente documento oficial com foto ou crachá funcional para conferência."
              nomePlaceholder="Ex.: João Pedro Ferreira"
              matriculaPlaceholder="Somente números (5 a 15 dígitos)"
              limparMatriculaDigitada
              primeiroVinculoRef={primeiroVinculoRef}
              aoSelecionarTipo={aoSelecionarTipo}
              aoMudarNome={(valor) => {
                setNome(valor);
                if (errosCampos.nome) {
                  setErrosCampos((prev) => ({ ...prev, nome: undefined }));
                }
              }}
              aoMudarMatricula={(valor) => {
                setMatricula(valor);
                if (errosCampos.matricula) {
                  setErrosCampos((prev) => ({ ...prev, matricula: undefined }));
                }
              }}
              aoMudarCpf={(valor) => {
                setCpf(valor);
                if (errosCampos.cpf) {
                  setErrosCampos((prev) => ({ ...prev, cpf: undefined }));
                }
              }}
              aoMudarContato={(valor) => {
                setContato(valor);
                if (errosCampos.contato) {
                  setErrosCampos((prev) => ({ ...prev, contato: undefined }));
                }
              }}
            />

            <div className="form-grupo">
              <div className="alegacao-prova-topo">
                <label htmlFor="alegacao-prova" className="form-label">
                  Como você prova que é o dono?
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <span
                  className={`alegacao-contador-chars ${
                    prova.length >= 260 ? 'form-contador-alerta' : ''
                  }`.trim()}
                >
                  {prova.length}/300
                </span>
              </div>
              <textarea
                id="alegacao-prova"
                className={`form-input alegacao-textarea ${
                  prova.trim().length >= 10 && !errosCampos.prova
                    ? 'form-campo-valido'
                    : ''
                }`.trim()}
                rows={4}
                maxLength={300}
                value={prova}
                onChange={(e) => {
                  setProva(e.target.value);
                  if (errosCampos.prova) {
                    setErrosCampos((prev) => ({ ...prev, prova: undefined }));
                  }
                }}
                placeholder="Ex.: Tem um adesivo do IFRN atrás da capa e um papel dobrado no bolso interno..."
                aria-invalid={Boolean(errosCampos.prova)}
                required
              />
              {errosCampos.prova && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{errosCampos.prova}</span>
                </p>
              )}
              <p className="alegacao-ajuda-privacidade">
                <ShieldAlert size={13} aria-hidden="true" />
                <span>
                  Descreva algo que só o dono saberia. Seus dados não aparecem publicamente no acervo.
                </span>
              </p>
            </div>

            <div className="form-grupo">
              <label className="checkbox-termos-wrap" htmlFor="alegacao-declaracao">
                <input
                  id="alegacao-declaracao"
                  type="checkbox"
                  checked={declarouVerdade}
                  onChange={(e) => {
                    setDeclarouVerdade(e.target.checked);
                    if (errosCampos.declaracao) {
                      setErrosCampos((prev) => ({ ...prev, declaracao: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(errosCampos.declaracao)}
                  required
                />
                <span>
                  Declaro que as informações são verdadeiras e que levarei documento com foto à
                  Secretaria.
                </span>
              </label>
              {errosCampos.declaracao && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{errosCampos.declaracao}</span>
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
              <button
                type="submit"
                className="btn-primario btn-primario-auto btn-com-icone"
                disabled={enviando}
                data-testid="btn-enviar-alegacao"
              >
                <HandHeart size={16} aria-hidden="true" />
                <span>{enviando ? 'Enviando...' : 'Enviar alegação'}</span>
              </button>
            </div>

            {erros.length > 0 && (
              <div
                className="alerta-erro alegacao-erros-abaixo"
                role="alert"
                data-testid="alegacao-erros"
              >
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <div className="alegacao-erros-lista">
                  {erros.map((msg) => (
                    <p key={msg}>{msg}</p>
                  ))}
                </div>
              </div>
            )}
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
