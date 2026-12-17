import {
  Archive,
  Ban,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDashed,
  Download,
  FileCode2,
  FileImage,
  FileText,
  Landmark,
  Loader2,
  PenTool,
  Ruler,
  ShieldAlert,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ARQUIVO_MANUAL_IDENTIDADE_PDF,
  LOGO_INSTAGRAM_SIGAP_CONFIG,
  PALETA_SIGAP,
} from '../config/identidadeVisual';
import { CAMPUS_NOME, SALA_ENTREGA } from '../config/instituicao';
import {
  PALETA_EXPORTACAO_SIGAP,
  PATHS_ARCO_COMPLETO,
  PATHS_TRILHOS_COMPLETO,
  PATH_FACHADA_COMPLETA,
  PATH_PINO_SIGAP,
  type ModoLogoSigap,
  type VarianteLogoSigap,
  obterCamadasEmblemaEstaticoSigap,
} from '../config/marcaSigapVetores';
import {
  EXTRAS_KIT_COMPLETO,
  FORMATOS_LOGO_META,
  type FormatoLogo,
  type FundoExportacaoLogo,
  PRESETS_VERSOES_OFICIAIS,
  type PresetVersaoLogo,
  baixarGuiaIdentidadeVisualPdf,
  criarPacoteZip,
  dispararDownloadArquivo,
  gerarArquivoLogo,
  gerarKitCompletoMarcaZip,
  gerarPacoteZipVersao,
  montarNomeArquivoLogo,
  obterPreviaEstudioLogo,
} from '../utils/exportLogoSigap';
import {
  EmblemaRotundaRadial,
  IlustracaoAcervoRocas,
  IlustracaoFachadaLinear,
  PainelFachadasPatrimonio,
} from './FachadasCampus';
import { LogoSigap } from './LogoSigap';

interface PranchaMarcaSigapProps {
  ocultarCapituloPatrimonio?: boolean;
}

const CAPITULOS_MANUAL = [
  { id: 'manual-conceito', titulo: 'Conceito e Patrimônio' },
  { id: 'manual-construcao', titulo: 'Anatomia do Símbolo' },
  { id: 'manual-diretrizes', titulo: 'Diretrizes de Uso' },
  { id: 'manual-versoes', titulo: 'Versões e Downloads' },
  { id: 'manual-cores', titulo: 'Sistema Cromático' },
  { id: 'manual-tipografia', titulo: 'Tipografia' },
  { id: 'manual-aplicacoes', titulo: 'Aplicações' },
  { id: 'manual-instagram', titulo: 'Perfil do Instagram' },
] as const;

const CORES_NUCLEO_MARCA = [
  {
    nome: 'Verde profundo',
    hex: PALETA_SIGAP.verdeProfundo,
    fundo: PALETA_SIGAP.verdeProfundo,
    papel: 'Barra lateral, superfícies escuras e texto principal',
    escuro: true,
  },
  {
    nome: 'Verde histórico',
    hex: PALETA_SIGAP.verdeHistorico,
    fundo: PALETA_SIGAP.verdeHistorico,
    papel: 'Estrutura da marca, cabeçalhos e destaque institucional',
    escuro: true,
  },
  {
    nome: 'Verde de ação',
    hex: PALETA_SIGAP.verdeAcao,
    fundo: PALETA_SIGAP.verdeAcao,
    papel: 'Ações primárias, seleções, ícones e sinalização',
    escuro: true,
    precisaPilulaContraste: true,
  },
  {
    nome: 'Branco',
    hex: PALETA_SIGAP.branco,
    fundo: PALETA_SIGAP.branco,
    papel: 'Cartões, formulários e contraste limpo',
    escuro: false,
  },
  {
    nome: 'Cinza neutro',
    hex: PALETA_SIGAP.cinzaNeutro,
    fundo: PALETA_SIGAP.cinzaNeutro,
    papel: 'Fundo base da interface no tema claro',
    escuro: false,
  },
  {
    nome: 'Areia arquitetônica',
    hex: PALETA_SIGAP.areiaArquitetonica,
    fundo: PALETA_SIGAP.areiaArquitetonica,
    papel: 'Apoio complementar em papéis e selos editoriais',
    escuro: false,
  },
  {
    nome: 'Vermelho institucional',
    hex: PALETA_SIGAP.vermelhoInstitucional,
    fundo: PALETA_SIGAP.vermelhoInstitucional,
    papel: 'Cor normativa da marca (pino, bordas e acento pontual)',
    escuro: true,
  },
  {
    nome: 'Vermelho complementar',
    hex: PALETA_SIGAP.vermelhoComplementar,
    fundo: PALETA_SIGAP.vermelhoComplementar,
    papel: 'Token de texto AA e selos sobre fundo claro',
    escuro: true,
  },
  {
    nome: 'Vermelho claro (adaptado)',
    hex: PALETA_SIGAP.vermelhoClaro,
    fundo: PALETA_SIGAP.vermelhoClaro,
    papel: 'Token adaptado da interface sobre verde profundo no tema escuro',
    escuro: false,
  },
] as const;

const CORES_SISTEMA_APOIO = [
  {
    nome: 'Sucesso (Via Livre)',
    hex: PALETA_SIGAP.verdeAcao,
    fundo: PALETA_SIGAP.verdeAcao,
    papel: 'Confirmações, entregas concluídas e estados positivos',
    escuro: true,
    precisaPilulaContraste: true,
  },
  {
    nome: 'Alerta (Atenção)',
    hex: PALETA_SIGAP.ambar,
    fundo: PALETA_SIGAP.ambar,
    papel: 'Avisos operacionais e prazos próximos ao vencimento',
    escuro: true,
  },
  {
    nome: 'Erro & Sinalizador',
    hex: PALETA_SIGAP.vermelhoInstitucional,
    fundo: PALETA_SIGAP.vermelhoInstitucional,
    papel: 'Erros críticos, exclusões e detalhe pontual da marca',
    escuro: true,
  },
  {
    nome: 'Informação Patrimonial',
    hex: PALETA_SIGAP.azulPatrimonio,
    fundo: PALETA_SIGAP.azulPatrimonio,
    papel: 'Estados informativos, conferência e trilhas auxiliares',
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
  { id: 'logo-instagram', rotulo: 'Perfil Instagram (1080×1080)', modo: 'logo-instagram' },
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
  { id: 'padrao', rotulo: 'Padrão oficial', amostra: PALETA_SIGAP.verdeHistorico },
  { id: 'clara', rotulo: 'Clara (fundos escuros)', amostra: PALETA_SIGAP.verdeDestaqueEscuro },
  { id: 'mono-verde', rotulo: 'Monocromática verde', amostra: PALETA_SIGAP.verdeHistorico },
  { id: 'branca', rotulo: 'Branca pura', amostra: PALETA_SIGAP.branco },
  { id: 'preta', rotulo: 'Preta (ofícios)', amostra: PALETA_SIGAP.pretoOficio },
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
            <div className="prancha-micro-64">
              <LogoSigap modo="emblema" variante="padrao" tamanho="md" />
            </div>
            <span>64 px</span>
          </div>
          <div className="prancha-escala-chip">
            <div className="prancha-micro-32">
              <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
            </div>
            <span>32 px</span>
          </div>
          <div className="prancha-escala-chip">
            <div className="prancha-micro-16">
              <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
            </div>
            <span>16 px</span>
          </div>
        </div>
      );
  }
}

/**
 * Manual Completo da Marca e Identidade Visual do SIGAP ("Entre Trilhos e Memórias"):
 * reúne o contexto patrimonial (Prédio Histórico + Rotunda das Rocas),
 * a anatomia do símbolo, as diretrizes normativas de uso (área de proteção, redução mínima e proibições),
 * todas as 8 versões oficiais com download em SVG, PDF, EPS, AI, PNG, JPG, WebP e ZIP,
 * o sistema cromático unificado, tipografia e aplicações digitais.
 */
export function PranchaMarcaSigap({
  ocultarCapituloPatrimonio = false,
}: PranchaMarcaSigapProps) {
  const [cartaoMenuAberto, setCartaoMenuAberto] = useState<string | null>(null);
  const [popoverAcima, setPopoverAcima] = useState(false);
  const [composicaoId, setComposicaoId] = useState<string>('completo');
  const [varianteEstudio, setVarianteEstudio] = useState<VarianteLogoSigap>('padrao');
  const [fundoEstudio, setFundoEstudio] = useState<FundoExportacaoLogo>('auto');
  const [exibirGuiaCircularInstagram, setExibirGuiaCircularInstagram] = useState(false);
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
    const totalArquivos =
      (PRESETS_VERSOES_OFICIAIS.length + EXTRAS_KIT_COMPLETO.length) *
      FORMATOS_LOGO_META.length;
    setBaixandoItem('kit-completo');
    setProgressoKit({ atual: 0, total: totalArquivos });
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

  async function baixarAvatarInstagram(
    variante: VarianteLogoSigap,
    formato: 'png' | 'svg'
  ) {
    const chave = `instagram-${variante}-${formato}`;
    setBaixandoItem(chave);
    try {
      const opcoes = {
        modo: 'logo-instagram' as const,
        variante,
        fundo: 'aplicado' as const,
      };
      const blob = await gerarArquivoLogo(opcoes, formato);
      const nomeArquivo = montarNomeArquivoLogo(opcoes, formato);
      dispararDownloadArquivo(blob, nomeArquivo);
      setMensagemStatus(`Arquivo ${nomeArquivo} (1080 × 1080 px) baixado com sucesso.`);
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarAvatarInstagramZip() {
    setBaixandoItem('instagram-zip');
    try {
      const formatos: FormatoLogo[] = ['png', 'svg', 'pdf', 'eps', 'ai', 'jpg', 'webp'];
      const entradas = [];
      for (const fmt of formatos) {
        const arqPrincipal = await gerarArquivoLogo(
          { modo: 'logo-instagram', variante: 'clara', fundo: 'aplicado' },
          fmt
        );
        const arqContraste = await gerarArquivoLogo(
          { modo: 'logo-instagram', variante: 'padrao', fundo: 'aplicado' },
          fmt
        );
        entradas.push(
          {
            caminho: `sigap-logo-instagram/principal/sigap-logo-instagram-principal.${fmt}`,
            dados: new Uint8Array(await arqPrincipal.arrayBuffer()),
          },
          {
            caminho: `sigap-logo-instagram/contraste-claro/sigap-logo-instagram-contraste.${fmt}`,
            dados: new Uint8Array(await arqContraste.arrayBuffer()),
          }
        );
      }
      const pacote = criarPacoteZip(entradas);
      dispararDownloadArquivo(pacote, 'sigap-logo-instagram-kit.zip');
      setMensagemStatus(
        'Pacote sigap-logo-instagram-kit.zip baixado com as versões principal e contraste (PNG 1080×1080, SVG e formatos vetoriais).'
      );
    } finally {
      setBaixandoItem(null);
    }
  }

  async function baixarGuiaVisualPdf() {
    setBaixandoItem('guia-visual-pdf');
    try {
      await baixarGuiaIdentidadeVisualPdf();
      setMensagemStatus(
        `Guia da Identidade Visual (${ARQUIVO_MANUAL_IDENTIDADE_PDF}) baixado com sucesso.`
      );
    } catch (err) {
      setMensagemStatus(
        err instanceof Error ? err.message : 'Não foi possível baixar o Guia da Identidade Visual.'
      );
    } finally {
      setBaixandoItem(null);
    }
  }

  function rolarParaCapitulo(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  const previaEstudio = obterPreviaEstudioLogo(opcoesEstudio);
  const classePranchetaOrientacao =
    composicaoSelecionada.modo === 'logo-instagram'
      ? 'prancha-prancheta-instagram'
      : previaEstudio.orientacao === 'quadrada'
        ? 'prancha-prancheta-quadrada'
        : previaEstudio.orientacao === 'vertical'
          ? 'prancha-prancheta-vertical'
          : 'prancha-prancheta-horizontal';

  const classePranchetaFundo =
    previaEstudio.fundoSvg !== null
      ? 'prancha-prancheta-solida'
      : previaEstudio.fundoEscuroPrevia
        ? 'prancha-palco-xadrez-escuro prancha-prancheta-transparente'
        : 'prancha-palco-xadrez prancha-prancheta-transparente';

  const capitulosVisiveis = (
    ocultarCapituloPatrimonio
      ? CAPITULOS_MANUAL.filter((c) => c.id !== 'manual-conceito')
      : CAPITULOS_MANUAL
  ).map((cap, idx) => ({
    ...cap,
    numero: String(idx + 1).padStart(2, '0'),
  }));

  const numeroPorId = (id: string) =>
    capitulosVisiveis.find((c) => c.id === id)?.numero ?? '01';

  return (
    <section
      className="sobre-secao-bloco prancha-secao"
      aria-labelledby="prancha-marca-titulo"
      data-testid="prancha-marca-sigap"
    >
      <div className="prancha-topo-barra">
        <div>
          <p className="prancha-manual-kicker">
            Manual Oficial da Marca &amp; Identidade Visual
          </p>
          <div className="sobre-cabecalho-cartao prancha-cabecalho-sem-margem">
            <BookOpenCheck size={19} className="sobre-icone" aria-hidden="true" />
            <h2 id="prancha-marca-titulo" className="sobre-subtitulo-cartao">
              Manual da Marca SIGAP — &ldquo;Entre Trilhos e Memórias&rdquo;
            </h2>
          </div>
        </div>

        <div className="prancha-topo-acoes">
          <button
            type="button"
            className="btn-secundario prancha-btn-kit"
            onClick={baixarGuiaVisualPdf}
            disabled={baixandoItem === 'guia-visual-pdf'}
            data-testid="btn-baixar-guia-identidade-pdf"
          >
            {baixandoItem === 'guia-visual-pdf' ? (
              <Loader2 size={16} className="girando" aria-hidden="true" />
            ) : (
              <FileText size={16} aria-hidden="true" />
            )}
            <span>
              {baixandoItem === 'guia-visual-pdf'
                ? 'Baixando PDF…'
                : 'Guia Visual (PDF)'}
            </span>
          </button>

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
      </div>

      <p className="sobre-texto">
        Este manual normatiza o uso da logomarca e da linguagem visual do SIGAP no{' '}
        <strong>{CAMPUS_NOME}</strong>. Em vez de dispersar silhuetas como marcas
        d&apos;água pelas telas operacionais, o patrimônio das Rocas e a arquitetura do
        campus são preservados na seção patrimonial e padronizados aqui para aplicação e
        download em <strong>SVG, PDF, EPS, AI, PNG, JPG e WebP</strong>.
      </p>

      <nav className="manual-indice" aria-label="Capítulos do Manual da Marca SIGAP">
        {capitulosVisiveis.map((cap) => (
          <button
            key={cap.id}
            type="button"
            className="manual-indice-btn"
            onClick={() => rolarParaCapitulo(cap.id)}
          >
            <span className="manual-indice-num">{cap.numero}</span>
            <span>{cap.titulo}</span>
          </button>
        ))}
      </nav>

      {mensagemStatus && (
        <div className="prancha-status-download" role="status" aria-live="polite">
          <Check size={16} aria-hidden="true" />
          <span>{mensagemStatus}</span>
        </div>
      )}

      {!ocultarCapituloPatrimonio && (
        <article id="manual-conceito" className="manual-capitulo">
          <header className="manual-capitulo-cabecalho">
            <span className="manual-capitulo-num">{numeroPorId('manual-conceito')}</span>
            <div>
              <h3 className="manual-capitulo-titulo">
                Conceito e Patrimônio Arquitetônico — &ldquo;Entre Trilhos e Memórias&rdquo;
              </h3>
              <p className="manual-capitulo-desc">
                O espaço onde hoje funciona o <strong>{CAMPUS_NOME}</strong> preserva
                vínculo histórico com a trajetória ferroviária do bairro das Rocas e de
                Natal. A identidade visual do SIGAP traduz percurso, encontro e
                pertencimento até a devolução dos pertences na {SALA_ENTREGA}.
              </p>
            </div>
          </header>

          <PainelFachadasPatrimonio />

          <div className="sobre-patrimonio-galeria">
            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <EmblemaRotundaRadial className="sobre-patrimonio-svg" />
              </div>
              <h4>Geometria Radial da Rotunda</h4>
              <p>
                Arcos concêntricos e eixos radiais inspirados na Rotunda Ferroviária das
                Rocas representam a convergência de cada item catalogado até seu dono.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoAcervoRocas className="sobre-patrimonio-svg" />
              </div>
              <h4>Acervo sob o Arco</h4>
              <p>
                Objetos pessoais com etiqueta SIG-XXXX são enquadrados pela arcada da
                Rotunda e conduzidos por trilhos paralelos até a {SALA_ENTREGA}.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoFachadaLinear className="sobre-patrimonio-svg" />
              </div>
              <h4>Simetria e Ritmo Arquitetônico</h4>
              <p>
                A modulação de janelas, cornijas horizontais e entrada em arco do Prédio
                Histórico orienta as linhas, seções e bordas do sistema.
              </p>
            </article>
          </div>
        </article>
      )}

      {/* Anatomia do Símbolo */}
      <article id="manual-construcao" className="manual-capitulo">
        <header className="manual-capitulo-cabecalho">
          <span className="manual-capitulo-num">{numeroPorId('manual-construcao')}</span>
          <div>
            <h3 className="manual-capitulo-titulo">
              Assinatura Oficial &amp; Anatomia do Símbolo
            </h3>
            <p className="manual-capitulo-desc">
              A marca sintetiza em geometria modular e cores chapadas a arcada de 3 vãos
              do Campus, a coroa radial de 4 módulos da Rotunda das Rocas, o marcador de
              localização integrado ao fecho superior e os trilhos convergentes de retorno.
            </p>
          </div>
        </header>

        <div className="prancha-hero prancha-papel-arquitetonico">
          <div className="prancha-hero-principal">
            <LogoSigap modo="completo" variante="padrao" tamanho="xl" />
          </div>
          <div className="prancha-hero-lema" aria-label="Lema operacional da marca">
            <span>ENCONTRE.</span>
            <span>IDENTIFIQUE.</span>
            <span>RECUPERE.</span>
          </div>
        </div>

        <div className="prancha-subbloco">
          <h4 className="prancha-subtitulo">Equação construtiva do símbolo autônomo</h4>
          <div className="prancha-equacao" role="list" aria-label="Etapas de construção do símbolo SIGAP">
            <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
              <div className="prancha-equacao-figura">
                <svg viewBox="24 34 72 42" className="prancha-peca-svg" fill="none" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d={PATH_FACHADA_COMPLETA}
                    fill={PALETA_EXPORTACAO_SIGAP.padrao.primaria}
                  />
                </svg>
              </div>
              <strong>Arquitetura &amp; Rotunda</strong>
              <span>Arcada simétrica com 3 vãos</span>
            </div>

            <span className="prancha-operador" aria-hidden="true">+</span>

            <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
              <div className="prancha-equacao-figura">
                <svg viewBox="10 12 100 44" className="prancha-peca-svg" fill="none" aria-hidden="true">
                  {PATHS_ARCO_COMPLETO.map((seg, idx) => (
                    <path
                      key={idx}
                      d={seg.d}
                      fill={PALETA_EXPORTACAO_SIGAP.padrao[seg.cor]}
                    />
                  ))}
                </svg>
              </div>
              <strong>Coroa das Rocas</strong>
              <span>4 módulos radiais concêntricos</span>
            </div>

            <span className="prancha-operador" aria-hidden="true">+</span>

            <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
              <div className="prancha-equacao-figura">
                <svg viewBox="10 66 86 44" className="prancha-peca-svg" fill="none" aria-hidden="true">
                  {PATHS_TRILHOS_COMPLETO.map((tr, idx) => (
                    <path
                      key={idx}
                      d={tr.d}
                      fill={PALETA_EXPORTACAO_SIGAP.padrao[tr.cor]}
                    />
                  ))}
                </svg>
              </div>
              <strong>Ferrovia e Conexão</strong>
              <span>Trilhos convergentes e retorno</span>
            </div>

            <span className="prancha-operador" aria-hidden="true">+</span>

            <div className="prancha-equacao-item prancha-papel-arquitetonico" role="listitem">
              <div className="prancha-equacao-figura">
                <svg viewBox="40 2 40 38" className="prancha-peca-svg prancha-peca-pino" fill="none" aria-hidden="true">
                  <path
                    fillRule="evenodd"
                    clipRule="evenodd"
                    d={PATH_PINO_SIGAP}
                    fill={PALETA_EXPORTACAO_SIGAP.padrao.destaque}
                  />
                  <circle cx="60" cy="18" r="2.2" fill={PALETA_EXPORTACAO_SIGAP.padrao.detalheVermelho} />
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
      </article>

      <article id="manual-diretrizes" className="manual-capitulo">
        <header className="manual-capitulo-cabecalho">
          <span className="manual-capitulo-num">{numeroPorId('manual-diretrizes')}</span>
          <div>
            <h3 className="manual-capitulo-titulo">
              Diretrizes Normativas — Área de Proteção, Redução Mínima e Boas Práticas
            </h3>
            <p className="manual-capitulo-desc">
              Regras de proteção espacial, escalas mínimas e proibições gráficas para
              preservar a clareza da marca em cartazes, ofícios, cabeçalhos digitais e
              etiquetas da {SALA_ENTREGA}.
            </p>
          </div>
        </header>

        <div className="manual-normas-grade">
          <div className="manual-norma-painel prancha-papel-arquitetonico">
            <div className="manual-norma-topo">
              <Ruler size={16} aria-hidden="true" />
              <strong>Área de proteção (zona de respiro = 1x)</strong>
            </div>
            <p className="manual-norma-texto">
              A unidade modular <strong>x</strong> corresponde a 1/4 da altura do emblema
              principal. Nenhum texto, selo, borda ou elemento decorativo deve invadir a
              margem mínima de <strong>1x</strong> ao redor da assinatura.
            </p>
            <div className="manual-respiro-diagrama" aria-label="Diagrama da área de proteção 1x ao redor da logo SIGAP">
              <span className="manual-respiro-cota manual-cota-topo">1x</span>
              <span className="manual-respiro-cota manual-cota-baixo">1x</span>
              <span className="manual-respiro-cota manual-cota-esq">1x</span>
              <span className="manual-respiro-cota manual-cota-dir">1x</span>
              <div className="manual-respiro-caixa">
                <LogoSigap modo="horizontal" variante="padrao" tamanho="md" />
              </div>
            </div>
          </div>

          <div className="manual-norma-painel">
            <div className="manual-norma-topo">
              <Landmark size={16} aria-hidden="true" />
              <strong>Redução mínima recomendada</strong>
            </div>
            <p className="manual-norma-texto">
              A partir de <strong>64 px</strong> (ou <strong>20 mm</strong> no impresso), aplica-se
              o emblema completo. Entre <strong>16 px e 32 px</strong> (ou <strong>6–12 mm</strong>),
              utilize a versão simplificada para garantir leitura nítida em favicons e menu lateral recolhido.
            </p>
            <div className="manual-reducao-lista">
              <div className="manual-reducao-item prancha-papel-arquitetonico">
                <LogoSigap modo="completo" variante="padrao" tamanho="sm" />
                <div>
                  <strong>Assinatura completa</strong>
                  <span className="celula-mono">Digital: 140 px · Impresso: 38 mm</span>
                </div>
              </div>
              <div className="manual-reducao-item prancha-papel-arquitetonico">
                <div className="prancha-micro-64">
                  <LogoSigap modo="emblema" variante="padrao" tamanho="md" />
                </div>
                <div>
                  <strong>Símbolo completo (64 px+)</strong>
                  <span className="celula-mono">Digital: 64 px · Impresso: 20 mm</span>
                </div>
              </div>
              <div className="manual-reducao-item prancha-papel-arquitetonico">
                <div className="prancha-reducao-micro-par">
                  <div className="prancha-micro-32">
                    <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
                  </div>
                  <div className="prancha-micro-16">
                    <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
                  </div>
                </div>
                <div>
                  <strong>Símbolo simplificado (32 px / 16 px)</strong>
                  <span className="celula-mono">Digital: 32 px &amp; 16 px · Impresso: 10–6 mm</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="manual-regras-grade" aria-label="Comparativo entre usos corretos e proibidos">
          <div className="manual-regra-card manual-regra-ok">
            <div className="manual-regra-cabeca">
              <CheckCircle2 size={16} aria-hidden="true" />
              <strong>Usar com fundo limpo e contraste direto</strong>
            </div>
            <p>
              Aplique a versão padrão sobre branco (#FFFFFF) ou cinza neutro (#F4F6F8) e a versão
              clara/branca sobre verde profundo (#102C22) ou histórico (#174C36), garantindo contraste AA.
            </p>
          </div>

          <div className="manual-regra-card manual-regra-ok">
            <div className="manual-regra-cabeca">
              <CheckCircle2 size={16} aria-hidden="true" />
              <strong>Preservar proporção e versão simplificada</strong>
            </div>
            <p>
              Redimensione sempre de forma proporcional e utilize o emblema simplificado
              para favicons, avatares compactos e botões de barra lateral recolhida.
            </p>
          </div>

          <div className="manual-regra-card manual-regra-nao">
            <div className="manual-regra-cabeca">
              <Ban size={16} aria-hidden="true" />
              <strong>Não dispersar marcas d&apos;água atrás de textos</strong>
            </div>
            <p>
              Evite espalhar silhuetas das fachadas ou o símbolo da marca como fundo de
              tabelas, formulários e cabeçalhos operacionais onde prejudicam a leitura.
            </p>
          </div>

          <div className="manual-regra-card manual-regra-nao">
            <div className="manual-regra-cabeca">
              <ShieldAlert size={16} aria-hidden="true" />
              <strong>Não distorcer nem adulterar as cores oficiais</strong>
            </div>
            <p>
              Nunca estique o emblema, rotacione o conjunto, aplique sombras pesadas ou
              substitua o verde institucional por combinações fora da paleta normativa.
            </p>
          </div>
        </div>
      </article>

      <article id="manual-versoes" className="manual-capitulo" ref={gradeRef}>
        <header className="manual-capitulo-cabecalho">
          <span className="manual-capitulo-num">{numeroPorId('manual-versoes')}</span>
          <div>
            <h3 className="manual-capitulo-titulo">
              Versões Oficiais &amp; Central de Downloads (8 aplicações normativas)
            </h3>
            <p className="manual-capitulo-desc">
              Baixe cada versão diretamente em <strong>SVG, PDF, EPS, AI, PNG, JPG, WebP</strong> ou
              pacote <strong>.zip</strong>, ou monte sua combinação personalizada abaixo.
            </p>
          </div>
        </header>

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

        <div className="prancha-subbloco">
          <div className="prancha-subbloco-topo">
            <h4 className="prancha-subtitulo">
              Central de downloads — monte e baixe qualquer variante
            </h4>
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
                        onClick={() => {
                          setComposicaoId(comp.id);
                          if (comp.id === 'logo-instagram') {
                            setVarianteEstudio('clara');
                            setFundoEstudio('aplicado');
                          }
                        }}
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
              <div className="prancha-estudio-barra-previa">
                <span
                  className="prancha-estudio-proporcao-info"
                  data-testid="estudio-proporcao-info"
                >
                  {composicaoSelecionada.rotulo} · {previaEstudio.dimensoesRotulo} ·{' '}
                  {previaEstudio.proporcaoRotulo}
                </span>

                {previaEstudio.areaSeguraInstagram && (
                  <button
                    type="button"
                    className={`prancha-guia-toggle-btn ${exibirGuiaCircularInstagram ? 'prancha-guia-toggle-ativo' : ''}`}
                    aria-pressed={exibirGuiaCircularInstagram}
                    onClick={() => setExibirGuiaCircularInstagram((v) => !v)}
                    data-testid="toggle-guia-circular-instagram"
                  >
                    <CircleDashed size={15} aria-hidden="true" />
                    <span>Guia circular (80%)</span>
                  </button>
                )}
              </div>

              <div
                className="prancha-estudio-preview"
                aria-label="Pré-visualização da versão selecionada"
              >
                <div
                  className={`prancha-estudio-prancheta ${classePranchetaOrientacao} ${classePranchetaFundo}`}
                  data-orientacao={previaEstudio.orientacao}
                  data-composicao={composicaoSelecionada.id}
                  data-testid="estudio-prancheta"
                >
                  <svg
                    viewBox={`0 0 ${previaEstudio.largura} ${previaEstudio.altura}`}
                    className="prancha-estudio-svg"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    role="img"
                    aria-label={`Pré-visualização fiel de ${composicaoSelecionada.rotulo} (${varianteEstudio})`}
                  >
                    {previaEstudio.fundoSvg && (
                      <rect
                        width={previaEstudio.largura}
                        height={previaEstudio.altura}
                        fill={previaEstudio.fundoSvg}
                      />
                    )}

                    {previaEstudio.geometria.caixaIcone && (
                      <rect
                        x={previaEstudio.geometria.caixaIcone.x}
                        y={previaEstudio.geometria.caixaIcone.y}
                        width={previaEstudio.geometria.caixaIcone.tamanho}
                        height={previaEstudio.geometria.caixaIcone.tamanho}
                        rx={previaEstudio.geometria.caixaIcone.raio}
                        fill={previaEstudio.geometria.caixaIcone.fill}
                        stroke={previaEstudio.geometria.caixaIcone.stroke}
                        strokeWidth={1.5}
                      />
                    )}

                    <g
                      transform={`translate(${previaEstudio.geometria.emblemaX.toFixed(2)} ${previaEstudio.geometria.emblemaY.toFixed(2)}) scale(${previaEstudio.geometria.emblemaEscala})`}
                    >
                      {previaEstudio.camadas.map((camada, idx) =>
                        camada.kind === 'path' ? (
                          <path
                            key={`prev-p-${idx}`}
                            d={camada.d}
                            fill={camada.fill}
                            fillRule={camada.fillRule}
                            clipRule={camada.fillRule}
                          />
                        ) : (
                          <circle
                            key={`prev-c-${idx}`}
                            cx={camada.cx}
                            cy={camada.cy}
                            r={camada.r}
                            fill={camada.fill}
                          />
                        )
                      )}
                    </g>

                    {previaEstudio.geometria.divisorVertical && (
                      <rect
                        x={previaEstudio.geometria.divisorVertical.x}
                        y={previaEstudio.geometria.divisorVertical.y}
                        width={previaEstudio.geometria.divisorVertical.largura}
                        height={previaEstudio.geometria.divisorVertical.altura}
                        fill={previaEstudio.geometria.divisorVertical.cor}
                        opacity={previaEstudio.geometria.divisorVertical.opacidade}
                      />
                    )}

                    {previaEstudio.geometria.divisorHorizontal && (
                      <rect
                        x={previaEstudio.geometria.divisorHorizontal.x}
                        y={previaEstudio.geometria.divisorHorizontal.y}
                        width={previaEstudio.geometria.divisorHorizontal.largura}
                        height={previaEstudio.geometria.divisorHorizontal.altura}
                        fill={previaEstudio.geometria.divisorHorizontal.cor}
                        opacity={previaEstudio.geometria.divisorHorizontal.opacidade}
                      />
                    )}

                    {previaEstudio.geometria.textos.map((t, idx) => {
                      const familiaFonte =
                        t.texto === 'SIGAP'
                          ? previaEstudio.fontes.marca
                          : t.peso >= 700
                            ? previaEstudio.fontes.titulo
                            : previaEstudio.fontes.corpo;
                      return (
                        <text
                          key={`prev-t-${idx}`}
                          x={t.x}
                          y={t.y}
                          fill={t.cor}
                          fontFamily={familiaFonte}
                          fontSize={t.tamanho}
                          fontWeight={t.peso}
                          letterSpacing={t.espacamento}
                          textAnchor={t.alinhamento === 'center' ? 'middle' : 'start'}
                        >
                          {t.texto}
                        </text>
                      );
                    })}

                    {previaEstudio.areaSeguraInstagram && exibirGuiaCircularInstagram && (
                      <g
                        className="prancha-guia-instagram-overlay"
                        pointerEvents="none"
                        data-testid="guia-circular-overlay"
                      >
                        <circle
                          cx={previaEstudio.areaSeguraInstagram.centro}
                          cy={previaEstudio.areaSeguraInstagram.centro}
                          r={previaEstudio.areaSeguraInstagram.raioRecorte}
                          fill="none"
                          stroke={previaEstudio.areaSeguraInstagram.corGuia}
                          strokeOpacity={0.38}
                          strokeWidth={4}
                        />
                        <circle
                          cx={previaEstudio.areaSeguraInstagram.centro}
                          cy={previaEstudio.areaSeguraInstagram.centro}
                          r={previaEstudio.areaSeguraInstagram.raioSegura}
                          fill="none"
                          stroke={previaEstudio.areaSeguraInstagram.corGuia}
                          strokeOpacity={0.92}
                          strokeWidth={5}
                          strokeDasharray="22 14"
                        />
                      </g>
                    )}
                  </svg>
                </div>
              </div>

              <div className="prancha-estudio-meta">
                <span className="celula-mono">
                  {montarNomeArquivoLogo(opcoesEstudio, 'svg').replace(/\.svg$/, '.*')}
                </span>
                <span>
                  {composicaoSelecionada.modo === 'logo-instagram'
                    ? fundoEstudio === 'transparente'
                      ? 'Exportação 1080 × 1080 px (1:1) em fundo transparente com emblema centralizado na área segura circular (Ø 864 px); JPG mantém fundo sólido e nenhum guia é exportado.'
                      : `Exportação finalizada em 1080 × 1080 px (1:1) com fundo ${previaEstudio.fundoSvg ?? '#102C22'} e área segura circular de 80% (Ø 864 px), pronta para upload no Instagram sem guias no arquivo.`
                    : fundoEstudio === 'transparente'
                      ? `Fundo transparente em SVG, PNG, EPS, AI, PDF e WebP (JPG aplica ${previaEstudio.fundoJpg} automaticamente para preservar leitura).`
                      : fundoEstudio === 'aplicado'
                        ? `Fundo sólido institucional (${previaEstudio.fundoSvg}) aplicado em todos os formatos exportados.`
                        : previaEstudio.fundoPdf && previaEstudio.fundoSvg === null
                          ? `SVG, PNG, EPS, AI e WebP mantêm transparência no modo automático; JPG e PDF aplicam ${previaEstudio.fundoPdf} para preservar contraste.`
                          : `SVG, PNG, EPS, AI, PDF e WebP mantêm transparência no modo automático; JPG aplica ${previaEstudio.fundoJpg} automaticamente.`}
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
      </article>

      <div className="prancha-dupla">
        <article id="manual-cores" className="prancha-painel">
          <header className="manual-capitulo-cabecalho manual-capitulo-compacto">
            <span className="manual-capitulo-num">{numeroPorId('manual-cores')}</span>
            <div>
              <h3 className="manual-capitulo-titulo">Sistema Cromático Unificado</h3>
              <p className="manual-capitulo-desc">
                Cores chapadas da marca e apoios institucionais sem competir com o verde dominante.
              </p>
            </div>
          </header>

          <p className="manual-subgrupo-rotulo">Paleta dominante e complementos</p>
          <div className="prancha-paleta-grade">
            {CORES_NUCLEO_MARCA.map((cor) => (
              <div key={cor.nome} className="prancha-cor-cartao">
                <span
                  className={`prancha-cor-amostra ${cor.escuro ? 'prancha-cor-amostra-escura' : 'prancha-cor-amostra-clara'}${'precisaPilulaContraste' in cor && cor.precisaPilulaContraste ? ' prancha-cor-amostra-contraste' : ''}`}
                  style={{ backgroundColor: cor.fundo }}
                  aria-hidden="true"
                >
                  <code>{cor.hex}</code>
                </span>
                <strong>{cor.nome}</strong>
                <span>{cor.papel}</span>
              </div>
            ))}
          </div>

          <p className="manual-subgrupo-rotulo manual-subgrupo-espacado">
            Cores semânticas de interface (WCAG 2.2 AA)
          </p>
          <div className="prancha-paleta-grade">
            {CORES_SISTEMA_APOIO.map((cor) => (
              <div key={cor.nome} className="prancha-cor-cartao">
                <span
                  className={`prancha-cor-amostra ${cor.escuro ? 'prancha-cor-amostra-escura' : 'prancha-cor-amostra-clara'}${'precisaPilulaContraste' in cor && cor.precisaPilulaContraste ? ' prancha-cor-amostra-contraste' : ''}`}
                  style={{ backgroundColor: cor.fundo }}
                  aria-hidden="true"
                >
                  <code>{cor.hex}</code>
                </span>
                <strong>{cor.nome}</strong>
                <span>{cor.papel}</span>
              </div>
            ))}
          </div>

          <p className="manual-subgrupo-rotulo manual-subgrupo-espacado">
            Aplicação Cromática — Tema Claro × Tema Escuro
          </p>
          <div className="prancha-contraste-temas">
            <div className="prancha-tema-card prancha-tema-claro">
              <strong>Tema Claro (Marca Normativa &amp; Texto AA)</strong>
              <p>
                Base neutra em #F4F6F8 com cartões em #FFFFFF e tipografia em #102C22.
                Marca normativa em #C52B40 e texto acessível AA em #1E6B2D / #A61B2B.
              </p>
              <div className="prancha-tema-chips">
                <span className="prancha-tema-chip prancha-tema-chip-verde">Marca #174C36 · Texto #1E6B2D</span>
                <span className="prancha-tema-chip prancha-tema-chip-vermelho-normativo">Marca #C52B40</span>
                <span className="prancha-tema-chip prancha-tema-chip-vermelho">Texto #A61B2B</span>
              </div>
            </div>
            <div className="prancha-tema-card prancha-tema-escuro">
              <strong>Tema Escuro (Superfície Verde Profundo &amp; UI Adaptada)</strong>
              <p>
                Superfície base em #0A1B15 com cartões em #102C22 e leitura em #F4F6F8.
                Tokens adaptados em #9EEAB9 e #F87171 preservam contraste AA sem ofuscamento.
              </p>
              <div className="prancha-tema-chips">
                <span className="prancha-tema-chip prancha-tema-chip-verde">UI #9EEAB9 · Ação #247834</span>
                <span className="prancha-tema-chip prancha-tema-chip-vermelho">UI #F87171 · #FCA5A5</span>
              </div>
            </div>
          </div>
        </article>

        <article id="manual-tipografia" className="prancha-painel prancha-papel-arquitetonico">
          <header className="manual-capitulo-cabecalho manual-capitulo-compacto">
            <span className="manual-capitulo-num">{numeroPorId('manual-tipografia')}</span>
            <div>
              <h3 className="manual-capitulo-titulo manual-titulo-escuro">
                Tipografia e Hierarquia (5 Famílias · 8 Níveis)
              </h3>
              <p className="manual-capitulo-desc manual-desc-escuro">
                Plus Jakarta Sans para a marca SIGAP, Manrope para títulos e hierarquia,
                Inter para leitura operacional, JetBrains Mono para identificadores e Fraunces
                exclusivamente na assinatura editorial.
              </p>
            </div>
          </header>

          <div className="prancha-tipografia-amostra">
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">01. Marca · Plus Jakarta Sans ExtraBold (800)</span>
              <p className="prancha-tipo-sigap">SIGAP</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">
                Assinatura Editorial · Fraunces Medium Italic (restrita a &ldquo;Entre Trilhos e Memórias&rdquo;)
              </span>
              <p className="prancha-tipo-editorial">Entre Trilhos e Memórias</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">02–04. Títulos &amp; Subtítulos · Manrope (800 / 700 / 600)</span>
              <p className="prancha-tipo-sub">SISTEMA DE GESTÃO DE ACHADOS &amp; PERDIDOS</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">05–07. Leitura, Metadados &amp; Controles · Inter (400 / 500 / 600)</span>
              <p className="prancha-tipo-campus">IFRN • CAMPUS NATAL – CENTRO HISTÓRICO</p>
            </div>
            <div className="prancha-tipo-linha">
              <span className="prancha-tipo-meta">08. Identificadores &amp; Códigos · JetBrains Mono (500–700)</span>
              <p className="prancha-tipo-mono">SIG-0001 · SALA D3 · #102C22</p>
            </div>
          </div>

          <div className="prancha-hierarquia-lista" aria-label="Escala dos 8 níveis tipográficos do SIGAP">
            <span className="prancha-hierarquia-rotulo">Escala padronizada em tokens CSS (8 níveis)</span>
            <div className="prancha-escala-lista">
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">01</span>
                <div className="prancha-escala-info">
                  <strong>Display e marca</strong>
                  <span className="prancha-escala-spec">Plus Jakarta Sans 800 · 1.38–1.95rem</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">02</span>
                <div className="prancha-escala-info">
                  <strong>Título principal</strong>
                  <span className="prancha-escala-spec">Manrope 800 · 1.5–2.05rem · lh 1.15</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">03</span>
                <div className="prancha-escala-info">
                  <strong>Título de seção</strong>
                  <span className="prancha-escala-spec">Manrope 700 · 1.125–1.35rem · lh 1.24</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">04</span>
                <div className="prancha-escala-info">
                  <strong>Subtítulo e cards</strong>
                  <span className="prancha-escala-spec">Manrope 600 · 0.95–1.06rem · lh 1.36</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">05</span>
                <div className="prancha-escala-info">
                  <strong>Texto principal</strong>
                  <span className="prancha-escala-spec">Inter 400 · 0.9375rem · lh 1.58</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">06</span>
                <div className="prancha-escala-info">
                  <strong>Metadados e descrições</strong>
                  <span className="prancha-escala-spec">Inter 400 / 500 · 0.8125rem · lh 1.48</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">07</span>
                <div className="prancha-escala-info">
                  <strong>Botões, etiquetas e controles</strong>
                  <span className="prancha-escala-spec">Inter 600 · 0.75–0.875rem · lh 1.3</span>
                </div>
              </div>
              <div className="prancha-escala-item">
                <span className="prancha-escala-num">08</span>
                <div className="prancha-escala-info">
                  <strong>Identificadores e códigos</strong>
                  <span className="prancha-escala-spec">JetBrains Mono 600 · 0.8125rem · tabular</span>
                </div>
              </div>
            </div>
          </div>

          <div className="prancha-governanca-tipo" aria-label="Governança tipográfica do SIGAP">
            <div className="prancha-governanca-col prancha-governanca-ok">
              <strong>Uso normativo</strong>
              <ul>
                <li>Plus Jakarta Sans restrita ao nome SIGAP na marca.</li>
                <li>Fraunces Medium Italic apenas em &ldquo;Entre Trilhos e Memórias&rdquo;.</li>
                <li>JetBrains Mono exclusiva para códigos SIG-XXXX, IDs, hex e versões.</li>
              </ul>
            </div>
            <div className="prancha-governanca-col prancha-governanca-nao">
              <strong>Evitar na interface</strong>
              <ul>
                <li>Usar Manrope 800 em todos os subtítulos ou cartões.</li>
                <li>Aplicar fonte monoespaçada em rótulos, descrições ou e-mails.</li>
                <li>Empregar Fraunces em formulários, tabelas, botões ou alertas.</li>
              </ul>
            </div>
          </div>
        </article>
      </div>

      {/* Aplicações em Contexto */}
      <article id="manual-aplicacoes" className="manual-capitulo">
        <header className="manual-capitulo-cabecalho">
          <span className="manual-capitulo-num">{numeroPorId('manual-aplicacoes')}</span>
          <div>
            <h3 className="manual-capitulo-titulo">
              Aplicações em Fundos e Sistema Digital
            </h3>
            <p className="manual-capitulo-desc">
              Exemplos oficiais sobre verde histórico, branco arquitetônico, barra superior e cartões nos temas claro e escuro.
            </p>
          </div>
        </header>

        <div className="prancha-aplicacoes-grade">
          <div className="prancha-aplicacao-cartao prancha-fundo-verde-floresta">
            <span className="prancha-aplicacao-rotulo prancha-rotulo-claro">Sobre verde histórico (#174C36)</span>
            <LogoSigap modo="completo" variante="clara" tamanho="md" />
          </div>

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Sobre papel claro (#F7F5EE)</span>
            <LogoSigap modo="completo" variante="padrao" tamanho="md" />
          </div>

          <div className="prancha-aplicacao-cartao prancha-aplicacao-tema-claro">
            <span className="prancha-aplicacao-rotulo">Interface — Tema Claro (#F4F6F8 / #FFFFFF)</span>
            <div className="prancha-ui-preview">
              <div className="prancha-ui-preview-topo">
                <span className="prancha-ui-preview-codigo">SIG-0042</span>
                <span className="prancha-ui-preview-acao">Aguardando dono</span>
              </div>
              <strong className="prancha-ui-preview-titulo">Garrafa Térmica Inox 500 ml</strong>
              <span className="prancha-ui-preview-meta">
                Sala 08 · Manhã · Retirada na Sala D3
              </span>
            </div>
          </div>

          <div className="prancha-aplicacao-cartao prancha-aplicacao-tema-escuro">
            <span className="prancha-aplicacao-rotulo prancha-rotulo-claro">
              Interface — Tema Escuro (#0A1B15 / #102C22)
            </span>
            <div className="prancha-ui-preview">
              <div className="prancha-ui-preview-topo">
                <span className="prancha-ui-preview-codigo">SIG-0042</span>
                <span className="prancha-ui-preview-acao">Devolvido</span>
              </div>
              <strong className="prancha-ui-preview-titulo">Garrafa Térmica Inox 500 ml</strong>
              <span className="prancha-ui-preview-meta">
                Sala 08 · Manhã · Entregue via SEAC / COAPAC
              </span>
            </div>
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

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Em cartão de acesso e login</span>
            <div className="prancha-login-mockup">
              <LogoSigap modo="horizontal" variante="padrao" tamanho="sm" divisorVertical />
              <div className="prancha-login-mockup-barras" aria-hidden="true">
                <span />
                <span />
              </div>
            </div>
          </div>

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Em ícone de aplicativo e favicon</span>
            <div className="prancha-escala-linha">
              <div className="prancha-app-icone prancha-app-icone-escuro">
                <LogoSigap modo="emblema" variante="clara" tamanho="sm" />
              </div>
              <div className="prancha-app-icone prancha-app-icone-claro">
                <LogoSigap modo="emblema" variante="padrao" tamanho="sm" />
              </div>
              <div className="prancha-escala-chip">
                <div className="prancha-micro-32">
                  <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
                </div>
                <span>32 px</span>
              </div>
              <div className="prancha-escala-chip">
                <div className="prancha-micro-16">
                  <LogoSigap modo="emblema" variante="padrao" tamanho="xs" simplificado />
                </div>
                <span>16 px</span>
              </div>
            </div>
          </div>

          <div className="prancha-aplicacao-cartao prancha-papel-arquitetonico">
            <span className="prancha-aplicacao-rotulo">Em documento oficial e rodapé</span>
            <div className="prancha-oficio-mockup">
              <div className="prancha-oficio-topo">
                <LogoSigap modo="horizontal" variante="preta" tamanho="sm" />
                <span className="prancha-oficio-codigo">SIG-0042 · SALA D3</span>
              </div>
              <div className="prancha-oficio-linhas" aria-hidden="true">
                <span />
                <span />
                <span />
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Aplicações Digitais — Perfil do Instagram */}
      <article id="manual-instagram" className="manual-capitulo" data-testid="secao-logo-instagram">
        <header className="manual-capitulo-cabecalho">
          <span className="manual-capitulo-num">{numeroPorId('manual-instagram')}</span>
          <div>
            <h3 className="manual-capitulo-titulo">
              Aplicações Digitais — Perfil do Instagram
            </h3>
            <p className="manual-capitulo-desc">
              Apresenta a <strong>{LOGO_INSTAGRAM_SIGAP_CONFIG.nomeApresentacao}</strong>{' '}
              (<code className="celula-mono">{LOGO_INSTAGRAM_SIGAP_CONFIG.identificador}</code>),
              aplicação oficial derivada da identidade SIGAP para avatar circular em redes
              sociais. Preserva o emblema autônomo oficial em matriz quadrada de{' '}
              <strong>
                {LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx} × {LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx} px
              </strong>{' '}
              ({LOGO_INSTAGRAM_SIGAP_CONFIG.proporcao}), sem substituir a assinatura principal do sistema.
            </p>
          </div>
        </header>

        <div className="manual-normas-grade">
          {/* Painel Esquerdo: 1. Nome da variante + 2. Arte final + Exportação */}
          <div className="manual-norma-painel prancha-papel-arquitetonico">
            <div className="manual-norma-topo">
              <FileImage size={16} aria-hidden="true" />
              <strong>{LOGO_INSTAGRAM_SIGAP_CONFIG.nomeApresentacao} (Arte Final 1:1)</strong>
            </div>
            <p className="manual-norma-texto">
              Identificador no sistema:{' '}
              <code className="celula-mono">{LOGO_INSTAGRAM_SIGAP_CONFIG.identificador}</code>.
              Prioriza o emblema isolado sem textos pequenos para assegurar reconhecimento
              imediato em miniaturas. Os arquivos exportados são limpos e não incluem o
              círculo técnico de orientação.
            </p>

            <div className="manual-instagram-artes-par">
              <div className="manual-instagram-arte-card">
                <div className="manual-instagram-arte-palco">
                  <LogoSigap
                    modo="logo-instagram"
                    variante="clara"
                    fundoInstagram="aplicado"
                    tamanho="xl"
                  />
                </div>
                <div className="manual-instagram-arte-meta">
                  <strong>Aplicação Principal</strong>
                  <span className="celula-mono">
                    Fundo {LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal} · 1080 × 1080 px
                  </span>
                </div>
                <div className="manual-instagram-acoes-linha">
                  <button
                    type="button"
                    className="prancha-card-fmt-btn"
                    disabled={baixandoItem === 'instagram-clara-png'}
                    onClick={() => baixarAvatarInstagram('clara', 'png')}
                    data-testid="btn-instagram-principal-png"
                  >
                    {baixandoItem === 'instagram-clara-png' ? (
                      <Loader2 size={13} className="girando" aria-hidden="true" />
                    ) : (
                      <FileImage size={13} aria-hidden="true" />
                    )}
                    <span>PNG 1080px</span>
                  </button>
                  <button
                    type="button"
                    className="prancha-card-fmt-btn"
                    disabled={baixandoItem === 'instagram-clara-svg'}
                    onClick={() => baixarAvatarInstagram('clara', 'svg')}
                    data-testid="btn-instagram-principal-svg"
                  >
                    {baixandoItem === 'instagram-clara-svg' ? (
                      <Loader2 size={13} className="girando" aria-hidden="true" />
                    ) : (
                      <FileCode2 size={13} aria-hidden="true" />
                    )}
                    <span>SVG vetorial</span>
                  </button>
                </div>
              </div>

              <div className="manual-instagram-arte-card">
                <div className="manual-instagram-arte-palco">
                  <LogoSigap
                    modo="logo-instagram"
                    variante="padrao"
                    fundoInstagram="aplicado"
                    tamanho="xl"
                  />
                </div>
                <div className="manual-instagram-arte-meta">
                  <strong>Versão de Contraste Claro</strong>
                  <span className="celula-mono">
                    Fundo {LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro} · 1080 × 1080 px
                  </span>
                </div>
                <div className="manual-instagram-acoes-linha">
                  <button
                    type="button"
                    className="prancha-card-fmt-btn"
                    disabled={baixandoItem === 'instagram-padrao-png'}
                    onClick={() => baixarAvatarInstagram('padrao', 'png')}
                    data-testid="btn-instagram-contraste-png"
                  >
                    {baixandoItem === 'instagram-padrao-png' ? (
                      <Loader2 size={13} className="girando" aria-hidden="true" />
                    ) : (
                      <FileImage size={13} aria-hidden="true" />
                    )}
                    <span>PNG 1080px</span>
                  </button>
                  <button
                    type="button"
                    className="prancha-card-fmt-btn"
                    disabled={baixandoItem === 'instagram-padrao-svg'}
                    onClick={() => baixarAvatarInstagram('padrao', 'svg')}
                    data-testid="btn-instagram-contraste-svg"
                  >
                    {baixandoItem === 'instagram-padrao-svg' ? (
                      <Loader2 size={13} className="girando" aria-hidden="true" />
                    ) : (
                      <FileCode2 size={13} aria-hidden="true" />
                    )}
                    <span>SVG vetorial</span>
                  </button>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="prancha-card-zip-btn"
              disabled={baixandoItem === 'instagram-zip'}
              onClick={baixarAvatarInstagramZip}
              data-testid="btn-instagram-kit-zip"
            >
              {baixandoItem === 'instagram-zip' ? (
                <Loader2 size={15} className="girando" aria-hidden="true" />
              ) : (
                <Archive size={15} aria-hidden="true" />
              )}
              <span>Baixar pacote Perfil Instagram (.zip — PNG 1080×1080, SVG, PDF, EPS, AI, JPG, WebP)</span>
            </button>
          </div>

          {/* Painel Direito: 3. Recorte circular + 4. Visualização em tamanho reduzido */}
          <div className="manual-norma-painel">
            <div className="manual-norma-topo">
              <Landmark size={16} aria-hidden="true" />
              <strong>Recorte Circular &amp; Simulação em Miniaturas de Avatar</strong>
            </div>
            <p className="manual-norma-texto">
              Embora exportado em quadrado <code className="celula-mono">1:1</code>, o arquivo
              foi calibrado para o recorte circular do Instagram nos modos claro e escuro sem
              amputar pontas dos trilhos, arcos ou marcador superior.
            </p>

            <div className="manual-instagram-perfis-grade">
              <div className="manual-instagram-perfil-mock manual-instagram-perfil-claro">
                <div className="manual-instagram-avatar-circulo">
                  <LogoSigap
                    modo="logo-instagram"
                    variante="clara"
                    fundoInstagram="aplicado"
                    tamanho="lg"
                  />
                </div>
                <div className="manual-instagram-perfil-dados">
                  <span className="manual-instagram-handle">@sigap.ifrn</span>
                  <strong>SIGAP · Achados &amp; Perdidos</strong>
                  <span>IFRN Campus Natal – Centro Histórico · Sala D3</span>
                </div>
              </div>

              <div className="manual-instagram-perfil-mock manual-instagram-perfil-escuro">
                <div className="manual-instagram-avatar-circulo">
                  <LogoSigap
                    modo="logo-instagram"
                    variante="padrao"
                    fundoInstagram="aplicado"
                    tamanho="lg"
                  />
                </div>
                <div className="manual-instagram-perfil-dados">
                  <span className="manual-instagram-handle">@sigap.ifrn</span>
                  <strong>SIGAP · Contraste Claro</strong>
                  <span>Leitura preservada sobre interface escura</span>
                </div>
              </div>
            </div>

            <div className="manual-instagram-miniaturas-bloco">
              <span className="manual-subgrupo-rotulo">
                Leitura em tamanhos reduzidos de avatar
              </span>
              <div
                className="manual-instagram-miniaturas-fila"
                aria-label="Simulação da versão para Instagram em tamanhos reduzidos de avatar"
              >
                <div className="manual-instagram-miniatura-item">
                  <div className="manual-instagram-miniatura-circulo manual-instagram-min-150">
                    <LogoSigap modo="logo-instagram" variante="clara" tamanho="lg" />
                  </div>
                  <span className="celula-mono">150 px</span>
                  <span className="manual-instagram-min-papel">Perfil</span>
                </div>

                <div className="manual-instagram-miniatura-item">
                  <div className="manual-instagram-miniatura-circulo manual-instagram-min-64">
                    <LogoSigap modo="logo-instagram" variante="clara" tamanho="md" />
                  </div>
                  <span className="celula-mono">64 px</span>
                  <span className="manual-instagram-min-papel">Destaque</span>
                </div>

                <div className="manual-instagram-miniatura-item">
                  <div className="manual-instagram-miniatura-circulo manual-instagram-min-44">
                    <LogoSigap modo="logo-instagram" variante="clara" tamanho="sm" />
                  </div>
                  <span className="celula-mono">44 px</span>
                  <span className="manual-instagram-min-papel">Feed / Story</span>
                </div>

                <div className="manual-instagram-miniatura-item">
                  <div className="manual-instagram-miniatura-circulo manual-instagram-min-32">
                    <LogoSigap modo="logo-instagram" variante="clara" tamanho="xs" />
                  </div>
                  <span className="celula-mono">32 px</span>
                  <span className="manual-instagram-min-papel">Comentários</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="manual-normas-grade">
          {/* Painel Esquerdo: 5. Dimensões e proporções + 6. Área de segurança */}
          <div className="manual-norma-painel prancha-papel-arquitetonico">
            <div className="manual-norma-topo">
              <Ruler size={16} aria-hidden="true" />
              <strong>Dimensões, Proporções &amp; Área de Segurança Circular</strong>
            </div>
            <p className="manual-norma-texto">
              Todo o emblema ocupa <strong>575 × 639 px</strong> centralizados opticamente na
              matriz de <strong>1080 × 1080 px</strong> (alcance radial máximo de{' '}
              <strong>77,1%</strong>), mantendo margem confortável dentro da área circular
              segura de <strong>80% (Ø {LOGO_INSTAGRAM_SIGAP_CONFIG.diametroAreaSeguraPx} px)</strong>.
            </p>

            <div className="manual-instagram-diagrama-wrap">
              <svg
                viewBox="0 0 1080 1080"
                className="manual-instagram-diagrama-svg"
                role="img"
                aria-label="Diagrama técnico da área de segurança circular de 80% na matriz 1080 por 1080 pixels"
              >
                <rect
                  width="1080"
                  height="1080"
                  fill={LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal}
                />
                {/* Eixos e grade técnica */}
                <line
                  x1="540"
                  y1="0"
                  x2="540"
                  y2="1080"
                  stroke={PALETA_SIGAP.areiaArquitetonica}
                  strokeOpacity="0.22"
                  strokeWidth="2"
                  strokeDasharray="10 10"
                />
                <line
                  x1="0"
                  y1="540"
                  x2="1080"
                  y2="540"
                  stroke={PALETA_SIGAP.areiaArquitetonica}
                  strokeOpacity="0.22"
                  strokeWidth="2"
                  strokeDasharray="10 10"
                />
                {/* Limite do recorte circular do Instagram (100% = Ø 1080 px) */}
                <circle
                  cx="540"
                  cy="540"
                  r="536"
                  fill="none"
                  stroke={PALETA_SIGAP.areiaArquitetonica}
                  strokeOpacity="0.55"
                  strokeWidth="4"
                />
                {/* Área circular segura (80% = Ø 864 px / raio 432 px) */}
                <circle
                  cx="540"
                  cy="540"
                  r={LOGO_INSTAGRAM_SIGAP_CONFIG.raioAreaSeguraPx}
                  fill="none"
                  stroke={PALETA_SIGAP.verdeDestaqueEscuro}
                  strokeWidth="4"
                  strokeDasharray="18 14"
                />
                {/* Emblema oficial SIGAP nas coordenadas exatas exportadas */}
                <g
                  transform={`translate(${LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetX} ${LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetY}) scale(${LOGO_INSTAGRAM_SIGAP_CONFIG.escalaEmblema})`}
                >
                  {obterCamadasEmblemaEstaticoSigap('clara', false).map((camada, idx) =>
                    camada.kind === 'path' ? (
                      <path
                        key={`diag-p-${idx}`}
                        d={camada.d}
                        fill={camada.fill}
                        fillRule={camada.fillRule}
                        clipRule={camada.fillRule}
                      />
                    ) : (
                      <circle
                        key={`diag-c-${idx}`}
                        cx={camada.cx}
                        cy={camada.cy}
                        r={camada.r}
                        fill={camada.fill}
                      />
                    )
                  )}
                </g>
              </svg>

              <div className="manual-instagram-specs-lista">
                <div className="manual-instagram-spec-item">
                  <span>Dimensão do arquivo</span>
                  <strong className="celula-mono">1080 × 1080 px (1:1)</strong>
                </div>
                <div className="manual-instagram-spec-item">
                  <span>Recorte do avatar</span>
                  <strong className="celula-mono">Ø 1080 px (100% inscrito)</strong>
                </div>
                <div className="manual-instagram-spec-item">
                  <span>Área segura (linha verde)</span>
                  <strong className="celula-mono">Ø 864 px (80% · r = 432 px)</strong>
                </div>
                <div className="manual-instagram-spec-item">
                  <span>Ocupação do emblema</span>
                  <strong className="celula-mono">575 × 639 px (alcance 77,1%)</strong>
                </div>
                <p className="manual-instagram-nota-guia">
                  Nota técnica: o círculo tracejado é exibido apenas neste diagrama do manual e
                  nunca acompanha o arquivo exportado.
                </p>
              </div>
            </div>
          </div>

          {/* Painel Direito: 7. Cores utilizadas */}
          <div className="manual-norma-painel">
            <div className="manual-norma-topo">
              <PenTool size={16} aria-hidden="true" />
              <strong>Cores Utilizadas (Paleta Oficial SIGAP)</strong>
            </div>
            <p className="manual-norma-texto">
              A composição emprega exclusivamente a paleta institucional do SIGAP. A aplicação
              principal prioriza o verde profundo para destaque estável no feed e em qualquer
              tema do dispositivo.
            </p>

            <div className="manual-instagram-cores-grade">
              <div className="prancha-cor-cartao">
                <span
                  className="prancha-cor-amostra prancha-cor-amostra-escura"
                  style={{ backgroundColor: PALETA_SIGAP.verdeProfundo }}
                  aria-hidden="true"
                >
                  <code>{PALETA_SIGAP.verdeProfundo}</code>
                </span>
                <strong>Verde profundo</strong>
                <span>Fundo sólido da aplicação principal e base do símbolo no contraste claro</span>
              </div>

              <div className="prancha-cor-cartao">
                <span
                  className="prancha-cor-amostra prancha-cor-amostra-escura"
                  style={{ backgroundColor: PALETA_SIGAP.verdeHistorico }}
                  aria-hidden="true"
                >
                  <code>{PALETA_SIGAP.verdeHistorico}</code>
                </span>
                <strong>Verde histórico</strong>
                <span>Arcada e estrutura principal na versão de contraste claro</span>
              </div>

              <div className="prancha-cor-cartao">
                <span
                  className="prancha-cor-amostra prancha-cor-amostra-escura prancha-cor-amostra-contraste"
                  style={{ backgroundColor: PALETA_SIGAP.verdeAcao }}
                  aria-hidden="true"
                >
                  <code>{PALETA_SIGAP.verdeAcao}</code>
                </span>
                <strong>Verde de ação</strong>
                <span>Marcador superior e destaque da coroa na variação clara</span>
              </div>

              <div className="prancha-cor-cartao">
                <span
                  className="prancha-cor-amostra prancha-cor-amostra-clara"
                  style={{ backgroundColor: PALETA_SIGAP.branco }}
                  aria-hidden="true"
                >
                  <code>{PALETA_SIGAP.branco}</code>
                </span>
                <strong>Branco</strong>
                <span>Fachada do emblema principal e fundo da variação de contraste</span>
              </div>

              <div className="prancha-cor-cartao">
                <span
                  className="prancha-cor-amostra prancha-cor-amostra-clara"
                  style={{ backgroundColor: PALETA_SIGAP.areiaArquitetonica }}
                  aria-hidden="true"
                >
                  <code>{PALETA_SIGAP.areiaArquitetonica}</code>
                </span>
                <strong>Areia</strong>
                <span>Referência patrimonial da paleta oficial e cotas técnicas</span>
              </div>
            </div>
          </div>
        </div>

        {/* 8. Orientações de uso & 9. Restrições de aplicação */}
        <div
          className="manual-regras-grade"
          aria-label="Orientações de uso e restrições da versão para perfil do Instagram"
        >
          <div className="manual-regra-card manual-regra-ok">
            <div className="manual-regra-cabeca">
              <CheckCircle2 size={16} aria-hidden="true" />
              <strong>Orientações de uso da variante</strong>
            </div>
            <p>
              Utilize o arquivo quadrado <code className="celula-mono">1080 × 1080 px</code> na
              aplicação principal (<code className="celula-mono">#102C22</code>) diretamente como
              foto de perfil, sem aplicar zoom manual no recorte do Instagram. Use a versão de
              contraste (<code className="celula-mono">#FFFFFF</code>) apenas quando a interface
              ou campanha exigir fundo claro.
            </p>
          </div>

          <div className="manual-regra-card manual-regra-nao">
            <div className="manual-regra-cabeca">
              <Ban size={16} aria-hidden="true" />
              <strong>Restrições de aplicação</strong>
            </div>
            <p>
              Não substitua a assinatura horizontal ou vertical oficial por esta variante em
              ofícios, rodapés ou cabeçalhos. Não adicione textos reduzidos, bordas circulares
              decorativas, mascotes, sombras ou elementos fora da área segura de{' '}
              <code className="celula-mono">Ø 864 px</code>.
            </p>
          </div>
        </div>
      </article>
    </section>
  );
}
