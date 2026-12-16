import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type {
  FormatoArteInstagram,
  ModuloInfoPostInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
  TemplatePostInstagram,
} from '../types/sigap';
import { formatarDataBrSimples } from '../utils/instagramLogic';
import {
  DivisorTrilhoPost,
  EmblemaOficialPost,
  FundoArquitetonicoPost,
} from './GrafismosPostSigap';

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
  ehCapaResumo?: boolean,
  temLista?: boolean
): number {
  if (ehCapaResumo) return 27;
  if (temLista) return formato === 'story' ? 26 : 22;
  switch (formato) {
    case 'story':
      return temFoto ? 28 : 33;
    case 'quadrado':
      return temFoto ? 22 : 26;
    case 'paisagem':
      return 21;
    default:
      return temFoto ? 24 : 29;
  }
}

function obterModulosPadrao(slide: SlidePostInstagram): ModuloInfoPostInstagram[] {
  if (slide.modulosInfo && slide.modulosInfo.length > 0) {
    return slide.modulosInfo;
  }
  if (slide.ehCapaResumo) {
    return [
      { rotulo: 'Itens no resumo', valor: `${slide.totalItensResumo ?? 0} objeto(s)` },
      { rotulo: 'Mais de 60 dias', valor: `${slide.qtdMais60Dias ?? 0} prioritário(s)` },
      { rotulo: 'Retirada', valor: 'Sala D3 · SEAC' },
    ];
  }
  return [
    { rotulo: 'Localização', valor: slide.local },
    { rotulo: 'Turno', valor: slide.turno },
    { rotulo: 'Data', valor: formatarDataBrSimples(slide.dataAchado) },
  ];
}

function resolverSeloTexto(slide: SlidePostInstagram): string {
  if (slide.seloTexto) return slide.seloTexto;
  if (slide.ehCapaResumo) return 'RESUMO SEMANAL DO ACERVO';
  switch (slide.template) {
    case 'devolvido':
      return 'OBJETO DEVOLVIDO';
    case 'novos_cadastrados':
      return 'NOVOS REGISTROS NO ACERVO';
    case 'aviso':
      return 'COMUNICADO OFICIAL';
    case 'retirada':
      return 'GUIA DE RETIRADA';
    case 'campanha':
      return 'CAMPANHA SIGAP';
    case 'orientacoes':
      return 'COMO USAR O SIGAP';
    default:
      return 'AGUARDANDO DONO';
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

  const templateAtivo: TemplatePostInstagram = slide?.template || 'aguardando';
  const temaAtivo: TemaArteInstagram = slide?.tema || 'escuro';
  const temFoto = Boolean(
    slide &&
      slide.fotoUrl &&
      !slide.documentoPessoal &&
      !slide.ehCapaResumo &&
      templateAtivo === 'aguardando'
  );
  const temLista = Boolean(
    slide &&
      slide.itensListaResumo &&
      slide.itensListaResumo.length > 0 &&
      formato !== 'paisagem'
  );
  const totalSlides = slides.length;
  const mostrarDescricao = Boolean(
    slide &&
      (slide.ehCapaResumo ||
        templateAtivo !== 'aguardando' ||
        (!temFoto &&
          !slide.documentoPessoal &&
          formato !== 'paisagem' &&
          Boolean(slide.descricao)))
  );

  const slideKey = slide
    ? `${slide.itemId}|${templateAtivo}|${temaAtivo}|${slide.codigo}|${slide.nome}|${slide.descricao}|${slide.local}|${slide.turno}|${slide.dataAchado}|${slide.documentoPessoal}|${slide.fotoUrl || ''}|${JSON.stringify(slide.modulosInfo || [])}|${JSON.stringify(slide.itensListaResumo || [])}|${totalSlides}|${indiceSeguro}`
    : '';

  useLayoutEffect(() => {
    const cardEl = cardRef.current;
    const midEl = midRef.current;
    const tituloEl = tituloRef.current;
    if (!cardEl || !midEl || !tituloEl || !slide) return;

    delete cardEl.dataset.logoRodape;
    delete cardEl.dataset.compacto;
    delete cardEl.dataset.clamp3;
    delete cardEl.dataset.ocultarDesc;
    delete cardEl.dataset.ocultarBio;
    delete cardEl.dataset.transbordou;
    tituloEl.style.fontSize = '';

    // 1. Garante nome completo do campus no cabeçalho; move logo IFRN ao rodapé se faltar largura
    const subEl = subRef.current;
    const campusEl = campusLinhaRef.current;
    if (subEl && campusEl) {
      const subLineH = parseFloat(window.getComputedStyle(subEl).lineHeight) || 14;
      const passouDuasLinhas = subEl.scrollHeight > Math.ceil(subLineH * 2.35);
      const campusQuebrouCompacto =
        (formato === 'quadrado' || formato === 'paisagem') &&
        campusEl.getClientRects().length > 1;
      const estourouLargura = subEl.scrollWidth > subEl.clientWidth + 1;

      if (passouDuasLinhas || campusQuebrouCompacto || estourouLargura) {
        cardEl.dataset.logoRodape = 'true';
      }
    }

    // 2. Ajuste automático progressivo (fit-to-box) no miolo
    const estaTransbordando = () => midEl.scrollHeight > midEl.clientHeight;
    let fonteAtual = obterFonteInicialTitulo(
      formato,
      temFoto,
      slide.ehCapaResumo,
      temLista
    );

    if (estaTransbordando()) {
      while (estaTransbordando() && fonteAtual > TITULO_MIN_PX) {
        fonteAtual -= 1;
        tituloEl.style.fontSize = `${fonteAtual}px`;
      }

      if (estaTransbordando()) {
        cardEl.dataset.compacto = 'true';
      }

      if (estaTransbordando()) {
        cardEl.dataset.clamp3 = 'true';
      }

      if (estaTransbordando() && mostrarDescricao) {
        cardEl.dataset.ocultarDesc = 'true';
      }

      if (estaTransbordando() && formato !== 'paisagem') {
        cardEl.dataset.ocultarBio = 'true';
      }
    }

    const transbordou = estaTransbordando();
    cardEl.dataset.transbordou = transbordou ? 'true' : 'false';
    aoAlterarRef.current?.({ transbordou });
  }, [slide, slideKey, formato, temFoto, temLista, mostrarDescricao, versaoFonte]);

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

  const logoCampusSrc =
    temaAtivo === 'claro'
      ? '/assets/logos/logo-campus-color.png'
      : '/assets/logos/logo-campus-negativa.png';
  const seloTexto = resolverSeloTexto(slide);
  const ehDevolvido = templateAtivo === 'devolvido';
  const modulos = obterModulosPadrao(slide);
  const rodapeChamada =
    slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.';
  const rodapeDetalhe =
    slide.rodapeDetalhe || 'Retire na Sala D3 (SEAC) · seg–sex, 07h30–21h00';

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
          className={`ig-art-card ig-art-tema-${temaAtivo} ig-art-tmpl-${templateAtivo} ${classeFormato(formato)}`}
          style={{ transform: `scale(${escala})` }}
          data-testid="instagram-post-preview"
          data-formato={formato}
          data-tema={temaAtivo}
          data-template={templateAtivo}
          data-tem-foto={temFoto ? 'true' : 'false'}
        >
          <div className="ig-art-filete" aria-hidden="true" />
          <FundoArquitetonicoPost formato={formato} tema={temaAtivo} />

          <header className="ig-art-cab">
            <div className="ig-art-cab-esq">
              <EmblemaOficialPost
                tema={temaAtivo}
                compacto={formato === 'paisagem'}
              />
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
              src={logoCampusSrc}
              alt=""
              className="ig-art-campus-logo"
            />
          </header>

          {formato !== 'paisagem' && (
            <DivisorTrilhoPost
              tema={temaAtivo}
              rotulo="COAPAC · SEAC · SALA D3"
            />
          )}

          <div ref={midRef} className="ig-art-mid">
            <div className="ig-art-mid-conteudo">
              <div className="ig-art-selo-linha">
                <span
                  className={`ig-art-selo ${
                    ehDevolvido
                      ? 'ig-art-selo-devolvido'
                      : 'ig-art-selo-institucional'
                  }`}
                >
                  {ehDevolvido ? (
                    <Check size={12} strokeWidth={2.8} aria-hidden="true" />
                  ) : (
                    <span className="ig-art-selo-ponto" aria-hidden="true" />
                  )}
                  <span>{seloTexto}</span>
                </span>

                <span className="ig-art-selo-extra">
                  {totalSlides > 1
                    ? `SLIDE ${String(indiceSeguro + 1).padStart(2, '0')}/${String(totalSlides).padStart(2, '0')}`
                    : '5°47′S · ROCAS'}
                </span>
              </div>

              <div
                className={`ig-art-white-card ${temFoto ? 'tem-foto' : ''} ${temLista ? 'tem-lista' : ''}`.trim()}
              >
                <div className="ig-art-card-barra-topo" aria-hidden="true" />

                {temFoto && slide.fotoUrl && (
                  <div
                    className="ig-art-foto-wrap"
                    role="img"
                    aria-label={`Foto de ${slide.nome}`}
                    style={{ backgroundImage: `url("${slide.fotoUrl}")` }}
                  />
                )}

                <div className="ig-art-cod-linha">
                  <span className="ig-art-cod">
                    <span className="ig-art-cod-marco" aria-hidden="true" />
                    <span>
                      {slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo}
                    </span>
                  </span>
                  <span className="ig-art-cod-sub">
                    {slide.subtituloCodigo ||
                      (slide.documentoPessoal
                        ? 'SIGILO LGPD'
                        : ehDevolvido
                          ? 'VIA LIVRE'
                          : 'CATALOGADO')}
                  </span>
                </div>

                <h3 ref={tituloRef} className="ig-art-titulo">
                  {slide.ehCapaResumo
                    ? slide.nome
                    : slide.documentoPessoal
                      ? templateAtivo === 'devolvido'
                        ? 'Documento pessoal restituído'
                        : 'Documento pessoal'
                      : slide.nome}
                </h3>

                {mostrarDescricao && slide.descricao && (
                  <p className="ig-art-desc">{slide.descricao}</p>
                )}

                {temLista && slide.itensListaResumo && (
                  <ul className="ig-art-lista-novos">
                    {slide.itensListaResumo.map((itemResumo) => (
                      <li key={itemResumo.codigo} className="ig-art-lista-linha">
                        <span className="ig-art-lista-cod">
                          {itemResumo.codigo}
                        </span>
                        <span className="ig-art-lista-nome">
                          {itemResumo.nome}
                        </span>
                        <span className="ig-art-lista-meta">
                          {itemResumo.meta}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}

                <dl
                  className={`ig-art-meta ig-art-meta-cols-${Math.min(3, modulos.length)}`}
                >
                  {modulos.map((mod) => (
                    <div key={mod.rotulo} className="ig-art-meta-celula">
                      <dt>{mod.rotulo}</dt>
                      <dd>{mod.valor}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </div>

          <footer className="ig-art-rod">
            <div className="ig-art-rod-textos">
              <strong>{rodapeChamada}</strong>
              {formato !== 'paisagem' && (
                <>
                  <span>{rodapeDetalhe}</span>
                  <span className="ig-art-rod-bio">
                    Acervo completo: link na bio
                  </span>
                </>
              )}
            </div>
            <img
              src={logoCampusSrc}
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
