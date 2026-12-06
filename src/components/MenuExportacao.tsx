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
import { useEffect, useRef, useState } from 'react';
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
  const raizRef = useRef<HTMLDivElement | null>(null);
  const botaoRef = useRef<HTMLButtonElement | null>(null);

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

    document.addEventListener('mousedown', aoClicarFora);
    document.addEventListener('keydown', aoPressionarEsc);
    return () => {
      document.removeEventListener('mousedown', aoClicarFora);
      document.removeEventListener('keydown', aoPressionarEsc);
    };
  }, [aberto]);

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
          className="exportacao-popover"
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
