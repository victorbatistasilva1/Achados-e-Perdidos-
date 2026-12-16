import type {
  FormatoPostInstagram,
  PostInstagram,
  StatusIntegracaoInstagram,
} from '../src/types/sigap';

const GRAPH_API_BASE = 'https://graph.facebook.com/v21.0';
const MAX_JPEG_BYTES = 8 * 1024 * 1024; // 8 MB (limite oficial Instagram Graph API)
const REGEX_NOME_ARQUIVO_MIDIA = /^ig-[a-zA-Z0-9_-]{4,80}\.jpg$/;
const DIAS_VALIDADE_TOKEN_LONGA_DURACAO = 60;
const DIAS_AVISO_EXPIRACAO_TOKEN = 10;

export interface MidiaInstagramArmazenada {
  arquivo: string;
  conteudoBase64: string;
  mime: 'image/jpeg';
  criadoEm: string;
}

export function validarNomeArquivoMidiaInstagram(arquivo: string): boolean {
  return REGEX_NOME_ARQUIVO_MIDIA.test(arquivo);
}

/**
 * Valida payload JPEG (data URL ou base64 puro) e magic bytes FF D8 FF até 8 MB.
 */
export function validarEExtrairJpegBase64(bruto: unknown): {
  valido: boolean;
  base64?: string;
  tamanhoBytes?: number;
  erro?: string;
} {
  if (typeof bruto !== 'string' || !bruto.trim()) {
    return { valido: false, erro: 'Envie a imagem JPEG gerada para publicação.' };
  }
  const aparada = bruto.trim();
  let base64 = aparada;
  const matchDataUrl = /^data:image\/jpe?g;base64,([A-Za-z0-9+/=]+)$/i.exec(aparada);
  if (matchDataUrl) {
    base64 = matchDataUrl[1];
  } else if (/^data:/i.test(aparada) || !/^[A-Za-z0-9+/=]+$/.test(aparada)) {
    return {
      valido: false,
      erro: 'Formato inválido: a API do Instagram aceita apenas imagens JPEG.',
    };
  }

  const buffer = Buffer.from(base64, 'base64');
  if (buffer.length < 32) {
    return { valido: false, erro: 'Imagem JPEG vazia ou corrompida.' };
  }
  if (buffer.length > MAX_JPEG_BYTES) {
    return {
      valido: false,
      erro: 'A imagem JPEG excede o limite de 8 MB aceito pelo Instagram.',
    };
  }
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
    return {
      valido: false,
      erro: 'O conteúdo enviado não corresponde a um arquivo JPEG válido.',
    };
  }

  return {
    valido: true,
    base64,
    tamanhoBytes: buffer.length,
  };
}

export function obterConfiguracaoInstagramEnv() {
  const accountId = (process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID || '').trim();
  const accessToken = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const autoPublishEnv =
    (process.env.INSTAGRAM_AUTO_PUBLISH || '').trim().toLowerCase() === 'true';
  const tokenCreatedAt = (process.env.INSTAGRAM_TOKEN_CREATED_AT || '').trim();
  const tokenExpiresAt = (process.env.INSTAGRAM_TOKEN_EXPIRES_AT || '').trim();

  return {
    accountId,
    accessToken,
    credenciaisConfiguradas: Boolean(accountId && accessToken),
    autoPublicacaoAtiva: autoPublishEnv && Boolean(accountId && accessToken),
    tokenCreatedAt,
    tokenExpiresAt,
  };
}

export function calcularStatusTokenInstagram(
  agora: Date = new Date()
): Pick<
  StatusIntegracaoInstagram,
  | 'autoPublicacaoAtiva'
  | 'credenciaisConfiguradas'
  | 'tokenExpiraEm'
  | 'diasParaExpirarToken'
  | 'avisoTokenExpirando'
  | 'tokenExpirado'
  | 'mensagemToken'
> {
  const cfg = obterConfiguracaoInstagramEnv();
  if (!cfg.credenciaisConfiguradas) {
    return {
      autoPublicacaoAtiva: false,
      credenciaisConfiguradas: false,
      avisoTokenExpirando: false,
      tokenExpirado: false,
      mensagemToken:
        'Publicação automática desligada (credenciais do Instagram não configuradas). Fluxo manual ativo.',
    };
  }

  let dataExpiracao: Date | null = null;
  if (cfg.tokenExpiresAt) {
    const dt = new Date(cfg.tokenExpiresAt);
    if (!Number.isNaN(dt.getTime())) dataExpiracao = dt;
  } else if (cfg.tokenCreatedAt) {
    const criado = new Date(cfg.tokenCreatedAt);
    if (!Number.isNaN(criado.getTime())) {
      dataExpiracao = new Date(
        criado.getTime() + DIAS_VALIDADE_TOKEN_LONGA_DURACAO * 24 * 60 * 60 * 1000
      );
    }
  }

  if (!dataExpiracao) {
    return {
      autoPublicacaoAtiva: cfg.autoPublicacaoAtiva,
      credenciaisConfiguradas: true,
      avisoTokenExpirando: false,
      tokenExpirado: false,
      mensagemToken: cfg.autoPublicacaoAtiva
        ? 'Publicação automática ativa. Configure INSTAGRAM_TOKEN_CREATED_AT para monitorar o vencimento de 60 dias.'
        : 'Credenciais configuradas com publicação automática desligada (fluxo manual).',
    };
  }

  const diffDias = Math.ceil(
    (dataExpiracao.getTime() - agora.getTime()) / (24 * 60 * 60 * 1000)
  );
  const tokenExpirado = diffDias <= 0;
  const avisoTokenExpirando = !tokenExpirado && diffDias <= DIAS_AVISO_EXPIRACAO_TOKEN;
  const isoExpira = dataExpiracao.toISOString();

  let mensagemToken: string;
  if (tokenExpirado) {
    mensagemToken =
      'O token de longa duração do Instagram venceu (ciclo de 60 dias). Renove INSTAGRAM_ACCESS_TOKEN.';
  } else if (avisoTokenExpirando) {
    mensagemToken = `O token de longa duração do Instagram vence em ${diffDias} ${
      diffDias === 1 ? 'dia' : 'dias'
    }. Renove antes de expirar.`;
  } else {
    mensagemToken = cfg.autoPublicacaoAtiva
      ? `Publicação automática ativa (token válido por mais ${diffDias} dias).`
      : `Publicação automática desligada (token válido por mais ${diffDias} dias).`;
  }

  return {
    autoPublicacaoAtiva: cfg.autoPublicacaoAtiva,
    credenciaisConfiguradas: true,
    tokenExpiraEm: isoExpira,
    diasParaExpirarToken: diffDias,
    avisoTokenExpirando,
    tokenExpirado,
    mensagemToken,
  };
}

export function montarStatusIntegracaoInstagram(
  posts: readonly PostInstagram[],
  agora: Date = new Date()
): StatusIntegracaoInstagram {
  const tokenInfo = calcularStatusTokenInstagram(agora);
  const falhasPublicacao = posts
    .filter((p) => p.status !== 'descartado' && p.status !== 'publicado' && Boolean(p.erroPublicacao))
    .slice(0, 10)
    .map((p) => ({
      postId: p.id,
      codigoPrincipal: p.codigoPrincipal,
      erro: p.erroPublicacao || 'Falha desconhecida ao publicar.',
      atualizadoEm: p.atualizadoEm,
    }));

  return {
    ...tokenInfo,
    falhasPublicacao,
  };
}

async function chamarGraphApi(
  endpoint: string,
  params: Record<string, string>,
  fetchImpl: typeof fetch = fetch
): Promise<Record<string, unknown>> {
  const url = `${GRAPH_API_BASE}${endpoint}`;
  const body = new URLSearchParams(params);
  const resp = await fetchImpl(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
    signal: AbortSignal.timeout(25000),
  });

  const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;
  if (!resp.ok) {
    const erroObj =
      data.error && typeof data.error === 'object'
        ? (data.error as Record<string, unknown>)
        : null;
    const msg =
      (erroObj && typeof erroObj.message === 'string' && erroObj.message) ||
      `Erro HTTP ${resp.status} na Instagram Graph API.`;
    throw new Error(msg);
  }
  return data;
}

/**
 * Publica mídia no Instagram via Graph API em duas etapas:
 * 1) Criação de container de mídia (+ filhos se carrossel)
 * 2) Publicação do container (`media_publish`)
 */
export async function publicarNoInstagramGraphApi(params: {
  formato: FormatoPostInstagram;
  urlsPublicas: readonly string[];
  legenda: string;
  altText: string;
  fetchImpl?: typeof fetch;
}): Promise<{ instagramMediaId: string }> {
  const cfg = obterConfiguracaoInstagramEnv();
  if (!cfg.autoPublicacaoAtiva) {
    throw new Error(
      'Publicação automática no Instagram está desativada ou sem credenciais configuradas.'
    );
  }
  if (params.urlsPublicas.length === 0) {
    throw new Error('Nenhuma imagem pública disponível para envio ao Instagram.');
  }

  for (const rawUrl of params.urlsPublicas) {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('URL de mídia inválida para publicação.');
    }
  }

  const fetchImpl = params.fetchImpl ?? fetch;
  const igUserId = encodeURIComponent(cfg.accountId);

  // Carrossel (2 a 10 imagens)
  if (params.formato === 'carrossel' && params.urlsPublicas.length > 1) {
    const childIds: string[] = [];
    for (const imageUrl of params.urlsPublicas.slice(0, 10)) {
      const child = await chamarGraphApi(
        `/${igUserId}/media`,
        {
          image_url: imageUrl,
          is_carousel_item: 'true',
          access_token: cfg.accessToken,
        },
        fetchImpl
      );
      const childId = typeof child.id === 'string' ? child.id : '';
      if (!childId) {
        throw new Error('Falha ao criar item de carrossel na Graph API.');
      }
      childIds.push(childId);
    }

    const container = await chamarGraphApi(
      `/${igUserId}/media`,
      {
        media_type: 'CAROUSEL',
        children: childIds.join(','),
        caption: params.legenda,
        access_token: cfg.accessToken,
      },
      fetchImpl
    );
    const creationId = typeof container.id === 'string' ? container.id : '';
    if (!creationId) {
      throw new Error('Falha ao criar container do carrossel na Graph API.');
    }

    const publicado = await chamarGraphApi(
      `/${igUserId}/media_publish`,
      {
        creation_id: creationId,
        access_token: cfg.accessToken,
      },
      fetchImpl
    );
    const mediaId = typeof publicado.id === 'string' ? publicado.id : '';
    if (!mediaId) {
      throw new Error('Instagram não retornou o identificador da publicação.');
    }
    return { instagramMediaId: mediaId };
  }

  // Feed (4:5) ou Story (9:16)
  const payloadContainer: Record<string, string> = {
    image_url: params.urlsPublicas[0],
    access_token: cfg.accessToken,
  };
  if (params.formato === 'story') {
    payloadContainer.media_type = 'STORIES';
  } else {
    payloadContainer.caption = params.legenda;
    if (params.altText) {
      payloadContainer.alt_text = params.altText;
    }
  }

  const container = await chamarGraphApi(
    `/${igUserId}/media`,
    payloadContainer,
    fetchImpl
  );
  const creationId = typeof container.id === 'string' ? container.id : '';
  if (!creationId) {
    throw new Error('Falha ao criar container de mídia na Graph API.');
  }

  const publicado = await chamarGraphApi(
    `/${igUserId}/media_publish`,
    {
      creation_id: creationId,
      access_token: cfg.accessToken,
    },
    fetchImpl
  );
  const mediaId = typeof publicado.id === 'string' ? publicado.id : '';
  if (!mediaId) {
    throw new Error('Instagram não retornou o identificador da publicação.');
  }
  return { instagramMediaId: mediaId };
}
