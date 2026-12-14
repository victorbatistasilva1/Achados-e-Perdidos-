import type { KeyboardEvent } from 'react';

export interface EtapaFerroviaria {
  id: string;
  numero: string;
  rotulo: string;
  descricao?: string;
  concluida?: boolean;
  ativa?: boolean;
}

interface TrilhoDivisorProps {
  variante?: 'simples' | 'rotunda' | 'marco';
  rotulo?: string;
  className?: string;
}

/**
 * Divisor horizontal inspirado em trilhos paralelos, dormentes e arcos da Rotunda das Rocas.
 * Deve ser usado apenas como separador estrutural entre blocos (nunca atrás de texto).
 */
export function TrilhoDivisor({
  variante = 'simples',
  rotulo,
  className = '',
}: TrilhoDivisorProps) {
  return (
    <div
      className={`sigap-trilho-divisor sigap-trilho-divisor-${variante} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 16"
        className="sigap-trilho-divisor-svg"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <line x1="0" y1="6" x2="360" y2="6" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
        <line x1="12" y1="10" x2="348" y2="10" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.38" />
        <path
          d="M24 3.5V12.5M60 3.5V12.5M96 3.5V12.5M132 3.5V12.5M168 3.5V12.5M204 3.5V12.5M240 3.5V12.5M276 3.5V12.5M312 3.5V12.5M336 3.5V12.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.42"
        />
      </svg>

      {variante === 'rotunda' && (
        <span className="sigap-trilho-divisor-centro">
          <svg
            viewBox="0 0 48 20"
            className="sigap-trilho-rotunda-icone"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M4 17H44" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.7" />
            <path d="M10 17V11.5C10 8.5 12.5 6.5 15 6.5C17.5 6.5 20 8.5 20 11.5V17" stroke="currentColor" strokeWidth="1.15" />
            <path d="M19 17V9.5C19 5.5 21.5 3.5 24 3.5C26.5 3.5 29 5.5 29 9.5V17" stroke="currentColor" strokeWidth="1.35" />
            <path d="M28 17V11.5C28 8.5 30.5 6.5 33 6.5C35.5 6.5 38 8.5 38 11.5V17" stroke="currentColor" strokeWidth="1.15" />
            <circle cx="24" cy="11" r="1.6" fill="var(--vermelho)" />
          </svg>
          {rotulo && <span className="sigap-trilho-divisor-rotulo">{rotulo}</span>}
        </span>
      )}

      {variante === 'marco' && (
        <span className="sigap-trilho-divisor-marco">
          <span className="sigap-trilho-marco-pino" />
          {rotulo && <span className="sigap-trilho-divisor-rotulo">{rotulo}</span>}
        </span>
      )}

      {variante === 'simples' && (
        <span className="sigap-trilho-divisor-no">
          <svg viewBox="0 0 24 14" width="24" height="14" fill="none">
            <path d="M3 11A9 9 0 0 1 21 11" stroke="currentColor" strokeWidth="1.3" />
            <circle cx="12" cy="11" r="2.2" fill="currentColor" />
          </svg>
        </span>
      )}

      <svg
        viewBox="0 0 360 16"
        className="sigap-trilho-divisor-svg"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <line x1="0" y1="6" x2="360" y2="6" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.65" />
        <line x1="12" y1="10" x2="348" y2="10" stroke="currentColor" strokeWidth="0.9" strokeOpacity="0.38" />
        <path
          d="M24 3.5V12.5M60 3.5V12.5M96 3.5V12.5M132 3.5V12.5M168 3.5V12.5M204 3.5V12.5M240 3.5V12.5M276 3.5V12.5M312 3.5V12.5M336 3.5V12.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.42"
        />
      </svg>
    </div>
  );
}

/**
 * Filete arquitetônico e ferroviário para a borda inferior de cabeçalhos institucionais.
 */
export function TrilhaCabecalhoFerroviaria({ className = '' }: { className?: string }) {
  return (
    <div className={`sigap-cabecalho-trilha ${className}`.trim()} aria-hidden="true">
      <svg
        viewBox="0 0 1200 12"
        className="sigap-cabecalho-trilha-svg"
        fill="none"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <line x1="0" y1="7" x2="1200" y2="7" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.45" />
        <line x1="0" y1="10" x2="1200" y2="10" stroke="currentColor" strokeWidth="0.8" strokeOpacity="0.25" />
        <path
          d="M40 5V11M80 5V11M120 5V11M160 5V11M200 5V11M240 5V11M280 5V11M320 5V11M360 5V11M400 5V11M440 5V11M480 5V11M520 5V11M680 5V11M720 5V11M760 5V11M800 5V11M840 5V11M880 5V11M920 5V11M960 5V11M1000 5V11M1040 5V11M1080 5V11M1120 5V11M1160 5V11"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.34"
        />
        {/* Três arcos simplificados da Rotunda no eixo central */}
        <path d="M564 10V6.5C564 4.3 566.5 3 569 3C571.5 3 574 4.3 574 6.5V10" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
        <path d="M593 10V5.2C593 2.5 596 1.2 600 1.2C604 1.2 607 2.5 607 5.2V10" stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.8" />
        <path d="M626 10V6.5C626 4.3 628.5 3 631 3C633.5 3 636 4.3 636 6.5V10" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" />
        <circle cx="600" cy="7" r="1.8" fill="var(--vermelho)" />
      </svg>
    </div>
  );
}

/**
 * Selo vetorial simplificado unindo frontão do prédio histórico, três arcos da Rotunda
 * e base ferroviária em trilhos paralelos. Ideal para cabeçalhos de páginas institucionais.
 */
export function SeloInstitucionalArquitetonico({
  tamanho = 'md',
  className = '',
}: {
  tamanho?: 'sm' | 'md';
  className?: string;
}) {
  return (
    <span
      className={`sigap-selo-institucional sigap-selo-institucional-${tamanho} ${className}`.trim()}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 40 40"
        className="sigap-selo-institucional-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Frontão triangular simplificado do campus */}
        <path
          d="M7 14L20 7.5L33 14"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Cornija estrutural */}
        <line x1="6" y1="15.5" x2="34" y2="15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        {/* Três arcos plenos da Rotunda / janelas simétricas */}
        <path
          d="M9 28.5V22C9 20.2 10.3 19 12 19C13.7 19 15 20.2 15 22V28.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M16.5 28.5V20.5C16.5 18.2 18 16.8 20 16.8C22 16.8 23.5 18.2 23.5 20.5V28.5"
          stroke="currentColor"
          strokeWidth="1.6"
        />
        <path
          d="M25 28.5V22C25 20.2 26.3 19 28 19C29.7 19 31 20.2 31 22V28.5"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        {/* Ponto sinalizador em vermelho IFRN */}
        <circle cx="20" cy="12.2" r="1.4" fill="var(--vermelho)" />
        {/* Trilhos paralelos de base */}
        <line x1="5" y1="30.5" x2="35" y2="30.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="7" y1="33.5" x2="33" y2="33.5" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.65" strokeLinecap="round" />
        <path d="M11 29.5V34.5M17 29.5V34.5M23 29.5V34.5M29 29.5V34.5" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.6" />
      </svg>
    </span>
  );
}

/**
 * Mapa técnico de circulação ferroviária ("Entre Trilhos e Memórias"),
 * conectando o Prédio Histórico do campus, o girador radial da Rotunda das Rocas
 * e o posto de devolução na Sala D3 (SEAC · COAPAC).
 */
export function MapaCirculacaoFerroviaria({ className = '' }: { className?: string }) {
  return (
    <figure
      className={`sigap-mapa-circulacao ${className}`.trim()}
      aria-label="Diagrama ferroviário conectando o Prédio Histórico do campus, a Rotunda das Rocas e a Sala D3"
    >
      <div className="sigap-mapa-topo">
        <span className="sigap-mapa-kicker">
          Mapa de Circulação · Planta Esquemática das Rocas
        </span>
        <span className="sigap-mapa-escala">Eixo Histórico → Sala D3</span>
      </div>

      <svg
        viewBox="0 0 720 176"
        className="sigap-mapa-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Traçado ferroviário de três marcos: Prédio Histórico, Rotunda das Rocas e Sala D3"
      >
        {/* Grade de prancheta técnica muito sutil */}
        <path
          d="M24 30H696M24 88H696M24 146H696M120 14V162M360 14V162M600 14V162"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeDasharray="2 5"
          strokeOpacity="0.18"
        />

        {/* Via férrea principal: dois trilhos paralelos + dormentes */}
        <line x1="94" y1="84" x2="624" y2="84" stroke="currentColor" strokeWidth="1.8" strokeOpacity="0.72" />
        <line x1="94" y1="92" x2="624" y2="92" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.45" />
        <path
          d="M114 81V95M136 81V95M158 81V95M180 81V95M202 81V95M224 81V95M246 81V95M268 81V95M290 81V95M430 81V95M452 81V95M474 81V95M496 81V95M518 81V95M540 81V95M562 81V95M584 81V95M606 81V95"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.48"
        />

        {/* Desvio ferroviário curvo para pátio de catalogação */}
        <path
          d="M180 84C224 84 246 42 294 42H426C474 42 496 84 540 84"
          stroke="var(--azul-patrimonio)"
          strokeWidth="1.35"
          strokeDasharray="5 4"
          strokeOpacity="0.82"
        />
        <circle cx="180" cy="84" r="3" fill="var(--azul-patrimonio)" />
        <circle cx="540" cy="84" r="3" fill="var(--azul-patrimonio)" />

        {/* ESTAÇÃO 01: Prédio Histórico do Campus */}
        <g>
          <rect
            x="28"
            y="42"
            width="84"
            height="84"
            rx="12"
            fill="var(--mapa-cartao-fundo, rgba(7, 53, 27, 0.72))"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeOpacity="0.65"
          />
          {/* Frontão e janelas simétricas simplificadas */}
          <path d="M44 74L70 60L96 74" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="42" y1="76" x2="98" y2="76" stroke="currentColor" strokeWidth="1.3" />
          <path d="M48 96V82H56V96M66 96V82H74V96M84 96V82H92V96" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.88" />
          <line x1="42" y1="98" x2="98" y2="98" stroke="currentColor" strokeWidth="1.3" />
          <circle cx="70" cy="68.5" r="2.2" fill="var(--vermelho)" />
          <text x="70" y="114" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="700" fontFamily="var(--fonte-mono)">
            KM 01 · CAMPUS
          </text>
        </g>

        {/* PONTO CENTRAL: Rotunda Radial das Rocas */}
        <g>
          <circle
            cx="360"
            cy="88"
            r="46"
            fill="var(--mapa-rotunda-fundo, rgba(10, 40, 28, 0.92))"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeOpacity="0.72"
          />
          <circle
            cx="360"
            cy="88"
            r="36"
            stroke="var(--azul-patrimonio)"
            strokeWidth="1.1"
            strokeDasharray="3 4"
            strokeOpacity="0.85"
          />
          {/* Baias radiais da rotunda */}
          <path
            d="M360 88L334 64M360 88L346 54M360 88L360 50M360 88L374 54M360 88L386 64"
            stroke="currentColor"
            strokeWidth="1"
            strokeOpacity="0.55"
          />
          {/* Arco arquitetônico da Rotunda no centro */}
          <path d="M336 100H384" stroke="currentColor" strokeWidth="1.3" />
          <path d="M342 100V88C342 81 350 75 360 75C370 75 378 81 378 88V100" stroke="currentColor" strokeWidth="1.5" />
          <path d="M350 100V90C350 85 354.5 82 360 82C365.5 82 370 85 370 90V100" stroke="var(--azul-patrimonio)" strokeWidth="1.2" />
          <circle cx="360" cy="88" r="3.4" fill="var(--vermelho)" />
          <text x="360" y="154" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="700" fontFamily="var(--fonte-mono)">
            ROTUNDA DAS ROCAS · TRIAGEM
          </text>
        </g>

        {/* ESTAÇÃO 03: Sala D3 · Devolução e Guarda */}
        <g>
          <rect
            x="608"
            y="42"
            width="84"
            height="84"
            rx="12"
            fill="var(--mapa-cartao-fundo, rgba(7, 53, 27, 0.72))"
            stroke="var(--verde-principal)"
            strokeWidth="1.5"
          />
          {/* Sinal ferroviário de Via Livre + Arco de entrega */}
          <path d="M626 98V78C626 67 636.5 60 650 60C663.5 60 674 67 674 78V98" stroke="currentColor" strokeWidth="1.4" />
          <circle cx="650" cy="79" r="10" fill="var(--verde-principal)" />
          <path d="M645.5 79L648.6 82.1L654.8 75.8" stroke="var(--branco-puro)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="624" y1="98" x2="676" y2="98" stroke="currentColor" strokeWidth="1.3" />
          <text x="650" y="114" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="700" fontFamily="var(--fonte-mono)">
            SALA D3 · RETORNO
          </text>
        </g>

        {/* Legenda do desvio superior */}
        <text x="360" y="31" textAnchor="middle" fill="var(--azul-patrimonio)" fontSize="9" fontWeight="600" fontFamily="var(--fonte-mono)">
          ETIQUETA SIG-XXXX · CONFERÊNCIA DOCUMENTAL
        </text>
      </svg>
    </figure>
  );
}

interface TrilhaEtapasFerroviariaProps {
  etapas: EtapaFerroviaria[];
  etapaAtualIndex?: number;
  aoSelecionarEtapa?: (indice: number) => void;
  compacto?: boolean;
  className?: string;
  ariaLabel?: string;
}

/**
 * Indicador de etapas inspirado em traçado ferroviário com trilhos paralelos,
 * dormentes e estações com arco da Rotunda. Pode ser interativo (tabs) ou informativo.
 */
export function TrilhaEtapasFerroviaria({
  etapas,
  etapaAtualIndex,
  aoSelecionarEtapa,
  compacto = false,
  className = '',
  ariaLabel = 'Etapas do fluxo',
}: TrilhaEtapasFerroviariaProps) {
  const interativo = typeof aoSelecionarEtapa === 'function';

  function aoNavegarTeclado(evento: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (!aoSelecionarEtapa) return;
    if (evento.key === 'ArrowRight') {
      evento.preventDefault();
      aoSelecionarEtapa((idx + 1) % etapas.length);
    } else if (evento.key === 'ArrowLeft') {
      evento.preventDefault();
      aoSelecionarEtapa((idx - 1 + etapas.length) % etapas.length);
    }
  }

  return (
    <div
      className={`sigap-trilha-etapas ${compacto ? 'sigap-trilha-etapas-compacta' : ''} ${className}`.trim()}
      role={interativo ? 'tablist' : undefined}
      aria-label={interativo ? ariaLabel : undefined}
      aria-hidden={interativo ? undefined : true}
    >
      {etapas.map((etapa, idx) => {
        const ehAtual = etapaAtualIndex !== undefined ? idx === etapaAtualIndex : Boolean(etapa.ativa);
        const ehConcluida =
          etapa.concluida ?? (etapaAtualIndex !== undefined ? idx < etapaAtualIndex : Boolean(etapa.ativa));
        const classeEstado = ehAtual
          ? 'sigap-etapa-ativa'
          : ehConcluida
            ? 'sigap-etapa-concluida'
            : '';

        const conteudoEstacao = (
          <>
            <span className="sigap-etapa-trilho-conector" aria-hidden="true">
              <span className="sigap-etapa-trilho-dormentes" />
            </span>
            <span className="sigap-etapa-marco">
              {ehConcluida ? (
                <svg viewBox="0 0 14 14" width="12" height="12" fill="none" aria-hidden="true">
                  <path
                    d="M2.8 7.3L5.6 10.1L11.2 4.2"
                    stroke="currentColor"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              ) : (
                etapa.numero
              )}
            </span>
            <span className="sigap-etapa-rotulo">{etapa.rotulo}</span>
          </>
        );

        if (interativo) {
          return (
            <button
              key={etapa.id}
              type="button"
              role="tab"
              aria-selected={ehAtual}
              className={`sigap-etapa-item sigap-etapa-btn ${classeEstado}`.trim()}
              onClick={() => aoSelecionarEtapa(idx)}
              onKeyDown={(e) => aoNavegarTeclado(e, idx)}
            >
              {conteudoEstacao}
            </button>
          );
        }

        return (
          <div key={etapa.id} className={`sigap-etapa-item ${classeEstado}`.trim()}>
            {conteudoEstacao}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Sinal ferroviário histórico de "Via Livre" emoldurado por arco da Rotunda,
 * usado em mensagens de sucesso, confirmações e toasts do SIGAP.
 */
export function SinalFerroviarioSucesso({
  tamanho = 20,
  variante = 'padrao',
  className = '',
}: {
  tamanho?: number;
  variante?: 'padrao' | 'clara';
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamanho}
      height={tamanho}
      className={`sigap-sinal-sucesso sigap-sinal-sucesso-${variante} ${className}`.trim()}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Arco superior inspirado na Rotunda das Rocas */}
      <path
        d="M4.5 14V11C4.5 6.86 7.86 3.5 12 3.5C16.14 3.5 19.5 6.86 19.5 11V14"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.65"
        strokeLinecap="round"
      />
      {/* Disco sinalizador de via livre */}
      <circle
        cx="12"
        cy="12"
        r="6.8"
        fill={variante === 'clara' ? 'var(--branco-puro)' : 'var(--verde-principal)'}
      />
      {/* Marca de confirmação */}
      <path
        d="M9.1 12.1L11.1 14.1L15.1 9.9"
        stroke={variante === 'clara' ? 'var(--verde-historico)' : 'var(--branco-puro)'}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Haste ferroviária e base de trilho */}
      <line x1="12" y1="18.8" x2="12" y2="21.2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="7" y1="21.5" x2="17" y2="21.5" stroke="currentColor" strokeWidth="1.4" strokeOpacity="0.7" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Linha de horizonte ferroviária vetorial para a tela de apresentação,
 * unindo trilhos paralelos, dormentes e um pequeno marco em arco da Rotunda.
 */
export function TrilhoHorizonteAnimacao({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 1200 28"
      className={className}
      fill="none"
      preserveAspectRatio="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <line x1="0" y1="13" x2="1200" y2="13" stroke="currentColor" strokeWidth="1.35" strokeOpacity="0.55" />
      <line x1="0" y1="19" x2="1200" y2="19" stroke="currentColor" strokeWidth="1" strokeOpacity="0.34" />
      <path
        d="M24 10V22M64 10V22M104 10V22M144 10V22M184 10V22M224 10V22M264 10V22M304 10V22M344 10V22M384 10V22M424 10V22M464 10V22M504 10V22M544 10V22M656 10V22M696 10V22M736 10V22M776 10V22M816 10V22M856 10V22M896 10V22M936 10V22M976 10V22M1016 10V22M1056 10V22M1096 10V22M1136 10V22M1176 10V22"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeOpacity="0.4"
      />
      <path d="M578 13A22 22 0 0 1 622 13" stroke="currentColor" strokeWidth="1.3" strokeOpacity="0.7" />
      <circle cx="600" cy="13" r="2.6" fill="currentColor" fillOpacity="0.8" />
    </svg>
  );
}
