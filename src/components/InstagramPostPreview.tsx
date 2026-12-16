import { ChevronLeft, ChevronRight } from 'lucide-react';
import type {
  FormatoArteInstagram,
  SlidePostInstagram,
} from '../types/sigap';
import { formatarDataBrSimples } from '../utils/instagramLogic';

interface InstagramPostPreviewProps {
  slides: readonly SlidePostInstagram[];
  formato: FormatoArteInstagram;
  slideAtivo: number;
  aoMudarSlide?: (novoIndice: number) => void;
}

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

export function InstagramPostPreview({
  slides,
  formato,
  slideAtivo,
  aoMudarSlide,
}: InstagramPostPreviewProps) {
  const indiceSeguro = Math.min(Math.max(0, slideAtivo), Math.max(0, slides.length - 1));
  const slide = slides[indiceSeguro];
  if (!slide) return null;

  const temFoto = Boolean(slide.fotoUrl && !slide.documentoPessoal && !slide.ehCapaResumo);
  const totalSlides = slides.length;
  const mostrarDescricao =
    slide.ehCapaResumo || (!temFoto && !slide.documentoPessoal && formato !== 'paisagem' && Boolean(slide.descricao));

  return (
    <div className="ig-preview-moldura">
      <div
        className={`ig-art-card ${classeFormato(formato)}`}
        data-testid="instagram-post-preview"
        data-formato={formato}
        data-tem-foto={temFoto ? 'true' : 'false'}
      >
        <div className="ig-art-filete" aria-hidden="true" />

        <header className="ig-art-cab">
          <div className="ig-art-cab-esq">
            <span className="ig-art-logo">SIGAP</span>
            <span className="ig-art-sub">
              Achados &amp; Perdidos
              <br />
              IFRN Campus Natal – Centro Histórico
            </span>
          </div>
          <img
            src="/assets/logos/logo-campus-negativa.png"
            alt=""
            className="ig-art-campus-logo"
          />
        </header>

        <div className="ig-art-mid">
          <div className="ig-art-selo-linha">
            <span className="ig-art-selo ig-art-selo-aguardando">
              {slide.ehCapaResumo ? 'RESUMO SEMANAL DO ACERVO' : 'AGUARDANDO DONO'}
            </span>
            {totalSlides > 1 && (
              <span className="ig-art-selo-extra">
                Slide {indiceSeguro + 1} de {totalSlides}
              </span>
            )}
          </div>

          <div className={`ig-art-white-card ${temFoto ? 'tem-foto' : ''}`.trim()}>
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

            <h3 className="ig-art-titulo">
              {slide.ehCapaResumo
                ? slide.nome
                : slide.documentoPessoal
                  ? 'Documento pessoal'
                  : slide.nome}
            </h3>

            {mostrarDescricao && <p className="ig-art-desc">{slide.descricao}</p>}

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

        <footer className="ig-art-rod">
          <strong>ENCONTRE. IDENTIFIQUE. RECUPERE.</strong>
          {formato !== 'paisagem' && (
            <>
              <span>É seu? Retire na Sala D3 · seg–sex, 07h30–21h00</span>
              <span>Acervo completo: link na bio</span>
            </>
          )}
        </footer>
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
