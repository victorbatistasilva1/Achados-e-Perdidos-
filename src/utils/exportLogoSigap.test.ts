import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PATHS_ARCO_COMPLETO,
  PATHS_ARCO_SIMPLIFICADO,
  PATHS_TRILHOS_COMPLETO,
  PATHS_TRILHOS_SIMPLIFICADO,
  PATH_FACHADA_COMPLETA,
  PATH_FACHADA_SIMPLIFICADA,
  PATH_PINO_SIGAP,
  obterCamadasEmblemaSigap,
} from '../config/marcaSigapVetores';
import { PALETA_SIGAP } from '../config/identidadeVisual';
import {
  PRESETS_VERSOES_OFICIAIS,
  analisarPathSvg,
  arcoSvgParaCubicas,
  criarPacoteZip,
  gerarAiLogo,
  gerarEpsLogo,
  gerarPdfLogo,
  gerarSvgLogo,
  montarNomeArquivoLogo,
  resolverCorFundoExportacao,
} from './exportLogoSigap';

test('analisarPathSvg converte todos os comandos e arcos da fachada e pino sem NaN', () => {
  for (const pathD of [PATH_FACHADA_COMPLETA, PATH_PINO_SIGAP]) {
    const segmentos = analisarPathSvg(pathD);
    assert.ok(segmentos.length > 10);
    for (const seg of segmentos) {
      if (seg.tipo === 'M' || seg.tipo === 'L') {
        assert.ok(Number.isFinite(seg.x) && Number.isFinite(seg.y));
      } else if (seg.tipo === 'C') {
        assert.ok(
          Number.isFinite(seg.x1) &&
            Number.isFinite(seg.y1) &&
            Number.isFinite(seg.x2) &&
            Number.isFinite(seg.y2) &&
            Number.isFinite(seg.x) &&
            Number.isFinite(seg.y)
        );
      }
    }
  }
});

test('todas as camadas redesenhadas (coroa, arcada e trilhos completos e simplificados) convertem sem NaN', () => {
  const todosOsPaths = [
    PATH_FACHADA_SIMPLIFICADA,
    ...PATHS_ARCO_COMPLETO.map((p) => p.d),
    ...PATHS_ARCO_SIMPLIFICADO.map((p) => p.d),
    ...PATHS_TRILHOS_COMPLETO.map((p) => p.d),
    ...PATHS_TRILHOS_SIMPLIFICADO.map((p) => p.d),
  ];

  for (const d of todosOsPaths) {
    const segmentos = analisarPathSvg(d);
    assert.ok(segmentos.length >= 4);
    for (const seg of segmentos) {
      if (seg.tipo === 'M' || seg.tipo === 'L') {
        assert.ok(Number.isFinite(seg.x) && Number.isFinite(seg.y));
      } else if (seg.tipo === 'C') {
        assert.ok(
          Number.isFinite(seg.x1) &&
            Number.isFinite(seg.y1) &&
            Number.isFinite(seg.x2) &&
            Number.isFinite(seg.y2) &&
            Number.isFinite(seg.x) &&
            Number.isFinite(seg.y)
        );
      }
    }
  }

  assert.equal(PATHS_ARCO_COMPLETO.length, 4);
  assert.equal(PATHS_ARCO_SIMPLIFICADO.length, 2);
});

test('arcoSvgParaCubicas converge exatamente para o ponto final do arco', () => {
  const curvas = arcoSvgParaCubicas(15.24, 59.3, 45, 45, 0, 0, 1, 19.9, 43.57);
  assert.ok(curvas.length >= 1);
  const ultima = curvas[curvas.length - 1];
  assert.ok(Math.abs(ultima.x - 19.9) < 1e-6);
  assert.ok(Math.abs(ultima.y - 43.57) < 1e-6);
});

test('gerarSvgLogo gera SVG autônomo válido para todas as 8 versões oficiais', () => {
  for (const preset of PRESETS_VERSOES_OFICIAIS) {
    const svg = gerarSvgLogo(preset.opcoes);
    assert.ok(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"'));
    assert.ok(svg.includes('</svg>'));
    assert.ok(svg.includes('fill-rule="evenodd"'));
    if (preset.opcoes.modo === 'completo' || preset.opcoes.modo === 'vertical') {
      assert.ok(svg.includes('>SIGAP</text>'));
    }
    if (preset.opcoes.modo === 'app-icone') {
      assert.ok(svg.includes('<rect '));
    }
    for (const legado of ['#075234', '#087B49', '#085233', '#C81E2B', '#A65D45']) {
      assert.ok(!svg.toUpperCase().includes(legado), `SVG não deve conter cor legada ${legado}`);
    }
  }

  const svgPadrao = gerarSvgLogo({ modo: 'emblema', variante: 'padrao' });
  assert.ok(svgPadrao.includes(PALETA_SIGAP.verdeHistorico));
  assert.ok(svgPadrao.includes(PALETA_SIGAP.vermelhoInstitucional));

  const svgMono = gerarSvgLogo({ modo: 'emblema', variante: 'mono-verde' });
  assert.ok(svgMono.includes(PALETA_SIGAP.verdeHistorico));
});

test('gerarEpsLogo gera EPS PostScript Level 2 com BoundingBox, eofill e EOF', () => {
  const eps = gerarEpsLogo({ modo: 'completo', variante: 'padrao' });
  assert.ok(eps.startsWith('%!PS-Adobe-3.0 EPSF-3.0'));
  assert.ok(eps.includes('%%BoundingBox: 0 0 528 156'));
  assert.ok(eps.includes('eofill'));
  assert.ok(eps.includes('curveto'));
  assert.ok(eps.includes('(SIGAP) show'));
  assert.ok(eps.trimEnd().endsWith('%%EOF'));
});

test('gerarPdfLogo e gerarAiLogo produzem arquivos vetoriais válidos iniciados por %PDF-', async () => {
  const pdfBlob = gerarPdfLogo({ modo: 'completo', variante: 'padrao' });
  assert.equal(pdfBlob.type, 'application/pdf');
  const pdfBytes = new Uint8Array(await pdfBlob.arrayBuffer());
  const pdfText = new TextDecoder().decode(pdfBytes);
  assert.ok(pdfText.startsWith('%PDF-'));
  assert.ok(pdfText.includes('f*'));
  assert.ok(pdfText.includes('SIGAP'));

  const aiBlob = gerarAiLogo({ modo: 'emblema', variante: 'mono-verde' });
  assert.equal(aiBlob.type, 'application/illustrator');
  const aiText = new TextDecoder().decode(new Uint8Array(await aiBlob.arrayBuffer()));
  assert.ok(aiText.startsWith('%PDF-'));
  assert.ok(aiText.includes('Adobe Illustrator Compatible Vector'));
});

test('resolverCorFundoExportacao protege visibilidade da variante branca em JPG e PDF', () => {
  assert.equal(
    resolverCorFundoExportacao({ modo: 'vertical', variante: 'branca' }, 'png'),
    null
  );
  assert.equal(
    resolverCorFundoExportacao({ modo: 'vertical', variante: 'branca' }, 'jpg'),
    PALETA_SIGAP.verdeProfundo
  );
  assert.equal(
    resolverCorFundoExportacao({ modo: 'vertical', variante: 'branca' }, 'pdf'),
    PALETA_SIGAP.verdeProfundo
  );
  assert.equal(
    resolverCorFundoExportacao(
      { modo: 'vertical', variante: 'branca', fundo: 'transparente' },
      'pdf'
    ),
    null
  );
});

test('criarPacoteZip gera arquivo PKZIP íntegro com assinaturas locais e centrais', async () => {
  const encoder = new TextEncoder();
  const blob = criarPacoteZip([
    { caminho: 'teste/sigap.svg', dados: encoder.encode('<svg />') },
    { caminho: 'teste/leia-me.txt', dados: encoder.encode('SIGAP IFRN') },
  ]);
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  assert.equal(view.getUint32(0, true), 0x04034b50);
  assert.equal(view.getUint32(bytes.length - 22, true), 0x06054b50);
  assert.equal(view.getUint16(bytes.length - 12, true), 2);
});

test('obterCamadasEmblemaSigap inclui detalhe vermelho apenas em padrão/clara não simplificadas', () => {
  const padrao = obterCamadasEmblemaSigap('padrao', false, false);
  const simplificada = obterCamadasEmblemaSigap('padrao', true, false);
  const mono = obterCamadasEmblemaSigap('mono-verde', false, false);

  assert.ok(padrao.some((c) => c.kind === 'circle'));
  assert.ok(!simplificada.some((c) => c.kind === 'circle'));
  assert.ok(!mono.some((c) => c.kind === 'circle'));
  assert.equal(
    montarNomeArquivoLogo({ modo: 'emblema', variante: 'padrao', simplificado: true }, 'eps'),
    'sigap-logo-emblema-padrao-simplificada.eps'
  );
});
