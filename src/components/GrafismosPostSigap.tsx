import { useId } from 'react';
import type { FormatoArteInstagram, TemaArteInstagram } from '../types/sigap';
import { CasaraoLineArtGeometria, RotundaLineArtGeometria } from './FachadasCampus';
import { LogoSigap } from './LogoSigap';

/**
 * Fundo gráfico institucional para os posts do SIGAP:
 * - Grade discreta de planta arquitetônica
 * - Cruzetas de prancheta técnica nos cantos seguros
 * - Elevação linear do Prédio Histórico (esq.) e Rotunda das Rocas (dir.)
 *   conectados por trilhos ferroviários e marco vermelho institucional (#C52B40)
 */
export function FundoArquitetonicoPost({
  formato,
  tema,
}: {
  formato: FormatoArteInstagram;
  tema: TemaArteInstagram;
}) {
  const uid = useId().replace(/:/g, '');
  const gridId = `ig-grid-${uid}`;
  const isPaisagem = formato === 'paisagem';
  const isStory = formato === 'story';
  const h = isStory ? 960 : formato === 'quadrado' ? 540 : isPaisagem ? 283 : 675;

  const gridStroke = tema === 'claro' ? '#102C22' : '#D9D3BD';
  const gridOpacity = tema === 'claro' ? 0.055 : 0.065;
  const archStroke = tema === 'claro' ? '#174C36' : '#D9D3BD';
  const archOpacity = tema === 'claro' ? 0.13 : 0.14;
  const crosshairColor = tema === 'claro' ? '#C52B40' : '#D9D3BD';

  const safeTop = isStory ? 120 : isPaisagem ? 13 : formato === 'quadrado' ? 28 : 32;
  const safeBottom = isStory ? 130 : isPaisagem ? 10 : formato === 'quadrado' ? 22 : 26;
  const padX = isPaisagem ? 28 : formato === 'quadrado' ? 32 : 36;

  return (
    <div className="ig-art-substrato" aria-hidden="true">
      <svg
        viewBox={`0 0 540 ${h}`}
        className="ig-art-substrato-svg"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
      >
        <defs>
          <pattern id={gridId} width="27" height="27" patternUnits="userSpaceOnUse">
            <path
              d="M 27 0 L 0 0 0 27"
              stroke={gridStroke}
              strokeWidth="0.65"
              strokeOpacity={gridOpacity}
            />
          </pattern>
        </defs>

        {/* Grade arquitetônica discreta */}
        <rect width="540" height={h} fill={`url(#${gridId})`} />

        {/* Arcos radiais discretos da Rotunda no topo direito */}
        {!isPaisagem && (
          <g opacity={tema === 'claro' ? 0.12 : 0.13}>
            <circle
              cx="504"
              cy={safeTop + 18}
              r="78"
              stroke={archStroke}
              strokeWidth="0.85"
              strokeDasharray="3 4"
            />
            <circle cx="504" cy={safeTop + 18} r="106" stroke={archStroke} strokeWidth="0.65" />
          </g>
        )}

        {/* Cruzetas de prancheta técnica nos vértices da área útil */}
        <g stroke={crosshairColor} strokeWidth="1" strokeOpacity="0.45">
          <path d={`M${padX - 6} ${safeTop + 4}H${padX + 2}M${padX - 2} ${safeTop}V${safeTop + 8}`} />
          <path d={`M${540 - padX - 2} ${safeTop + 4}H${540 - padX + 6}M${540 - padX + 2} ${safeTop}V${safeTop + 8}`} />
          <path d={`M${padX - 6} ${h - safeBottom - 4}H${padX + 2}M${padX - 2} ${h - safeBottom - 8}V${h - safeBottom}`} />
          <path d={`M${540 - padX - 2} ${h - safeBottom - 4}H${540 - padX + 6}M${540 - padX + 2} ${h - safeBottom - 8}V${h - safeBottom}`} />
        </g>

        {/* Horizonte arquitetônico linear (Prédio Histórico + Rotunda das Rocas) na faixa inferior segura */}
        {!isPaisagem && (
          <g
            transform={`translate(0 ${h - safeBottom - 88})`}
            style={{ color: archStroke }}
            opacity={archOpacity}
          >
            <g transform="translate(26 12) scale(0.62)">
              <CasaraoLineArtGeometria />
            </g>
            <g transform="translate(366 20) scale(0.64)">
              <RotundaLineArtGeometria />
            </g>
            <line x1="16" y1="53" x2="524" y2="53" stroke={archStroke} strokeWidth="0.9" />
            <line
              x1="32"
              y1="56"
              x2="508"
              y2="56"
              stroke={archStroke}
              strokeWidth="0.65"
              strokeOpacity="0.65"
            />
            <circle cx="270" cy="53" r="2.2" fill="#C52B40" />
          </g>
        )}
      </svg>
    </div>
  );
}

/**
 * Divisor estrutural ferroviário para peças gráficas do SIGAP:
 * trilho duplo, dormentes sutis e nó de localização em vermelho institucional (#C52B40).
 */
export function DivisorTrilhoPost({
  tema,
  rotulo,
}: {
  tema: TemaArteInstagram;
  rotulo?: string;
}) {
  const corTrilho = tema === 'claro' ? 'rgba(16, 44, 34, 0.22)' : 'rgba(217, 211, 189, 0.28)';
  const corSecundaria = tema === 'claro' ? 'rgba(23, 76, 54, 0.14)' : 'rgba(217, 211, 189, 0.14)';

  return (
    <div className="ig-art-trilho-wrap" aria-hidden="true">
      <div className="ig-art-trilho-linha" style={{ backgroundColor: corTrilho }}>
        <span className="ig-art-trilho-sub" style={{ backgroundColor: corSecundaria }} />
      </div>
      <div className="ig-art-trilho-centro">
        <span className="ig-art-trilho-marco" />
        {rotulo && <span className="ig-art-trilho-rotulo">{rotulo}</span>}
      </div>
      <div className="ig-art-trilho-linha" style={{ backgroundColor: corTrilho }}>
        <span className="ig-art-trilho-sub" style={{ backgroundColor: corSecundaria }} />
      </div>
    </div>
  );
}

/**
 * Emblema oficial SIGAP reaproveitado sem distorção dentro do cabeçalho dos posts.
 */
export function EmblemaOficialPost({
  tema,
  compacto = false,
}: {
  tema: TemaArteInstagram;
  compacto?: boolean;
}) {
  return (
    <LogoSigap
      modo="emblema"
      variante={tema === 'claro' ? 'padrao' : 'clara'}
      tamanho={compacto ? 'xs' : 'sm'}
      simplificado={compacto}
      className="ig-art-emblema-oficial"
    />
  );
}
