import { ExternalLink } from 'lucide-react';
import { Fragment } from 'react';
import {
  CAMPUS_ENDERECO,
  CAMPUS_NOME,
  CONTATOS_SETORES,
  HORARIO_ATENDIMENTO,
  PORTAL_CAMPUS_URL,
  PORTAL_IFRN_URL,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import { VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import type { TemaSigap } from './MenuLateral';

interface RodapeProps {
  tema: TemaSigap;
  aoAbrirSobre: () => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
}

/**
 * Rodapé institucional detalhado com identidade do campus, endereço,
 * contatos oficiais da SEAC e da COAPAC, links institucionais e créditos.
 */
export function Rodape({
  tema,
  aoAbrirSobre,
  aoAbrirTutorial,
  aoAbrirAtualizacoes,
}: RodapeProps) {
  return (
    <footer className="rodape">
      <div className="rodape-interno">
        <div className="rodape-grade">
          <div className="rodape-coluna rodape-coluna-marca">
            <h2 className="rodape-titulo-coluna">Identificação institucional</h2>
            <img
              src={
                tema === 'escuro'
                  ? '/assets/aistudio/Campus_Natal-Centro_Hist_rico_-_Logo_Negat_Hor_Compl_947e43b9.png'
                  : '/assets/logos/logo-campus-completa.png'
              }
              alt={CAMPUS_NOME}
              className="rodape-logo-ifrn"
              referrerPolicy="no-referrer"
            />
            <p className="rodape-resumo">
              <strong>SIGAP</strong> — Sistema de Gestão de Achados &amp; Perdidos da{' '}
              {SETORES_COMPLETOS} ({SALA_ENTREGA}).
            </p>
            <p className="rodape-texto">
              A entrega de objetos é realizada presencialmente na {SALA_ENTREGA} mediante
              conferência de documento oficial com foto ou identificação estudantil.
            </p>
          </div>

          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Endereço e contatos oficiais</h2>
            <dl className="rodape-lista-dados">
              <div className="rodape-dado-linha">
                <dt>Endereço</dt>
                <dd className="rodape-dado-numerico">{CAMPUS_ENDERECO}</dd>
              </div>
              <div className="rodape-dado-linha">
                <dt>Atendimento</dt>
                <dd className="rodape-dado-numerico">
                  {SETORES_SIGLA} ({SALA_ENTREGA}) · {HORARIO_ATENDIMENTO}
                </dd>
              </div>
            </dl>

            <div className="rodape-contatos-setores">
              {CONTATOS_SETORES.map((setor) => (
                <div key={setor.id} className="rodape-setor-card">
                  <p className="rodape-setor-nome">{setor.nome}</p>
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
            <h2 className="rodape-titulo-coluna">Links institucionais</h2>
            <ul className="rodape-links-lista">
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
            </ul>
          </div>
        </div>

        <div className="rodape-base">
          <p className="rodape-copyright">
            © 2026 SIGAP v{VERSAO_ATUAL_SIGAP} · {CAMPUS_NOME} · Licença Apache-2.0
          </p>
          <p className="rodape-creditos">
            Criado e desenvolvido por <strong>Victor Batista e Erick Santana</strong>
          </p>
        </div>
      </div>
    </footer>
  );
}
