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
  LOGO_INSTAGRAM_SIGAP_CONFIG,
  PALETA_SIGAP,
  TIPOGRAFIA_SIGAP,
  TOKENS_POST_INSTAGRAM_SIGAP,
} from './identidadeVisual';
import { LogoSigap } from '../components/LogoSigap';
import {
  EMBLEMA_VIEWBOX,
  PALETA_EXPORTACAO_SIGAP,
  type VarianteLogoSigap,
  obterCamadasEmblemaEstaticoSigap,
  obterCamadasEmblemaSigap,
  obterPaletaEstaticaMarcaSigap,
  resolverVarianteLogoPorTema,
} from './marcaSigapVetores';

test('fontes auto-hospedadas via @fontsource carregam pesos oficiais sem depender do Google Fonts', () => {
  const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
  const mainTsx = readFileSync(resolve(process.cwd(), 'src/main.tsx'), 'utf8');

  assert.equal(/fonts\.googleapis\.com|fonts\.gstatic\.com/.test(html), false);

  for (const peso of ['400', '500', '600', '700']) {
    assert.ok(mainTsx.includes(`@fontsource/inter/${peso}.css`));
  }
  for (const peso of ['600', '700', '800']) {
    assert.ok(mainTsx.includes(`@fontsource/manrope/${peso}.css`));
  }
  assert.ok(mainTsx.includes('@fontsource/plus-jakarta-sans/800.css'));
  assert.ok(mainTsx.includes('@fontsource/jetbrains-mono/500.css'));
  assert.ok(mainTsx.includes('@fontsource/jetbrains-mono/600.css'));
  assert.ok(mainTsx.includes('@fontsource/fraunces/500-italic.css'));

  assert.equal(TIPOGRAFIA_SIGAP.corpo.familia, 'Inter');
  assert.equal(TIPOGRAFIA_SIGAP.corpo.pesos, '400 · 500 · 600 · 700');
  assert.equal(TIPOGRAFIA_SIGAP.titulo.familia, 'Manrope');
  assert.equal(TIPOGRAFIA_SIGAP.titulo.pesos, '600 · 700 · 800');
  assert.equal(TIPOGRAFIA_SIGAP.marca.familia, 'Plus Jakarta Sans');
  assert.equal(TIPOGRAFIA_SIGAP.marca.pesos, '800');
  assert.equal(TIPOGRAFIA_SIGAP.mono.familia, 'JetBrains Mono');
  assert.equal(TIPOGRAFIA_SIGAP.mono.pesos, '500 · 600');
  assert.equal(TIPOGRAFIA_SIGAP.editorial.familia, 'Fraunces');
  assert.equal(TIPOGRAFIA_SIGAP.editorial.pesos, '500 Italic');
  assert.equal(TIPOGRAFIA_SIGAP.hospedagem, 'local (@fontsource)');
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

test('LOGO_INSTAGRAM_SIGAP_CONFIG e LogoSigap modo logo-instagram preservam geometria 1080×1080 sem textos nem guias técnicas', () => {
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.identificador, 'logo-instagram');
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.nomeApresentacao, 'Versão para perfil de Instagram');
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx, 1080);
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.proporcao, '1:1');
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.diametroAreaSeguraRatio, 0.8);
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.diametroAreaSeguraPx, 864);
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.raioAreaSeguraPx, 432);
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal, PALETA_SIGAP.verdeProfundo);
  assert.equal(LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro, PALETA_SIGAP.branco);

  const htmlPrincipal = renderToStaticMarkup(
    React.createElement(LogoSigap, { modo: 'logo-instagram', variante: 'clara' })
  );
  assert.ok(htmlPrincipal.includes('viewBox="0 0 1080 1080"'));
  assert.ok(htmlPrincipal.includes(`<rect width="1080" height="1080" fill="${PALETA_SIGAP.verdeProfundo}"`));
  assert.ok(!htmlPrincipal.includes('logo-sigap-textos'));
  assert.ok(!htmlPrincipal.includes('stroke-dasharray'));
  assert.ok(!htmlPrincipal.includes('var('));

  const htmlContraste = renderToStaticMarkup(
    React.createElement(LogoSigap, { modo: 'logo-instagram', variante: 'padrao' })
  );
  assert.ok(htmlContraste.includes(`<rect width="1080" height="1080" fill="${PALETA_SIGAP.branco}"`));
  assert.ok(!htmlContraste.includes('var('));
});
