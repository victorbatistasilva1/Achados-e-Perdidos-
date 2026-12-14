import { AlertCircle, HandHeart, ShieldAlert, X } from 'lucide-react';
import { SinalFerroviarioSucesso } from './GrafismosSigap';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  enviarAlegacaoPublica,
  interpretarErroEnvioAlegacao,
} from '../services/alegacoesService';
import type { ItemAcervoPublico } from '../types/sigap';
import { formatarLocalItem, validarAlegacaoCompleta } from '../utils/sigapLogic';

interface ModalAlegarObjetoProps {
  item: ItemAcervoPublico;
  aoFechar: () => void;
  aoConcluirEnvio: (itemId: string) => void;
}

/**
 * Janela modal acessível ("Este objeto é meu") com foco preso, fechamento por Esc
 * e validação completa abaixo do formulário em role="alert".
 */
export function ModalAlegarObjeto({
  item,
  aoFechar,
  aoConcluirEnvio,
}: ModalAlegarObjetoProps) {
  const [nome, setNome] = useState('');
  const [matricula, setMatricula] = useState('');
  const [prova, setProva] = useState('');
  const [declarouVerdade, setDeclarouVerdade] = useState(false);
  const [erros, setErros] = useState<string[]>([]);
  const [enviando, setEnviando] = useState(false);
  const [enviadoSucesso, setEnviadoSucesso] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const nomeInputRef = useRef<HTMLInputElement | null>(null);
  const btnSucessoRef = useRef<HTMLButtonElement | null>(null);
  const enviandoRef = useRef(false);

  useEffect(() => {
    if (enviadoSucesso) {
      btnSucessoRef.current?.focus();
    } else {
      nomeInputRef.current?.focus();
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

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current || enviadoSucesso) return;

    const validacao = validarAlegacaoCompleta({
      nome,
      matricula,
      prova,
      declarouVerdade,
    });

    if (!validacao.valido || !validacao.dadosLimpos) {
      setErros(validacao.erros);
      return;
    }

    setErros([]);
    enviandoRef.current = true;
    setEnviando(true);

    try {
      await enviarAlegacaoPublica({
        item,
        nome: validacao.dadosLimpos.nome,
        matricula: validacao.dadosLimpos.matricula,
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
              Preencha seus dados para que a equipe da Secretaria Acadêmica faça a conferência.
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
              Alegação enviada. A equipe do SIGAP foi avisada e vai conferir seus dados.
              Vá à Secretaria Acadêmica (sala D3) com um documento com foto para retirar o
              objeto.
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
            <div className="form-grupo">
              <label htmlFor="alegacao-nome" className="form-label">
                Nome completo
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                ref={nomeInputRef}
                id="alegacao-nome"
                type="text"
                className={`form-input ${nome.trim().length >= 3 ? 'form-campo-valido' : ''}`.trim()}
                maxLength={100}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: João Pedro Ferreira"
                autoComplete="name"
                required
              />
            </div>

            <div className="form-grupo">
              <label htmlFor="alegacao-matricula" className="form-label">
                Matrícula
                <span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="alegacao-matricula"
                type="text"
                inputMode="numeric"
                className={`form-input ${matricula.length >= 5 ? 'form-campo-valido' : ''}`.trim()}
                maxLength={15}
                value={matricula}
                onChange={(e) => setMatricula(e.target.value.replace(/\D/g, ''))}
                placeholder="Somente números (5 a 15 dígitos)"
                autoComplete="off"
                required
              />
            </div>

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
                  prova.trim().length >= 10 ? 'form-campo-valido' : ''
                }`.trim()}
                rows={4}
                maxLength={300}
                value={prova}
                onChange={(e) => setProva(e.target.value)}
                placeholder="Ex.: Tem um adesivo do IFRN atrás da capa e um papel dobrado no bolso interno..."
                required
              />
              <p className="alegacao-ajuda-privacidade">
                <ShieldAlert size={13} aria-hidden="true" />
                <span>
                  Descreva algo que só o dono saberia. Essa informação não aparece para outros alunos.
                </span>
              </p>
            </div>

            <label className="checkbox-termos-wrap" htmlFor="alegacao-declaracao">
              <input
                id="alegacao-declaracao"
                type="checkbox"
                checked={declarouVerdade}
                onChange={(e) => setDeclarouVerdade(e.target.checked)}
                required
              />
              <span>
                Declaro que as informações são verdadeiras e que levarei documento com foto à
                Secretaria.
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
