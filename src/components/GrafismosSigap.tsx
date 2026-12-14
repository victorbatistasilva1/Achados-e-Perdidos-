import { useId, type KeyboardEvent } from 'react';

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
        <line
          x1="0"
          y1="6.5"
          x2="360"
          y2="6.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.6"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="12"
          y1="10.5"
          x2="348"
          y2="10.5"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeOpacity="0.34"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M24 4.5V12.5M60 4.5V12.5M96 4.5V12.5M132 4.5V12.5M168 4.5V12.5M204 4.5V12.5M240 4.5V12.5M276 4.5V12.5M312 4.5V12.5M336 4.5V12.5"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeOpacity="0.36"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {variante === 'rotunda' && (
        <span className="sigap-trilho-divisor-centro">
          <svg
            viewBox="0 0 64 20"
            className="sigap-trilho-rotunda-icone"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Silhueta linear fiel das empenas escalonadas e arcada curva da Rotunda */}
            <path
              d="M3 17.5V11L6.5 9.8V6.2L10.5 4.2V2.2H12.5L17.5 6.4C27 8.4 37 8.4 46.5 6.4L51.5 3.6H53.5V5.8L57.5 8V11L61 12.2V17.5"
              stroke="currentColor"
              strokeWidth="1.05"
              strokeLinecap="round"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M18.5 17.5V12.4C18.5 10.6 20 9.4 21.8 9.4C23.6 9.4 25 10.6 25 12.4V17.5M28.5 17.5V12.8C28.5 11.1 30 10 31.8 10C33.6 10 35 11.1 35 12.8V17.5M38.5 17.5V12.4C38.5 10.6 40 9.4 41.8 9.4C43.6 9.4 45 10.6 45 12.4V17.5"
              stroke="currentColor"
              strokeWidth="0.95"
              strokeOpacity="0.82"
              vectorEffect="non-scaling-stroke"
            />
            <line x1="2" y1="17.5" x2="62" y2="17.5" stroke="currentColor" strokeWidth="1" strokeOpacity="0.65" vectorEffect="non-scaling-stroke" />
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
          <svg viewBox="0 0 28 14" width="28" height="14" fill="none">
            <path
              d="M3 11.5A11 11 0 0 1 25 11.5"
              stroke="currentColor"
              strokeWidth="1.05"
              vectorEffect="non-scaling-stroke"
            />
            <path
              d="M14 4.5V11.5M10.5 11.5H17.5"
              stroke="currentColor"
              strokeWidth="0.9"
              strokeOpacity="0.65"
              vectorEffect="non-scaling-stroke"
            />
            <circle cx="14" cy="11.5" r="1.8" fill="currentColor" />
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
        <line
          x1="0"
          y1="6.5"
          x2="360"
          y2="6.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.6"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="12"
          y1="10.5"
          x2="348"
          y2="10.5"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeOpacity="0.34"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M24 4.5V12.5M60 4.5V12.5M96 4.5V12.5M132 4.5V12.5M168 4.5V12.5M204 4.5V12.5M240 4.5V12.5M276 4.5V12.5M312 4.5V12.5M336 4.5V12.5"
          stroke="currentColor"
          strokeWidth="0.85"
          strokeOpacity="0.36"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
}

/**
 * Filete arquitetônico e ferroviário para a borda inferior de cabeçalhos institucionais,
 * combinando trilhos paralelos com dormentes sem distorção e arcada central da Rotunda em 1:1.
 */
export function TrilhaCabecalhoFerroviaria({ className = '' }: { className?: string }) {
  const idBase = useId().replace(/:/g, '');
  const padraoEsq = `sigap-trilho-esq-${idBase}`;
  const padraoDir = `sigap-trilho-dir-${idBase}`;

  return (
    <div className={`sigap-cabecalho-trilha ${className}`.trim()} aria-hidden="true">
      <svg
        className="sigap-cabecalho-trilho-lateral sigap-cabecalho-trilho-esq"
        width="100%"
        height="16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={padraoEsq} width="32" height="16" patternUnits="userSpaceOnUse">
            <line
              x1="0"
              y1="9.5"
              x2="32"
              y2="9.5"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeOpacity="0.54"
            />
            <line
              x1="0"
              y1="12.5"
              x2="32"
              y2="12.5"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeOpacity="0.28"
            />
            <line
              x1="16"
              y1="7.5"
              x2="16"
              y2="14.5"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.34"
              strokeLinecap="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height="16" fill={`url(#${padraoEsq})`} />
      </svg>

      <svg
        viewBox="0 0 112 16"
        width="112"
        height="16"
        className="sigap-cabecalho-trilha-centro"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Conexão contínua dos trilhos com pilares de transição */}
        <line
          x1="0"
          y1="9.5"
          x2="22"
          y2="9.5"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeOpacity="0.54"
        />
        <line
          x1="90"
          y1="9.5"
          x2="112"
          y2="9.5"
          stroke="currentColor"
          strokeWidth="1.1"
          strokeOpacity="0.54"
        />
        <line
          x1="0"
          y1="12.5"
          x2="112"
          y2="12.5"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.46"
        />
        <line
          x1="22"
          y1="7.5"
          x2="22"
          y2="12.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />
        <line
          x1="90"
          y1="7.5"
          x2="90"
          y2="12.5"
          stroke="currentColor"
          strokeWidth="1"
          strokeOpacity="0.45"
          strokeLinecap="round"
        />

        {/* Três vãos simétricos da arcada da Rotunda das Rocas */}
        <path
          d="M30 12.5V8.5A5 5 0 0 1 40 8.5V12.5"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeOpacity="0.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M49 12.5V9A7 7 0 0 1 63 9V12.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M72 12.5V8.5A5 5 0 0 1 82 8.5V12.5"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeOpacity="0.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Marco central em vermelho institucional e soleira arquitetônica */}
        <circle
          cx="56"
          cy="8.5"
          r="1.65"
          className="sigap-cabecalho-trilha-marco"
        />
        <line
          x1="26"
          y1="14.5"
          x2="86"
          y2="14.5"
          stroke="currentColor"
          strokeWidth="0.75"
          strokeOpacity="0.24"
          strokeLinecap="round"
        />
      </svg>

      <svg
        className="sigap-cabecalho-trilho-lateral sigap-cabecalho-trilho-dir"
        width="100%"
        height="16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id={padraoDir} width="32" height="16" patternUnits="userSpaceOnUse">
            <line
              x1="0"
              y1="9.5"
              x2="32"
              y2="9.5"
              stroke="currentColor"
              strokeWidth="1.1"
              strokeOpacity="0.54"
            />
            <line
              x1="0"
              y1="12.5"
              x2="32"
              y2="12.5"
              stroke="currentColor"
              strokeWidth="0.8"
              strokeOpacity="0.28"
            />
            <line
              x1="16"
              y1="7.5"
              x2="16"
              y2="14.5"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.34"
              strokeLinecap="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height="16" fill={`url(#${padraoDir})`} />
      </svg>
    </div>
  );
}

/**
 * Selo vetorial linear unindo o frontão escalonado fiel do Prédio Histórico,
 * três arcos da Rotunda e base ferroviária em trilhos paralelos.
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
        {/* Frontão neoclássico curvo/escalonado fiel ao Prédio Histórico do campus */}
        <path
          d="M7 14.5H11.5L13 11.2C14.8 9.2 17.4 7.4 20 6.5C22.6 7.4 25.2 9.2 27 11.2L28.5 14.5H33"
          stroke="currentColor"
          strokeWidth="1.35"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* Cornija estrutural */}
        <line
          x1="6"
          y1="16.2"
          x2="34"
          y2="16.2"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        {/* Três arcos plenos em ritmo simétrico */}
        <path
          d="M9 28.5V22.2C9 20.4 10.3 19.2 12 19.2C13.7 19.2 15 20.4 15 22.2V28.5"
          stroke="currentColor"
          strokeWidth="1.15"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M16.5 28.5V20.8C16.5 18.5 18 17.2 20 17.2C22 17.2 23.5 18.5 23.5 20.8V28.5"
          stroke="currentColor"
          strokeWidth="1.3"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M25 28.5V22.2C25 20.4 26.3 19.2 28 19.2C29.7 19.2 31 20.4 31 22.2V28.5"
          stroke="currentColor"
          strokeWidth="1.15"
          vectorEffect="non-scaling-stroke"
        />
        {/* Trilhos paralelos de base */}
        <line
          x1="5"
          y1="30.5"
          x2="35"
          y2="30.5"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <line
          x1="7"
          y1="33.5"
          x2="33"
          y2="33.5"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.6"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M11 29.5V34.5M17 29.5V34.5M23 29.5V34.5M29 29.5V34.5"
          stroke="currentColor"
          strokeWidth="0.9"
          strokeOpacity="0.52"
          vectorEffect="non-scaling-stroke"
        />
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
        {/* Grade de prancheta técnica sutil */}
        <path
          d="M24 30H696M24 88H696M24 146H696M120 14V162M360 14V162M600 14V162"
          stroke="currentColor"
          strokeWidth="0.6"
          strokeDasharray="2 5"
          strokeOpacity="0.16"
          vectorEffect="non-scaling-stroke"
        />

        {/* Via férrea principal: dois trilhos paralelos + dormentes */}
        <line x1="94" y1="84" x2="624" y2="84" stroke="currentColor" strokeWidth="1.25" strokeOpacity="0.68" vectorEffect="non-scaling-stroke" />
        <line x1="94" y1="91" x2="624" y2="91" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.4" vectorEffect="non-scaling-stroke" />
        <path
          d="M114 81V94M136 81V94M158 81V94M180 81V94M202 81V94M224 81V94M246 81V94M268 81V94M290 81V94M430 81V94M452 81V94M474 81V94M496 81V94M518 81V94M540 81V94M562 81V94M584 81V94M606 81V94"
          stroke="currentColor"
          strokeWidth="0.95"
          strokeOpacity="0.4"
          vectorEffect="non-scaling-stroke"
        />

        {/* Desvio ferroviário curvo para pátio de catalogação */}
        <path
          d="M180 84C224 84 246 42 294 42H426C474 42 496 84 540 84"
          className="sigap-mapa-desvio"
          stroke="currentColor"
          strokeWidth="1.05"
          strokeDasharray="5 4"
          strokeOpacity="0.55"
          vectorEffect="non-scaling-stroke"
        />
        <circle cx="180" cy="84" r="2.6" fill="currentColor" fillOpacity="0.7" />
        <circle cx="540" cy="84" r="2.6" fill="currentColor" fillOpacity="0.7" />

        {/* ESTAÇÃO 01: Prédio Histórico do Campus */}
        <g>
          <rect
            x="28"
            y="42"
            width="84"
            height="84"
            rx="10"
            fill="var(--mapa-cartao-fundo)"
            stroke="currentColor"
            strokeWidth="1.05"
            strokeOpacity="0.52"
            vectorEffect="non-scaling-stroke"
          />
          {/* Frontão curvo/escalonado fiel e alas simétricas */}
          <path
            d="M40 74H55L57.5 67C61.5 64 66 61.5 70 60C74 61.5 78.5 64 82.5 67L85 74H100"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
          />
          <line x1="40" y1="76" x2="100" y2="76" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.75" vectorEffect="non-scaling-stroke" />
          <path d="M47 96V82H54V96M66 96V85C66 82.6 67.8 81 70 81C72.2 81 74 82.6 74 85V96M86 96V82H93V96" stroke="currentColor" strokeWidth="1" strokeOpacity="0.85" vectorEffect="non-scaling-stroke" />
          <line x1="38" y1="98" x2="102" y2="98" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <text x="70" y="114" textAnchor="middle" fill="currentColor" fontSize="9.2" fontWeight="600" fontFamily="var(--fonte-corpo)">
            KM 01 · CAMPUS
          </text>
        </g>

        {/* PONTO CENTRAL: Rotunda Radial das Rocas */}
        <g>
          <circle
            cx="360"
            cy="88"
            r="46"
            fill="var(--mapa-rotunda-fundo)"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeOpacity="0.6"
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx="360"
            cy="88"
            r="36"
            stroke="currentColor"
            strokeWidth="0.9"
            strokeDasharray="3 4"
            strokeOpacity="0.48"
            vectorEffect="non-scaling-stroke"
          />
          {/* Baias radiais da rotunda */}
          <path
            d="M360 88L334 64M360 88L346 54M360 88L360 50M360 88L374 54M360 88L386 64"
            stroke="currentColor"
            strokeWidth="0.85"
            strokeOpacity="0.45"
            vectorEffect="non-scaling-stroke"
          />
          {/* Empenas escalonadas e arco da Rotunda */}
          <path d="M336 100H384" stroke="currentColor" strokeWidth="1.05" vectorEffect="non-scaling-stroke" />
          <path d="M342 100V88C342 81 350 75 360 75C370 75 378 81 378 88V100" stroke="currentColor" strokeWidth="1.15" vectorEffect="non-scaling-stroke" />
          <path d="M350 100V90C350 85 354.5 82 360 82C365.5 82 370 85 370 90V100" stroke="currentColor" strokeWidth="0.95" strokeOpacity="0.72" vectorEffect="non-scaling-stroke" />
          <circle cx="360" cy="88" r="2.6" fill="var(--vermelho-institucional)" />
          <text x="360" y="154" textAnchor="middle" fill="currentColor" fontSize="9.2" fontWeight="600" fontFamily="var(--fonte-corpo)">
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
            rx="10"
            fill="var(--mapa-cartao-fundo)"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeOpacity="0.64"
            vectorEffect="non-scaling-stroke"
          />
          {/* Arco de entrega */}
          <path d="M626 98V78C626 67 636.5 60 650 60C663.5 60 674 67 674 78V98" stroke="currentColor" strokeWidth="1.1" vectorEffect="non-scaling-stroke" />
          <circle cx="650" cy="79" r="9.5" fill="var(--verde-acao)" />
          <path d="M645.5 79L648.6 82.1L654.8 75.8" stroke="var(--branco-puro)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="624" y1="98" x2="676" y2="98" stroke="currentColor" strokeWidth="1.05" vectorEffect="non-scaling-stroke" />
          <text x="650" y="114" textAnchor="middle" fill="currentColor" fontSize="9.2" fontWeight="600" fontFamily="var(--fonte-corpo)">
            SALA D3 · RETORNO
          </text>
        </g>

        {/* Legenda do desvio superior */}
        <text x="360" y="31" textAnchor="middle" fill="currentColor" fillOpacity="0.78" fontSize="8.8" fontWeight="600" fontFamily="var(--fonte-corpo)">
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
              <span className="sigap-etapa-trilho-progresso" />
            </span>
            <span className="sigap-etapa-marco">
              {ehConcluida ? (
                <svg
                  viewBox="0 0 14 14"
                  width="12"
                  height="12"
                  fill="none"
                  className="sigap-etapa-check-svg"
                  aria-hidden="true"
                >
                  <path
                    d="M2.8 7.3L5.6 10.1L11.2 4.2"
                    pathLength={10}
                    className="sigap-etapa-check-traco"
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
        className="sigap-sinal-arco"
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
        className="sigap-sinal-disco"
        fill={variante === 'clara' ? 'var(--branco-puro)' : 'var(--verde-principal)'}
      />
      {/* Marca de confirmação */}
      <path
        d="M9.1 12.1L11.1 14.1L15.1 9.9"
        pathLength={10}
        className="sigap-sinal-check"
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
