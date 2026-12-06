import { ExternalLink } from 'lucide-react';
import {
  CAMPUS_ENDERECO,
  CAMPUS_NOME,
  CONTATO_EMAIL,
  CONTATO_TELEFONE,
  CONTATO_TELEFONE_HREF,
  HORARIO_ATENDIMENTO,
  PORTAL_CAMPUS_URL,
  PORTAL_IFRN_URL,
  SALA_ENTREGA,
  SETOR_RESPONSAVEL,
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
 * informações de contato da Secretaria Acadêmica, links oficiais e créditos.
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
              {SETOR_RESPONSAVEL} ({SALA_ENTREGA}).
            </p>
            <p className="rodape-texto">
              A entrega de objetos é realizada presencialmente na {SALA_ENTREGA} mediante
              conferência de documento oficial com foto ou identificação estudantil.
            </p>
          </div>

          <div className="rodape-coluna">
            <h2 className="rodape-titulo-coluna">Endereço e contato</h2>
            <dl className="rodape-lista-dados">
              <div className="rodape-dado-linha">
                <dt>Endereço</dt>
                <dd className="rodape-dado-numerico">{CAMPUS_ENDERECO}</dd>
              </div>
              <div className="rodape-dado-linha">
                <dt>Atendimento</dt>
                <dd className="rodape-dado-numerico">
                  {SETOR_RESPONSAVEL} ({SALA_ENTREGA}) · {HORARIO_ATENDIMENTO}
                </dd>
              </div>
              <div className="rodape-dado-linha">
                <dt>Telefone</dt>
                <dd className="rodape-dado-numerico">
                  <a className="rodape-link" href={CONTATO_TELEFONE_HREF}>
                    {CONTATO_TELEFONE}
                  </a>
                </dd>
              </div>
              <div className="rodape-dado-linha">
                <dt>E-mail</dt>
                <dd>
                  <a className="rodape-link rodape-email" href={`mailto:${CONTATO_EMAIL}`}>
                    {CONTATO_EMAIL}
                  </a>
                </dd>
              </div>
            </dl>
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
