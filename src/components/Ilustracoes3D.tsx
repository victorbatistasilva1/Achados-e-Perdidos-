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
      <circle cx="22" cy="22" r="14" fill="var(--logo-sigap-vermelho)" />
      {/* Blocos modulares em verde institucional */}
      <rect x="48" y="8" width="28" height="28" rx="6" fill="var(--superficie-escura-destaque)" />
      <rect x="88" y="8" width="28" height="28" rx="6" fill="var(--verde-claro-marca)" />

      <rect x="8" y="48" width="28" height="28" rx="6" fill="var(--superficie-escura-destaque)" />
      <rect x="48" y="48" width="28" height="28" rx="6" fill="var(--verde-claro-marca)" />
      <rect x="88" y="48" width="28" height="28" rx="6" fill="var(--verde-acao)" />

      <rect x="8" y="88" width="28" height="28" rx="6" fill="var(--verde-claro-marca)" />
      <rect x="48" y="88" width="28" height="28" rx="6" fill="var(--verde-acao)" />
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
          <stop offset="0%" stopColor="var(--papel-fundo)" />
          <stop offset="100%" stopColor="var(--verde-claro-marca)" />
        </linearGradient>
        <linearGradient id="sigapBoxLeft" x1="92" y1="126" x2="180" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--verde-acao)" />
          <stop offset="100%" stopColor="var(--verde-profundo)" />
        </linearGradient>
        <linearGradient id="sigapBoxRight" x1="180" y1="140" x2="268" y2="232" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--verde-acao)" />
          <stop offset="100%" stopColor="var(--verde-historico)" />
        </linearGradient>
        <linearGradient id="sigapPinGrad" x1="252" y1="34" x2="296" y2="114" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--logo-sigap-vermelho)" />
          <stop offset="100%" stopColor="var(--cor-erro-escuro)" />
        </linearGradient>
        <linearGradient id="sigapTagGrad" x1="56" y1="68" x2="132" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--branco-puro)" />
          <stop offset="100%" stopColor="var(--verde-claro-marca)" />
        </linearGradient>
        <linearGradient id="sigapKeyGrad" x1="230" y1="158" x2="314" y2="206" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--areia-arquitetonica)" />
          <stop offset="100%" stopColor="var(--vermelho-complementar)" />
        </linearGradient>
      </defs>

      <ellipse cx="182" cy="236" rx="126" ry="20" fill="rgba(16, 44, 34, 0.38)" />
      <ellipse cx="182" cy="232" rx="108" ry="15" fill="rgba(46, 139, 60, 0.18)" />

      {/* Arcada radial da Rotunda e linha de trilhos paralelos no plano de fundo */}
      <path
        d="M36 202V132C36 62 96 24 180 24C264 24 324 62 324 132V202"
        stroke="rgba(186, 230, 253, 0.28)"
        strokeWidth="1.4"
        strokeDasharray="5 4"
      />
      <path
        d="M52 202V136C52 74 106 40 180 40C254 40 308 74 308 136V202"
        stroke="rgba(126, 227, 168, 0.24)"
        strokeWidth="1.2"
      />
      <line x1="28" y1="214" x2="332" y2="214" stroke="rgba(186, 230, 253, 0.30)" strokeWidth="1.4" />
      <line x1="40" y1="220" x2="320" y2="220" stroke="rgba(126, 227, 168, 0.22)" strokeWidth="1" />
      <path
        d="M46 212V222M74 212V222M102 212V222M258 212V222M286 212V222M314 212V222"
        stroke="rgba(213, 232, 218, 0.25)"
        strokeWidth="1.2"
      />

      <path
        d="M44 184L180 116L316 184"
        stroke="rgba(126, 227, 168, 0.20)"
        strokeWidth="1.2"
        strokeDasharray="4 4"
      />
      <circle cx="72" cy="54" r="24" stroke="rgba(186, 230, 253, 0.22)" strokeWidth="1.2" />
      <circle cx="298" cy="142" r="18" stroke="rgba(248, 113, 113, 0.28)" strokeWidth="1.2" />

      <g>
        <path
          d="M126 68C126 53 138 42 153 42H179C194 42 206 53 206 68V134H126V68Z"
          fill="var(--verde-historico)"
        />
        <path
          d="M148 42C148 31 157 24 166 24C175 24 184 31 184 42"
          stroke="var(--superficie-escura-destaque)"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <rect x="137" y="76" width="58" height="44" rx="10" fill="var(--verde-acao)" />
        <rect x="147" y="84" width="38" height="6" rx="3" fill="var(--verde-claro-marca)" />
        <circle cx="166" cy="104" r="5" fill="var(--logo-sigap-vermelho)" />
      </g>

      <g>
        <path d="M92 132L180 174V232L92 190V132Z" fill="url(#sigapBoxLeft)" />
        <path d="M268 132L180 174V232L268 190V132Z" fill="url(#sigapBoxRight)" />
        <path d="M180 90L268 132L180 174L92 132L180 90Z" fill="url(#sigapBoxTop)" />
        <path d="M180 104L244 132L180 160L116 132L180 104Z" fill="var(--verde-profundo)" opacity="0.22" />
        <path d="M122 162L152 176V188L122 174V162Z" fill="rgba(255, 255, 255, 0.24)" />
        <path d="M204 176L238 160V172L204 188V176Z" fill="rgba(255, 255, 255, 0.28)" />
        <path d="M210 194L248 176V194L210 212V194Z" fill="var(--logo-sigap-vermelho)" />
        <path d="M217 198L240 187" stroke="var(--vermelho-identidade-suave)" strokeWidth="2.5" strokeLinecap="round" />
      </g>

      <g>
        <rect x="44" y="74" width="94" height="46" rx="11" fill="url(#sigapTagGrad)" />
        <circle cx="59" cy="97" r="5" fill="var(--logo-sigap-vermelho)" />
        <rect x="72" y="87" width="52" height="7" rx="3.5" fill="var(--verde-profundo)" />
        <rect x="72" y="100" width="36" height="5" rx="2.5" fill="var(--cor-info)" />
      </g>

      <g>
        <path
          d="M276 34C258.327 34 244 48.327 244 66C244 89.2 276 116 276 116C276 116 308 89.2 308 66C308 48.327 293.673 34 276 34Z"
          fill="url(#sigapPinGrad)"
        />
        <circle cx="276" cy="65" r="12" fill="var(--branco-puro)" />
        <circle cx="276" cy="65" r="5.5" fill="var(--verde-acao)" />
      </g>

      <g>
        <circle cx="250" cy="196" r="14" fill="url(#sigapKeyGrad)" />
        <circle cx="250" cy="196" r="6" fill="var(--verde-profundo)" />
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
 * representa o ciclo completo de catalogação, rastreabilidade e devolução na Sala D3
 * sob arcos inspirados na Rotunda e conexão em trilhos paralelos.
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
          <stop offset="0%" stopColor="var(--branco-puro)" />
          <stop offset="100%" stopColor="var(--papel-suave)" />
        </linearGradient>
        <linearGradient id="sobreBaseGrad" x1="40" y1="150" x2="300" y2="215" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--verde-acao)" stopOpacity="0.34" />
          <stop offset="100%" stopColor="var(--verde-profundo)" stopOpacity="0.16" />
        </linearGradient>
      </defs>

      {/* Arco da Rotunda e eixos radiais ao fundo */}
      <path
        d="M36 174V112C36 48 92 14 170 14C248 14 304 48 304 112V174"
        stroke="rgba(186, 230, 253, 0.34)"
        strokeWidth="1.4"
        strokeDasharray="5 4"
      />
      <path
        d="M52 174V114C52 58 102 28 170 28C238 28 288 58 288 114V174"
        stroke="rgba(126, 227, 168, 0.28)"
        strokeWidth="1.1"
      />

      {/* Silhueta discreta do frontão histórico do campus ao fundo */}
      <path
        d="M118 42H154L162 29C165 24 175 24 178 29L186 42H222"
        stroke="rgba(213, 232, 218, 0.36)"
        strokeWidth="1.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Plataforma isométrica e trilho contínuo com dormentes */}
      <path
        d="M170 120L304 176L170 226L36 176L170 120Z"
        fill="url(#sobreBaseGrad)"
        stroke="rgba(158, 234, 185, 0.28)"
        strokeWidth="1.2"
      />
      <path
        d="M170 132L276 176L170 214L64 176L170 132Z"
        stroke="rgba(126, 227, 168, 0.28)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <line x1="28" y1="198" x2="312" y2="198" stroke="rgba(186, 230, 253, 0.42)" strokeWidth="1.4" />
      <line x1="42" y1="205" x2="298" y2="205" stroke="rgba(158, 234, 185, 0.26)" strokeWidth="1.1" />
      <path
        d="M54 196V207M82 196V207M110 196V207M230 196V207M258 196V207M286 196V207"
        stroke="rgba(213, 232, 218, 0.34)"
        strokeWidth="1.3"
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
          stroke="rgba(46, 139, 60, 0.38)"
          strokeWidth="1.5"
        />
        <path d="M74 58C74 49.163 81.163 42 90 42H230C238.837 42 246 49.163 246 58V68H74V58Z" fill="var(--verde-historico)" />
        <circle cx="92" cy="55" r="4.5" fill="var(--logo-sigap-vermelho)" />
        <rect x="104" y="51.5" width="52" height="7" rx="3.5" fill="var(--verde-claro-marca)" />
        <rect x="196" y="51.5" width="34" height="7" rx="3.5" fill="var(--verde-acao)" />

        {/* Conteúdo esquemático do item */}
        <rect x="92" y="84" width="52" height="52" rx="10" fill="var(--verde-claro-marca)" stroke="var(--papel-borda-forte)" strokeWidth="1" />
        <path d="M108 110L116 118L130 101" stroke="var(--verde-acao)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />

        <rect x="156" y="88" width="72" height="9" rx="4.5" fill="var(--verde-historico)" />
        <rect x="156" y="104" width="56" height="6" rx="3" fill="var(--cor-info)" />
        <rect x="156" y="116" width="64" height="6" rx="3" fill="var(--papel-texto-secundario)" />
        <rect x="156" y="130" width="52" height="10" rx="5" fill="var(--vermelho-institucional)" />
      </g>

      {/* Selo flutuante de código SIGAP */}
      <g>
        <rect x="206" y="24" width="96" height="38" rx="10" fill="var(--verde-profundo)" stroke="var(--superficie-escura-info)" strokeWidth="1.4" />
        <circle cx="223" cy="43" r="5" fill="var(--logo-sigap-vermelho)" />
        <rect x="235" y="39" width="54" height="8" rx="4" fill="var(--branco-puro)" />
      </g>

      {/* Marcador de localização do achado */}
      <g>
        <path
          d="M276 92C264.95 92 256 100.95 256 112C256 126.5 276 144 276 144C276 144 296 126.5 296 112C296 100.95 287.05 92 276 92Z"
          fill="var(--verde-acao)"
          stroke="var(--verde-claro-marca)"
          strokeWidth="1.3"
        />
        <circle cx="276" cy="112" r="5" fill="var(--papel-fundo)" />
        <circle cx="276" cy="112" r="2.3" fill="var(--logo-sigap-vermelho)" />
      </g>

      {/* Bloco de conferência Sala D3 */}
      <g>
        <rect x="40" y="130" width="88" height="44" rx="10" fill="var(--verde-historico)" stroke="var(--superficie-escura-destaque)" strokeWidth="1.4" />
        <rect x="53" y="143" width="34" height="6" rx="3" fill="var(--superficie-escura-destaque)" />
        <rect x="53" y="154" width="60" height="7" rx="3.5" fill="var(--papel-fundo)" />
      </g>
    </svg>
  );
}

/**
 * Ilustração exclusiva para estados vazios: pertence protegido sob o arco duplo da
 * Rotunda das Rocas, lupa de conferência e base ferroviária em trilho e dormentes.
 */
export function IlustracaoVazia3D() {
  return (
    <svg
      viewBox="0 0 190 136"
      className="ilustracao-3d-vazia"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="vaziaBoxLeft" x1="46" y1="54" x2="94" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--verde-acao)" />
          <stop offset="100%" stopColor="var(--verde-profundo)" />
        </linearGradient>
        <linearGradient id="vaziaBoxRight" x1="94" y1="60" x2="142" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--verde-acao)" />
          <stop offset="100%" stopColor="var(--verde-historico)" />
        </linearGradient>
      </defs>

      <ellipse cx="94" cy="118" rx="64" ry="8" fill="var(--sombra-vazia-3d)" />

      {/* Silhueta discreta do frontão neoclássico fiel do campus */}
      <path
        d="M54 23H77L81.5 17.5C84.8 13.5 90.6 10.2 95 8.5C99.4 10.2 105.2 13.5 108.5 17.5L113 23H136M42 26H148"
        stroke="var(--borda-forte)"
        strokeWidth="1"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.4"
      />

      {/* Arco duplo da Rotunda Ferroviária das Rocas */}
      <path
        d="M28 110V54C28 24 58 8 95 8C132 8 162 24 162 54V110"
        stroke="var(--azul-patrimonio)"
        strokeWidth="1.4"
        strokeDasharray="4 4"
        opacity="0.58"
      />
      <path
        d="M38 110V56C38 31 63 16 95 16C127 16 152 31 152 56V110"
        stroke="var(--verde-claro-borda)"
        strokeWidth="1.2"
        opacity="0.7"
      />

      {/* Poste de sinalização ferroviária histórica à esquerda */}
      <g opacity="0.72">
        <line x1="22" y1="74" x2="22" y2="110" stroke="var(--borda-forte)" strokeWidth="1.4" />
        <line x1="22" y1="80" x2="31" y2="76" stroke="var(--vermelho)" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="22" cy="73" r="3" fill="var(--cartao-branco)" stroke="var(--azul-patrimonio)" strokeWidth="1.3" />
      </g>

      {/* Base ferroviária discreta em trilhos e dormentes */}
      <line x1="16" y1="110" x2="174" y2="110" stroke="var(--borda-forte)" strokeWidth="1.6" />
      <line x1="24" y1="115" x2="166" y2="115" stroke="var(--azul-patrimonio)" strokeWidth="1" opacity="0.55" />
      <path
        d="M32 108V117M52 108V117M72 108V117M118 108V117M138 108V117M158 108V117"
        stroke="var(--borda-forte)"
        strokeWidth="1.1"
        opacity="0.6"
      />

      {/* Caixa catalográfica da Sala D3 */}
      <path d="M48 56L94 77V108L48 87V56Z" fill="url(#vaziaBoxLeft)" />
      <path d="M140 56L94 77V108L140 87V56Z" fill="url(#vaziaBoxRight)" />
      <path d="M94 35L140 56L94 77L48 56L94 35Z" fill="var(--verde-claro-marca)" />
      <path d="M94 43L126 56L94 69L62 56L94 43Z" fill="var(--verde-profundo)" opacity="0.22" />

      <path d="M48 56L30 45L76 24L94 35L48 56Z" fill="var(--papel-fundo)" stroke="var(--papel-borda-forte)" strokeWidth="1" />
      <path d="M140 56L158 45L112 24L94 35L140 56Z" fill="var(--verde-claro-marca)" stroke="var(--papel-borda-forte)" strokeWidth="1" />

      {/* Lupa de busca com acento institucional */}
      <g>
        <circle
          cx="132"
          cy="78"
          r="18"
          fill="var(--cartao-branco)"
          stroke="var(--logo-sigap-vermelho)"
          strokeWidth="4.2"
        />
        <circle cx="132" cy="78" r="9.5" fill="var(--azul-patrimonio-suave)" />
        <path
          d="M145 91L158 104"
          stroke="var(--verde-profundo)"
          strokeWidth="5.5"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

/**
 * Indicador de carregamento autoral inspirado em trilhos ferroviários:
 * uma linha percorre o trajeto com dormentes e desvio suave até alcançar o ponto de localização.
 */
export function IndicadorCarregamento({
  mensagem = 'Carregando dados...',
}: {
  mensagem?: string;
}) {
  return (
    <div className="carregamento-caixa" role="status" aria-live="polite">
      <div className="carregamento-trilho-palco" aria-hidden="true">
        <svg
          viewBox="0 0 240 58"
          className="carregamento-trilho-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Base ferroviária paralela discreta */}
          <path
            d="M22 42H122C138 42 148 34 164 34H202"
            className="carregamento-trilho-secundario"
            strokeWidth="1"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Dormentes discretos ao longo do percurso */}
          <path
            d="M34 35.5V43.5M50 35.5V43.5M66 35.5V43.5M82 35.5V43.5M98 35.5V43.5M114 35.5V43.5M131 34V42M148 30V38M165 27.5V35.5M181 27.5V35.5M195 27.5V35.5"
            className="carregamento-trilho-dormentes"
            strokeWidth="1"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Via-guia estática do trajeto */}
          <path
            d="M22 38H122C138 38 148 30 164 30H202"
            className="carregamento-trilho-guia"
            strokeWidth="1.6"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Marco de partida (origem do trajeto) */}
          <circle cx="22" cy="38" r="3" className="carregamento-origem-ponto" />

          {/* Linha animada percorrendo o trajeto até o destino */}
          <path
            d="M22 38H122C138 38 148 30 164 30H202"
            pathLength={100}
            className="carregamento-trilho-percurso"
            strokeWidth="2.5"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />

          {/* Ponto de chegada / localização na plataforma */}
          <g className="carregamento-pino-grupo">
            <circle
              cx="208"
              cy="30"
              r="11"
              className="carregamento-pino-onda"
              strokeWidth="1.25"
            />
            <path
              d="M208 11.5C202.7 11.5 198.5 15.7 198.5 21C198.5 27.8 208 37 208 37C208 37 217.5 27.8 217.5 21C217.5 15.7 213.3 11.5 208 11.5Z"
              className="carregamento-pino-corpo"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <circle cx="208" cy="20.8" r="3.4" className="carregamento-pino-centro" />
            <circle cx="208" cy="30" r="2.2" className="carregamento-destino-base" />
          </g>
        </svg>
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
          <div className="esqueleto-trilho-topo" />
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
