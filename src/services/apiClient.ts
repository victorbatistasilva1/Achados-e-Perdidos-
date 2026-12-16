const CHAVES_LEGADAS_SENSIVEIS = [
  'sigap_itens_v1',
  'sigap_contador_v1',
  'sigap_seed_aplicado_v1',
  'sigap_sessao_local_v1',
  'sigap_usuarios_local_v1',
  'sigap_reset_tokens_v1',
] as const;

let tokenSessaoEmMemoria: string | null = null;
let aoExpirarSessaoCallback: ((mensagem: string) => void) | null = null;
const REQUEST_TIMEOUT_MS = 15000;

export function definirTokenSessao(token: string | null): void {
  tokenSessaoEmMemoria = token && token.trim() ? token.trim() : null;
}

export function obterTokenSessao(): string | null {
  return tokenSessaoEmMemoria;
}

export function registrarCallbackSessaoExpirada(
  cb: ((mensagem: string) => void) | null
): void {
  aoExpirarSessaoCallback = cb;
}

/**
 * Remove quaisquer vestígios legados de tokens, contas ou dados pessoais
 * armazenados anteriormente em localStorage.
 */
export function purgarDadosSensiveisLocalStorage(): void {
  if (typeof window === 'undefined') return;
  try {
    for (const chave of CHAVES_LEGADAS_SENSIVEIS) {
      window.localStorage.removeItem(chave);
    }
  } catch {
    // ignora falha de acesso ao armazenamento
  }
}

export class ErroApiSigap extends Error {
  readonly status: number;

  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.name = 'ErroApiSigap';
    this.status = status;
  }
}

export async function requisitarApi<T>(
  caminho: string,
  opcoes: {
    metodo?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    corpo?: unknown;
    autenticado?: boolean;
    silencioso401?: boolean;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const metodo = opcoes.metodo || 'GET';
  const timeoutMs = opcoes.timeoutMs ?? REQUEST_TIMEOUT_MS;
  const headers: Record<string, string> = {
    'X-Requested-With': 'SIGAP-SPA',
  };

  if (opcoes.corpo !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (opcoes.autenticado !== false && tokenSessaoEmMemoria) {
    headers.Authorization = `Bearer ${tokenSessaoEmMemoria}`;
  }

  const controller = new AbortController();
  const timeoutId =
    typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), timeoutMs)
      : setTimeout(() => controller.abort(), timeoutMs);

  let resposta: Response;
  try {
    resposta = await fetch(caminho, {
      method: metodo,
      headers,
      credentials: 'same-origin',
      signal: controller.signal,
      body: opcoes.corpo !== undefined ? JSON.stringify(opcoes.corpo) : undefined,
    });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ErroApiSigap(
        'Tempo limite de resposta do servidor excedido. Tente novamente.',
        0
      );
    }
    throw new ErroApiSigap(
      'Falha de conexão com o servidor. Verifique sua rede e tente novamente.',
      0
    );
  } finally {
    if (typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    } else {
      clearTimeout(timeoutId);
    }
  }

  let dados: Record<string, unknown> = {};
  const contentType = (resposta.headers.get('content-type') || '').toLowerCase();
  const ehJson = contentType.includes('application/json');
  let jsonInvalido = false;

  if (ehJson) {
    try {
      const parsed = (await resposta.json()) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        dados = parsed as Record<string, unknown>;
      } else {
        jsonInvalido = true;
      }
    } catch {
      jsonInvalido = true;
    }
  }

  if (!resposta.ok) {
    const mensagemPadrao =
      !ehJson && (resposta.status === 404 || resposta.status === 405)
        ? `Servidor da API (/api) indisponível neste endereço (HTTP ${resposta.status}). Verifique se a função serverless (/api/index.js) ou o servidor Node.js está ativo.`
        : resposta.status === 403
          ? 'Acesso recusado na verificação de segurança (403). Recarregue a página e tente novamente.'
          : resposta.status >= 500
            ? `O servidor está temporariamente indisponível (HTTP ${resposta.status}). Tente novamente em instantes.`
            : 'Não foi possível concluir a solicitação no servidor.';
    const mensagem =
      typeof dados.erro === 'string' && dados.erro.trim()
        ? dados.erro
        : mensagemPadrao;
    if (
      resposta.status === 401 &&
      opcoes.autenticado !== false &&
      !opcoes.silencioso401
    ) {
      definirTokenSessao(null);
      aoExpirarSessaoCallback?.(mensagem);
    }
    throw new ErroApiSigap(mensagem, resposta.status);
  }

  if (!ehJson || jsonInvalido) {
    throw new ErroApiSigap(
      resposta.redirected || contentType.includes('text/html')
        ? 'A visualização exigiu nova verificação do navegador (ou os cookies de terceiros estão bloqueados). Recarregue a página e tente novamente.'
        : 'Resposta inesperada recebida do servidor. Recarregue a página e tente novamente.',
      resposta.status || 502
    );
  }

  return dados as T;
}
