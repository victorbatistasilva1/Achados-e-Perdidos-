import {
  Archive,
  BookOpenCheck,
  Check,
  ChevronDown,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Loader2,
  PenTool,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ModoLogoSigap, VarianteLogoSigap } from '../config/marcaSigapVetores';
import {
  FORMATOS_LOGO_META,
  type FormatoLogo,
  type FundoExportacaoLogo,
  PRESETS_VERSOES_OFICIAIS,
  type PresetVersaoLogo,
  criarPacoteZip,
  dispararDownloadArquivo,
  gerarArquivoLogo,
  gerarKitCompletoMarcaZip,
  gerarPacoteZipVersao,
  montarNomeArquivoLogo,
} from '../utils/exportLogoSigap';
import { SilhuetaCasaraoIFRN } from './FachadasCampus';
import { LogoSigap } from './LogoSigap';

const CORES_OFICIAIS_MARCA = [
  {
    nome: 'Verde-floresta',
    hex: '#075234',
    uso: 'Estrutura principal e fundos escuros',
    escuro: true,
  },
  {
    nome: 'Verde institucional',
    hex: '#087B49',
    uso: 'Versão monocromática e trilhos',
    escuro: true,
  },
  {
    nome: 'Verde-esmeralda',
    hex: '#159957',
    uso: 'Marcador de localização e acento',
    escuro: true,
  },
  {
    nome: 'Verde-claro',
    hex: '#D5E9DC',
    uso: 'Apoio suave e superfícies claras',
    escuro: false,
  },
  {
    nome: 'Branco arquitetônico',
    hex: '#F5F5EF',
    uso: 'Pranchas, papel e alto contraste',
    escuro: false,
  },
  {
    nome: 'Vermelho institucional',
    hex: '#C52B40',
    uso: 'Detalhe pontual no núcleo do pino',
    escuro: true,
  },
] as const;

interface ComposicaoEstudio {
  id: string;
  rotulo: string;
  modo: ModoLogoSigap;
  simplificado?: boolean;
}

const COMPOSICOES_ESTUDIO: ReadonlyArray<ComposicaoEstudio> = [
  { id: 'completo', rotulo: 'Horizontal completa', modo: 'completo' },
  { id: 'horizontal', rotulo: 'Horizontal digital', modo: 'horizontal' },
  { id: 'vertical', rotulo: 'Vertical', modo: 'vertical' },
  { id: 'emblema', rotulo: 'Símbolo isolado', modo: 'emblema' },
  { id: 'app-icone', rotulo: 'Ícone de aplicativo', modo: 'app-icone' },
  {
    id: 'simplificado',
    rotulo: 'Simplificada (micro)',
    modo: 'emblema',
    simplificado: true,
  },
];

const VARIANTES_ESTUDIO: ReadonlyArray<{
  id: VarianteLogoSigap;
  rotulo: string;
  amostra: string;
}> = [
  { id: 'padrao', rotulo: 'Padrão oficial', amostra: '#075234' },
  { id: 'clara', rotulo: 'Clara (fundos escuros)', amostra: '#34D399' },
  { id: 'mono-verde', rotulo: 'Monocromática verde', amostra: '#087B49' },
  { id: 'branca', rotulo: 'Branca pura', amostra: '#FFFFFF' },
  { id: 'preta', rotulo: 'Preta (ofícios)', amostra: '#111827' },
];

const FUNDOS_ESTUDIO: ReadonlyArray<{
  id: FundoExportacaoLogo;
  rotulo: string;
}> = [
  { id: 'auto', rotulo: 'Automático' },
  { id: 'transparente', rotulo: 'Transparente' },
  { id: 'aplicado', rotulo: 'Com fundo' },
];

function iconePorFormato(formato: FormatoLogo) {
  switch (formato) {
    case 'svg':
      return <FileCode2 size={15} aria-hidden="true" />;
    case 'ai':
    case 'eps':
      return <PenTool size={15} aria-hidden="true" />;
    case 'pdf':
      return <FileText size={15} aria-hidden="true" />;
    case 'png':
    case 'jpg':
    case 'webp':
      return <FileImage size={15} aria-hidden="true" />;
  }
}

function renderizarPalcoVersaoCard(id: string) {
  switch (id) {
    case '01-horizontal-completa':
      return (
        <div className="prancha-versao-palco prancha-papel-arquitetonico">
          <LogoSigap modo="completo" variante="padrao" tamanho="md" />
        </div>
      );
    case '02-vertical':
      return (
        <div className="prancha-versao-palco prancha-papel-arquitetonico">
          <LogoSigap modo="vertical" variante="padrao" tamanho="md" />
        </div>
      );
    case '03-simbolo-isolado':
      return (
        <div className="prancha-versao-palco prancha-papel-arquitetonico">
          <LogoSigap modo="emblema" variante="padrao" tamanho="xl" />
        </div>
      );
    case '04-icone-aplicativo':
      return (
        <div className="prancha-versao-palco prancha-papel-arquitetonico prancha-icones-palco">
          <div
            className="prancha-app-icone prancha-app-icone-escuro"
            title="Ícone de aplicativo verde-floresta"
          >
            <LogoSigap modo="emblema" variante="clara" tamanho="md" />
          </div>
          <div
            className="prancha-app-icone prancha-app-icone-claro"
            title="Ícone de aplicativo branco arquitetônico"
          >
            <LogoSigap modo="emblema" variante="padrao" tamanho="md" />
          </div>
          <div className="prancha-favicon-amostra" title="Favicon 24px">
            <LogoSigap modo="emblema" variante="clara" tamanho="xs" simplificado />
          </div>
        </div>
      );
    case '05-monocromatica-verde':
      return (
        <div className="prancha-versao-palco prancha-fundo-branco-puro">
          <LogoSigap modo="vertical" variante="mono-verde" tamanho="md" />
        </div>
      );
    case '06-branca-fundos-escuros':
      return (
        <div className="prancha-versao-palco prancha-fundo-verde-floresta">
          <LogoSigap modo="vertical" variante="branca" tamanho="md" />
        </div>
      );
    case '07-preta-documentos':
      return (
        <div className="prancha-versao-palco prancha-fundo-branco-puro">
          <LogoSigap modo="vertical" variante="preta" tamanho="md" />
        </div>
      );
    case '08-versao-simplificada':
    default:
      return (
        <div className="prancha-versao-palco prancha-papel-arquitetonico prancha-simplificada-palco">
          <div className="prancha-escala-chip">
            <LogoSigap modo="emblema" variante="padrao" tamanho="sm" simplificado />
            <span>38 px</span>
          </div>
          <div className="prancha-escala-chip">
            <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
            <span>28 px</span>
          </div>
          <div className="prancha-escala-chip">
            <div className="prancha-micro-18">
              <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
            </div>
            <span>18 px</span>
          </div>
        </div>
      );
  }
}

/**
 * Prancha editorial oficial da Logomarca do SIGAP ("Entre Trilhos e Memórias"):
 * documenta a assinatura principal, a construção geométrica do símbolo,
 * todas as 8 variações oficiais, central de download em múltiplos formatos
 * (SVG, PDF, EPS, AI, PNG, JPG, WebP e ZIP), paleta cromática, tipografia e aplicações.
 */
export function PranchaMarcaSigap() {
  const [cartaoMenuAberto, setCartaoMenuAberto] = useState<string | null>(null);
  const [popoverAcima, setPopoverAcima] = useState(false);
  const [composicaoId, setComposicaoId] = useState<string>('completo');
  const [varianteEstudio, setVarianteEstudio] = useState<VarianteLogoSigap>('padrao');
  const [fundoEstudio, setFundoEstudio] = useState<FundoExportacaoLogo>('auto');
  const [baixandoItem, setBaixandoItem] = useState<string | null>(null);
  const [progressoKit, setProgressoKit] = useState<{
    atual: number;
    total: number;
  } | null>(null);
  const [mensagemStatus, setMensagemStatus] = useState<string | null>(null);
  const gradeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cartaoMenuAberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (
        gradeRef.current &&
        !gradeRef.current.contains(evento.target as Node)
      ) {
        setCartaoMenuAberto(null);
      }
    }

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        setCartaoMenuAberto(null);
      }
    }

    document.addEventListener('mousedown', aoClicarFora);
    document.addEventListener('keydown', aoPressionarTecla);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      document.removeEventListener('keydown', aoPressionarTecla);
    };
  }, [cartaoMenuAberto]);

  const composicaoSelecionada =
    COMPOSICOES_ESTUDIO.find((c) => c.id === composicaoId) ?? COMPOSICOES_ESTUDIO[0];

  const opcoesEstudio = {
    modo: composicaoSelecionada.modo,
    variante: varianteEstudio,
    simplificado: Boolean(composicaoSelecionada.simplificado),
    fundo: fundoEstudio,
    divisorVertical: composicaoSelecionada.modo === 'horizontal',
  };

  async function baixarPresetFormato(preset: PresetVersaoLogo, formato: FormatoLogo) {
    const chave = `${preset.id}-${formato}`;
    setBaixandoItem(chave);
    try {
      const blob = await gerarArquivoLogo(preset.opcoes, formato);
      const nomeArquivo = `${preset.arquivoBase}.${formato}`;
      dispararDownloadArquivo(blob, nomeArquivo);
      setMensagemStatus(`Arquivo ${nomeArquivo} baixado com sucesso.`);
      setCartaoMenuAberto(null);
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarPresetZip(preset: PresetVersaoLogo) {
    const chave = `${preset.id}-zip`;
    setBaixandoItem(chave);
    try {
      let blob: Blob;
      if (preset.id === '04-icone-aplicativo') {
        const formatos: FormatoLogo[] = ['svg', 'pdf', 'eps', 'ai', 'png', 'jpg', 'webp'];
        const entradas = [];
        for (const formato of formatos) {
          const iconeVerde = await gerarArquivoLogo(
            { modo: 'app-icone', variante: 'clara' },
            formato
          );
          const iconeClaro = await gerarArquivoLogo(
            { modo: 'app-icone', variante: 'padrao' },
            formato
          );
          const favicon = await gerarArquivoLogo(
            { modo: 'emblema', variante: 'padrao', simplificado: true },
            formato
          );
          entradas.push(
            {
              caminho: `${preset.id}/sigap-icone-app-verde.${formato}`,
              dados: new Uint8Array(await iconeVerde.arrayBuffer()),
            },
            {
              caminho: `${preset.id}/sigap-icone-app-claro.${formato}`,
              dados: new Uint8Array(await iconeClaro.arrayBuffer()),
            },
            {
              caminho: `${preset.id}/sigap-favicon-simplificado.${formato}`,
              dados: new Uint8Array(await favicon.arrayBuffer()),
            }
          );
        }
        blob = criarPacoteZip(entradas);
      } else {
        blob = await gerarPacoteZipVersao(preset.opcoes, preset.id);
      }

      const nomeZip = `${preset.arquivoBase}-todos-formatos.zip`;
      dispararDownloadArquivo(blob, nomeZip);
      setMensagemStatus(`Pacote ${nomeZip} baixado com todos os formatos.`);
      setCartaoMenuAberto(null);
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarEstudioFormato(formato: FormatoLogo) {
    const chave = `estudio-${formato}`;
    setBaixandoItem(chave);
    try {
      const blob = await gerarArquivoLogo(opcoesEstudio, formato);
      const nomeArquivo = montarNomeArquivoLogo(opcoesEstudio, formato);
      dispararDownloadArquivo(blob, nomeArquivo);
      setMensagemStatus(`Arquivo ${nomeArquivo} baixado com sucesso.`);
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarEstudioZip() {
    setBaixandoItem('estudio-zip');
    try {
      const blob = await gerarPacoteZipVersao(
        opcoesEstudio,
        `sigap-${composicaoSelecionada.id}-${varianteEstudio}`
      );
      const nomeZip = montarNomeArquivoLogo(opcoesEstudio, 'zip');
      dispararDownloadArquivo(blob, nomeZip);
      setMensagemStatus(`Pacote ${nomeZip} com os 7 formatos baixado com sucesso.`);
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarKitCompleto() {
    setBaixandoItem('kit-completo');
    setProgressoKit({ atual: 0, total: 98 });
    try {
      const blob = await gerarKitCompletoMarcaZip((atual, total) => {
        setProgressoKit({ atual, total });
      });
      dispararDownloadArquivo(blob, 'kit-marca-sigap-completo.zip');
      setMensagemStatus(
        'Kit Completo da Marca SIGAP baixado com todas as versões e variantes em SVG, PDF, EPS, AI, PNG, JPG e WebP.'
      );
    } finally {
      setBaixandoItem(null);
      setProgressoKit(null);
    }
  }

  const classeFundoPreviewEstudio = (() => {
    if (fundoEstudio === 'transparente') {
      return varianteEstudio === 'branca' || varianteEstudio === 'clara'
        ? 'prancha-palco-xadrez-escuro'
        : 'prancha-palco-xadrez';
    }
    if (varianteEstudio === 'branca' || varianteEstudio === 'clara') {
      return 'prancha-fundo-verde-floresta';
    }
    if (varianteEstudio === 'preta' || varianteEstudio === 'mono-verde') {
      return 'prancha-fundo-branco-puro';
    }
    return 'prancha-papel-arquitetonico';
  })();

  return (
    <section
      className="sobre-secao-bloco prancha-secao"
      aria-labelledby="prancha-marca-titulo"
      data-testid="prancha-marca-sigap"
    >
      <div className="prancha-topo-barra">
        <div>
          <p className="sobre-patrimonio-conceito">
            Manual visual · Logomarca Oficial do SIGAP
          </p>
          <div className="sobre-cabecalho-cartao prancha-cabecalho-sem-margem">
            <BookOpenCheck size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="prancha-marca-titulo" className="sobre-subtitulo-cartao">
              Prancha Oficial de Identidade Visual — &ldquo;Entre Trilhos e Memórias&rdquo;
            </h2>
          </div>
        </div>

        <button
          type="button"
          className="btn-primario btn-primario-auto prancha-btn-kit"
          onClick={baixarKitCompleto}
          disabled={baixandoItem === 'kit-completo'}
          data-testid="btn-baixar-kit-completo"
        >
          {baixandoItem === 'kit-completo' ? (
            <Loader2 size={16} className="girando" aria-hidden="true" />
          ) : (
            <Archive size={16} aria-hidden="true" />
          )}
          <span>
            {progressoKit
              ? `Gerando pacote (${progressoKit.atual}/${progressoKit.total})…`
              : 'Baixar kit completo (.zip)'}
          </span>
        </button>
      </div>

      <p className="sobre-texto">
        A logomarca do SIGAP sintetiza em formas vetoriais sólidas e minimalistas a{' '}
        <strong>fachada histórica do Campus Natal – Centro Histórico</strong>, o{' '}
        <strong>arco segmentado da Rotunda Ferroviária das Rocas</strong>, o{' '}
        <strong>marcador de localização integrado</strong> e os{' '}
        <strong>trilhos com dormentes</strong> que conduzem ao retorno e à recuperação de
        pertences. Todas as versões e variantes abaixo podem ser baixadas diretamente em{' '}
        <strong>SVG, PDF, EPS, AI, PNG, JPG e WebP</strong>.
      </p>

      {mensagemStatus && (
        <div className="prancha-status-download" role="status" aria-live="polite">
          <Check size={16} aria-hidden="true" />
          <span>{mensagemStatus}</span>
        </div>
      )}

      {/* 1. Prancha Principal: Assinatura Completa + Lema */}
      <div className="prancha-hero prancha-papel-arquitetonico">
        <SilhuetaCasaraoIFRN className="prancha-hero-marca-dagua" />
        <div className="prancha-hero-principal">
          <LogoSigap modo="completo" variante="padrao" tamanho="xl" />
        </div>
        <div className="prancha-hero-lema" aria-label="Lema operacional da marca">
          <span>ENCONTRE.</span>
          <span>IDENTIFIQUE.</span>
          <span>RECUPERE.</span>
        </div>
      </div>

      {/* 2. Construção do Símbolo */}
      <div className="prancha-subbloco">
        <h3 className="prancha-subtitulo">Construção do símbolo</h3>
        <div className="prancha-equacao" role="list" aria-label="Etapas de construção do símbolo SIGAP">
          <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
            <div className="prancha-equacao-figura">
              <svg viewBox="0 0 100 54" className="prancha-peca-svg" fill="none" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M42.2 13.5 C43.3 9.9 46.4 8 50 8 C53.6 8 56.7 9.9 57.8 13.5 H63 V16.4 H90 V18.8 H88 V42 H90.6 V45 H9.4 V42 H12 V18.8 H10 V16.4 H37 V13.5 Z M44 45 V30.5 A6 6 0 0 1 56 30.5 V45 Z M46.4 24.8 V18.8 A3.6 3.6 0 0 1 53.6 18.8 V24.8 Z M16 20.4 H19.8 V27 H16 Z M23 20.4 H26.8 V27 H23 Z M30 20.4 H33.8 V27 H30 Z M16 30.6 H19.8 V39.2 H16 Z M23 30.6 H26.8 V39.2 H23 Z M30 30.6 H33.8 V39.2 H30 Z M66.2 20.4 H70 V27 H66.2 Z M73.2 20.4 H77 V27 H73.2 Z M80.2 20.4 H84 V27 H80.2 Z M66.2 30.6 H70 V39.2 H66.2 Z M73.2 30.6 H77 V39.2 H73.2 Z M80.2 30.6 H84 V39.2 H80.2 Z"
                  fill="#075234"
                />
              </svg>
            </div>
            <strong>Arquitetura do Campus</strong>
            <span>Fachada simétrica com vãos negativos</span>
          </div>

          <span className="prancha-operador" aria-hidden="true">+</span>

          <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
            <div className="prancha-equacao-figura">
              <svg viewBox="0 0 100 54" className="prancha-peca-svg" fill="none" aria-hidden="true">
                <path d="M12.2 46.8 A38 38 0 0 1 16.4 33.4 L24.2 37.3 A29 29 0 0 0 21 47.6 Z" fill="#075234" />
                <path d="M17.5 31.6 A38 38 0 0 1 26.8 21 L32.2 27.6 A29 29 0 0 0 25 35.8 Z" fill="#159957" />
                <path d="M28.6 19.7 A38 38 0 0 1 39.4 14.2 L42 22.3 A29 29 0 0 0 33.6 26.6 Z" fill="#087B49" />
                <path d="M60.6 14.2 A38 38 0 0 1 71.4 19.7 L66.4 26.6 A29 29 0 0 0 58 22.3 Z" fill="#075234" />
                <path d="M73.2 21 A38 38 0 0 1 82.5 31.6 L75 35.8 A29 29 0 0 0 67.8 27.6 Z" fill="#075234" />
                <path d="M83.6 33.4 A38 38 0 0 1 87.8 46.8 L79 47.6 A29 29 0 0 0 75.8 37.3 Z" fill="#087B49" />
              </svg>
            </div>
            <strong>Rotunda das Rocas</strong>
            <span>Arco ferroviário segmentado</span>
          </div>

          <span className="prancha-operador" aria-hidden="true">+</span>

          <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
            <div className="prancha-equacao-figura">
              <svg viewBox="0 0 100 54" className="prancha-peca-svg" fill="none" aria-hidden="true">
                <path d="M40 10 C35 22 21 35 6 44 L10.5 46 C25.5 36.8 38.2 23.6 43.2 10 Z" fill="#087B49" />
                <path d="M51 10 C47.2 22.4 37.8 35.8 28.5 47 L33.4 47.6 C42.8 36.2 50.8 23 54.4 10 Z" fill="#087B49" />
                <path d="M35.5 14.5 H48.8 L47.6 16.8 H33.6 Z" fill="#075234" />
                <path d="M29.2 21.2 H45.8 L44.3 23.8 H26.8 Z" fill="#075234" />
                <path d="M21.4 29 H41.8 L39.8 32.1 H18.2 Z" fill="#075234" />
                <path d="M12.2 38 H36.8 L34.4 41.6 H8.2 Z" fill="#075234" />
                <path d="M58.4 10 H91.2 C85.2 23 73 36.4 58.2 47.2 H38 C47.8 36.4 54.6 23.8 58.4 10 Z" fill="#075234" />
              </svg>
            </div>
            <strong>Ferrovia e Conexão</strong>
            <span>Trilhos, dormentes e retorno</span>
          </div>

          <span className="prancha-operador" aria-hidden="true">+</span>

          <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
            <div className="prancha-equacao-figura">
              <svg viewBox="0 0 64 54" className="prancha-peca-svg prancha-peca-pino" fill="none" aria-hidden="true">
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M32 6C24.27 6 18 12.27 18 20C18 29.5 32 45 32 45C32 45 46 29.5 46 20C46 12.27 39.73 6 32 6ZM32 14.5A5.5 5.5 0 1 0 32 25.5A5.5 5.5 0 1 0 32 14.5Z"
                  fill="#159957"
                />
                <circle cx="32" cy="20" r="2.4" fill="#C52B40" />
              </svg>
            </div>
            <strong>Localização</strong>
            <span>Marcador integrado ao fecho</span>
          </div>

          <span className="prancha-operador" aria-hidden="true">=</span>

          <div className="prancha-equacao-resultado prancha-papel-arquitetonico" role="listitem">
            <LogoSigap modo="emblema" variante="padrao" tamanho="lg" />
            <strong>Símbolo SIGAP</strong>
            <span>Autônomo e reconhecível</span>
          </div>
        </div>
      </div>

      {/* 3. As 8 Versões Oficiais da Marca com download direto por versão */}
      <div className="prancha-subbloco" ref={gradeRef}>
        <div className="prancha-subbloco-topo">
          <h3 className="prancha-subtitulo">
            Versões oficiais da logomarca (8 aplicações normativas)
          </h3>
          <span className="prancha-subbloco-dica">
            Escolha qualquer cartão para baixar em SVG, PDF, EPS, AI, PNG, JPG, WebP ou ZIP
          </span>
        </div>

        <div className="prancha-versoes-grade">
          {PRESETS_VERSOES_OFICIAIS.map((preset) => {
            const aberto = cartaoMenuAberto === preset.id;
            return (
              <article
                key={preset.id}
                className={`prancha-versao-cartao ${aberto ? 'prancha-versao-cartao-ativo' : ''}`}
              >
                {renderizarPalcoVersaoCard(preset.id)}

                <div className="prancha-versao-rodape">
                  <div className="prancha-versao-info">
                    <span className="prancha-versao-num">{preset.numero}</span>
                    <div>
                      <strong>{preset.titulo}</strong>
                      <span>{preset.subtitulo}</span>
                    </div>
                  </div>

                  <div className="prancha-versao-acao-wrap">
                    <button
                      type="button"
                      className="prancha-btn-baixar-card"
                      onClick={(evento) => {
                        if (aberto) {
                          setCartaoMenuAberto(null);
                          return;
                        }
                        const rect = evento.currentTarget.getBoundingClientRect();
                        const espacoAbaixo = window.innerHeight - rect.bottom;
                        setPopoverAcima(espacoAbaixo < 225 && rect.top > 240);
                        setCartaoMenuAberto(preset.id);
                      }}
                      aria-expanded={aberto}
                      aria-haspopup="menu"
                      data-testid={`btn-baixar-${preset.id}`}
                    >
                      <Download size={14} aria-hidden="true" />
                      <span>Baixar</span>
                      <ChevronDown
                        size={14}
                        className={aberto ? 'icone-girado' : ''}
                        aria-hidden="true"
                      />
                    </button>

                    {aberto && (
                      <div
                        className={`prancha-card-popover ${popoverAcima ? 'prancha-card-popover-acima' : ''}`.trim()}
                        role="menu"
                        aria-label={`Baixar ${preset.titulo}`}
                      >
                        <div className="prancha-card-popover-grid">
                          {FORMATOS_LOGO_META.map((fmt) => {
                            const ocupado = baixandoItem === `${preset.id}-${fmt.id}`;
                            return (
                              <button
                                key={fmt.id}
                                type="button"
                                role="menuitem"
                                className="prancha-card-fmt-btn"
                                disabled={ocupado}
                                onClick={() => baixarPresetFormato(preset, fmt.id)}
                                title={fmt.descricao}
                              >
                                {ocupado ? (
                                  <Loader2 size={13} className="girando" aria-hidden="true" />
                                ) : (
                                  iconePorFormato(fmt.id)
                                )}
                                <span>.{fmt.id}</span>
                              </button>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          role="menuitem"
                          className="prancha-card-zip-btn"
                          disabled={baixandoItem === `${preset.id}-zip`}
                          onClick={() => baixarPresetZip(preset)}
                        >
                          {baixandoItem === `${preset.id}-zip` ? (
                            <Loader2 size={14} className="girando" aria-hidden="true" />
                          ) : (
                            <Archive size={14} aria-hidden="true" />
                          )}
                          <span>Todos os formatos (.zip)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* 4. Central Interativa de Downloads (qualquer combinação × qualquer formato) */}
      <div className="prancha-subbloco">
        <div className="prancha-subbloco-topo">
          <h3 className="prancha-subtitulo">
            Central de downloads — monte e baixe qualquer variante
          </h3>
          <span className="prancha-subbloco-dica">
            Combine composição, variante cromática e fundo para gerar arquivos vetoriais ou de alta resolução
          </span>
        </div>

        <div className="prancha-estudio" data-testid="estudio-download-marca">
          <div className="prancha-estudio-controles">
            <div className="prancha-estudio-grupo">
              <span className="prancha-estudio-rotulo">1. Composição / Versão</span>
              <div className="prancha-opcoes-lista" role="group" aria-label="Composição da logomarca">
                {COMPOSICOES_ESTUDIO.map((comp) => {
                  const ativo = comp.id === composicaoId;
                  return (
                    <button
                      key={comp.id}
                      type="button"
                      className={`prancha-opcao-btn ${ativo ? 'prancha-opcao-ativa' : ''}`}
                      aria-pressed={ativo}
                      onClick={() => setComposicaoId(comp.id)}
                    >
                      {comp.rotulo}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="prancha-estudio-grupo">
              <span className="prancha-estudio-rotulo">2. Variante cromática</span>
              <div className="prancha-opcoes-lista" role="group" aria-label="Variante cromática da logomarca">
                {VARIANTES_ESTUDIO.map((varItem) => {
                  const ativo = varItem.id === varianteEstudio;
                  return (
                    <button
                      key={varItem.id}
                      type="button"
                      className={`prancha-opcao-btn ${ativo ? 'prancha-opcao-ativa' : ''}`}
                      aria-pressed={ativo}
                      onClick={() => setVarianteEstudio(varItem.id)}
                    >
                      <span
                        className="prancha-opcao-amostra"
                        style={{ backgroundColor: varItem.amostra }}
                        aria-hidden="true"
                      />
                      <span>{varItem.rotulo}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="prancha-estudio-grupo">
              <span className="prancha-estudio-rotulo">3. Fundo do arquivo</span>
              <div className="prancha-opcoes-lista" role="group" aria-label="Fundo do arquivo exportado">
                {FUNDOS_ESTUDIO.map((fundo) => {
                  const ativo = fundo.id === fundoEstudio;
                  return (
                    <button
                      key={fundo.id}
                      type="button"
                      className={`prancha-opcao-btn ${ativo ? 'prancha-opcao-ativa' : ''}`}
                      aria-pressed={ativo}
                      onClick={() => setFundoEstudio(fundo.id)}
                    >
                      {fundo.rotulo}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="prancha-estudio-saida">
            <div
              className={`prancha-estudio-preview ${classeFundoPreviewEstudio}`}
              aria-label="Pré-visualização da versão selecionada"
            >
              {composicaoSelecionada.modo === 'app-icone' ? (
                <div
                  className={`prancha-app-icone prancha-app-icone-grande ${
                    varianteEstudio === 'clara' || varianteEstudio === 'branca'
                      ? 'prancha-app-icone-escuro'
                      : 'prancha-app-icone-claro'
                  }`}
                >
                  <LogoSigap
                    modo="emblema"
                    variante={varianteEstudio}
                    tamanho="lg"
                  />
                </div>
              ) : (
                <LogoSigap
                  modo={composicaoSelecionada.modo}
                  variante={varianteEstudio}
                  tamanho="lg"
                  simplificado={Boolean(composicaoSelecionada.simplificado)}
                  divisorVertical={composicaoSelecionada.modo === 'horizontal'}
                />
              )}
            </div>

            <div className="prancha-estudio-meta">
              <span className="celula-mono">
                {montarNomeArquivoLogo(opcoesEstudio, 'svg').replace(/\.svg$/, '.*')}
              </span>
              <span>
                {varianteEstudio === 'branca' || varianteEstudio === 'clara'
                  ? 'PNG, SVG, EPS, AI e WebP mantêm transparência no modo automático; JPG e PDF recebem contraste verde-floresta.'
                  : 'Vetores editáveis em qualquer escala (SVG, PDF, EPS, AI) e imagens de alta densidade (PNG, JPG, WebP).'}
              </span>
            </div>

            <div className="prancha-estudio-formatos">
              {FORMATOS_LOGO_META.map((fmt) => {
                const ocupado = baixandoItem === `estudio-${fmt.id}`;
                return (
                  <button
                    key={fmt.id}
                    type="button"
                    className="prancha-formato-btn"
                    disabled={ocupado}
                    onClick={() => baixarEstudioFormato(fmt.id)}
                    title={fmt.descricao}
                    data-testid={`btn-estudio-${fmt.id}`}
                  >
                    {ocupado ? (
                      <Loader2 size={15} className="girando" aria-hidden="true" />
                    ) : (
                      iconePorFormato(fmt.id)
                    )}
                    <strong>{fmt.rotulo}</strong>
                  </button>
                );
              })}

              <button
                type="button"
                className="prancha-formato-btn prancha-formato-btn-zip"
                disabled={baixandoItem === 'estudio-zip'}
                onClick={baixarEstudioZip}
                data-testid="btn-estudio-zip"
              >
                {baixandoItem === 'estudio-zip' ? (
                  <Loader2 size={15} className="girando" aria-hidden="true" />
                ) : (
                  <Archive size={15} aria-hidden="true" />
                )}
                <strong>Baixar todos (.zip)</strong>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Paleta Cromática da Marca & Tipografia */}
      <div className="prancha-dupla">
        <div className="prancha-painel">
          <h3 className="prancha-subtitulo">Paleta cromática oficial (cores chapadas)</h3>
          <div className="prancha-paleta-grade">
            {CORES_OFICIAIS_MARCA.map((cor) => (
              <div key={cor.hex} className="prancha-cor-cartao">
                <span
                  className={`prancha-cor-amostra ${cor.escuro ? 'prancha-cor-amostra-escura' : 'prancha-cor-amostra-clara'}`}
                  style={{ backgroundColor: cor.hex }}
                  aria-hidden="true"
                >
                  <code>{cor.hex}</code>
                </span>
                <strong>{cor.nome}</strong>
                <span>{cor.uso}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="prancha-painel prancha-papel-arquitetonico">
          <h3 className="prancha-subtitulo">Tipografia e hierarquia nominal</h3>
          <div className="prancha-tipografia-amostra">
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">Principal · Plus Jakarta Sans / Manrope ExtraBold</span>
              <p className="prancha-tipo-sigap">SIGAP</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">Subtítulo · Manrope SemiBold (Caixa alta espaçada)</span>
              <p className="prancha-tipo-sub">SISTEMA DE GESTÃO DE ACHADOS &amp; PERDIDOS</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">Vínculo · Manrope Medium</span>
              <p className="prancha-tipo-campus">IFRN • CAMPUS NATAL – CENTRO HISTÓRICO</p>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Aplicações em Contexto */}
      <div className="prancha-subbloco">
        <h3 className="prancha-subtitulo">Aplicações em fundos e sistema digital</h3>
        <div className="prancha-aplicacoes-grade">
          <div className="prancha-aplicacao-cartao prancha-fundo-verde-floresta">
            <span className="prancha-aplicacao-rotulo prancha-rotulo-claro">Sobre fundo verde (#075234)</span>
            <LogoSigap modo="completo" variante="clara" tamanho="md" />
          </div>

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Sobre branco arquitetônico (#F5F5EF)</span>
            <LogoSigap modo="completo" variante="padrao" tamanho="md" />
          </div>

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Em cabeçalho de sistema digital</span>
            <div className="prancha-cabecalho-mockup">
              <span className="prancha-cabecalho-ifrn">IFRN · Centro Histórico</span>
              <div className="prancha-cabecalho-selo">
                <LogoSigap modo="horizontal" variante="clara" tamanho="sm" divisorVertical />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
