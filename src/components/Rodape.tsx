import { ExternalLink, MapPin } from 'lucide-react';
import { Fragment, useState } from 'react';
import {
  CAMPUS_ENDERECO,
  CAMPUS_NOME,
  CONTATOS_SETORES,
  DESENVOLVEDORES_SIGAP,
  HORARIO_ATENDIMENTO,
  PORTAL_CAMPUS_URL,
  PORTAL_IFRN_URL,
  SALA_ENTREGA,
  SETORES_SIGLA,
} from '../config/instituicao';
import { VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import { baixarGuiaIdentidadeVisualPdf } from '../utils/exportLogoSigap';
import { HorizonteFerroviarioRodape } from './FachadasCampus';
import { TrilhoDivisor } from './GrafismosSigap';
import type { TemaSigap } from './MenuLateral';

interface RodapeProps {
  tema: TemaSigap;
  aoAbrirSobre: () => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
  aoAbrirPrivacidade?: () => void;
  aoAbrirTermos?: () => void;
  aoAbrirTitular?: () => void;
}

/**
 * Rodapé institucional em grafite SUAP com horizonte arquitetônico das duas
 * fachadas históricas do campus, destaque operacional, contatos oficiais e links legais.
 */
export function Rodape({
  tema,
  aoAbrirSobre,
  aoAbrirTutorial,
  aoAbrirAtualizacoes,
  aoAbrirPrivacidade,
  aoAbrirTermos,
  aoAbrirTitular,
}: RodapeProps) {
  const [baixandoGuiaPdf, setBaixandoGuiaPdf] = useState(false);

  return (
    <footer className="rodape" data-tema={tema}>
      <div className="rodape-borda-institucional" aria-hidden="true" />
      <div className="rodape-interno">
        <div className="rodape-destaque-topo">
          <div className="rodape-marca-bloco">
            <a
              href={PORTAL_CAMPUS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="link-logo-campus"
              aria-label={`Abrir site oficial do ${CAMPUS_NOME}`}
              title={`Abrir site oficial do ${CAMPUS_NOME}`}
            >
              <img
                src="/assets/aistudio/Campus_Natal-Centro_Hist_rico_-_Logo_Negat_Hor_Compl_947e43b9.png"
                alt={CAMPUS_NOME}
                width={1538}
                height={242}
                loading="lazy"
                decoding="async"
                className="rodape-logo-ifrn"
                referrerPolicy="no-referrer"
              />
            </a>
            <p className="rodape-subtitulo-sistema">
              SIGAP · Gestão de Achados &amp; Perdidos · {SETORES_SIGLA}
            </p>
            <p className="rodape-conceito-territorio">
              <span className="sigap-assinatura-editorial">Entre Trilhos e Memórias</span> · Patrimônio das Rocas
            </p>
          </div>

          <div className="rodape-atendimento-destaque">
            <div className="rodape-atendimento-cabeca">
              <MapPin size={15} className="rodape-atendimento-icone" aria-hidden="true" />
              <span className="rodape-atendimento-titulo">
                Retirada presencial na {SALA_ENTREGA}
              </span>
            </div>
            <p className="rodape-atendimento-detalhe rodape-dado-numerico">
              {HORARIO_ATENDIMENTO} · Documento com foto ou matrícula
            </p>
          </div>
        </div>

        <div className="rodape-grade">
          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Localização e contatos</h2>
            <p className="rodape-endereco rodape-dado-numerico">{CAMPUS_ENDERECO}</p>

            <div className="rodape-setores-lista">
              {CONTATOS_SETORES.map((setor) => (
                <div key={setor.id} className="rodape-setor-linha">
                  <span className="rodape-setor-sigla">{setor.sigla}</span>
                  <div className="rodape-setor-canais">
                    <a
                      className="rodape-link rodape-email"
                      href={`mailto:${setor.email}`}
                    >
                      {setor.email}
                    </a>
                    <span className="rodape-setor-fones rodape-dado-numerico">
                      {setor.ramaisHref.map((ramal, indice) => (
                        <Fragment key={ramal.href}>
                          {indice > 0 && ' / '}
                          <a className="rodape-link" href={ramal.href}>
                            {ramal.rotulo}
                          </a>
                        </Fragment>
                      ))}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Sistema SIGAP</h2>
            <ul className="rodape-links-lista">
              <li>
                <button
                  type="button"
                  className="rodape-link-btn"
                  onClick={aoAbrirSobre}
                >
                  Sobre o projeto SIGAP
                </button>
              </li>
              {aoAbrirAtualizacoes && (
                <li>
                  <button
                    type="button"
                    className="rodape-link-btn"
                    onClick={aoAbrirAtualizacoes}
                    data-testid="rodape-btn-atualizacoes"
                  >
                    Novidades da versão (v{VERSAO_ATUAL_SIGAP})
                  </button>
                </li>
              )}
              {aoAbrirTutorial && (
                <li>
                  <button
                    type="button"
                    className="rodape-link-btn"
                    onClick={aoAbrirTutorial}
                  >
                    Rever tutorial de uso
                  </button>
                </li>
              )}
              <li>
                <button
                  type="button"
                  className="rodape-link-btn"
                  disabled={baixandoGuiaPdf}
                  data-testid="rodape-btn-identidade-visual-pdf"
                  onClick={async () => {
                    setBaixandoGuiaPdf(true);
                    try {
                      await baixarGuiaIdentidadeVisualPdf();
                    } finally {
                      setBaixandoGuiaPdf(false);
                    }
                  }}
                >
                  {baixandoGuiaPdf
                    ? 'Baixando Identidade Visual (PDF)…'
                    : 'Manual de Identidade Visual (PDF)'}
                </button>
              </li>
            </ul>
          </div>

          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Privacidade e Termos</h2>
            <ul className="rodape-links-lista">
              {aoAbrirPrivacidade && (
                <li>
                  <a
                    href="/privacidade"
                    className="rodape-link-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirPrivacidade();
                    }}
                    data-testid="rodape-btn-privacidade"
                  >
                    Política de Privacidade
                  </a>
                </li>
              )}
              {aoAbrirTermos && (
                <li>
                  <a
                    href="/termos"
                    className="rodape-link-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirTermos();
                    }}
                    data-testid="rodape-btn-termos"
                  >
                    Termos de Uso
                  </a>
                </li>
              )}
              {aoAbrirTitular && (
                <li>
                  <a
                    href="/titular"
                    className="rodape-link-btn"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirTitular();
                    }}
                    data-testid="rodape-btn-titular"
                  >
                    Canal do Titular (LGPD)
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Portal institucional</h2>
            <ul className="rodape-links-lista">
              <li>
                <a
                  className="rodape-link rodape-link-externo"
                  href={PORTAL_CAMPUS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Campus Natal – Centro Histórico</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  className="rodape-link rodape-link-externo"
                  href={PORTAL_IFRN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>Portal oficial do IFRN</span>
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </div>

        <TrilhoDivisor variante="simples" className="sigap-trilho-divisor-escuro" />

        <div className="rodape-base">
          <p className="rodape-copyright">
            © 2026 SIGAP v{VERSAO_ATUAL_SIGAP} · {CAMPUS_NOME} · Licença Apache-2.0
          </p>
          <p className="rodape-creditos">
            Desenvolvido por{' '}
            <strong>
              {DESENVOLVEDORES_SIGAP.map((dev, idx) => (
                <Fragment key={dev.nome}>
                  {idx > 0 && ' e '}
                  <a
                    className="rodape-autor-link"
                    href={dev.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Instagram de ${dev.nome} (abre em nova aba)`}
                  >
                    {dev.nome}
                  </a>
                </Fragment>
              ))}
            </strong>
          </p>
        </div>

        <div className="rodape-horizonte-wrap" aria-hidden="true">
          <HorizonteFerroviarioRodape className="rodape-horizonte-svg" />
        </div>
      </div>
    </footer>
  );
}
