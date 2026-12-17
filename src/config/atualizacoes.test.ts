import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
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
    HISTORICO_ATUALIZACOES.length >= 37,
    'Histórico completo deve preservar todas as versões publicadas (1.1.0 até a atual)'
  );

  const versoesVistas = new Set<string>();
  for (let i = 0; i < HISTORICO_ATUALIZACOES.length; i += 1) {
    const reg = HISTORICO_ATUALIZACOES[i];
    assert.match(reg.versao, SEMVER_RE, `SemVer inválido: ${reg.versao}`);
    assert.ok(
      !versoesVistas.has(reg.versao),
      `Versão duplicada: ${reg.versao}`
    );
    versoesVistas.add(reg.versao);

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

  assert.ok(versoesVistas.has('4.6.0'));
  assert.ok(versoesVistas.has('4.5.0'));
  assert.ok(versoesVistas.has('4.4.0'));
  assert.ok(versoesVistas.has('4.3.0'));
  assert.ok(versoesVistas.has('4.2.0'));
  assert.ok(versoesVistas.has('4.0.0'));
  assert.ok(versoesVistas.has('1.1.0'));
});

test('Documentação obrigatória (CHANGELOG.md e RELEASE_CHECKLIST.md) e interfaces de novidades estão sincronizadas', () => {
  const changelogPath = resolve(process.cwd(), 'CHANGELOG.md');
  const checklistPath = resolve(process.cwd(), 'RELEASE_CHECKLIST.md');

  assert.equal(existsSync(changelogPath), true);
  assert.equal(existsSync(checklistPath), true);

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

  const checklist = readFileSync(checklistPath, 'utf8');
  for (const trechoObrigatorio of [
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
