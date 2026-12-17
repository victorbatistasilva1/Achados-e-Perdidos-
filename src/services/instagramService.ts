import type {
  FormatoArteInstagram,
  ItemAchado,
  KitTextosInstagram,
  TemaArteInstagram,
} from '../types/sigap';
import { requisitarApi } from './apiClient';

export async function gerarKitTextosInstagramApi(params: {
  itemId: string;
  documentoPessoal?: boolean;
  temFoto?: boolean;
  variacao?: number;
  formato?: FormatoArteInstagram;
  tema?: TemaArteInstagram;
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
        ...(params.formato ? { formato: params.formato } : {}),
        ...(params.tema ? { tema: params.tema } : {}),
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
