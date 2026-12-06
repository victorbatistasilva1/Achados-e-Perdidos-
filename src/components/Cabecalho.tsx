import { CAMPUS_NOME, SALA_ENTREGA, SETORES_SIGLA } from '../config/instituicao';
import { MarcaGeometricaIFRN, ParticulasDecorativas } from './Ilustracoes3D';
import { LogoSigap } from './LogoSigap';

/**
 * Cabeçalho exclusivamente visual e institucional do SIGAP.
 * Sem opções de navegação: exibe a identidade oficial do IFRN
 * Campus Natal – Centro Histórico integrada à nova marca tecnológica do SIGAP.
 */
export function Cabecalho() {
  return (
    <header className="cabecalho-visual" aria-label="Identidade visual institucional do SIGAP">
      <ParticulasDecorativas variante="clara" />
      <MarcaGeometricaIFRN className="cabecalho-visual-geometria" />

      <div className="cabecalho-visual-interno">
        <div className="cabecalho-visual-ifrn">
          <img
            src="/assets/logos/logo-campus-negativa.png"
            alt={CAMPUS_NOME}
            className="cabecalho-visual-logo-ifrn"
            referrerPolicy="no-referrer"
          />
          <span className="cabecalho-visual-divisor" aria-hidden="true" />
          <div className="cabecalho-visual-inst-texto">
            <span className="cabecalho-visual-campus">{CAMPUS_NOME}</span>
            <span className="cabecalho-visual-setor">
              {SETORES_SIGLA} · {SALA_ENTREGA}
            </span>
          </div>
        </div>

        <div className="cabecalho-visual-ponte" aria-hidden="true">
          <svg
            viewBox="0 0 120 24"
            className="cabecalho-visual-ponte-svg"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient id="sigapHeaderBridge" x1="0" y1="12" x2="120" y2="12" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#86EFAC" stopOpacity="0.15" />
                <stop offset="50%" stopColor="#34D399" stopOpacity="0.72" />
                <stop offset="100%" stopColor="#F87171" stopOpacity="0.5" />
              </linearGradient>
            </defs>
            <path
              d="M4 12H46L54 6L66 18L74 12H116"
              stroke="url(#sigapHeaderBridge)"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="4" cy="12" r="2.5" fill="#86EFAC" fillOpacity="0.7" />
            <circle cx="60" cy="12" r="3" fill="#34D399" />
            <circle cx="116" cy="12" r="2.5" fill="#EF4444" />
          </svg>
        </div>

        <div className="cabecalho-visual-sigap">
          <LogoSigap modo="horizontal" variante="clara" tamanho="md" />
        </div>
      </div>
    </header>
  );
}
