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
 * filete cromático institucional e placa oficial da marca SIGAP sem ruído visual.
 */
export function Cabecalho({ tema }: CabecalhoProps) {
  const escuro = tema === 'escuro';

  return (
    <header className="cabecalho-visual" aria-label="Identidade visual institucional do SIGAP">
      <div className="cabecalho-borda-institucional" aria-hidden="true" />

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

        <div className="cabecalho-visual-direita">
          <div className="cabecalho-visual-sigap">
            <LogoSigap
              modo="horizontal"
              variante="clara"
              tamanho="sm"
              divisorVertical
            />
          </div>
        </div>
      </div>
    </header>
  );
}
