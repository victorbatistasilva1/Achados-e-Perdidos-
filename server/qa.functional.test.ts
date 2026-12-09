import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { criarAppSigap } from './app.ts';
import { hashSha256Hex } from './crypto.ts';
import { StoreSigap } from './store.ts';
import { gerarPlanilhaExcelItens } from '../src/utils/exportExcel.ts';
import {
  gerarHtmlRelatorioItens,
  gerarJsonItens,
  gerarPdfItens,
} from '../src/utils/exportRelatorios.ts';
import { filtrarItens, gerarCsvItens } from '../src/utils/sigapLogic.ts';
import type { ItemAchado } from '../src/types/sigap.ts';

interface InstanciaServidor {
  baseUrl: string;
  storePath: string;
  fecharApenasHttp: () => Promise<void>;
  fecharTudo: () => Promise<void>;
}

async function iniciarServidorEmDiretorio(
  dir: string,
  opcoes?: { maxAuthTentativas?: number }
): Promise<InstanciaServidor> {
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
    throw new Error('Falha ao obter porta de escuta para teste QA.');
  }

  let fechado = false;
  const fecharServidor = async () => {
    if (fechado) return;
    fechado = true;
    server.closeAllConnections?.();
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  };

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    storePath,
    fecharApenasHttp: fecharServidor,
    fecharTudo: async () => {
      await fecharServidor();
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function dataDeslocadaISO(dias: number): string {
  const dt = new Date(Date.now() + dias * 24 * 60 * 60 * 1000);
  const ano = dt.getFullYear();
  const mes = String(dt.getMonth() + 1).padStart(2, '0');
  const dia = String(dt.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

async function reqApi(
  baseUrl: string,
  caminho: string,
  opcoes: {
    method?: string;
    token?: string;
    body?: unknown;
    incluirCsrf?: boolean;
  } = {}
) {
  const method = opcoes.method || 'GET';
  const headers: Record<string, string> = {};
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
    headers: {
      ...headers,
      Connection: 'close',
    },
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

test('QA Funcional 1: Login, autocadastro pendente, aprovação, recuperação de senha, logout e sessão expirada', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-qa-auth-'));
  const servidores: InstanciaServidor[] = [];
  t.after(async () => {
    for (const s of servidores) {
      await s.fecharApenasHttp();
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const srv = await iniciarServidorEmDiretorio(dir);
  servidores.push(srv);

  // 1. Bootstrap rejeita campos vazios / inválidos
  const bootVazio = await reqApi(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: { nome: '', email: '', senha: '' },
  });
  assert.equal(bootVazio.status, 400);

  const boot = await reqApi(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador Geral QA',
      email: 'superqa@ifrn.edu.br',
      senha: 'SuperSenhaQA123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  // 2. Autocadastro de bolsista com campos vazios / CPF inválido falha (400)
  const regVazio = await reqApi(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: { nome: '', cpf: '111.111.111-11', senha: '123' },
  });
  assert.equal(regVazio.status, 400);

  // 3. Autocadastro válido fica pendente e bloqueado até aprovação administrativa
  const regOk = await reqApi(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      nome: 'Bolsista Novo QA',
      cpf: '52998224725',
      senha: 'BolsistaQA123',
      aceitouTermos: true,
    },
  });
  assert.equal(regOk.status, 201);
  assert.equal(regOk.json.pendente, true);

  const loginPendente = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'BolsistaQA123' },
  });
  assert.equal(loginPendente.status, 403);

  // 4. Administrador Geral lista, aprova com validade futura e valida login do bolsista
  const listaUsers = await reqApi(srv.baseUrl, '/api/usuarios', {
    token: superToken,
  });
  assert.equal(listaUsers.status, 200);
  const usuarios = listaUsers.json.usuarios as Array<{ id: string; cpf?: string }>;
  const bolsistaCriado = usuarios.find((u) => u.cpf === '529.982.247-25');
  assert.ok(bolsistaCriado);

  const aprovaPast = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${bolsistaCriado.id}/validade`,
    {
      method: 'PATCH',
      token: superToken,
      body: { acessoValidoAte: dataDeslocadaISO(-2), aprovar: true },
    }
  );
  assert.equal(aprovaPast.status, 400);

  const aprovaOk = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${bolsistaCriado.id}/validade`,
    {
      method: 'PATCH',
      token: superToken,
      body: { acessoValidoAte: dataDeslocadaISO(15), aprovar: true },
    }
  );
  assert.equal(aprovaOk.status, 200);

  const loginBolsista = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '529.982.247-25', senha: 'BolsistaQA123' },
  });
  assert.equal(loginBolsista.status, 200);
  const bolsistaToken = String(loginBolsista.json.token);

  // 5. Logout revoga token imediatamente (401 nas chamadas subsequentes)
  const logout = await reqApi(srv.baseUrl, '/api/auth/logout', {
    method: 'POST',
    token: bolsistaToken,
  });
  assert.equal(logout.status, 200);

  const posLogout = await reqApi(srv.baseUrl, '/api/auth/session', {
    token: bolsistaToken,
  });
  assert.equal(posLogout.status, 401);

  // 6. Recuperação de senha e geração de link de redefinição seguro (uso único)
  const forgotRes = await reqApi(srv.baseUrl, '/api/auth/forgot-password', {
    method: 'POST',
    body: { identificador: '52998224725' },
  });
  assert.equal(forgotRes.status, 200);

  const linkRes = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${bolsistaCriado.id}/gerar-link-redefinicao`,
    {
      method: 'POST',
      token: superToken,
    }
  );
  assert.equal(linkRes.status, 200);
  const resetToken = String(linkRes.json.resetToken);
  assert.ok(resetToken.length >= 32);

  const validarToken = await reqApi(
    srv.baseUrl,
    `/api/auth/reset-token/${resetToken}`
  );
  assert.equal(validarToken.status, 200);
  assert.equal(validarToken.json.valido, true);

  // Senha divergente rejeitada (400)
  const resetMismatch = await reqApi(srv.baseUrl, '/api/auth/reset-password', {
    method: 'POST',
    body: {
      token: resetToken,
      novaSenha: 'NovaSenhaQA999',
      confirmarSenha: 'OutraSenha999',
    },
  });
  assert.equal(resetMismatch.status, 400);

  // Redefinição válida funciona e invalida reutilização do token
  const resetOk = await reqApi(srv.baseUrl, '/api/auth/reset-password', {
    method: 'POST',
    body: {
      token: resetToken,
      novaSenha: 'NovaSenhaQA999',
      confirmarSenha: 'NovaSenhaQA999',
    },
  });
  assert.equal(resetOk.status, 200);

  const reusoToken = await reqApi(
    srv.baseUrl,
    `/api/auth/reset-token/${resetToken}`
  );
  assert.equal(reusoToken.status, 400);

  const loginNovaSenha = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'NovaSenhaQA999' },
  });
  assert.equal(loginNovaSenha.status, 200);
  const novoToken = String(loginNovaSenha.json.token);

  // 7. Sessão expirada retorna 401 automaticamente
  const storeDireto = new StoreSigap(srv.storePath);
  await storeDireto.executarExclusivo((estado) => {
    const hash = hashSha256Hex(novoToken);
    const sessao = estado.sessoes.find((s) => s.tokenHash === hash);
    assert.ok(sessao);
    sessao.expiraEm = Date.now() - 10_000;
  });

  // Reinicia servidor lendo o store atualizado com sessão expirada
  await srv.fecharApenasHttp();
  const srv2 = await iniciarServidorEmDiretorio(dir);
  servidores.push(srv2);

  const sessaoExpirada = await reqApi(srv2.baseUrl, '/api/itens', {
    token: novoToken,
  });
  assert.equal(sessaoExpirada.status, 401);
});

test('QA Funcional 2: Cadastro de objetos, validações, devolução simultânea (409), pesquisa/filtros, exportações e persistência após reinício', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-qa-itens-'));
  const servidores: InstanciaServidor[] = [];
  t.after(async () => {
    for (const s of servidores) {
      await s.fecharApenasHttp();
    }
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const srv1 = await iniciarServidorEmDiretorio(dir);
  servidores.push(srv1);

  const boot = await reqApi(srv1.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Gestor Geral QA',
      email: 'gestorqa@ifrn.edu.br',
      senha: 'GestorSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const token1 = String(boot.json.token);

  // 1. Cadastro com campos vazios e data impossível falha (400)
  const itemVazio = await reqApi(srv1.baseUrl, '/api/itens', {
    method: 'POST',
    token: token1,
    body: {
      nome: '',
      local: '',
      turno: '',
      dataAchado: '2026-02-31',
      encontradoPorTipo: '',
    },
  });
  assert.equal(itemVazio.status, 400);

  // 2. Foto com esquema inseguro ou data URI inválida é rejeitada pelo backend (400)
  const itemFotoInvalida = await reqApi(srv1.baseUrl, '/api/itens', {
    method: 'POST',
    token: token1,
    body: {
      nome: 'Caderno universitário',
      descricao: 'Capa verde',
      local: 'Biblioteca',
      sala: 'Estante 4',
      turno: 'Vespertino',
      dataAchado: dataDeslocadaISO(0),
      encontradoPor: 'João',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241012345',
      fotoUrl: 'javascript:alert(1)',
    },
  });
  assert.equal(itemFotoInvalida.status, 400);

  // PNG 1x1 válido em base64 (para validar fluxo de imagem aceita)
  const pngValido =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  // 3. Cadastro completo com foto válida
  const cria1 = await reqApi(srv1.baseUrl, '/api/itens', {
    method: 'POST',
    token: token1,
    body: {
      nome: 'Calculadora Científica Casio',
      descricao: 'Preta com tampa deslizante',
      local: 'Sala de aula',
      sala: 'D3',
      turno: 'Matutino',
      dataAchado: dataDeslocadaISO(-1),
      encontradoPor: 'Maria Clara',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241055511',
      fotoUrl: pngValido,
    },
  });
  assert.equal(cria1.status, 201);
  const item1 = cria1.json.item as ItemAchado;
  assert.equal(item1.codigo, 'SIG-0004');
  assert.equal(item1.fotoUrl, pngValido);

  const cria2 = await reqApi(srv1.baseUrl, '/api/itens', {
    method: 'POST',
    token: token1,
    body: {
      nome: 'Guarda-chuva dobrável',
      descricao: 'Azul marinho',
      local: 'Outro',
      localOutro: 'Estacionamento dos servidores',
      sala: 'Portaria',
      turno: 'Noturno',
      dataAchado: dataDeslocadaISO(0),
      encontradoPor: 'Carlos Eduardo',
      encontradoPorTipo: 'Terceirizado',
    },
  });
  assert.equal(cria2.status, 201);
  const item2 = cria2.json.item as ItemAchado;
  assert.equal(item2.codigo, 'SIG-0005');

  // 4. Devolução com vínculo Aluno sem matrícula falha (400) e depois válida funciona (200)
  const devInvalida = await reqApi(
    srv1.baseUrl,
    `/api/itens/${item1.id}/devolver`,
    {
      method: 'POST',
      token: token1,
      body: {
        donoTipo: 'Aluno',
        donoNome: 'Pedro Henrique',
        donoMatricula: 'abc',
      },
    }
  );
  assert.equal(devInvalida.status, 400);

  // Simula cliques simultâneos de devolução: apenas 1 vence (200) e o segundo recebe 409
  const [devA, devB] = await Promise.all([
    reqApi(srv1.baseUrl, `/api/itens/${item1.id}/devolver`, {
      method: 'POST',
      token: token1,
      body: {
        donoTipo: 'Aluno',
        donoNome: 'Pedro Henrique',
        donoMatricula: '20241099988',
      },
    }),
    reqApi(srv1.baseUrl, `/api/itens/${item1.id}/devolver`, {
      method: 'POST',
      token: token1,
      body: {
        donoTipo: 'Aluno',
        donoNome: 'Pedro Henrique',
        donoMatricula: '20241099988',
      },
    }),
  ]);
  const statuses = [devA.status, devB.status].sort((a, b) => a - b);
  assert.deepEqual(statuses, [200, 409]);

  // 5. Reinicia completamente o servidor apontando para o MESMO arquivo em disco para provar persistência real
  await srv1.fecharApenasHttp();
  const srv2 = await iniciarServidorEmDiretorio(dir);
  servidores.push(srv2);

  // Sessão anterior também persiste no arquivo
  const itensPosReinicio = await reqApi(srv2.baseUrl, '/api/itens', {
    token: token1,
  });
  assert.equal(itensPosReinicio.status, 200);
  const listaPersistida = itensPosReinicio.json.itens as ItemAchado[];
  assert.equal(listaPersistida.length, 5);
  assert.equal(
    listaPersistida.find((i) => i.codigo === 'SIG-0004')?.status,
    'devolvido'
  );
  assert.equal(
    listaPersistida.find((i) => i.codigo === 'SIG-0005')?.localOutro,
    'Estacionamento dos servidores'
  );

  // Novo item após reinício continua sequência SIG-0006
  const cria3 = await reqApi(srv2.baseUrl, '/api/itens', {
    method: 'POST',
    token: token1,
    body: {
      nome: 'Chaveiro com 3 chaves',
      descricao: 'Fita verde',
      local: 'Cantina',
      sala: 'Balcão',
      turno: 'Vespertino',
      dataAchado: dataDeslocadaISO(0),
      encontradoPor: 'Ana',
      encontradoPorTipo: 'Servidor',
    },
  });
  assert.equal(cria3.status, 201);
  assert.equal((cria3.json.item as ItemAchado).codigo, 'SIG-0006');

  // 6. Filtros, pesquisas e geração real de relatórios (CSV, Excel, PDF, HTML, JSON + auditoria)
  const buscaNoturno = filtrarItens(
    listaPersistida,
    { busca: 'estacionamento', status: 'aguardando', turno: 'Noturno' },
    { exibirDadosSensiveis: true }
  );
  assert.equal(buscaNoturno.length, 1);
  assert.equal(buscaNoturno[0].codigo, 'SIG-0005');

  const contexto = {
    busca: '',
    status: 'todos' as const,
    turno: 'todos' as const,
    exibirDadosSensiveis: true,
  };
  const csv = gerarCsvItens(listaPersistida, { exibirDadosSensiveis: true });
  assert.ok(csv.includes('SIG-0004'));
  assert.ok(csv.includes('SIG-0005'));

  const xlsxBlob = await gerarPlanilhaExcelItens(listaPersistida, {
    exibirDadosSensiveis: true,
  });
  assert.ok(xlsxBlob.size > 500);

  const pdfBlob = gerarPdfItens(listaPersistida, contexto);
  assert.ok(pdfBlob.size > 500);

  const htmlBlob = gerarHtmlRelatorioItens(listaPersistida, contexto);
  const htmlTexto = await htmlBlob.text();
  assert.ok(htmlTexto.includes('Calculadora'));

  const jsonBlob = gerarJsonItens(listaPersistida, contexto);
  const jsonParsed = JSON.parse(await jsonBlob.text()) as {
    resumo: { total: number };
    objetos: unknown[];
  };
  assert.equal(jsonParsed.resumo.total, 5);
  assert.equal(jsonParsed.objetos.length, 5);

  const auditExp = await reqApi(srv2.baseUrl, '/api/auditoria/exportacao', {
    method: 'POST',
    token: token1,
    body: { formato: 'PDF', quantidadeItens: listaPersistida.length },
  });
  assert.equal(auditExp.status, 200);

  // 7. Exclusão de item do acervo exige senha do perfil e persiste após reinício
  const excluiSenhaErrada = await reqApi(srv2.baseUrl, `/api/itens/${item2.id}`, {
    method: 'DELETE',
    token: token1,
    body: { senhaAtual: 'SenhaErrada123' },
  });
  assert.equal(excluiSenhaErrada.status, 400);

  const excluiOk = await reqApi(srv2.baseUrl, `/api/itens/${item2.id}`, {
    method: 'DELETE',
    token: token1,
    body: { senhaAtual: 'GestorSenha123' },
  });
  assert.equal(excluiOk.status, 200);
  assert.equal(excluiOk.json.codigo, item2.codigo);

  await srv2.fecharApenasHttp();
  const srv3 = await iniciarServidorEmDiretorio(dir);
  servidores.push(srv3);

  const itensAposExclusao = await reqApi(srv3.baseUrl, '/api/itens', {
    token: token1,
  });
  assert.equal(itensAposExclusao.status, 200);
  const listaAposExclusao = itensAposExclusao.json.itens as ItemAchado[];
  assert.equal(
    listaAposExclusao.some((i) => i.id === item2.id),
    false
  );
});
