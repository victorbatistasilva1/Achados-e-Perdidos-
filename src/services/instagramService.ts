import type {
  FormatoPostInstagram,
  PostInstagram,
  StatusIntegracaoInstagram,
  TipoPostInstagram,
} from '../types/sigap';
import { requisitarApi } from './apiClient';

export async function listarPostsInstagramApi(): Promise<PostInstagram[]> {
  const res = await requisitarApi<{ posts: PostInstagram[] }>('/api/instagram/posts');
  return Array.isArray(res.posts) ? res.posts : [];
}

export async function obterStatusInstagramApi(): Promise<StatusIntegracaoInstagram> {
  return requisitarApi<StatusIntegracaoInstagram>('/api/instagram/status');
}

export async function gerarPostInstagramParaItemApi(
  itemId: string,
  opcoes: {
    tipo?: TipoPostInstagram;
    formato?: FormatoPostInstagram;
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
  } = {}
): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    `/api/instagram/posts/item/${encodeURIComponent(itemId)}`,
    {
      metodo: 'POST',
      corpo: opcoes,
      timeoutMs: 30000,
    }
  );
  return res.post;
}

export async function gerarResumoSemanalInstagramApi(): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    '/api/instagram/posts/resumo-semanal',
    {
      metodo: 'POST',
      corpo: {},
      timeoutMs: 30000,
    }
  );
  return res.post;
}

export async function atualizarPostInstagramApi(
  postId: string,
  dados: {
    legenda?: string;
    altText?: string;
    formato?: FormatoPostInstagram;
    documentoPessoal?: boolean;
    incluirFoto?: boolean;
    regerarLegenda?: boolean;
  }
): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    `/api/instagram/posts/${encodeURIComponent(postId)}`,
    {
      metodo: 'PATCH',
      corpo: dados,
      timeoutMs: dados.regerarLegenda ? 30000 : 15000,
    }
  );
  return res.post;
}

export async function aprovarPostInstagramApi(
  postId: string
): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    `/api/instagram/posts/${encodeURIComponent(postId)}/aprovar`,
    {
      metodo: 'POST',
      corpo: {},
    }
  );
  return res.post;
}

export async function enviarMidiaJpegInstagramApi(
  imagemBase64: string
): Promise<{ arquivo: string; caminho: string; tamanhoBytes: number }> {
  return requisitarApi<{ arquivo: string; caminho: string; tamanhoBytes: number }>(
    '/api/instagram/midia',
    {
      metodo: 'POST',
      corpo: { imagemBase64 },
      timeoutMs: 30000,
    }
  );
}

export async function publicarPostInstagramApi(
  postId: string,
  opcoes: {
    modo: 'automatico' | 'manual';
    arquivos?: string[];
  }
): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    `/api/instagram/posts/${encodeURIComponent(postId)}/publicar`,
    {
      metodo: 'POST',
      corpo: opcoes,
      timeoutMs: opcoes.modo === 'automatico' ? 45000 : 15000,
    }
  );
  return res.post;
}

export async function descartarPostInstagramApi(
  postId: string
): Promise<PostInstagram> {
  const res = await requisitarApi<{ post: PostInstagram }>(
    `/api/instagram/posts/${encodeURIComponent(postId)}/descartar`,
    {
      metodo: 'POST',
      corpo: {},
    }
  );
  return res.post;
}
