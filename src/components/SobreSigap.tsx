import {
  ArrowLeft,
  BellRing,
  Camera,
  Code2,
  Compass,
  FileSpreadsheet,
  Landmark,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { Fragment } from 'react';
import { VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import {
  CAMPUS_NOME,
  CONTATOS_SETORES,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import {
  ComposicaoFachadasCampus,
  EmblemaRotundaRadial,
  IlustracaoAcervoRocas,
  IlustracaoFachadaLinear,
  PainelFachadasPatrimonio,
  SilhuetaCasaraoIFRN,
  SilhuetaRotundaIFRN,
} from './FachadasCampus';
import { IlustracaoConceitualSigap3D } from './Ilustracoes3D';
import { LogoSigap } from './LogoSigap';
import { PranchaMarcaSigap } from './PranchaMarcaSigap';

interface SobreSigapProps {
  aoVoltarLogin?: () => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
}

/**
 * Aba institucional apresentando o projeto SIGAP, sua ilustração conceitual,
 * o fluxo visual de funcionamento, funcionalidades, governança e créditos.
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
          <h1 id="titulo-sobre-sigap" className="lista-titulo">
            Sobre o projeto SIGAP
          </h1>
          <p className="secao-subtitulo">
            Sistema de Gestão de Achados &amp; Perdidos da {SETORES_COMPLETOS} — {CAMPUS_NOME}.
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

      <div className="sobre-layout">
        <section className="sobre-hero" aria-labelledby="sobre-hero-titulo">
          <div className="sobre-hero-horizonte" aria-hidden="true">
            <SilhuetaCasaraoIFRN className="sobre-hero-silhueta sobre-hero-casarao" />
            <SilhuetaRotundaIFRN className="sobre-hero-silhueta sobre-hero-rotunda" />
          </div>
          <div className="sobre-hero-conteudo">
            <p className="sobre-hero-kicker">
              <MapPin size={14} aria-hidden="true" />
              <span>
                {SETORES_SIGLA} · {SALA_ENTREGA} · Entre Trilhos e Memórias
              </span>
            </p>
            <h2 id="sobre-hero-titulo" className="sobre-hero-titulo">
              Transparência e agilidade na devolução de pertences no campus
            </h2>
            <p className="sobre-hero-texto">
              O <strong>SIGAP</strong> nasceu para atender a{' '}
              <strong>{SETORES_COMPLETOS}</strong>, modernizando e dando transparência ao
              controle de objetos encontrados nas dependências do{' '}
              <strong>{CAMPUS_NOME}</strong>. Antes registrados manualmente, os itens
              passam a ser catalogados com código único, foto opcional e histórico
              rastreável na {SALA_ENTREGA}.
            </p>
          </div>

          <div className="sobre-hero-ilustracao">
            <IlustracaoConceitualSigap3D />
          </div>
        </section>

        <section className="sobre-secao-bloco" aria-labelledby="sobre-fluxo-titulo">
          <div className="sobre-cabecalho-cartao">
            <PackageCheck size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-fluxo-titulo" className="sobre-subtitulo-cartao">
              Como funciona no dia a dia
            </h2>
          </div>

          <div className="sobre-fluxo-grade">
            <article className="sobre-fluxo-etapa">
              <div className="sobre-fluxo-topo">
                <span className="sobre-etapa-num">01.</span>
                <span className="sobre-fluxo-icone" aria-hidden="true">
                  <Tag size={16} />
                </span>
              </div>
              <strong>Registro padronizado</strong>
              <p>
                Cada objeto recebe um código sequencial (ex.: SIG-0001), local e sala
                onde foi encontrado, turno, data, descrição, foto comprimida e registro
                de quem encontrou e de quem cadastrou.
              </p>
            </article>

            <article className="sobre-fluxo-etapa">
              <div className="sobre-fluxo-topo">
                <span className="sobre-etapa-num">02.</span>
                <span className="sobre-fluxo-icone" aria-hidden="true">
                  <Search size={16} />
                </span>
              </div>
              <strong>Consulta e filtragem imediata</strong>
              <p>
                A equipe localiza rapidamente qualquer item por nome, código,
                descrição, situação (aguardando dono ou devolvido) e turno escolar.
              </p>
            </article>

            <article className="sobre-fluxo-etapa">
              <div className="sobre-fluxo-topo">
                <span className="sobre-etapa-num">03.</span>
                <span className="sobre-fluxo-icone" aria-hidden="true">
                  <PackageCheck size={16} />
                </span>
              </div>
              <strong>Devolução conferida e exportação</strong>
              <p>
                Ao entregar o objeto, o sistema registra o nome e a matrícula do
                destinatário após conferência documental e permite exportar relatórios
                em PDF, PNG, JPG, Excel, CSV, JSON e página Web.
              </p>
            </article>
          </div>
        </section>

        <section aria-label="Funcionalidades principais">
          <div className="sobre-funcionalidades-grade">
            <article className="sobre-func-card">
              <span className="sobre-func-icone" aria-hidden="true">
                <Tag size={17} />
              </span>
              <h3>Etiquetagem SIG-XXXX</h3>
              <p>
                Geração automática e sequencial de códigos únicos sem repetições para
                cada item catalogado.
              </p>
            </article>

            <article className="sobre-func-card">
              <span className="sobre-func-icone" aria-hidden="true">
                <Camera size={17} />
              </span>
              <h3>Fotografia otimizada</h3>
              <p>
                Anexo opcional com compressão automática no navegador e visualização
                ampliada na listagem.
              </p>
            </article>

            <article className="sobre-func-card">
              <span className="sobre-func-icone" aria-hidden="true">
                <SlidersHorizontal size={17} />
              </span>
              <h3>Busca e filtros rápidos</h3>
              <p>
                Localização imediata por texto, turno (Matutino, Vespertino, Noturno)
                e situação de entrega.
              </p>
            </article>

            <article className="sobre-func-card">
              <span className="sobre-func-icone" aria-hidden="true">
                <FileSpreadsheet size={17} />
              </span>
              <h3>Exportação multiformato</h3>
              <p>
                Geração direta em PDF, PNG, JPG, Excel (.xlsx), CSV UTF-8, JSON e HTML
                para impressão, mural e prestação de contas.
              </p>
            </article>
          </div>
        </section>

        <section
          className="sobre-secao-bloco sobre-patrimonio-bloco"
          aria-labelledby="sobre-patrimonio-titulo"
        >
          <p className="sobre-patrimonio-conceito">
            Identidade visual · Entre Trilhos e Memórias
          </p>
          <div className="sobre-cabecalho-cartao">
            <Landmark size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-patrimonio-titulo" className="sobre-subtitulo-cartao">
              Patrimônio ferroviário, arquitetura e memória institucional
            </h2>
          </div>

          <p className="sobre-texto">
            O espaço onde hoje funciona o <strong>{CAMPUS_NOME}</strong> carrega uma trajetória
            ligada à história ferroviária do bairro das Rocas e da cidade de Natal. A linguagem
            visual do SIGAP une essa memória à identidade do IFRN por meio do conceito{' '}
            <strong>Entre Trilhos e Memórias</strong>: percurso, encontro, organização e
            devolução de objetos na {SALA_ENTREGA}.
          </p>

          <PainelFachadasPatrimonio />

          <div className="sobre-patrimonio-galeria">
            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <EmblemaRotundaRadial className="sobre-patrimonio-svg" />
              </div>
              <h3>Geometria Radial da Rotunda</h3>
              <p>
                Arcos concêntricos e eixos radiais inspirados na Rotunda Ferroviária das
                Rocas representam a busca e a convergência de cada objeto encontrado até o seu
                dono.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoAcervoRocas className="sobre-patrimonio-svg" />
              </div>
              <h3>Acervo sob o Arco</h3>
              <p>
                Pertences catalogados com etiqueta SIG-XXXX são enquadrados pela arcada da
                Rotunda e conectados por trilhos paralelos e dormentes até o registro na{' '}
                {SALA_ENTREGA}.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoFachadaLinear className="sobre-patrimonio-svg" />
              </div>
              <h3>Simetria e Ritmo Arquitetônico</h3>
              <p>
                A modulação de janelas, cornijas horizontais e entrada em arco do Prédio
                Histórico orienta as divisórias, cartões e etapas do formulário do sistema.
              </p>
            </article>
          </div>

          <div className="sobre-paleta-grade" aria-label="Paleta cromática institucional">
            <div className="sobre-paleta-item">
              <span
                className="sobre-paleta-amostra"
                style={{ backgroundColor: '#2e7d32' }}
                aria-hidden="true"
              />
              <div>
                <strong>Verde Institucional</strong>
                <span>Cor dominante</span>
              </div>
            </div>
            <div className="sobre-paleta-item">
              <span
                className="sobre-paleta-amostra"
                style={{ backgroundColor: '#236c27' }}
                aria-hidden="true"
              />
              <div>
                <strong>Verde-Esmeralda</strong>
                <span>Ação e entrega</span>
              </div>
            </div>
            <div className="sobre-paleta-item">
              <span
                className="sobre-paleta-amostra"
                style={{ backgroundColor: '#2c699a' }}
                aria-hidden="true"
              />
              <div>
                <strong>Azul Patrimonial</strong>
                <span>Apoio arquitetônico</span>
              </div>
            </div>
            <div className="sobre-paleta-item">
              <span
                className="sobre-paleta-amostra"
                style={{ backgroundColor: '#c62828' }}
                aria-hidden="true"
              />
              <div>
                <strong>Vermelho IFRN</strong>
                <span>Sinalização de achado</span>
              </div>
            </div>
            <div className="sobre-paleta-item">
              <span
                className="sobre-paleta-amostra"
                style={{ backgroundColor: '#ffffff' }}
                aria-hidden="true"
              />
              <div>
                <strong>Branco &amp; Grafite</strong>
                <span>Leitura e contraste</span>
              </div>
            </div>
          </div>
        </section>

        <PranchaMarcaSigap />

        <div className="sobre-grade">
          <section className="painel-cartao" aria-labelledby="sobre-governanca-titulo">
            <div className="sobre-cabecalho-cartao">
              <ShieldCheck size={18} className="sobre-icone" aria-hidden="true" />
              <h2 id="sobre-governanca-titulo" className="sobre-subtitulo-cartao">
                Perfis de acesso e governança
              </h2>
            </div>

            <p className="sobre-texto">
              O controle de acesso é estruturado por perfis com regras específicas de
              autorização e validade para manter a segurança dos registros da{' '}
              {SETORES_COMPLETOS}.
            </p>

            <div className="sobre-bloco-perfis">
              <dl className="conta-detalhes">
                <div className="conta-linha">
                  <dt>Superadministrador</dt>
                  <dd>Gestão integral do sistema, administradores e bolsistas</dd>
                </div>
                <div className="conta-linha">
                  <dt>Administrador</dt>
                  <dd>Servidores da SEAC e da COAPAC com controle de bolsistas e prazos</dd>
                </div>
                <div className="conta-linha">
                  <dt>Bolsista</dt>
                  <dd>Registro e devolução de objetos dentro do período autorizado</dd>
                </div>
              </dl>
            </div>

            <div className="sobre-contatos-bloco">
              <h3 className="sobre-subsecao-titulo">Contatos oficiais dos setores</h3>
              <div className="sobre-contatos-lista">
                {CONTATOS_SETORES.map((setor) => (
                  <div key={setor.id} className="sobre-contato-card">
                    <p className="sobre-contato-nome">{setor.nome}</p>
                    <div className="sobre-contato-canais">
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
          </section>

          <section className="painel-cartao" aria-labelledby="sobre-dev-titulo">
            <div className="sobre-cabecalho-cartao">
              <Code2 size={18} className="sobre-icone" aria-hidden="true" />
              <h2 id="sobre-dev-titulo" className="sobre-subtitulo-cartao">
                Desenvolvimento e tecnologias
              </h2>
            </div>

            <div className="sobre-logo-vitrine">
              <LogoSigap modo="completo" variante="padrao" tamanho="lg" />
              <p className="sobre-texto sobre-texto-compacto">
                A logomarca oficial une a fachada histórica estilizada do campus, o arco
                segmentado da Rotunda Ferroviária das Rocas, o marcador de localização
                integrado ao fecho e os trilhos que simbolizam percurso e devolução na{' '}
                {SALA_ENTREGA}.
              </p>
              <ComposicaoFachadasCampus className="sobre-fachadas-composicao" />
            </div>

            <div className="sobre-autores-bloco">
              <span className="sobre-autores-rotulo">Criadores e desenvolvedores</span>
              <p className="sobre-autores-nomes">Victor Batista e Erick Santana</p>
              <p className="sobre-texto sobre-texto-compacto">
                Idealização, arquitetura de interface, regras de negócio, controle de
                acesso e implementação completa desenvolvidos para atender às rotinas da{' '}
                {SETORES_COMPLETOS} no {CAMPUS_NOME}.
              </p>
            </div>

            <h3 className="sobre-subsecao-titulo">Arquitetura e tecnologias</h3>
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
                <dd className="celula-mono">PDF · PNG · JPG · Excel · CSV · JSON · HTML</dd>
              </div>
              <div className="conta-linha">
                <dt>Armazenamento</dt>
                <dd>Persistência local no navegador com sanitização de entradas</dd>
              </div>
              <div className="conta-linha">
                <dt>Setores atendidos</dt>
                <dd>
                  {SETORES_SIGLA} · {SALA_ENTREGA}
                </dd>
              </div>
              <div className="conta-linha">
                <dt>Licença</dt>
                <dd className="celula-mono">Apache-2.0</dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </main>
  );
}
