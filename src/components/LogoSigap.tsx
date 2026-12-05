import { useId } from 'react';

export interface LogoSigapProps {
  /**
   * 'emblema': apenas o símbolo geométrico do SIGAP
   * 'horizontal': símbolo + assinatura tipográfica compacta
   * 'completo': vitrine institucional com símbolo, nome e descrição completa
   */
  modo?: 'emblema' | 'horizontal' | 'completo';
  /**
   * 'clara': otimizada para fundos verde-escuros (cabeçalho e abertura)
   * 'padrao': adaptável aos modos claro e escuro em cartões e páginas internas
   */
  variante?: 'clara' | 'padrao';
  tamanho?: 'sm' | 'md' | 'lg' | 'xl';
  animado?: boolean;
  className?: string;
}

/**
 * Marca visual criativa do SIGAP:
 * une uma etiqueta de identificação com canto dobrado (catalogação na Sala D3),
 * o monograma geométrico "S" contínuo e o ponto de localização vermelho IFRN
 * simbolizando pertences encontrados e devolvidos com segurança.
 */
export function LogoSigap({
  modo = 'emblema',
  variante = 'padrao',
  tamanho = 'md',
  animado = false,
  className = '',
}: LogoSigapProps) {
  const uid = useId().replace(/:/g, '');
  const gradFundoId = `sigap-logo-fundo-${uid}`;
  const gradDobraId = `sigap-logo-dobra-${uid}`;
  const gradFitaId = `sigap-logo-fita-${uid}`;
  const gradPinoId = `sigap-logo-pino-${uid}`;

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
            id={gradFundoId}
            x1="12"
            y1="10"
            x2="86"
            y2="86"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={ehClara ? '#0B4D27' : '#168541'} />
            <stop offset="100%" stopColor={ehClara ? '#052713' : '#083B1D'} />
          </linearGradient>

          <linearGradient
            id={gradDobraId}
            x1="60"
            y1="10"
            x2="86"
            y2="36"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor={ehClara ? '#86EFAC' : '#4ADE80'} />
            <stop offset="100%" stopColor={ehClara ? '#22C55E' : '#15803D'} />
          </linearGradient>

          <linearGradient
            id={gradFitaId}
            x1="30"
            y1="32"
            x2="66"
            y2="76"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="100%" stopColor="#DCFCE7" />
          </linearGradient>

          <linearGradient
            id={gradPinoId}
            x1="21"
            y1="21"
            x2="33"
            y2="33"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F87171" />
            <stop offset="100%" stopColor="#C81E2B" />
          </linearGradient>
        </defs>

        {/* Corpo da etiqueta chanfrada (canto superior direito dobrado) */}
        <path
          d="M28 10H61L86 35V70C86 78.837 78.837 86 70 86H26C17.163 86 10 78.837 10 70V28C10 18.059 18.059 10 28 10Z"
          fill={`url(#${gradFundoId})`}
          stroke={ehClara ? 'rgba(187, 247, 208, 0.42)' : 'rgba(21, 128, 61, 0.35)'}
          strokeWidth="2.2"
          className="logo-sigap-etiqueta-borda"
        />

        {/* Dobra geométrica do canto superior direito */}
        <path
          d="M61 10V27C61 31.418 64.582 35 69 35H86L61 10Z"
          fill={`url(#${gradDobraId})`}
          className="logo-sigap-dobra"
        />

        {/* Ilhós de localização em vermelho IFRN (farol de item encontrado) */}
        <circle
          cx="26.5"
          cy="26.5"
          r="8.5"
          fill="rgba(255, 255, 255, 0.14)"
          className="logo-sigap-ilo-halo"
        />
        <circle
          cx="26.5"
          cy="26.5"
          r="5.5"
          fill={`url(#${gradPinoId})`}
          stroke="#FFFFFF"
          strokeWidth="1.6"
          className="logo-sigap-ilo-pino"
        />

        {/* Monograma contínuo "S" estilizado como trilha de busca e devolução */}
        <path
          d="M59.5 39H42C36.477 39 32 42.582 32 47C32 51.418 36.477 54.5 42 54.5H54C59.523 54.5 64 57.582 64 62C64 66.418 59.523 70 54 70H35.5"
          stroke={`url(#${gradFitaId})`}
          strokeWidth="9.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="logo-sigap-s-traco"
        />

        {/* Ponta de descoberta no término do "S" em verde luminoso + filete vermelho */}
        <circle
          cx="60"
          cy="39"
          r="4.2"
          fill="#4ADE80"
          className="logo-sigap-ponto-busca"
        />
        <path
          d="M27 78.5H69"
          stroke="#C81E2B"
          strokeWidth="3.2"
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
