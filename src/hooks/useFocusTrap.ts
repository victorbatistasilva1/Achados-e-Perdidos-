import { useEffect, useRef, type RefObject } from 'react';

const SELETOR_FOCAVEIS = [
  'a[href]',
  'area[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

interface EstadoBloqueioFundo {
  contagem: number;
  inertAnterior: boolean;
  ariaHiddenAnterior: string | null;
}

const bloqueiosPorElemento = new Map<HTMLElement, EstadoBloqueioFundo>();
let contagemBloqueioRolagem = 0;
let overflowHtmlAnterior = '';
let overflowBodyAnterior = '';

function adquirirBloqueioRolagem(): void {
  if (typeof document === 'undefined') return;
  if (contagemBloqueioRolagem === 0) {
    overflowHtmlAnterior = document.documentElement.style.overflow;
    overflowBodyAnterior = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
  }
  contagemBloqueioRolagem += 1;
}

function liberarBloqueioRolagem(): void {
  if (typeof document === 'undefined' || contagemBloqueioRolagem === 0) return;
  contagemBloqueioRolagem -= 1;
  if (contagemBloqueioRolagem === 0) {
    document.documentElement.style.overflow = overflowHtmlAnterior;
    document.body.style.overflow = overflowBodyAnterior;
  }
}

function obterIrmaosParaIsolar(container: HTMLElement): HTMLElement[] {
  if (typeof document === 'undefined') return [];
  const filhosBody = Array.from(document.body.children).filter(
    (el): el is HTMLElement => el instanceof HTMLElement
  );
  const elementos: HTMLElement[] = [];

  for (const filho of filhosBody) {
    if (filho === container || filho.contains(container)) {
      continue;
    }
    const tag = filho.tagName.toLowerCase();
    if (tag === 'script' || tag === 'style' || tag === 'link') {
      continue;
    }
    if (
      filho.hasAttribute('role') &&
      (filho.getAttribute('role') === 'dialog' ||
        filho.getAttribute('role') === 'alertdialog')
    ) {
      continue;
    }
    if (filho.querySelector('[role="dialog"], [role="alertdialog"]')) {
      continue;
    }
    elementos.push(filho);
  }

  return elementos;
}

function adquirirIsolamentoFundo(container: HTMLElement): () => void {
  const alvos = obterIrmaosParaIsolar(container);
  for (const alvo of alvos) {
    const atual = bloqueiosPorElemento.get(alvo);
    if (atual) {
      atual.contagem += 1;
    } else {
      bloqueiosPorElemento.set(alvo, {
        contagem: 1,
        inertAnterior: alvo.inert,
        ariaHiddenAnterior: alvo.getAttribute('aria-hidden'),
      });
      alvo.inert = true;
      alvo.setAttribute('aria-hidden', 'true');
    }
  }

  return () => {
    for (const alvo of alvos) {
      const atual = bloqueiosPorElemento.get(alvo);
      if (!atual) continue;
      atual.contagem -= 1;
      if (atual.contagem <= 0) {
        alvo.inert = atual.inertAnterior;
        if (atual.ariaHiddenAnterior === null) {
          alvo.removeAttribute('aria-hidden');
        } else {
          alvo.setAttribute('aria-hidden', atual.ariaHiddenAnterior);
        }
        bloqueiosPorElemento.delete(alvo);
      }
    }
  };
}

function elementoVisivelEFocavel(el: HTMLElement): boolean {
  if (el.hasAttribute('disabled') || el.closest('[inert]')) {
    return false;
  }
  const estilo = window.getComputedStyle(el);
  if (estilo.display === 'none' || estilo.visibility === 'hidden') {
    return false;
  }
  return el.getClientRects().length > 0;
}

function obterElementosFocaveis(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(SELETOR_FOCAVEIS)
  ).filter(elementoVisivelEFocavel);
}

export interface UseFocusTrapOptions {
  /** Ativa o controle de foco, bloqueio de rolagem e isolamento do fundo. */
  ativo: boolean;
  /** Elemento raiz do diálogo (ex.: elemento com role="dialog" ou role="alertdialog"). */
  containerRef: RefObject<HTMLElement | null>;
  /** Callback acionado ao pressionar Escape quando podeFechar for verdadeiro. */
  aoFechar?: () => void;
  /** Permite fechamento via Escape (padrão: true). */
  podeFechar?: boolean;
  /** Referência opcional ao elemento que deve receber o foco inicial ao abrir. */
  focoInicialRef?: RefObject<HTMLElement | null>;
  /** Chave auxiliar para reposicionar o foco quando o conteúdo interno do diálogo mudar de etapa. */
  focoChave?: unknown;
  /** Restaura o foco ao elemento que abriu o diálogo ao fechar (padrão: true). */
  restaurarFoco?: boolean;
}

/**
 * Hook reutilizável de acessibilidade para diálogos modais:
 * - Direciona o foco inicial para o interior do diálogo
 * - Mantém Tab e Shift+Tab presos em ciclo dentro do diálogo
 * - Fecha com Escape quando permitido
 * - Isola elementos de fundo via inert/aria-hidden
 * - Bloqueia a rolagem do documento enquanto aberto
 * - Restaura o foco ao elemento disparador ao fechar
 */
export function useFocusTrap({
  ativo,
  containerRef,
  aoFechar,
  podeFechar = true,
  focoInicialRef,
  focoChave,
  restaurarFoco = true,
}: UseFocusTrapOptions): void {
  const elementoRetornoRef = useRef<HTMLElement | null>(null);
  const eraAtivoRef = useRef(false);
  const aoFecharRef = useRef(aoFechar);
  aoFecharRef.current = aoFechar;

  if (ativo && !eraAtivoRef.current && typeof document !== 'undefined') {
    const ativoNaAbertura = document.activeElement;
    if (
      ativoNaAbertura instanceof HTMLElement &&
      !containerRef.current?.contains(ativoNaAbertura)
    ) {
      elementoRetornoRef.current = ativoNaAbertura;
    }
  }
  eraAtivoRef.current = ativo;

  // Bloqueio de rolagem, isolamento de fundo e captura/restauração do foco de origem
  useEffect(() => {
    if (!ativo) return;
    const container = containerRef.current;
    if (!container) return;

    if (!elementoRetornoRef.current) {
      const ativoAntes = document.activeElement;
      if (
        ativoAntes instanceof HTMLElement &&
        !container.contains(ativoAntes)
      ) {
        elementoRetornoRef.current = ativoAntes;
      }
    }

    adquirirBloqueioRolagem();
    const liberarFundo = adquirirIsolamentoFundo(container);

    return () => {
      liberarFundo();
      liberarBloqueioRolagem();

      if (restaurarFoco) {
        const destino = elementoRetornoRef.current;
        elementoRetornoRef.current = null;
        if (
          destino &&
          destino.isConnected &&
          typeof destino.focus === 'function'
        ) {
          destino.focus();
          if (document.activeElement !== destino) {
            window.setTimeout(() => {
              if (destino.isConnected) {
                destino.focus();
              }
            }, 0);
          }
        }
      } else {
        elementoRetornoRef.current = null;
      }
    };
  }, [ativo, containerRef, restaurarFoco]);

  // Foco inicial ao abrir ou ao avançar etapa interna do modal
  useEffect(() => {
    if (!ativo) return;
    const container = containerRef.current;
    if (!container) return;

    const aplicarFocoInicial = () => {
      if (!container.isConnected) return;

      const candidatoPreferido = focoInicialRef?.current;
      if (
        candidatoPreferido &&
        container.contains(candidatoPreferido) &&
        elementoVisivelEFocavel(candidatoPreferido)
      ) {
        candidatoPreferido.focus();
        return;
      }

      const comAutofocus = container.querySelector<HTMLElement>('[autofocus]');
      if (comAutofocus && elementoVisivelEFocavel(comAutofocus)) {
        comAutofocus.focus();
        return;
      }

      const focaveis = obterElementosFocaveis(container);
      if (focaveis.length > 0) {
        focaveis[0].focus();
        return;
      }

      if (!container.hasAttribute('tabindex')) {
        container.setAttribute('tabindex', '-1');
      }
      container.focus();
    };

    aplicarFocoInicial();
    const frameId = window.requestAnimationFrame(() => {
      if (
        container.isConnected &&
        (!document.activeElement || !container.contains(document.activeElement))
      ) {
        aplicarFocoInicial();
      }
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [ativo, containerRef, focoInicialRef, focoChave]);

  // Armadilha de teclado (Tab / Shift+Tab / Escape)
  useEffect(() => {
    if (!ativo) return;

    function aoPressionarTecla(evento: KeyboardEvent) {
      const container = containerRef.current;
      if (!container) return;

      if (evento.key === 'Escape') {
        if (podeFechar && aoFecharRef.current) {
          evento.preventDefault();
          evento.stopPropagation();
          aoFecharRef.current();
        }
        return;
      }

      if (evento.key !== 'Tab') return;

      const focaveis = obterElementosFocaveis(container);
      if (focaveis.length === 0) {
        evento.preventDefault();
        if (!container.hasAttribute('tabindex')) {
          container.setAttribute('tabindex', '-1');
        }
        container.focus();
        return;
      }

      const primeiro = focaveis[0];
      const ultimo = focaveis[focaveis.length - 1];
      const atual =
        document.activeElement instanceof HTMLElement
          ? document.activeElement
          : null;

      if (!atual || !container.contains(atual)) {
        evento.preventDefault();
        (evento.shiftKey ? ultimo : primeiro).focus();
        return;
      }

      if (focaveis.length === 1) {
        evento.preventDefault();
        primeiro.focus();
        return;
      }

      if (evento.shiftKey && atual === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && atual === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [ativo, containerRef, podeFechar]);
}
