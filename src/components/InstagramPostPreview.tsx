import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  type CSSProperties,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import type {
  FormatoArteInstagram,
  SlidePostInstagram,
  TemaArteInstagram,
  TemplatePostInstagram,
} from '../types/sigap';
import {
  CarregadorAssetsPost,
  ErroAssetPost,
  MENSAGEM_ERRO_FONTES_SIMPLES,
  carregadorAssetsPostPadrao,
} from '../utils/carregadorAssetsPost';
import {
  type CenaPostInstagram,
  FORMATOS_INSTAGRAM_META,
  criarMedidorTextoCanvas,
  deveExibirFotoNoSlide,
  estimarLarguraTextoSemCanvas,
  obterModulosSlide,
  resolverCenaPostInstagram,
  resolverSeloTextoPost,
} from '../utils/instagramCena';
import { renderizarCenaPostCanvas } from '../utils/renderizadorCenaPostCanvas';

export interface EstadoAjustePreviewInstagram {
  transbordou: boolean;
  erroFoto?: ErroAssetPost | null;
  erroFonte?: string | null;
  carregando?: boolean;
  cena?: CenaPostInstagram | null;
}

interface InstagramPostPreviewProps {
  slides: readonly SlidePostInstagram[];
  formato: FormatoArteInstagram;
  slideAtivo: number;
  larguraMaxima?: number;
  modoModalZoom?: boolean;
  carregador?: CarregadorAssetsPost;
  revisaoFontes?: number;
  aoMudarSlide?: (novoIndice: number) => void;
  aoAlterarEstadoAjuste?: (estado: EstadoAjustePreviewInstagram) => void;
  aoSolicitarOcultarFotoComErro?: () => void;
  aoSolicitarAnexarFotoLocal?: () => void;
  aoSolicitarRecarregarFontes?: () => void;
}

export function montarChaveRenderPreview(params: {
  slide: SlidePostInstagram;
  formato: FormatoArteInstagram;
  indiceSlide: number;
  totalSlides: number;
  versaoFonte: number;
}): string {
  const { slide, formato, indiceSlide, totalSlides, versaoFonte } = params;
  return JSON.stringify({
    formato,
    indiceSlide,
    totalSlides,
    versaoFonte,
    itemId: slide.itemId,
    codigo: slide.codigo,
    nome: slide.nome,
    descricao: slide.descricao,
    local: slide.local,
    turno: slide.turno,
    dataAchado: slide.dataAchado,
    documentoPessoal: slide.documentoPessoal,
    fotoUrl: slide.fotoUrl || '',
    diasNoAcervo: slide.diasNoAcervo ?? null,
    template: slide.template || 'aguardando',
    tema: slide.tema || 'escuro',
    ehCapaResumo: Boolean(slide.ehCapaResumo),
    totalItensResumo: slide.totalItensResumo ?? null,
    qtdMais60Dias: slide.qtdMais60Dias ?? null,
    seloTexto: slide.seloTexto || '',
    subtituloCodigo: slide.subtituloCodigo || '',
    rodapeChamada: slide.rodapeChamada || '',
    rodapeDetalhe: slide.rodapeDetalhe || '',
    modulosInfo: slide.modulosInfo || null,
    itensListaResumo: slide.itensListaResumo || null,
  });
}

function obterTituloAcessivel(slide: SlidePostInstagram): string {
  const templateAtivo: TemplatePostInstagram = slide.template || 'aguardando';
  if (slide.ehCapaResumo) return slide.nome;
  if (slide.documentoPessoal) {
    return templateAtivo === 'devolvido'
      ? 'Documento pessoal restituído'
      : 'Documento pessoal';
  }
  return slide.nome;
}

export function InstagramPostPreview({
  slides,
  formato,
  slideAtivo,
  larguraMaxima,
  modoModalZoom = false,
  carregador,
  revisaoFontes = 0,
  aoMudarSlide,
  aoAlterarEstadoAjuste,
  aoSolicitarOcultarFotoComErro,
  aoSolicitarAnexarFotoLocal,
  aoSolicitarRecarregarFontes,
}: InstagramPostPreviewProps) {
  const reactId = useId();
  const canalPreview = `preview-${reactId}`;
  const tituloA11yId = `ig-preview-titulo-${reactId}`;
  const descA11yId = `ig-preview-desc-${reactId}`;

  const indiceSeguro = Math.min(
    Math.max(0, slideAtivo),
    Math.max(0, slides.length - 1)
  );
  const slide = slides[indiceSeguro];
  const totalSlides = slides.length;
  const carregadorAtivo = carregador ?? carregadorAssetsPostPadrao;

  const canvasVisivelRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const aoAlterarRef = useRef(aoAlterarEstadoAjuste);
  aoAlterarRef.current = aoAlterarEstadoAjuste;

  const [versaoFonte, setVersaoFonte] = useState(0);
  const [erroFoto, setErroFoto] = useState<ErroAssetPost | null>(null);
  const [erroFonte, setErroFonte] = useState<string | null>(null);
  const [cenaAtual, setCenaAtual] = useState<CenaPostInstagram | null>(null);
  const [carregando, setCarregando] = useState(false);

  // Recalcula cena se as fontes terminarem de carregar de forma assíncrona no navegador
  useEffect(() => {
    if (typeof document === 'undefined' || !document.fonts?.ready) return;
    if (document.fonts.status !== 'loading') return;
    let ativo = true;
    void document.fonts.ready.then(() => {
      if (!ativo) return;
      carregadorAtivo.invalidarFontes();
      setVersaoFonte((v) => v + 1);
    });
    return () => {
      ativo = false;
    };
  }, [carregadorAtivo]);

  // Libera recursos locais offscreen ao desmontar
  useEffect(() => {
    return () => {
      const offscreen = offscreenCanvasRef.current;
      if (offscreen) {
        offscreen.width = 0;
        offscreen.height = 0;
        offscreenCanvasRef.current = null;
      }
    };
  }, []);

  const chaveRender = useMemo(() => {
    if (!slide) return '';
    return montarChaveRenderPreview({
      slide,
      formato,
      indiceSlide: indiceSeguro,
      totalSlides,
      versaoFonte: versaoFonte + revisaoFontes,
    });
  }, [slide, formato, indiceSeguro, totalSlides, versaoFonte, revisaoFontes]);

  const ultimaChaveRenderizadaRef = useRef<string>('');
  const ultimoCarregadorRef = useRef<CarregadorAssetsPost | null>(null);

  useEffect(() => {
    if (!slide || !chaveRender) return;

    if (
      ultimaChaveRenderizadaRef.current === chaveRender &&
      ultimoCarregadorRef.current === carregadorAtivo
    ) {
      return;
    }

    const abortController = new AbortController();
    let ativo = true;
    setCarregando(true);

    const executarRenderizacao = async () => {
      try {
        const assets = await carregadorAtivo.prepararAssetsParaSlide({
          slide,
          canal: canalPreview,
          maxLadoFoto: 1400,
          exigirFontes: false,
          lancarSeFotoFalhar: false,
          signal: abortController.signal,
        });

        if (!ativo || abortController.signal.aborted) return;

        const mensagemFonte =
          assets.fontes.disponivel && !assets.fontes.prontas
            ? MENSAGEM_ERRO_FONTES_SIMPLES
            : null;

        let offscreen = offscreenCanvasRef.current;
        if (!offscreen && typeof document !== 'undefined') {
          offscreen = document.createElement('canvas');
          offscreenCanvasRef.current = offscreen;
        }
        if (!offscreen) return;

        const spec = FORMATOS_INSTAGRAM_META[formato];
        offscreen.width = spec.largura;
        offscreen.height = spec.altura;
        const offCtx = offscreen.getContext('2d');
        if (!offCtx) return;

        const medirTexto = criarMedidorTextoCanvas(offCtx);
        const fotoFalhou = Boolean(assets.fotoErro);
        const fotoValida = Boolean(!fotoFalhou && assets.foto && assets.foto.largura > 0);
        const templateAtivo: TemplatePostInstagram = slide.template || 'aguardando';

        // Quando a fotografia falha em template que admite modo tipográfico,
        // compõe fallback sem foto mantendo o erro explícito visível.
        const usarComposicaoSemFoto = fotoFalhou && templateAtivo === 'aguardando';
        const slideParaCena: SlidePostInstagram = usarComposicaoSemFoto
          ? { ...slide, fotoUrl: undefined }
          : slide;

        const cena = resolverCenaPostInstagram({
          medirTexto,
          slide: slideParaCena,
          formato,
          temFoto: fotoValida,
          fotoDimensoes:
            fotoValida && assets.foto
              ? { largura: assets.foto.largura, altura: assets.foto.altura }
              : null,
          logoCampusDimensoes: assets.logoCampus
            ? {
                largura: assets.logoCampus.largura,
                altura: assets.logoCampus.altura,
              }
            : null,
          indiceSlide: totalSlides > 1 ? indiceSeguro : undefined,
          totalSlides: totalSlides > 1 ? totalSlides : undefined,
        });

        const resultado = renderizarCenaPostCanvas({
          cena,
          assets: usarComposicaoSemFoto
            ? {
                logoCampus: assets.logoCampus,
                foto: null,
                fotoErro: null,
              }
            : {
                logoCampus: assets.logoCampus,
                foto: assets.foto,
                fotoErro: assets.fotoErro,
              },
          canvasDestino: offscreen,
        });

        if (!ativo || abortController.signal.aborted) return;

        const visivel = canvasVisivelRef.current;
        if (visivel) {
          if (visivel.width !== spec.largura) visivel.width = spec.largura;
          if (visivel.height !== spec.altura) visivel.height = spec.altura;
          const ctxVisivel = visivel.getContext('2d');
          if (ctxVisivel) {
            ctxVisivel.clearRect(0, 0, spec.largura, spec.altura);
            ctxVisivel.drawImage(resultado.canvas, 0, 0);
          }
        }

        ultimaChaveRenderizadaRef.current = chaveRender;
        ultimoCarregadorRef.current = carregadorAtivo;
        setErroFoto(assets.fotoErro ?? null);
        setErroFonte(mensagemFonte);
        setCenaAtual(cena);
        setCarregando(false);
        aoAlterarRef.current?.({
          transbordou: resultado.transbordou,
          erroFoto: assets.fotoErro ?? null,
          erroFonte: mensagemFonte,
          carregando: false,
          cena,
        });
      } catch (erro) {
        if (!ativo || abortController.signal.aborted) return;
        if (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') return;

        const erroClassificado =
          erro instanceof ErroAssetPost
            ? erro
            : new ErroAssetPost({
                tipo: 'decodificacao',
                mensagem:
                  erro instanceof Error
                    ? erro.message
                    : 'Falha ao renderizar prévia no Canvas.',
              });

        setErroFoto(erroClassificado);
        setCarregando(false);
        aoAlterarRef.current?.({
          transbordou: false,
          erroFoto: erroClassificado,
          erroFonte: null,
          carregando: false,
          cena: null,
        });
      }
    };

    void executarRenderizacao();

    return () => {
      ativo = false;
      abortController.abort();
    };
  }, [slide, chaveRender, formato, indiceSeguro, totalSlides, carregadorAtivo, canalPreview]);

  const cenaFallbackResumo = useMemo(() => {
    if (!slide) return null;
    if (cenaAtual && cenaAtual.formato === formato) return cenaAtual;
    return resolverCenaPostInstagram({
      medirTexto: estimarLarguraTextoSemCanvas,
      slide,
      formato,
      temFoto: deveExibirFotoNoSlide(slide) && !erroFoto,
      indiceSlide: totalSlides > 1 ? indiceSeguro : undefined,
      totalSlides: totalSlides > 1 ? totalSlides : undefined,
    });
  }, [cenaAtual, formato, slide, erroFoto, totalSlides, indiceSeguro]);

  if (!slide || !cenaFallbackResumo) return null;

  const spec = FORMATOS_INSTAGRAM_META[formato];
  const templateAtivo: TemplatePostInstagram = slide.template || 'aguardando';
  const temaAtivo: TemaArteInstagram = slide.tema || 'escuro';
  const larguraMaxPadrao =
    formato === 'story' ? 340 : formato === 'quadrado' ? 430 : 480;
  const larguraMaxVisual = larguraMaxima ?? larguraMaxPadrao;

  const seloTexto = resolverSeloTextoPost(slide);
  const tituloAcessivel = obterTituloAcessivel(slide);
  const modulos = obterModulosSlide(slide);
  const codigoAcessivel = slide.ehCapaResumo ? 'ACERVO SIGAP' : slide.codigo;
  const temFotoRenderizada = Boolean(cenaFallbackResumo.miolo.foto.ativo && !erroFoto);
  const rodapeChamada =
    slide.rodapeChamada || 'ENCONTRE. IDENTIFIQUE. RECUPERE.';
  const rodapeDetalhe =
    slide.rodapeDetalhe ||
    'Retire na Sala D3 · seg–sex, 07h30–21h00 · documento com foto';

  const temControlesExtras =
    totalSlides > 1 || Boolean(erroFoto) || Boolean(erroFonte);
  const estiloViewport: CSSProperties = modoModalZoom
    ? ({
        '--ig-art-largura': spec.largura,
        '--ig-art-altura': spec.altura,
        '--ig-zoom-largura-max': `${larguraMaxVisual}px`,
        aspectRatio: `${spec.largura} / ${spec.altura}`,
      } as CSSProperties)
    : {
        width: '100%',
        maxWidth: `${larguraMaxVisual}px`,
        aspectRatio: `${spec.largura} / ${spec.altura}`,
      };

  return (
    <div
      className={
        modoModalZoom
          ? `ig-preview-moldura ig-preview-moldura-zoom${
              temControlesExtras ? ' ig-preview-moldura-zoom-com-controles' : ''
            }`
          : 'ig-preview-moldura'
      }
    >
      <figure
        className="ig-preview-figura"
        aria-labelledby={tituloA11yId}
      >
        <div
          className="ig-preview-viewport"
          style={estiloViewport}
        >
          <canvas
            ref={canvasVisivelRef}
            width={spec.largura}
            height={spec.altura}
            className="ig-preview-canvas"
            role="img"
            aria-labelledby={tituloA11yId}
            aria-describedby={descA11yId}
            data-testid="instagram-post-preview"
            data-motor="canvas-unico"
            data-formato={formato}
            data-tema={temaAtivo}
            data-template={templateAtivo}
            data-tem-foto={temFotoRenderizada ? 'true' : 'false'}
            data-transbordou={
              cenaFallbackResumo.metricasFit.transbordou ? 'true' : 'false'
            }
            data-carregando={carregando ? 'true' : 'false'}
          />
        </div>

        <figcaption className="sr-only">
          <strong id={tituloA11yId}>
            Pré-visualização da publicação SIGAP: {seloTexto} — {tituloAcessivel} (
            {codigoAcessivel}) · Formato {spec.rotulo} ({spec.largura}×
            {spec.altura} px)
            {totalSlides > 1
              ? ` · Slide ${indiceSeguro + 1} de ${totalSlides}`
              : ''}
          </strong>
          <div id={descA11yId}>
            <span>Edição cromática {temaAtivo === 'claro' ? 'clara' : 'escura'}. </span>
            {slide.documentoPessoal && (
              <span>
                Sigilo LGPD aplicado: sem fotografia nem detalhes pessoais.{' '}
              </span>
            )}
            {temFotoRenderizada && (
              <span>Fotografia do objeto exibida na composição. </span>
            )}
            {erroFoto && (
              <span>
                Falha ao carregar fotografia ({erroFoto.message}); prévia exibida
                em modo tipográfico sem foto.{' '}
              </span>
            )}
            {cenaFallbackResumo.miolo.descricao.ativo &&
              cenaFallbackResumo.miolo.descricao.linhas.length > 0 && (
                <span>
                  Descrição: {cenaFallbackResumo.miolo.descricao.linhas.join(' ')}{' '}
                </span>
              )}
            {slide.itensListaResumo && slide.itensListaResumo.length > 0 && (
              <ul>
                {slide.itensListaResumo.map((item) => (
                  <li key={item.codigo}>
                    {item.codigo}: {item.nome} ({item.meta})
                  </li>
                ))}
              </ul>
            )}
            <dl>
              {modulos.map((mod) => (
                <div key={mod.rotulo}>
                  <dt>{mod.rotulo}</dt>
                  <dd>{mod.valor}</dd>
                </div>
              ))}
            </dl>
            <span>
              Rodapé: {rodapeChamada}. {rodapeDetalhe}.
            </span>
            {cenaFallbackResumo.metricasFit.transbordou && (
              <span>
                {' '}
                Aviso: o texto excedeu a área segura e precisa ser encurtado.
              </span>
            )}
          </div>
        </figcaption>
      </figure>

      {erroFoto && (
        <div
          className="ig-alerta-transbordo"
          role="alert"
          data-testid="ig-preview-erro-foto"
        >
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <span>{erroFoto.message}</span>
            <span className="ig-alerta-transbordo-detalhe">
              {erroFoto.tipo === 'cors'
                ? 'A prévia foi composta sem a fotografia. Anexe um arquivo local ou oculte a fotografia antes de exportar o JPG.'
                : 'A prévia foi composta sem a fotografia. Substitua a imagem ou oculte a foto para liberar o download.'}
            </span>
            {(aoSolicitarAnexarFotoLocal || aoSolicitarOcultarFotoComErro) && (
              <div className="ig-preview-erro-acoes">
                {aoSolicitarAnexarFotoLocal && (
                  <button
                    type="button"
                    className="btn-secundario btn-compacto"
                    onClick={aoSolicitarAnexarFotoLocal}
                  >
                    Enviar arquivo local
                  </button>
                )}
                {aoSolicitarOcultarFotoComErro && (
                  <button
                    type="button"
                    className="btn-secundario btn-compacto"
                    onClick={aoSolicitarOcultarFotoComErro}
                  >
                    Usar arte sem foto
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {erroFonte && (
        <div
          className="ig-alerta-transbordo"
          role="alert"
          data-testid="ig-preview-erro-fonte"
        >
          <AlertTriangle size={16} aria-hidden="true" />
          <div>
            <span>{erroFonte}</span>
            <div className="ig-preview-erro-acoes">
              <button
                type="button"
                className="btn-secundario btn-compacto"
                disabled={carregando}
                onClick={() => {
                  carregadorAtivo.invalidarFontes();
                  ultimaChaveRenderizadaRef.current = '';
                  setErroFonte(null);
                  setVersaoFonte((v) => v + 1);
                  aoSolicitarRecarregarFontes?.();
                }}
                data-testid="btn-ig-tentar-fontes"
              >
                Tentar novamente
              </button>
            </div>
          </div>
        </div>
      )}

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
