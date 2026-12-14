import 'dotenv/config';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { criarAppSigap } from './server/app.ts';

async function iniciarServidor() {
  const { app, store } = criarAppSigap();
  await store.inicializar();
  await store.sincronizarSuperAdminDeEnv();

  const ehProducao = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (ehProducao) {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(
        express.static(distDir, {
          setHeaders(res, filePath) {
            const base = path.basename(filePath);
            if (
              base === 'sw.js' ||
              base === 'registerSW.js' ||
              base === 'manifest.webmanifest' ||
              filePath.endsWith('.html')
            ) {
              res.setHeader('Cache-Control', 'no-cache');
            } else if (filePath.includes(`${path.sep}assets${path.sep}`) && !filePath.includes(`${path.sep}aistudio${path.sep}`) && !filePath.includes(`${path.sep}logos${path.sep}`)) {
              res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
            } else {
              res.setHeader('Cache-Control', 'public, max-age=86400');
            }
          },
        })
      );
      app.get('*', (_req, res) => {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const porta = Number.parseInt(process.env.PORT || '3000', 10) || 3000;
  httpServer.listen(porta, '0.0.0.0', () => {
    console.log(`SIGAP servidor em execução na porta ${porta}`);
  });
}

iniciarServidor().catch((err) => {
  console.error('Falha ao iniciar o servidor SIGAP:', err);
  process.exit(1);
});
