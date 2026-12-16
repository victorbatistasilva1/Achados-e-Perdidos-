import { Bell, Menu, X } from 'lucide-react';
import type { RefObject } from 'react';
import {
  CAMPUS_NOME,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_SIGLA,
} from '../config/instituicao';
import { TrilhaCabecalhoFerroviaria } from './GrafismosSigap';
import { LogoSigap } from './LogoSigap';
import type { TemaSigap } from './MenuLateral';
import { PWAInstallButton } from './PWAInstallButton';

interface CabecalhoProps {
  tema: TemaSigap;
  menuAberto?: boolean;
  aoAlternarMenuMobile?: () => void;
  btnMenuMobileRef?: RefObject<HTMLButtonElement | null>;
  exibirNotificacoesAdmin?: boolean;
  totalAlegacoesPendentes?: number;
  totalAlertasInstagram?: number;
  totalItensMais60Dias?: number;
  painelNotificacoesAberto?: boolean;
  aoAbrirNotificacoes?: () => void;
  btnNotificacoesRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Cabeçalho institucional do SIGAP: combina identidade oficial do campus,
 * filete cromático institucional, acionador móvel integrado, sino administrativo e placa oficial da marca SIGAP.
 */
export function Cabecalho({
  tema,
  menuAberto = false,
  aoAlternarMenuMobile,
  btnMenuMobileRef,
  exibirNotificacoesAdmin = false,
  totalAlegacoesPendentes = 0,
  totalAlertasInstagram = 0,
  totalItensMais60Dias = 0,
  painelNotificacoesAberto = false,
  aoAbrirNotificacoes,
  btnNotificacoesRef,
}: CabecalhoProps) {
  const escuro = tema === 'escuro';
  const totalNotificacoes = totalAlegacoesPendentes + totalAlertasInstagram;

  const labelSino = [
    'Notificações administrativas',
    totalAlegacoesPendentes > 0
      ? `${totalAlegacoesPendentes} alegação(ões) pendente(s)`
      : 'nenhuma alegação pendente',
    totalAlertasInstagram > 0
      ? `${totalAlertasInstagram} alerta(s) do Instagram`
      : null,
    totalItensMais60Dias > 0
      ? `${totalItensMais60Dias} objeto(s) há mais de 60 dias`
      : null,
  ]
    .filter(Boolean)
    .join(' — ');

  return (
    <header className="cabecalho-visual" aria-label="Identidade visual institucional do SIGAP">
      <div className="cabecalho-borda-institucional" aria-hidden="true" />

      <div className="cabecalho-visual-interno">
        <div className="cabecalho-visual-ifrn">
          {aoAlternarMenuMobile && (
            <button
              ref={btnMenuMobileRef}
              type="button"
              className="cabecalho-btn-menu-mobile"
              onClick={aoAlternarMenuMobile}
              aria-expanded={menuAberto}
              aria-controls="painel-lateral-sigap"
              aria-label={menuAberto ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
              data-testid="btn-menu-mobile"
            >
              {menuAberto ? (
                <X size={18} aria-hidden="true" />
              ) : (
                <Menu size={18} aria-hidden="true" />
              )}
              <span className="cabecalho-btn-menu-mobile-texto">Menu</span>
            </button>
          )}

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
              width={970}
              height={255}
              decoding="async"
              fetchPriority="high"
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
          <PWAInstallButton variante="cabecalho" />

          {exibirNotificacoesAdmin && aoAbrirNotificacoes && (
            <button
              ref={btnNotificacoesRef}
              type="button"
              className={`cabecalho-btn-sino ${
                totalNotificacoes > 0 ? 'cabecalho-btn-sino-pendente' : ''
              }`.trim()}
              onClick={aoAbrirNotificacoes}
              aria-expanded={painelNotificacoesAberto}
              aria-label={labelSino}
              title={labelSino}
              data-testid="btn-notificacoes-admin"
            >
              <Bell size={19} className="cabecalho-sino-icone" aria-hidden="true" />
              {totalNotificacoes > 0 && (
                <span
                  className="cabecalho-sino-badge"
                  data-testid="badge-alegacoes-pendentes"
                >
                  {totalNotificacoes > 99 ? '99+' : totalNotificacoes}
                </span>
              )}
              {totalItensMais60Dias > 0 && (
                <span
                  className="cabecalho-sino-alerta-60d"
                  title={`${totalItensMais60Dias} objeto(s) há mais de 60 dias`}
                >
                  +60d
                </span>
              )}
            </button>
          )}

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

      <TrilhaCabecalhoFerroviaria />
    </header>
  );
}

