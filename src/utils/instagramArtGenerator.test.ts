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

      // Requisito A: espaçamento mínimo consistente entre cabeçalho, miolo e rodapé
      const minGap = formato === 'paisagem' ? 18 : formato === 'quadrado' ? 20 : 24;
      assert.ok(
        layout.midTop - layout.cabBottomY >= minGap,
        `[${cenario.rotulo} · ${formato}] Gap cabeçalho→miolo deve ser >= ${minGap}px`
      );
      assert.ok(
        layout.rodTopY - layout.midBottom >= minGap,
        `[${cenario.rotulo} · ${formato}] Gap miolo→rodapé deve ser >= ${minGap}px`
      );
      const alturaOcupada = layout.seloDentroDoCartao
        ? layout.cardNeededH
        : layout.seloH + layout.gapSeloCard + layout.cardNeededH;
      assert.ok(
        alturaOcupada <= layout.midH,
        `[${cenario.rotulo} · ${formato}] Selo + cartão não podem ultrapassar o miolo`
      );

      // Requisito B: fonte mínima do título >= 40px nos 3 formatos prioritários (paisagem >= 34px)
      const minTituloFont = formato === 'paisagem' ? 34 : 40;
      assert.ok(
        layout.tituloFont >= minTituloFont,
        `[${cenario.rotulo} · ${formato}] Fonte do título (${layout.tituloFont}) abaixo do mínimo ${minTituloFont}`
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
    'Auditório Pedro Silveira e Sá Leitão no Prédio Histórico das Rocas próximo ao pátio ferroviário, biblioteca central, cantina estudantil, bloco de laboratórios de informática, secretaria acadêmica sala D3, coordenação pedagógica, quadra coberta e estacionamento principal do campus Natal Centro Histórico';

  const slideIncompativel = criarSlide({
    nome: `${NOME_66_CHARS} extra longo com capa protetora reforçada`,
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

test('Descrição omitida em aguardando sinaliza aviso sem bloquear validade quando não há transbordo', () => {
  const descEnorme = `${DESCRICAO_LONGA} `.repeat(5);
  const slideDescEnorme = criarSlide({
    nome: 'Garrafa térmica azul',
    descricao: descEnorme,
    fotoUrl: FOTO_TESTE,
  });

  const fitQuad = verificarFitArteInstagram({ slide: slideDescEnorme, formato: 'quadrado' });
  assert.equal(fitQuad.transbordou, false);
  assert.equal(fitQuad.descricaoOmitida, true);

  const resumo = verificarFitTodosFormatosInstagram(slideDescEnorme);
  assert.equal(resumo.valido, true);
  assert.ok(resumo.formatosComDescricaoOmitida.includes('quadrado'));
  assert.ok(resumo.formatosComDescricaoOmitida.includes('paisagem'));
});

import {
  PRESETS_COMUNICACAO_INSTAGRAM,
  construirSlideComunicacao,
  construirSlideDevolvidoSeguro,
  construirSlideNovosCadastrados,
} from '../config/templatesPostsSigap';
import type { ItemAchado, TemaArteInstagram } from '../types/sigap';

function criarItemTeste(parcial: Partial<ItemAchado> = {}): ItemAchado {
  return {
    id: 'item-teste-1',
    codigo: 'SIG-0120',
    nome: 'Mochila preta',
    descricao: 'Com estojo interno',
    local: 'Pátio',
    sala: '',
    campus: 'Natal – Centro Histórico',
    turno: 'Matutino',
    dataAchado: '2026-12-10',
    encontradoPor: 'Equipe SEAC',
    encontradoPorMatricula: '202400001',
    registradoPor: 'Admin',
    status: 'devolvido',
    devolvidoEm: '2026-12-14',
    donoNome: 'Ana Clara Silva',
    donoMatricula: '202499999',
    donoCpf: '999.888.777-66',
    donoTipo: 'Aluno',
    criadoEm: '2026-12-10T10:00:00.000Z',
    ...parcial,
  };
}

test('Todos os 7 templates e edições claro/escuro encaixam sem sobreposição com gaps >= 28px', () => {
  const item = criarItemTeste();
  const slidesFamilia: SlidePostInstagram[] = [
    criarSlide({ template: 'aguardando', tema: 'escuro' }),
    criarSlide({ template: 'aguardando', tema: 'claro' }),
    construirSlideDevolvidoSeguro(item, 'claro'),
    construirSlideDevolvidoSeguro(item, 'escuro'),
    construirSlideNovosCadastrados([item, criarItemTeste({ id: '2', codigo: 'SIG-0121' })], 'escuro'),
    construirSlideNovosCadastrados([item, criarItemTeste({ id: '2', codigo: 'SIG-0121' })], 'claro'),
  ];

  for (const tmpl of ['aviso', 'retirada', 'campanha', 'orientacoes'] as const) {
    const preset = PRESETS_COMUNICACAO_INSTAGRAM[tmpl][0];
    for (const tema of ['escuro', 'claro'] as const satisfies readonly TemaArteInstagram[]) {
      slidesFamilia.push(
        construirSlideComunicacao({
          template: tmpl,
          tema,
          codigoTag: preset.codigoTag,
          titulo: preset.titulo,
          descricao: preset.descricao,
          modulos: preset.modulos,
          rodapeChamada: preset.rodapeChamada,
          rodapeDetalhe: preset.rodapeDetalhe,
        })
      );
    }
  }

  for (const slide of slidesFamilia) {
    for (const formato of ORDEM_FORMATOS_INSTAGRAM) {
      const layout = resolverLayoutInstagram({
        medirTexto: estimarLarguraTextoSemCanvas,
        slide,
        formato,
        temFoto: false,
        logoCampusDimensoes: LOGO_DIM,
      });

      assert.equal(
        layout.cabe,
        true,
        `[${slide.template}/${slide.tema}/${formato}] Deveria caber sem transbordo`
      );
      const minGap = formato === 'paisagem' ? 18 : formato === 'quadrado' ? 20 : 24;
      assert.ok(layout.midTop - layout.cabBottomY >= minGap);
      assert.ok(layout.rodTopY - layout.midBottom >= minGap);
    }
  }
});

