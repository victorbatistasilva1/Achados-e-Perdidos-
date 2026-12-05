/**
 * Elementos visuais 3D isométricos, motivos geométricos inspirados no símbolo do IFRN
 * e indicadores de carregamento personalizados do SIGAP.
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
 * Motivo geométrico arquitetônico inspirado na matriz modular do símbolo do IFRN
 * (grade estruturada com o ponto circular superior em destaque).
 */
export function MarcaGeometricaIFRN({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 128 128"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Círculo superior esquerdo — referência institucional IFRN */}
      <circle cx="22" cy="22" r="14" fill="#EF4444" />
      {/* Blocos modulares em verde esmeralda */}
      <rect x="48" y="8" width="28" height="28" rx="6" fill="#4ADE80" />
      <rect x="88" y="8" width="28" height="28" rx="6" fill="#86EFAC" />

      <rect x="8" y="48" width="28" height="28" rx="6" fill="#4ADE80" />
      <rect x="48" y="48" width="28" height="28" rx="6" fill="#86EFAC" />
      <rect x="88" y="48" width="28" height="28" rx="6" fill="#22C55E" />

      <rect x="8" y="88" width="28" height="28" rx="6" fill="#86EFAC" />
      <rect x="48" y="88" width="28" height="28" rx="6" fill="#22C55E" />
    </svg>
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

      <ellipse cx="182" cy="236" rx="126" ry="20" fill="rgba(4, 24, 12, 0.36)" />
      <ellipse cx="182" cy="232" rx="108" ry="15" fill="rgba(34, 197, 94, 0.16)" />

      <path
        d="M44 184L180 116L316 184"
        stroke="rgba(187, 247, 208, 0.20)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle cx="72" cy="54" r="24" stroke="rgba(187, 247, 208, 0.18)" strokeWidth="1.2" />
      <circle cx="298" cy="142" r="18" stroke="rgba(248, 113, 113, 0.28)" strokeWidth="1.2" />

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

      <g>
        <path d="M92 132L180 174V232L92 190V132Z" fill="url(#sigapBoxLeft)" />
        <path d="M268 132L180 174V232L268 190V132Z" fill="url(#sigapBoxRight)" />
        <path d="M180 90L268 132L180 174L92 132L180 90Z" fill="url(#sigapBoxTop)" />
        <path d="M180 104L244 132L180 160L116 132L180 104Z" fill="#063318" opacity="0.22" />
        <path d="M122 162L152 176V188L122 174V162Z" fill="rgba(255, 255, 255, 0.24)" />
        <path d="M204 176L238 160V172L204 188V176Z" fill="rgba(255, 255, 255, 0.28)" />
        <path d="M210 194L248 176V194L210 212V194Z" fill="#C81E2B" />
        <path d="M217 198L240 187" stroke="#FEE2E2" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g>
        <rect x="44" y="74" width="94" height="46" rx="11" fill="url(#sigapTagGrad)" />
        <circle cx="59" cy="97" r="5" fill="#C81E2B" />
        <rect x="72" y="87" width="52" height="7" rx="3.5" fill="#0A4522" />
        <rect x="72" y="100" width="36" height="5" rx="2.5" fill="#4E6B59" />
      </g>

      <g>
        <path
          d="M276 34C258.327 34 244 48.327 244 66C244 89.2 276 116 276 116C276 116 308 89.2 308 66C308 48.327 293.673 34 276 34Z"
          fill="url(#sigapPinGrad)"
        />
        <circle cx="276" cy="65" r="12" fill="#FFF5F5" />
        <circle cx="276" cy="65" r="5.5" fill="#15803D" />
      </g>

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
 * Ilustração conceitual isométrica para a página Sobre o SIGAP:
 * representa o ciclo completo de catalogação, rastreabilidade e devolução na Sala D3.
 */
export function IlustracaoConceitualSigap3D() {
  return (
    <svg
      viewBox="0 0 340 240"
      className="ilustracao-conceitual-sigap"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sobreCardFront" x1="64" y1="60" x2="240" y2="190" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E6F8EC" />
        </linearGradient>
        <linearGradient id="sobreBaseGrad" x1="40" y1="150" x2="300" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#16A34A" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#0A4322" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Plataforma isométrica */}
      <path
        d="M170 120L304 176L170 226L36 176L170 120Z"
        fill="url(#sobreBaseGrad)"
        stroke="rgba(187, 247, 208, 0.28)"
        strokeWidth="1.2"
      />
      <path
        d="M170 132L276 176L170 214L64 176L170 132Z"
        stroke="rgba(134, 239, 172, 0.28)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />

      {/* Cartão catalográfico principal em perspectiva */}
      <g>
        <rect
          x="74"
          y="42"
          width="172"
          height="122"
          rx="16"
          fill="url(#sobreCardFront)"
          stroke="rgba(22, 163, 74, 0.35)"
          strokeWidth="1.5"
        />
        <path d="M74 58C74 49.163 81.163 42 90 42H230C238.837 42 246 49.163 246 58V68H74V58Z" fill="#0B4A25" />
        <circle cx="92" cy="55" r="4.5" fill="#EF4444" />
        <rect x="104" y="51.5" width="52" height="7" rx="3.5" fill="#DCFCE7" />
        <rect x="196" y="51.5" width="34" height="7" rx="3.5" fill="#4ADE80" />

        {/* Conteúdo esquemático do item */}
        <rect x="92" y="84" width="52" height="52" rx="10" fill="#D1FAE5" stroke="#86EFAC" strokeWidth="1" />
        <path d="M108 110L116 118L130 101" stroke="#15803D" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

        <rect x="156" y="88" width="72" height="9" rx="4.5" fill="#0B4A25" />
        <rect x="156" y="104" width="56" height="6" rx="3" fill="#4D6B59" />
        <rect x="156" y="116" width="64" height="6" rx="3" fill="#6F8C7B" />
        <rect x="156" y="130" width="44" height="10" rx="5" fill="#C81E2B" />
      </g>

      {/* Selo flutuante de código */}
      <g>
        <rect x="206" y="24" width="94" height="38" rx="10" fill="#07351B" stroke="#86EFAC" strokeWidth="1.4" />
        <circle cx="223" cy="43" r="5" fill="#EF4444" />
        <rect x="235" y="39" width="52" height="8" rx="4" fill="#FFFFFF" />
      </g>

      {/* Bloco de conferência Sala D3 */}
      <g>
        <rect x="42" y="130" width="84" height="44" rx="10" fill="#0B4F27" stroke="#4ADE80" strokeWidth="1.4" />
        <rect x="55" y="143" width="32" height="6" rx="3" fill="#86EFAC" />
        <rect x="55" y="154" width="58" height="7" rx="3.5" fill="#FFFFFF" />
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

      <path d="M44 56L90 77V108L44 87V56Z" fill="url(#vaziaBoxLeft)" />
      <path d="M136 56L90 77V108L136 87V56Z" fill="url(#vaziaBoxRight)" />
      <path d="M90 35L136 56L90 77L44 56L90 35Z" fill="#DCFCE7" />
      <path d="M90 43L122 56L90 69L58 56L90 43Z" fill="#07381B" opacity="0.22" />

      <path d="M44 56L26 45L72 24L90 35L44 56Z" fill="#F2FBF5" stroke="#86EFAC" strokeWidth="1" />
      <path d="M136 56L154 45L108 24L90 35L136 56Z" fill="#DCFCE7" stroke="#86EFAC" strokeWidth="1" />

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
