import {
  ChevronDown,
  Code2,
  Download,
  FileImage,
  FileSpreadsheet,
  FileText,
  Globe,
  Image as ImageIcon,
  Loader2,
} from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { FormatoExportacao } from '../utils/exportRelatorios';

interface MenuExportacaoProps {
  totalItens: number;
  exportandoFormato: FormatoExportacao | null;
  aoExportar: (formato: FormatoExportacao) => void | Promise<void>;
}

interface OpcaoFormato {
  formato: FormatoExportacao;
  rotulo: string;
  extensao: string;
  descricao: string;
  grupo: 'documentos' | 'imagens' | 'dados';
  icone: 'pdf' | 'html' | 'png' | 'jpg' | 'xlsx' | 'csv' | 'json';
}

interface PosicaoPopover {
  alinhamento: 'direita' | 'esquerda' | 'deslocado';
  leftPx?: number;
  acima: boolean;
  maxAlturaPx: number;
}

const OPCOES_FORMATOS: readonly OpcaoFormato[] = [
  {
    formato: 'pdf',
    rotulo: 'Relatório PDF',
    extensao: '.pdf',
    descricao: 'Documento A4 pronto para imprimir e arquivar',
    grupo: 'documentos',
    icone: 'pdf',
  },
  {
    formato: 'html',
    rotulo: 'Página Web',
    extensao: '.html',
    descricao: 'Relatório autônomo para abrir no navegador',
    grupo: 'documentos',
    icone: 'html',
  },
  {
    formato: 'png',
    rotulo: 'Imagem PNG',
    extensao: '.png',
    descricao: 'Quadro visual em alta definição sem perdas',
    grupo: 'imagens',
    icone: 'png',
  },
  {
    formato: 'jpg',
    rotulo: 'Imagem JPG',
    extensao: '.jpg',
    descricao: 'Quadro leve para envio rápido ou mural',
    grupo: 'imagens',
    icone: 'jpg',
  },
  {
    formato: 'xlsx',
    rotulo: 'Planilha Excel',
    extensao: '.xlsx',
    descricao: 'Planilha formatada com cores de situação',
    grupo: 'dados',
    icone: 'xlsx',
  },
  {
    formato: 'csv',
    rotulo: 'Tabela CSV',
    extensao: '.csv',
    descricao: 'Arquivo UTF-8 separado por ponto e vírgula',
    grupo: 'dados',
    icone: 'csv',
  },
  {
    formato: 'json',
    rotulo: 'Backup JSON',
    extensao: '.json',
    descricao: 'Dados estruturados com resumo e filtros',
    grupo: 'dados',
    icone: 'json',
  },
];

function renderizarIconeFormato(tipo: OpcaoFormato['icone']) {
  switch (tipo) {
    case 'pdf':
      return <FileText size={16} aria-hidden="true" />;
    case 'html':
      return <Globe size={16} aria-hidden="true" />;
    case 'png':
      return <ImageIcon size={16} aria-hidden="true" />;
    case 'jpg':
      return <FileImage size={16} aria-hidden="true" />;
    case 'xlsx':
    case 'csv':
      return <FileSpreadsheet size={16} aria-hidden="true" />;
    case 'json':
      return <Code2 size={16} aria-hidden="true" />;
  }
}

/**
 * Seletor unificado de exportação para a barra de ferramentas da tela Objetos.
 * Permite baixar a listagem filtrada em PDF, PNG, JPG, Excel, CSV, JSON e HTML.
 */
export function MenuExportacao({
  totalItens,
  exportandoFormato,
  aoExportar,
}: MenuExportacaoProps) {
  const [aberto, setAberto] = useState(false);
  const [posicao, setPosicao] = useState<PosicaoPopover>({
    alinhamento: 'direita',
    acima: false,
    maxAlturaPx: 460,
  });
  const raizRef = useRef<HTMLDivElement | null>(null);
  const botaoRef = useRef<HTMLButtonElement | null>(null);

  const recalcularPosicao = useCallback(() => {
    const botao = botaoRef.current;
    if (!botao || typeof window === 'undefined') return;

    const rect = botao.getBoundingClientRect();
    const margem = 16;
    const larguraMaxPopover = Math.min(332, Math.max(220, window.innerWidth - margem * 2));

    let alinhamento: PosicaoPopover['alinhamento'] = 'direita';
    let leftPx: number | undefined;

    if (rect.right - larguraMaxPopover >= margem) {
      alinhamento = 'direita';
    } else if (rect.left + larguraMaxPopover <= window.innerWidth - margem) {
      alinhamento = 'esquerda';
    } else {
      alinhamento = 'deslocado';
      const alvoViewportX = Math.max(
        margem,
        Math.min(window.innerWidth - margem - larguraMaxPopover, rect.left)
      );
      leftPx = Math.round(alvoViewportX - rect.left);
    }

    const espacoAbaixo = window.innerHeight - rect.bottom - margem;
    const espacoAcima = rect.top - margem;
    const acima = espacoAbaixo < 260 && espacoAcima > espacoAbaixo;
    const espacoUtil = Math.max(180, acima ? espacoAcima : espacoAbaixo);

    setPosicao({
      alinhamento,
      leftPx,
      acima,
      maxAlturaPx: Math.min(480, Math.floor(espacoUtil)),
    });
  }, []);

  useLayoutEffect(() => {
    if (!aberto) return;
    recalcularPosicao();
  }, [aberto, recalcularPosicao]);

  useEffect(() => {
    if (!aberto) return;

    function aoClicarFora(evento: MouseEvent) {
      if (raizRef.current && !raizRef.current.contains(evento.target as Node)) {
        setAberto(false);
      }
    }

    function aoPressionarEsc(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        setAberto(false);
        botaoRef.current?.focus();
      }
    }

    function aoRedimensionarOuRolar() {
      recalcularPosicao();
    }

    document.addEventListener('mousedown', aoClicarFora);
    document.addEventListener('keydown', aoPressionarEsc);
    window.addEventListener('resize', aoRedimensionarOuRolar);
    window.addEventListener('scroll', aoRedimensionarOuRolar, true);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      document.removeEventListener('keydown', aoPressionarEsc);
      window.removeEventListener('resize', aoRedimensionarOuRolar);
      window.removeEventListener('scroll', aoRedimensionarOuRolar, true);
    };
  }, [aberto, recalcularPosicao]);

  async function selecionarFormato(formato: FormatoExportacao) {
    setAberto(false);
    await aoExportar(formato);
  }

  const grupos: Array<{ id: OpcaoFormato['grupo']; titulo: string }> = [
    { id: 'documentos', titulo: 'Documentos' },
    { id: 'imagens', titulo: 'Imagens' },
    { id: 'dados', titulo: 'Planilhas e dados' },
  ];

  const ocupado = exportandoFormato !== null;
  const estiloPopover: CSSProperties = {
    maxHeight: `${posicao.maxAlturaPx}px`,
    ...(posicao.alinhamento === 'deslocado' && typeof posicao.leftPx === 'number'
      ? { left: `${posicao.leftPx}px`, right: 'auto' }
      : {}),
  };

  return (
    <div className="exportacao-wrap" ref={raizRef}>
      <button
        ref={botaoRef}
        type="button"
        className="btn-secundario btn-exportar-excel btn-exportar-menu"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-controls="menu-opcoes-exportacao"
        disabled={ocupado}
        onClick={() => setAberto((prev) => !prev)}
        data-testid="btn-abrir-exportacao"
      >
        {ocupado ? (
          <Loader2 size={16} className="girar-icone" aria-hidden="true" />
        ) : (
          <Download size={16} aria-hidden="true" />
        )}
        <span>{ocupado ? 'Gerando...' : 'Exportar'}</span>
        <ChevronDown
          size={15}
          className={`exportacao-seta ${aberto ? 'exportacao-seta-aberta' : ''}`}
          aria-hidden="true"
        />
      </button>

      {aberto && (
        <div
          id="menu-opcoes-exportacao"
          className={[
            'exportacao-popover',
            posicao.alinhamento === 'esquerda' ? 'exportacao-popover-esquerda' : '',
            posicao.acima ? 'exportacao-popover-acima' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          style={estiloPopover}
          role="menu"
          aria-label="Formatos de exportação disponíveis"
          data-testid="menu-exportacao-opcoes"
        >
          <div className="exportacao-popover-topo">
            <span className="exportacao-popover-titulo">Exportar listagem atual</span>
            <span className="exportacao-popover-contagem">
              {totalItens} {totalItens === 1 ? 'item' : 'itens'}
            </span>
          </div>

          {grupos.map((grupo) => (
            <div key={grupo.id} className="exportacao-grupo">
              <p className="exportacao-grupo-titulo">{grupo.titulo}</p>
              <div className="exportacao-lista">
                {OPCOES_FORMATOS.filter((op) => op.grupo === grupo.id).map((op) => (
                  <button
                    key={op.formato}
                    type="button"
                    role="menuitem"
                    className="exportacao-item"
                    onClick={() => void selecionarFormato(op.formato)}
                    data-testid={`exportar-${op.formato}`}
                  >
                    <span className={`exportacao-icone exportacao-icone-${op.formato}`}>
                      {renderizarIconeFormato(op.icone)}
                    </span>
                    <span className="exportacao-item-texto">
                      <span className="exportacao-item-linha">
                        <strong>{op.rotulo}</strong>
                        <span className="exportacao-ext">{op.extensao}</span>
                      </span>
                      <span className="exportacao-item-desc">{op.descricao}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
