import { GoogleGenAI } from '@google/genai';
import type {
  OrigemLegendaInstagram,
  SlidePostInstagram,
  TipoPostInstagram,
} from '../src/types/sigap';
import {
  gerarAltTextFallbackInstagram,
  gerarLegendaFallbackInstagram,
} from '../src/utils/instagramLogic';

export interface ResultadoLegendaIa {
  legenda: string;
  altText: string;
  origemLegenda: OrigemLegendaInstagram;
  tentativas: number;
}

export interface OpcoesGeracaoLegenda {
  tipo: TipoPostInstagram;
  slides: readonly SlidePostInstagram[];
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

function formatarDataBrPrompt(dataISO: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((dataISO || '').trim());
  if (!m) return dataISO;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function montarPromptInstagramSeguro(
  tipo: TipoPostInstagram,
  slides: readonly SlidePostInstagram[]
): string {
  const resumoSlides = slides.map((s) => ({
    codigo: s.codigo,
    objeto: s.documentoPessoal ? 'Documento pessoal encontrado' : s.nome,
    detalhes: s.documentoPessoal ? '' : s.descricao,
    local: s.local,
    turno: s.turno,
    data: formatarDataBrPrompt(s.dataAchado),
    documentoPessoal: s.documentoPessoal,
    temFotoNoCard: Boolean(s.fotoUrl && !s.documentoPessoal),
    diasNoAcervo: s.diasNoAcervo ?? 0,
  }));

  return [
    'Você escreve legendas institucionais em português do Brasil para o Instagram do SIGAP (Sistema de Gestão de Achados & Perdidos do IFRN Campus Natal – Centro Histórico).',
    `Tipo do post: ${tipo}.`,
    `Dados sanitizados (NUNCA invente nomes, matrículas, CPFs ou dados de pessoas): ${JSON.stringify(resumoSlides)}.`,
    'Regras obrigatórias para o campo "legenda":',
    '- Escreva 2 a 3 frases acolhedoras, claras e objetivas em português do Brasil.',
    '- Inclua o código (SIG-XXXX), local, turno e data de cada objeto (ou resumo dos itens quando for carrossel semanal).',
    '- Se documentoPessoal for true, NUNCA descreva detalhes nem nome do documento; diga apenas que um documento pessoal foi encontrado.',
    '- Inclua exatamente a orientação: "É seu? Retire na Sala D3 com documento com foto" e "Acervo completo: link na bio".',
    '- Finalize com 5 a 8 hashtags relevantes, começando por #SIGAP #AchadosEPerdidos #IFRN #IFRNNatal #CampusNatalCentroHistorico.',
    'Regras obrigatórias para o campo "altText":',
    '- Escreva um texto alternativo curto e acessível (máximo 350 caracteres) descrevendo o card visual sem citar dados pessoais.',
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
      legenda: {
        type: 'string',
        description: 'Legenda em português do Brasil pronta para o Instagram.',
      },
      altText: {
        type: 'string',
        description: 'Texto alternativo curto para acessibilidade da imagem.',
      },
    },
    required: ['legenda', 'altText'],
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
  bruto: string
): { legenda: string; altText: string } | null {
  if (!bruto || typeof bruto !== 'string') return null;
  try {
    const limpo = bruto
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    const parsed = JSON.parse(limpo) as Record<string, unknown>;
    const legenda =
      typeof parsed.legenda === 'string' ? parsed.legenda.trim() : '';
    const altText =
      typeof parsed.altText === 'string' ? parsed.altText.trim() : '';
    if (legenda.length < 30 || altText.length < 15) {
      return null;
    }
    return {
      legenda: legenda.slice(0, 2100),
      altText: altText.slice(0, 950),
    };
  } catch {
    return null;
  }
}

/**
 * Gera legenda e alt-text com Gemini (`gemini-4-hydrogen`), tentando até 3 vezes
 * com backoff exponencial em erros 429/503 e usando modelo determinístico em fallback.
 */
export async function gerarLegendaEAltTextInstagram(
  opcoes: OpcoesGeracaoLegenda
): Promise<ResultadoLegendaIa> {
  const apiKey = (opcoes.apiKey ?? process.env.GEMINI_API_KEY ?? '').trim();
  const fallback = {
    legenda: gerarLegendaFallbackInstagram({
      tipo: opcoes.tipo,
      slides: opcoes.slides,
    }),
    altText: gerarAltTextFallbackInstagram({
      tipo: opcoes.tipo,
      slides: opcoes.slides,
    }),
  };

  if (!apiKey || opcoes.slides.length === 0) {
    return {
      ...fallback,
      origemLegenda: 'modelo',
      tentativas: 0,
    };
  }

  const prompt = montarPromptInstagramSeguro(opcoes.tipo, opcoes.slides);
  const atrasos = opcoes.atrasosMs ?? ATRASOS_PADRAO_MS;
  const executor = opcoes.executor ?? chamarGeminiInteractions;
  const maxTentativas = 3;

  for (let tentativa = 1; tentativa <= maxTentativas; tentativa += 1) {
    try {
      const texto = await executor(prompt, apiKey);
      const parsed = normalizarRespostaJsonGemini(texto);
      if (parsed) {
        return {
          ...parsed,
          origemLegenda: 'ia',
          tentativas: tentativa,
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

  return {
    ...fallback,
    origemLegenda: 'modelo',
    tentativas: maxTentativas,
  };
}
