import { LOGO_INSTAGRAM_SIGAP_CONFIG } from '../config/identidadeVisual';
import {
  EMBLEMA_VIEWBOX,
  type ModoLogoSigap,
  type VarianteLogoSigap,
  obterCamadasEmblemaSigap,
} from '../config/marcaSigapVetores';

export interface LogoSigapProps {
  /**
   * 'emblema': apenas o símbolo oficial isolado
   * 'horizontal': símbolo à esquerda + assinatura tipográfica à direita
   * 'vertical': símbolo acima + assinatura tipográfica centralizada
   * 'completo': assinatura horizontal completa com as 3 linhas institucionais
   * 'logo-instagram': versão 1:1 (1080×1080) otimizada para avatar circular do Instagram
   */
  modo?: Exclude<ModoLogoSigap, 'app-icone'>;
  /**
   * 'padrao': cores chapadas oficiais (adaptável a fundos claros e modo escuro)
   * 'clara': fundo escuro institucional (verde profundo / histórico)
   * 'mono-verde': versão monocromática em verde histórico (#174C36)
   * 'branca': versão totalmente branca para fundos escuros
   * 'preta': versão monocromática preta para documentos institucionais
   */
  variante?: VarianteLogoSigap;
  tamanho?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /** Versão simplificada otimizada para tamanhos reduzidos (16px–32px). */
  simplificado?: boolean;
  /** Exibe a terceira linha institucional ("IFRN • CAMPUS NATAL – CENTRO HISTÓRICO"). */
  exibirSubtituloCampus?: boolean;
  /** Exibe linha sutil separadora entre "SIGAP" e o subtítulo. */
  exibirLinhaDivisoria?: boolean;
  /** Exibe separador vertical entre o símbolo e a tipografia (ideal para cabeçalho digital). */
  divisorVertical?: boolean;
  /** Define se o fundo sólido oficial é aplicado no modo 'logo-instagram'. */
  fundoInstagram?: 'aplicado' | 'transparente';
  animado?: boolean;
  className?: string;
}

/**
 * Logomarca oficial do SIGAP ("Entre Trilhos e Memórias"):
 * sintetiza em geometria modular a arcada de 3 vãos do Campus e da Rotunda
 * Ferroviária das Rocas, a coroa radial de 4 módulos, os trilhos convergentes
 * e o marcador de localização integrado ao fecho superior.
 */
export function LogoSigap({
  modo = 'emblema',
  variante,
  tamanho = 'md',
  simplificado = false,
  exibirSubtituloCampus = modo === 'completo' || modo === 'vertical',
  exibirLinhaDivisoria = modo === 'completo' || modo === 'vertical',
  divisorVertical = false,
  fundoInstagram = 'aplicado',
  animado = false,
  className = '',
}: LogoSigapProps) {
  const varianteEfetiva: VarianteLogoSigap =
    variante ?? (modo === 'logo-instagram' ? 'clara' : 'padrao');
  const ehInstagram = modo === 'logo-instagram';
  const camadas = obterCamadasEmblemaSigap(
    varianteEfetiva,
    simplificado,
    !ehInstagram
  );
  const camadasArco = camadas.filter((c) => c.grupo === 'arco');
  const camadasPino = camadas.filter((c) => c.grupo === 'pino');
  const camadasFachada = camadas.filter((c) => c.grupo === 'fachada');
  const camadasTrilhos = camadas.filter((c) => c.grupo === 'trilhos');

  const corFundoInsta =
    varianteEfetiva === 'clara' || varianteEfetiva === 'branca'
      ? LOGO_INSTAGRAM_SIGAP_CONFIG.fundoPrincipal
      : LOGO_INSTAGRAM_SIGAP_CONFIG.fundoContrasteClaro;

  const classes = [
    'logo-sigap',
    `logo-sigap-${modo}`,
    `logo-sigap-${varianteEfetiva}`,
    `logo-sigap-${tamanho}`,
    simplificado ? 'logo-sigap-simplificado' : '',
    divisorVertical ? 'logo-sigap-com-divisor-vertical' : '',
    animado ? 'logo-sigap-animado' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const renderizarCamadasEmblema = () => (
    <>
      <g className="logo-sigap-arco">
        {camadasArco.map(
          (c, idx) =>
            c.kind === 'path' && (
              <path key={`arco-${idx}`} d={c.d} fill={c.fill} />
            )
        )}
      </g>

      <g className="logo-sigap-pino">
        {camadasPino.map((c, idx) =>
          c.kind === 'path' ? (
            <path
              key={`pino-${idx}`}
              d={c.d}
              fill={c.fill}
              fillRule={c.fillRule}
              clipRule={c.fillRule}
            />
          ) : (
            <circle
              key={`pino-c-${idx}`}
              cx={c.cx}
              cy={c.cy}
              r={c.r}
              fill={c.fill}
            />
          )
        )}
      </g>

      {camadasFachada.map(
        (c, idx) =>
          c.kind === 'path' && (
            <path
              key={`fachada-${idx}`}
              d={c.d}
              fill={c.fill}
              fillRule={c.fillRule}
              clipRule={c.fillRule}
              className="logo-sigap-fachada"
            />
          )
      )}

      <g className="logo-sigap-trilhos">
        {camadasTrilhos.map(
          (c, idx) =>
            c.kind === 'path' && (
              <path key={`trilho-${idx}`} d={c.d} fill={c.fill} />
            )
        )}
      </g>
    </>
  );

  return (
    <div className={classes}>
      {ehInstagram ? (
        <svg
          viewBox={`0 0 ${LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx} ${LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx}`}
          className="logo-sigap-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {fundoInstagram !== 'transparente' && (
            <rect
              width={LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx}
              height={LOGO_INSTAGRAM_SIGAP_CONFIG.dimensaoPx}
              fill={corFundoInsta}
            />
          )}
          <g
            transform={`translate(${LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetX} ${LOGO_INSTAGRAM_SIGAP_CONFIG.emblemaOffsetY}) scale(${LOGO_INSTAGRAM_SIGAP_CONFIG.escalaEmblema})`}
          >
            {renderizarCamadasEmblema()}
          </g>
        </svg>
      ) : (
        <svg
          viewBox={EMBLEMA_VIEWBOX}
          className="logo-sigap-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          {renderizarCamadasEmblema()}
        </svg>
      )}

      {modo !== 'emblema' && !ehInstagram && (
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
