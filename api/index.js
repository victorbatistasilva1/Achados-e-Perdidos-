import { obterAppVercel } from './_server.mjs';

export default async function handler(req, res) {
  try {
    const app = await obterAppVercel();
    return app(req, res);
  } catch (err) {
    console.error(
      '[SIGAP] Erro inesperado no handler serverless:',
      err instanceof Error ? err.message : 'erro desconhecido'
    );
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          erro: 'Falha ao processar requisição na função serverless.',
        })
      );
    }
  }
}
