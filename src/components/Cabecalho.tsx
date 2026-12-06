import { CAMPUS_NOME, SALA_ENTREGA, SETORES_SIGLA } from '../config/instituicao';
import { LogoSigap } from './LogoSigap';
import type { TemaSigap } from './MenuLateral';

interface CabecalhoProps {
  tema: TemaSigap;
}

/**
 * Cabeçalho institucional do SIGAP inspirado no Design System do SUAP (IFRN):
 * barra superior limpa com identidade do campus, setor de atendimento e marca SIGAP.
 */
export function Cabecalho({ tema }: CabecalhoProps) {
  const escuro = tema === 'escuro';

  return (
    <header className="cabecalho-visual" aria-label="Identidade visual institucional do SIGAP">
      <div className="cabecalho-visual-interno">
        <div className="cabecalho-visual-ifrn">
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
          <span className="cabecalho-visual-divisor" aria-hidden="true" />
          <div className="cabecalho-visual-inst-texto">
            <span className="cabecalho-visual-campus">{CAMPUS_NOME}</span>
            <span className="cabecalho-visual-setor">
              {SETORES_SIGLA} · {SALA_ENTREGA}
            </span>
          </div>
        </div>

        <div className="cabecalho-visual-sigap">
          <LogoSigap
            modo="horizontal"
            variante={escuro ? 'clara' : 'padrao'}
            tamanho="sm"
          />
        </div>
      </div>
    </header>
  );
}
