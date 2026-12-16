import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CASARAO_LINEART_ALTURA,
  CASARAO_LINEART_GRUPOS,
  CASARAO_LINEART_LARGURA,
  CASARAO_LINEART_VIEWBOX,
  CASARAO_PATHS,
  CASARAO_VIEWBOX,
  CasaraoLineArtGeometria,
  HorizonteFerroviarioRodape,
  PanoramicaFachadasCampus,
  ROTUNDA_LINEART_ALTURA,
  ROTUNDA_LINEART_GRUPOS,
  ROTUNDA_LINEART_LARGURA,
  ROTUNDA_LINEART_VIEWBOX,
  ROTUNDA_PATH,
  ROTUNDA_VIEWBOX,
  RotundaLineArtGeometria,
  SilhuetaCasaraoIFRN,
  SilhuetaRotundaIFRN,
} from '../components/FachadasCampus';
import {
  FILETE_TRICOLOR_SIGAP,
  PALETA_SIGAP,
  TIPOGRAFIA_SIGAP,
  TOKENS_POST_INSTAGRAM_SIGAP,
} from './identidadeVisual';
import {
  EMBLEMA_VIEWBOX,
  PALETA_EXPORTACAO_SIGAP,
  type VarianteLogoSigap,
  obterCamadasEmblemaEstaticoSigap,
  obterCamadasEmblemaSigap,
  obterPaletaEstaticaMarcaSigap,
  resolverVarianteLogoPorTema,
} from './marcaSigapVetores';

test('index.html e TIPOGRAFIA_SIGAP carregam Inter nos pesos 400, 500, 600 e 700 preservando demais famílias', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');

  assert.match(html, /Inter:wght@400;500;600;700/);
  assert.match(html, /Fraunces:ital,opsz,wght@1,9\.\.144,500/);
  assert.match(html, /JetBrains\+Mono:wght@500;600;700/);
  assert.match(html, /Manrope:wght@600;700;800/);
  assert.match(html, /Plus\+Jakarta\+Sans:wght@800/);

  assert.equal(TIPOGRAFIA_SIGAP.corpo.familia, 'Inter');
  assert.equal(TIPOGRAFIA_SIGAP.corpo.pesos, '400 · 500 · 600 · 700');
  assert.match(TIPOGRAFIA_SIGAP.googleFontsCssUrl, /Inter:wght@400;500;600;700/);
  assert.match(TIPOGRAFIA_SIGAP.googleFontsCssUrl, /JetBrains\+Mono:wght@500;600;700/);
  assert.match(TIPOGRAFIA_SIGAP.googleFontsCssUrl, /Manrope:wght@600;700;800/);
  assert.match(TIPOGRAFIA_SIGAP.googleFontsCssUrl, /Plus\+Jakarta\+Sans:wght@800/);
});

test('FILETE_TRICOLOR_SIGAP e TOKENS_POST_INSTAGRAM_SIGAP mantêm consistência oficial v4.0.0', () => {
  assert.equal(FILETE_TRICOLOR_SIGAP.length, 3);
  assert.deepEqual(
    FILETE_TRICOLOR_SIGAP.map((f) => ({ proporcao: f.proporcao, percentual: f.percentual, cor: f.cor })),
    [
      { proporcao: 0.78, percentual: '78%', cor: '#2E8B3C' },
      { proporcao: 0.12, percentual: '12%', cor: '#D9D3BD' },
      { proporcao: 0.1, percentual: '10%', cor: '#C52B40' },
    ]
  );

  const soma = FILETE_TRICOLOR_SIGAP.reduce((acc, item) => acc + item.proporcao, 0);
  assert.ok(Math.abs(soma - 1) < 1e-9);

  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.fileteTricolor, FILETE_TRICOLOR_SIGAP);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.fundo, '#EDF6EF');
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.borda, '#B4D7BC');
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.seloCodigo.claro.texto, '#174C36');
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.proporcaoPrincipal, 0.78);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.proporcaoAcento, 0.22);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corPrincipalPadrao, PALETA_SIGAP.verdeHistorico);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corPrincipalDevolvido, PALETA_SIGAP.verdeAcao);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.barraTopoCard.corAcento, PALETA_SIGAP.vermelhoInstitucional);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story.topoPx, 250);
  assert.equal(TOKENS_POST_INSTAGRAM_SIGAP.zonasSeguras.story.basePx, 350);
  assert.deepEqual(TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.quadrado, { largura: 1080, altura: 1080 });
  assert.deepEqual(TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.retrato, { largura: 1080, altura: 1350 });
  assert.deepEqual(TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.story, { largura: 1080, altura: 1920 });
  assert.deepEqual(TOKENS_POST_INSTAGRAM_SIGAP.dimensoes.paisagem, { largura: 1080, altura: 566 });
});

test('estruturas vetoriais puras das fachadas preservam grupos, atributos e marcação SVG fiel', () => {
  assert.equal(CASARAO_VIEWBOX, '0 0 178.68 66.74');
  assert.equal(CASARAO_PATHS.length, 13);
  assert.equal(ROTUNDA_VIEWBOX, '0 0 222.02 52.01');
  assert.ok(ROTUNDA_PATH.length > 500);

  assert.equal(CASARAO_LINEART_VIEWBOX, '0 0 180 68');
  assert.equal(CASARAO_LINEART_LARGURA, 180);
  assert.equal(CASARAO_LINEART_ALTURA, 68);
  assert.equal(CASARAO_LINEART_GRUPOS.length, 3);
  assert.deepEqual(
    CASARAO_LINEART_GRUPOS.map((g) => g.nivel),
    ['principal', 'secundario', 'detalhe']
  );

  assert.equal(ROTUNDA_LINEART_VIEWBOX, '0 0 224 54');
  assert.equal(ROTUNDA_LINEART_LARGURA, 224);
  assert.equal(ROTUNDA_LINEART_ALTURA, 54);
  assert.equal(ROTUNDA_LINEART_GRUPOS.length, 3);
  assert.deepEqual(
    ROTUNDA_LINEART_GRUPOS.map((g) => g.nivel),
    ['principal', 'secundario', 'detalhe']
  );

  const svgCasarao = renderToStaticMarkup(React.createElement(CasaraoLineArtGeometria));
  const svgRotunda = renderToStaticMarkup(React.createElement(RotundaLineArtGeometria));
  const svgSilhuetaC = renderToStaticMarkup(React.createElement(SilhuetaCasaraoIFRN));
  const svgSilhuetaR = renderToStaticMarkup(React.createElement(SilhuetaRotundaIFRN));
  const svgPanoramica = renderToStaticMarkup(React.createElement(PanoramicaFachadasCampus));
  const svgRodape = renderToStaticMarkup(React.createElement(HorizonteFerroviarioRodape));

  assert.ok(svgCasarao.includes('class="fachada-traco-principal"'));
  assert.ok(svgCasarao.includes('class="fachada-traco-secundario"'));
  assert.ok(svgCasarao.includes('class="fachada-traco-detalhe"'));
  assert.equal((svgCasarao.match(/<rect /g) || []).length, 24);
  assert.equal((svgCasarao.match(/<line /g) || []).length, 1);

  assert.ok(svgRotunda.includes('class="fachada-traco-principal"'));
  assert.ok(svgRotunda.includes('class="fachada-traco-secundario"'));
  assert.ok(svgRotunda.includes('class="fachada-traco-detalhe"'));
  assert.equal((svgRotunda.match(/<path /g) || []).length, 24);

  assert.ok(svgSilhuetaC.includes(`viewBox="${CASARAO_LINEART_VIEWBOX}"`));
  assert.ok(svgSilhuetaC.includes(svgCasarao));
  assert.ok(svgSilhuetaR.includes(`viewBox="${ROTUNDA_LINEART_VIEWBOX}"`));
  assert.ok(svgSilhuetaR.includes(svgRotunda));
  assert.ok(svgPanoramica.includes(svgCasarao) && svgPanoramica.includes(svgRotunda));
  assert.ok(svgRodape.includes(svgCasarao) && svgRodape.includes(svgRotunda));
});

test('marcaSigapVetores fornece paleta estática sólida sem variáveis CSS em todas as variantes', () => {
  assert.equal(EMBLEMA_VIEWBOX, '0 0 120 112');
  assert.equal(resolverVarianteLogoPorTema('claro'), 'padrao');
  assert.equal(resolverVarianteLogoPorTema('escuro'), 'clara');

  const variantes: VarianteLogoSigap[] = ['padrao', 'clara', 'mono-verde', 'branca', 'preta'];
  for (const variante of variantes) {
    const paleta = obterPaletaEstaticaMarcaSigap(variante);
    assert.deepEqual(paleta, PALETA_EXPORTACAO_SIGAP[variante]);
    for (const cor of Object.values(paleta)) {
      assert.ok(!cor.includes('var('), `Paleta estática (${variante}) não pode depender de var(): ${cor}`);
      assert.match(cor, /^#[0-9A-F]{6}$/i);
    }

    const camadasEstaticas = obterCamadasEmblemaEstaticoSigap(variante, false);
    const camadasPadrao = obterCamadasEmblemaSigap(variante, false, false);
    assert.deepEqual(camadasEstaticas, camadasPadrao);
    for (const camada of camadasEstaticas) {
      assert.ok(!camada.fill.includes('var('));
    }
  }
});
