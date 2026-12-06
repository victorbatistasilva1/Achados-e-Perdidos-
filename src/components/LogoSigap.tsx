import { useId } from 'react';

export interface LogoSigapProps {
  /**
   * 'emblema': apenas o símbolo geométrico tecnológico do SIGAP
   * 'horizontal': símbolo + assinatura tipográfica compacta
   * 'completo': vitrine institucional com símbolo, nome e descrição completa
   */
  modo?: 'emblema' | 'horizontal' | 'completo';
  /**
   * 'clara': otimizada para fundos verde-escuros (cabeçalho, menu lateral e abertura)
   * 'padrao': adaptável aos modos claro e escuro em cartões e páginas internas
   */
  variante?: 'clara' | 'padrao';
  tamanho?: 'sm' | 'md' | 'lg' | 'xl';
  animado?: boolean;
  className?: string;
}

/**
 * Identidade visual tecnológica e simbólica do SIGAP:
 * - Moldura chanfrada com retículas de escaneamento óptico (catalogação digital e fotografia);
 * - Nó de origem em vermelho IFRN com arco de radar (item localizado no campus);
 * - Trilha contínua em "S" de fibra luminosa esmeralda-menta (rastreabilidade na Sala D3);
 * - Nó de destino com selo de confirmação (devolução segura ao proprietário).
 */
export function LogoSigap({
  modo = 'emblema',
  variante = 'padrao',
  tamanho = 'md',
  animado = false,
  className = '',
}: LogoSigapProps) {
  const uid = useId().replace(/:/g, '');
  const gradPlacaId = `sigap-placa-${uid}`;
  const gradBrilhoId = `sigap-brilho-${uid}`;
  const gradTrilhaId = `sigap-trilha-${uid}`;
  const gradPinoId = `sigap-pino-${uid}`;
  const gradCheckId = `sigap-check-${uid}`;
  const gradAbaId = `sigap-aba-${uid}`;

  const ehClara = variante === 'clara';

  const classes = [
    'logo-sigap',
    `logo-sigap-${modo}`,
    `logo-sigap-${variante}`,
    `logo-sigap-${tamanho}`,
    animado ? 'logo-sigap-animado' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className={classes}>
      <svg
        viewBox="0 0 96 96"
        className="logo-sigap-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <linearGradient
            id={gradPlacaId}
            x1="10"
            y1="8"
            x2="86"
            y2="88"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={ehClara ? '#0B532B' : '#15803D'} />
            <stop offset="52%" stopColor={ehClara ? '#06371B' : '#0A4B24'} />
            <stop offset="100%" stopColor={ehClara ? '#031D0E' : '#052813'} />
          </linearGradient>

          <radialGradient
            id={gradBrilhoId}
            cx="0"
            cy="0"
            r="1"
            gradientUnits="userSpaceOnUse"
            gradientTransform="translate(26 24) rotate(46) scale(64)"
          >
            <stop offset="0%" stopColor="#6EE7B7" stopOpacity="0.28" />
            <stop offset="55%" stopColor="#10B981" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#042F2E" stopOpacity="0" />
          </radialGradient>

          <linearGradient
            id={gradAbaId}
            x1="64"
            y1="8"
            x2="88"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#A7F3D0" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>

          <linearGradient
            id={gradTrilhaId}
            x1="28"
            y1="26"
            x2="68"
            y2="72"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#D1FAE5" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>

          <linearGradient
            id={gradPinoId}
            x1="20"
            y1="20"
            x2="36"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="100%" stopColor="#C81E2B" />
          </linearGradient>

          <linearGradient
            id={gradCheckId}
            x1="58"
            y1="58"
            x2="76"
            y2="76"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>

        {/* Placa tecnológica chanfrada (etiqueta digital inteligente) */}
        <path
          d="M26 8H64L88 32V70C88 79.941 79.941 88 70 88H26C16.059 88 8 79.941 8 70V26C8 16.059 16.059 8 26 8Z"
          fill={`url(#${gradPlacaId})`}
          stroke={ehClara ? 'rgba(167, 243, 208, 0.48)' : 'rgba(16, 185, 129, 0.42)'}
          strokeWidth="2"
          className="logo-sigap-etiqueta-borda"
        />

        {/* Iluminação ambiental interna */}
        <path
          d="M26 8H64L88 32V70C88 79.941 79.941 88 70 88H26C16.059 88 8 79.941 8 70V26C8 16.059 16.059 8 26 8Z"
          fill={`url(#${gradBrilhoId})`}
        />

        {/* Aba angular luminosa no canto superior direito */}
        <path
          d="M64 8V25C64 28.866 67.134 32 71 32H88L64 8Z"
          fill={`url(#${gradAbaId})`}
          className="logo-sigap-dobra"
        />

        {/* Grade óptica sutil de precisão (retículas de escaneamento) */}
        <path
          d="M17 29V21C17 18.791 18.791 17 21 17H29"
          stroke="rgba(167, 243, 208, 0.45)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M79 67V75C79 77.209 77.209 79 75 79H67"
          stroke="rgba(167, 243, 208, 0.45)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Arco de varredura de radar ao redor do nó de achado */}
        <path
          d="M20 40C20 28.954 28.954 20 40 20"
          stroke="rgba(252, 165, 165, 0.42)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeDasharray="3 3"
          className="logo-sigap-ilo-halo"
        />

        {/* Trilha tecnológica contínua em "S" conectando o achado à devolução */}
        <path
          d="M32 29H54C61.18 29 66 33.477 66 39.2C66 44.923 61.18 48.6 54 48.6H41.5C34.32 48.6 29.5 52.277 29.5 58C29.5 63.723 34.32 68 41.5 68H63"
          stroke={`url(#${gradTrilhaId})`}
          strokeWidth="7.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="logo-sigap-s-traco"
        />

        {/* Filamento óptico interno dando profundidade tecnológica ao S */}
        <path
          d="M35 29H54C61.18 29 66 33.477 66 39.2C66 44.923 61.18 48.6 54 48.6H41.5C34.32 48.6 29.5 52.277 29.5 58C29.5 63.723 34.32 68 41.5 68H60"
          stroke="rgba(255, 255, 255, 0.55)"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Nó de Origem: Farol vermelho IFRN (item localizado no campus) */}
        <circle
          cx="29"
          cy="29"
          r="9.2"
          fill="rgba(248, 113, 113, 0.22)"
          className="logo-sigap-ilo-halo"
        />
        <circle
          cx="29"
          cy="29"
          r="6.2"
          fill={`url(#${gradPinoId})`}
          stroke="#FFFFFF"
          strokeWidth="1.8"
          className="logo-sigap-ilo-pino"
        />

        {/* Nó de Destino: Selo esmeralda de entrega confirmada */}
        <rect
          x="59"
          y="60"
          width="16"
          height="16"
          rx="5"
          fill={`url(#${gradCheckId})`}
          stroke="#042F17"
          strokeWidth="1.6"
          className="logo-sigap-ponto-busca"
        />
        <path
          d="M63.5 68L65.9 70.5L70.8 65.5"
          stroke="#042F17"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="logo-sigap-ponto-busca"
        />

        {/* Filete institucional vermelho na base da placa */}
        <path
          d="M25 81H55"
          stroke="#EF4444"
          strokeWidth="2.8"
          strokeLinecap="round"
          className="logo-sigap-filete-vermelho"
        />
      </svg>

      {modo !== 'emblema' && (
        <div className="logo-sigap-textos">
          <span className="logo-sigap-nome">SIGAP</span>
          <span className="logo-sigap-lema">
            {modo === 'completo'
              ? 'Sistema de Gestão de Achados & Perdidos'
              : 'Achados & Perdidos · Sala D3'}
          </span>
        </div>
      )}
    </div>
  );
}
