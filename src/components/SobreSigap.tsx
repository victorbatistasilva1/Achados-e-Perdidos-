import {
  ArrowLeft,
  Award,
  BellRing,
  Camera,
  ChevronDown,
  ChevronUp,
  Code2,
  Compass,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  History,
  Landmark,
  Loader2,
  MapPin,
  PackageCheck,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
} from 'lucide-react';
import { Fragment, useState } from 'react';
import { HISTORICO_ATUALIZACOES, VERSAO_ATUAL_SIGAP } from '../config/atualizacoes';
import {
  CAMPUS_ENDERECO,
  CAMPUS_NOME,
  CONTATOS_SETORES,
  DESENVOLVEDORES_SIGAP,
  HORARIO_ATENDIMENTO,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import { baixarGuiaIdentidadeVisualPdf } from '../utils/exportLogoSigap';
import { formatarDataBR } from '../utils/sigapLogic';
import {
  EmblemaRotundaRadial,
  IlustracaoAcervoRocas,
  IlustracaoFachadaLinear,
  PainelFachadasPatrimonio,
} from './FachadasCampus';
import {
  MapaCirculacaoFerroviaria,
  SeloInstitucionalArquitetonico,
  TrilhoDivisor,
} from './GrafismosSigap';
import { IlustracaoConceitualSigap3D } from './Ilustracoes3D';
import { LogoSigap } from './LogoSigap';
import { PranchaMarcaSigap } from './PranchaMarcaSigap';

interface SobreSigapProps {
  aoVoltarLogin?: () => void;
  aoAbrirTutorial?: () => void;
  aoAbrirAtualizacoes?: () => void;
}

const SECOES_SOBRE = [
  { id: 'sobre-identidade', rotulo: 'Identidade' },
  { id: 'sobre-patrimonio', rotulo: 'Memória & Rocas' },
  { id: 'sobre-funcionamento', rotulo: 'Funcionamento' },
  { id: 'sobre-marca', rotulo: 'Manual da Marca' },
  { id: 'sobre-governanca', rotulo: 'Governança' },
  { id: 'sobre-tecnologias', rotulo: 'Tecnologias' },
  { id: 'sobre-versoes', rotulo: 'Versões' },
  { id: 'sobre-creditos', rotulo: 'Créditos' },
] as const;

/**
 * Aba institucional apresentando o projeto SIGAP, a memória ferroviária e
 * arquitetônica das Rocas, o fluxo operacional, o Manual da Marca, governança,
 * tecnologias, histórico de versões e créditos oficiais.
 */
export function SobreSigap({
  aoVoltarLogin,
  aoAbrirTutorial,
  aoAbrirAtualizacoes,
}: SobreSigapProps) {
  const [baixandoGuiaPdf, setBaixandoGuiaPdf] = useState(false);
  const [mostrarTodasVersoes, setMostrarTodasVersoes] = useState(false);
  const [versoesExpandidas, setVersoesExpandidas] = useState<Record<string, boolean>>(() => {
    const primeira = HISTORICO_ATUALIZACOES[0]?.versao;
    return primeira ? { [primeira]: true } : {};
  });

  const versoesExibidas = mostrarTodasVersoes
    ? HISTORICO_ATUALIZACOES
    : HISTORICO_ATUALIZACOES.slice(0, 3);

  function alternarDetalhesVersao(versao: string) {
    setVersoesExpandidas((prev) => ({
      ...prev,
      [versao]: !prev[versao],
    }));
  }

  function rolarParaSecao(id: string) {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-sobre-sigap">
      <div className="secao-cabecalho">
        <div className="secao-cabecalho-identidade">
          <SeloInstitucionalArquitetonico />
          <div>
            <h1 id="titulo-sobre-sigap" className="lista-titulo">
              Sobre o projeto SIGAP
            </h1>
            <p className="secao-subtitulo">
              Sistema de Gestão de Achados &amp; Perdidos da {SETORES_COMPLETOS} — {CAMPUS_NOME}.
            </p>
          </div>
        </div>

        <div className="admin-acoes-topo">
          <button
            type="button"
            className="btn-secundario"
            disabled={baixandoGuiaPdf}
            onClick={async () => {
              setBaixandoGuiaPdf(true);
              try {
                await baixarGuiaIdentidadeVisualPdf();
              } finally {
                setBaixandoGuiaPdf(false);
              }
            }}
            data-testid="btn-sobre-guia-visual-pdf"
          >
            {baixandoGuiaPdf ? (
              <Loader2 size={16} className="girando" aria-hidden="true" />
            ) : (
              <FileText size={16} aria-hidden="true" />
            )}
            <span>{baixandoGuiaPdf ? 'Baixando PDF…' : 'Guia Visual (PDF)'}</span>
          </button>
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
        <nav className="sobre-indice" aria-label="Navegação interna de Sobre o SIGAP">
          {SECOES_SOBRE.map((sec) => (
            <button
              key={sec.id}
              type="button"
              className="sobre-indice-btn"
              onClick={() => rolarParaSecao(sec.id)}
              data-testid={`btn-${sec.id}`}
            >
              <span>{sec.rotulo}</span>
            </button>
          ))}
        </nav>

        {/* 1. Identidade do SIGAP */}
        <section
          id="sobre-identidade"
          className="sobre-hero sobre-secao-ancora"
          aria-labelledby="sobre-hero-titulo"
        >
          <div className="sobre-hero-conteudo">
            <p className="sobre-hero-kicker">
              <span className="sobre-hero-kicker-local">
                <MapPin size={14} aria-hidden="true" />
                <span>
                  {SETORES_SIGLA} · {SALA_ENTREGA}
                </span>
              </span>
              <span className="sigap-assinatura-editorial">Entre Trilhos e Memórias</span>
            </p>
            <h2 id="sobre-hero-titulo" className="sobre-hero-titulo">
              Transparência e agilidade na devolução de pertences no campus
            </h2>
            <p className="sobre-hero-texto">
              O <strong>SIGAP</strong> atende à <strong>{SETORES_COMPLETOS}</strong>,
              modernizando e dando transparência ao controle de objetos encontrados nas
              dependências do <strong>{CAMPUS_NOME}</strong>. Cada item recebe código
              sequencial único, foto opcional e acompanhamento completo até a entrega
              presencial na {SALA_ENTREGA}.
            </p>
          </div>

          <div className="sobre-hero-ilustracao">
            <IlustracaoConceitualSigap3D />
          </div>
        </section>

        {/* 2. Memória Arquitetônica & Rotunda Ferroviária das Rocas */}
        <section
          id="sobre-patrimonio"
          className="sobre-secao-bloco sobre-patrimonio-bloco sobre-secao-ancora"
          aria-labelledby="sobre-patrimonio-titulo"
        >
          <p className="sobre-patrimonio-conceito">
            <span className="sigap-assinatura-editorial">Entre Trilhos e Memórias</span> · Patrimônio das Rocas
          </p>
          <div className="sobre-cabecalho-cartao">
            <Landmark size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-patrimonio-titulo" className="sobre-subtitulo-cartao">
              Memória Arquitetônica do Campus e Rotunda Ferroviária das Rocas
            </h2>
          </div>

          <p className="sobre-texto">
            Antes de se tornar espaço institucional do Instituto Federal, a área onde hoje
            funciona o <strong>{CAMPUS_NOME}</strong> esteve ligada à trajetória
            ferroviária do bairro das Rocas e da cidade de Natal. A linguagem gráfica do
            SIGAP conecta a arquitetura histórica do prédio do campus e a composição em
            arcos da <strong>Rotunda Ferroviária das Rocas</strong> à organização
            contemporânea da {SALA_ENTREGA}.
          </p>

          <PainelFachadasPatrimonio />

          <MapaCirculacaoFerroviaria />

          <div className="sobre-patrimonio-galeria">
            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <EmblemaRotundaRadial className="sobre-patrimonio-svg" />
              </div>
              <h3>Geometria Radial da Rotunda</h3>
              <p>
                Arcos concêntricos e organização radial inspirados na Rotunda Ferroviária
                das Rocas traduzem a ideia de localização, encontro e convergência até o
                retorno do pertence.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoAcervoRocas className="sobre-patrimonio-svg" />
              </div>
              <h3>Acervo sob o Arco</h3>
              <p>
                Cada objeto catalogado com etiqueta SIG-XXXX é amparado pela arcada e
                conduzido por trilhos paralelos até a conferência na {SALA_ENTREGA}.
              </p>
            </article>

            <article className="sobre-patrimonio-cartao">
              <div className="sobre-patrimonio-ilustra">
                <IlustracaoFachadaLinear className="sobre-patrimonio-svg" />
              </div>
              <h3>Simetria e Ritmo Arquitetônico</h3>
              <p>
                A composição modular de janelas, linhas horizontais, elementos verticais e
                entrada central da fachada do campus orienta os divisores e painéis da
                interface.
              </p>
            </article>
          </div>
        </section>

        <TrilhoDivisor variante="rotunda" rotulo="Operação no Campus" />

        {/* 3. Funcionamento do Sistema */}
        <section
          id="sobre-funcionamento"
          className="sobre-secao-bloco sobre-secao-ancora"
          aria-labelledby="sobre-fluxo-titulo"
        >
          <div className="sobre-cabecalho-cartao">
            <PackageCheck size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-fluxo-titulo" className="sobre-subtitulo-cartao">
              Funcionamento do sistema no dia a dia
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
                Cada objeto recebe código sequencial (ex.: SIG-0001), local e sala onde
                foi encontrado, turno, data, descrição, foto comprimida e vínculo
                automático com a conta autenticada.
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
                Ao entregar o objeto na {SALA_ENTREGA}, o sistema registra o vínculo e a
                identificação do destinatário após conferência documental e exporta
                relatórios em PDF, PNG, JPG, Excel, CSV, JSON e página Web.
              </p>
            </article>
          </div>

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

        {/* 4. Manual da Marca SIGAP & Downloads */}
        <TrilhoDivisor variante="marco" rotulo="Manual da Marca" />
        <div id="sobre-marca" className="sobre-secao-ancora">
          <PranchaMarcaSigap ocultarCapituloPatrimonio />
        </div>

        {/* 5 e 6. Governança & Desenvolvimento / Tecnologias */}
        <div className="sobre-grade">
          <section
            id="sobre-governanca"
            className="painel-cartao sobre-secao-ancora"
            aria-labelledby="sobre-governanca-titulo"
          >
            <div className="sobre-cabecalho-cartao">
              <ShieldCheck size={18} className="sobre-icone" aria-hidden="true" />
              <h2 id="sobre-governanca-titulo" className="sobre-subtitulo-cartao">
                Governança, perfis e contatos oficiais
              </h2>
            </div>

            <p className="sobre-texto">
              O controle de acesso é estruturado por perfis com proteção de dados
              pessoais por nível de permissão e validade programada para bolsistas da{' '}
              {SETORES_COMPLETOS}.
            </p>

            <div className="sobre-bloco-perfis">
              <div className="sobre-perfis-comparativo" role="list" aria-label="Comparativo de perfis de acesso">
                <div className="sobre-perfil-item" role="listitem">
                  <span className="sobre-perfil-rotulo">Administrador Geral</span>
                  <span className="sobre-perfil-escopo">
                    Gestão integral do sistema, administradores, bolsistas, catálogo e dados completos.
                  </span>
                </div>
                <div className="sobre-perfil-item" role="listitem">
                  <span className="sobre-perfil-rotulo">Administrador</span>
                  <span className="sobre-perfil-escopo">
                    Servidores da SEAC e da COAPAC com gestão do catálogo, bolsistas e prazos de validade.
                  </span>
                </div>
                <div className="sobre-perfil-item" role="listitem">
                  <span className="sobre-perfil-rotulo">Bolsista</span>
                  <span className="sobre-perfil-escopo">
                    Registro e devolução presencial com acesso temporário e mascaramento de dados sensíveis.
                  </span>
                </div>
              </div>

              <div className="sobre-atendimento-faixa">
                <strong>Atendimento presencial</strong>
                <span>
                  {SALA_ENTREGA} · {HORARIO_ATENDIMENTO}
                </span>
              </div>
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

          <section
            id="sobre-tecnologias"
            className="painel-cartao sobre-secao-ancora"
            aria-labelledby="sobre-dev-titulo"
          >
            <div className="sobre-cabecalho-cartao">
              <Code2 size={18} className="sobre-icone" aria-hidden="true" />
              <h2 id="sobre-dev-titulo" className="sobre-subtitulo-cartao">
                Desenvolvimento e tecnologias
              </h2>
            </div>

            <div className="sobre-logo-vitrine">
              <LogoSigap modo="completo" variante="padrao" tamanho="md" />
              <p className="sobre-texto sobre-texto-compacto">
                Plataforma digital da {SETORES_SIGLA} com retirada presencial na{' '}
                {SALA_ENTREGA} do {CAMPUS_NOME}.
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
                <dt>Servidor e API</dt>
                <dd className="celula-mono">Node.js · Express (API + Serverless Vercel)</dd>
              </div>
              <div className="conta-linha">
                <dt>Banco de dados</dt>
                <dd>PostgreSQL externo (fallback JSON local em desenvolvimento)</dd>
              </div>
              <div className="conta-linha">
                <dt>Segurança</dt>
                <dd>Sessões HttpOnly · scrypt · Helmet · Rate limit</dd>
              </div>
              <div className="conta-linha">
                <dt>Tipografia</dt>
                <dd>Manrope · Plus Jakarta Sans · Inter · JetBrains Mono · Fraunces</dd>
              </div>
              <div className="conta-linha">
                <dt>Temas e acessibilidade</dt>
                <dd>Tema claro/escuro, foco visível e navegação por teclado</dd>
              </div>
              <div className="conta-linha">
                <dt>Exportação de dados</dt>
                <dd className="celula-mono">PDF · PNG · JPG · Excel · CSV · JSON · HTML</dd>
              </div>
              <div className="conta-linha">
                <dt>Licença</dt>
                <dd className="celula-mono">Apache-2.0</dd>
              </div>
            </dl>
          </section>
        </div>

        <TrilhoDivisor variante="simples" />

        {/* 7. Histórico de Versões */}
        <section
          id="sobre-versoes"
          className="sobre-secao-bloco sobre-secao-ancora"
          aria-labelledby="sobre-versoes-titulo"
        >
          <div className="sobre-cabecalho-cartao">
            <History size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-versoes-titulo" className="sobre-subtitulo-cartao">
              Histórico de versões do SIGAP
            </h2>
          </div>

          <div className="sobre-versoes-lista">
            {versoesExibidas.map((reg, idx) => {
              const expandida = Boolean(versoesExpandidas[reg.versao]);
              return (
                <article
                  key={reg.versao}
                  className={`sobre-versao-item ${
                    idx === 0 ? 'sobre-versao-item-atual' : ''
                  }`}
                >
                  <div className="sobre-versao-topo">
                    <span className="sobre-versao-tag">
                      v{reg.versao} · {formatarDataBR(reg.data)}
                    </span>
                    {idx === 0 && (
                      <span className="sobre-versao-badge-atual">Versão atual</span>
                    )}
                  </div>
                  <h3 className="sobre-versao-titulo">{reg.titulo}</h3>
                  <p className="sobre-versao-resumo">{reg.resumo}</p>

                  <button
                    type="button"
                    className="sobre-versao-detalhes-btn"
                    aria-expanded={expandida}
                    onClick={() => alternarDetalhesVersao(reg.versao)}
                  >
                    {expandida ? (
                      <ChevronUp size={14} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={14} aria-hidden="true" />
                    )}
                    <span>
                      {expandida
                        ? 'Ocultar detalhes'
                        : `Ver detalhes (${reg.itens.length})`}
                    </span>
                  </button>

                  {expandida && (
                    <>
                      <ul className="sobre-versao-mudancas">
                        {reg.itens.map((item) => {
                          const rotulosTipo: Record<typeof item.tipo, string> = {
                            novo: 'Novo',
                            melhoria: 'Melhoria',
                            correcao: 'Correção',
                            seguranca: 'Segurança',
                            acessibilidade: 'Acessibilidade',
                            desempenho: 'Desempenho',
                          };
                          const rotuloTipo = rotulosTipo[item.tipo];
                          return (
                            <li key={`${reg.versao}-${item.titulo}`}>
                              <span
                                className={`sobre-versao-tipo-tag sobre-versao-tipo-${item.tipo}`}
                              >
                                {rotuloTipo}
                              </span>
                              <span>
                                <strong>{item.titulo}:</strong> {item.descricao}
                              </span>
                            </li>
                          );
                        })}
                      </ul>

                      {reg.detalhesTecnicos && reg.detalhesTecnicos.length > 0 && (
                        <div className="sobre-versao-tecnico-bloco">
                          <span className="sobre-versao-tecnico-titulo">
                            Detalhes técnicos complementares
                          </span>
                          <ul className="sobre-versao-tecnico-lista">
                            {reg.detalhesTecnicos.map((detalhe) => (
                              <li key={detalhe}>{detalhe}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </>
                  )}
                </article>
              );
            })}
          </div>

          {HISTORICO_ATUALIZACOES.length > 3 && (
            <div className="sobre-versao-rodape">
              <button
                type="button"
                className="btn-secundario"
                onClick={() => setMostrarTodasVersoes((v) => !v)}
                data-testid="btn-sobre-todas-versoes"
              >
                {mostrarTodasVersoes
                  ? 'Mostrar apenas versões recentes'
                  : `Ver todo o histórico (${HISTORICO_ATUALIZACOES.length} versões)`}
              </button>
            </div>
          )}
        </section>

        {/* 8. Créditos */}
        <section
          id="sobre-creditos"
          className="sobre-secao-bloco sobre-secao-ancora"
          aria-labelledby="sobre-creditos-titulo"
        >
          <div className="sobre-cabecalho-cartao">
            <Award size={18} className="sobre-icone" aria-hidden="true" />
            <h2 id="sobre-creditos-titulo" className="sobre-subtitulo-cartao">
              Créditos institucionais e autoria
            </h2>
          </div>

          <div className="sobre-credito-faixa">
            <div>
              <span className="sobre-autores-rotulo">Criadores e desenvolvedores</span>
              <p className="sobre-autores-nomes">
                {DESENVOLVEDORES_SIGAP.map((dev, idx) => (
                  <Fragment key={dev.nome}>
                    {idx > 0 && <span className="sobre-autores-sep"> e </span>}
                    <a
                      className="sobre-autor-link"
                      href={dev.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Instagram de ${dev.nome} (abre em nova aba)`}
                    >
                      <span>{dev.nome}</span>
                      <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </Fragment>
                ))}
              </p>
              <p className="sobre-texto sobre-texto-compacto">
                Idealização, identidade visual, arquitetura de interface, regras de negócio
                e implementação completa para atendimento da {SETORES_COMPLETOS} no{' '}
                {CAMPUS_NOME}.
              </p>
            </div>

            <div className="sobre-credito-meta">
              <span>
                <strong>Unidade:</strong> {SETORES_SIGLA} · {SALA_ENTREGA}
              </span>
              <span>
                <strong>Endereço:</strong> {CAMPUS_ENDERECO}
              </span>
              <span>
                <strong>Versão:</strong> v{VERSAO_ATUAL_SIGAP}
              </span>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
