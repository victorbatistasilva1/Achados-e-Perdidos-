export interface LogoSigapProps {
  /**
   * 'emblema': apenas o símbolo oficial isolado
   * 'horizontal': símbolo à esquerda + assinatura tipográfica à direita
   * 'vertical': símbolo acima + assinatura tipográfica centralizada
   * 'completo': assinatura horizontal completa com as 3 linhas institucionais
   */
  modo?: 'emblema' | 'horizontal' | 'vertical' | 'completo';
  /**
   * 'padrao': cores chapadas oficiais (adaptável a fundos claros e modo escuro)
   * 'clara': fundo escuro institucional (verde-floresta / grafite)
   * 'mono-verde': versão monocromática em verde institucional (#087B49)
   * 'branca': versão totalmente branca para fundos escuros
   * 'preta': versão monocromática preta para documentos institucionais
   */
  variante?: 'padrao' | 'clara' | 'mono-verde' | 'branca' | 'preta';
  tamanho?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Versão simplificada otimizada para tamanhos reduzidos (16px–32px). */
  simplificado?: boolean;
  /** Exibe a terceira linha institucional ("IFRN • CAMPUS NATAL – CENTRO HISTÓRICO"). */
  exibirSubtituloCampus?: boolean;
  /** Exibe linha sutil separadora entre "SIGAP" e o subtítulo. */
  exibirLinhaDivisoria?: boolean;
  /** Exibe separador vertical entre o símbolo e a tipografia (ideal para cabeçalho digital). */
  divisorVertical?: boolean;
  animado?: boolean;
  className?: string;
}

const CORES_VARIANTE = {
  padrao: {
    primaria: 'var(--logo-sigap-primaria, #075234)',
    secundaria: 'var(--logo-sigap-secundaria, #087B49)',
    destaque: 'var(--logo-sigap-destaque, #159957)',
    detalheVermelho: 'var(--logo-sigap-vermelho, #C52B40)',
  },
  clara: {
    primaria: '#F5F5EF',
    secundaria: '#D5E9DC',
    destaque: '#34D399',
    detalheVermelho: '#F87171',
  },
  'mono-verde': {
    primaria: '#087B49',
    secundaria: '#087B49',
    destaque: '#087B49',
    detalheVermelho: '#087B49',
  },
  branca: {
    primaria: '#FFFFFF',
    secundaria: '#FFFFFF',
    destaque: '#FFFFFF',
    detalheVermelho: '#FFFFFF',
  },
  preta: {
    primaria: '#111827',
    secundaria: '#111827',
    destaque: '#111827',
    detalheVermelho: '#111827',
  },
} as const;

/**
 * Logomarca oficial do SIGAP ("Entre Trilhos e Memórias"):
 * une a fachada histórica estilizada do campus, o arco segmentado da Rotunda
 * Ferroviária das Rocas, o marcador de localização integrado e os trilhos de retorno.
 */
export function LogoSigap({
  modo = 'emblema',
  variante = 'padrao',
  tamanho = 'md',
  simplificado = false,
  exibirSubtituloCampus = modo === 'completo' || modo === 'vertical',
  exibirLinhaDivisoria = modo === 'completo' || modo === 'vertical',
  divisorVertical = false,
  animado = false,
  className = '',
}: LogoSigapProps) {
  const paleta = CORES_VARIANTE[variante];
  const mostrarDetalheVermelho =
    (variante === 'padrao' || variante === 'clara') && !simplificado;

  const classes = [
    'logo-sigap',
    `logo-sigap-${modo}`,
    `logo-sigap-${variante}`,
    `logo-sigap-${tamanho}`,
    simplificado ? 'logo-sigap-simplificado' : '',
    divisorVertical ? 'logo-sigap-com-divisor-vertical' : '',
    animado ? 'logo-sigap-animado' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <svg
        viewBox="0 0 120 112"
        className="logo-sigap-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* 1. Arco superior inspirado na Rotunda Ferroviária das Rocas */}
        {simplificado ? (
          <g className="logo-sigap-arco">
            <path
              d="M15.44 57.74 A45 45 0 0 1 43.87 22.00 L47.82 32.26 A34 34 0 0 0 26.33 59.27 Z"
              fill={paleta.destaque}
            />
            <path
              d="M76.13 22.00 A45 45 0 0 1 104.56 57.74 L93.67 59.27 A34 34 0 0 0 72.18 32.26 Z"
              fill={paleta.primaria}
            />
          </g>
        ) : (
          <g className="logo-sigap-arco">
            {/* Segmentos da esquerda */}
            <path
              d="M15.24 59.30 A45 45 0 0 1 19.90 43.57 L28.82 48.11 A35 35 0 0 0 25.19 60.34 Z"
              fill={paleta.primaria}
            />
            <path
              d="M21.03 41.50 A45 45 0 0 1 31.68 29.03 L37.97 36.80 A35 35 0 0 0 29.69 46.50 Z"
              fill={paleta.destaque}
            />
            <path
              d="M33.55 27.60 A45 45 0 0 1 46.09 21.20 L49.18 30.71 A35 35 0 0 0 39.43 35.69 Z"
              fill={paleta.secundaria}
            />
            {/* Segmentos da direita */}
            <path
              d="M73.91 21.20 A45 45 0 0 1 86.45 27.60 L80.57 35.69 A35 35 0 0 0 70.82 30.71 Z"
              fill={paleta.primaria}
            />
            <path
              d="M88.32 29.03 A45 45 0 0 1 98.97 41.50 L90.31 46.50 A35 35 0 0 0 82.03 36.80 Z"
              fill={paleta.primaria}
            />
            <path
              d="M100.10 43.57 A45 45 0 0 1 104.76 59.30 L94.81 60.34 A35 35 0 0 0 91.18 48.11 Z"
              fill={paleta.secundaria}
            />
          </g>
        )}

        {/* 2. Marcador de localização integrado ao fecho superior do arco */}
        <g className="logo-sigap-pino">
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M60 6.5C53.37 6.5 48 11.87 48 18.5C48 26.6 60 36.5 60 36.5C60 36.5 72 26.6 72 18.5C72 11.87 66.63 6.5 60 6.5ZM60 13.7A4.8 4.8 0 1 0 60 23.3A4.8 4.8 0 1 0 60 13.7Z"
            fill={paleta.destaque}
          />
          {mostrarDetalheVermelho && (
            <circle cx="60" cy="18.5" r="2.1" fill={paleta.detalheVermelho} />
          )}
        </g>

        {/* 3. Fachada institucional estilizada com vãos em espaço negativo */}
        {simplificado ? (
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="
              M53.2 43.5 C54.2 40.4 56.9 38.8 60 38.8 C63.1 38.8 65.8 40.4 66.8 43.5
              H71.2 V46.2 H94.2 V48.4 H92.5 V69 H94.8 V71.5 H25.2 V69 H27.5 V48.4 H25.8 V46.2 H48.8 V43.5 Z
              M54.8 71.5 V59.2 A5.2 5.2 0 0 1 65.2 59.2 V71.5 Z
              M34 52 H43.5 V64 H34 Z
              M76.5 52 H86 V64 H76.5 Z
            "
            fill={paleta.primaria}
            className="logo-sigap-fachada"
          />
        ) : (
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="
              M53.2 43.5 C54.2 40.4 56.9 38.8 60 38.8 C63.1 38.8 65.8 40.4 66.8 43.5
              H71.2 V46.2 H94.2 V48.4 H92.5 V69 H94.8 V71.5 H25.2 V69 H27.5 V48.4 H25.8 V46.2 H48.8 V43.5 Z
              M54.8 71.5 V59.2 A5.2 5.2 0 0 1 65.2 59.2 V71.5 Z
              M56.8 53.6 V48.2 A3.2 3.2 0 0 1 63.2 48.2 V53.6 Z
              M30.5 49.6 H33.9 V55.6 H30.5 Z
              M36.6 49.6 H40 V55.6 H36.6 Z
              M42.7 49.6 H46.1 V55.6 H42.7 Z
              M30.5 58.6 H33.9 V66.4 H30.5 Z
              M36.6 58.6 H40 V66.4 H36.6 Z
              M42.7 58.6 H46.1 V66.4 H42.7 Z
              M73.9 49.6 H77.3 V55.6 H73.9 Z
              M80 49.6 H83.4 V55.6 H80 Z
              M86.1 49.6 H89.5 V55.6 H86.1 Z
              M73.9 58.6 H77.3 V66.4 H73.9 Z
              M80 58.6 H83.4 V66.4 H80 Z
              M86.1 58.6 H89.5 V66.4 H86.1 Z
            "
            fill={paleta.primaria}
            className="logo-sigap-fachada"
          />
        )}

        {/* 4. Trilhos ferroviários estilizados e curva de retorno na base */}
        <g className="logo-sigap-trilhos">
          {/* Trilho externo esquerdo */}
          <path
            d="M47.8 71.5 C43.5 81 30 92.5 14 101.2 L17.6 102.6 C33.5 93.8 45.8 82.4 50.8 71.5 Z"
            fill={paleta.secundaria}
          />
          {/* Trilho interno direito */}
          <path
            d="M57.6 71.5 C53.8 81.8 45.2 93.4 36.2 103.5 L40.6 104 C49.5 94 57.2 82.4 60.8 71.5 Z"
            fill={paleta.secundaria}
          />
          {/* Dormentes em perspectiva conduzindo o olhar para a base */}
          {simplificado ? (
            <>
              <path d="M41.5 76.2 H54.8 L53.4 78.6 H39.2 Z" fill={paleta.primaria} />
              <path d="M33.2 83.2 H50.2 L48.4 86.2 H29.8 Z" fill={paleta.primaria} />
              <path d="M21.8 92.2 H44.2 L41.8 95.8 H17.4 Z" fill={paleta.primaria} />
            </>
          ) : (
            <>
              <path d="M43.8 74.8 H55.6 L54.6 76.7 H42.1 Z" fill={paleta.primaria} />
              <path d="M37.8 80.2 H52.4 L51.1 82.5 H35.5 Z" fill={paleta.primaria} />
              <path d="M30.5 86.2 H48.2 L46.6 89.0 H27.5 Z" fill={paleta.primaria} />
              <path d="M21.4 93.2 H43.4 L41.4 96.5 H17.4 Z" fill={paleta.primaria} />
            </>
          )}

          {/* Traço amplo de conexão e retorno à direita */}
          <path
            d="M64.2 71.5 H94.8 C89.2 82.5 77.6 94.2 63.4 103.8 H44.4 C53.6 94.2 60.4 83.4 64.2 71.5 Z"
            fill={paleta.primaria}
          />
        </g>
      </svg>

      {modo !== 'emblema' && (
        <div className="logo-sigap-textos">
          <span className="logo-sigap-nome">SIGAP</span>
          {exibirLinhaDivisoria && (
            <span className="logo-sigap-divisor" aria-hidden="true" />
          )}
          <span className="logo-sigap-lema">
            {modo === 'completo' || modo === 'vertical'
              ? 'SISTEMA DE GESTÃO DE ACHADOS & PERDIDOS'
              : 'Achados & Perdidos · Sala D3'}
          </span>
          {exibirSubtituloCampus && (
            <span className="logo-sigap-campus">
              IFRN • CAMPUS NATAL – CENTRO HISTÓRICO
            </span>
          )}
        </div>
      )}
    </div>
  );
}
