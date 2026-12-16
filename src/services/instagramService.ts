import type { ItemAchado, KitTextosInstagram } from '../types/sigap';
import { requisitarApi } from './apiClient';

export async function gerarKitTextosInstagramApi(params: {
  itemId: string;
  documentoPessoal?: boolean;
  temFoto?: boolean;
  variacao?: number;
}): Promise<KitTextosInstagram> {
  const res = await requisitarApi<{ kit: KitTextosInstagram }>(
    '/api/instagram/gerar-textos',
    {
      metodo: 'POST',
      corpo: {
        modo: 'objeto',
        itemId: params.itemId,
        ...(typeof params.documentoPessoal === 'boolean'
          ? { documentoPessoal: params.documentoPessoal }
          : {}),
        ...(typeof params.temFoto === 'boolean'
          ? { temFoto: params.temFoto }
          : {}),
        ...(typeof params.variacao === 'number'
          ? { variacao: params.variacao }
          : {}),
      },
    }
  );
  return res.kit;
}

export async function gerarKitTextosResumoSemanalApi(
  variacao = 0
): Promise<{ kit: KitTextosInstagram; totalItens: number }> {
  return requisitarApi<{ kit: KitTextosInstagram; totalItens: number }>(
    '/api/instagram/gerar-textos',
    {
      metodo: 'POST',
      corpo: {
        modo: 'resumo_semanal',
        variacao,
      },
    }
  );
}

export async function registrarDownloadPostInstagramApi(
  itemId: string
): Promise<ItemAchado> {
  const res = await requisitarApi<{ item: ItemAchado }>(
    `/api/instagram/itens/${encodeURIComponent(itemId)}/baixado`,
    {
      metodo: 'POST',
    }
  );
  return res.item;
}
