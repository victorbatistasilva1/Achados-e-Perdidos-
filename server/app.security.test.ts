import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { criarAppSigap } from './app.ts';
import { StoreSigap } from './store.ts';

interface ServidorTeste {
  baseUrl: string;
  fechar: () => Promise<void>;
}

async function iniciarServidorTeste(opcoes?: {
  maxAuthTentativas?: number;
}): Promise<ServidorTeste> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-sec-test-'));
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
    throw new Error('Falha ao obter porta de escuta para teste.');
  }

  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    fechar: async () => {
      await new Promise<void>((resolve, reject) => {
        server.close((err) => (err ? reject(err) : resolve()));
      });
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

function dataFuturaISO(dias = 30): string {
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
    rawBody?: string;
    headers?: Record<string, string>;
    incluirCsrf?: boolean;
  } = {}
) {
  const method = opcoes.method || 'GET';
  const headers: Record<string, string> = {
    ...(opcoes.headers || {}),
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
  if (opcoes.body !== undefined || opcoes.rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${baseUrl}${caminho}`, {
    method,
    headers,
    body:
      opcoes.rawBody !== undefined
        ? opcoes.rawBody
        : opcoes.body !== undefined
          ? JSON.stringify(opcoes.body)
          : undefined,
  });

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, headers: res.headers, json, text };
}

test('Segurança API: autenticação obrigatória, CSRF, CORS e validação de origem', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  // 1. Endpoints protegidos rejeitam acesso anônimo com 401
  for (const rota of [
    '/api/itens',
    '/api/usuarios',
    '/api/auditoria',
    '/api/auth/session',
  ]) {
    const res = await reqJson(srv.baseUrl, rota);
    assert.equal(res.status, 401, `Rota ${rota} deve exigir autenticação.`);
  }

  // 2. Mutações sem X-Requested-With são bloqueadas com 403
  const semCsrf = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    incluirCsrf: false,
    body: { email: 'alguem@ifrn.edu.br', senha: 'Password123' },
  });
  assert.equal(semCsrf.status, 403);

  // 3. Origens maliciosas, nulas ou com credenciais embutidas são bloqueadas
  for (const originInvalida of [
    'https://evil.example',
    'https://usuario:segredo@127.0.0.1',
    'null',
    'javascript:alert(1)',
  ]) {
    const res = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status', {
      headers: { Origin: originInvalida },
    });
    assert.equal(
      res.status,
      403,
      `Origin inválida (${originInvalida}) deve retornar 403.`
    );
  }

  // 4. Origem legítima (mesmo host) é aceita com cabeçalhos de segurança
  const originValida = new URL(srv.baseUrl).origin;
  const ok = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status', {
    headers: { Origin: originValida },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get('access-control-allow-origin'), originValida);
  assert.equal(ok.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(ok.headers.get('x-powered-by'), null);

  // 5. Origem derivada de APP_URL (e preview pareado) é aceita atrás de proxy local, mas outro app .run.app é bloqueado
  const prevAppUrl = process.env.APP_URL;
  process.env.APP_URL = 'https://ais-dev-teste123-456.us-east5.run.app';
  try {
    const devOrigin = 'https://ais-dev-teste123-456.us-east5.run.app';
    const preOrigin = 'https://ais-pre-teste123-456.us-east5.run.app';
    const outroOrigin = 'https://ais-dev-outro999-000.us-east5.run.app';

    const okDev = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status', {
      headers: { Origin: devOrigin },
    });
    assert.equal(okDev.status, 200);
    assert.equal(okDev.headers.get('access-control-allow-origin'), devOrigin);

    const okPre = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status', {
      headers: { Origin: preOrigin },
    });
    assert.equal(okPre.status, 200);
    assert.equal(okPre.headers.get('access-control-allow-origin'), preOrigin);

    const negOutro = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status', {
      headers: { Origin: outroOrigin },
    });
    assert.equal(negOutro.status, 403);
  } finally {
    if (prevAppUrl === undefined) delete process.env.APP_URL;
    else process.env.APP_URL = prevAppUrl;
  }
});

test('Segurança API: bootstrap único, privilégio mínimo, RBAC, mascaramento de PII e proteção contra auto-bloqueio', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  const statusAntes = await reqJson(srv.baseUrl, '/api/auth/bootstrap-status');
  assert.equal(statusAntes.status, 200);
  assert.equal(statusAntes.json.precisaBootstrap, true);

  // 1. Bootstrap inicial do Administrador Geral
  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador Geral',
      email: 'super@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);
  assert.ok(superToken.length >= 32);

  // 2. Segunda tentativa de bootstrap é bloqueada
  const boot2 = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Invasor',
      email: 'invasor@ifrn.edu.br',
      senha: 'OutraSenha123',
    },
  });
  assert.equal(boot2.status, 409);

  // 3. Autocadastro de bolsista exige aceite dos termos e não aceita escalonamento de privilégio (sempre bolsista pendente e inativo)
  const autoSemTermos = await reqJson(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      nome: 'Sem Aceite Termos',
      cpf: '11144477735',
      senha: 'UserSenha123',
      aceitouTermos: false,
    },
  });
  assert.equal(autoSemTermos.status, 400);

  const autoReg = await reqJson(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      nome: 'Tentativa Escalonamento',
      cpf: '11144477735',
      senha: 'UserSenha123',
      perfil: 'superadmin',
      ativo: true,
      aceitouTermos: true,
    },
  });
  assert.equal(autoReg.status, 201);
  assert.equal(autoReg.json.pendente, true);

  const loginPendente = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '111.444.777-35', senha: 'UserSenha123' },
  });
  assert.equal(loginPendente.status, 403);

  // 4. Superadmin cria Admin (por matrícula de servidor) e Bolsista ativo (por CPF)
  const criaAdmin = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Coordenador SEAC',
      matricula: '1234567',
      perfil: 'admin',
      senha: 'AdminSenha123',
    },
  });
  assert.equal(criaAdmin.status, 201);
  const adminUid = String(
    (criaAdmin.json.usuario as Record<string, unknown>).uid
  );

  const criaBolsista = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Bolsista Tarde',
      cpf: '52998224725',
      perfil: 'bolsista',
      acessoValidoAte: dataFuturaISO(30),
      senha: 'BolsistaSenha123',
    },
  });
  assert.equal(criaBolsista.status, 201);

  // Admin entra com matrícula e NÃO pode entrar com e-mail
  const adminPorEmail = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: 'admin@ifrn.edu.br', senha: 'AdminSenha123' },
  });
  assert.equal(adminPorEmail.status, 401);

  const loginAdmin = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '1234567', senha: 'AdminSenha123' },
  });
  assert.equal(loginAdmin.status, 200);
  const adminToken = String(loginAdmin.json.token);

  // Bolsista entra com CPF (com ou sem pontuação) e NÃO pode entrar com e-mail
  const bolsistaPorEmail = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: 'bolsista@ifrn.edu.br', senha: 'BolsistaSenha123' },
  });
  assert.equal(bolsistaPorEmail.status, 401);

  const loginBolsista = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '529.982.247-25', senha: 'BolsistaSenha123' },
  });
  assert.equal(loginBolsista.status, 200);
  const bolsistaToken = String(loginBolsista.json.token);
  const bolsistaUid = String(
    (criaBolsista.json.usuario as Record<string, unknown>).uid
  );

  // Superadmin NÃO pode autenticar por matrícula ou CPF
  const superPorNumero = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '1234567', senha: 'SuperSenha123' },
  });
  assert.equal(superPorNumero.status, 401);

  // Link de redefinição para admin/bolsista expõe identificador mascarado sem vazar o documento completo
  const linkBolsista = await reqJson(
    srv.baseUrl,
    `/api/usuarios/${bolsistaUid}/gerar-link-redefinicao`,
    {
      method: 'POST',
      token: superToken,
    }
  );
  assert.equal(linkBolsista.status, 200);
  const tokenReset = String(linkBolsista.json.resetToken || '');
  assert.ok(tokenReset.length >= 32);
  const infoReset = await reqJson(
    srv.baseUrl,
    `/api/auth/reset-token/${tokenReset}`
  );
  assert.equal(infoReset.status, 200);
  assert.equal(infoReset.json.identificadorMascarado, '•••.•••.••7-25');
  assert.equal(infoReset.json.emailMascarado, '•••.•••.••7-25');

  // 5. Admin não pode criar outro admin nem alterar o próprio estado/arquivamento
  const adminCriaAdmin = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Outro Admin',
      matricula: '7654321',
      perfil: 'admin',
      senha: 'AdminSenha123',
    },
  });
  assert.equal(adminCriaAdmin.status, 403);

  const autoDesativar = await reqJson(
    srv.baseUrl,
    `/api/usuarios/${adminUid}/ativo`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { ativo: false },
    }
  );
  assert.equal(autoDesativar.status, 403);

  const autoArquivar = await reqJson(srv.baseUrl, `/api/usuarios/${adminUid}`, {
    method: 'DELETE',
    token: adminToken,
  });
  assert.equal(autoArquivar.status, 403);

  // 6. PATCH /ativo exige booleano explícito (corpo vazio não pode desativar conta)
  const ativoSemBooleano = await reqJson(
    srv.baseUrl,
    `/api/usuarios/${adminUid}/ativo`,
    {
      method: 'PATCH',
      token: superToken,
      body: {},
    }
  );
  assert.equal(ativoSemBooleano.status, 400);

  // 7. Bolsista não acessa rotas administrativas
  assert.equal(
    (await reqJson(srv.baseUrl, '/api/usuarios', { token: bolsistaToken }))
      .status,
    403
  );
  assert.equal(
    (await reqJson(srv.baseUrl, '/api/auditoria', { token: bolsistaToken }))
      .status,
    403
  );

  // 8. Registra item + devolução para público externo e valida mascaramento por perfil
  const criaItem = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: bolsistaToken,
    body: {
      nome: '<script>alert(1)</script>Carteira preta',
      descricao: 'Com <b>documentos</b>',
      local: 'Biblioteca',
      sala: '',
      turno: 'Vespertino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'João Silva',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241098765',
      registradoPor: 'Nome Forjado Pelo Cliente',
    },
  });
  assert.equal(criaItem.status, 201);
  const itemCriado = criaItem.json.item as Record<string, unknown>;
  assert.equal(itemCriado.nome, 'Carteira preta');
  assert.equal(itemCriado.descricao, 'Com documentos');
  assert.equal(itemCriado.registradoPor, 'Bolsista Tarde');

  const devolucao = await reqJson(
    srv.baseUrl,
    `/api/itens/${String(itemCriado.id)}/devolver`,
    {
      method: 'POST',
      token: superToken,
      body: {
        donoTipo: 'Público externo',
        donoNome: 'Visitante Teste',
        donoCpf: '52998224725',
        donoContato: 'visitante@example.com',
      },
    }
  );
  assert.equal(devolucao.status, 200);

  const itensSuper = await reqJson(srv.baseUrl, '/api/itens', {
    token: superToken,
  });
  const alvoSuper = (itensSuper.json.itens as Array<Record<string, unknown>>).find(
    (i) => i.id === itemCriado.id
  )!;
  assert.equal(alvoSuper.donoCpf, '529.982.247-25');
  assert.equal(alvoSuper.donoContato, 'visitante@example.com');

  const itensBolsista = await reqJson(srv.baseUrl, '/api/itens', {
    token: bolsistaToken,
  });
  const alvoBolsista = (
    itensBolsista.json.itens as Array<Record<string, unknown>>
  ).find((i) => i.id === itemCriado.id)!;
  assert.equal(alvoBolsista.donoCpf, '•••.•••.••7-25');
  assert.equal(alvoBolsista.donoContato, 'vi•••@example.com');
  assert.equal(alvoBolsista.encontradoPorMatricula, '•••••••8765');

  // 9. Exclusão de objeto do acervo exige senha do perfil e respeita permissões
  // Senha incorreta do bolsista é rejeitada (400)
  const delSenhaErrada = await reqJson(
    srv.baseUrl,
    `/api/itens/${String(itemCriado.id)}`,
    {
      method: 'DELETE',
      token: bolsistaToken,
      body: { senhaAtual: 'SenhaErrada999' },
    }
  );
  assert.equal(delSenhaErrada.status, 400);

  // Admin cria outro item; bolsista não pode excluir item de outro usuário mesmo com senha correta (403)
  const criaItemAdmin = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Mochila preta',
      descricao: 'Com zíper lateral',
      local: 'Pátio',
      sala: '',
      turno: 'Matutino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'Portaria',
      encontradoPorTipo: 'Terceirizado',
    },
  });
  assert.equal(criaItemAdmin.status, 201);
  const itemAdmin = criaItemAdmin.json.item as Record<string, unknown>;

  const bolsistaExcluiAlheio = await reqJson(
    srv.baseUrl,
    `/api/itens/${String(itemAdmin.id)}`,
    {
      method: 'DELETE',
      token: bolsistaToken,
      body: { senhaAtual: 'BolsistaSenha123' },
    }
  );
  assert.equal(bolsistaExcluiAlheio.status, 403);

  // Admin consegue excluir qualquer item do acervo com a própria senha do perfil (200)
  const adminExclui = await reqJson(
    srv.baseUrl,
    `/api/itens/${String(itemCriado.id)}`,
    {
      method: 'DELETE',
      token: adminToken,
      body: { senhaAtual: 'AdminSenha123' },
    }
  );
  assert.equal(adminExclui.status, 200);
  assert.equal(adminExclui.json.ok, true);

  // Bolsista consegue excluir o próprio item com a própria senha após registrar um item próprio
  const criaProprio = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: bolsistaToken,
    body: {
      nome: 'Estojo verde',
      descricao: 'Com canetas',
      local: 'Biblioteca',
      sala: '',
      turno: 'Vespertino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'Maria',
      encontradoPorTipo: 'Aluno',
    },
  });
  assert.equal(criaProprio.status, 201);
  const itemProprio = criaProprio.json.item as Record<string, unknown>;

  const bolsistaExcluiProprio = await reqJson(
    srv.baseUrl,
    `/api/itens/${String(itemProprio.id)}`,
    {
      method: 'DELETE',
      token: bolsistaToken,
      body: { senhaAtual: 'BolsistaSenha123' },
    }
  );
  assert.equal(bolsistaExcluiProprio.status, 200);
});

test('Segurança API: parâmetros malformados, validação de imagens, formato de auditoria, sessões e rate limit', async (t) => {
  const srv = await iniciarServidorTeste({ maxAuthTentativas: 3 });
  t.after(() => srv.fechar());

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador',
      email: 'admin-teste@ifrn.edu.br',
      senha: 'SenhaForte123',
    },
  });
  assert.equal(boot.status, 201);
  const token = String(boot.json.token);

  // 1. Parâmetros com encoding malformado e JSON corrompido não derrubam o servidor
  const badParam = await reqJson(srv.baseUrl, '/api/usuarios/%ZZ', {
    method: 'DELETE',
    token,
  });
  assert.ok(badParam.status === 400 || badParam.status === 404);
  assert.ok(!badParam.text.includes('URIError'));

  const badParam2 = await reqJson(
    srv.baseUrl,
    '/api/usuarios/%25ZZ/gerar-link-redefinicao',
    {
      method: 'POST',
      token,
    }
  );
  assert.equal(badParam2.status, 404);

  const badJson = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token,
    rawBody: '{json-invalido',
  });
  assert.equal(badJson.status, 400);

  // 2. Validação rigorosa de imagens (URL com credenciais, javascript:, base64 adulterado)
  const payloadBaseItem = {
    nome: 'Chave',
    descricao: 'Chave prata',
    local: 'Pátio',
    sala: '',
    turno: 'Matutino',
    dataAchado: dataFuturaISO(0),
    encontradoPor: 'Portaria',
    encontradoPorTipo: 'Terceirizado',
  };

  for (const fotoInvalida of [
    'javascript:alert(1)',
    'https://user:pass@evil.example/a.png',
    'data:image/png;base64,AAAA', // bytes mágicos inválidos para PNG
    `https://example.com/${'a'.repeat(500)}`,
  ]) {
    const resFoto = await reqJson(srv.baseUrl, '/api/itens', {
      method: 'POST',
      token,
      body: { ...payloadBaseItem, fotoUrl: fotoInvalida },
    });
    assert.equal(
      resFoto.status,
      400,
      `fotoUrl inválida deve ser rejeitada: ${fotoInvalida.slice(0, 32)}`
    );
  }

  // PNG válido mínimo (1x1 transparente) deve ser aceito
  const pngValido =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
  const okFoto = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token,
    body: { ...payloadBaseItem, fotoUrl: pngValido },
  });
  assert.equal(okFoto.status, 201);

  // 3. Lista branca de formatos em /api/auditoria/exportacao
  const formatoInvalido = await reqJson(
    srv.baseUrl,
    '/api/auditoria/exportacao',
    {
      method: 'POST',
      token,
      body: { formato: 'EXE', quantidadeItens: 5 },
    }
  );
  assert.equal(formatoInvalido.status, 400);

  const formatoValido = await reqJson(srv.baseUrl, '/api/auditoria/exportacao', {
    method: 'POST',
    token,
    body: { formato: 'PDF', quantidadeItens: 5 },
  });
  assert.equal(formatoValido.status, 200);

  // 4. Limite máximo de sessões simultâneas e revogação na troca de senha
  const srvSessao = await iniciarServidorTeste({ maxAuthTentativas: 50 });
  t.after(() => srvSessao.fechar());
  await reqJson(srvSessao.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Admin Sessão',
      email: 'sessao@ifrn.edu.br',
      senha: 'SenhaForte123',
    },
  });

  const tokens: string[] = [];
  for (let i = 0; i < 11; i += 1) {
    const l = await reqJson(srvSessao.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'sessao@ifrn.edu.br', senha: 'SenhaForte123' },
    });
    assert.equal(l.status, 200);
    tokens.push(String(l.json.token));
  }

  // O primeiro token (11º mais antigo) deve ter sido revogado
  const primeiraSessao = await reqJson(srvSessao.baseUrl, '/api/auth/session', {
    token: tokens[0],
  });
  assert.equal(primeiraSessao.status, 401);

  // O último token permanece válido
  const ultimaSessao = await reqJson(srvSessao.baseUrl, '/api/auth/session', {
    token: tokens[tokens.length - 1],
  });
  assert.equal(ultimaSessao.status, 200);

  // Troca de senha revoga demais sessões, mantendo apenas a atual
  const troca = await reqJson(srvSessao.baseUrl, '/api/auth/change-password', {
    method: 'POST',
    token: tokens[tokens.length - 1],
    body: {
      senhaAtual: 'SenhaForte123',
      novaSenha: 'NovaSenhaForte456',
      confirmarSenha: 'NovaSenhaForte456',
    },
  });
  assert.equal(troca.status, 200);

  assert.equal(
    (
      await reqJson(srvSessao.baseUrl, '/api/auth/session', {
        token: tokens[tokens.length - 2],
      })
    ).status,
    401
  );
  assert.equal(
    (
      await reqJson(srvSessao.baseUrl, '/api/auth/session', {
        token: tokens[tokens.length - 1],
      })
    ).status,
    200
  );

  // 5. Rate limiting em tentativas consecutivas de login retorna 429
  for (let i = 0; i < 3; i += 1) {
    const tentativa = await reqJson(srv.baseUrl, '/api/auth/login', {
      method: 'POST',
      body: { email: 'admin-teste@ifrn.edu.br', senha: 'SenhaErrada123' },
    });
    assert.equal(tentativa.status, 401);
  }
  const bloqueadoRate = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { email: 'admin-teste@ifrn.edu.br', senha: 'SenhaErrada123' },
  });
  assert.equal(bloqueadoRate.status, 429);
});

test('Segurança Store: sincronizarSuperAdminDeEnv rejeita e-mail inválido e preserva superadmin existente', async (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-store-env-'));
  const storePath = path.join(dir, 'sigap-store.json');
  const prevEmail = process.env.SIGAP_SUPERADMIN_EMAIL;
  const prevSenha = process.env.SIGAP_SUPERADMIN_PASSWORD;

  t.after(() => {
    if (prevEmail === undefined) delete process.env.SIGAP_SUPERADMIN_EMAIL;
    else process.env.SIGAP_SUPERADMIN_EMAIL = prevEmail;
    if (prevSenha === undefined) delete process.env.SIGAP_SUPERADMIN_PASSWORD;
    else process.env.SIGAP_SUPERADMIN_PASSWORD = prevSenha;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  const { app } = criarAppSigap({ storePath, nodeEnv: 'test' });
  const srv = http.createServer(app);
  await new Promise<void>((resolve) => srv.listen(0, '127.0.0.1', () => resolve()));
  t.after(() => new Promise<void>((resolve) => srv.close(() => resolve())));
  const addr = srv.address();
  assert.ok(addr && typeof addr !== 'string');
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  // Bootstrap inicial válido
  delete process.env.SIGAP_SUPERADMIN_EMAIL;
  delete process.env.SIGAP_SUPERADMIN_PASSWORD;
  const boot = await reqJson(baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Admin Original',
      email: 'original@ifrn.edu.br',
      senha: 'SenhaOriginal123',
    },
  });
  assert.equal(boot.status, 201);

  // Tenta sincronizar com valor não-email em SIGAP_SUPERADMIN_EMAIL (ex.: senha digitada no campo errado)
  process.env.SIGAP_SUPERADMIN_EMAIL = '*SenhaErradaNoCampoEmail1';
  process.env.SIGAP_SUPERADMIN_PASSWORD = 'SenhaValidaEnv123';
  const store = new StoreSigap(storePath);
  await store.sincronizarSuperAdminDeEnv();

  const superPreservado = store
    .obterSnapshot()
    .usuarios.find((u) => u.perfil === 'superadmin' && !u.arquivado);
  assert.equal(superPreservado?.email, 'original@ifrn.edu.br');

  const statusComEnvInvalido = await reqJson(
    baseUrl,
    '/api/auth/bootstrap-status'
  );
  assert.equal(statusComEnvInvalido.json.gerenciadoPorEnv, false);
});

test('LGPD & Privacidade: exclusão da própria conta com senha, anonimização e canal de pedidos do titular com RBAC', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  // Bootstrap superadmin
  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Super LGPD',
      email: 'super-lgpd@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  // Único superadmin ativo não pode excluir a própria conta (409)
  const superExcluiSo = await reqJson(srv.baseUrl, '/api/auth/conta', {
    method: 'DELETE',
    token: superToken,
    body: { senhaAtual: 'SuperSenha123', confirmarExclusao: true },
  });
  assert.equal(superExcluiSo.status, 409);

  // Cria bolsista para testar exclusão própria + anonimização
  const criaBolsista = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Bolsista Titular',
      cpf: '52998224725',
      perfil: 'bolsista',
      acessoValidoAte: dataFuturaISO(30),
      senha: 'BolsistaSenha123',
    },
  });
  assert.equal(criaBolsista.status, 201);

  const loginBolsista = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'BolsistaSenha123' },
  });
  assert.equal(loginBolsista.status, 200);
  const bolsistaToken = String(loginBolsista.json.token);

  // Bolsista registra um objeto antes de excluir a conta
  const criaItem = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: bolsistaToken,
    body: {
      nome: 'Garrafa azul',
      descricao: 'Aço inox',
      local: 'Biblioteca',
      sala: 'Mesa 2',
      turno: 'Matutino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'Maria',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241010101',
    },
  });
  assert.equal(criaItem.status, 201);

  // Pedido público no Canal do Titular (LGPD)
  const lgpdInvalido = await reqJson(srv.baseUrl, '/api/lgpd/solicitacoes', {
    method: 'POST',
    body: { nome: '', emailContato: 'invalido', tipoDireito: 'acesso', detalhes: 'oi' },
  });
  assert.equal(lgpdInvalido.status, 400);

  const lgpdOk = await reqJson(srv.baseUrl, '/api/lgpd/solicitacoes', {
    method: 'POST',
    body: {
      nome: 'Titular Exemplo',
      emailContato: 'titular@exemplo.com',
      identificadorOpcional: '529.982.247-25',
      tipoDireito: 'eliminacao_anonimizacao',
      detalhes: 'Solicito confirmação e eliminação dos meus dados cadastrais no SIGAP.',
    },
  });
  assert.equal(lgpdOk.status, 201);
  assert.match(String(lgpdOk.json.protocolo), /^LGPD-\d{4}-\d{4}$/);

  // Bolsista NÃO pode listar nem atualizar pedidos LGPD (403)
  assert.equal(
    (await reqJson(srv.baseUrl, '/api/lgpd/solicitacoes', { token: bolsistaToken })).status,
    403
  );

  // Exclusão sem confirmação ou com senha errada é rejeitada (400)
  assert.equal(
    (
      await reqJson(srv.baseUrl, '/api/auth/conta', {
        method: 'DELETE',
        token: bolsistaToken,
        body: { senhaAtual: 'BolsistaSenha123', confirmarExclusao: false },
      })
    ).status,
    400
  );
  assert.equal(
    (
      await reqJson(srv.baseUrl, '/api/auth/conta', {
        method: 'DELETE',
        token: bolsistaToken,
        body: { senhaAtual: 'SenhaErrada999', confirmarExclusao: true },
      })
    ).status,
    400
  );

  // Exclusão própria válida apaga usuário, revoga token e anonimiza itens
  const excluiu = await reqJson(srv.baseUrl, '/api/auth/conta', {
    method: 'DELETE',
    token: bolsistaToken,
    body: { senhaAtual: 'BolsistaSenha123', confirmarExclusao: true },
  });
  assert.equal(excluiu.status, 200);

  // Token revogado imediatamente e login bloqueado
  assert.equal(
    (await reqJson(srv.baseUrl, '/api/auth/session', { token: bolsistaToken })).status,
    401
  );
  assert.equal(
    (
      await reqJson(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { identificador: '52998224725', senha: 'BolsistaSenha123' },
      })
    ).status,
    401
  );

  // Item permanece no histórico com registradoPor anonimizado
  const itensSuper = await reqJson(srv.baseUrl, '/api/itens', { token: superToken });
  assert.equal(itensSuper.status, 200);
  const itemAnon = (itensSuper.json.itens as Array<Record<string, unknown>>)[0];
  assert.equal(itemAnon.registradoPor, 'Usuário removido (LGPD)');

  // Superadmin lista e atende pedido LGPD
  const listaLgpd = await reqJson(srv.baseUrl, '/api/lgpd/solicitacoes', {
    token: superToken,
  });
  assert.equal(listaLgpd.status, 200);
  const solicitacoes = listaLgpd.json.solicitacoes as Array<{ id: string; status: string }>;
  assert.equal(solicitacoes.length, 1);

  const patchLgpd = await reqJson(
    srv.baseUrl,
    `/api/lgpd/solicitacoes/${solicitacoes[0].id}`,
    {
      method: 'PATCH',
      token: superToken,
      body: { status: 'atendida', observacaoResposta: 'Dados removidos pelo titular.' },
    }
  );
  assert.equal(patchLgpd.status, 200);
  const solAtualizada = patchLgpd.json.solicitacao as Record<string, unknown>;
  assert.equal(solAtualizada.status, 'atendida');
  assert.equal(solAtualizada.observacaoResposta, 'Dados removidos pelo titular.');
});

test('Perfil próprio e sincronização: PATCH /api/auth/perfil atualiza nome e função sem escalonamento e sincronizarSuperAdminDeEnv aplica Erick Santana', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador Geral',
      email: 'erick@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const token = String(boot.json.token);

  // Tenta escalonar perfil/ativo via PATCH /api/auth/perfil -> campos privilegiados são ignorados
  const atualiza = await reqJson(srv.baseUrl, '/api/auth/perfil', {
    method: 'PATCH',
    token,
    body: {
      nome: 'Erick Santana',
      funcao: 'Desenvolvedor e Administrador Geral',
      perfil: 'bolsista',
      ativo: false,
    },
  });
  assert.equal(atualiza.status, 200);
  const sessao = atualiza.json.sessao as Record<string, unknown>;
  assert.equal(sessao.nome, 'Erick Santana');
  assert.equal(sessao.funcao, 'Desenvolvedor e Administrador Geral');
  assert.equal(sessao.perfil, 'superadmin');
  assert.equal(sessao.ativo, true);

  // Nome vazio é rejeitado
  const vazio = await reqJson(srv.baseUrl, '/api/auth/perfil', {
    method: 'PATCH',
    token,
    body: { nome: '   ', funcao: 'Outra' },
  });
  assert.equal(vazio.status, 400);

  // Sincronização via env atualiza placeholder 'Administrador Geral' para Erick Santana e preserva customização
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-store-nome-'));
  const storePath = path.join(dir, 'sigap-store.json');
  const prevEmail = process.env.SIGAP_SUPERADMIN_EMAIL;
  const prevSenha = process.env.SIGAP_SUPERADMIN_PASSWORD;
  const prevNome = process.env.SIGAP_SUPERADMIN_NAME;
  const prevFuncao = process.env.SIGAP_SUPERADMIN_FUNCAO;

  t.after(() => {
    if (prevEmail === undefined) delete process.env.SIGAP_SUPERADMIN_EMAIL;
    else process.env.SIGAP_SUPERADMIN_EMAIL = prevEmail;
    if (prevSenha === undefined) delete process.env.SIGAP_SUPERADMIN_PASSWORD;
    else process.env.SIGAP_SUPERADMIN_PASSWORD = prevSenha;
    if (prevNome === undefined) delete process.env.SIGAP_SUPERADMIN_NAME;
    else process.env.SIGAP_SUPERADMIN_NAME = prevNome;
    if (prevFuncao === undefined) delete process.env.SIGAP_SUPERADMIN_FUNCAO;
    else process.env.SIGAP_SUPERADMIN_FUNCAO = prevFuncao;
    fs.rmSync(dir, { recursive: true, force: true });
  });

  process.env.SIGAP_SUPERADMIN_EMAIL = 'erick.teste@gmail.com';
  process.env.SIGAP_SUPERADMIN_PASSWORD = 'SenhaEnvValida123';
  delete process.env.SIGAP_SUPERADMIN_NAME;
  delete process.env.SIGAP_SUPERADMIN_FUNCAO;

  const store = new StoreSigap(storePath);
  await store.sincronizarSuperAdminDeEnv();
  const superUser = store
    .obterSnapshot()
    .usuarios.find((u) => u.perfil === 'superadmin' && !u.arquivado);
  assert.equal(superUser?.nome, 'Erick Santana');
  assert.equal(superUser?.funcao, 'Desenvolvedor e Administrador Geral');
});

test('Acervo público: GET /api/public/acervo é acessível sem login, omite itens devolvidos e remove PII', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Erick Santana',
      email: 'erick@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  const cria1 = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Caderno universitário',
      descricao: 'Capa verde com espiral preto',
      local: 'Biblioteca',
      sala: 'Mesa 4',
      turno: 'Matutino',
      dataAchado: '2026-03-01',
      encontradoPor: 'Maria Encontradora',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241099999',
    },
  });
  assert.equal(cria1.status, 201);
  const item1 = cria1.json.item as { id: string; codigo: string };

  const cria2 = await reqJson(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Chaveiro prata',
      descricao: 'Com duas chaves pequenas',
      local: 'Pátio',
      sala: 'Bancos',
      turno: 'Vespertino',
      dataAchado: '2026-03-02',
      encontradoPor: 'Servidor João',
      encontradoPorTipo: 'Servidor',
    },
  });
  assert.equal(cria2.status, 201);
  const item2 = cria2.json.item as { id: string; codigo: string };

  // Devolve o item1 -> não pode aparecer no acervo público
  const dev = await reqJson(srv.baseUrl, `/api/itens/${item1.id}/devolver`, {
    method: 'POST',
    token: superToken,
    body: {
      donoTipo: 'Público externo',
      donoNome: 'Carlos Dono',
      donoCpf: '52998224725',
      donoContato: 'carlos@example.com',
    },
  });
  assert.equal(dev.status, 200);

  // Consulta pública sem token
  const pub = await reqJson(srv.baseUrl, '/api/public/acervo');
  assert.equal(pub.status, 200);
  const itens = pub.json.itens as Array<Record<string, unknown>>;
  assert.ok(itens.length >= 1);
  assert.equal(itens[0].id, item2.id);
  assert.equal(itens[0].codigo, item2.codigo);
  assert.equal(itens[0].nome, 'Chaveiro prata');
  assert.equal(
    itens.some((i) => i.id === item1.id),
    false,
    'Item devolvido não pode aparecer no acervo público'
  );

  // Campos sensíveis/PII jamais podem ser expostos em nenhum item
  const camposProibidos = [
    'encontradoPor',
    'encontradoPorTipo',
    'encontradoPorMatricula',
    'registradoPor',
    'registradoPorUid',
    'donoNome',
    'donoCpf',
    'donoMatricula',
    'donoContato',
    'devolvidoPor',
    'devolvidoPorUid',
    'status',
  ];
  for (const itemPub of itens) {
    for (const campo of camposProibidos) {
      assert.equal(
        campo in itemPub,
        false,
        `Campo sensível vazou no acervo público: ${campo}`
      );
    }
  }
});

test('Alegações públicas e painel admin automático: matrícula/e-mail acessam sem login Google e respeitam RBAC e anti-spam', async (t) => {
  const srv = await iniciarServidorTeste({ maxAuthTentativas: 30 });
  t.after(() => srv.fechar());

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Erick Santana',
      email: 'erick@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  // Cria Administrador normal (login por matrícula) e Bolsista (login por CPF)
  const criaAdmin = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Servidora SEAC',
      perfil: 'admin',
      matricula: '19887766',
      senha: 'AdminSenha123',
    },
  });
  assert.equal(criaAdmin.status, 201);

  const loginAdmin = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '19887766', senha: 'AdminSenha123' },
  });
  assert.equal(loginAdmin.status, 200);
  const adminToken = String(loginAdmin.json.token);

  const criaBolsista = await reqJson(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Bolsista Apoio',
      perfil: 'bolsista',
      cpf: '52998224725',
      acessoValidoAte: dataFuturaISO(10),
      senha: 'BolsistaSenha123',
    },
  });
  assert.equal(criaBolsista.status, 201);

  const loginBolsista = await reqJson(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'BolsistaSenha123' },
  });
  assert.equal(loginBolsista.status, 200);
  const bolsistaToken = String(loginBolsista.json.token);

  // Registra 4 objetos aguardando retirada
  const itensIds: string[] = [];
  for (let i = 1; i <= 4; i += 1) {
    const resItem = await reqJson(srv.baseUrl, '/api/itens', {
      method: 'POST',
      token: superToken,
      body: {
        nome: `Objeto teste ${i}`,
        descricao: `Descrição detalhada do objeto ${i}`,
        local: 'Biblioteca',
        sala: 'Balcão',
        turno: 'Matutino',
        dataAchado: dataFuturaISO(0),
        encontradoPor: 'Portaria',
        encontradoPorTipo: 'Terceirizado',
      },
    });
    assert.equal(resItem.status, 201);
    itensIds.push(String((resItem.json.item as Record<string, unknown>).id));
  }

  // Sem login e bolsista NÃO podem ler/aprovar/recusar alegações
  assert.equal((await reqJson(srv.baseUrl, '/api/alegacoes')).status, 401);
  assert.equal(
    (await reqJson(srv.baseUrl, '/api/alegacoes', { token: bolsistaToken })).status,
    403
  );

  // Envio público inválido (sem declaração) é recusado
  const invDecl = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      nome: 'Aluno Teste Silva',
      matricula: '20241000001',
      prova: 'Tem um adesivo azul do IFRN na parte traseira.',
      declarouVerdade: false,
    },
  });
  assert.equal(invDecl.status, 400);

  // Aluno 1 envia alegação válida para item 0
  const aleg1 = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      nome: 'Aluno Primeiro Silva',
      matricula: '20241000001',
      prova: 'Tem um adesivo azul do IFRN na parte traseira.',
      declarouVerdade: true,
    },
  });
  assert.equal(aleg1.status, 201);
  const aleg1Id = String(aleg1.json.alegacaoId);

  // Mesma matrícula não pode enviar duas alegações para o mesmo objeto
  const dup = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      nome: 'Aluno Primeiro Silva',
      matricula: '20241000001',
      prova: 'Tentativa duplicada para o mesmo objeto.',
      declarouVerdade: true,
    },
  });
  assert.equal(dup.status, 409);

  // Limite de 3 alegações por matrícula por hora (envia mais 2 válidas, 4ª retorna 429)
  assert.equal(
    (
      await reqJson(srv.baseUrl, '/api/public/alegacoes', {
        method: 'POST',
        body: {
          itemId: itensIds[1],
          nome: 'Aluno Primeiro Silva',
          matricula: '20241000001',
          prova: 'Detalhes internos do segundo objeto encontrado.',
          declarouVerdade: true,
        },
      })
    ).status,
    201
  );
  const aleg3 = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[2],
      nome: 'Aluno Primeiro Silva',
      matricula: '20241000001',
      prova: 'Detalhes internos do terceiro objeto encontrado.',
      declarouVerdade: true,
    },
  });
  assert.equal(aleg3.status, 201);
  const aleg3Id = String(aleg3.json.alegacaoId);

  const excedeuLimite = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[3],
      nome: 'Aluno Primeiro Silva',
      matricula: '20241000001',
      prova: 'Quarta tentativa na mesma hora UTC deve ser bloqueada.',
      declarouVerdade: true,
    },
  });
  assert.equal(excedeuLimite.status, 429);

  // Outro aluno também reivindica item 0 (ficam 2 pendentes no item 0)
  const aleg2 = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      nome: 'Aluna Segunda Costa',
      matricula: '20241000002',
      prova: 'Possui etiqueta com iniciais A.S.C. dentro.',
      declarouVerdade: true,
    },
  });
  assert.equal(aleg2.status, 201);

  // Acervo público mostra temAlegacaoPendente = true sem expor PII
  const pubAntes = await reqJson(srv.baseUrl, '/api/public/acervo');
  assert.equal(pubAntes.status, 200);
  const item0Pub = (pubAntes.json.itens as Array<Record<string, unknown>>).find(
    (i) => i.id === itensIds[0]
  );
  assert.equal(item0Pub?.temAlegacaoPendente, true);

  // Administrador normal (matrícula) e Superadmin leem alegações automaticamente sem Google
  const listaAdmin = await reqJson(srv.baseUrl, '/api/alegacoes', {
    token: adminToken,
  });
  assert.equal(listaAdmin.status, 200);
  const alegacoesLista = listaAdmin.json.alegacoes as Array<Record<string, unknown>>;
  assert.equal(alegacoesLista.length, 4);

  const listaSuper = await reqJson(srv.baseUrl, '/api/alegacoes', {
    token: superToken,
  });
  assert.equal(listaSuper.status, 200);

  // Bolsista não pode aprovar nem recusar
  assert.equal(
    (
      await reqJson(srv.baseUrl, `/api/alegacoes/${aleg1Id}/aprovar`, {
        method: 'POST',
        token: bolsistaToken,
      })
    ).status,
    403
  );

  // Administrador normal aprova aleg1 -> devolve item 0 e encerra aleg2 do mesmo item
  const aprovRes = await reqJson(srv.baseUrl, `/api/alegacoes/${aleg1Id}/aprovar`, {
    method: 'POST',
    token: adminToken,
  });
  assert.equal(aprovRes.status, 200);
  const itemDevolvido = aprovRes.json.item as Record<string, unknown>;
  assert.equal(itemDevolvido.status, 'devolvido');
  assert.equal(itemDevolvido.donoNome, 'Aluno Primeiro Silva');
  assert.equal(itemDevolvido.donoMatricula, '20241000001');

  const alegsAposAprov = aprovRes.json.alegacoes as Array<Record<string, unknown>>;
  const outraNoMesmoItem = alegsAposAprov.find(
    (a) => a.id === String(aleg2.json.alegacaoId)
  );
  assert.equal(outraNoMesmoItem?.situacao, 'encerrada');

  // Administrador Geral recusa aleg3 -> motivo obrigatório e item continua aguardando sem pendência
  const recusaSemMotivo = await reqJson(
    srv.baseUrl,
    `/api/alegacoes/${aleg3Id}/recusar`,
    {
      method: 'POST',
      token: superToken,
      body: { motivoRecusa: 'oi' },
    }
  );
  assert.equal(recusaSemMotivo.status, 400);

  const recusaOk = await reqJson(srv.baseUrl, `/api/alegacoes/${aleg3Id}/recusar`, {
    method: 'POST',
    token: superToken,
    body: { motivoRecusa: 'Características descritas não conferem com o item.' },
  });
  assert.equal(recusaOk.status, 200);

  const pubDepois = await reqJson(srv.baseUrl, '/api/public/acervo');
  const itensPubDepois = pubDepois.json.itens as Array<Record<string, unknown>>;
  assert.equal(itensPubDepois.some((i) => i.id === itensIds[0]), false);
  const item2PubDepois = itensPubDepois.find((i) => i.id === itensIds[2]);
  assert.equal(item2PubDepois?.temAlegacaoPendente, false);
});

test('Alegações públicas suportam Aluno, Servidor, Terceirizado e Público externo com deduplicação e aprovação fiel', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  const boot = await reqJson(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador Geral',
      email: 'ericksantana.profissional@gmail.com',
      senha: 'SuperSenhaForte123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  const itensIds: string[] = [];
  for (let i = 1; i <= 3; i += 1) {
    const resItem = await reqJson(srv.baseUrl, '/api/itens', {
      method: 'POST',
      token: superToken,
      body: {
        nome: `Objeto Vínculo ${i}`,
        descricao: `Descrição detalhada do objeto vínculo ${i}`,
        local: 'Auditório',
        sala: 'Recepção',
        turno: 'Vespertino',
        dataAchado: dataFuturaISO(0),
        encontradoPor: 'Equipe Campus',
        encontradoPorTipo: 'Servidor',
      },
    });
    assert.equal(resItem.status, 201);
    itensIds.push(String((resItem.json.item as Record<string, unknown>).id));
  }

  // Rejeita vínculo vazio ou inválido e CPF inválido para Público externo
  const vinculoVazio = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      tipo: '',
      nome: 'Mariana Costa Dias',
      prova: 'Possui adesivo azul na parte interna.',
      declarouVerdade: true,
    },
  });
  assert.equal(vinculoVazio.status, 400);

  const externoCpfInvalido = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      tipo: 'Público externo',
      nome: 'Mariana Costa Dias',
      cpf: '111.111.111-11',
      contato: '(84) 99988-7766',
      prova: 'Possui chaveiro metálico com iniciais M.C.D.',
      declarouVerdade: true,
    },
  });
  assert.equal(externoCpfInvalido.status, 400);

  // Público externo válido -> não devolve automaticamente e não vaza CPF/contato na resposta
  const alegExterno = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      tipo: 'Público externo',
      nome: 'Mariana Costa Dias',
      cpf: '52998224725',
      contato: '(84) 99988-7766',
      prova: 'Possui chaveiro metálico com iniciais M.C.D.',
      declarouVerdade: true,
    },
  });
  assert.equal(alegExterno.status, 201);
  assert.equal('cpf' in alegExterno.json, false);
  assert.equal('contato' in alegExterno.json, false);
  assert.equal('nome' in alegExterno.json, false);

  // Mesmo CPF no mesmo objeto é bloqueado (mesmo com máscara diferente)
  const externoDup = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[0],
      tipo: 'Público externo',
      nome: 'Mariana Costa Dias',
      cpf: '529.982.247-25',
      contato: 'mariana@exemplo.com',
      prova: 'Tentativa duplicada com o mesmo CPF.',
      declarouVerdade: true,
    },
  });
  assert.equal(externoDup.status, 409);

  // Servidor e Terceirizado válidos
  const alegServidor = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[1],
      tipo: 'Servidor',
      nome: 'José André Lima',
      prova: 'Pasta preta com etiqueta do setor acadêmico.',
      declarouVerdade: true,
    },
  });
  assert.equal(alegServidor.status, 201);

  const servidorDup = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[1],
      tipo: 'Servidor',
      nome: 'jose andre lima',
      prova: 'Tentativa duplicada com variação de acentuação.',
      declarouVerdade: true,
    },
  });
  assert.equal(servidorDup.status, 409);

  const alegTerceirizado = await reqJson(srv.baseUrl, '/api/public/alegacoes', {
    method: 'POST',
    body: {
      itemId: itensIds[2],
      tipo: 'Terceirizado',
      nome: 'Antônio Carlos Souza',
      prova: 'Garrafa verde com tampa cinza e risco na base.',
      declarouVerdade: true,
    },
  });
  assert.equal(alegTerceirizado.status, 201);

  // Antes da aprovação, todos os itens permanecem aguardando no acervo público
  const pubAntes = await reqJson(srv.baseUrl, '/api/public/acervo');
  const pubAntesIds = new Set(
    (pubAntes.json.itens as Array<Record<string, unknown>>).map((item) =>
      String(item.id)
    )
  );
  for (const id of itensIds) {
    assert.equal(pubAntesIds.has(id), true);
  }

  // Aprovar Público externo preenche donoTipo, donoCpf e donoContato corretamente
  const aprovExterno = await reqJson(
    srv.baseUrl,
    `/api/alegacoes/${String(alegExterno.json.alegacaoId)}/aprovar`,
    { method: 'POST', token: superToken }
  );
  assert.equal(aprovExterno.status, 200);
  const itemExt = aprovExterno.json.item as Record<string, unknown>;
  assert.equal(itemExt.status, 'devolvido');
  assert.equal(itemExt.donoTipo, 'Público externo');
  assert.equal(itemExt.donoNome, 'Mariana Costa Dias');
  assert.equal(itemExt.donoCpf, '529.982.247-25');
  assert.equal(itemExt.donoContato, '(84) 99988-7766');

  // Aprovar Servidor preenche donoTipo = 'Servidor' sem donoMatricula
  const aprovServidor = await reqJson(
    srv.baseUrl,
    `/api/alegacoes/${String(alegServidor.json.alegacaoId)}/aprovar`,
    { method: 'POST', token: superToken }
  );
  assert.equal(aprovServidor.status, 200);
  const itemServ = aprovServidor.json.item as Record<string, unknown>;
  assert.equal(itemServ.status, 'devolvido');
  assert.equal(itemServ.donoTipo, 'Servidor');
  assert.equal(itemServ.donoMatricula, undefined);
});


