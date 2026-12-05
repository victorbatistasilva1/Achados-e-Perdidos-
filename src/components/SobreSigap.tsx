import { ArrowLeft, BellRing, BookOpen, Code2, Compass, ShieldCheck } from 'lucide-react';
import { VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import {
  CAMPUS_NOME,
  SALA_ENTREGA,
  SETOR_RESPONSAVEL,
} from '../config/instituicao';
import { LogoSigap } from './LogoSigap';

interface SobreSigapProps {
  aoVoltarLogin?: () => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
}

/**
 * Aba institucional explicando o propósito do projeto SIGAP,
 * seu fluxo de funcionamento e os responsáveis pelo desenvolvimento.
 */
export function SobreSigap({
  aoVoltarLogin,
  aoAbrirTutorial,
  aoAbrirAtualizacoes,
}: SobreSigapProps) {
  return (
    <main className="conteudo-secao" aria-labelledby="titulo-sobre-sigap">
      <div className="secao-cabecalho">
        <div>
          <h2 id="titulo-sobre-sigap" className="lista-titulo">
            Sobre o projeto SIGAP
          </h2>
          <p className="secao-subtitulo">
            Sistema de Gestão de Achados &amp; Perdidos da {SETOR_RESPONSAVEL} ({SALA_ENTREGA}) — {CAMPUS_NOME}.
          </p>
        </div>

        <div className="admin-acoes-topo">
          {aoAbrirAtualizacoes && (
            <button
              type="button"
              className="btn-secundario"
              onClick={aoAbrirAtualizacoes}
              data-testid="btn-sobre-atualizacoes"
            >
              <BellRing size={16} aria-hidden="true" />
              <span>Novidades (v{VERSAO_ATUAL_SIGAP})</span>
            </button>
          )}
          {aoVoltarLogin ? (
            <button
              type="button"
              className="btn-secundario"
              onClick={aoVoltarLogin}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              <span>Voltar para o login</span>
            </button>
          ) : (
            aoAbrirTutorial && (
              <button
                type="button"
                className="btn-secundario"
                onClick={aoAbrirTutorial}
                data-testid="btn-rever-tutorial"
              >
                <Compass size={16} aria-hidden="true" />
                <span>Rever tutorial</span>
              </button>
            )
          )}
        </div>
      </div>

      <div className="sobre-grade">
        <section className="painel-cartao" aria-labelledby="sobre-projeto-titulo">
          <div className="sobre-cabecalho-cartao">
            <BookOpen size={18} className="sobre-icone" aria-hidden="true" />
            <h3 id="sobre-projeto-titulo" className="sobre-subtitulo-cartao">
              O que é o SIGAP
            </h3>
          </div>

          <p className="sobre-texto">
            O <strong>SIGAP</strong> nasceu para modernizar e dar transparência ao
            controle de objetos encontrados nas dependências do{' '}
            <strong>{CAMPUS_NOME}</strong>. Antes registrados manualmente, os itens
            passam a ser catalogados com código único, foto opcional e histórico
            rastreável na {SETOR_RESPONSAVEL} ({SALA_ENTREGA}).
          </p>

          <h4 className="sobre-subsecao-titulo">Como funciona no dia a dia</h4>
          <ol className="sobre-etapas">
            <li className="sobre-etapa">
              <span className="sobre-etapa-num">01.</span>
              <div>
                <strong>Registro padronizado</strong>
                <p>
                  Cada objeto recebe um código sequencial (ex.: SIG-0001), local e sala
                  onde foi encontrado, turno, data, descrição, foto comprimida e registro
                  de quem encontrou e de quem cadastrou.
                </p>
              </div>
            </li>
            <li className="sobre-etapa">
              <span className="sobre-etapa-num">02.</span>
              <div>
                <strong>Consulta e filtragem imediata</strong>
                <p>
                  A equipe localiza rapidamente qualquer item por nome, código,
                  descrição, situação (aguardando dono ou devolvido) e turno escolar.
                </p>
              </div>
            </li>
            <li className="sobre-etapa">
              <span className="sobre-etapa-num">03.</span>
              <div>
                <strong>Devolução conferida e exportação</strong>
                <p>
                  Ao entregar o objeto, o sistema registra o nome e a matrícula do
                  destinatário após conferência documental e permite exportar relatórios
                  em Excel (.xlsx) e CSV.
                </p>
              </div>
            </li>
          </ol>

          <div className="sobre-bloco-perfis">
            <div className="sobre-cabecalho-cartao">
              <ShieldCheck size={17} className="sobre-icone" aria-hidden="true" />
              <h4 className="sobre-subsecao-titulo sobre-subsecao-sem-margem">
                Perfis de acesso e governança
              </h4>
            </div>
            <dl className="conta-detalhes">
              <div className="conta-linha">
                <dt>Superadministrador</dt>
                <dd>Gestão integral do sistema, administradores e bolsistas</dd>
              </div>
              <div className="conta-linha">
                <dt>Administrador</dt>
                <dd>Servidores da Secretaria com controle de bolsistas e prazos</dd>
              </div>
              <div className="conta-linha">
                <dt>Bolsista</dt>
                <dd>Registro e devolução de objetos dentro do período autorizado</dd>
              </div>
            </dl>
          </div>
        </section>

        <section className="painel-cartao" aria-labelledby="sobre-dev-titulo">
          <div className="sobre-cabecalho-cartao">
            <Code2 size={18} className="sobre-icone" aria-hidden="true" />
            <h3 id="sobre-dev-titulo" className="sobre-subtitulo-cartao">
              Desenvolvimento do aplicativo
            </h3>
          </div>

          <div className="sobre-logo-vitrine">
            <LogoSigap modo="completo" variante="padrao" tamanho="lg" />
            <p className="sobre-texto sobre-texto-compacto">
              A marca reúne uma etiqueta de catalogação com canto dobrado, o monograma
              contínuo <strong>S</strong> e o ponto vermelho IFRN simbolizando pertences
              encontrados e devolvidos com segurança na {SALA_ENTREGA}.
            </p>
          </div>

          <div className="sobre-autores-bloco">
            <span className="sobre-autores-rotulo">Criadores e desenvolvedores</span>
            <p className="sobre-autores-nomes">Victor Batista e Erick Santana</p>
            <p className="sobre-texto sobre-texto-compacto">
              Idealização, arquitetura de interface, regras de negócio, controle de
              acesso e implementação completa desenvolvidos para atender às rotinas da{' '}
              {SETOR_RESPONSAVEL} no {CAMPUS_NOME}.
            </p>
          </div>

          <h4 className="sobre-subsecao-titulo">Arquitetura e tecnologias</h4>
          <dl className="conta-detalhes">
            <div className="conta-linha">
              <dt>Versão atual</dt>
              <dd className="celula-mono">v{VERSAO_ATUAL_SIGAP}</dd>
            </div>
            <div className="conta-linha">
              <dt>Interface</dt>
              <dd className="celula-mono">React 19 · TypeScript</dd>
            </div>
            <div className="conta-linha">
              <dt>Empacotamento</dt>
              <dd className="celula-mono">Vite 8</dd>
            </div>
            <div className="conta-linha">
              <dt>Tipografia</dt>
              <dd>Plus Jakarta Sans · Manrope · JetBrains Mono</dd>
            </div>
            <div className="conta-linha">
              <dt>Temas e acessibilidade</dt>
              <dd>Tema claro/escuro, contraste WCAG AA e navegação por teclado</dd>
            </div>
            <div className="conta-linha">
              <dt>Exportação de dados</dt>
              <dd className="celula-mono">Excel (.xlsx) · CSV UTF-8</dd>
            </div>
            <div className="conta-linha">
              <dt>Armazenamento</dt>
              <dd>Persistência local no navegador com sanitização de entradas</dd>
            </div>
            <div className="conta-linha">
              <dt>Setor responsável</dt>
              <dd>
                {SETOR_RESPONSAVEL} · {SALA_ENTREGA}
              </dd>
            </div>
            <div className="conta-linha">
              <dt>Licença</dt>
              <dd className="celula-mono">Apache-2.0</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
