import { TIPOGRAFIA_SIGAP } from '../config/identidadeVisual';
import type { SlidePostInstagram, TemaArteInstagram } from '../types/sigap';
import {
  VERSAO_CENA_POST_INSTAGRAM,
  deveExibirFotoNoSlide,
  obterLogoCampusSrcPorTema,
} from './instagramCena';

export const MIME_IMAGEM_SUPORTADOS = new Set<string>([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
]);

export interface RequisitoFonteSigap {
  readonly familia: string;
  readonly peso: string;
  readonly estilo?: 'normal' | 'italic';
  readonly descritorCss: string;
}

export const FONTES_OBRIGATORIAS_POST_SIGAP: readonly RequisitoFonteSigap[] = [
  { familia: TIPOGRAFIA_SIGAP.corpo.familia, peso: '400', descritorCss: '400 24px "Inter"' },
  { familia: TIPOGRAFIA_SIGAP.corpo.familia, peso: '500', descritorCss: '500 24px "Inter"' },
  { familia: TIPOGRAFIA_SIGAP.corpo.familia, peso: '600', descritorCss: '600 24px "Inter"' },
  { familia: TIPOGRAFIA_SIGAP.corpo.familia, peso: '700', descritorCss: '700 24px "Inter"' },
  { familia: TIPOGRAFIA_SIGAP.titulo.familia, peso: '600', descritorCss: '600 24px "Manrope"' },
  { familia: TIPOGRAFIA_SIGAP.titulo.familia, peso: '700', descritorCss: '700 24px "Manrope"' },
  { familia: TIPOGRAFIA_SIGAP.titulo.familia, peso: '800', descritorCss: '800 24px "Manrope"' },
  {
    familia: TIPOGRAFIA_SIGAP.marca.familia,
    peso: '800',
    descritorCss: '800 24px "Plus Jakarta Sans"',
  },
  {
    familia: TIPOGRAFIA_SIGAP.mono.familia,
    peso: '500',
    descritorCss: '500 24px "JetBrains Mono"',
  },
  {
    familia: TIPOGRAFIA_SIGAP.mono.familia,
    peso: '600',
    descritorCss: '600 24px "JetBrains Mono"',
  },
  {
    familia: TIPOGRAFIA_SIGAP.editorial.familia,
    peso: '500',
    estilo: 'italic',
    descritorCss: 'italic 500 24px "Fraunces"',
  },
];

export const TIMEOUT_CARGA_FONTES_MS = 5000;
export const MAX_RETENTATIVAS_FONTES = 1;
export const MENSAGEM_ERRO_FONTES_SIMPLES =
  'Algumas fontes não carregaram. A imagem pode sair com a tipografia diferente. Recarregue a página e tente de novo.';

export type TipoErroAssetPost =
  | 'vazio'
  | 'rede'
  | 'cors'
  | 'mime'
  | 'decodificacao'
  | 'formato'
  | 'cancelado'
  | 'ambiente'
  | 'fonte';

export class ErroAssetPost extends Error {
  readonly tipo: TipoErroAssetPost;
  readonly codigo: string;
  readonly fonte?: string;
  readonly detalhe?: string;

  constructor(params: {
    tipo: TipoErroAssetPost;
    mensagem: string;
    fonte?: string;
    detalhe?: string;
    causa?: unknown;
  }) {
    super(params.mensagem);
    this.name = 'ErroAssetPost';
    this.tipo = params.tipo;
    this.codigo = `ASSET_${params.tipo.toUpperCase()}`;
    this.fonte = params.fonte;
    this.detalhe = params.detalhe;
    if (params.causa !== undefined) {
      (this as { cause?: unknown }).cause = params.causa;
    }
  }
}

export interface EstadoFontesPost {
  readonly disponivel: boolean;
  readonly prontas: boolean;
  readonly carregadas: readonly string[];
  readonly ausentes: readonly string[];
  readonly tentativas?: number;
  readonly erro?: string;
}

export type FonteImagemPost = string | File | Blob;

export interface ImagemAssetCarregada {
  readonly chaveCache: string;
  readonly fonteOriginal: string;
  readonly mime: string;
  readonly largura: number;
  readonly altura: number;
  readonly larguraOriginal: number;
  readonly alturaOriginal: number;
  readonly temTransparencia: boolean;
  readonly redimensionada: boolean;
  readonly elemento: CanvasImageSource;
  readonly dataUrl?: string;
  readonly objectUrl?: string;
}

export interface AssetsSlidePostCarregados {
  readonly fontes: EstadoFontesPost;
  readonly logoCampus: ImagemAssetCarregada | null;
  readonly logoCampusErro: ErroAssetPost | null;
  readonly foto: ImagemAssetCarregada | null;
  readonly fotoErro: ErroAssetPost | null;
}

export interface AmbienteCarregadorAssetsPost {
  readonly obterFontFaceSet?: () => FontFaceSet | undefined;
  readonly timeoutFontesMs?: number;
  readonly maxRetentativasFontes?: number;
  readonly fetchFn?: typeof fetch;
  readonly criarImagem?: () => HTMLImageElement;
  readonly criarCanvas?: (largura: number, altura: number) => HTMLCanvasElement;
  readonly criarObjectURL?: (blob: Blob) => string;
  readonly revogarObjectURL?: (url: string) => void;
  readonly obterOriginAtual?: () => string | null;
  readonly blobParaDataUrl?: (blob: Blob) => Promise<string>;
}

function hashFnv1a(texto: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < texto.length; i += 1) {
    hash ^= texto.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function normalizarMimeImagem(mimeBruto?: string | null): string {
  if (!mimeBruto) return '';
  const base = mimeBruto.split(';')[0]?.trim().toLowerCase() || '';
  if (base === 'image/jpg') return 'image/jpeg';
  return base;
}

export function extrairMimeDataUrl(dataUrl: string): string {
  const m = /^data:([^;,]+)[;,]/i.exec(dataUrl.trim());
  return normalizarMimeImagem(m?.[1]);
}

function ehUrlCrossOrigin(src: string, originAtual: string | null): boolean {
  const limpa = src.trim();
  if (
    limpa.startsWith('data:') ||
    limpa.startsWith('blob:') ||
    limpa.startsWith('/') ||
    limpa.startsWith('./') ||
    limpa.startsWith('../')
  ) {
    return false;
  }
  try {
    const base = originAtual || 'http://localhost';
    const parsed = new URL(limpa, base);
    if (!originAtual) {
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    }
    return parsed.origin !== originAtual;
  } catch {
    return false;
  }
}

export function gerarChaveCacheImagem(
  fonte: FonteImagemPost,
  opcoes: { maxLado?: number; versao?: string; exportarDataUrl?: boolean } = {}
): string {
  const versao = opcoes.versao || VERSAO_CENA_POST_INSTAGRAM;
  const maxLado = opcoes.maxLado ?? 0;
  const modo = opcoes.exportarDataUrl ? 'dataurl' : 'source';

  if (typeof fonte === 'string') {
    const limpa = fonte.trim();
    if (limpa.startsWith('data:')) {
      return `${versao}|${modo}|max:${maxLado}|data:${limpa.length}:${hashFnv1a(limpa)}`;
    }
    return `${versao}|${modo}|max:${maxLado}|url:${limpa}`;
  }

  const nome = 'name' in fonte ? String(fonte.name || '') : 'blob';
  const lastModified = 'lastModified' in fonte ? Number(fonte.lastModified || 0) : 0;
  const mime = normalizarMimeImagem(fonte.type);
  return `${versao}|${modo}|max:${maxLado}|file:${nome}:${fonte.size}:${lastModified}:${mime}`;
}

function blobParaDataUrlPadrao(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () =>
      reject(
        new ErroAssetPost({
          tipo: 'decodificacao',
          mensagem: 'Falha ao ler conteúdo binário da imagem.',
        })
      );
    reader.readAsDataURL(blob);
  });
}

function detectarTransparenciaNoCanvas(
  ctx: CanvasRenderingContext2D,
  largura: number,
  altura: number
): boolean {
  try {
    const dados = ctx.getImageData(0, 0, largura, altura).data;
    for (let i = 3; i < dados.length; i += 4) {
      if (dados[i] < 255) return true;
    }
    return false;
  } catch (erro) {
    if (erro instanceof Error && erro.name === 'SecurityError') {
      throw new ErroAssetPost({
        tipo: 'cors',
        mensagem: 'Imagem bloqueada por política CORS ao ler pixels do Canvas.',
        causa: erro,
      });
    }
    return false;
  }
}

function obterDimensoesFonte(
  elemento: CanvasImageSource,
  fallbackW = 0,
  fallbackH = 0
): { largura: number; altura: number } {
  const img = elemento as Partial<HTMLImageElement & HTMLCanvasElement & ImageBitmap>;
  const largura = Number(img.naturalWidth || img.width || fallbackW || 0);
  const altura = Number(img.naturalHeight || img.height || fallbackH || 0);
  return { largura, altura };
}

function ehAbortError(erro: unknown): boolean {
  return (
    (erro instanceof ErroAssetPost && erro.tipo === 'cancelado') ||
    (erro instanceof Error && erro.name === 'AbortError')
  );
}

function fecharElementoSeNecessario(asset: ImagemAssetCarregada, revogarUrl: (u: string) => void) {
  if (asset.objectUrl) {
    try {
      revogarUrl(asset.objectUrl);
    } catch {
      // ignora falha de revogação no teardown
    }
  }
  const bmp = asset.elemento as Partial<ImageBitmap>;
  if (typeof bmp?.close === 'function') {
    try {
      bmp.close();
    } catch {
      // ignora
    }
  }
}

export class CarregadorAssetsPost {
  private readonly env: AmbienteCarregadorAssetsPost;
  private readonly cacheImagens = new Map<string, ImagemAssetCarregada>();
  private readonly emVoo = new Map<string, Promise<ImagemAssetCarregada>>();
  private readonly urlsTemporariasRastreadas = new Set<string>();
  private readonly sequenciaPorCanal = new Map<string, number>();
  private readonly abortPorCanal = new Map<string, AbortController>();
  private promessaFontes: Promise<EstadoFontesPost> | null = null;
  private liberado = false;

  constructor(env: AmbienteCarregadorAssetsPost = {}) {
    this.env = env;
  }

  private obterFontFaceSet(): FontFaceSet | undefined {
    if (this.env.obterFontFaceSet) return this.env.obterFontFaceSet();
    if (typeof document !== 'undefined') return document.fonts;
    return undefined;
  }

  private obterFetch(): typeof fetch | undefined {
    if (this.env.fetchFn) return this.env.fetchFn;
    if (typeof fetch !== 'undefined') return fetch.bind(globalThis);
    return undefined;
  }

  private obterOrigin(): string | null {
    if (this.env.obterOriginAtual) return this.env.obterOriginAtual();
    if (typeof window !== 'undefined' && window.location?.origin) {
      return window.location.origin;
    }
    return null;
  }

  private criarCanvas(largura: number, altura: number): HTMLCanvasElement {
    if (this.env.criarCanvas) return this.env.criarCanvas(largura, altura);
    if (typeof document === 'undefined') {
      throw new ErroAssetPost({
        tipo: 'ambiente',
        mensagem: 'Canvas 2D indisponível fora do navegador.',
      });
    }
    const canvas = document.createElement('canvas');
    canvas.width = largura;
    canvas.height = altura;
    return canvas;
  }

  private criarObjectUrl(blob: Blob): string {
    if (this.env.criarObjectURL) return this.env.criarObjectURL(blob);
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      throw new ErroAssetPost({
        tipo: 'ambiente',
        mensagem: 'URL.createObjectURL indisponível neste ambiente.',
      });
    }
    const url = URL.createObjectURL(blob);
    this.urlsTemporariasRastreadas.add(url);
    return url;
  }

  private revogarObjectUrl(url: string): void {
    this.urlsTemporariasRastreadas.delete(url);
    if (this.env.revogarObjectURL) {
      this.env.revogarObjectURL(url);
      return;
    }
    if (typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(url);
    }
  }

  private decodificarImagemUrl(
    src: string,
    opcoes: { crossOrigin?: boolean; signal?: AbortSignal } = {}
  ): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      if (opcoes.signal?.aborted) {
        reject(
          new ErroAssetPost({
            tipo: 'cancelado',
            mensagem: 'Carregamento de imagem cancelado.',
            fonte: src,
          })
        );
        return;
      }

      let img: HTMLImageElement;
      if (this.env.criarImagem) {
        img = this.env.criarImagem();
      } else if (typeof Image !== 'undefined') {
        img = new Image();
      } else {
        reject(
          new ErroAssetPost({
            tipo: 'ambiente',
            mensagem: 'Construtor Image indisponível neste ambiente.',
            fonte: src,
          })
        );
        return;
      }

      let concluido = false;
      const limparListeners = () => {
        img.onload = null;
        img.onerror = null;
        opcoes.signal?.removeEventListener('abort', aoAbortar);
      };

      const aoAbortar = () => {
        if (concluido) return;
        concluido = true;
        limparListeners();
        reject(
          new ErroAssetPost({
            tipo: 'cancelado',
            mensagem: 'Carregamento de imagem interrompido por nova solicitação.',
            fonte: src,
          })
        );
      };

      opcoes.signal?.addEventListener('abort', aoAbortar, { once: true });

      if (opcoes.crossOrigin && !src.startsWith('data:') && !src.startsWith('blob:')) {
        img.crossOrigin = 'anonymous';
      }

      img.onload = () => {
        if (concluido) return;
        concluido = true;
        limparListeners();
        const dims = obterDimensoesFonte(img);
        if (dims.largura <= 0 || dims.altura <= 0) {
          reject(
            new ErroAssetPost({
              tipo: 'formato',
              mensagem: 'A imagem decodificada possui dimensões inválidas (0×0).',
              fonte: src,
            })
          );
          return;
        }
        resolve(img);
      };

      img.onerror = () => {
        if (concluido) return;
        concluido = true;
        limparListeners();
        const ehCross = ehUrlCrossOrigin(src, this.obterOrigin());
        reject(
          new ErroAssetPost({
            tipo: ehCross ? 'cors' : 'decodificacao',
            mensagem: ehCross
              ? 'Falha ao carregar imagem externa (CORS bloqueado ou recurso inacessível).'
              : 'Falha ao decodificar a imagem fornecida.',
            fonte: src,
          })
        );
      };

      img.src = src;
    });
  }

  /**
   * Carrega explicitamente e verifica todas as famílias e pesos tipográficos
   * exigidos pelo motor único de renderização do SIGAP.
   */
  async garantirFontesCarregadas(
    opcoes: { forcar?: boolean; exigirTodas?: boolean } = {}
  ): Promise<EstadoFontesPost> {
    if (opcoes.forcar) {
      this.promessaFontes = null;
    }

    if (!this.promessaFontes) {
      this.promessaFontes = this.executarCargaFontes();
    }

    const estado = await this.promessaFontes;
    if (opcoes.exigirTodas && !estado.prontas) {
      throw new ErroAssetPost({
        tipo: 'fonte',
        mensagem: MENSAGEM_ERRO_FONTES_SIMPLES,
        detalhe:
          estado.ausentes.length > 0
            ? `Fontes ausentes: ${estado.ausentes.join(', ')}.`
            : estado.erro,
      });
    }
    return estado;
  }

  private async executarTentativaCargaFontes(
    fontSet: FontFaceSet,
    timeoutMs: number
  ): Promise<EstadoFontesPost> {
    let erroMensagem: string | undefined;
    let expirou = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;

    const carregarTodas = async () => {
      if (typeof fontSet.load === 'function') {
        const resultados = await Promise.allSettled(
          FONTES_OBRIGATORIAS_POST_SIGAP.map((f) =>
            fontSet.load(f.descritorCss, 'SIGAP0123')
          )
        );
        const falha = resultados.find((r) => r.status === 'rejected');
        if (falha && falha.status === 'rejected') {
          erroMensagem =
            falha.reason instanceof Error
              ? falha.reason.message
              : 'Erro ao carregar fontes web.';
        }
      }
      if (fontSet.ready) {
        await fontSet.ready;
      }
    };

    try {
      const promessaCarga = carregarTodas().catch((erro) => {
        if (!erroMensagem) {
          erroMensagem =
            erro instanceof Error ? erro.message : 'Erro ao carregar fontes web.';
        }
      });

      const promessaTimeout = new Promise<'timeout'>((resolve) => {
        timerId = setTimeout(() => resolve('timeout'), timeoutMs);
      });

      const desfecho = await Promise.race([
        promessaCarga.then(() => 'concluido' as const),
        promessaTimeout,
      ]);

      if (desfecho === 'timeout') {
        expirou = true;
        if (!erroMensagem) {
          erroMensagem = `Tempo limite de ${Math.round(timeoutMs / 1000)}s excedido ao carregar fontes.`;
        }
      }
    } finally {
      if (timerId !== undefined) {
        clearTimeout(timerId);
      }
    }

    const carregadas: string[] = [];
    const ausentes: string[] = [];

    for (const req of FONTES_OBRIGATORIAS_POST_SIGAP) {
      const ok =
        typeof fontSet.check === 'function'
          ? fontSet.check(req.descritorCss, 'SIGAP')
          : true;
      if (ok) {
        carregadas.push(req.descritorCss);
      } else {
        ausentes.push(req.descritorCss);
      }
    }

    return {
      disponivel: true,
      prontas: ausentes.length === 0 && !erroMensagem && !expirou,
      carregadas,
      ausentes,
      ...(erroMensagem ? { erro: erroMensagem } : {}),
    };
  }

  private async executarCargaFontes(): Promise<EstadoFontesPost> {
    const fontSet = this.obterFontFaceSet();
    if (!fontSet) {
      return {
        disponivel: false,
        prontas: false,
        carregadas: [],
        ausentes: FONTES_OBRIGATORIAS_POST_SIGAP.map((f) => f.descritorCss),
        tentativas: 0,
        erro: 'document.fonts indisponível neste ambiente.',
      };
    }

    const timeoutMs =
      typeof this.env.timeoutFontesMs === 'number' && this.env.timeoutFontesMs > 0
        ? this.env.timeoutFontesMs
        : TIMEOUT_CARGA_FONTES_MS;
    const maxRetentativas =
      typeof this.env.maxRetentativasFontes === 'number' &&
      this.env.maxRetentativasFontes >= 0
        ? this.env.maxRetentativasFontes
        : MAX_RETENTATIVAS_FONTES;

    let ultimoEstado = await this.executarTentativaCargaFontes(fontSet, timeoutMs);
    let tentativas = 1;

    while (!ultimoEstado.prontas && tentativas <= maxRetentativas) {
      tentativas += 1;
      ultimoEstado = await this.executarTentativaCargaFontes(fontSet, timeoutMs);
    }

    return {
      ...ultimoEstado,
      tentativas,
    };
  }

  /**
   * Valida, carrega, decodifica e opcionalmente redimensiona (preservando canal alfa)
   * qualquer imagem (File, Blob, data URL ou URL), classificando falhas explicitamente.
   */
  async carregarImagemValidada(
    fonte: FonteImagemPost,
    opcoes: {
      maxLado?: number;
      exportarDataUrl?: boolean;
      versao?: string;
      forcarRecarga?: boolean;
      signal?: AbortSignal;
    } = {}
  ): Promise<ImagemAssetCarregada> {
    if (this.liberado) {
      throw new ErroAssetPost({
        tipo: 'cancelado',
        mensagem: 'Carregador de assets já foi encerrado.',
      });
    }

    if (opcoes.signal?.aborted) {
      throw new ErroAssetPost({
        tipo: 'cancelado',
        mensagem: 'Requisição de imagem cancelada.',
      });
    }

    if (typeof fonte === 'string' && !fonte.trim()) {
      throw new ErroAssetPost({
        tipo: 'vazio',
        mensagem: 'URL ou dados de imagem vazios.',
        fonte: '',
      });
    }

    if (typeof fonte !== 'string' && fonte.size <= 0) {
      throw new ErroAssetPost({
        tipo: 'vazio',
        mensagem: 'O arquivo de imagem selecionado está vazio.',
      });
    }

    const chaveCache = gerarChaveCacheImagem(fonte, opcoes);
    if (!opcoes.forcarRecarga) {
      const existente = this.cacheImagens.get(chaveCache);
      if (existente) {
        return existente;
      }
      const pendente = this.emVoo.get(chaveCache);
      if (pendente) {
        return pendente;
      }
    }

    const tarefa = this.executarCargaImagem(fonte, chaveCache, opcoes).finally(() => {
      if (this.emVoo.get(chaveCache) === tarefa) {
        this.emVoo.delete(chaveCache);
      }
    });

    this.emVoo.set(chaveCache, tarefa);
    return tarefa;
  }

  private async executarCargaImagem(
    fonte: FonteImagemPost,
    chaveCache: string,
    opcoes: {
      maxLado?: number;
      exportarDataUrl?: boolean;
      signal?: AbortSignal;
    }
  ): Promise<ImagemAssetCarregada> {
    let mime = '';
    let fonteRotulo = '';
    let urlParaDecodificar = '';
    let objectUrlCriado: string | undefined;

    try {
      if (typeof fonte !== 'string') {
        fonteRotulo = 'name' in fonte ? String(fonte.name || 'arquivo') : 'blob';
        mime = normalizarMimeImagem(fonte.type);
        if (mime && !MIME_IMAGEM_SUPORTADOS.has(mime)) {
          throw new ErroAssetPost({
            tipo: 'mime',
            mensagem: `Formato de imagem não suportado (${mime}). Use JPG, PNG, WebP, GIF ou AVIF.`,
            fonte: fonteRotulo,
          });
        }
        objectUrlCriado = this.criarObjectUrl(fonte);
        urlParaDecodificar = objectUrlCriado;
      } else {
        const limpa = fonte.trim();
        fonteRotulo = limpa;

        if (limpa.startsWith('data:')) {
          mime = extrairMimeDataUrl(limpa);
          if (!mime || !MIME_IMAGEM_SUPORTADOS.has(mime)) {
            throw new ErroAssetPost({
              tipo: 'mime',
              mensagem: `Tipo MIME da imagem em base64 não suportado (${mime || 'desconhecido'}).`,
              fonte: 'data:',
            });
          }
          urlParaDecodificar = limpa;
        } else if (limpa.startsWith('blob:')) {
          urlParaDecodificar = limpa;
        } else {
          const fetchFn = this.obterFetch();
          const originAtual = this.obterOrigin();
          const ehCross = ehUrlCrossOrigin(limpa, originAtual);

          if (!fetchFn) {
            urlParaDecodificar = limpa;
          } else {
            let resposta: Response;
            try {
              resposta = await fetchFn(limpa, {
                mode: ehCross ? 'cors' : 'same-origin',
                credentials: 'omit',
                signal: opcoes.signal,
              });
            } catch (erro) {
              if (ehAbortError(erro)) {
                throw new ErroAssetPost({
                  tipo: 'cancelado',
                  mensagem: 'Carregamento de imagem cancelado.',
                  fonte: limpa,
                  causa: erro,
                });
              }
              throw new ErroAssetPost({
                tipo: ehCross ? 'cors' : 'rede',
                mensagem: ehCross
                  ? 'Não foi possível acessar a imagem externa por bloqueio CORS ou indisponibilidade de rede.'
                  : 'Falha de rede ao buscar a imagem.',
                fonte: limpa,
                detalhe: erro instanceof Error ? erro.message : String(erro),
                causa: erro,
              });
            }

            if (!resposta.ok) {
              throw new ErroAssetPost({
                tipo: 'rede',
                mensagem: `Falha ao baixar imagem (HTTP ${resposta.status}).`,
                fonte: limpa,
                detalhe: resposta.statusText,
              });
            }

            const headerMime = normalizarMimeImagem(resposta.headers?.get('content-type'));
            if (headerMime && !MIME_IMAGEM_SUPORTADOS.has(headerMime)) {
              throw new ErroAssetPost({
                tipo: 'mime',
                mensagem: `Resposta não contém uma imagem raster válida (${headerMime}).`,
                fonte: limpa,
              });
            }

            const blob = await resposta.blob();
            if (opcoes.signal?.aborted) {
              throw new ErroAssetPost({
                tipo: 'cancelado',
                mensagem: 'Carregamento de imagem cancelado.',
                fonte: limpa,
              });
            }
            if (!blob || blob.size <= 0) {
              throw new ErroAssetPost({
                tipo: 'vazio',
                mensagem: 'A resposta da imagem veio vazia.',
                fonte: limpa,
              });
            }

            const blobMime = normalizarMimeImagem(blob.type) || headerMime;
            if (blobMime && !MIME_IMAGEM_SUPORTADOS.has(blobMime)) {
              throw new ErroAssetPost({
                tipo: 'mime',
                mensagem: `Formato de imagem não suportado (${blobMime}).`,
                fonte: limpa,
              });
            }
            mime = blobMime;

            const toDataUrl = this.env.blobParaDataUrl ?? blobParaDataUrlPadrao;
            urlParaDecodificar = await toDataUrl(blob);
          }
        }
      }

      const img = await this.decodificarImagemUrl(urlParaDecodificar, {
        crossOrigin:
          typeof fonte === 'string' && ehUrlCrossOrigin(fonte, this.obterOrigin()),
        signal: opcoes.signal,
      });

      const dimsOrig = obterDimensoesFonte(img);
      const maxLado = opcoes.maxLado ?? 0;
      const maior = Math.max(dimsOrig.largura, dimsOrig.altura);
      const precisaRedimensionar = maxLado > 0 && maior > maxLado;
      const precisaCanvas = precisaRedimensionar || Boolean(opcoes.exportarDataUrl);

      let elementoFinal: CanvasImageSource = img;
      let larguraFinal = dimsOrig.largura;
      let alturaFinal = dimsOrig.altura;
      let temTransparencia = mime !== '' && mime !== 'image/jpeg';
      let dataUrlFinal: string | undefined;

      if (precisaCanvas) {
        const escala = precisaRedimensionar ? maxLado / maior : 1;
        larguraFinal = Math.max(1, Math.round(dimsOrig.largura * escala));
        alturaFinal = Math.max(1, Math.round(dimsOrig.altura * escala));
        const canvas = this.criarCanvas(larguraFinal, alturaFinal);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new ErroAssetPost({
            tipo: 'ambiente',
            mensagem: 'Contexto Canvas 2D indisponível para processar imagem.',
            fonte: fonteRotulo,
          });
        }
        // Limpa mantendo canal alfa transparente; jamais preenche branco antes da composição final
        ctx.clearRect(0, 0, larguraFinal, alturaFinal);
        ctx.drawImage(img, 0, 0, larguraFinal, alturaFinal);

        if (mime !== 'image/jpeg') {
          temTransparencia = detectarTransparenciaNoCanvas(ctx, larguraFinal, alturaFinal);
        } else {
          temTransparencia = false;
        }

        if (opcoes.exportarDataUrl) {
          try {
            const mimeSaida = temTransparencia ? 'image/png' : 'image/jpeg';
            dataUrlFinal =
              mimeSaida === 'image/png'
                ? canvas.toDataURL('image/png')
                : canvas.toDataURL('image/jpeg', 0.88);
            mime = mimeSaida;
          } catch (erro) {
            if (erro instanceof Error && erro.name === 'SecurityError') {
              throw new ErroAssetPost({
                tipo: 'cors',
                mensagem: 'Canvas contaminado por imagem externa sem permissão CORS.',
                fonte: fonteRotulo,
                causa: erro,
              });
            }
            throw new ErroAssetPost({
              tipo: 'decodificacao',
              mensagem: 'Falha ao serializar imagem processada.',
              fonte: fonteRotulo,
              causa: erro,
            });
          }
        }

        elementoFinal = canvas;
      }

      if (opcoes.signal?.aborted || this.liberado) {
        throw new ErroAssetPost({
          tipo: 'cancelado',
          mensagem: 'Carregamento de imagem cancelado.',
          fonte: fonteRotulo,
        });
      }

      const resultado: ImagemAssetCarregada = {
        chaveCache,
        fonteOriginal: fonteRotulo,
        mime: mime || 'image/png',
        largura: larguraFinal,
        altura: alturaFinal,
        larguraOriginal: dimsOrig.largura,
        alturaOriginal: dimsOrig.altura,
        temTransparencia,
        redimensionada: precisaRedimensionar,
        elemento: elementoFinal,
        ...(dataUrlFinal ? { dataUrl: dataUrlFinal } : {}),
        ...(objectUrlCriado && elementoFinal === img ? { objectUrl: objectUrlCriado } : {}),
      };

      // Se já copiou para Canvas, pode revogar o ObjectURL temporário imediatamente
      if (objectUrlCriado && elementoFinal !== img) {
        this.revogarObjectUrl(objectUrlCriado);
      }

      this.cacheImagens.set(chaveCache, resultado);
      return resultado;
    } catch (erro) {
      if (objectUrlCriado) {
        this.revogarObjectUrl(objectUrlCriado);
      }
      if (erro instanceof ErroAssetPost) {
        throw erro;
      }
      throw new ErroAssetPost({
        tipo: 'decodificacao',
        mensagem:
          erro instanceof Error ? erro.message : 'Erro desconhecido ao carregar imagem.',
        fonte: fonteRotulo,
        causa: erro,
      });
    }
  }

  /**
   * Inicia um novo ciclo de carga para um canal lógico (ex.: 'preview' ou 'exportacao'),
   * cancelando automaticamente qualquer requisição anterior pendente nesse canal.
   */
  iniciarCanalRequisicao(
    canal: string,
    signalExterno?: AbortSignal
  ): {
    token: number;
    signal: AbortSignal;
    ehAtual: () => boolean;
  } {
    const anteriorCtrl = this.abortPorCanal.get(canal);
    if (anteriorCtrl) {
      anteriorCtrl.abort();
    }

    const token = (this.sequenciaPorCanal.get(canal) || 0) + 1;
    this.sequenciaPorCanal.set(canal, token);

    const ctrl = new AbortController();
    this.abortPorCanal.set(canal, ctrl);

    if (signalExterno) {
      if (signalExterno.aborted) {
        ctrl.abort();
      } else {
        signalExterno.addEventListener('abort', () => ctrl.abort(), { once: true });
      }
    }

    return {
      token,
      signal: ctrl.signal,
      ehAtual: () => !this.liberado && this.sequenciaPorCanal.get(canal) === token && !ctrl.signal.aborted,
    };
  }

  /**
   * Carrega todos os assets necessários para compor e desenhar um slide específico
   * (fontes + logo institucional + foto opcional/obrigatória), com controle de concorrência.
   */
  async prepararAssetsParaSlide(params: {
    slide: SlidePostInstagram;
    canal?: string;
    maxLadoFoto?: number;
    exigirFontes?: boolean;
    lancarSeFotoFalhar?: boolean;
    versao?: string;
    signal?: AbortSignal;
  }): Promise<AssetsSlidePostCarregados> {
    const canal = params.canal || 'padrao';
    const controle = this.iniciarCanalRequisicao(canal, params.signal);
    const temaAtivo: TemaArteInstagram = params.slide.tema || 'escuro';
    const logoSrc = obterLogoCampusSrcPorTema(temaAtivo);
    const fotoObrigatoria = deveExibirFotoNoSlide(params.slide);
    const fotoUrl = fotoObrigatoria ? (params.slide.fotoUrl || '').trim() : '';

    const [fontes, logoRes, fotoRes] = await Promise.all([
      this.garantirFontesCarregadas({ exigirTodas: params.exigirFontes }),
      this.carregarImagemValidada(logoSrc, {
        versao: params.versao,
        signal: controle.signal,
      }).then(
        (asset) => ({ asset, erro: null as ErroAssetPost | null }),
        (err) => ({
          asset: null as ImagemAssetCarregada | null,
          erro:
            err instanceof ErroAssetPost
              ? err
              : new ErroAssetPost({
                  tipo: 'rede',
                  mensagem: 'Falha ao carregar logo do campus.',
                  fonte: logoSrc,
                  causa: err,
                }),
        })
      ),
      fotoUrl
        ? this.carregarImagemValidada(fotoUrl, {
            maxLado: params.maxLadoFoto ?? 1400,
            versao: params.versao,
            signal: controle.signal,
          }).then(
            (asset) => ({ asset, erro: null as ErroAssetPost | null }),
            (err) => ({
              asset: null as ImagemAssetCarregada | null,
              erro:
                err instanceof ErroAssetPost
                  ? err
                  : new ErroAssetPost({
                      tipo: 'decodificacao',
                      mensagem: 'Falha ao carregar foto do objeto.',
                      fonte: fotoUrl,
                      causa: err,
                    }),
            })
          )
        : Promise.resolve({
            asset: null as ImagemAssetCarregada | null,
            erro: null as ErroAssetPost | null,
          }),
    ]);

    if (!controle.ehAtual()) {
      throw new ErroAssetPost({
        tipo: 'cancelado',
        mensagem: 'Resultado descartado por requisição mais recente.',
      });
    }

    if (params.lancarSeFotoFalhar && fotoRes.erro) {
      throw fotoRes.erro;
    }

    return {
      fontes,
      logoCampus: logoRes.asset,
      logoCampusErro: logoRes.erro,
      foto: fotoRes.asset,
      fotoErro: fotoRes.erro,
    };
  }

  obterEstatisticaCache(): { imagensEmCache: number; cargasEmVoo: number } {
    return {
      imagensEmCache: this.cacheImagens.size,
      cargasEmVoo: this.emVoo.size,
    };
  }

  invalidarFontes(): void {
    this.promessaFontes = null;
  }

  invalidarImagem(chaveOuFonte: string): number {
    let removidos = 0;
    for (const [chave, asset] of this.cacheImagens.entries()) {
      if (chave === chaveOuFonte || asset.fonteOriginal === chaveOuFonte || chave.includes(chaveOuFonte)) {
        fecharElementoSeNecessario(asset, (u) => this.revogarObjectUrl(u));
        this.cacheImagens.delete(chave);
        removidos += 1;
      }
    }
    return removidos;
  }

  limparCache(): void {
    for (const asset of this.cacheImagens.values()) {
      fecharElementoSeNecessario(asset, (u) => this.revogarObjectUrl(u));
    }
    this.cacheImagens.clear();
    this.promessaFontes = null;
  }

  liberar(): void {
    this.liberado = true;
    for (const ctrl of this.abortPorCanal.values()) {
      ctrl.abort();
    }
    this.abortPorCanal.clear();
    this.limparCache();
    for (const url of [...this.urlsTemporariasRastreadas]) {
      this.revogarObjectUrl(url);
    }
    this.emVoo.clear();
  }
}

export const carregadorAssetsPostPadrao = new CarregadorAssetsPost();
