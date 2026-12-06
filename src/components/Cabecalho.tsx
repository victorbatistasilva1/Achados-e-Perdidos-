import {
  CAMPUS_NOME,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_SIGLA,
} from '../config/instituicao';
import { LogoSigap } from './LogoSigap';
import type { TemaSigap } from './MenuLateral';

interface CabecalhoProps {
  tema: TemaSigap;
}

/**
 * Cabeçalho institucional do SIGAP: combina identidade oficial do campus,
 * filete cromático verde e carmim do IFRN, traço arquitetônico sutil da
 * rotunda do Campus Centro Histórico e placa óptica da marca SIGAP.
 */
export function Cabecalho({ tema }: CabecalhoProps) {
  const escuro = tema === 'escuro';

  return (
    <header className="cabecalho-visual" aria-label="Identidade visual institucional do SIGAP">
      <div className="cabecalho-borda-institucional" aria-hidden="true" />

      <svg
        className="cabecalho-traco-arquitetonico"
        viewBox="0 0 280 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M64 120C64 62.562 110.562 16 168 16C225.438 16 272 62.562 272 120"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M98 120C98 81.34 129.34 50 168 50C206.66 50 238 81.34 238 120"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="4 4"
        />
        <path
          d="M132 120C132 100.118 148.118 84 168 84C187.882 84 204 100.118 204 120"
          stroke="currentColor"
          strokeWidth="1"
        />
        <rect x="24" y="28" width="10" height="10" rx="2" fill="currentColor" opacity="0.55" />
        <rect x="24" y="43" width="10" height="10" rx="2" fill="currentColor" opacity="0.3" />
        <rect x="39" y="28" width="10" height="10" rx="2" fill="currentColor" opacity="0.3" />
      </svg>

      <div className="cabecalho-visual-interno">
        <div className="cabecalho-visual-ifrn">
          <a
            href={PORTAL_CAMPUS_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="link-logo-campus"
            aria-label={`Abrir site oficial do ${CAMPUS_NOME}`}
            title={`Abrir site oficial do ${CAMPUS_NOME}`}
          >
            <img
              src={
                escuro
                  ? '/assets/logos/logo-campus-negativa.png'
                  : '/assets/logos/logo-campus-color.png'
              }
              alt={CAMPUS_NOME}
              className="cabecalho-visual-logo-ifrn"
              referrerPolicy="no-referrer"
            />
          </a>

          <span className="cabecalho-visual-divisor" aria-hidden="true" />

          <div className="cabecalho-visual-inst-texto">
            <span className="cabecalho-visual-campus">{CAMPUS_NOME}</span>
            <span className="cabecalho-visual-setor">
              {SETORES_SIGLA} · Atendimento presencial na {SALA_ENTREGA} · 07h30–21h00
            </span>
          </div>
        </div>

        <div className="cabecalho-visual-sigap">
          <LogoSigap
            modo="horizontal"
            variante="clara"
            tamanho="sm"
          />
        </div>
      </div>
    </header>
  );
}
