import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CAMPUS_NOME, SALA_ENTREGA, SETOR_RESPONSAVEL } from '../config/instituicao';
import { obterDuracaoAnimacaoEntradaMs } from '../utils/sigapLogic';
import { ParticulasDecorativas } from './Ilustracoes3D';

interface AnimacaoEntradaSigapProps {
  aoConcluir: () => void;
}

const DURACAO_SAIDA_MS = 380;

/**
 * Apresentação animada exibida toda vez que o usuário acessa o site,
 * destacando o emblema do SIGAP, a marca oficial do IFRN Campus Natal – Centro Histórico
 * e a transição suave para o sistema.
 */
export function AnimacaoEntradaSigap({ aoConcluir }: AnimacaoEntradaSigapProps) {
  const [saindo, setSaindo] = useState(false);
  const concluidoRef = useRef(false);
  const timerEntradaRef = useRef<number | null>(null);
  const timerSaidaRef = useRef<number | null>(null);
  const aoConcluirRef = useRef(aoConcluir);
  aoConcluirRef.current = aoConcluir;

  const prefereMovimentoReduzido =
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

  const iniciarSaida = useCallback(() => {
    if (concluidoRef.current) return;
    concluidoRef.current = true;

    if (timerEntradaRef.current) {
      window.clearTimeout(timerEntradaRef.current);
      timerEntradaRef.current = null;
    }

    setSaindo(true);
    const atrasoSaida = prefereMovimentoReduzido ? 60 : DURACAO_SAIDA_MS;
    timerSaidaRef.current = window.setTimeout(() => {
      aoConcluirRef.current();
    }, atrasoSaida);
  }, [prefereMovimentoReduzido]);

  useEffect(() => {
    concluidoRef.current = false;
    const duracaoMs = obterDuracaoAnimacaoEntradaMs(prefereMovimentoReduzido);
    timerEntradaRef.current = window.setTimeout(() => {
      iniciarSaida();
    }, duracaoMs);

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        iniciarSaida();
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => {
      document.removeEventListener('keydown', aoPressionarTecla);
      if (timerEntradaRef.current) {
        window.clearTimeout(timerEntradaRef.current);
      }
      if (timerSaidaRef.current) {
        window.clearTimeout(timerSaidaRef.current);
      }
    };
  }, [iniciarSaida, prefereMovimentoReduzido]);

  return (
    <div
      className={`entrada-sigap-fundo ${saindo ? 'entrada-sigap-saindo' : ''}`}
      role="region"
      aria-label="Apresentação do SIGAP"
      data-testid="entrada-sigap-overlay"
      data-estado={saindo ? 'saindo' : 'visivel'}
    >
      <ParticulasDecorativas variante="clara" />

      <div className="entrada-sigap-palco">
        <div className="entrada-emblema-envoltorio" aria-hidden="true">
          <div className="entrada-emblema-anel" />
          <div className="entrada-emblema-caixa">
            <svg
              viewBox="0 0 96 96"
              className="entrada-emblema-svg"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Moldura geométrica do emblema SIGAP com desenho progressivo */}
              <rect
                x="14"
                y="14"
                width="68"
                height="68"
                rx="18"
                className="entrada-svg-moldura"
                stroke="rgba(187, 247, 208, 0.45)"
                strokeWidth="2"
              />

              {/* Grade modular inspirada no símbolo do IFRN + etiqueta de organização */}
              <circle
                cx="31"
                cy="31"
                r="7.5"
                className="entrada-svg-ponto-vermelho"
                fill="#EF4444"
              />
              <rect
                x="42"
                y="24"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-1"
                fill="#ECFDF5"
              />
              <rect
                x="59"
                y="24"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-2"
                fill="#4ADE80"
              />

              <rect
                x="24"
                y="41"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-2"
                fill="#ECFDF5"
              />
              <rect
                x="42"
                y="41"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-3"
                fill="#86EFAC"
              />

              <rect
                x="24"
                y="58"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-3"
                fill="#86EFAC"
              />
              <rect
                x="42"
                y="58"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-4"
                fill="#ECFDF5"
              />
              <rect
                x="59"
                y="58"
                width="14"
                height="14"
                rx="3.5"
                className="entrada-svg-bloco entrada-svg-bloco-4"
                fill="#22C55E"
              />
            </svg>
          </div>
        </div>

        <div className="entrada-identidade-bloco">
          <h2 className="entrada-sigap-titulo">SIGAP</h2>
          <p className="entrada-sigap-subtitulo">
            Sistema de Gestão de Achados &amp; Perdidos
          </p>
          <p className="entrada-sigap-setor">
            {SETOR_RESPONSAVEL} · {SALA_ENTREGA}
          </p>
        </div>

        <div className="entrada-ifrn-bloco">
          <img
            src="/assets/logos/logo-campus-negativa.png"
            alt={CAMPUS_NOME}
            className="entrada-logo-ifrn"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="entrada-barra-trilha" aria-hidden="true">
          <div className="entrada-barra-preenchimento" />
        </div>

        <button
          type="button"
          className="entrada-btn-pular"
          onClick={iniciarSaida}
          data-testid="entrada-btn-pular"
        >
          <span>Pular apresentação</span>
          <ArrowRight size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
