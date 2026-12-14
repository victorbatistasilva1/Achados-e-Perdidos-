import { ArrowRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CAMPUS_NOME, SALA_ENTREGA, SETORES_SIGLA } from '../config/instituicao';
import { obterDuracaoAnimacaoEntradaMs } from '../utils/sigapLogic';
import {
  SilhuetaCasaraoIFRN,
  SilhuetaRotundaIFRN,
} from './FachadasCampus';
import { TrilhoHorizonteAnimacao } from './GrafismosSigap';
import { LogoSigap } from './LogoSigap';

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
      <div className="entrada-fachadas-horizonte" aria-hidden="true">
        <SilhuetaCasaraoIFRN className="entrada-fachada-silhueta" />
        <SilhuetaRotundaIFRN className="entrada-fachada-silhueta entrada-fachada-rotunda" />
      </div>
      <div className="entrada-trilho-horizonte" aria-hidden="true">
        <TrilhoHorizonteAnimacao className="entrada-trilho-horizonte-svg" />
      </div>
      <div className="entrada-sigap-palco">
        <div className="entrada-emblema-envoltorio" aria-hidden="true">
          <svg
            className="entrada-rotunda-compasso"
            viewBox="0 0 138 138"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="69" cy="69" r="65" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" strokeOpacity="0.65" />
            <circle cx="69" cy="69" r="57" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.4" />
            <path d="M69 2V12M69 126V136M2 69H12M126 69H136" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
          </svg>
          <div className="entrada-emblema-anel" />
          <div className="entrada-emblema-caixa">
            <LogoSigap modo="emblema" variante="clara" tamanho="xl" animado />
          </div>
        </div>

        <div className="entrada-identidade-bloco">
          <p className="entrada-sigap-conceito-topo">Entre Trilhos e Memórias</p>
          <h2 className="entrada-sigap-titulo">SIGAP</h2>
          <p className="entrada-sigap-subtitulo">
            Sistema de Gestão de Achados &amp; Perdidos
          </p>
          <p className="entrada-sigap-setor">
            {SETORES_SIGLA} · {SALA_ENTREGA} · Campus Natal – Centro Histórico
          </p>
          <p className="entrada-sigap-lema-acoes">
            Encontre · Identifique · Recupere
          </p>
        </div>

        <div className="entrada-ifrn-bloco">
          <img
            src="/assets/logos/logo-campus-negativa.png"
            alt={CAMPUS_NOME}
            width={970}
            height={255}
            decoding="async"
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
