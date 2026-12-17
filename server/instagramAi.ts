import { GoogleGenAI } from '@google/genai';
import type {
  FormatoArteInstagram,
  KitTextosInstagram,
  SlidePostInstagram,
} from '../src/types/sigap.ts';
import {
  formatarDataBrSimples,
  gerarAltTextAguardandoInstagram,
  gerarKitTextosFallbackInstagram,
  gerarKitTextosResumoSemanalFallback,
  normalizarHashtagsInstagram,
} from '../src/utils/instagramLogic.ts';

export interface OpcoesGeracaoKitTextos {
  slide?: SlidePostInstagram;
  slidesResumo?: readonly SlidePostInstagram[];
  temFoto?: boolean;
  variacao?: number;
  formato?: FormatoArteInstagram;
  apiKey?: string;
  atrasosMs?: readonly number[];
  executor?: (prompt: string, apiKey: string) => Promise<string>;
}

const ATRASOS_PADRAO_MS = [800, 1800, 3600] as const;

function extrairStatusHttpErro(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const obj = err as Record<string, unknown>;
  if (typeof obj.status === 'number') return obj.status;
  if (typeof obj.code === 'number') return obj.code;
  const msg = String(obj.message || '');
  const match = /\b(429|503)\b/.exec(msg);
  if (match) return Number(match[1]);
  return null;
}

function erroEhTransienteParaRetry(err: unknown): boolean {
  const status = extrairStatusHttpErro(err);
  if (status === 429 || status === 503) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  return (
    msg.includes('429') ||
    msg.includes('503') ||
    msg.includes('rate limit') ||
    msg.includes('unavailable') ||
    msg.includes('resource exhausted')
  );
}

function aguardarMs(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function montarPromptKitInstagramSeguro(params: {
  slide?: SlidePostInstagram;
  slidesResumo?: readonly SlidePostInstagram[];
  temFoto: boolean;
  variacao: number;
  formato?: FormatoArteInstagram;
}): string {
  const { slide, slidesResumo, temFoto, variacao, formato = 'feed' } = params;
  const ehResumo = Boolean(slidesResumo && slidesResumo.length > 0);
  const lista = ehResumo
    ? (slidesResumo || []).map((s) => ({
        codigo: s.codigo,
        objeto: s.documentoPessoal ? 'Documento pessoal' : s.nome,
        detalhes: s.documentoPessoal ? '' : s.descricao,
        localOndeFoiEncontrado: (s.local || '').trim() || 'Local não informado',
        turno: s.turno,
        data: formatarDataBrSimples(s.dataAchado),
        documentoPessoal: s.documentoPessoal,
        diasNoAcervo: s.diasNoAcervo ?? 0,
      }))
    : slide
      ? [
          {
            codigo: slide.codigo,
            objeto: slide.documentoPessoal ? 'Documento pessoal' : slide.nome,
            detalhes: slide.documentoPessoal ? '' : slide.descricao,
            localOndeFoiEncontrado: (slide.local || '').trim() || 'Local não informado',
            turno: slide.turno,
            data: formatarDataBrSimples(slide.dataAchado),
            documentoPessoal: slide.documentoPessoal,
            temFoto: Boolean(temFoto && !slide.documentoPessoal),
          },
        ]
      : [];

  const documentoPessoal = !ehResumo && Boolean(slide?.documentoPessoal);
  const incluiFoto = !ehResumo && !documentoPessoal && temFoto;
  const ehAguardando = !ehResumo && (!slide?.template || slide.template === 'aguardando');
  const temaArte = slide?.tema === 'claro' ? 'tema claro (#F4F6F8)' : 'tema escuro (#102C22)';
  const seloArte = slide?.seloTexto || 'Aguardando dono';
  const temFachadas = ehAguardando && formato === 'quadrado';

  const regraAltText = ehAguardando
    ? `- Em "altText": descreva fielmente a arte real em ${temaArte}, selo "${seloArte}", filete tricolor e cartão branco${
        temFachadas
          ? ', incluindo traços das fachadas (Prédio Histórico e Rotunda das Rocas) e assinatura "Entre Trilhos e Memórias"'
          : ', SEM mencionar fachadas arquitetônicas nem "Entre Trilhos e Memórias" (não existem neste formato)'
      }${
        incluiFoto
          ? ', e inclua literalmente a expressão "com a foto do objeto"'
          : ', sem mencionar foto e sem dados pessoais'
      } (até 350 caracteres).`
    : incluiFoto
      ? '- Em "altText": descreva o card visual e inclua literalmente a expressão "com a foto do objeto" (até 350 caracteres).'
      : '- Em "altText": descreva o card tipográfico sem mencionar foto e sem dados pessoais (até 350 caracteres).';

  return [
    'Você gera textos em português do Brasil para a Central de Posts do Instagram do SIGAP (Achados & Perdidos do IFRN Campus Natal – Centro Histórico, localizado no bairro das Rocas, Natal/RN).',
    `Modo: ${ehResumo ? 'resumo_semanal' : 'objeto_unico'}. Variação criativa #${variacao}.`,
    `Dados sanitizados (NUNCA invente nomes, matrículas, CPFs, coordenadas ou locais): ${JSON.stringify(lista)}.`,
    'Regras obrigatórias:',
    '- Diferencie claramente a localização institucional (IFRN Campus Natal – Centro Histórico, Rocas, Natal/RN) do local específico registrado no campo localOndeFoiEncontrado; nunca infira nem altere o local do objeto.',
    '- Escreva legendas claras e acolhedoras com código SIG-XXXX, local onde foi encontrado, turno e data.',
    '- Inclua "É seu? Retire na Sala D3 com documento com foto" e "Acervo completo: link na bio" nas legendas.',
    '- Se documentoPessoal for true, NUNCA descreva nome ou detalhes do documento; use apenas "documento pessoal".',
    ehAguardando
      ? '- Gere 4 tons em "legendas": "completa" (2-3 frases completas), "curta" (objetiva), "institucional" (tom oficial SEAC/IFRN), "leve" (engajadora para compartilhamento, evitando concordância de gênero com o nome do objeto, ex.: "Será que alguém está procurando este achado? [Título] aguarda o dono na Sala D3!").'
      : '- Gere 4 tons em "legendas": "completa" (2-3 frases completas), "curta" (objetiva), "institucional" (tom oficial SEAC/IFRN), "leve" (engajadora para compartilhamento).',
    '- Em "hashtags": retorne 5 a 8 hashtags separadas por espaço, começando obrigatoriamente por #SIGAP #AchadosEPerdidos #IFRN #IFRNNatal #CampusNatalCentroHistorico.',
    '- Em "textoStory": retorne texto curto de 3 linhas para overlay no Story (título curto, código + local onde foi encontrado, Retire na Sala D3).',
    regraAltText,
  ].join('\n');
}

async function chamarGeminiInteractions(
  prompt: string,
  apiKey: string
): Promise<string> {
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const schemaResposta = {
    type: 'object',
    properties: {
      completa: { type: 'string' },
      curta: { type: 'string' },
      institucional: { type: 'string' },
      leve: { type: 'string' },
      hashtags: { type: 'string' },
      textoStory: { type: 'string' },
      altText: { type: 'string' },
    },
    required: [
      'completa',
      'curta',
      'institucional',
      'leve',
      'hashtags',
      'textoStory',
      'altText',
    ],
  };

  const interaction = await ai.interactions.create({
    model: 'gemini-4-hydrogen',
    input: prompt,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: schemaResposta,
    },
    store: false,
  });

  return interaction.output_text || '';
}

function normalizarRespostaJsonGemini(
  bruto: string,
  opcoes: { documentoPessoal: boolean; incluiFoto: boolean }
): Omit<KitTextosInstagram, 'origem'> | null {
  if (!bruto || typeof bruto !== 'string') return null;
  try {
    const limpo = bruto
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(limpo) as Record<string, unknown>;
    const completa = typeof parsed.completa === 'string' ? parsed.completa.trim() : '';
    const curta = typeof parsed.curta === 'string' ? parsed.curta.trim() : '';
    const institucional =
      typeof parsed.institucional === 'string' ? parsed.institucional.trim() : '';
    const leve = typeof parsed.leve === 'string' ? parsed.leve.trim() : '';
    const textoStory =
      typeof parsed.textoStory === 'string' ? parsed.textoStory.trim() : '';
    let altText = typeof parsed.altText === 'string' ? parsed.altText.trim() : '';
    const hashtagsRaw =
      typeof parsed.hashtags === 'string' ? parsed.hashtags.trim() : '';

    if (
      completa.length < 25 ||
      curta.length < 20 ||
      institucional.length < 25 ||
      leve.length < 25 ||
      textoStory.length < 10 ||
      altText.length < 15
    ) {
      return null;
    }

    if (
      opcoes.incluiFoto &&
      !opcoes.documentoPessoal &&
      !altText.toLowerCase().includes('com a foto do objeto')
    ) {
      altText = `${altText.replace(/\.$/, '')}, com a foto do objeto.`;
    }

    return {
      legendas: {
        completa: completa.slice(0, 2100),
        curta: curta.slice(0, 1200),
        institucional: institucional.slice(0, 2100),
        leve: leve.slice(0, 1600),
      },
      hashtags: normalizarHashtagsInstagram(hashtagsRaw, opcoes.documentoPessoal),
      textoStory: textoStory.slice(0, 300),
      altText: altText.slice(0, 500),
    };
  } catch {
    return null;
  }
}

/**
 * Gera os 4 tons de legenda, hashtags, texto curto para Story e alt-text com Gemini
 * (`gemini-4-hydrogen`), tentando até 3 vezes com espera crescente em 429/503
 * antes de recorrer ao modelo determinístico.
 */
export async function gerarKitTextosInstagram(
  opcoes: OpcoesGeracaoKitTextos
): Promise<KitTextosInstagram> {
  const variacao = opcoes.variacao ?? 0;
  const ehResumo = Boolean(opcoes.slidesResumo && opcoes.slidesResumo.length > 0);
  const documentoPessoal = !ehResumo && Boolean(opcoes.slide?.documentoPessoal);
  const incluiFoto =
    !ehResumo &&
    !documentoPessoal &&
    Boolean(opcoes.temFoto ?? opcoes.slide?.fotoUrl);

  const fallback = ehResumo
    ? gerarKitTextosResumoSemanalFallback(opcoes.slidesResumo || [])
    : opcoes.slide
      ? gerarKitTextosFallbackInstagram({
          slide: opcoes.slide,
          temFoto: incluiFoto,
          variacao,
          formato: opcoes.formato,
        })
      : {
          legendas: {
            completa: '',
            curta: '',
            institucional: '',
            leve: '',
          },
          hashtags: normalizarHashtagsInstagram('', false),
          textoStory: '',
          altText: '',
          origem: 'modelo' as const,
        };

  const apiKey = (opcoes.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  if (!apiKey || (!opcoes.slide && !ehResumo)) {
    return fallback;
  }

  const prompt = montarPromptKitInstagramSeguro({
    slide: opcoes.slide,
    slidesResumo: opcoes.slidesResumo,
    temFoto: incluiFoto,
    variacao,
    formato: opcoes.formato,
  });
  const atrasos = opcoes.atrasosMs ?? ATRASOS_PADRAO_MS;
  const executor = opcoes.executor ?? chamarGeminiInteractions;
  const maxTentativas = 3;
  const ehAguardando =
    !ehResumo &&
    Boolean(opcoes.slide) &&
    (!opcoes.slide?.template || opcoes.slide.template === 'aguardando');

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa += 1) {
    try {
      const resposta = await executor(prompt, apiKey);
      const parsed = normalizarRespostaJsonGemini(resposta, {
        documentoPessoal,
        incluiFoto,
      });
      if (parsed) {
        return {
          ...parsed,
          altText:
            ehAguardando && opcoes.slide
              ? gerarAltTextAguardandoInstagram({
                  slide: opcoes.slide,
                  formato: opcoes.formato,
                  temFoto: incluiFoto,
                })
              : parsed.altText,
          origem: 'ia',
        };
      }
      break;
    } catch (err) {
      const podeRepetir =
        tentativa < maxTentativas && erroEhTransienteParaRetry(err);
      if (!podeRepetir) {
        break;
      }
      const atraso = atrasos[tentativa - 1] ?? 1500 * tentativa;
      await aguardarMs(atraso);
    }
  }

  return fallback;
}
