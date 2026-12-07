import { criarAppSigap } from './app.ts';

let instanciaApp: ReturnType<typeof criarAppSigap> | null = null;
let initPromise: Promise<void> | null = null;

function obterOuCriarInstancia() {
  if (!instanciaApp) {
    instanciaApp = criarAppSigap({
      nodeEnv: process.env.NODE_ENV || 'production',
      serverless: true,
    });
  }
  return instanciaApp;
}

async function garantirInicializacao(): Promise<void> {
  const { store } = obterOuCriarInstancia();
  if (!initPromise) {
    initPromise = (async () => {
      try {
        await store.inicializar();
        await store.sincronizarSuperAdminDeEnv();
      } catch (err) {
        initPromise = null;
        console.warn(
          '[SIGAP] Inicialização parcial do banco em serverless:',
          err instanceof Error ? err.message : 'erro desconhecido'
        );
      }
    })();
  }
  await initPromise;
}

export async function obterAppVercel() {
  const { app } = obterOuCriarInstancia();
  await garantirInicializacao();
  return app;
}
