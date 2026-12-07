import { criarAppSigap } from './app.ts';

const { app, store } = criarAppSigap({
  nodeEnv: process.env.NODE_ENV || 'production',
});

let initPromise: Promise<void> | null = null;

async function garantirInicializacao(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await store.inicializar();
      await store.sincronizarSuperAdminDeEnv();
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  await initPromise;
}

export async function obterAppVercel() {
  await garantirInicializacao();
  return app;
}

export { app };
