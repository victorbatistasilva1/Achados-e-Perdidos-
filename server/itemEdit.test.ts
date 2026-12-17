import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { EtiquetaObjeto } from '../src/components/EtiquetaObjeto.tsx';
import { construirSlideComTemaPadrao } from '../src/config/templatesPostsSigap.ts';
import type { ItemAchado } from '../src/types/sigap.ts';
import {
  gerarAltTextAguardandoInstagram,
  gerarKitTextosFallbackInstagram,
} from '../src/utils/instagramLogic.ts';
import {
  obterCamposModificadosEdicaoItem,
  podeEditarDataAchado,
  podeEditarItemUsuario,
} from '../src/utils/sigapLogic.ts';
import { criarAppSigap } from './app.ts';
import { StoreSigap } from './store.ts';

interface InstanciaServidorTeste {
  baseUrl: string;
  storePath: string;
  fecharHttp: () => Promise<void>;
  fecharTudo: () => Promise<void>;
}

async function iniciarServidorEm(
  dir: string,
  opcoes?: { maxAuthTentativas?: number }
): Promise<InstanciaServidorTeste> {
  const storePath = path.join(dir, 'sigap-store.json');
  const { app } = criarAppSigap({
    storePath,
    nodeEnv: 'test',
    maxAuthTentativas: opcoes?.maxAuthTentativas ?? 100,
  });

  const server = http.createServer(app);
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  if (!addr || typeof addr === 'string') {
    throw new Error('Falha ao obter porta de escuta para teste de edição.');
  }

  let fechado = false;
  const fecharHttp = async () => {
    if (fechado) return;
    fechado = true;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  };

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    storePath,
    fecharHttp,
    fecharTudo: async () => {
      await fecharHttp();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function dataDeslocadaISO(dias = 0): string {
  const dt = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  const ano = dt.getFullYear();
  const mes = String(dt.getMonth() + 1).padStart(2, '0');
  const dia = String(dt.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

async function reqJson(
  baseUrl: string,
  caminho: string,
  opcoes: {
    method?: string;
    token?: string;
    body?: unknown;
    headers?: Record<string, string>;
    incluirCsrf?: boolean;
  } = {}
) {
  const method = opcoes.method || 'GET';
  const headers: Record<string, string> = {
    ...(opcoes.headers || {}),
    Connection: 'close',
  };

  if (opcoes.token) {
    headers.Authorization = `Bearer ${opcoes.token}`;
  }
  if (
    opcoes.incluirCsrf !== false &&
    method !== 'GET' &&
    method !== 'HEAD' &&
    method !== 'OPTIONS'
  ) {
    headers['X-Requested-With'] = 'SIGAP-SPA';
  }
  if (opcoes.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${caminho}`, {
    method,
    headers,
    body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json, text };
}

const PNG_1X1_A =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG_1X1_B =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function prepararAmbienteEdicao(t: test.TestContext, maxAuthTentativas = 100) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-edit-test-'));
  const servidores: InstanciaServidorTeste[] = [];
  t.after(async () => {
    for (const s of servidores) {
      await s.fecharHttp();
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const srv = await iniciarServidorEm(dir, { maxAuthTentativas });
  servidores.push(srv);

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Super Gestor',
      email: 'super-edit@ifrn.edu.br',
      senha: 'SuperSenhaEdit123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  const criaAdmin = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Servidora SEAC',
      matricula: '1988001',
      perfil: 'admin',
      senha: 'AdminSenhaEdit123',
    },
  });
  assert.equal(criaAdmin.status, 201);

  const loginAdmin = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '1988001', senha: 'AdminSenhaEdit123' },
  });
  assert.equal(loginAdmin.status, 200);
  const adminToken = String(loginAdmin.json.token);

  const criaBolsista = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Bolsista Edicao',
      cpf: '52998224725',
      perfil: 'bolsista',
      acessoValidoAte: dataDeslocadaISO(30),
      senha: 'BolsistaSenhaEdit123',
    },
  });
  assert.equal(criaBolsista.status, 201);

  const loginBolsista = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'BolsistaSenhaEdit123' },
  });
  assert.equal(loginBolsista.status, 200);
  const bolsistaToken = String(loginBolsista.json.token);

  const criaItemAdmin = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Garrafa térmica azul',
      descricao: 'Com adesivo branco na base',
      local: 'Biblioteca',
      sala: 'Mesa 3',
      turno: 'Matutino',
      dataAchado: dataDeslocadaISO(-2),
      encontradoPor: 'Carlos Vigia',
      encontradoPorTipo: 'Terceirizado',
      fotoUrl: PNG_1X1_A,
    },
  });
  assert.equal(criaItemAdmin.status, 201);
  const itemAdmin = criaItemAdmin.json.item as ItemAchado;

  const criaItemBolsista = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: bolsistaToken,
    body: {
      nome: 'Estojo cinza',
      descricao: 'Com duas canetas azuis',
      local: 'Sala de aula',
      sala: 'D3',
      turno: 'Vespertino',
      dataAchado: dataDeslocadaISO(-1),
      encontradoPor: 'Mariana Souza',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241098765',
    },
  });
  assert.equal(criaItemBolsista.status, 201);
  const itemBolsista = criaItemBolsista.json.item as ItemAchado;

  return {
    dir,
    srv,
    servidores,
    superToken,
    adminToken,
    bolsistaToken,
    itemAdmin,
    itemBolsista,
  };
}

test('Edição Segura (Cenários 1, 6, 7 e 12): edição com senha correta persiste, preserva código SIG e dados não modificados e evita duplicidade', async (t) => {
  const ctx = await prepararAmbienteEdicao(t);

  const antesLista = await reqJson(ctx.srv.baseUrl, '/api/itens', {
    token: ctx.adminToken,
  });
  assert.equal(antesLista.status, 200);
  const totalInicial = (antesLista.json.itens as ItemAchado[]).length;

  // Cenário 1 + Cenário 6 + Cenário 7: PATCH com senha correta tentando injetar campos imutáveis (código SIG, status, id, dono)
  const patchRes = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: '<script>alert(1)</script>Garrafa térmica verde',
        descricao: 'Com <b>adesivo</b> do IFRN',
        local: ctx.itemAdmin.local,
        localOutro: ctx.itemAdmin.localOutro || '',
        sala: ctx.itemAdmin.sala,
        turno: ctx.itemAdmin.turno,
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
        encontradoPorMatricula: ctx.itemAdmin.encontradoPorMatricula || '',
        // Campos imutáveis injetados propositalmente:
        id: 'id-forjado',
        codigo: 'SIG-9999',
        criadoEm: '2020-01-01T00:00:00.000Z',
        registradoPor: 'Hacker',
        registradoPorUid: 'uid-forjado',
        status: 'devolvido',
        donoNome: 'Dono Forjado',
        campus: 'Outro Campus',
        atualizadoEmEsperado: ctx.itemAdmin.atualizadoEm || ctx.itemAdmin.criadoEm,
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );

  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.json.ok, true);
  assert.equal(patchRes.json.mensagem, 'OBJETO ATUALIZADO COM SUCESSO.');

  const atualizado = patchRes.json.item as ItemAchado;
  assert.equal(atualizado.id, ctx.itemAdmin.id);
  assert.equal(atualizado.codigo, ctx.itemAdmin.codigo); // Cenário 6: código SIG preservado
  assert.equal(atualizado.nome, 'Garrafa térmica verde');
  assert.equal(atualizado.descricao, 'Com adesivo do IFRN');
  // Cenário 7: dados não modificados preservados integralmente
  assert.equal(atualizado.local, ctx.itemAdmin.local);
  assert.equal(atualizado.sala, ctx.itemAdmin.sala);
  assert.equal(atualizado.turno, ctx.itemAdmin.turno);
  assert.equal(atualizado.dataAchado, ctx.itemAdmin.dataAchado);
  assert.equal(atualizado.encontradoPor, ctx.itemAdmin.encontradoPor);
  assert.equal(atualizado.encontradoPorTipo, ctx.itemAdmin.encontradoPorTipo);
  assert.equal(atualizado.fotoUrl, ctx.itemAdmin.fotoUrl);
  assert.equal(atualizado.status, 'aguardando');
  assert.equal(atualizado.registradoPor, 'Servidora SEAC');
  assert.equal(atualizado.campus, ctx.itemAdmin.campus);
  assert.equal(atualizado.donoNome, undefined);
  assert.ok(atualizado.atualizadoEm);
  assert.equal(atualizado.atualizadoPor, 'Servidora SEAC');

  // Também aceita PUT com nova versão de concorrência e preserva matrícula mascarada do bolsista
  const putBolsista = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemBolsista.id}`,
    {
      method: 'PUT',
      token: ctx.bolsistaToken,
      body: {
        nome: 'Estojo cinza escuro',
        descricao: ctx.itemBolsista.descricao,
        local: ctx.itemBolsista.local,
        localOutro: '',
        sala: ctx.itemBolsista.sala,
        turno: ctx.itemBolsista.turno,
        dataAchado: ctx.itemBolsista.dataAchado, // não modificada pelo bolsista
        encontradoPor: ctx.itemBolsista.encontradoPor,
        encontradoPorTipo: ctx.itemBolsista.encontradoPorTipo,
        encontradoPorMatricula: '',
        manterEncontradoPorMatricula: true,
        atualizadoEmEsperado:
          ctx.itemBolsista.atualizadoEm || ctx.itemBolsista.criadoEm,
        senhaAtual: 'BolsistaSenhaEdit123',
      },
    }
  );
  assert.equal(putBolsista.status, 200);
  const itemBolsistaEditado = putBolsista.json.item as ItemAchado;
  assert.equal(itemBolsistaEditado.nome, 'Estojo cinza escuro');
  // Matrícula original protegida foi preservada mesmo com bolsista usando mascaramento
  assert.equal(itemBolsistaEditado.encontradoPorMatricula, '•••••••8765');

  // Confirma para superadmin que a matrícula completa real não foi apagada nem sobrescrita
  const listaSuperAntes = await reqJson(ctx.srv.baseUrl, '/api/itens', {
    token: ctx.superToken,
  });
  const bolsistaVisaoSuper = (listaSuperAntes.json.itens as ItemAchado[]).find(
    (i) => i.id === ctx.itemBolsista.id
  )!;
  assert.equal(bolsistaVisaoSuper.encontradoPorMatricula, '20241098765');

  // Cenário 12: prevenção de duplicidade + persistência real após reinício do servidor
  const storeAntesReinicio = new StoreSigap(ctx.srv.storePath);
  const snapshot = storeAntesReinicio.obterSnapshot();
  const contadorAntes = snapshot.contadorItens;
  assert.equal(snapshot.itens.length, totalInicial);

  await ctx.srv.fecharHttp();
  const srvReiniciado = await iniciarServidorEm(ctx.dir);
  ctx.servidores.push(srvReiniciado);

  const posReinicio = await reqJson(srvReiniciado.baseUrl, '/api/itens', {
    token: ctx.adminToken,
  });
  assert.equal(posReinicio.status, 200);
  const itensPos = posReinicio.json.itens as ItemAchado[];
  assert.equal(itensPos.length, totalInicial);
  assert.equal(
    itensPos.filter((i) => i.id === ctx.itemAdmin.id).length,
    1
  );
  assert.equal(
    itensPos.filter((i) => i.codigo === ctx.itemAdmin.codigo).length,
    1
  );
  assert.equal(
    itensPos.find((i) => i.id === ctx.itemAdmin.id)?.nome,
    'Garrafa térmica verde'
  );
  assert.equal(
    new StoreSigap(srvReiniciado.storePath).obterSnapshot().contadorItens,
    contadorAntes
  );
});

test('Edição Segura (Cenários 2, 3, 4 e 11): senha incorreta, sem autenticação, sem permissão, CSRF/Origin e concorrência 409', async (t) => {
  const ctx = await prepararAmbienteEdicao(t, 4);

  // Cenário 3: sem autenticação retorna 401 tanto na edição quanto no histórico
  const semAuthPatch = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      body: {
        nome: 'Alterado anonimo',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'Qualquer123',
      },
    }
  );
  assert.equal(semAuthPatch.status, 401);

  const semAuthHist = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}/historico`
  );
  assert.equal(semAuthHist.status, 401);

  // Cenário 11: proteção contra requisições externas sem X-Requested-With ou Origin maliciosa
  const semCsrf = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      incluirCsrf: false,
      body: {
        nome: 'Tentativa CSRF',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(semCsrf.status, 403);

  const originExterna = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      headers: { Origin: 'https://atacante.example' },
      body: {
        nome: 'Tentativa Origin externa',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(originExterna.status, 403);

  // Cenário 4: bolsista não pode editar objeto cadastrado por outro usuário (403)
  const bolsistaOutroItem = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.bolsistaToken,
      body: {
        nome: 'Tentativa em item alheio',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'BolsistaSenhaEdit123',
      },
    }
  );
  assert.equal(bolsistaOutroItem.status, 403);

  // Cenário 4b: bolsista não pode alterar dataAchado nem mesmo em item próprio (403)
  const bolsistaMudaData = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemBolsista.id}`,
    {
      method: 'PATCH',
      token: ctx.bolsistaToken,
      body: {
        nome: ctx.itemBolsista.nome,
        descricao: ctx.itemBolsista.descricao,
        local: ctx.itemBolsista.local,
        sala: ctx.itemBolsista.sala,
        turno: ctx.itemBolsista.turno,
        dataAchado: dataDeslocadaISO(-5),
        encontradoPor: ctx.itemBolsista.encontradoPor,
        encontradoPorTipo: ctx.itemBolsista.encontradoPorTipo,
        manterEncontradoPorMatricula: true,
        senhaAtual: 'BolsistaSenhaEdit123',
      },
    }
  );
  assert.equal(bolsistaMudaData.status, 403);

  // Cenário 2: senha incorreta retorna mensagem exata, não salva alterações e registra falha sem vazar senha
  const senhaIncorreta = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: 'Nao deve salvar',
        local: 'Pátio',
        turno: 'Noturno',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'SenhaErradaSeguranca123',
      },
    }
  );
  assert.equal(senhaIncorreta.status, 400);
  assert.equal(
    senhaIncorreta.json.erro,
    'SENHA INCORRETA. AS ALTERAÇÕES NÃO FORAM SALVAS.'
  );

  // Objeto permanece intacto no banco
  const listaAtual = await reqJson(ctx.srv.baseUrl, '/api/itens', {
    token: ctx.adminToken,
  });
  const alvo = (listaAtual.json.itens as ItemAchado[]).find(
    (i) => i.id === ctx.itemAdmin.id
  )!;
  assert.equal(alvo.nome, 'Garrafa térmica azul');
  assert.equal(alvo.local, 'Biblioteca');

  // Auditoria registra tentativa inválida sem armazenar a senha digitada
  const audRes = await reqJson(ctx.srv.baseUrl, '/api/auditoria', {
    token: ctx.adminToken,
  });
  assert.equal(audRes.status, 200);
  assert.equal(audRes.text.includes('SenhaErradaSeguranca123'), false);
  const eventos = audRes.json.eventos as Array<{ acao: string }>;
  assert.ok(eventos.some((e) => e.acao === 'ITEM_EDICAO_SENHA_INVALIDA'));

  // Concorrência otimista: atualizadoEmEsperado desatualizado retorna 409
  const conflitoRes = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: 'Versao obsoleta',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        atualizadoEmEsperado: '2025-01-01T00:00:00.000Z',
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(conflitoRes.status, 409);

  // Rate limit bloqueia força bruta de senha no endpoint de edição (maxAuthTentativas=4: já houve 2 chamadas acima -> +2 retornam 400 e a 5ª retorna 429)
  for (let i = 0; i < 2; i += 1) {
    const r = await reqJson(ctx.srv.baseUrl, `/api/itens/${ctx.itemAdmin.id}`, {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: 'Brute force',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: `Errada${i}`,
      },
    });
    assert.equal(r.status, 400);
  }
  const bloqueado429 = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: 'Brute force bloqueado',
        local: 'Biblioteca',
        turno: 'Matutino',
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPorTipo: 'Terceirizado',
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(bloqueado429.status, 429);
});

test('Edição Segura (Cenários 5, 8, 9 e 10): fotos, histórico protegido, gerador de publicações, cancelamento e UI', async (t) => {
  const ctx = await prepararAmbienteEdicao(t);

  // Cenário 5: cancelamento / nenhuma alteração não grava nada no backend nem altera histórico
  const camposSemMudanca = obterCamposModificadosEdicaoItem(ctx.itemAdmin, {
    nome: ctx.itemAdmin.nome,
    descricao: ctx.itemAdmin.descricao,
    local: ctx.itemAdmin.local,
    localOutro: ctx.itemAdmin.localOutro || '',
    sala: ctx.itemAdmin.sala,
    turno: ctx.itemAdmin.turno,
    dataAchado: ctx.itemAdmin.dataAchado,
    encontradoPor: ctx.itemAdmin.encontradoPor,
    encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
    encontradoPorMatricula: '',
    fotoAlterada: false,
  });
  assert.equal(camposSemMudanca.size, 0);

  const histInicial = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}/historico`,
    { token: ctx.adminToken }
  );
  assert.equal(histInicial.status, 200);
  const qtdEventosAntes = (histInicial.json.historico as unknown[]).length;
  assert.equal(qtdEventosAntes, 1); // apenas ITEM_REGISTRADO

  // Cenário 8a: foto maliciosa (SVG/javascript) é rejeitada na edição com 400
  const fotoInvalida = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: ctx.itemAdmin.nome,
        descricao: ctx.itemAdmin.descricao,
        local: ctx.itemAdmin.local,
        sala: ctx.itemAdmin.sala,
        turno: ctx.itemAdmin.turno,
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
        fotoUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(fotoInvalida.status, 400);

  // Cenário 8b: substituição de fotografia válida + mudança de local/nome + verificação do histórico (Cenário 10)
  const edicaoComFoto = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: 'Garrafa inox preta',
        descricao: 'Tampa rosqueável e alça lateral',
        local: 'Auditório',
        sala: 'Recepção',
        turno: 'Noturno',
        dataAchado: dataDeslocadaISO(-3),
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
        fotoUrl: PNG_1X1_B,
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(edicaoComFoto.status, 200);
  const editadoFoto = edicaoComFoto.json.item as ItemAchado;
  assert.equal(editadoFoto.fotoUrl, PNG_1X1_B);

  // Cenário 9: Gerador de publicações reflete imediatamente o objeto editado (título, descrição, local, turno, foto)
  const slideAtualizado = construirSlideComTemaPadrao(editadoFoto, {
    tema: 'escuro',
  });
  assert.equal(slideAtualizado.codigo, editadoFoto.codigo);
  assert.equal(slideAtualizado.nome, 'Garrafa inox preta');
  assert.equal(slideAtualizado.descricao, 'Tampa rosqueável e alça lateral');
  assert.equal(slideAtualizado.local, 'Auditório (Recepção)');
  assert.equal(slideAtualizado.turno, 'Noturno');
  assert.equal(slideAtualizado.fotoUrl, PNG_1X1_B);

  const kitAtualizado = gerarKitTextosFallbackInstagram({
    slide: slideAtualizado,
    temFoto: true,
    formato: 'feed',
  });
  assert.match(kitAtualizado.legendas.completa, /Garrafa inox preta/);
  assert.match(kitAtualizado.legendas.completa, /Auditório \(Recepção\)/);
  const altAtualizado = gerarAltTextAguardandoInstagram({
    slide: slideAtualizado,
    formato: 'feed',
    temFoto: true,
  });
  assert.match(altAtualizado, /Garrafa inox preta/);

  // Cenário 8c: remoção de foto válida
  const removeFoto = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: editadoFoto.nome,
        descricao: editadoFoto.descricao,
        local: editadoFoto.local,
        sala: editadoFoto.sala,
        turno: editadoFoto.turno,
        dataAchado: editadoFoto.dataAchado,
        encontradoPor: editadoFoto.encontradoPor,
        encontradoPorTipo: editadoFoto.encontradoPorTipo,
        removerFoto: true,
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(removeFoto.status, 200);
  const semFoto = removeFoto.json.item as ItemAchado;
  assert.equal(semFoto.fotoUrl, undefined);

  // Cenário 10: Histórico de alterações registra código SIG, autor, data/hora e diffs sem base64 nem senhas
  const histDepois = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}/historico`,
    { token: ctx.adminToken }
  );
  assert.equal(histDepois.status, 200);
  assert.equal(histDepois.text.includes('AdminSenhaEdit123'), false);
  assert.equal(histDepois.text.includes('data:image/png;base64'), false);

  const listaHist = histDepois.json.historico as Array<{
    acao: string;
    codigoItem?: string;
    atorNome?: string;
    criadoEm: string;
    alteracoes?: Array<{
      campo: string;
      rotulo: string;
      valorAnterior: string;
      valorNovo: string;
    }>;
  }>;
  const edicoes = listaHist.filter((e) => e.acao === 'ITEM_EDITADO');
  assert.equal(edicoes.length, 2);
  assert.equal(edicoes[0].codigoItem, ctx.itemAdmin.codigo);
  assert.equal(edicoes[0].atorNome, 'Servidora SEAC');
  assert.ok(edicoes[0].criadoEm);
  assert.ok(
    edicoes.some((e) =>
      e.alteracoes?.some(
        (a) => a.campo === 'fotoUrl' && a.valorNovo === 'Fotografia removida'
      )
    )
  );
  assert.ok(
    edicoes.some((e) =>
      e.alteracoes?.some(
        (a) =>
          a.campo === 'nome' &&
          a.valorAnterior === 'Garrafa térmica azul' &&
          a.valorNovo === 'Garrafa inox preta'
      )
    )
  );

  // Histórico é imutável via API: tentativas de alteração ou exclusão não são aceitas
  for (const metodo of ['DELETE', 'PATCH', 'PUT']) {
    const resMutAudit = await reqJson(ctx.srv.baseUrl, '/api/auditoria', {
      method: metodo,
      token: ctx.adminToken,
    });
    assert.ok(resMutAudit.status === 404 || resMutAudit.status === 405);

    const resMutHist = await reqJson(
      ctx.srv.baseUrl,
      `/api/itens/${ctx.itemAdmin.id}/historico`,
      {
        method: metodo,
        token: ctx.adminToken,
      }
    );
    assert.ok(resMutHist.status === 404 || resMutHist.status === 405);
  }

  // Validação de permissões de UI (EtiquetaObjeto + lógica de perfil)
  assert.equal(
    podeEditarItemUsuario(
      { uid: 'u-bol', perfil: 'bolsista' },
      { registradoPorUid: 'u-bol' }
    ),
    true
  );
  assert.equal(
    podeEditarItemUsuario(
      { uid: 'u-bol', perfil: 'bolsista' },
      { registradoPorUid: 'u-outro' }
    ),
    false
  );
  assert.equal(podeEditarDataAchado('bolsista'), false);
  assert.equal(podeEditarDataAchado('admin'), true);
  assert.equal(podeEditarDataAchado('superadmin'), true);

  const htmlComEditar = renderToStaticMarkup(
    React.createElement(EtiquetaObjeto, {
      item: editadoFoto,
      podeEditar: true,
      podeExcluir: true,
      aoSolicitarDevolucao: () => {},
      aoSolicitarEdicao: () => {},
      aoSolicitarExclusao: () => {},
    })
  );
  assert.match(htmlComEditar, /Editar/);
  assert.match(htmlComEditar, /Excluir/);
  assert.match(htmlComEditar, /btn-editar-objeto-/);

  const htmlSemPermissao = renderToStaticMarkup(
    React.createElement(EtiquetaObjeto, {
      item: editadoFoto,
      podeEditar: false,
      podeExcluir: false,
      aoSolicitarDevolucao: () => {},
    })
  );
  assert.equal(htmlSemPermissao.includes('btn-editar-objeto-'), false);
});

test('Edição Segura (Reautenticação contínua e histórico permanente): exige senha a cada edição e preserva histórico completo mesmo além de 2000 eventos', async (t) => {
  const ctx = await prepararAmbienteEdicao(t);

  // 1. Primeira edição com senha válida (200)
  const edicao1 = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: ctx.itemAdmin.nome,
        descricao: 'Descrição atualizada 1',
        local: 'Cantina',
        sala: 'Balcão',
        turno: ctx.itemAdmin.turno,
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
        fotoUrl: PNG_1X1_B,
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(edicao1.status, 200);

  // 2. Segunda edição na MESMA sessão autenticada sem enviar senha novamente é bloqueada (400)
  const edicao2SemSenha = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: ctx.itemAdmin.nome,
        descricao: 'Tentativa sem redigitar senha',
        local: 'Pátio',
        sala: '',
        turno: ctx.itemAdmin.turno,
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
      },
    }
  );
  assert.equal(edicao2SemSenha.status, 400);

  // 3. Somente ao informar a senha novamente a segunda edição é autorizada (200)
  const edicao2ComSenha = await reqJson(
    ctx.srv.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}`,
    {
      method: 'PATCH',
      token: ctx.adminToken,
      body: {
        nome: ctx.itemAdmin.nome,
        descricao: 'Descrição atualizada 2',
        local: 'Pátio',
        sala: 'Entrada',
        turno: ctx.itemAdmin.turno,
        dataAchado: ctx.itemAdmin.dataAchado,
        encontradoPor: ctx.itemAdmin.encontradoPor,
        encontradoPorTipo: ctx.itemAdmin.encontradoPorTipo,
        senhaAtual: 'AdminSenhaEdit123',
      },
    }
  );
  assert.equal(edicao2ComSenha.status, 200);

  // 4. Simula mais de 2.200 eventos operacionais recentes (login/exportação) para acionar a poda de retenção
  const storeDireto = new StoreSigap(ctx.srv.storePath);
  await storeDireto.executarExclusivo((estado) => {
    for (let i = 0; i < 2250; i += 1) {
      estado.auditLogs.unshift({
        id: `aud-noise-${i}`,
        criadoEm: new Date().toISOString(),
        acao: 'LOGIN_SUCESSO',
        atorUid: 'usr-noise',
        atorEmail: 'ruido@ifrn.edu.br',
        atorPerfil: 'admin',
        alvoTipo: 'sessao',
        alvoId: 'usr-noise',
        detalhes: `Login operacional ${i}`,
      });
    }
  });

  // Reinicia servidor lendo o store já podado
  await ctx.srv.fecharHttp();
  const srvPosPoda = await iniciarServidorEm(ctx.dir);
  ctx.servidores.push(srvPosPoda);

  const histRes = await reqJson(
    srvPosPoda.baseUrl,
    `/api/itens/${ctx.itemAdmin.id}/historico`,
    { token: ctx.adminToken }
  );
  assert.equal(histRes.status, 200);
  const eventos = histRes.json.historico as Array<{
    acao: string;
    atorNome?: string;
    alteracoes?: Array<{ campo: string; valorNovo: string }>;
  }>;

  // Cadastro inicial + 2 edições permanecem intactos permanentemente (não foram podados)
  assert.equal(
    eventos.some((e) => e.acao === 'ITEM_REGISTRADO'),
    true
  );
  const edicoes = eventos.filter((e) => e.acao === 'ITEM_EDITADO');
  assert.equal(edicoes.length, 2);
  assert.ok(edicoes.every((e) => e.atorNome === 'Servidora SEAC'));
  assert.ok(
    edicoes.some((e) =>
      e.alteracoes?.some(
        (a) => a.campo === 'descricao' && a.valorNovo === 'Descrição atualizada 1'
      )
    )
  );
  assert.ok(
    edicoes.some((e) =>
      e.alteracoes?.some((a) => a.campo === 'local' && a.valorNovo === 'Pátio')
    )
  );
  assert.ok(
    edicoes.some((e) =>
      e.alteracoes?.some(
        (a) => a.campo === 'fotoUrl' && a.valorNovo === 'Nova fotografia anexada'
      )
    )
  );
});

