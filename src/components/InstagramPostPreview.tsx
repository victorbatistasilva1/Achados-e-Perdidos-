import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import type { PostInstagram } from '../types/sigap';
import { formatarDataBR } from '../utils/sigapLogic';

interface InstagramPostPreviewProps {
  post: PostInstagram;
}

export function InstagramPostPreview({ post }: InstagramPostPreviewProps) {
  const [indiceSlide, setIndiceSlide] = useState(0);
  const slides = post.slides;
  const indiceSeguro =
    slides.length === 0 ? 0 : Math.min(indiceSlide, slides.length - 1);
  const slideAtual = slides[indiceSeguro];

  if (!slideAtual) {
    return null;
  }

  const ehStory = post.formato === 'story';
  const ehVoltou = post.tipo === 'voltou_para_casa';
  const ehCarrossel = slides.length > 1;
  const docPessoal = slideAtual.documentoPessoal;
  const temFoto = !docPessoal && Boolean(slideAtual.fotoUrl);

  return (
    <div className="ig-preview-moldura">
      <div
        className={`ig-art-card ${ehStory ? 'ig-art-story' : 'ig-art-feed'}`}
        role="img"
        aria-label={post.altText}
      >
        <div className="ig-art-filete" aria-hidden="true" />

        <div className="ig-art-cab">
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
            aria-hidden="true"
          />
        </div>

        <div className="ig-art-mid">
          <div className="ig-art-selo-linha">
            <span
              className={`ig-art-selo ${
                ehVoltou ? 'ig-art-selo-devolvido' : 'ig-art-selo-aguardando'
              }`}
            >
              {ehVoltou ? 'VOLTOU PARA CASA' : 'AGUARDANDO DONO'}
            </span>

            {(ehCarrossel || (slideAtual.diasNoAcervo ?? 0) >= 60) && (
              <span className="ig-art-selo-extra">
                {[
                  ehCarrossel ? `Slide ${indiceSeguro + 1} de ${slides.length}` : null,
                  (slideAtual.diasNoAcervo ?? 0) >= 60 ? '+60 dias no acervo' : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            )}
          </div>

          <div className="ig-art-white-card">
            <span className="ig-art-cod">{slideAtual.codigo}</span>

            {temFoto && slideAtual.fotoUrl && (
              <div className="ig-art-foto-wrap">
                <img
                  src={slideAtual.fotoUrl}
                  alt={slideAtual.nome}
                  className="ig-art-foto"
                />
              </div>
            )}

            <h3 className="ig-art-titulo">
              {docPessoal ? 'Documento pessoal encontrado' : slideAtual.nome}
            </h3>

            {!docPessoal && slideAtual.descricao && (
              <p className="ig-art-desc">{slideAtual.descricao}</p>
            )}

            <dl className="ig-art-meta">
              <div>
                <dt>Achado em:</dt>
                <dd>{slideAtual.local}</dd>
              </div>
              <div>
                <dt>Turno:</dt>
                <dd>{slideAtual.turno}</dd>
              </div>
              <div>
                <dt>Data:</dt>
                <dd>{formatarDataBR(slideAtual.dataAchado)}</dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="ig-art-rod">
          <strong>ENCONTRE. IDENTIFIQUE. RECUPERE.</strong>
          <span>É seu? Retire na Sala D3 · seg–sex, 07h30–21h00</span>
          <span>Acervo completo: link na bio</span>
        </div>
      </div>

      {ehCarrossel && (
        <div className="ig-carrossel-controle" aria-label="Navegação dos slides do carrossel">
          <button
            type="button"
            className="btn-secundario btn-compacto"
            disabled={indiceSeguro === 0}
            onClick={() => setIndiceSlide((v) => Math.max(0, v - 1))}
            aria-label="Slide anterior"
          >
            <ChevronLeft size={15} aria-hidden="true" />
            <span>Anterior</span>
          </button>
          <span className="ig-carrossel-paginacao">
            Slide {indiceSeguro + 1} / {slides.length}
          </span>
          <button
            type="button"
            className="btn-secundario btn-compacto"
            disabled={indiceSeguro >= slides.length - 1}
            onClick={() =>
              setIndiceSlide((v) => Math.min(slides.length - 1, v + 1))
            }
            aria-label="Próximo slide"
          >
            <span>Próximo</span>
            <ChevronRight size={15} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
