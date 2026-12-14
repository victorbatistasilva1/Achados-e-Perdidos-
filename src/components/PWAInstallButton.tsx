import {
  ChevronRight,
  Download,
  PlusSquare,
  Share,
  Smartphone,
  WifiOff,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variante?: 'cabecalho' | 'menu' | 'icone';
  aoClicarAntes?: () => void;
}

export function PWAInstallButton({
  variante = 'cabecalho',
  aoClicarAntes,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [mostrarGuiaIOS, setMostrarGuiaIOS] = useState(false);
  const btnOrigemRef = useRef<HTMLButtonElement | null>(null);
  const btnFecharRef = useRef<HTMLButtonElement | null>(null);

  const fecharGuia = useCallback(() => {
    setMostrarGuiaIOS(false);
    window.setTimeout(() => {
      btnOrigemRef.current?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    if (!mostrarGuiaIOS) return;
    btnFecharRef.current?.focus();
    function aoPressionarEsc(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        fecharGuia();
      }
    }
    document.addEventListener('keydown', aoPressionarEsc);
    return () => document.removeEventListener('keydown', aoPressionarEsc);
  }, [mostrarGuiaIOS, fecharGuia]);

  if (isInstalled || (!isInstallable && !isIOS)) {
    return null;
  }

  function aoAcionar() {
    aoClicarAntes?.();
    if (isInstallable) {
      void install();
      return;
    }
    if (isIOS) {
      setMostrarGuiaIOS(true);
    }
  }

  const classeBotao =
    variante === 'menu'
      ? 'painel-lateral-item'
      : variante === 'icone'
        ? 'painel-lateral-btn-icone'
        : 'cabecalho-btn-instalar';

  const textoAcao = isIOS && !isInstallable ? 'Atalho no iPhone' : 'Instalar app';

  return (
    <>
      <button
        ref={btnOrigemRef}
        type="button"
        className={classeBotao}
        onClick={aoAcionar}
        aria-label="Adicionar SIGAP à tela inicial do dispositivo"
        title="Adicionar SIGAP à tela inicial"
        data-testid={`btn-instalar-pwa-${variante}`}
      >
        {variante === 'menu' ? (
          <>
            <span className="painel-lateral-item-esq">
              <Download size={17} aria-hidden="true" />
              <span>{textoAcao}</span>
            </span>
            <ChevronRight size={14} aria-hidden="true" />
          </>
        ) : variante === 'icone' ? (
          <Download size={17} aria-hidden="true" />
        ) : (
          <>
            <Smartphone size={15} aria-hidden="true" />
            <span>{textoAcao}</span>
          </>
        )}
      </button>

      {mostrarGuiaIOS &&
        createPortal(
          <div
            className="modal-fundo"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                fecharGuia();
              }
            }}
          >
            <div
              className="modal-cartao pwa-ios-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-ios-titulo"
              aria-describedby="pwa-ios-descricao"
            >
              <div className="modal-cabecalho">
                <div className="pwa-ios-cabecalho-info">
                  <img
                    src="/apple-touch-icon.png"
                    alt="Ícone do aplicativo SIGAP"
                    width={48}
                    height={48}
                    className="pwa-ios-icone-previa"
                  />
                  <div>
                    <h2 id="pwa-ios-titulo" className="modal-titulo">
                      Adicionar SIGAP à Tela de Início
                    </h2>
                    <p className="pwa-ios-subtitulo">iPhone e iPad (Safari)</p>
                  </div>
                </div>
                <button
                  ref={btnFecharRef}
                  type="button"
                  className="tutorial-btn-fechar"
                  onClick={fecharGuia}
                  aria-label="Fechar instruções de instalação"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <p id="pwa-ios-descricao" className="pwa-ios-texto">
                Crie um atalho com o ícone oficial do SIGAP para abrir o sistema em tela cheia diretamente da tela inicial:
              </p>

              <ol className="pwa-ios-passos">
                <li>
                  <span className="pwa-ios-passo-icone" aria-hidden="true">
                    <Share size={17} />
                  </span>
                  <span>
                    Toque no botão <strong>Compartilhar</strong> na barra inferior do Safari.
                  </span>
                </li>
                <li>
                  <span className="pwa-ios-passo-icone" aria-hidden="true">
                    <PlusSquare size={17} />
                  </span>
                  <span>
                    Role as opções e toque em <strong>Adicionar à Tela de Início</strong>, depois confirme em <strong>Adicionar</strong>.
                  </span>
                </li>
              </ol>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-primario"
                  onClick={fecharGuia}
                >
                  Entendi
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      className="pwa-offline-aviso"
      role="status"
      aria-live="polite"
      data-testid="pwa-offline-aviso"
    >
      <WifiOff size={15} aria-hidden="true" />
      <span>Modo offline — exibindo conteúdo em cache.</span>
    </div>
  );
}
