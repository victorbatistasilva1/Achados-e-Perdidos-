import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type {
  FormatoArteInstagram,
  SlidePostInstagram,
} from '../types/sigap';
import { formatarDataBrSimples } from '../utils/instagramLogic';

export interface EstadoAjustePreviewInstagram {
  transbordou: boolean;
}

interface InstagramPostPreviewProps {
  slides: readonly SlidePostInstagram[];
  formato: FormatoArteInstagram;
  slideAtivo: number;
  larguraMaxima?: number;
  aoMudarSlide?: (novoIndice: number) => void;
  aoAlterarEstadoAjuste?: (estado: EstadoAjustePreviewInstagram) => void;
}

const LARGURA_BASE_540 = 540;
const TITULO_MIN_PX = 20;

const ALTURAS_BASE_540: Record<FormatoArteInstagram, number> = {
  feed: 675,
  quadrado: 540,
  story: 960,
  paisagem: 283,
};

function classeFormato(formato: FormatoArteInstagram): string {
  switch (formato) {
    case 'quadrado':
      return 'ig-art-quad';
    case 'story':
      return 'ig-art-story';
    case 'paisagem':
      return 'ig-art-pais';
    default:
      return 'ig-art-feed';
  }
}

function obterFonteInicialTitulo(
  formato: FormatoArteInstagram,
  temFoto: boolean,
  ehCapaResumo?: boolean
): number {
  if (ehCapaResumo) return 28;
  switch (formato) {
    case 'story':
      return temFoto ? 29 : 34;
    case 'quadrado':
      return temFoto ? 23 : 27;
    case 'paisagem':
      return 21;
    default:
      return temFoto ? 25 : 30;
  }
}

export function InstagramPostPreview({
  slides,
  formato,
  slideAtivo,
  larguraMaxima,
  aoMudarSlide,
  aoAlterarEstadoAjuste,
}: InstagramPostPreviewProps) {
  const indiceSeguro = Math.min(
    Math.max(0, slideAtivo),
    Math.max(0, slides.length - 1)
  );
  const slide = slides[indiceSeguro];

  const molduraRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLDivElement | null>(null);
  const tituloRef = useRef<HTMLHeadingElement | null>(null);
  const subRef = useRef<HTMLSpanElement | null>(null);
  const campusLinhaRef = useRef<HTMLSpanElement | null>(null);
  const aoAlterarRef = useRef(aoAlterarEstadoAjuste);
  aoAlterarRef.current = aoAlterarEstadoAjuste;

  const [larguraContainer, setLarguraContainer] = useState(() =>
    typeof window !== 'undefined'
      ? Math.min(460, Math.max(120, window.innerWidth - 72))
      : 460
  );
  const [versaoFonte, setVersaoFonte] = useState(0);

  useEffect(() => {
    const el = molduraRef.current;
    if (!el) return;

    const atualizar = () => {
      const w = el.clientWidth;
      if (w > 0) setLarguraContainer(w);
    };
    atualizar();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => atualizar());
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let ativo = true;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (ativo) setVersaoFonte((v) => v + 1);
      });
    }
    return () => {
      ativo = false;
    };
  }, []);

  const temFoto = Boolean(
    slide && slide.fotoUrl && !slide.documentoPessoal && !slide.ehCapaResumo
  );
  const totalSlides = slides.length;
  const mostrarDescricao = Boolean(
    slide &&
      (slide.ehCapaResumo ||
        (!temFoto &&
          !slide.documentoPessoal &&
          formato !== 'paisagem' &&
          Boolean(slide.descricao)))
  );

  const slideKey = slide
    ? `${slide.itemId}|${slide.codigo}|${slide.nome}|${slide.descricao}|${slide.local}|${slide.turno}|${slide.dataAchado}|${slide.documentoPessoal}|${slide.fotoUrl || ''}|${totalSlides}|${indiceSeguro}`
    : '';

  useLayoutEffect(() => {
    const cardEl = cardRef.current;
    const midEl = midRef.current;
    const tituloEl = tituloRef.current;
    if (!cardEl || !midEl || !tituloEl || !slide) return;

    // 1. Limpa ajustes anteriores para medir a partir do estado padrão na escala de 540px
    delete cardEl.dataset.logoRodape;
    delete cardEl.dataset.compacto;
    delete cardEl.dataset.clamp3;
    delete cardEl.dataset.ocultarDesc;
    delete cardEl.dataset.ocultarBio;
    delete cardEl.dataset.transbordou;
    tituloEl.style.fontSize = '';

    // 2. Cabeçalho: garante subtítulo completo; move logo do IFRN ao rodapé se faltar espaço
    const subEl = subRef.current;
    const campusEl = campusLinhaRef.current;
    if (subEl && campusEl) {
      const subLineH = parseFloat(window.getComputedStyle(subEl).lineHeight) || 14.3;
      const passouDuasLinhas = subEl.scrollHeight > Math.ceil(subLineH * 2.35);
      const campusQuebrouCompacto =
        (formato === 'quadrado' || formato === 'paisagem') &&
        campusEl.getClientRects().length > 1;
      const estourouLargura = subEl.scrollWidth > subEl.clientWidth + 1;

      if (passouDuasLinhas || campusQuebrouCompacto || estourouLargura) {
        cardEl.dataset.logoRodape = 'true';
      }
    }

    // 3. Ajuste automático de conteúdo (fit-to-box) no miolo
    const estaTransbordando = () => midEl.scrollHeight > midEl.clientHeight;
    let fonteAtual = obterFonteInicialTitulo(
      formato,
      temFoto,
      slide.ehCapaResumo
    );

    if (estaTransbordando()) {
      // (1) Reduzir gradualmente a fonte do nome do objeto até o mínimo de 20px (escala 540px)
      while (estaTransbordando() && fonteAtual > TITULO_MIN_PX) {
        fonteAtual -= 1;
        tituloEl.style.fontSize = `${fonteAtual}px`;
      }

      // (2) Reduzir espaçamentos internos do cartão e entre linhas
      if (estaTransbordando()) {
        cardEl.dataset.compacto = 'true';
      }

      // (3) Limitar o nome a 3 linhas com reticências (line-clamp)
      if (estaTransbordando()) {
        cardEl.dataset.clamp3 = 'true';
      }

      // (4) Ocultar a descrição
      if (estaTransbordando() && mostrarDescricao) {
        cardEl.dataset.ocultarDesc = 'true';
      }

      // Fallback do rodapé (Requisito D): remover "Acervo completo: link na bio" se ainda precisar de espaço
      if (estaTransbordando() && formato !== 'paisagem') {
        cardEl.dataset.ocultarBio = 'true';
      }
    }

    const transbordou = estaTransbordando();
    cardEl.dataset.transbordou = transbordou ? 'true' : 'false';
    aoAlterarRef.current?.({ transbordou });
  }, [slide, slideKey, formato, temFoto, mostrarDescricao, versaoFonte]);

  if (!slide) return null;

  const alturaBase540 = ALTURAS_BASE_540[formato];
  const larguraMaxPadrao =
    formato === 'story' ? 340 : formato === 'quadrado' ? 430 : 480;
  const larguraMaxVisual = larguraMaxima ?? larguraMaxPadrao;
  const escala = Math.min(
    1,
    Math.max(120, larguraContainer) / LARGURA_BASE_540,
    larguraMaxVisual / LARGURA_BASE_540
  );

  return (
    <div className="ig-preview-moldura" ref={molduraRef}>
      <div
        className="ig-preview-viewport"
        style={{
          width: `${Math.round(LARGURA_BASE_540 * escala)}px`,
          height: `${Math.round(alturaBase540 * escala)}px`,
        }}
      >
        <div
          ref={cardRef}
          className={`ig-art-card ${classeFormato(formato)}`}
          style={{ transform: `scale(${escala})` }}
          data-testid="instagram-post-preview"
          data-formato={formato}
          data-tem-foto={temFoto ? 'true' : 'false'}
        >
          <div className="ig-art-filete" aria-hidden="true" />

          <header className="ig-art-cab">
            <div className="ig-art-cab-esq">
              <span className="ig-art-logo">SIGAP</span>
              <span ref={subRef} className="ig-art-sub">
                Achados &amp; Perdidos
                <br />
                <span ref={campusLinhaRef} className="ig-art-sub-campus">
                  IFRN Campus Natal – Centro Histórico
                </span>
              </span>
            </div>
            <img
              src="/assets/logos/logo-campus-negativa.png"
              alt=""
              className="ig-art-campus-logo"
            />
          </header>

          <div ref={midRef} className="ig-art-mid">
            <div className="ig-art-mid-conteudo">
              <div className="ig-art-selo-linha">
                <span className="ig-art-selo ig-art-selo-aguardando">
                  {slide.ehCapaResumo
                    ? 'RESUMO SEMANAL DO ACERVO'
                    : 'AGUARDANDO DONO'}
                </span>
                {totalSlides > 1 && (
                  <span className="ig-art-selo-extra">
                    Slide {indiceSeguro + 1} de {totalSlides}
                  </span>
                )}
              </div>

              <div
                className={`ig-art-white-card ${temFoto ? 'tem-foto' : ''}`.trim()}
              >
                {temFoto && slide.fotoUrl && (
                  <div
                    className="ig-art-foto-wrap"
                    role="img"
                    aria-label={`Foto de ${slide.nome}`}
                    style={{ backgroundImage: `url("${slide.fotoUrl}")` }}
                  />
                )}

                <span className="ig-art-cod">
                  {slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo}
                </span>

                <h3 ref={tituloRef} className="ig-art-titulo">
                  {slide.ehCapaResumo
                    ? slide.nome
                    : slide.documentoPessoal
                      ? 'Documento pessoal'
                      : slide.nome}
                </h3>

                {mostrarDescricao && (
                  <p className="ig-art-desc">{slide.descricao}</p>
                )}

                {slide.ehCapaResumo ? (
                  <dl className="ig-art-meta">
                    <div>
                      <dt>Itens no resumo:</dt>
                      <dd>{slide.totalItensResumo ?? 0} objeto(s)</dd>
                    </div>
                    <div>
                      <dt>Mais de 60 dias:</dt>
                      <dd>{slide.qtdMais60Dias ?? 0} prioritário(s)</dd>
                    </div>
                  </dl>
                ) : (
                  <dl className="ig-art-meta">
                    <div>
                      <dt>Achado em:</dt>
                      <dd>{slide.local}</dd>
                    </div>
                    <div>
                      <dt>Turno:</dt>
                      <dd>{slide.turno}</dd>
                    </div>
                    <div>
                      <dt>Data:</dt>
                      <dd>{formatarDataBrSimples(slide.dataAchado)}</dd>
                    </div>
                  </dl>
                )}
              </div>
            </div>
          </div>

          <footer className="ig-art-rod">
            <div className="ig-art-rod-textos">
              <strong>ENCONTRE. IDENTIFIQUE. RECUPERE.</strong>
              {formato !== 'paisagem' && (
                <>
                  <span>
                    É seu? Retire na Sala D3 · seg–sex, 07h30–21h00
                  </span>
                  <span className="ig-art-rod-bio">
                    Acervo completo: link na bio
                  </span>
                </>
              )}
            </div>
            <img
              src="/assets/logos/logo-campus-negativa.png"
              alt=""
              className="ig-art-rod-logo"
            />
          </footer>
        </div>
      </div>

      {totalSlides > 1 && aoMudarSlide && (
        <div className="ig-carrossel-controle">
          <button
            type="button"
            className="btn-secundario btn-compacto"
            disabled={indiceSeguro <= 0}
            onClick={() => aoMudarSlide(indiceSeguro - 1)}
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Slide anterior</span>
          </button>
          <span className="ig-carrossel-paginacao">
            {indiceSeguro + 1} / {totalSlides}
          </span>
          <button
            type="button"
            className="btn-secundario btn-compacto"
            disabled={indiceSeguro >= totalSlides - 1}
            onClick={() => aoMudarSlide(indiceSeguro + 1)}
          >
            <span>Próximo slide</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
