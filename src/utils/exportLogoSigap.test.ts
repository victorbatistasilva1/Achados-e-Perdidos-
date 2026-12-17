import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PranchaMarcaSigap } from '../components/PranchaMarcaSigap';
import { LOGO_INSTAGRAM_SIGAP_CONFIG, PALETA_SIGAP } from '../config/identidadeVisual';
import {
  type ModoLogoSigap,
  PATHS_ARCO_COMPLETO,
  PATHS_ARCO_SIMPLIFICADO,
  PATHS_TRILHOS_COMPLETO,
  PATHS_TRILHOS_SIMPLIFICADO,
  PATH_FACHADA_COMPLETA,
  PATH_FACHADA_SIMPLIFICADA,
  PATH_PINO_SIGAP,
  type VarianteLogoSigap,
  obterCamadasEmblemaSigap,
} from '../config/marcaSigapVetores';
import {
  EXTRAS_KIT_COMPLETO,
  type FundoExportacaoLogo,
  type OpcoesExportacaoLogo,
  PRESETS_VERSOES_OFICIAIS,
  analisarPathSvg,
  arcoSvgParaCubicas,
  criarPacoteZip,
  gerarAiLogo,
  gerarEpsLogo,
  gerarPdfLogo,
  gerarSvgLogo,
  montarNomeArquivoLogo,
  obterPreviaEstudioLogo,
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

test('variante logo-instagram mantém todos os vértices dentro da área segura circular de 80% (r=432px) e exporta SVG puro 1080×1080', () => {
  assert.equal(PRESETS_VERSOES_OFICIAIS.length, 8);
  assert.ok(EXTRAS_KIT_COMPLETO.some((p) => p.id === '14-logo-instagram'));
  assert.ok(EXTRAS_KIT_COMPLETO.some((p) => p.id === '15-logo-instagram-contraste'));

  const { dimensaoPx, raioAreaSeguraPx, escalaEmblema, emblemaOffsetX, emblemaOffsetY } =
    LOGO_INSTAGRAM_SIGAP_CONFIG;
  const cx = dimensaoPx / 2;
  const cy = dimensaoPx / 2;

  const camadas = obterCamadasEmblemaSigap('clara', false, false);
  let maxRaio = 0;
  for (const camada of camadas) {
    if (camada.kind === 'path') {
      const segs = analisarPathSvg(camada.d);
      for (const seg of segs) {
        if (seg.tipo === 'M' || seg.tipo === 'L' || seg.tipo === 'C') {
          const px = emblemaOffsetX + seg.x * escalaEmblema;
          const py = emblemaOffsetY + seg.y * escalaEmblema;
          maxRaio = Math.max(maxRaio, Math.hypot(px - cx, py - cy));
        }
      }
    } else {
      const px = emblemaOffsetX + camada.cx * escalaEmblema;
      const py = emblemaOffsetY + camada.cy * escalaEmblema;
      maxRaio = Math.max(maxRaio, Math.hypot(px - cx, py - cy) + camada.r * escalaEmblema);
    }
  }
  assert.ok(
    maxRaio < raioAreaSeguraPx,
    `Raio máximo do emblema (${maxRaio.toFixed(2)} px) deve ficar dentro da área segura (${raioAreaSeguraPx} px)`
  );

  const svgPrincipal = gerarSvgLogo({ modo: 'logo-instagram', variante: 'clara' });
  assert.ok(svgPrincipal.includes('width="1080" height="1080" viewBox="0 0 1080 1080"'));
  assert.ok(svgPrincipal.includes(`<rect width="1080" height="1080" fill="${PALETA_SIGAP.verdeProfundo}" />`));
  assert.ok(!svgPrincipal.includes('<text '));
  assert.ok(!svgPrincipal.includes('stroke-dasharray'));
  assert.ok(!svgPrincipal.includes('stroke='));

  const svgContraste = gerarSvgLogo({ modo: 'logo-instagram', variante: 'padrao' });
  assert.ok(svgContraste.includes(`<rect width="1080" height="1080" fill="${PALETA_SIGAP.branco}" />`));
  assert.ok(!svgContraste.includes('<text '));

  assert.equal(
    resolverCorFundoExportacao({ modo: 'logo-instagram', variante: 'clara' }, 'png'),
    PALETA_SIGAP.verdeProfundo
  );
  assert.equal(
    resolverCorFundoExportacao({ modo: 'logo-instagram', variante: 'padrao' }, 'png'),
    PALETA_SIGAP.branco
  );
  assert.equal(
    resolverCorFundoExportacao(
      { modo: 'logo-instagram', variante: 'clara', fundo: 'transparente' },
      'svg'
    ),
    null
  );
  assert.equal(
    resolverCorFundoExportacao(
      { modo: 'logo-instagram', variante: 'clara', fundo: 'transparente' },
      'jpg'
    ),
    PALETA_SIGAP.verdeProfundo
  );

  assert.equal(
    montarNomeArquivoLogo({ modo: 'logo-instagram', variante: 'clara' }, 'png'),
    'sigap-logo-instagram-clara.png'
  );
  assert.equal(
    montarNomeArquivoLogo({ modo: 'logo-instagram', variante: 'padrao' }, 'svg'),
    'sigap-logo-instagram-padrao.svg'
  );
});

test('obterPreviaEstudioLogo garante proporções reais e 100% de fidelidade com SVG, EPS, PDF e AI em todas as 7 composições × 5 variantes × 3 fundos', async () => {
  const composicoes: Array<{
    id: string;
    modo: ModoLogoSigap;
    simplificado: boolean;
    divisorVertical: boolean;
    largura: number;
    altura: number;
    orientacao: 'horizontal' | 'quadrada' | 'vertical';
  }> = [
    {
      id: 'completo',
      modo: 'completo',
      simplificado: false,
      divisorVertical: false,
      largura: 528,
      altura: 156,
      orientacao: 'horizontal',
    },
    {
      id: 'horizontal',
      modo: 'horizontal',
      simplificado: false,
      divisorVertical: true,
      largura: 404,
      altura: 136,
      orientacao: 'horizontal',
    },
    {
      id: 'vertical',
      modo: 'vertical',
      simplificado: false,
      divisorVertical: false,
      largura: 256,
      altura: 292,
      orientacao: 'vertical',
    },
    {
      id: 'emblema',
      modo: 'emblema',
      simplificado: false,
      divisorVertical: false,
      largura: 152,
      altura: 152,
      orientacao: 'quadrada',
    },
    {
      id: 'app-icone',
      modo: 'app-icone',
      simplificado: false,
      divisorVertical: false,
      largura: 152,
      altura: 152,
      orientacao: 'quadrada',
    },
    {
      id: 'logo-instagram',
      modo: 'logo-instagram',
      simplificado: false,
      divisorVertical: false,
      largura: 1080,
      altura: 1080,
      orientacao: 'quadrada',
    },
    {
      id: 'simplificado',
      modo: 'emblema',
      simplificado: true,
      divisorVertical: false,
      largura: 152,
      altura: 152,
      orientacao: 'quadrada',
    },
  ];

  const variantes: VarianteLogoSigap[] = ['padrao', 'clara', 'mono-verde', 'branca', 'preta'];
  const fundos: FundoExportacaoLogo[] = ['auto', 'transparente', 'aplicado'];

  for (const comp of composicoes) {
    for (const variante of variantes) {
      for (const fundo of fundos) {
        const opcoes: OpcoesExportacaoLogo = {
          modo: comp.modo,
          variante,
          simplificado: comp.simplificado,
          divisorVertical: comp.divisorVertical,
          fundo,
        };

        const previa = obterPreviaEstudioLogo(opcoes);
        assert.equal(previa.largura, comp.largura, `${comp.id}/${variante}/${fundo} largura`);
        assert.equal(previa.altura, comp.altura, `${comp.id}/${variante}/${fundo} altura`);
        assert.equal(previa.orientacao, comp.orientacao);

        if (comp.orientacao === 'quadrada') {
          assert.equal(previa.largura, previa.altura);
        } else if (comp.orientacao === 'vertical') {
          assert.ok(previa.altura > previa.largura, 'Vertical deve ter altura > largura');
        } else {
          assert.ok(previa.largura > previa.altura, 'Horizontal deve ter largura > altura');
        }

        if (comp.modo === 'logo-instagram') {
          assert.ok(previa.areaSeguraInstagram !== null);
          assert.equal(previa.areaSeguraInstagram.raioSegura, 432);
        } else {
          assert.equal(previa.areaSeguraInstagram, null);
        }

        const svg = gerarSvgLogo(opcoes);
        assert.ok(
          svg.includes(`width="${comp.largura}" height="${comp.altura}" viewBox="0 0 ${comp.largura} ${comp.altura}"`),
          `SVG viewBox divergente em ${comp.id}/${variante}/${fundo}`
        );
        assert.ok(
          svg.includes(
            `transform="translate(${previa.geometria.emblemaX.toFixed(2)} ${previa.geometria.emblemaY.toFixed(2)}) scale(${previa.geometria.emblemaEscala})"`
          ),
          `Transformação do emblema divergente entre prévia e SVG em ${comp.id}`
        );
        assert.ok(
          !svg.includes('stroke-dasharray'),
          `Exportação SVG jamais pode incluir guia tracejada (${comp.id})`
        );

        if (previa.fundoSvg) {
          assert.ok(
            svg.includes(`<rect width="${comp.largura}" height="${comp.altura}" fill="${previa.fundoSvg}" />`),
            `Fundo SVG divergente em ${comp.id}/${variante}/${fundo}`
          );
        } else {
          assert.ok(
            !svg.includes(`<rect width="${comp.largura}" height="${comp.altura}"`),
            `SVG transparente não deve receber retângulo de fundo (${comp.id}/${variante}/${fundo})`
          );
        }

        const eps = gerarEpsLogo(opcoes);
        assert.ok(eps.includes(`%%BoundingBox: 0 0 ${comp.largura} ${comp.altura}`));
        assert.ok(!eps.includes('setdash'), 'EPS jamais pode exportar guia tracejada');

        const pdfText = new TextDecoder().decode(
          new Uint8Array(await gerarPdfLogo(opcoes).arrayBuffer())
        );
        assert.ok(pdfText.startsWith('%PDF-'));
        const mediaBox = pdfText.match(/\/MediaBox \[0 0 (\d+(?:\.\d*)?) (\d+(?:\.\d*)?)\]/);
        assert.ok(mediaBox, `PDF MediaBox ausente em ${comp.id}/${variante}/${fundo}`);
        assert.equal(Number(mediaBox[1]), comp.largura);
        assert.equal(Number(mediaBox[2]), comp.altura);

        const aiText = new TextDecoder().decode(
          new Uint8Array(await gerarAiLogo(opcoes).arrayBuffer())
        );
        assert.ok(aiText.startsWith('%PDF-'));
        const aiMediaBox = aiText.match(/\/MediaBox \[0 0 (\d+(?:\.\d*)?) (\d+(?:\.\d*)?)\]/);
        assert.ok(aiMediaBox, `AI MediaBox ausente em ${comp.id}/${variante}/${fundo}`);
        assert.equal(Number(aiMediaBox[1]), comp.largura);
        assert.equal(Number(aiMediaBox[2]), comp.altura);
      }
    }
  }
});

test('Central de Downloads renderiza apenas uma prancheta única sem símbolo duplicado e com CSS responsivo', () => {
  const html = renderToStaticMarkup(
    React.createElement(PranchaMarcaSigap, { ocultarCapituloPatrimonio: true })
  );

  const qtdPranchetas = (html.match(/data-testid="estudio-prancheta"/g) ?? []).length;
  const qtdSvgsEstudio = (html.match(/class="prancha-estudio-svg"/g) ?? []).length;
  assert.equal(qtdPranchetas, 1, 'Pré-visualização deve exibir exatamente 1 prancheta');
  assert.equal(qtdSvgsEstudio, 1, 'Pré-visualização deve renderizar exatamente 1 SVG principal');
  assert.ok(!html.includes('manual-instagram-estudio-par'));
  assert.ok(!html.includes('manual-instagram-estudio-circulo'));
  assert.ok(html.includes('Perfil Instagram (1080×1080)'));
  assert.ok(html.includes('Simplificada (micro)'));

  const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
  assert.ok(!css.includes('.manual-instagram-estudio-par'));
  assert.ok(!css.includes('.manual-instagram-estudio-circulo'));
  assert.ok(css.includes('.prancha-prancheta-horizontal'));
  assert.ok(css.includes('.prancha-prancheta-vertical'));
  assert.ok(css.includes('.prancha-prancheta-quadrada'));
  assert.ok(css.includes('.prancha-prancheta-instagram'));
});

