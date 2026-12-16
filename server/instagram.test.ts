import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { criarAppSigap } from './app.ts';
import { gerarLegendaEAltTextInstagram } from './instagramAi.ts';
import {
  calcularStatusTokenInstagram,
  validarEExtrairJpegBase64,
} from './instagramGraph.ts';
import { construirSlideSeguro } from '../src/utils/instagramLogic.ts';

interface ServidorTeste {
  baseUrl: string;
  fecharTudo: () => Promise<void>;
}

async function iniciarServidorTeste(dir: string): Promise<ServidorTeste> {
  const storePath = path.join(dir, 'sigap-store.json');
  const { app } = criarAppSigap({
    storePath,
    nodeEnv: 'test',
    maxAuthTentativas: 100,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Falha ao obter porta de teste.');
  }

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    fecharTudo: async () => {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

async function reqJson(
  baseUrl: string,
  caminho: string,
  opcoes: { method?: string; token?: string; body?: unknown } = {}
) {
  const method = opcoes.method || 'GET';
  const headers: Record<string, string> = {};
  if (opcoes.token) {
    headers.Authorization = `Bearer ${opcoes.token}`;
  }
  if (method !== 'GET' && method !== 'HEAD') {
    headers['X-Requested-With'] = 'SIGAP-SPA';
  }
  if (opcoes.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${caminho}`, {
    method,
    headers: { ...headers, Connection: 'close' },
    body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json, res };
}

function criarJpegFakeBase64(): string {
  const bytes = Buffer.alloc(64, 0xaa);
  bytes[0] = 0xff;
  bytes[1] = 0xd8;
  bytes[2] = 0xff;
  bytes[3] = 0xe0;
  bytes[62] = 0xff;
  bytes[63] = 0xd9;
  return `data:image/jpeg;base64,${bytes.toString('base64')}`;
}

test('Instagram API: auto-rascunho ao registrar objeto, RBAC, aprovação obrigatória, anti-repetição 7d e Voltou para casa sem PII', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-ig-api-'));
  const srv = await iniciarServidorTeste(dir);
  t.after(async () => {
    await srv.fecharTudo();
  });

  // 1. Bootstrap Superadmin e criação de Bolsista
  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Admin Geral IG',
      email: 'superig@ifrn.edu.br',
      senha: 'SenhaForteIG123',
    },
  });
  assert.equal(boot.status, 201);
  const adminToken = String(boot.json.token);

  const bolsistaReg = await reqJson(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      nome: 'Bolsista IG',
      cpf: '52998224725',
      senha: 'BolsistaIG123',
      aceitouTermos: true,
    },
  });
  assert.equal(bolsistaReg.status, 201);

  const listaUsers = await reqJson(srv.baseUrl, '/api/usuarios', { token: adminToken });
  const usuarios = listaUsers.json.usuarios as Array<{ id: string; cpf?: string }>;
  const bolsista = usuarios.find((u) => u.cpf === '529.982.247-25');
  assert.ok(bolsista);

  const dtFutura = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);
  await reqJson(srv.baseUrl, `/api/usuarios/${bolsista.id}/validade`, {
    method: 'PATCH',
    token: adminToken,
    body: { acessoValidoAte: dtFutura, aprovar: true },
  });

  const loginBolsista = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'BolsistaIG123' },
  });
  const bolsistaToken = String(loginBolsista.json.token);

  // 2. Segurança RBAC: anônimo (401) e bolsista (403) não acessam /api/instagram/*
  const anonRes = await reqJson(srv.baseUrl, '/api/instagram/posts');
  assert.equal(anonRes.status, 401);

  const bolsistaRes = await reqJson(srv.baseUrl, '/api/instagram/posts', {
    token: bolsistaToken,
  });
  assert.equal(bolsistaRes.status, 403);

  // 3. Registrar objeto cria rascunho automaticamente (incluindo detecção de documento pessoal)
  const hoje = new Date().toISOString().slice(0, 10);
  const criarDoc = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Carteirinha de estudante de Lucas Mendes',
      descricao: 'Com foto 3x4',
      local: 'Biblioteca',
      sala: 'Balcão',
      turno: 'Vespertino',
      dataAchado: hoje,
      encontradoPor: 'Maria Servidora',
      encontradoPorTipo: 'Servidor',
      encontradoPorMatricula: '9988776',
    },
  });
  assert.equal(criarDoc.status, 201);
  const itemDoc = criarDoc.json.item as { id: string; codigo: string };

  const criarGarrafa = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Garrafa térmica verde',
      descricao: 'Adesivo IFRN',
      local: 'Pátio',
      sala: '',
      turno: 'Matutino',
      dataAchado: '2026-09-01',
      encontradoPor: 'Carlos Silva',
      encontradoPorTipo: 'Terceirizado',
    },
  });
  assert.equal(criarGarrafa.status, 201);
  const itemGarrafa = criarGarrafa.json.item as { id: string; codigo: string };

  const listaPosts1 = await reqJson(srv.baseUrl, '/api/instagram/posts', {
    token: adminToken,
  });
  assert.equal(listaPosts1.status, 200);
  const posts1 = listaPosts1.json.posts as Array<{
    id: string;
    codigoPrincipal: string;
    status: string;
    documentoPessoal: boolean;
    legenda: string;
    slides: Array<{ nome: string; descricao: string; fotoUrl?: string }>;
  }>;

  const postDoc = posts1.find((p) => p.codigoPrincipal === itemDoc.codigo);
  assert.ok(postDoc);
  assert.equal(postDoc.status, 'rascunho');
  assert.equal(postDoc.documentoPessoal, true);
  assert.equal(postDoc.slides[0].nome, 'Documento pessoal encontrado');
  assert.equal(postDoc.slides[0].descricao, '');
  assert.equal(postDoc.slides[0].fotoUrl, undefined);
  assert.equal(postDoc.legenda.includes('Lucas Mendes'), false);
  assert.equal(postDoc.legenda.includes('Maria Servidora'), false);

  const postGarrafa = posts1.find((p) => p.codigoPrincipal === itemGarrafa.codigo);
  assert.ok(postGarrafa);

  // 4. Não permite publicar rascunho sem aprovação prévia
  const pubSemAprovar = await reqJson(
    srv.baseUrl,
    `/api/instagram/posts/${postGarrafa.id}/publicar`,
    {
      method: 'POST',
      token: adminToken,
      body: { modo: 'manual' },
    }
  );
  assert.equal(pubSemAprovar.status, 409);

  // 5. Aprovar e marcar como publicado registra aprovadoPor/aprovadoEm e ativa cooldown de 7 dias
  const aprovar = await reqJson(
    srv.baseUrl,
    `/api/instagram/posts/${postGarrafa.id}/aprovar`,
    {
      method: 'POST',
      token: adminToken,
    }
  );
  assert.equal(aprovar.status, 200);
  const postAprovado = aprovar.json.post as {
    status: string;
    aprovadoPor?: string;
    aprovadoEm?: string;
  };
  assert.equal(postAprovado.status, 'aprovado');
  assert.equal(postAprovado.aprovadoPor, 'Admin Geral IG');
  assert.ok(postAprovado.aprovadoEm);

  const publicarManual = await reqJson(
    srv.baseUrl,
    `/api/instagram/posts/${postGarrafa.id}/publicar`,
    {
      method: 'POST',
      token: adminToken,
      body: { modo: 'manual' },
    }
  );
  assert.equal(publicarManual.status, 200);

  const repetirAntesDe7d = await reqJson(
    srv.baseUrl,
    `/api/instagram/posts/item/${itemGarrafa.id}`,
    {
      method: 'POST',
      token: adminToken,
    }
  );
  assert.equal(repetirAntesDe7d.status, 409);

  // 6. Devolver item com gerarPostDevolucao remove fila pendente e cria "Voltou para casa" sem PII
  const devolver = await reqJson(
    srv.baseUrl,
    `/api/itens/${itemDoc.id}/devolver`,
    {
      method: 'POST',
      token: adminToken,
      body: {
        donoTipo: 'Aluno',
        donoNome: 'Lucas Mendes Confidencial',
        donoMatricula: '20249998887',
        gerarPostDevolucao: true,
      },
    }
  );
  assert.equal(devolver.status, 200);

  const listaPosts2 = await reqJson(srv.baseUrl, '/api/instagram/posts', {
    token: adminToken,
  });
  const posts2 = listaPosts2.json.posts as Array<{
    id: string;
    tipo: string;
    status: string;
    codigoPrincipal: string;
    legenda: string;
    altText: string;
  }>;

  const rascunhoAntigoDoc = posts2.find((p) => p.id === postDoc.id);
  assert.equal(rascunhoAntigoDoc?.status, 'descartado');

  const postVoltou = posts2.find(
    (p) => p.tipo === 'voltou_para_casa' && p.codigoPrincipal === itemDoc.codigo
  );
  assert.ok(postVoltou);
  assert.equal(postVoltou.status, 'rascunho');
  assert.equal(postVoltou.legenda.includes('Lucas Mendes'), false);
  assert.equal(postVoltou.legenda.includes('20249998887'), false);
  assert.equal(postVoltou.altText.includes('Lucas Mendes'), false);

  // 6b. Resumo semanal em carrossel inclui itens aguardando elegíveis (máx 10) e exclui devolvidos/em cooldown
  const criarTerceiro = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Caderno universitário vermelho',
      descricao: 'Capa dura 10 matérias',
      local: 'Corredor',
      sala: '',
      turno: 'Noturno',
      dataAchado: '2026-09-10',
      encontradoPor: 'Maria Servidora',
      encontradoPorTipo: 'Servidor',
    },
  });
  assert.equal(criarTerceiro.status, 201);
  const itemTerceiro = criarTerceiro.json.item as { id: string; codigo: string };

  const resumoOk = await reqJson(srv.baseUrl, '/api/instagram/posts/resumo-semanal', {
    method: 'POST',
    token: adminToken,
    body: {},
  });
  assert.equal(resumoOk.status, 201);
  const postResumo = resumoOk.json.post as {
    tipo: string;
    formato: string;
    itemIds: string[];
    slides: unknown[];
  };
  assert.equal(postResumo.tipo, 'resumo_semanal');
  assert.equal(postResumo.formato, 'carrossel');
  assert.ok(postResumo.slides.length >= 1 && postResumo.slides.length <= 10);
  assert.equal(postResumo.itemIds.includes(itemTerceiro.id), true);
  assert.equal(postResumo.itemIds.includes(itemDoc.id), false);
  assert.equal(postResumo.itemIds.includes(itemGarrafa.id), false);

  // 7. Upload e leitura pública de JPEG para Graph API + validação contra path traversal
  const uploadOk = await reqJson(srv.baseUrl, '/api/instagram/midia', {
    method: 'POST',
    token: adminToken,
    body: { imagemBase64: criarJpegFakeBase64() },
  });
  assert.equal(uploadOk.status, 201);
  const arquivo = String(uploadOk.json.arquivo);
  assert.match(arquivo, /^ig-[a-zA-Z0-9_-]+\.jpg$/);

  const getPublico = await fetch(`${srv.baseUrl}/api/instagram/midia/${arquivo}`, {
    headers: { Connection: 'close' },
  });
  assert.equal(getPublico.status, 200);
  assert.equal(getPublico.headers.get('content-type'), 'image/jpeg');

  const getTraversal = await fetch(`${srv.baseUrl}/api/instagram/midia/..%2Fstore.json`, {
    headers: { Connection: 'close' },
  });
  assert.equal(getTraversal.status, 400);
});

test('Gemini AI: retenta até 3 vezes em 503/429 antes de usar modelo fixo e aceita JSON válido na 2ª tentativa', async () => {
  const slide = construirSlideSeguro({
    id: 'i-1',
    codigo: 'SIG-0321',
    nome: 'Fone de ouvido branco',
    descricao: 'Estojo de carregamento',
    local: 'Corredor',
    sala: '',
    turno: 'Noturno',
    dataAchado: '2026-12-10',
  });

  // Cenário 1: 3 erros 503 seguidos -> fallback determinístico
  let chamadas1 = 0;
  const resFallback = await gerarLegendaEAltTextInstagram({
    tipo: 'achado',
    slides: [slide],
    apiKey: 'chave-teste',
    atrasosMs: [1, 1, 1],
    executor: async () => {
      chamadas1 += 1;
      const err = new Error('503 Service Unavailable') as Error & { status: number };
      err.status = 503;
      throw err;
    },
  });
  assert.equal(chamadas1, 3);
  assert.equal(resFallback.origemLegenda, 'modelo');
  assert.match(resFallback.legenda, /SIG-0321/);

  // Cenário 2: 429 na 1ª tentativa e sucesso na 2ª
  let chamadas2 = 0;
  const resIa = await gerarLegendaEAltTextInstagram({
    tipo: 'achado',
    slides: [slide],
    apiKey: 'chave-teste',
    atrasosMs: [1, 1, 1],
    executor: async () => {
      chamadas2 += 1;
      if (chamadas2 === 1) {
        const err = new Error('429 Too Many Requests') as Error & { status: number };
        err.status = 429;
        throw err;
      }
      return JSON.stringify({
        legenda:
          'Encontramos este fone de ouvido branco (SIG-0321) no Corredor durante o turno noturno em 10/12/2026. É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio. #SIGAP #AchadosEPerdidos #IFRN #IFRNNatal #CampusNatalCentroHistorico',
        altText:
          'Card verde institucional do SIGAP com código SIG-0321 para fone de ouvido branco aguardando dono na Sala D3.',
      });
    },
  });
  assert.equal(chamadas2, 2);
  assert.equal(resIa.origemLegenda, 'ia');
  assert.match(resIa.legenda, /SIG-0321/);
});

test('Validação de JPEG e alerta de expiração de token (ciclo de 60 dias)', () => {
  const pngFake = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  assert.equal(validarEExtrairJpegBase64(pngFake).valido, false);
  assert.equal(validarEExtrairJpegBase64(criarJpegFakeBase64()).valido, true);

  const prevAccount = process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
  const prevToken = process.env.INSTAGRAM_ACCESS_TOKEN;
  const prevCreated = process.env.INSTAGRAM_TOKEN_CREATED_AT;
  try {
    process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID = '17841400000000';
    process.env.INSTAGRAM_ACCESS_TOKEN = 'token-teste-ig';
    process.env.INSTAGRAM_TOKEN_CREATED_AT = '2026-10-20T00:00:00.000Z';

    const statusPerto = calcularStatusTokenInstagram(
      new Date('2026-12-15T00:00:00.000Z')
    );
    assert.equal(statusPerto.avisoTokenExpirando, true);
    assert.equal(statusPerto.tokenExpirado, false);
    assert.equal(statusPerto.diasParaExpirarToken, 4);

    const statusExpirado = calcularStatusTokenInstagram(
      new Date('2026-12-25T00:00:00.000Z')
    );
    assert.equal(statusExpirado.tokenExpirado, true);
  } finally {
    if (prevAccount === undefined) delete process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID;
    else process.env.INSTAGRAM_BUSINESS_ACCOUNT_ID = prevAccount;
    if (prevToken === undefined) delete process.env.INSTAGRAM_ACCESS_TOKEN;
    else process.env.INSTAGRAM_ACCESS_TOKEN = prevToken;
    if (prevCreated === undefined) delete process.env.INSTAGRAM_TOKEN_CREATED_AT;
    else process.env.INSTAGRAM_TOKEN_CREATED_AT = prevCreated;
  }
});
