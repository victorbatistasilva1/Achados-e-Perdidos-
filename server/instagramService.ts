import type {
  FormatoPostInstagram,
  ItemAchado,
  OrigemLegendaInstagram,
  PostInstagram,
  SlidePostInstagram,
  TipoPostInstagram,
} from '../src/types/sigap';
import {
  construirSlideSeguro,
  detectarDocumentoPessoal,
  gerarAltTextFallbackInstagram,
  gerarLegendaFallbackInstagram,
  selecionarItensResumoSemanal,
} from '../src/utils/instagramLogic';
import { gerarTokenAleatorioHex } from './crypto.ts';
import { gerarLegendaEAltTextInstagram } from './instagramAi.ts';
import type { EstadoBancoSigap, StoreSigap } from './store.ts';
import type { ItemAchadoServidor } from './validation.ts';

function construirObjetoPost(params: {
  tipo: TipoPostInstagram;
  formato: FormatoPostInstagram;
  slides: SlidePostInstagram[];
  criadoPor: string;
  legenda?: string;
  altText?: string;
  origemLegenda?: OrigemLegendaInstagram;
  agoraIso?: string;
}): PostInstagram {
  const agoraIso = params.agoraIso || new Date().toISOString();
  const slides = params.slides;
  const documentoPessoal =
    slides.length === 1
      ? slides[0].documentoPessoal
      : slides.every((s) => s.documentoPessoal);
  const incluirFoto = slides.some((s) => Boolean(s.fotoUrl) && !s.documentoPessoal);
  const avisoFotoPessoal = slides.some(
    (s) => Boolean(s.fotoUrl) && !s.documentoPessoal
  );

  const legenda =
    params.legenda ||
    gerarLegendaFallbackInstagram({ tipo: params.tipo, slides });
  const altText =
    params.altText ||
    gerarAltTextFallbackInstagram({ tipo: params.tipo, slides });

  return {
    id: `igpost-${Date.now()}-${gerarTokenAleatorioHex(4)}`,
    ...(slides.length === 1 ? { itemId: slides[0].itemId } : {}),
    itemIds: slides.map((s) => s.itemId),
    codigoPrincipal:
      params.tipo === 'resumo_semanal'
        ? `RESUMO-${agoraIso.slice(0, 10)}`
        : slides[0]?.codigo || 'SIG-0000',
    tipo: params.tipo,
    formato: params.formato,
    status: 'rascunho',
    documentoPessoal,
    incluirFoto,
    slides,
    legenda,
    altText,
    origemLegenda: params.origemLegenda || 'modelo',
    avisoFotoPessoal,
    criadoPor: params.criadoPor,
    criadoEm: agoraIso,
    atualizadoEm: agoraIso,
  };
}

export function criarRascunhoItemNoEstado(
  estado: EstadoBancoSigap,
  item: ItemAchadoServidor,
  opcoes: {
    tipo?: TipoPostInstagram;
    formato?: FormatoPostInstagram;
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
    criadoPor: string;
    legenda?: string;
    altText?: string;
    origemLegenda?: OrigemLegendaInstagram;
  }
): PostInstagram {
  const tipo = opcoes.tipo || 'achado';
  const formato = opcoes.formato || 'feed';
  const docPessoal =
    typeof opcoes.documentoPessoal === 'boolean'
      ? opcoes.documentoPessoal
      : detectarDocumentoPessoal(item.nome, item.descricao);
  const slide = construirSlideSeguro(item as ItemAchado, {
    documentoPessoal: docPessoal,
    incluirFoto: opcoes.incluirFoto,
  });

  const post = construirObjetoPost({
    tipo,
    formato,
    slides: [slide],
    criadoPor: opcoes.criadoPor,
    legenda: opcoes.legenda,
    altText: opcoes.altText,
    origemLegenda: opcoes.origemLegenda,
  });

  estado.postsInstagram.unshift(post);
  return post;
}

export function criarRascunhoResumoSemanalNoEstado(
  estado: EstadoBancoSigap,
  opcoes: {
    criadoPor: string;
    legenda?: string;
    altText?: string;
    origemLegenda?: OrigemLegendaInstagram;
    itensSelecionados?: ItemAchadoServidor[];
  }
): PostInstagram | null {
  const selecionados =
    opcoes.itensSelecionados ??
    selecionarItensResumoSemanal(estado.itens as ItemAchado[]);
  if (selecionados.length === 0) return null;

  const slides = selecionados.map((item) =>
    construirSlideSeguro(item as ItemAchado, {
      documentoPessoal: detectarDocumentoPessoal(item.nome, item.descricao),
      incluirFoto: true,
    })
  );

  const post = construirObjetoPost({
    tipo: 'resumo_semanal',
    formato: slides.length > 1 ? 'carrossel' : 'feed',
    slides,
    criadoPor: opcoes.criadoPor,
    legenda: opcoes.legenda,
    altText: opcoes.altText,
    origemLegenda: opcoes.origemLegenda,
  });

  estado.postsInstagram.unshift(post);
  return post;
}

/**
 * Remove um item devolvido ou excluído da fila de posts pendentes (`rascunho`/`aprovado`),
 * preservando apenas posts já publicados ou posts de celebração "Voltou para casa".
 */
export function removerItemDaFilaInstagram(
  estado: EstadoBancoSigap,
  itemId: string,
  agoraIso: string = new Date().toISOString()
): void {
  if (!Array.isArray(estado.postsInstagram)) return;
  for (const post of estado.postsInstagram) {
    if (
      post.tipo === 'voltou_para_casa' ||
      post.status === 'publicado' ||
      post.status === 'descartado'
    ) {
      continue;
    }
    if (!post.itemIds.includes(itemId)) continue;

    if (post.itemIds.length <= 1) {
      post.status = 'descartado';
      post.atualizadoEm = agoraIso;
      continue;
    }

    post.itemIds = post.itemIds.filter((id) => id !== itemId);
    post.slides = post.slides.filter((s) => s.itemId !== itemId);
    if (post.slides.length === 0) {
      post.status = 'descartado';
    } else {
      if (post.slides.length === 1 && post.formato === 'carrossel') {
        post.formato = 'feed';
      }
      post.avisoFotoPessoal = post.slides.some(
        (s) => Boolean(s.fotoUrl) && !s.documentoPessoal
      );
      if (post.origemLegenda === 'modelo') {
        post.legenda = gerarLegendaFallbackInstagram({
          tipo: post.tipo,
          slides: post.slides,
        });
        post.altText = gerarAltTextFallbackInstagram({
          tipo: post.tipo,
          slides: post.slides,
        });
      }
    }
    post.atualizadoEm = agoraIso;
  }
}

export function recalcularSlidesPost(
  post: PostInstagram,
  itensEstado: readonly ItemAchadoServidor[],
  opcoes: {
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
  }
): PostInstagram {
  const mapaItens = new Map(itensEstado.map((i) => [i.id, i]));
  const docGlobal =
    typeof opcoes.documentoPessoal === 'boolean'
      ? opcoes.documentoPessoal
      : post.documentoPessoal;
  const incluirFoto =
    typeof opcoes.incluirFoto === 'boolean'
      ? opcoes.incluirFoto
      : post.incluirFoto;

  const novosSlides = post.slides.map((slideAtual) => {
    const itemAtual = mapaItens.get(slideAtual.itemId);
    const docSlide =
      post.tipo === 'resumo_semanal'
        ? docGlobal ||
          detectarDocumentoPessoal(
            itemAtual?.nome || slideAtual.nome,
            itemAtual?.descricao || slideAtual.descricao
          )
        : docGlobal;

    if (!itemAtual) {
      return {
        ...slideAtual,
        documentoPessoal: docSlide,
        nome: docSlide ? 'Documento pessoal encontrado' : slideAtual.nome,
        descricao: docSlide ? '' : slideAtual.descricao,
        fotoUrl: docSlide || !incluirFoto ? undefined : slideAtual.fotoUrl,
      };
    }

    return construirSlideSeguro(itemAtual as ItemAchado, {
      documentoPessoal: docSlide,
      incluirFoto,
    });
  });

  const avisoFotoPessoal = novosSlides.some(
    (s) => Boolean(s.fotoUrl) && !s.documentoPessoal
  );

  return {
    ...post,
    documentoPessoal: docGlobal,
    incluirFoto: !docGlobal && incluirFoto,
    slides: novosSlides,
    avisoFotoPessoal,
  };
}

/**
 * Atualiza em segundo plano a legenda/alt-text via Gemini para rascunhos
 * criados automaticamente ao registrar ou devolver um objeto.
 */
export function agendarEnriquecimentoGemini(
  store: StoreSigap,
  postId: string
): void {
  if (!(process.env.GEMINI_API_KEY || '').trim()) {
    return;
  }
  void (async () => {
    try {
      const snap = await store.obterSnapshotAsync();
      const postAtual = snap.postsInstagram.find((p) => p.id === postId);
      if (
        !postAtual ||
        postAtual.status !== 'rascunho' ||
        postAtual.origemLegenda !== 'modelo'
      ) {
        return;
      }

      const ia = await gerarLegendaEAltTextInstagram({
        tipo: postAtual.tipo,
        slides: postAtual.slides,
      });
      if (ia.origemLegenda !== 'ia') return;

      await store.executarExclusivo((estado) => {
        const alvo = estado.postsInstagram.find((p) => p.id === postId);
        if (
          !alvo ||
          alvo.status !== 'rascunho' ||
          alvo.origemLegenda !== 'modelo'
        ) {
          return;
        }
        alvo.legenda = ia.legenda;
        alvo.altText = ia.altText;
        alvo.origemLegenda = 'ia';
        alvo.atualizadoEm = new Date().toISOString();
      });
    } catch {
      // Fallback determinístico já foi salvo no rascunho; falha silenciosa segura em background
    }
  })();
}
