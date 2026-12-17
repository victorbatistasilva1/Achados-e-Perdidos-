import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import vm from 'node:vm';
import { transformSync } from 'esbuild';

const RAIZ = process.cwd();
const CATEGORIAS_VALIDAS = new Set([
  'novo',
  'melhoria',
  'correcao',
  'seguranca',
  'acessibilidade',
  'desempenho',
]);
const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;
const DATA_ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const MINIMO_VERSOES_HISTORICAS = 35; // Garante preservação integral de todas as versões publicadas (1.1.0 até a atual)

function dataIsoValida(valor) {
  if (!DATA_ISO_RE.test(valor || '')) return false;
  const [ano, mes, dia] = valor.split('-').map(Number);
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    d.getUTCFullYear() === ano &&
    d.getUTCMonth() === mes - 1 &&
    d.getUTCDate() === dia
  );
}

function compararSemver(a, b) {
  const ma = SEMVER_RE.exec(a);
  const mb = SEMVER_RE.exec(b);
  if (!ma || !mb) return 0;
  for (let i = 1; i <= 3; i += 1) {
    const diff = Number(ma[i]) - Number(mb[i]);
    if (diff !== 0) return diff;
  }
  return 0;
}

function carregarAtualizacoes() {
  const caminho = resolve(RAIZ, 'src/config/atualizacoes.ts');
  if (!existsSync(caminho)) {
    throw new Error('Arquivo src/config/atualizacoes.ts não encontrado.');
  }
  const codigoTs = readFileSync(caminho, 'utf8');
  const { code } = transformSync(codigoTs, {
    loader: 'ts',
    format: 'cjs',
    target: 'node22',
  });
  const moduleObj = { exports: {} };
  const sandbox = {
    module: moduleObj,
    exports: moduleObj.exports,
    require: () => ({}),
  };
  vm.runInNewContext(code, sandbox, { filename: caminho });
  return moduleObj.exports;
}

function verificarGitAlteracoes() {
  if (!existsSync(resolve(RAIZ, '.git'))) {
    return null;
  }
  try {
    const saida = execSync('git status --porcelain', {
      cwd: RAIZ,
      encoding: 'utf8',
    }).trim();
    if (!saida) return null;

    const arquivos = saida
      .split('\n')
      .map((linha) => linha.slice(3).trim())
      .filter(Boolean);

    const alterouCodigo = arquivos.some(
      (f) =>
        (f.startsWith('src/') || f.startsWith('server/')) &&
        f !== 'src/config/atualizacoes.ts' &&
        !f.endsWith('.test.ts') &&
        !f.endsWith('.test.tsx')
    );

    const alterouHistorico =
      arquivos.includes('src/config/atualizacoes.ts') &&
      arquivos.includes('CHANGELOG.md');

    if (alterouCodigo && !alterouHistorico) {
      return (
        'Alterações em código detectadas no Git sem atualização simultânea de ' +
        'src/config/atualizacoes.ts e CHANGELOG.md.'
      );
    }
  } catch {
    // Ambiente sem git operacional
  }
  return null;
}

function executar() {
  const erros = [];

  const pkgPath = resolve(RAIZ, 'package.json');
  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
  const versaoPkg = String(pkg.version || '').trim();
  if (!SEMVER_RE.test(versaoPkg)) {
    erros.push(
      `Versão inválida em package.json: "${versaoPkg}". Esperado formato MAJOR.MINOR.PATCH.`
    );
  }

  const { HISTORICO_ATUALIZACOES, VERSAO_ATUAL_SIGAP } = carregarAtualizacoes();
  if (
    !Array.isArray(HISTORICO_ATUALIZACOES) ||
    HISTORICO_ATUALIZACOES.length === 0
  ) {
    erros.push('HISTORICO_ATUALIZACOES está vazio ou inválido.');
  } else {
    if (VERSAO_ATUAL_SIGAP !== versaoPkg) {
      erros.push(
        `Versão dessincronizada: VERSAO_ATUAL_SIGAP ("${VERSAO_ATUAL_SIGAP}") != package.json ("${versaoPkg}").`
      );
    }

    const maisRecente = HISTORICO_ATUALIZACOES[0];
    if (maisRecente?.versao !== versaoPkg) {
      erros.push(
        `Topo do histórico dessincronizado: HISTORICO_ATUALIZACOES[0].versao ("${maisRecente?.versao}") != package.json ("${versaoPkg}").`
      );
    }

    if (HISTORICO_ATUALIZACOES.length < MINIMO_VERSOES_HISTORICAS) {
      erros.push(
        `Histórico truncado: esperadas pelo menos ${MINIMO_VERSOES_HISTORICAS} versões preservadas, encontradas ${HISTORICO_ATUALIZACOES.length}.`
      );
    }

    const vistas = new Set();
    let versaoAnterior = null;

    for (const reg of HISTORICO_ATUALIZACOES) {
      if (!SEMVER_RE.test(reg.versao || '')) {
        erros.push(`Versão com formato inválido no histórico: "${reg.versao}".`);
        continue;
      }
      if (vistas.has(reg.versao)) {
        erros.push(`Versão duplicada no histórico: "${reg.versao}".`);
      }
      vistas.add(reg.versao);

      if (versaoAnterior && compararSemver(versaoAnterior, reg.versao) <= 0) {
        erros.push(
          `Ordem cronológica/SemVer inválida no histórico: "${versaoAnterior}" deveria ser maior que "${reg.versao}".`
        );
      }
      versaoAnterior = reg.versao;

      if (!dataIsoValida(reg.data || '')) {
        erros.push(
          `Data inválida na versão ${reg.versao}: "${reg.data}". Use uma data válida no formato AAAA-MM-DD.`
        );
      }
      if (!String(reg.titulo || '').trim()) {
        erros.push(`Título ausente na versão ${reg.versao}.`);
      }
      if (!String(reg.resumo || '').trim()) {
        erros.push(`Resumo ausente na versão ${reg.versao}.`);
      }
      if (!Array.isArray(reg.itens) || reg.itens.length === 0) {
        erros.push(`Nenhum item registrado na versão ${reg.versao}.`);
      } else {
        for (const item of reg.itens) {
          if (!CATEGORIAS_VALIDAS.has(item.tipo)) {
            erros.push(
              `Categoria inválida "${item.tipo}" na versão ${reg.versao}.`
            );
          }
          if (!String(item.titulo || '').trim()) {
            erros.push(`Item sem título na versão ${reg.versao}.`);
          }
          if (!String(item.descricao || '').trim()) {
            erros.push(
              `Item "${item.titulo}" sem descrição na versão ${reg.versao}.`
            );
          }
        }
      }
    }

    const changelogPath = resolve(RAIZ, 'CHANGELOG.md');
    if (!existsSync(changelogPath)) {
      erros.push('Arquivo CHANGELOG.md obrigatório não encontrado na raiz.');
    } else {
      const changelog = readFileSync(changelogPath, 'utf8');
      for (const reg of HISTORICO_ATUALIZACOES) {
        if (!changelog.includes(`[${reg.versao}]`)) {
          erros.push(
            `CHANGELOG.md está desatualizado: registro [${reg.versao}] não encontrado.`
          );
        }
      }
      if (maisRecente) {
        const cabecalhoEsperado = `[${maisRecente.versao}] — ${maisRecente.data}`;
        if (!changelog.includes(cabecalhoEsperado)) {
          erros.push(
            `CHANGELOG.md deve registrar a versão atual com a mesma data: "${cabecalhoEsperado}".`
          );
        }
      }
    }
  }

  const checklistPath = resolve(RAIZ, 'RELEASE_CHECKLIST.md');
  if (!existsSync(checklistPath)) {
    erros.push(
      'Documento obrigatório RELEASE_CHECKLIST.md não encontrado na raiz.'
    );
  } else {
    const checklist = readFileSync(checklistPath, 'utf8');
    for (const marcador of [
      'src/config/atualizacoes.ts',
      'CHANGELOG.md',
      'package.json',
      'verificar:release',
    ]) {
      if (!checklist.includes(marcador)) {
        erros.push(
          `RELEASE_CHECKLIST.md não referencia o item obrigatório "${marcador}".`
        );
      }
    }
  }

  const telaAtualizacoesPath = resolve(
    RAIZ,
    'src/components/TelaAtualizacoes.tsx'
  );
  const sobreSigapPath = resolve(RAIZ, 'src/components/SobreSigap.tsx');
  for (const arquivoUi of [telaAtualizacoesPath, sobreSigapPath]) {
    const conteudo = readFileSync(arquivoUi, 'utf8');
    for (const cat of CATEGORIAS_VALIDAS) {
      if (!conteudo.includes(cat)) {
        erros.push(
          `Interface ${arquivoUi} não contempla a categoria obrigatória "${cat}".`
        );
      }
    }
  }

  const erroGit = verificarGitAlteracoes();
  if (erroGit) {
    if (process.argv.includes('--strict-git')) {
      erros.push(erroGit);
    } else {
      console.warn(`[AVISO RELEASE] ${erroGit}`);
    }
  }

  if (erros.length > 0) {
    console.error(
      '\n[BLOQUEIO DE RELEASE SIGAP] Falha na verificação do histórico de novidades:\n'
    );
    for (const err of erros) {
      console.error(`  - ${err}`);
    }
    console.error(
      '\nAtualize src/config/atualizacoes.ts, package.json e CHANGELOG.md antes de prosseguir.\n'
    );
    process.exit(1);
  }

  console.log(
    `[SIGAP Release Check] OK — v${versaoPkg} sincronizada com ${HISTORICO_ATUALIZACOES.length} versões no histórico e CHANGELOG.md.`
  );
}

executar();
