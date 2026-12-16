import assert from 'node:assert/strict';
import test from 'node:test';
import type { FormatoArteInstagram, SlidePostInstagram } from '../types/sigap';
import {
  ORDEM_FORMATOS_INSTAGRAM,
  estimarLarguraTextoSemCanvas,
  resolverLayoutInstagram,
  verificarFitArteInstagram,
  verificarFitTodosFormatosInstagram,
} from './instagramArtGenerator';

function criarSlide(parcial: Partial<SlidePostInstagram> = {}): SlidePostInstagram {
  return {
    itemId: 'item-teste',
    codigo: 'SIG-0003',
    nome: 'Calculadora',
    descricao: 'Calculadora científica Casio fx-82MS com capa deslizante preta.',
    local: 'Biblioteca Central',
    turno: 'Matutino',
    dataAchado: '2026-12-10',
    documentoPessoal: false,
    ...parcial,
  };
}

const NOME_66_CHARS =
  'Garrafa térmica azul com adesivo de coqueiro e tampa preta de inox';

const DESCRICAO_LONGA =
  'Objeto encontrado próximo ao bebedouro do pátio central, com etiqueta escolar desgastada, tampa rosqueável preta e pequenas marcas de uso na base metálica.';

const FOTO_TESTE = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';
const LOGO_DIM = { largura: 970, altura: 255 };

const CENARIOS: { rotulo: string; slide: SlidePostInstagram }[] = [
  {
    rotulo: 'Nome curto sem foto',
    slide: criarSlide({ nome: 'Calculadora', fotoUrl: undefined }),
  },
  {
    rotulo: 'Nome curto com foto',
    slide: criarSlide({ nome: 'Calculadora', fotoUrl: FOTO_TESTE }),
  },
  {
    rotulo: 'Nome longo (66 chars) e descrição longa sem foto',
    slide: criarSlide({
      nome: NOME_66_CHARS,
      descricao: DESCRICAO_LONGA,
      fotoUrl: undefined,
    }),
  },
  {
    rotulo: 'Nome longo (66 chars) e descrição longa com foto',
    slide: criarSlide({
      nome: NOME_66_CHARS,
      descricao: DESCRICAO_LONGA,
      fotoUrl: FOTO_TESTE,
    }),
  },
];

for (const cenario of CENARIOS) {
  test(`Layout Instagram sem sobreposição em todos os 4 formatos: ${cenario.rotulo}`, () => {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const temFoto = Boolean(cenario.slide.fotoUrl && !cenario.slide.documentoPessoal);
      const layout = resolverLayoutInstagram({
        medirTexto: estimarLarguraTextoSemCanvas,
        slide: cenario.slide,
        formato,
        temFoto,
        logoCampusDimensoes: LOGO_DIM,
      });

      assert.equal(
        layout.cabe,
        true,
        `[${cenario.rotulo} · ${formato}] Esperado caber na área útil (cardNeededH=${layout.cardNeededH}, cardMaxH=${layout.cardMaxH})`
      );

      // Requisito A: espaçamento mínimo de 14px na escala 540px (= 28px na escala 1080px)
      assert.ok(
        layout.midTop - layout.cabBottomY >= 28,
        `[${cenario.rotulo} · ${formato}] Gap cabeçalho→miolo deve ser >= 28px`
      );
      assert.ok(
        layout.rodTopY - layout.midBottom >= 28,
        `[${cenario.rotulo} · ${formato}] Gap miolo→rodapé deve ser >= 28px`
      );
      assert.ok(
        layout.seloH + layout.gapSeloCard + layout.cardNeededH <= layout.midH,
        `[${cenario.rotulo} · ${formato}] Selo + cartão não podem ultrapassar o miolo`
      );

      // Requisito B: fonte mínima do título >= 20px na escala 540px (>= 40px @1080px)
      assert.ok(
        layout.tituloFont >= 40,
        `[${cenario.rotulo} · ${formato}] Fonte do título (${layout.tituloFont}) abaixo do mínimo 40`
      );

      // Requisito C: cabeçalho completo (sem cortes/reticências), fonte >= 11px (@540px = 22px @1080px) e logo <= 28%
      assert.equal(layout.linhasSubtitulo[0], 'Achados & Perdidos');
      const subCampus = layout.linhasSubtitulo.slice(1).join(' ');
      assert.equal(subCampus, 'IFRN Campus Natal – Centro Histórico');
      assert.equal(subCampus.includes('…'), false);
      assert.ok(layout.subFontSize >= 22);
      assert.ok(layout.cabLogoW <= Math.floor(layout.areaW * 0.28));
    }
  });
}

test('Ajuste progressivo (fit-to-box) aplica redução de fonte, compactação, clamp3 e ocultação de descrição antes de aprovar', () => {
  const slideExtremo = criarSlide({
    nome: `${NOME_66_CHARS} com corrente metálica azul e capa protetora emborrachada reforçada`,
    descricao: DESCRICAO_LONGA,
    fotoUrl: undefined,
  });

  const layoutQuad = resolverLayoutInstagram({
    medirTexto: estimarLarguraTextoSemCanvas,
    slide: slideExtremo,
    formato: 'quadrado',
    temFoto: false,
    logoCampusDimensoes: LOGO_DIM,
  });

  assert.equal(layoutQuad.cabe, true);
  assert.ok(layoutQuad.tituloFont >= 40);

  const resumoFit = verificarFitTodosFormatosInstagram(slideExtremo);
  assert.equal(resumoFit.valido, true);
  assert.deepEqual(resumoFit.formatosComTransbordo, []);
});

test('Detecta transbordo residual quando conteúdo excede fisicamente a área útil e libera ao encurtar nome', () => {
  const localExtenso =
    'Auditório Pedro Silveira e Sá Leitão no Prédio Histórico das Rocas próximo ao pátio ferroviário, biblioteca central, cantina estudantil, bloco de laboratórios de informática e secretaria acadêmica sala D3 do campus Natal Centro Histórico';

  const slideIncompativel = criarSlide({
    nome: `${NOME_66_CHARS} extra longo com capa protetora`,
    local: localExtenso,
    turno: 'Vespertino',
    fotoUrl: FOTO_TESTE,
  });

  const resPaisagem = verificarFitArteInstagram({
    slide: slideIncompativel,
    formato: 'paisagem' as FormatoArteInstagram,
  });
  assert.equal(resPaisagem.transbordou, true);

  const resTodos = verificarFitTodosFormatosInstagram(slideIncompativel);
  assert.equal(resTodos.valido, false);
  assert.ok(resTodos.formatosComTransbordo.includes('paisagem'));

  // Encurtando o nome do objeto, o mesmo item passa a caber sem transbordo
  const slideEncurtado = criarSlide({
    nome: 'Garrafa',
    local: localExtenso,
    turno: 'Vespertino',
    fotoUrl: FOTO_TESTE,
  });
  assert.equal(
    verificarFitArteInstagram({ slide: slideEncurtado, formato: 'paisagem' }).transbordou,
    false
  );
});
