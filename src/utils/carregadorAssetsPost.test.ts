import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CarregadorAssetsPost,
  ErroAssetPost,
  FONTES_OBRIGATORIAS_POST_SIGAP,
  gerarChaveCacheImagem,
} from './carregadorAssetsPost';

function criarAmbienteFake(opcoes: {
  fontesCarregadas?: boolean;
  fontesAusentes?: Set<string>;
  falharLoadFonte?: boolean;
  timeoutFontesMs?: number;
  fetchFn?: typeof fetch;
  simularErroDecode?: boolean;
  dimensoesImg?: { largura: number; altura: number };
  pixelsAlpha?: number[];
  simularSecurityErrorToDataUrl?: boolean;
} = {}) {
  const chamadasLoad: string[] = [];
  const chamadasImagemSrc: string[] = [];
  const urlsCriadas: string[] = [];
  const urlsRevogadas: string[] = [];
  const operacoesCanvas: { tipo: string; args: unknown[] }[] = [];

  const env = {
    obterOriginAtual: () => 'https://sigap.ifrn.edu.br',
    timeoutFontesMs: opcoes.timeoutFontesMs,
    obterFontFaceSet: () =>
      ({
        ready: Promise.resolve(),
        load: async (desc: string) => {
          chamadasLoad.push(desc);
          if (opcoes.falharLoadFonte) {
            throw new Error('Falha ao baixar arquivo WOFF2');
          }
          return [];
        },
        check: (desc: string) => {
          if (opcoes.falharLoadFonte) return false;
          if (opcoes.fontesAusentes?.has(desc)) return false;
          return opcoes.fontesCarregadas ?? true;
        },
      }) as unknown as FontFaceSet,
    fetchFn: opcoes.fetchFn,
    criarObjectURL: (blob: Blob) => {
      const u = `blob:mock-${urlsCriadas.length + 1}-${blob.size}`;
      urlsCriadas.push(u);
      return u;
    },
    revogarObjectURL: (url: string) => {
      urlsRevogadas.push(url);
    },
    blobParaDataUrl: async (blob: Blob) => {
      const mime = blob.type || 'image/png';
      return `data:${mime};base64,ZmFrZQ==`;
    },
    criarImagem: () => {
      const img = {
        crossOrigin: '',
        naturalWidth: 0,
        naturalHeight: 0,
        onload: null as null | (() => void),
        onerror: null as null | (() => void),
        set src(val: string) {
          chamadasImagemSrc.push(val);
          queueMicrotask(() => {
            if (opcoes.simularErroDecode) {
              img.onerror?.();
              return;
            }
            const dims = opcoes.dimensoesImg ?? { largura: 800, altura: 600 };
            img.naturalWidth = dims.largura;
            img.naturalHeight = dims.altura;
            img.onload?.();
          });
        },
      };
      return img as unknown as HTMLImageElement;
    },
    criarCanvas: (largura: number, altura: number) => {
      const ctx = {
        clearRect: (...args: unknown[]) => operacoesCanvas.push({ tipo: 'clearRect', args }),
        fillRect: (...args: unknown[]) => operacoesCanvas.push({ tipo: 'fillRect', args }),
        drawImage: (...args: unknown[]) => operacoesCanvas.push({ tipo: 'drawImage', args }),
        getImageData: () => {
          const alphas = opcoes.pixelsAlpha ?? [255, 255];
          const data = new Uint8ClampedArray(alphas.length * 4);
          alphas.forEach((a, i) => {
            data[i * 4] = 20;
            data[i * 4 + 1] = 80;
            data[i * 4 + 2] = 50;
            data[i * 4 + 3] = a;
          });
          return { data } as ImageData;
        },
      };
      const canvas = {
        width: largura,
        height: altura,
        getContext: () => ctx as unknown as CanvasRenderingContext2D,
        toDataURL: (mime: string) => {
          operacoesCanvas.push({ tipo: 'toDataURL', args: [mime] });
          if (opcoes.simularSecurityErrorToDataUrl) {
            const err = new Error('Tainted canvases may not be exported.');
            err.name = 'SecurityError';
            throw err;
          }
          return `data:${mime};base64,cmVk`;
        },
      };
      return canvas as unknown as HTMLCanvasElement;
    },
  };

  return {
    env,
    chamadasLoad,
    chamadasImagemSrc,
    urlsCriadas,
    urlsRevogadas,
    operacoesCanvas,
  };
}

test('CarregadorAssetsPost carrega e verifica pesos oficiais sem JetBrains Mono 700', async () => {
  const { env, chamadasLoad } = criarAmbienteFake({ fontesCarregadas: true });
  const carregador = new CarregadorAssetsPost(env);

  const estado = await carregador.garantirFontesCarregadas({ exigirTodas: true });
  assert.equal(estado.disponivel, true);
  assert.equal(estado.prontas, true);
  assert.equal(estado.tentativas, 1);
  assert.equal(estado.carregadas.length, FONTES_OBRIGATORIAS_POST_SIGAP.length);
  assert.equal(estado.ausentes.length, 0);
  assert.ok(chamadasLoad.includes('400 24px "Inter"'));
  assert.ok(chamadasLoad.includes('500 24px "Inter"'));
  assert.ok(chamadasLoad.includes('600 24px "Inter"'));
  assert.ok(chamadasLoad.includes('700 24px "Inter"'));
  assert.ok(chamadasLoad.includes('600 24px "Manrope"'));
  assert.ok(chamadasLoad.includes('700 24px "Manrope"'));
  assert.ok(chamadasLoad.includes('800 24px "Manrope"'));
  assert.ok(chamadasLoad.includes('800 24px "Plus Jakarta Sans"'));
  assert.ok(chamadasLoad.includes('500 24px "JetBrains Mono"'));
  assert.ok(chamadasLoad.includes('600 24px "JetBrains Mono"'));
  assert.equal(chamadasLoad.includes('700 24px "JetBrains Mono"'), false);

  const envAusente = criarAmbienteFake({
    fontesAusentes: new Set(['700 24px "Inter"']),
    timeoutFontesMs: 25,
  });
  const carregadorAusente = new CarregadorAssetsPost(envAusente.env);
  await assert.rejects(
    () => carregadorAusente.garantirFontesCarregadas({ exigirTodas: true }),
    (err: unknown) =>
      err instanceof ErroAssetPost &&
      err.tipo === 'fonte' &&
      err.message.includes('Algumas fontes não carregaram.')
  );
  // 1 tentativa inicial + 1 nova tentativa automática = 2 passes
  assert.equal(envAusente.chamadasLoad.length, FONTES_OBRIGATORIAS_POST_SIGAP.length * 2);
});

test('CarregadorAssetsPost aguarda timeout e tenta carregar novamente uma vez automaticamente', async () => {
  let tentativa = 0;
  const chamadasPorTentativa: number[] = [];

  const carregadorRecupera = new CarregadorAssetsPost({
    timeoutFontesMs: 25,
    obterFontFaceSet: () =>
      ({
        ready: Promise.resolve(),
        load: async (desc: string) => {
          if (desc === '400 24px "Inter"') {
            tentativa += 1;
            chamadasPorTentativa.push(tentativa);
          }
          if (tentativa === 1) {
            // Simula carga travada na 1a tentativa até estourar timeout
            await new Promise(() => {});
          }
          return [];
        },
        check: () => tentativa >= 2,
      }) as unknown as FontFaceSet,
  });

  const estadoRecuperado = await carregadorRecupera.garantirFontesCarregadas({
    exigirTodas: true,
  });
  assert.equal(estadoRecuperado.prontas, true);
  assert.equal(estadoRecuperado.tentativas, 2);
  assert.deepEqual(chamadasPorTentativa, [1, 2]);
});

test('CarregadorAssetsPost classifica explicitamente falhas de vazio, rede, CORS, MIME e decodificação', async () => {
  const carregadorVazio = new CarregadorAssetsPost(criarAmbienteFake().env);
  await assert.rejects(
    () => carregadorVazio.carregarImagemValidada('   '),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'vazio'
  );

  const carregadorCors = new CarregadorAssetsPost(
    criarAmbienteFake({
      fetchFn: async () => {
        throw new TypeError('Failed to fetch');
      },
    }).env
  );
  await assert.rejects(
    () => carregadorCors.carregarImagemValidada('https://cdn-externo.exemplo/foto.jpg'),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'cors'
  );

  const carregadorRede = new CarregadorAssetsPost(
    criarAmbienteFake({
      fetchFn: async () => new Response('', { status: 404, statusText: 'Not Found' }),
    }).env
  );
  await assert.rejects(
    () => carregadorRede.carregarImagemValidada('/assets/nao-existe.png'),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'rede'
  );

  const carregadorMime = new CarregadorAssetsPost(
    criarAmbienteFake({
      fetchFn: async () =>
        new Response('<html>erro</html>', {
          status: 200,
          headers: { 'content-type': 'text/html; charset=utf-8' },
        }),
    }).env
  );
  await assert.rejects(
    () => carregadorMime.carregarImagemValidada('/assets/arquivo-invalido'),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'mime'
  );

  await assert.rejects(
    () => carregadorMime.carregarImagemValidada('data:image/svg+xml;base64,PHN2Zz48L3N2Zz4='),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'mime'
  );

  const carregadorDecode = new CarregadorAssetsPost(
    criarAmbienteFake({ simularErroDecode: true }).env
  );
  await assert.rejects(
    () => carregadorDecode.carregarImagemValidada('data:image/png;base64,AAAA'),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'decodificacao'
  );

  const carregadorZero = new CarregadorAssetsPost(
    criarAmbienteFake({ dimensoesImg: { largura: 0, altura: 0 } }).env
  );
  await assert.rejects(
    () => carregadorZero.carregarImagemValidada('data:image/png;base64,AAAA'),
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'formato'
  );
});

test('CarregadorAssetsPost preserva transparência durante redimensionamento sem preenchimento branco prematuro', async () => {
  const { env, operacoesCanvas } = criarAmbienteFake({
    dimensoesImg: { largura: 2800, altura: 1400 },
    pixelsAlpha: [255, 0, 128, 255],
  });
  const carregador = new CarregadorAssetsPost(env);

  const assetPng = await carregador.carregarImagemValidada(
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJ',
    { maxLado: 1400, exportarDataUrl: true }
  );

  assert.equal(assetPng.largura, 1400);
  assert.equal(assetPng.altura, 700);
  assert.equal(assetPng.temTransparencia, true);
  assert.equal(assetPng.mime, 'image/png');
  assert.ok(assetPng.dataUrl?.startsWith('data:image/png;'));

  const teveFillRect = operacoesCanvas.some((op) => op.tipo === 'fillRect');
  assert.equal(teveFillRect, false, 'Não pode preencher fundo sólido antes da composição final');
  assert.ok(operacoesCanvas.some((op) => op.tipo === 'clearRect'));
});

test('CarregadorAssetsPost usa cache por identidade de conteúdo/versão, invalida e revoga recursos', async () => {
  const fake = criarAmbienteFake({ dimensoesImg: { largura: 800, altura: 600 } });
  const carregador = new CarregadorAssetsPost(fake.env);

  const img1 = 'data:image/png;base64,AAAA1111';
  const img2 = 'data:image/png;base64,BBBB2222';
  assert.notEqual(gerarChaveCacheImagem(img1), gerarChaveCacheImagem(img2));
  assert.notEqual(
    gerarChaveCacheImagem(img1, { versao: '1' }),
    gerarChaveCacheImagem(img1, { versao: '2' })
  );

  await carregador.carregarImagemValidada(img1);
  await carregador.carregarImagemValidada(img1);
  assert.equal(fake.chamadasImagemSrc.length, 1);
  assert.equal(carregador.obterEstatisticaCache().imagensEmCache, 1);

  const blobFile = new Blob(['conteudo-png'], { type: 'image/png' });
  await carregador.carregarImagemValidada(blobFile);
  assert.equal(fake.urlsCriadas.length, 1);
  assert.equal(fake.urlsRevogadas.length, 0);

  carregador.liberar();
  assert.equal(fake.urlsRevogadas.length, 1);
  assert.equal(carregador.obterEstatisticaCache().imagensEmCache, 0);
});

test('CarregadorAssetsPost cancela requisições antigas concorrentes no mesmo canal', async () => {
  let resolverPrimeiraFetch!: (r: Response) => void;
  let chamada = 0;

  const fake = criarAmbienteFake({
    fetchFn: (input) => {
      chamada += 1;
      const url = String(input);
      if (url.includes('foto-lenta') || (chamada === 2 && url.includes('lenta'))) {
        return new Promise<Response>((resolve) => {
          resolverPrimeiraFetch = resolve;
        });
      }
      return Promise.resolve(
        new Response('ok', {
          status: 200,
          headers: { 'content-type': 'image/png' },
        })
      );
    },
  });

  const carregador = new CarregadorAssetsPost(fake.env);

  const slide1 = {
    itemId: '1',
    codigo: 'SIG-0001',
    nome: 'Item 1',
    descricao: '',
    local: 'Pátio',
    turno: 'Matutino' as const,
    dataAchado: '2026-12-10',
    documentoPessoal: false,
    fotoUrl: '/foto-lenta.png',
  };
  const slide2 = {
    ...slide1,
    itemId: '2',
    codigo: 'SIG-0002',
    fotoUrl: '/foto-rapida.png',
  };

  const p1 = carregador.prepararAssetsParaSlide({
    slide: slide1,
    canal: 'preview',
    lancarSeFotoFalhar: true,
  });

  const p2 = carregador.prepararAssetsParaSlide({
    slide: slide2,
    canal: 'preview',
    lancarSeFotoFalhar: true,
  });

  // Libera fetch antiga depois que p2 já iniciou no mesmo canal
  resolverPrimeiraFetch(
    new Response('ok-antiga', {
      status: 200,
      headers: { 'content-type': 'image/png' },
    })
  );

  await assert.rejects(
    () => p1,
    (err: unknown) => err instanceof ErroAssetPost && err.tipo === 'cancelado'
  );

  const res2 = await p2;
  assert.equal(res2.foto?.fonteOriginal, '/foto-rapida.png');
});
