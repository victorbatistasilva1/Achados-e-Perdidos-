import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { criarAppSigap } from './app.ts';
import { gerarKitTextosInstagram } from './instagramAi.ts';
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

test('Instagram API: RBAC, geração de textos sem PII, resumo semanal e marcação de post baixado', async (t) => {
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
  const anonRes = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    body: { modo: 'resumo_semanal' },
  });
  assert.equal(anonRes.status, 401);

  const bolsistaRes = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    token: bolsistaToken,
    body: { modo: 'resumo_semanal' },
  });
  assert.equal(bolsistaRes.status, 403);

  // 3. Registrar objetos (um documento pessoal com PII e uma garrafa)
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

  // 4. Gerar textos para documento pessoal mascara nome e zero PII
  const textosDoc = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    token: adminToken,
    body: { modo: 'objeto', itemId: itemDoc.id, formato: 'feed', tema: 'claro' },
  });
  assert.equal(textosDoc.status, 200);
  const kitDoc = textosDoc.json.kit as {
    legendas: { completa: string; leve: string };
    altText: string;
  };
  assert.equal(kitDoc.legendas.completa.includes('Lucas Mendes'), false);
  assert.equal(kitDoc.legendas.completa.includes('Maria Servidora'), false);
  assert.match(kitDoc.altText, /Documento pessoal/i);
  assert.match(kitDoc.altText, /tema claro/i);
  assert.equal(/fachadas|entre trilhos/i.test(kitDoc.altText), false);
  assert.ok(
    kitDoc.legendas.leve.startsWith(
      'Será que alguém está procurando este achado? Documento pessoal aguarda o dono na Sala D3!'
    )
  );

  // 4b. Formato quadrado inclui fachadas e "Entre Trilhos e Memórias" no altText
  const textosGarrafaQuad = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    token: adminToken,
    body: { modo: 'objeto', itemId: itemGarrafa.id, formato: 'quadrado', tema: 'escuro' },
  });
  assert.equal(textosGarrafaQuad.status, 200);
  const kitGarrafaQuad = textosGarrafaQuad.json.kit as {
    legendas: { leve: string };
    altText: string;
  };
  assert.match(kitGarrafaQuad.altText, /tema escuro/i);
  assert.match(kitGarrafaQuad.altText, /fachadas/i);
  assert.match(kitGarrafaQuad.altText, /Entre Trilhos e Memórias/);
  assert.ok(
    kitGarrafaQuad.legendas.leve.startsWith(
      'Será que alguém está procurando este achado? Garrafa térmica verde aguarda o dono na Sala D3!'
    )
  );

  // 5. Registrar download do post do item e verificar timestamp
  const marcarBaixado = await reqJson(
    srv.baseUrl,
    `/api/instagram/itens/${itemGarrafa.id}/baixado`,
    {
      method: 'POST',
      token: adminToken,
    }
  );
  assert.equal(marcarBaixado.status, 200);
  const itemBaixado = marcarBaixado.json.item as { baixadoEm?: string; baixadoPor?: string };
  assert.ok(itemBaixado.baixadoEm);
  assert.equal(itemBaixado.baixadoPor, 'Admin Geral IG');

  // 6. Resumo semanal inclui itens aguardando elegíveis
  const resumoOk = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    token: adminToken,
    body: { modo: 'resumo_semanal' },
  });
  assert.equal(resumoOk.status, 200);
  assert.ok(Number(resumoOk.json.totalItens) >= 1);

  // 7. Devolver item bloqueia geração de textos e marcação de download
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
      },
    }
  );
  assert.equal(devolver.status, 200);

  const textosDevolvido = await reqJson(srv.baseUrl, '/api/instagram/gerar-textos', {
    method: 'POST',
    token: adminToken,
    body: { modo: 'objeto', itemId: itemDoc.id },
  });
  assert.equal(textosDevolvido.status, 409);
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
  const resFallback = await gerarKitTextosInstagram({
    slide,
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
  assert.equal(resFallback.origem, 'modelo');
  assert.match(resFallback.legendas.completa, /SIG-0321/);

  // Cenário 2: 429 na 1ª tentativa e sucesso na 2ª
  let chamadas2 = 0;
  const resIa = await gerarKitTextosInstagram({
    slide,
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
        completa:
          'Encontramos este fone de ouvido branco (SIG-0321) no Corredor durante o turno noturno em 10/12/2026. É seu? Retire na Sala D3 com documento com foto. Acervo completo: link na bio.',
        curta:
          'Achado: Fone de ouvido branco (SIG-0321) no Corredor. É seu? Retire na Sala D3 com documento com foto.',
        institucional:
          'A SEAC do IFRN Campus Natal – Centro Histórico informa que um fone de ouvido branco (SIG-0321) aguarda retirada na Sala D3.',
        leve:
          'Alô, campus! Encontramos este fone de ouvido branco (SIG-0321) no Corredor. É seu? Retire na Sala D3!',
        hashtags: '#SIGAP #AchadosEPerdidos #IFRN #IFRNNatal #CampusNatalCentroHistorico',
        textoStory: 'ACHADO: Fone de ouvido branco\nSIG-0321 · Corredor\nRetire na Sala D3',
        altText:
          'Card verde institucional do SIGAP com código SIG-0321 para fone de ouvido branco aguardando dono na Sala D3.',
      });
    },
  });
  assert.equal(chamadas2, 2);
  assert.equal(resIa.origem, 'ia');
  assert.match(resIa.legendas.completa, /SIG-0321/);
});
