import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { criarAppSigap } from './app.ts';

interface ServidorTeste {
  baseUrl: string;
  fechar: () => Promise<void>;
}

async function iniciarServidorTeste(): Promise<ServidorTeste> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sigap-isolation-test-'));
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

async function reqApi(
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

test('Isolamento entre usuários e controle de acesso (Usuário A, Usuário B, Administrador e Deslogado)', async (t) => {
  const srv = await iniciarServidorTeste();
  t.after(() => srv.fechar());

  // Provisionamento inicial: Administrador Geral + Administrador (Servidor) + Usuário A (Bolsista) + Usuário B (Bolsista)
  const boot = await reqApi(srv.baseUrl, '/api/auth/bootstrap-superadmin', {
    method: 'POST',
    body: {
      nome: 'Administrador Geral',
      email: 'superadmin@ifrn.edu.br',
      senha: 'SuperSenha123',
    },
  });
  assert.equal(boot.status, 201);
  const superToken = String(boot.json.token);

  const criaAdmin = await reqApi(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Administrador Servidor',
      matricula: '1987654',
      perfil: 'admin',
      senha: 'AdminSenha123',
    },
  });
  assert.equal(criaAdmin.status, 201);
  const adminUid = String(
    (criaAdmin.json.usuario as Record<string, unknown>).uid
  );

  const criaA = await reqApi(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Usuário A Bolsista',
      cpf: '11144477735',
      perfil: 'bolsista',
      acessoValidoAte: dataFuturaISO(30),
      senha: 'SenhaUserA123',
    },
  });
  assert.equal(criaA.status, 201);
  const uidA = String((criaA.json.usuario as Record<string, unknown>).uid);

  const criaB = await reqApi(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: superToken,
    body: {
      nome: 'Usuário B Bolsista',
      cpf: '52998224725',
      perfil: 'bolsista',
      acessoValidoAte: dataFuturaISO(45),
      senha: 'SenhaUserB123',
    },
  });
  assert.equal(criaB.status, 201);
  const uidB = String((criaB.json.usuario as Record<string, unknown>).uid);

  // Autenticação em contas separadas
  const loginA = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '11144477735', senha: 'SenhaUserA123' },
  });
  assert.equal(loginA.status, 200);
  const tokenA = String(loginA.json.token);

  const loginB = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '52998224725', senha: 'SenhaUserB123' },
  });
  assert.equal(loginB.status, 200);
  const tokenB = String(loginB.json.token);

  const loginAdmin = await reqApi(srv.baseUrl, '/api/auth/login', {
    method: 'POST',
    body: { identificador: '1987654', senha: 'AdminSenha123' },
  });
  assert.equal(loginAdmin.status, 200);
  const adminToken = String(loginAdmin.json.token);

  // =========================================================================
  // INSERT (POST): A e B registram itens próprios; servidor força autoria
  // =========================================================================
  const insertItemA = await reqApi(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: tokenA,
    body: {
      nome: 'Caderno de Cálculo',
      descricao: 'Capa azul',
      local: 'Biblioteca',
      sala: '',
      turno: 'Matutino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'Estudante A',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20241001122',
      // Tentativa de falsificar autoria para Usuário B
      registradoPor: 'Usuário B Bolsista',
      registradoPorUid: uidB,
    },
  });
  assert.equal(insertItemA.status, 201);
  const itemA = insertItemA.json.item as Record<string, unknown>;
  assert.equal(itemA.registradoPorUid, uidA);
  assert.equal(itemA.registradoPor, 'Usuário A Bolsista');
  // Resposta para bolsista A já vem com matrícula mascarada
  assert.equal(itemA.encontradoPorMatricula, '•••••••1122');

  const insertItemB = await reqApi(srv.baseUrl, '/api/itens', {
    method: 'POST',
    token: tokenB,
    body: {
      nome: 'Chaveiro IFRN',
      descricao: 'Duas chaves prata',
      local: 'Pátio',
      sala: '',
      turno: 'Vespertino',
      dataAchado: dataFuturaISO(0),
      encontradoPor: 'Estudante B',
      encontradoPorTipo: 'Aluno',
      encontradoPorMatricula: '20249998877',
    },
  });
  assert.equal(insertItemB.status, 201);
  const itemB = insertItemB.json.item as Record<string, unknown>;
  assert.equal(itemB.registradoPorUid, uidB);

  // Devolução registrada pelo Administrador com dados privados (CPF e contato)
  const devolverItemB = await reqApi(
    srv.baseUrl,
    `/api/itens/${String(itemB.id)}/devolver`,
    {
      method: 'POST',
      token: adminToken,
      body: {
        donoTipo: 'Público externo',
        donoNome: 'Visitante Privado B',
        donoCpf: '52998224725',
        donoContato: 'privado.b@example.com',
      },
    }
  );
  assert.equal(devolverItemB.status, 200);

  // =========================================================================
  // 1 & 2. SELECT (GET): A e B consultam apenas os dados permitidos
  // =========================================================================
  const sessaoA = await reqApi(
    srv.baseUrl,
    `/api/auth/session?uid=${uidB}`,
    { token: tokenA }
  );
  assert.equal(sessaoA.status, 200);
  assert.equal((sessaoA.json.sessao as Record<string, unknown>).uid, uidA);
  assert.equal(
    (sessaoA.json.sessao as Record<string, unknown>).cpf,
    '111.444.777-35'
  );

  const sessaoB = await reqApi(
    srv.baseUrl,
    `/api/auth/session?uid=${uidA}`,
    { token: tokenB }
  );
  assert.equal(sessaoB.status, 200);
  assert.equal((sessaoB.json.sessao as Record<string, unknown>).uid, uidB);
  assert.equal(
    (sessaoB.json.sessao as Record<string, unknown>).cpf,
    '529.982.247-25'
  );

  // =========================================================================
  // 3. A não consegue visualizar dados privados de B (e vice-versa)
  // =========================================================================
  // A não acessa lista de usuários (onde ficam CPF, validade e status de B)
  const usuariosPorA = await reqApi(srv.baseUrl, '/api/usuarios', {
    token: tokenA,
  });
  assert.equal(usuariosPorA.status, 403);

  // A não acessa trilha de auditoria (onde ficam ações e identificadores de B)
  const auditoriaPorA = await reqApi(srv.baseUrl, '/api/auditoria', {
    token: tokenA,
  });
  assert.equal(auditoriaPorA.status, 403);

  // No catálogo compartilhado, dados sensíveis (CPF, contato, matrícula) ficam mascarados para A e B
  const itensParaA = await reqApi(srv.baseUrl, '/api/itens', { token: tokenA });
  assert.equal(itensParaA.status, 200);
  const itemBVistoPorA = (
    itensParaA.json.itens as Array<Record<string, unknown>>
  ).find((i) => i.id === itemB.id)!;
  assert.equal(itemBVistoPorA.donoCpf, '•••.•••.••7-25');
  assert.equal(itemBVistoPorA.donoContato, 'pr•••@example.com');
  assert.equal(itemBVistoPorA.encontradoPorMatricula, '•••••••8877');

  const itensParaB = await reqApi(srv.baseUrl, '/api/itens', { token: tokenB });
  assert.equal(itensParaB.status, 200);
  const itemAVistoPorB = (
    itensParaB.json.itens as Array<Record<string, unknown>>
  ).find((i) => i.id === itemA.id)!;
  assert.equal(itemAVistoPorB.encontradoPorMatricula, '•••••••1122');

  // Administrador visualiza os dados completos quando autorizado
  const itensParaAdmin = await reqApi(srv.baseUrl, '/api/itens', {
    token: adminToken,
  });
  assert.equal(itensParaAdmin.status, 200);
  const itemBVistoPorAdmin = (
    itensParaAdmin.json.itens as Array<Record<string, unknown>>
  ).find((i) => i.id === itemB.id)!;
  assert.equal(itemBVistoPorAdmin.donoCpf, '529.982.247-25');
  assert.equal(itemBVistoPorAdmin.donoContato, 'privado.b@example.com');

  // =========================================================================
  // 4. UPDATE (PATCH / PUT / POST): B não consegue editar dados de A
  // =========================================================================
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/usuarios/${uidA}/validade`, {
        method: 'PATCH',
        token: tokenB,
        body: { acessoValidoAte: dataFuturaISO(90), aprovar: true },
      })
    ).status,
    403
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/usuarios/${uidA}/ativo`, {
        method: 'PATCH',
        token: tokenB,
        body: { ativo: false },
      })
    ).status,
    403
  );
  assert.equal(
    (
      await reqApi(
        srv.baseUrl,
        `/api/usuarios/${uidA}/gerar-link-redefinicao`,
        {
          method: 'POST',
          token: tokenB,
        }
      )
    ).status,
    403
  );
  // Tentativa de B trocar senha de A enviando uidA no corpo é bloqueada (verifica senha de B)
  const trocaSenhaAlheia = await reqApi(srv.baseUrl, '/api/auth/change-password', {
    method: 'POST',
    token: tokenB,
    body: {
      uid: uidA,
      senhaAtual: 'SenhaUserA123',
      novaSenha: 'NovaSenhaB456',
      confirmarSenha: 'NovaSenhaB456',
    },
  });
  assert.equal(trocaSenhaAlheia.status, 400);

  // B não consegue editar campos de item criado por A (sem senha -> 400; mesmo com a própria senha -> 403)
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/itens/${String(itemA.id)}`, {
        method: 'PATCH',
        token: tokenB,
        body: { nome: 'Adulterado por B' },
      })
    ).status,
    400
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/itens/${String(itemA.id)}`, {
        method: 'PATCH',
        token: tokenB,
        body: { nome: 'Adulterado por B', senhaAtual: 'SenhaUserB123' },
      })
    ).status,
    403
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/itens/${String(itemA.id)}`, {
        method: 'PUT',
        token: tokenB,
        body: { nome: 'Adulterado por B', senhaAtual: 'SenhaUserB123' },
      })
    ).status,
    403
  );

  // =========================================================================
  // 5. DELETE: A não consegue excluir dados de B
  // =========================================================================
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/usuarios/${uidB}`, {
        method: 'DELETE',
        token: tokenA,
      })
    ).status,
    403
  );
  // Sem senha retorna 400; mesmo com a própria senha válida, A não pode excluir item de B (403)
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/itens/${String(itemB.id)}`, {
        method: 'DELETE',
        token: tokenA,
      })
    ).status,
    400
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/itens/${String(itemB.id)}`, {
        method: 'DELETE',
        token: tokenA,
        body: { senhaAtual: 'SenhaUserA123' },
      })
    ).status,
    403
  );

  // =========================================================================
  // 6. Usuário comum não consegue alterar seu próprio role (perfil)
  // =========================================================================
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/usuarios/${uidA}`, {
        method: 'PATCH',
        token: tokenA,
        body: { perfil: 'superadmin' },
      })
    ).status,
    404
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, `/api/usuarios/${uidA}/ativo`, {
        method: 'PATCH',
        token: tokenA,
        body: { ativo: true, perfil: 'admin' },
      })
    ).status,
    403
  );
  // Autocadastro com perfil forjado sempre cria bolsista pendente inativo
  const autoElevacao = await reqApi(srv.baseUrl, '/api/auth/register', {
    method: 'POST',
    body: {
      nome: 'Tentativa Elevação',
      cpf: '39053344705',
      senha: 'SenhaForte123',
      perfil: 'superadmin',
      ativo: true,
      aceitouTermos: true,
    },
  });
  assert.equal(autoElevacao.status, 201);
  assert.equal(autoElevacao.json.pendente, true);

  // Confirmar via listagem do Administrador Geral que usuário A segue 'bolsista'
  const listaSuper = await reqApi(srv.baseUrl, '/api/usuarios', {
    token: superToken,
  });
  assert.equal(listaSuper.status, 200);
  const contaA = (listaSuper.json.usuarios as Array<Record<string, unknown>>).find(
    (u) => u.uid === uidA
  )!;
  assert.equal(contaA.perfil, 'bolsista');

  // =========================================================================
  // 7 & 10. Usuário comum não executa operações administrativas e servidor valida hierarquia
  // =========================================================================
  assert.equal(
    (
      await reqApi(srv.baseUrl, '/api/usuarios', {
        method: 'POST',
        token: tokenA,
        body: {
          nome: 'Falso Admin',
          matricula: '9988776',
          perfil: 'admin',
          senha: 'AdminSenha123',
        },
      })
    ).status,
    403
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, '/api/auditoria', {
        token: tokenB,
      })
    ).status,
    403
  );

  // Admin servidor pode gerenciar bolsistas (positivo), mas NÃO pode criar/alterar outros admins ou superadmin (negativo)
  const adminRenovaA = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${uidA}/validade`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { acessoValidoAte: dataFuturaISO(60) },
    }
  );
  assert.equal(adminRenovaA.status, 200);

  const adminTentaCriarAdmin = await reqApi(srv.baseUrl, '/api/usuarios', {
    method: 'POST',
    token: adminToken,
    body: {
      nome: 'Admin Não Autorizado',
      matricula: '5544332',
      perfil: 'admin',
      senha: 'AdminSenha123',
    },
  });
  assert.equal(adminTentaCriarAdmin.status, 403);

  const superConta = (
    listaSuper.json.usuarios as Array<Record<string, unknown>>
  ).find((u) => u.perfil === 'superadmin')!;
  const adminTentaDesativarSuper = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${String(superConta.uid)}/ativo`,
    {
      method: 'PATCH',
      token: adminToken,
      body: { ativo: false },
    }
  );
  assert.equal(adminTentaDesativarSuper.status, 403);

  // Administrador Geral consegue arquivar bolsista B (positivo DELETE), revogando sua sessão imediatamente
  const superArquivaB = await reqApi(srv.baseUrl, `/api/usuarios/${uidB}`, {
    method: 'DELETE',
    token: superToken,
  });
  assert.equal(superArquivaB.status, 200);
  assert.equal(
    (await reqApi(srv.baseUrl, '/api/itens', { token: tokenB })).status,
    401
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { identificador: '52998224725', senha: 'SenhaUserB123' },
      })
    ).status,
    401
  );

  // Administrador Geral desativa Admin servidor (positivo), revogando sua sessão imediatamente
  const superDesativaAdmin = await reqApi(
    srv.baseUrl,
    `/api/usuarios/${adminUid}/ativo`,
    {
      method: 'PATCH',
      token: superToken,
      body: { ativo: false },
    }
  );
  assert.equal(superDesativaAdmin.status, 200);
  assert.equal(
    (await reqApi(srv.baseUrl, '/api/usuarios', { token: adminToken })).status,
    401
  );
  assert.equal(
    (
      await reqApi(srv.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { identificador: '1987654', senha: 'AdminSenha123' },
      })
    ).status,
    403
  );

  // =========================================================================
  // 8 & 9. Deslogado / sem sessão / CSRF e Origin no acesso direto à API
  // =========================================================================
  for (const rotaGet of [
    '/api/auth/session',
    '/api/itens',
    '/api/usuarios',
    '/api/auditoria',
    '/api/lgpd/solicitacoes',
  ]) {
    assert.equal((await reqApi(srv.baseUrl, rotaGet)).status, 401);
    assert.equal(
      (await reqApi(srv.baseUrl, rotaGet, { token: 'token-forjado-invalido' }))
        .status,
      401
    );
  }

  for (const [metodo, rota] of [
    ['POST', '/api/itens'],
    ['POST', `/api/itens/${String(itemA.id)}/devolver`],
    ['DELETE', `/api/itens/${String(itemA.id)}`],
    ['POST', '/api/usuarios'],
    ['PATCH', `/api/usuarios/${uidA}/ativo`],
    ['PATCH', `/api/usuarios/${uidA}/validade`],
    ['DELETE', `/api/usuarios/${uidA}`],
    ['DELETE', '/api/auth/conta'],
    ['PATCH', '/api/lgpd/solicitacoes/lgpd-inexistente'],
    ['POST', '/api/auth/change-password'],
  ] as const) {
    // Sem token -> 401
    assert.equal(
      (await reqApi(srv.baseUrl, rota, { method: metodo, body: {} })).status,
      401
    );
    // Sem cabeçalho CSRF no acesso direto -> 403
    assert.equal(
      (
        await reqApi(srv.baseUrl, rota, {
          method: metodo,
          token: superToken,
          incluirCsrf: false,
          body: {},
        })
      ).status,
      403
    );
  }

  // Após logout explícito, o token de A é imediatamente rejeitado com 401
  const logoutA = await reqApi(srv.baseUrl, '/api/auth/logout', {
    method: 'POST',
    token: tokenA,
  });
  assert.equal(logoutA.status, 200);
  assert.equal(
    (await reqApi(srv.baseUrl, '/api/itens', { token: tokenA })).status,
    401
  );
  assert.equal(
    (await reqApi(srv.baseUrl, '/api/auth/session', { token: tokenA })).status,
    401
  );
});
