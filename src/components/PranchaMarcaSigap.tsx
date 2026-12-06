import { BookOpenCheck } from 'lucide-react';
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

/**
 * Prancha editorial oficial da Logomarca do SIGAP ("Entre Trilhos e Memórias"):
 * documenta a assinatura principal, a construção geométrica do símbolo,
 * todas as 8 variações oficiais, paleta cromática, tipografia e aplicações.
 */
export function PranchaMarcaSigap() {
  return (
    <section
      className="sobre-secao-bloco prancha-secao"
      aria-labelledby="prancha-marca-titulo"
      data-testid="prancha-marca-sigap"
    >
      <p className="sobre-patrimonio-conceito">
        Manual visual · Logomarca Oficial do SIGAP
      </p>
      <div className="sobre-cabecalho-cartao">
        <BookOpenCheck size={18} className="sobre-icone" aria-hidden="true" />
        <h2 id="prancha-marca-titulo" className="sobre-subtitulo-cartao">
          Prancha Oficial de Identidade Visual — &ldquo;Entre Trilhos e Memórias&rdquo;
        </h2>
      </div>

      <p className="sobre-texto">
        A logomarca do SIGAP sintetiza em formas vetoriais sólidas e minimalistas a{' '}
        <strong>fachada histórica do Campus Natal – Centro Histórico</strong>, o{' '}
        <strong>arco segmentado da Rotunda Ferroviária das Rocas</strong>, o{' '}
        <strong>marcador de localização integrado</strong> e os{' '}
        <strong>trilhos com dormentes</strong> que conduzem ao retorno e à recuperação de
        pertences.
      </p>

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

      {/* 3. As 8 Versões Oficiais da Marca */}
      <div className="prancha-subbloco">
        <h3 className="prancha-subtitulo">Versões oficiais da logomarca (8 aplicações normativas)</h3>
        <div className="prancha-versoes-grade">
          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-papel-arquitetonico">
              <LogoSigap modo="completo" variante="padrao" tamanho="md" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">01</span>
              <div>
                <strong>Logomarca horizontal</strong>
                <span>Assinatura principal completa</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-papel-arquitetonico">
              <LogoSigap modo="vertical" variante="padrao" tamanho="md" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">02</span>
              <div>
                <strong>Logomarca vertical</strong>
                <span>Composição centralizada para cartazes</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-papel-arquitetonico">
              <LogoSigap modo="emblema" variante="padrao" tamanho="xl" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">03</span>
              <div>
                <strong>Símbolo isolado</strong>
                <span>Marca autônoma sem palavra SIGAP</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-papel-arquitetonico prancha-icones-palco">
              <div className="prancha-app-icone prancha-app-icone-escuro" title="Ícone de aplicativo verde-floresta">
                <LogoSigap modo="emblema" variante="clara" tamanho="md" />
              </div>
              <div className="prancha-app-icone prancha-app-icone-claro" title="Ícone de aplicativo branco arquitetônico">
                <LogoSigap modo="emblema" variante="padrao" tamanho="md" />
              </div>
              <div className="prancha-favicon-amostra" title="Favicon 24px">
                <LogoSigap modo="emblema" variante="clara" tamanho="xs" simplificado />
              </div>
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">04</span>
              <div>
                <strong>Ícone de aplicativo e favicon</strong>
                <span>Emblema enquadrado e favicon oficial</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-fundo-branco-puro">
              <LogoSigap modo="vertical" variante="mono-verde" tamanho="md" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">05</span>
              <div>
                <strong>Monocromática verde</strong>
                <span>Cor única institucional (#087B49)</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-fundo-verde-floresta">
              <LogoSigap modo="vertical" variante="branca" tamanho="md" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">06</span>
              <div>
                <strong>Branca para fundos escuros</strong>
                <span>Reserva em branco puro (#FFFFFF)</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
            <div className="prancha-versao-palco prancha-fundo-branco-puro">
              <LogoSigap modo="vertical" variante="preta" tamanho="md" />
            </div>
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">07</span>
              <div>
                <strong>Preta para documentos</strong>
                <span>Impressões oficiais e ofícios (#111827)</span>
              </div>
            </div>
          </article>

          <article className="prancha-versao-cartao">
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
            <div className="prancha-versao-info">
              <span className="prancha-versao-num">08</span>
              <div>
                <strong>Versão simplificada</strong>
                <span>Leitura nítida entre 16 px e 38 px</span>
              </div>
            </div>
          </article>
        </div>
      </div>

      {/* 4. Paleta Cromática da Marca & Tipografia */}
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

      {/* 5. Aplicações em Contexto */}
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
