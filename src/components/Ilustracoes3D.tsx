/**
 * Elementos visuais 3D isométricos e indicadores de carregamento personalizados do SIGAP.
 * Paleta institucional em variações de verde e vermelho do IFRN com nitidez vetorial
 * e adaptação automática aos temas claro e escuro.
 */

export function ParticulasDecorativas({
  variante = 'clara',
}: {
  variante?: 'clara' | 'escura';
}) {
  return (
    <div
      className={`particulas-decorativas particulas-${variante}`}
      aria-hidden="true"
    >
      <span className="particula p-1" />
      <span className="particula p-2 particula-vermelha" />
      <span className="particula p-3" />
      <span className="particula p-4 particula-vermelha" />
      <span className="particula p-5" />
      <span className="particula p-6" />
    </div>
  );
}

/**
 * Ilustração 3D isométrica para a tela de boas-vindas e recuperação de acesso:
 * caixa organizadora da Sala D3, etiqueta SIGAP, chave, mochila e marcador em verde e vermelho IFRN.
 */
export function IlustracaoLogin3D() {
  return (
    <svg
      viewBox="0 0 360 270"
      className="ilustracao-3d-login"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sigapBoxTop" x1="115" y1="92" x2="245" y2="165" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F2FBF5" />
          <stop offset="100%" stopColor="#BDE8CB" />
        </linearGradient>
        <linearGradient id="sigapBoxLeft" x1="92" y1="126" x2="180" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#147D3F" />
          <stop offset="100%" stopColor="#07381B" />
        </linearGradient>
        <linearGradient id="sigapBoxRight" x1="180" y1="140" x2="268" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22A858" />
          <stop offset="100%" stopColor="#0E6330" />
        </linearGradient>
        <linearGradient id="sigapPinGrad" x1="252" y1="34" x2="296" y2="114" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#B91C1C" />
        </linearGradient>
        <linearGradient id="sigapTagGrad" x1="56" y1="68" x2="132" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DCFCE7" />
        </linearGradient>
        <linearGradient id="sigapKeyGrad" x1="230" y1="158" x2="314" y2="206" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Base e sombra suave isométrica */}
      <ellipse cx="182" cy="236" rx="126" ry="20" fill="rgba(4, 24, 12, 0.36)" />
      <ellipse cx="182" cy="232" rx="108" ry="15" fill="rgba(34, 197, 94, 0.16)" />

      {/* Grade geométrica discreta ao fundo */}
      <path
        d="M44 184L180 116L316 184"
        stroke="rgba(187, 247, 208, 0.20)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle cx="72" cy="54" r="24" stroke="rgba(187, 247, 208, 0.18)" strokeWidth="1.2" />
      <circle cx="298" cy="142" r="18" stroke="rgba(248, 113, 113, 0.28)" strokeWidth="1.2" />

      {/* Mochila estilizada 3D em variações de verde IFRN */}
      <g>
        <path
          d="M126 68C126 53 138 42 153 42H179C194 42 206 53 206 68V134H126V68Z"
          fill="#0B4F27"
        />
        <path
          d="M148 42C148 31 157 24 166 24C175 24 184 31 184 42"
          stroke="#A7F3D0"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="137" y="76" width="58" height="44" rx="10" fill="#169349" />
        <rect x="147" y="84" width="38" height="6" rx="3" fill="#DCFCE7" />
        <circle cx="166" cy="104" r="5" fill="#DC2626" />
      </g>

      {/* Caixa organizadora isométrica central */}
      <g>
        <path d="M92 132L180 174V232L92 190V132Z" fill="url(#sigapBoxLeft)" />
        <path d="M268 132L180 174V232L268 190V132Z" fill="url(#sigapBoxRight)" />
        <path d="M180 90L268 132L180 174L92 132L180 90Z" fill="url(#sigapBoxTop)" />
        <path d="M180 104L244 132L180 160L116 132L180 104Z" fill="#063318" opacity="0.22" />
        <path
          d="M122 162L152 176V188L122 174V162Z"
          fill="rgba(255, 255, 255, 0.24)"
        />
        <path
          d="M204 176L238 160V172L204 188V176Z"
          fill="rgba(255, 255, 255, 0.28)"
        />
        {/* Selo vermelho IFRN Sala D3 na face direita */}
        <path
          d="M210 194L248 176V194L210 212V194Z"
          fill="#C81E2B"
        />
        <path
          d="M217 198L240 187"
          stroke="#FEE2E2"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>

      {/* Etiqueta flutuante 3D de identificação (SIG-0042) */}
      <g>
        <rect
          x="44"
          y="74"
          width="94"
          height="46"
          rx="11"
          fill="url(#sigapTagGrad)"
        />
        <circle cx="59" cy="97" r="5" fill="#C81E2B" />
        <rect x="72" y="87" width="52" height="7" rx="3.5" fill="#0A4522" />
        <rect x="72" y="100" width="36" height="5" rx="2.5" fill="#4E6B59" />
      </g>

      {/* Marcador de localização 3D em vermelho IFRN com centro verde */}
      <g>
        <path
          d="M276 34C258.327 34 244 48.327 244 66C244 89.2 276 116 276 116C276 116 308 89.2 308 66C308 48.327 293.673 34 276 34Z"
          fill="url(#sigapPinGrad)"
        />
        <circle cx="276" cy="65" r="12" fill="#FFF5F5" />
        <circle cx="276" cy="65" r="5.5" fill="#15803D" />
      </g>

      {/* Chave dourada 3D ao lado da caixa */}
      <g>
        <circle cx="250" cy="196" r="14" fill="url(#sigapKeyGrad)" />
        <circle cx="250" cy="196" r="6" fill="#07381B" />
        <path
          d="M262 192H304C307.314 192 310 194.686 310 198C310 201.314 307.314 204 304 204H296V211H289V204H281V209H274V204H262V192Z"
          fill="url(#sigapKeyGrad)"
        />
      </g>
    </svg>
  );
}

/**
 * Ilustração 3D discreta para estados vazios ou sem resultados na busca.
 */
export function IlustracaoVazia3D() {
  return (
    <svg
      viewBox="0 0 180 130"
      className="ilustracao-3d-vazia"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vaziaBoxLeft" x1="42" y1="54" x2="90" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#147D3F" />
          <stop offset="100%" stopColor="#07381B" />
        </linearGradient>
        <linearGradient id="vaziaBoxRight" x1="90" y1="60" x2="138" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22A858" />
          <stop offset="100%" stopColor="#0F6B35" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="112" rx="62" ry="10" fill="var(--sombra-vazia-3d)" />

      {/* Caixa organizadora aberta */}
      <path d="M44 56L90 77V108L44 87V56Z" fill="url(#vaziaBoxLeft)" />
      <path d="M136 56L90 77V108L136 87V56Z" fill="url(#vaziaBoxRight)" />
      <path d="M90 35L136 56L90 77L44 56L90 35Z" fill="#DCFCE7" />
      <path d="M90 43L122 56L90 69L58 56L90 43Z" fill="#07381B" opacity="0.22" />

      {/* Abas abertas */}
      <path d="M44 56L26 45L72 24L90 35L44 56Z" fill="#F2FBF5" stroke="#86EFAC" strokeWidth="1" />
      <path d="M136 56L154 45L108 24L90 35L136 56Z" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="1" />

      {/* Lupa 3D com aro em vermelho IFRN e cabo verde escuro */}
      <g>
        <circle
          cx="126"
          cy="78"
          r="19"
          fill="var(--cartao-branco)"
          stroke="#C81E2B"
          strokeWidth="4.5"
        />
        <circle cx="126" cy="78" r="10" fill="#FEF2F2" />
        <path
          d="M140 92L153 105"
          stroke="#07381B"
          strokeWidth="6"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Indicador de carregamento personalizado com marca visual do SIGAP (verde e vermelho IFRN).
 */
export function IndicadorCarregamento({
  mensagem = 'Carregando dados...',
}: {
  mensagem?: string;
}) {
  return (
    <div className="carregamento-caixa" role="status" aria-live="polite">
      <div className="carregamento-cubo" aria-hidden="true">
        <span className="carregamento-anel" />
        <span className="carregamento-nucleo" />
      </div>
      <p className="carregamento-texto">{mensagem}</p>
    </div>
  );
}

/**
 * Grade de esqueletos visuais para carregamento de listagem de objetos.
 */
export function EsqueletoObjetos() {
  return (
    <div className="grade-etiquetas" aria-hidden="true">
      {[0, 1, 2].map((idx) => (
        <div key={idx} className="etiqueta esqueleto-cartao">
          <div className="esqueleto-linha esqueleto-topo" />
          <div className="esqueleto-foto" />
          <div className="esqueleto-linha esqueleto-titulo" />
          <div className="esqueleto-linha esqueleto-texto" />
          <div className="esqueleto-linha esqueleto-texto-curto" />
          <div className="esqueleto-botao" />
        </div>
      ))}
    </div>
  );
}
