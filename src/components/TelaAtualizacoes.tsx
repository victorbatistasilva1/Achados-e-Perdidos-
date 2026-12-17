import {
  ArrowUpRight,
  BellRing,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  Gauge,
  History,
  ShieldCheck,
  Sparkles,
  Wrench,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HISTORICO_ATUALIZACOES } from '../config/atualizacoes';
import type { RegistroAtualizacao, TipoAtualizacao } from '../types/sigap';
import { formatarDataBR, obterAtualizacaoAtual } from '../utils/sigapLogic';
import {
  SeloInstitucionalArquitetonico,
  TrilhaCabecalhoFerroviaria,
} from './GrafismosSigap';

interface TelaAtualizacoesProps {
  aoConcluir: () => void;
  historico?: RegistroAtualizacao[];
}

const ROTULO_TIPO: Record<TipoAtualizacao, string> = {
  novo: 'Novo',
  melhoria: 'Melhoria',
  correcao: 'Correção',
  seguranca: 'Segurança',
  acessibilidade: 'Acessibilidade',
  desempenho: 'Desempenho',
};

function renderizarIconeTipo(tipo: TipoAtualizacao) {
  switch (tipo) {
    case 'novo':
      return <Sparkles size={18} aria-hidden="true" />;
    case 'melhoria':
      return <ArrowUpRight size={18} aria-hidden="true" />;
    case 'correcao':
      return <Wrench size={18} aria-hidden="true" />;
    case 'seguranca':
      return <ShieldCheck size={18} aria-hidden="true" />;
    case 'acessibilidade':
      return <Eye size={18} aria-hidden="true" />;
    case 'desempenho':
      return <Gauge size={18} aria-hidden="true" />;
  }
}

/**
 * Modal de novidades exibido automaticamente sempre que o SIGAP recebe uma nova versão,
 * detalhando o que mudou na atualização atual e permitindo consultar versões anteriores.
 */
export function TelaAtualizacoes({
  aoConcluir,
  historico = HISTORICO_ATUALIZACOES,
}: TelaAtualizacoesProps) {
  const atual = obterAtualizacaoAtual(historico);
  const anteriores = historico.slice(1);
  const [mostrarDetalhes, setMostrarDetalhes] = useState(false);
  const [mostrarAnteriores, setMostrarAnteriores] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const btnConcluirRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    btnConcluirRef.current?.focus();

    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        aoConcluir();
        return;
      }

      if (evento.key === 'Tab' && modalRef.current) {
        const focaveis = Array.from(
          modalRef.current.querySelectorAll<HTMLElement>(
            'button:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focaveis.length === 0) return;

        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];

        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [aoConcluir]);

  if (!atual) {
    return null;
  }

  const conteudoModal = (
    <div
      className="modal-fundo"
      role="presentation"
      data-testid="atualizacoes-overlay"
    >
      <div
        ref={modalRef}
        className="modal-cartao atualizacoes-cartao"
        role="dialog"
        aria-modal="true"
        aria-labelledby="atualizacoes-titulo"
      >
        <div className="atualizacoes-cabecalho-faixa">
          <div className="atualizacoes-topo">
            <span className="atualizacoes-kicker">
              <BellRing size={14} aria-hidden="true" />
              <span>
                Atualização · Versão {atual.versao} · {formatarDataBR(atual.data)}
              </span>
            </span>
            <button
              type="button"
              className="atualizacoes-btn-fechar"
              aria-label="Fechar aviso de atualizações"
              onClick={aoConcluir}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <div className="atualizacoes-cabecalho-conteudo">
            <SeloInstitucionalArquitetonico tamanho="sm" className="sigap-selo-claro" />
            <div>
              <h2 id="atualizacoes-titulo" className="atualizacoes-titulo">
                O que há de novo no SIGAP
              </h2>
              <p className="atualizacoes-subtitulo">
                <strong>{atual.titulo}:</strong> {atual.resumo}
              </p>
            </div>
          </div>
          <TrilhaCabecalhoFerroviaria className="sigap-cabecalho-trilha-clara" />
        </div>

        <div className="atualizacoes-corpo">
          <ul className="atualizacoes-lista">
            {atual.itens.map((item) => (
              <li key={`${atual.versao}-${item.titulo}`} className="atualizacoes-item">
                <div
                  className={`atualizacoes-icone atualizacoes-icone-${item.tipo}`}
                  aria-hidden="true"
                >
                  {renderizarIconeTipo(item.tipo)}
                </div>
                <div className="atualizacoes-item-conteudo">
                  <span
                    className={`atualizacoes-tipo-rotulo atualizacoes-tipo-${item.tipo}`}
                  >
                    {ROTULO_TIPO[item.tipo]}
                  </span>
                  <h3 className="atualizacoes-item-titulo">{item.titulo}</h3>
                  {mostrarDetalhes && (
                    <p className="atualizacoes-item-desc">{item.descricao}</p>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {mostrarDetalhes &&
            atual.detalhesTecnicos &&
            atual.detalhesTecnicos.length > 0 && (
              <div className="atualizacoes-tecnico-bloco">
                <span className="atualizacoes-tecnico-titulo">
                  Detalhes técnicos complementares
                </span>
                <ul className="atualizacoes-tecnico-lista">
                  {atual.detalhesTecnicos.map((detalhe) => (
                    <li key={detalhe}>{detalhe}</li>
                  ))}
                </ul>
              </div>
            )}

          <div className="atualizacoes-anteriores-bloco">
            <button
              type="button"
              className="atualizacoes-toggle-historico"
              aria-expanded={mostrarDetalhes}
              onClick={() => setMostrarDetalhes((prev) => !prev)}
            >
              <span className="atualizacoes-toggle-esquerda">
                <span>
                  {mostrarDetalhes
                    ? 'Recolher detalhes das mudanças'
                    : 'Expandir detalhes das mudanças'}
                </span>
              </span>
              {mostrarDetalhes ? (
                <ChevronUp size={16} aria-hidden="true" />
              ) : (
                <ChevronDown size={16} aria-hidden="true" />
              )}
            </button>
          </div>

          {anteriores.length > 0 && (
            <div className="atualizacoes-anteriores-bloco">
              <button
                type="button"
                className="atualizacoes-toggle-historico"
                aria-expanded={mostrarAnteriores}
                onClick={() => setMostrarAnteriores((prev) => !prev)}
                data-testid="atualizacoes-toggle-anteriores"
              >
                <span className="atualizacoes-toggle-esquerda">
                  <History size={15} aria-hidden="true" />
                  <span>
                    {mostrarAnteriores
                      ? 'Ocultar versões anteriores'
                      : `Ver versões anteriores (${anteriores.length})`}
                  </span>
                </span>
                {mostrarAnteriores ? (
                  <ChevronUp size={16} aria-hidden="true" />
                ) : (
                  <ChevronDown size={16} aria-hidden="true" />
                )}
              </button>

              {mostrarAnteriores && (
                <div className="atualizacoes-historico">
                  {anteriores.map((registro) => (
                    <section
                      key={registro.versao}
                      className="atualizacoes-historico-versao"
                    >
                      <div className="atualizacoes-historico-cabecalho">
                        <span className="atualizacoes-historico-tag">
                          v{registro.versao} · {formatarDataBR(registro.data)}
                        </span>
                        <h4 className="atualizacoes-historico-titulo">
                          {registro.titulo}
                        </h4>
                      </div>
                      <p className="atualizacoes-historico-resumo">
                        {registro.resumo}
                      </p>
                      <ul className="atualizacoes-historico-itens">
                        {registro.itens.map((subitem) => (
                          <li key={`${registro.versao}-${subitem.titulo}`}>
                            <strong>[{ROTULO_TIPO[subitem.tipo]}]</strong>{' '}
                            {subitem.titulo}: {subitem.descricao}
                          </li>
                        ))}
                      </ul>
                      {registro.detalhesTecnicos &&
                        registro.detalhesTecnicos.length > 0 && (
                          <div className="atualizacoes-tecnico-bloco atualizacoes-tecnico-bloco-compacto">
                            <span className="atualizacoes-tecnico-titulo">
                              Detalhes técnicos
                            </span>
                            <ul className="atualizacoes-tecnico-lista">
                              {registro.detalhesTecnicos.map((detalhe) => (
                                <li key={detalhe}>{detalhe}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="atualizacoes-rodape">
          <p className="atualizacoes-nota-rodape">
            Consulte novamente quando quiser pelo menu lateral, pelo rodapé ou em Sobre o SIGAP.
          </p>
          <button
            ref={btnConcluirRef}
            type="button"
            className="btn-primario btn-primario-auto"
            onClick={aoConcluir}
            data-testid="atualizacoes-concluir"
          >
            <CheckCircle2 size={16} aria-hidden="true" />
            <span>Entendi, continuar</span>
          </button>
        </div>
      </div>
    </div>
  );

  if (typeof document !== 'undefined' && document.body) {
    return createPortal(conteudoModal, document.body);
  }
  return conteudoModal;
}
