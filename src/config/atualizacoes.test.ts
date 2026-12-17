import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SobreSigap } from '../components/SobreSigap';
import { TelaAtualizacoes } from '../components/TelaAtualizacoes';
import {
  marcarAtualizacaoVistaLocal,
  obterVersaoVistaLocal,
} from '../services/sigapRepo';
import { deveExibirAtualizacaoAutomatica } from '../utils/sigapLogic';
import { HISTORICO_ATUALIZACOES, VERSAO_ATUAL_SIGAP } from './atualizacoes';

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;
const DATA_RE = /^\d{4}-\d{2}-\d{2}$/;
const CATEGORIAS_OFICIAIS = new Set([
  'novo',
  'melhoria',
  'correcao',
  'seguranca',
  'acessibilidade',
  'desempenho',
]);

function compararSemver(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

test('VERSAO_ATUAL_SIGAP está sincronizada com package.json e possui registro completo no topo do histórico', () => {
  const pkg = JSON.parse(
    readFileSync(resolve(process.cwd(), 'package.json'), 'utf8')
  ) as { version?: string };

  assert.match(String(pkg.version || ''), SEMVER_RE);
  assert.equal(VERSAO_ATUAL_SIGAP, pkg.version);
  assert.equal(HISTORICO_ATUALIZACOES[0]?.versao, VERSAO_ATUAL_SIGAP);
  assert.ok(
    (HISTORICO_ATUALIZACOES[0]?.itens.length ?? 0) >= 1,
    'Versão atual deve conter ao menos um item documentado'
  );
});

test('HISTORICO_ATUALIZACOES preserva todas as versões anteriores em ordem decrescente sem duplicidades', () => {
  assert.ok(
    HISTORICO_ATUALIZACOES.length >= 38,
    'Histórico completo deve preservar todas as versões publicadas (1.1.0 até a atual)'
  );

  const versoesVistas = new Set<string>();
  const idsVistos = new Set<string>();
  for (let i = 0; i < HISTORICO_ATUALIZACOES.length; i += 1) {
    const reg = HISTORICO_ATUALIZACOES[i];
    assert.match(reg.versao, SEMVER_RE, `SemVer inválido: ${reg.versao}`);
    assert.ok(
      !versoesVistas.has(reg.versao),
      `Versão duplicada: ${reg.versao}`
    );
    versoesVistas.add(reg.versao);

    if (reg.id !== undefined) {
      assert.ok(reg.id.trim().length > 0, `ID vazio em ${reg.versao}`);
      assert.ok(!idsVistos.has(reg.id), `ID duplicado: ${reg.id}`);
      idsVistos.add(reg.id);
    }

    if (i > 0) {
      const anterior = HISTORICO_ATUALIZACOES[i - 1];
      assert.ok(
        compararSemver(anterior.versao, reg.versao) > 0,
        `Ordem decrescente quebrada entre ${anterior.versao} e ${reg.versao}`
      );
    }

    assert.match(reg.data, DATA_RE, `Data inválida na versão ${reg.versao}`);
    assert.ok(reg.titulo.trim().length > 0);
    assert.ok(reg.resumo.trim().length > 0);
    assert.ok(reg.itens.length > 0);

    for (const item of reg.itens) {
      assert.ok(
        CATEGORIAS_OFICIAIS.has(item.tipo),
        `Categoria inválida (${item.tipo}) em ${reg.versao}`
      );
      assert.ok(item.titulo.trim().length > 0);
      assert.ok(item.descricao.trim().length > 0);
    }
  }

  assert.ok(versoesVistas.has('4.10.0'));
  assert.ok(versoesVistas.has('4.9.0'));
  assert.ok(versoesVistas.has('4.6.0'));
  assert.ok(versoesVistas.has('4.5.0'));
  assert.ok(versoesVistas.has('4.4.0'));
  assert.ok(versoesVistas.has('4.3.0'));
  assert.ok(versoesVistas.has('4.2.0'));
  assert.ok(versoesVistas.has('4.0.0'));
  assert.ok(versoesVistas.has('1.1.0'));
});

test('Documentação obrigatória (CHANGELOG_RULES.md, CHANGELOG.md e RELEASE_CHECKLIST.md) e interfaces de novidades estão sincronizadas', () => {
  const rulesPath = resolve(process.cwd(), 'CHANGELOG_RULES.md');
  const changelogPath = resolve(process.cwd(), 'CHANGELOG.md');
  const checklistPath = resolve(process.cwd(), 'RELEASE_CHECKLIST.md');

  assert.equal(existsSync(rulesPath), true);
  assert.equal(existsSync(changelogPath), true);
  assert.equal(existsSync(checklistPath), true);

  const rules = readFileSync(rulesPath, 'utf8');
  for (const referencia of [
    'src/config/atualizacoes.ts',
    'CHANGELOG.md',
    'package.json',
    'verificar:release',
  ]) {
    assert.ok(
      rules.includes(referencia),
      `CHANGELOG_RULES.md deve referenciar "${referencia}"`
    );
  }

  const changelog = readFileSync(changelogPath, 'utf8');
  for (const reg of HISTORICO_ATUALIZACOES) {
    assert.ok(
      changelog.includes(`[${reg.versao}]`),
      `CHANGELOG.md deve registrar a versão ${reg.versao}`
    );
  }

  const atual = HISTORICO_ATUALIZACOES[0];
  assert.ok(atual);
  assert.ok(
    changelog.includes(`[${atual.versao}] — ${atual.data}`),
    `CHANGELOG.md deve manter cabeçalho com versão e data da entrega atual (${atual.versao} — ${atual.data})`
  );
  assert.ok(
    changelog.includes(atual.titulo),
    'CHANGELOG.md deve conter o título oficial da versão atual'
  );
  for (const item of atual.itens) {
    assert.ok(
      changelog.includes(item.titulo),
      `CHANGELOG.md deve incluir o item "${item.titulo}"`
    );
  }

  const checklist = readFileSync(checklistPath, 'utf8');
  for (const trechoObrigatorio of [
    'CHANGELOG_RULES.md',
    'Painel Administrativo',
    'gerador de posts do Instagram',
    'formulários',
    'acessibilidade',
    'desempenho',
    'segurança e privacidade',
    'As novidades foram registradas?',
    'A versão está correta?',
    'A data está correta?',
  ]) {
    assert.ok(
      checklist.includes(trechoObrigatorio),
      `RELEASE_CHECKLIST.md deve documentar explicitamente "${trechoObrigatorio}"`
    );
  }

  const telaAtualizacoes = readFileSync(
    resolve(process.cwd(), 'src/components/TelaAtualizacoes.tsx'),
    'utf8'
  );
  const sobreSigap = readFileSync(
    resolve(process.cwd(), 'src/components/SobreSigap.tsx'),
    'utf8'
  );

  for (const categoria of CATEGORIAS_OFICIAIS) {
    assert.ok(
      telaAtualizacoes.includes(categoria),
      `TelaAtualizacoes.tsx deve suportar a categoria ${categoria}`
    );
    assert.ok(
      sobreSigap.includes(categoria),
      `SobreSigap.tsx deve suportar a categoria ${categoria}`
    );
  }
});

test('Versão 4.10.0 documenta edição segura de objetos e governança permanente com aprovação no script verificar-novidades', () => {
  const atual = HISTORICO_ATUALIZACOES[0];
  assert.equal(VERSAO_ATUAL_SIGAP, '4.10.0');
  assert.equal(atual?.id, 'sigap-4.10.0');
  assert.equal(atual?.versao, '4.10.0');
  assert.equal(atual?.data, '2026-12-17');

  const titulos = atual?.itens.map((i) => i.titulo) ?? [];
  assert.ok(titulos.includes('Edição segura de objetos cadastrados'));
  assert.ok(
    titulos.includes(
      'Confirmação obrigatória por senha e histórico permanente de alterações'
    )
  );
  assert.ok(
    titulos.includes('Aprimoramento do histórico de atualizações e regras permanentes')
  );

  const saida = execFileSync(
    process.execPath,
    [resolve(process.cwd(), 'scripts/verificar-novidades.mjs')],
    { encoding: 'utf8' }
  );
  assert.match(saida, /SIGAP Release Check.*OK — v4\.10\.0/);
});

test('Persistência do estado de leitura de novidades sobrevive a recarregamento e novo login sem reexibir versão confirmada', () => {
  const store = new Map<string, string>();
  const anterior = (globalThis as { localStorage?: Storage }).localStorage;

  (globalThis as { localStorage: Storage }).localStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  try {
    const uidAdmin = 'uid-admin-1';
    const uidBolsista = 'uid-bolsista-2';

    assert.equal(
      deveExibirAtualizacaoAutomatica({
        usuarioUid: uidAdmin,
        versaoAtual: VERSAO_ATUAL_SIGAP,
        versaoVistaUsuario: obterVersaoVistaLocal(uidAdmin),
      }),
      true
    );

    marcarAtualizacaoVistaLocal(VERSAO_ATUAL_SIGAP, uidAdmin);

    // Simula recarregamento / novo login do mesmo usuário: versão já confirmada não reabre
    assert.equal(obterVersaoVistaLocal(uidAdmin), VERSAO_ATUAL_SIGAP);
    assert.equal(
      deveExibirAtualizacaoAutomatica({
        usuarioUid: uidAdmin,
        versaoAtual: VERSAO_ATUAL_SIGAP,
        versaoVistaUsuario: obterVersaoVistaLocal(uidAdmin),
      }),
      false
    );

    // Novo usuário ainda vê a novidade atual até confirmar
    assert.equal(
      deveExibirAtualizacaoAutomatica({
        usuarioUid: uidBolsista,
        versaoAtual: VERSAO_ATUAL_SIGAP,
        versaoVistaUsuario: obterVersaoVistaLocal(uidBolsista),
      }),
      true
    );

    // Se uma versão futura (ex.: 4.11.0) for publicada, volta a exibir para quem já viu 4.10.0
    assert.equal(
      deveExibirAtualizacaoAutomatica({
        usuarioUid: uidAdmin,
        versaoAtual: '4.11.0',
        versaoVistaUsuario: obterVersaoVistaLocal(uidAdmin),
      }),
      true
    );
  } finally {
    if (anterior === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage: Storage }).localStorage = anterior;
    }
  }
});

test('TelaAtualizacoes e SobreSigap exibem versão 4.10.0 destacada, 3 atualizações recentes e linha do tempo expansível', () => {
  const htmlModal = renderToStaticMarkup(
    React.createElement(TelaAtualizacoes, {
      aoConcluir: () => undefined,
    })
  );

  assert.match(htmlModal, /O que há de novo no SIGAP/);
  assert.match(htmlModal, /Versão 4\.10\.0/);
  assert.match(htmlModal, /Edição segura de objetos cadastrados/);
  assert.match(
    htmlModal,
    /Confirmação obrigatória por senha e histórico permanente de alterações/
  );
  assert.match(
    htmlModal,
    /Aprimoramento do histórico de atualizações e regras permanentes/
  );
  assert.match(htmlModal, /Expandir detalhes das mudanças/);
  assert.match(
    htmlModal,
    new RegExp(`Ver versões anteriores \\(${HISTORICO_ATUALIZACOES.length - 1}\\)`)
  );

  const htmlSobre = renderToStaticMarkup(
    React.createElement(SobreSigap, {
      aoAbrirAtualizacoes: () => undefined,
    })
  );

  assert.match(htmlSobre, /Novidades \(v4\.10\.0\)/);
  assert.match(htmlSobre, /Versão atual/);
  assert.match(htmlSobre, /v4\.10\.0/);
  assert.match(htmlSobre, /Edição segura de objetos cadastrados/);
  assert.match(
    htmlSobre,
    new RegExp(`Ver todo o histórico \\(${HISTORICO_ATUALIZACOES.length} versões\\)`)
  );

  // Por padrão, SobreSigap exibe exatamente os 3 cartões de versões mais recentes antes da expansão
  const qtdCartoesIniciais = (htmlSobre.match(/class="sobre-versao-item/g) || []).length;
  assert.equal(qtdCartoesIniciais, 3);
});

