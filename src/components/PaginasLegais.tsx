import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ClipboardCheck,
  Clock,
  Database,
  FileText,
  HardDrive,
  Mail,
  MapPin,
  Phone,
  Scale,
  Send,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { Fragment, useRef, useState, type FormEvent } from 'react';
import {
  SeloInstitucionalArquitetonico,
  SinalFerroviarioSucesso,
  TrilhoDivisor,
} from './GrafismosSigap';
import {
  CAMPUS_ENDERECO,
  CAMPUS_NOME,
  CONTATOS_SETORES,
  HORARIO_ATENDIMENTO,
  PORTAL_CAMPUS_URL,
  SALA_ENTREGA,
  SETORES_COMPLETOS,
  SETORES_SIGLA,
} from '../config/instituicao';
import {
  ARMAZENAMENTO_TECNICO_INFO,
  DADOS_COLETADOS_CATEGORIAS,
  DATA_ATUALIZACAO_LEGAL,
  IDENTIFICACAO_CONTROLADOR,
  PENDENCIAS_VALIDACAO_IFRN,
  PRAZOS_GUARDA,
  REGRAS_COMPARTILHAMENTO,
  STATUS_MINUTA_LEGAL,
  TIPOS_SOLICITACAO_LGPD,
  VERSAO_DOCUMENTOS_LEGAIS,
} from '../config/privacidade';
import { enviarSolicitacaoLgpdApi } from '../services/sigapRepo';
import type { TipoDireitoLgpd, UsuarioSessao } from '../types/sigap';
import { formatarDataBR, sanitizarTexto, validarEmail } from '../utils/sigapLogic';

interface NavegacaoLegalProps {
  usuario?: UsuarioSessao | null;
  aoVoltar: () => void;
  aoAbrirPrivacidade: () => void;
  aoAbrirTermos: () => void;
  aoAbrirTitular: () => void;
  aoAbrirConta?: () => void;
}

function BannerMinutaInstitucional({
  documentoAtual,
}: {
  documentoAtual: 'privacidade' | 'termos' | 'titular';
}) {
  const pendenciasDocumento = PENDENCIAS_VALIDACAO_IFRN.filter(
    (p) => p.documento === documentoAtual
  ).length;

  return (
    <div
      className="alerta-atencao legal-aviso-preencher legal-minuta-banner"
      role="note"
      data-testid={`banner-minuta-${documentoAtual}`}
    >
      <AlertTriangle className="alerta-icone" size={18} aria-hidden="true" />
      <div className="legal-minuta-conteudo">
        <div className="legal-minuta-topo">
          <span className="legal-minuta-selo">{STATUS_MINUTA_LEGAL.rotulo}</span>
          <span className="legal-minuta-contagem">
            {pendenciasDocumento}{' '}
            {pendenciasDocumento === 1
              ? 'item específico aguardando validação do IFRN neste documento'
              : 'itens específicos aguardando validação do IFRN neste documento'}{' '}
            · {PENDENCIAS_VALIDACAO_IFRN.length} no conjunto jurídico
          </span>
        </div>
        <p className="legal-alerta-texto">{STATUS_MINUTA_LEGAL.aviso}</p>
      </div>
    </div>
  );
}

function SeloPendenciaIfrn({
  rotulo = 'Aguardando confirmação oficial pelo IFRN',
}: {
  rotulo?: string;
}) {
  return <span className="legal-pendencia-badge">{rotulo}</span>;
}

function QuadroPendenciasIfrn({
  documentoAtual,
}: {
  documentoAtual: 'privacidade' | 'termos' | 'titular';
}) {
  const ordenadas = [...PENDENCIAS_VALIDACAO_IFRN].sort((a, b) => {
    if (a.documento === documentoAtual && b.documento !== documentoAtual) return -1;
    if (a.documento !== documentoAtual && b.documento === documentoAtual) return 1;
    return 0;
  });

  const nomeDocumento = (doc: 'privacidade' | 'termos' | 'titular') => {
    if (doc === 'privacidade') return 'Privacidade';
    if (doc === 'termos') return 'Termos de Uso';
    return 'Canal do Titular';
  };

  return (
    <section
      className="painel-cartao legal-cartao"
      aria-labelledby={`titulo-pendencias-${documentoAtual}`}
      data-testid={`quadro-pendencias-${documentoAtual}`}
    >
      <div className="painel-titulo-linha">
        <span className="painel-titulo-icone" aria-hidden="true">
          <ClipboardCheck size={18} />
        </span>
        <div>
          <h2 id={`titulo-pendencias-${documentoAtual}`} className="painel-titulo">
            Pendências para Validação Institucional (IFRN)
          </h2>
          <p className="painel-subtitulo-form">
            Itens jurídicos, administrativos e de governança que precisam de confirmação
            formal pelos setores competentes do IFRN antes da publicação oficial destes
            documentos.
          </p>
        </div>
      </div>

      <div className="tabela-scroll">
        <table className="tabela-usuarios legal-tabela">
          <thead>
            <tr>
              <th scope="col">Documento</th>
              <th scope="col">Item pendente</th>
              <th scope="col">O que precisa ser confirmado pelo IFRN</th>
              <th scope="col">Instância indicada</th>
            </tr>
          </thead>
          <tbody>
            {ordenadas.map((pendencia) => (
              <tr key={pendencia.id}>
                <td data-label="Documento">
                  <span
                    className={
                      pendencia.documento === documentoAtual
                        ? 'legal-tag-estado'
                        : 'legal-tag-documento-apoio'
                    }
                  >
                    {nomeDocumento(pendencia.documento)}
                  </span>
                </td>
                <td data-label="Item pendente">
                  <strong>{pendencia.item}</strong>
                </td>
                <td data-label="O que confirmar">{pendencia.oQueConfirmar}</td>
                <td data-label="Instância indicada">{pendencia.responsavelSugerido}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * Rota /privacidade — Minuta preliminar da Política de Privacidade
 * (descrição fiel do comportamento técnico + pendências documentadas para validação pelo IFRN).
 */
export function PoliticaPrivacidade({
  usuario,
  aoVoltar,
  aoAbrirTermos,
  aoAbrirTitular,
  aoAbrirConta,
}: NavegacaoLegalProps) {
  return (
    <main className="conteudo-secao" aria-labelledby="titulo-privacidade">
      <div className="secao-cabecalho">
        <div className="secao-cabecalho-identidade">
          <SeloInstitucionalArquitetonico />
          <div>
            <h1 id="titulo-privacidade" className="lista-titulo">
              Política de Privacidade (Minuta Preliminar)
            </h1>
            <p className="secao-subtitulo">
              {CAMPUS_NOME} · {SETORES_SIGLA} · Revisão técnica {VERSAO_DOCUMENTOS_LEGAIS}{' '}
              ({formatarDataBR(DATA_ATUALIZACAO_LEGAL)})
            </p>
          </div>
        </div>

        <div className="admin-acoes-topo">
          <button type="button" className="btn-secundario" onClick={aoVoltar}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{usuario ? 'Voltar ao catálogo' : 'Voltar ao acesso'}</span>
          </button>
          <a
            href="/termos"
            className="btn-secundario"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirTermos();
            }}
          >
            <Scale size={16} aria-hidden="true" />
            <span>Termos de Uso</span>
          </a>
          <a
            href="/titular"
            className="btn-primario btn-primario-auto"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirTitular();
            }}
          >
            <Mail size={16} aria-hidden="true" />
            <span>Canal do Titular</span>
          </a>
        </div>
      </div>

      <BannerMinutaInstitucional documentoAtual="privacidade" />

      <div className="sobre-layout">
        <section className="painel-cartao legal-cartao" aria-labelledby="priv-controlador">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2 id="priv-controlador" className="painel-titulo">
                1. Identificação do controlador e governança
              </h2>
              <p className="painel-subtitulo-form">
                Unidade operacional atendida no campus e dados institucionais sujeitos à confirmação pelo IFRN.
              </p>
            </div>
          </div>

          <p className="sobre-texto legal-medida-leitura">
            O <strong>SIGAP (Sistema de Gestão de Achados &amp; Perdidos)</strong> apoia o
            atendimento da <strong>{SETORES_COMPLETOS}</strong> no{' '}
            <strong>{CAMPUS_NOME}</strong> ({CAMPUS_ENDERECO}), para registrar pertences
            entregues na {SALA_ENTREGA}, controlar o acesso da equipe autorizada e confirmar
            devoluções presenciais aos proprietários.
          </p>

          <dl className="conta-detalhes legal-dl-controlador">
            {IDENTIFICACAO_CONTROLADOR.map((item) => (
              <div key={item.rotulo} className="conta-linha">
                <dt>{item.rotulo}</dt>
                <dd>
                  {item.pendenteConfirmacao ? (
                    <span className="legal-pendencia-linha">
                      <SeloPendenciaIfrn />
                      <span>{item.detalhePendencia}</span>
                    </span>
                  ) : (
                    item.valor
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <TrilhoDivisor variante="rotunda" rotulo="Dados e Finalidades" />

        <section className="painel-cartao legal-cartao" aria-labelledby="priv-dados">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <Database size={18} />
            </span>
            <div>
              <h2 id="priv-dados" className="painel-titulo">
                2. Dados tratados no sistema e finalidade operacional
              </h2>
              <p className="painel-subtitulo-form">
                Inventário técnico dos dados coletados nas telas atuais do SIGAP (enquadramento jurídico pendente de definição pelo IFRN).
              </p>
            </div>
          </div>

          <div className="legal-lista-blocos">
            {DADOS_COLETADOS_CATEGORIAS.map((cat) => (
              <article key={cat.id} className="legal-bloco-item">
                <h3 className="legal-bloco-titulo">{cat.categoria}</h3>
                <dl className="legal-dl">
                  <div>
                    <dt>Dados coletados</dt>
                    <dd>{cat.dados}</dd>
                  </div>
                  <div>
                    <dt>Finalidade operacional</dt>
                    <dd>{cat.finalidade}</dd>
                  </div>
                  <div>
                    <dt>Base legal (LGPD)</dt>
                    <dd className="legal-pendencia-linha">
                      <SeloPendenciaIfrn rotulo="Base legal pendente (IFRN)" />
                      <span>{cat.baseLegalPendente}</span>
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        <section className="painel-cartao legal-cartao" aria-labelledby="priv-compartilhamento">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <Share2 size={18} />
            </span>
            <div>
              <h2 id="priv-compartilhamento" className="painel-titulo">
                3. Compartilhamento e proteção de acesso
              </h2>
              <p className="painel-subtitulo-form">
                Regras técnicas implementadas no sistema e aspectos institucionais aguardando confirmação.
              </p>
            </div>
          </div>

          <div className="legal-grade-dupla">
            {REGRAS_COMPARTILHAMENTO.map((regra) => (
              <article key={regra.titulo} className="legal-subcard">
                <h3>
                  {regra.titulo}{' '}
                  {regra.pendente && (
                    <SeloPendenciaIfrn rotulo="Aguardando confirmação (IFRN)" />
                  )}
                </h3>
                <p>{regra.descricao}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="painel-cartao legal-cartao" aria-labelledby="priv-guarda">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <Clock size={18} />
            </span>
            <div>
              <h2 id="priv-guarda" className="painel-titulo">
                4. Prazos técnicos e retenção administrativa
              </h2>
              <p className="painel-subtitulo-form">
                Prazos técnicos executados pelo servidor e regras administrativas que dependem de validação do IFRN.
              </p>
            </div>
          </div>

          <div className="tabela-scroll">
            <table className="tabela-usuarios legal-tabela">
              <thead>
                <tr>
                  <th scope="col">Categoria de registro</th>
                  <th scope="col">Prazo de guarda</th>
                  <th scope="col">Descarte / destinação</th>
                </tr>
              </thead>
              <tbody>
                {PRAZOS_GUARDA.map((item) => (
                  <tr key={item.categoria}>
                    <td data-label="Categoria">
                      <strong>{item.categoria}</strong>
                      {item.pendente && (
                        <div className="legal-pendencia-espaco">
                          <SeloPendenciaIfrn rotulo="Definição pendente (IFRN)" />
                        </div>
                      )}
                    </td>
                    <td data-label="Prazo de guarda">{item.prazo}</td>
                    <td data-label="Descarte">{item.descarte}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <TrilhoDivisor variante="marco" rotulo="Direitos e Navegador" />

        <section className="painel-cartao legal-cartao" aria-labelledby="priv-cookies-direitos">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <HardDrive size={18} />
            </span>
            <div>
              <h2 id="priv-cookies-direitos" className="painel-titulo">
                5. Armazenamento técnico no navegador e exercício de direitos
              </h2>
              <p className="painel-subtitulo-form">
                Ausência de cookies de rastreamento, solicitação pelo Canal do Titular e exclusão de conta.
              </p>
            </div>
          </div>

          <div className="legal-lista-blocos">
            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">
                Uso exclusivamente técnico no navegador (sem cookies de rastreamento)
              </h3>
              <p className="sobre-texto legal-medida-leitura">
                {ARMAZENAMENTO_TECNICO_INFO.resumo}
              </p>
              <ul className="legal-lista-pontos">
                {ARMAZENAMENTO_TECNICO_INFO.itens.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">
                <UserCheck size={16} aria-hidden="true" />
                <span>Como exercer seus direitos e excluir sua conta</span>
              </h3>
              <p className="sobre-texto legal-medida-leitura">
                Você pode registrar pedidos de acesso, correção ou eliminação de dados pelo{' '}
                <a
                  href="/titular"
                  className="btn-link-inline"
                  onClick={(e) => {
                    e.preventDefault();
                    aoAbrirTitular();
                  }}
                >
                  Canal do Titular
                </a>
                . Usuários autenticados também podem excluir a própria conta em{' '}
                <strong>Minha conta</strong>, confirmando a ação em duas etapas: seus dados
                pessoais de acesso e sessões são removidos no servidor, enquanto os objetos
                catalogados do campus permanecem preservados com o operador anonimizado como{' '}
                <em>“Usuário removido (LGPD)”</em>.
              </p>
            </article>
          </div>

          <div className="legal-acoes-bloco">
            <a
              href="/titular"
              className="btn-primario btn-primario-auto"
              onClick={(e) => {
                e.preventDefault();
                aoAbrirTitular();
              }}
            >
              <Mail size={16} aria-hidden="true" />
              <span>Abrir Canal do Titular</span>
            </a>
            {usuario && aoAbrirConta && (
              <button
                type="button"
                className="btn-secundario"
                onClick={aoAbrirConta}
              >
                <Trash2 size={16} aria-hidden="true" />
                <span>Excluir minha conta em Minha Conta</span>
              </button>
            )}
          </div>
        </section>

        <QuadroPendenciasIfrn documentoAtual="privacidade" />
      </div>
    </main>
  );
}

/**
 * Rota /termos — Minuta preliminar dos Termos de Uso do SIGAP
 * com separação explícita entre regras operacionais e cláusulas pendentes de aprovação pelo IFRN.
 */
export function TermosUso({
  usuario,
  aoVoltar,
  aoAbrirPrivacidade,
  aoAbrirTitular,
}: NavegacaoLegalProps) {
  return (
    <main className="conteudo-secao" aria-labelledby="titulo-termos">
      <div className="secao-cabecalho">
        <div className="secao-cabecalho-identidade">
          <SeloInstitucionalArquitetonico />
          <div>
            <h1 id="titulo-termos" className="lista-titulo">
              Termos de Uso (Minuta Preliminar)
            </h1>
            <p className="secao-subtitulo">
              Diretrizes operacionais de uso do SIGAP · Revisão técnica {VERSAO_DOCUMENTOS_LEGAIS}{' '}
              ({formatarDataBR(DATA_ATUALIZACAO_LEGAL)})
            </p>
          </div>
        </div>

        <div className="admin-acoes-topo">
          <button type="button" className="btn-secundario" onClick={aoVoltar}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{usuario ? 'Voltar ao catálogo' : 'Voltar ao acesso'}</span>
          </button>
          <a
            href="/privacidade"
            className="btn-secundario"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirPrivacidade();
            }}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Política de Privacidade</span>
          </a>
          <a
            href="/titular"
            className="btn-primario btn-primario-auto"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirTitular();
            }}
          >
            <Mail size={16} aria-hidden="true" />
            <span>Canal do Titular</span>
          </a>
        </div>
      </div>

      <BannerMinutaInstitucional documentoAtual="termos" />

      <div className="sobre-layout">
        <section className="painel-cartao legal-cartao" aria-label="Cláusulas preliminares dos Termos de Uso">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <FileText size={18} />
            </span>
            <div>
              <h2 className="painel-titulo">Diretrizes Operacionais e Cláusulas em Revisão</h2>
              <p className="painel-subtitulo-form">
                Regras atuais de operação na {SALA_ENTREGA} e pontos jurídicos reservados para aprovação do IFRN.
              </p>
            </div>
          </div>

          <div className="legal-lista-blocos legal-medida-leitura">
            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">1. Finalidade operacional e identificação formal</h3>
              <p className="sobre-texto">
                O <strong>SIGAP</strong> apoia o atendimento da{' '}
                <strong>{SETORES_COMPLETOS}</strong> no <strong>{CAMPUS_NOME}</strong> (
                {SALA_ENTREGA}) para catalogar, localizar e registrar a devolução de objetos
                encontrados no campus.
              </p>
              <p className="sobre-texto legal-paragrafo-espaco legal-pendencia-linha">
                <SeloPendenciaIfrn rotulo="Identificação jurídica pendente (IFRN)" />
                <span>
                  A razão social oficial, o CNPJ aplicável, os contatos jurídicos do
                  controlador e eventuais finalidades institucionais ou acadêmicas
                  complementares aguardam confirmação pelo IFRN antes da versão definitiva.
                </span>
              </p>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">2. Cadastro, aprovação e prazo de acesso</h3>
              <ul className="legal-lista-pontos">
                <li>
                  Solicitações de primeiro acesso feitas por bolsistas (com CPF) permanecem
                  pendentes até aprovação e definição de data limite por um administrador da
                  SEAC ou COAPAC.
                </li>
                <li>
                  Ao enviar a solicitação de cadastro, o usuário registra ciência desta minuta
                  preliminar de Termos de Uso e da{' '}
                  <a
                    href="/privacidade"
                    className="btn-link-inline"
                    onClick={(e) => {
                      e.preventDefault();
                      aoAbrirPrivacidade();
                    }}
                  >
                    Política de Privacidade
                  </a>
                  .
                </li>
                <li>
                  O acesso de bolsistas possui validade definida pela administração do campus e
                  pode ser renovado, suspenso ou encerrado conforme a rotina do setor.
                </li>
              </ul>
            </article>

            <TrilhoDivisor variante="simples" />

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">3. Segurança de credenciais e tratamento responsável</h3>
              <ul className="legal-lista-pontos">
                <li>
                  A senha de acesso é pessoal e intransferível. Sempre encerre a sessão após
                  utilizar computadores compartilhados.
                </li>
                <li>
                  Ao cadastrar objetos, registre informações fidedignas e evite fotografar
                  números completos de documentos pessoais, cartões bancários ou senhas visíveis.
                </li>
                <li>
                  Relatórios exportados que contenham informações de retirada destinam-se
                  exclusivamente ao atendimento administrativo do setor, sendo vedada sua
                  divulgação indevida.
                </li>
                <li className="legal-pendencia-linha">
                  <SeloPendenciaIfrn rotulo="Normas internas e sanções pendentes (IFRN)" />
                  <span>
                    As referências específicas às políticas internas de TIC e eventuais
                    medidas disciplinares aplicáveis aguardam inclusão após revisão jurídica
                    e administrativa do IFRN.
                  </span>
                </li>
              </ul>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">4. Devolução presencial de pertences</h3>
              <p className="sobre-texto">
                A entrega dos objetos ao proprietário ocorre presencialmente na{' '}
                <strong>{SALA_ENTREGA}</strong> ({HORARIO_ATENDIMENTO}) mediante conferência
                de documento com foto, matrícula ou vínculo institucional.
              </p>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">5. Exclusão da conta pelo próprio usuário</h3>
              <p className="sobre-texto">
                Qualquer usuário autenticado pode excluir a própria conta em{' '}
                <strong>Minha conta</strong>, mediante confirmação em duas etapas com a senha
                atual. Os dados pessoais da conta e sessões são removidos no servidor,
                preservando os objetos registrados para o campus com operador anonimizado.
                Para dúvidas ou solicitações adicionais, utilize o{' '}
                <a
                  href="/titular"
                  className="btn-link-inline"
                  onClick={(e) => {
                    e.preventDefault();
                    aoAbrirTitular();
                  }}
                >
                  Canal do Titular
                </a>
                .
              </p>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">6. Licença do código, atualizações e foro</h3>
              <p className="sobre-texto">
                O código-fonte deste sistema é distribuído sob licença{' '}
                <strong>Apache-2.0</strong>, respeitando as marcas e a identidade visual do{' '}
                {CAMPUS_NOME}.
              </p>
              <p className="sobre-texto legal-paragrafo-espaco legal-pendencia-linha">
                <SeloPendenciaIfrn rotulo="Alterações e foro pendentes (IFRN)" />
                <span>
                  A regra formal de aviso prévio sobre alterações contratuais e a indicação do
                  foro competente aguardam definição pela Assessoria Jurídica do IFRN antes da
                  publicação definitiva.
                </span>
              </p>
            </article>
          </div>
        </section>

        <QuadroPendenciasIfrn documentoAtual="termos" />
      </div>
    </main>
  );
}

/**
 * Rota /titular — Canal de atendimento aos titulares de dados (LGPD),
 * com canais setoriais existentes, status da designação do DPO e formulário de protocolo.
 */
export function CanalTitularDados({
  usuario,
  aoVoltar,
  aoAbrirPrivacidade,
  aoAbrirTermos,
  aoAbrirConta,
}: NavegacaoLegalProps) {
  const [nome, setNome] = useState(usuario?.nome || '');
  const [emailContato, setEmailContato] = useState(usuario?.email || '');
  const [identificadorOpcional, setIdentificadorOpcional] = useState(
    usuario?.cpf || usuario?.matricula || ''
  );
  const [tipoDireito, setTipoDireito] = useState<TipoDireitoLgpd>('confirmacao_acesso');
  const [detalhes, setDetalhes] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [protocoloGerado, setProtocoloGerado] = useState<{
    protocolo: string;
    mensagem: string;
  } | null>(null);
  const enviandoRef = useRef(false);

  async function aoEnviarSolicitacao(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current) return;
    setErro(null);
    setProtocoloGerado(null);

    const nomeLimpo = sanitizarTexto(nome, 80);
    if (!nomeLimpo) {
      setErro('Informe seu nome completo.');
      return;
    }

    const emailCheck = validarEmail(emailContato);
    if (!emailCheck.valido) {
      setErro(emailCheck.erro || 'Informe um e-mail válido para resposta.');
      return;
    }

    const detalhesLimpos = sanitizarTexto(detalhes, 1000);
    if (detalhesLimpos.length < 10) {
      setErro('Descreva sua solicitação com pelo menos 10 caracteres.');
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    try {
      const res = await enviarSolicitacaoLgpdApi({
        nome: nomeLimpo,
        emailContato: emailCheck.emailNormalizado,
        identificadorOpcional: sanitizarTexto(identificadorOpcional, 40) || undefined,
        tipoDireito,
        detalhes: detalhesLimpos,
      });
      setProtocoloGerado({
        protocolo: res.protocolo,
        mensagem: res.mensagem,
      });
      setDetalhes('');
    } catch (err) {
      setErro(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar sua solicitação no momento.'
      );
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-canal-titular">
      <div className="secao-cabecalho">
        <div className="secao-cabecalho-identidade">
          <SeloInstitucionalArquitetonico />
          <div>
            <h1 id="titulo-canal-titular" className="lista-titulo">
              Canal do Titular de Dados (LGPD)
            </h1>
            <p className="secao-subtitulo">
              Atendimento para acesso, correção ou exclusão de dados · {SETORES_SIGLA} ·{' '}
              {CAMPUS_NOME}
            </p>
          </div>
        </div>

        <div className="admin-acoes-topo">
          <button type="button" className="btn-secundario" onClick={aoVoltar}>
            <ArrowLeft size={16} aria-hidden="true" />
            <span>{usuario ? 'Voltar ao catálogo' : 'Voltar ao acesso'}</span>
          </button>
          <a
            href="/privacidade"
            className="btn-secundario"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirPrivacidade();
            }}
          >
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Política de Privacidade</span>
          </a>
          <a
            href="/termos"
            className="btn-secundario"
            onClick={(e) => {
              e.preventDefault();
              aoAbrirTermos();
            }}
          >
            <Scale size={16} aria-hidden="true" />
            <span>Termos de Uso</span>
          </a>
        </div>
      </div>

      <BannerMinutaInstitucional documentoAtual="titular" />

      <TrilhoDivisor variante="rotunda" rotulo="Atendimento LGPD" />

      <div className="sobre-layout">
        <div className="minha-conta-grade">
          <section className="painel-cartao" aria-labelledby="titulo-canais-diretos">
            <div className="painel-titulo-linha">
              <span className="painel-titulo-icone" aria-hidden="true">
                <Mail size={18} />
              </span>
              <div>
                <h2 id="titulo-canais-diretos" className="painel-titulo">
                  Canais de Contato
                </h2>
                <p className="painel-subtitulo-form">
                  Contatos operacionais dos setores do campus e situação da indicação oficial do Encarregado (DPO).
                </p>
              </div>
            </div>

            <p className="sobre-texto">
              Utilize o formulário ao lado para protocolar sua solicitação ou entre em contato
              com os setores de atendimento do campus abaixo:
            </p>

            <div className="legal-canais-lista">
              <div className="legal-canal-item">
                <h3>
                  Encarregado pelo tratamento de dados (DPO){' '}
                  <SeloPendenciaIfrn rotulo="Designação pendente (IFRN)" />
                </h3>
                <p className="legal-canal-linha">
                  A identificação nominal e o canal específico do Encarregado (DPO) aguardam
                  confirmação oficial pelo IFRN. Enquanto isso, as demandas podem ser
                  protocoladas pelo formulário ao lado ou encaminhadas pelos canais setoriais
                  do campus abaixo.
                </p>
              </div>

              {CONTATOS_SETORES.map((setor) => (
                <div key={setor.id} className="legal-canal-item">
                  <h3>{setor.nome}</h3>
                  <p className="legal-canal-linha">
                    <Mail size={14} aria-hidden="true" />
                    <a
                      className="btn-link-inline celula-mono"
                      href={`mailto:${setor.email}?subject=${encodeURIComponent(
                        'SIGAP - Solicitação de Titular de Dados'
                      )}`}
                    >
                      {setor.email}
                    </a>
                  </p>
                  <p className="legal-canal-linha">
                    <Phone size={14} aria-hidden="true" />
                    <span className="celula-mono">
                      {setor.ramaisHref.map((ramal, indice) => (
                        <Fragment key={ramal.href}>
                          {indice > 0 && ' / '}
                          <a className="btn-link-inline" href={ramal.href}>
                            {ramal.rotulo}
                          </a>
                        </Fragment>
                      ))}
                    </span>
                  </p>
                </div>
              ))}

              <div className="legal-canal-item">
                <h3>Atendimento presencial</h3>
                <p className="legal-canal-linha">
                  <MapPin size={14} aria-hidden="true" />
                  <span>
                    {CAMPUS_NOME} · {SALA_ENTREGA} · {CAMPUS_ENDERECO}
                  </span>
                </p>
                <p className="legal-canal-linha">
                  <Clock size={14} aria-hidden="true" />
                  <span>{HORARIO_ATENDIMENTO}</span>
                </p>
                <p className="legal-canal-nota">
                  Portal institucional:{' '}
                  <a
                    href={PORTAL_CAMPUS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-link-inline"
                  >
                    portal.ifrn.edu.br/campus/natalcentrohistorico
                  </a>
                </p>
              </div>
            </div>

            {usuario && aoAbrirConta && (
              <div className="alerta-atencao legal-alerta-conta">
                <Trash2 className="alerta-icone" size={17} aria-hidden="true" />
                <div>
                  <strong>Quer excluir sua própria conta agora?</strong>
                  <p className="legal-alerta-texto">
                    Você mesmo pode fazer isso na tela{' '}
                    <button
                      type="button"
                      className="btn-link-inline"
                      onClick={aoAbrirConta}
                    >
                      Minha conta
                    </button>
                    .
                  </p>
                </div>
              </div>
            )}
          </section>

          <section className="painel-cartao" aria-labelledby="titulo-form-lgpd">
            <div className="painel-titulo-linha">
              <span className="painel-titulo-icone" aria-hidden="true">
                <Send size={18} />
              </span>
              <div>
                <h2 id="titulo-form-lgpd" className="painel-titulo">
                  Enviar Pedido sobre Seus Dados
                </h2>
                <p className="painel-subtitulo-form">
                  Gera um número de protocolo para registro administrativo.{' '}
                  <SeloPendenciaIfrn rotulo="Prazo oficial de resposta aguardando confirmação (IFRN)" />
                </p>
              </div>
            </div>

            {erro && (
              <div className="alerta-erro" role="alert" data-testid="alerta-erro-lgpd">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erro}</span>
              </div>
            )}

            {protocoloGerado && (
              <div className="alerta-aviso" role="status" data-testid="alerta-sucesso-lgpd">
                <SinalFerroviarioSucesso tamanho={20} className="alerta-icone" />
                <div>
                  <strong>Protocolo {protocoloGerado.protocolo}</strong>
                  <p className="legal-alerta-texto">{protocoloGerado.mensagem}</p>
                </div>
              </div>
            )}

            <form onSubmit={aoEnviarSolicitacao} noValidate data-testid="form-solicitacao-lgpd">
              <div className="form-grupo">
                <label htmlFor="lgpd-nome" className="form-label">
                  Seu nome completo
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="lgpd-nome"
                  type="text"
                  className={`form-input ${nome.trim().length >= 3 ? 'form-campo-valido' : ''}`.trim()}
                  maxLength={80}
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                  placeholder="Ex.: Maria Clara dos Santos"
                  autoComplete="name"
                  required
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="lgpd-email" className="form-label">
                  E-mail para resposta
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="lgpd-email"
                  type="email"
                  className={`form-input ${
                    validarEmail(emailContato).valido ? 'form-campo-valido' : ''
                  }`.trim()}
                  maxLength={160}
                  value={emailContato}
                  onChange={(e) => setEmailContato(e.target.value)}
                  placeholder="seu.email@exemplo.com"
                  autoComplete="email"
                  required
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="lgpd-identificador" className="form-label">
                  CPF ou Matrícula para localizar seu registro{' '}
                  <span className="form-opcional">(opcional)</span>
                </label>
                <input
                  id="lgpd-identificador"
                  type="text"
                  className="form-input"
                  maxLength={40}
                  value={identificadorOpcional}
                  onChange={(e) => setIdentificadorOpcional(e.target.value)}
                  placeholder="Ex.: 000.000.000-00 ou matrícula"
                />
              </div>

              <div className="form-grupo">
                <label htmlFor="lgpd-tipo" className="form-label">
                  O que você deseja solicitar?
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <select
                  id="lgpd-tipo"
                  className="form-select"
                  value={tipoDireito}
                  onChange={(e) => setTipoDireito(e.target.value as TipoDireitoLgpd)}
                >
                  {TIPOS_SOLICITACAO_LGPD.map((op) => (
                    <option key={op.valor} value={op.valor}>
                      {op.rotulo}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-grupo">
                <label htmlFor="lgpd-detalhes" className="form-label">
                  Explique seu pedido
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <textarea
                  id="lgpd-detalhes"
                  className={`form-textarea ${
                    detalhes.trim().length >= 10 ? 'form-campo-valido' : ''
                  }`.trim()}
                  rows={4}
                  maxLength={1000}
                  value={detalhes}
                  onChange={(e) => setDetalhes(e.target.value)}
                  placeholder="Conte de forma simples quais informações deseja consultar, corrigir ou excluir..."
                  required
                />
                <span
                  className={`form-contador-chars ${
                    detalhes.length >= 900 ? 'form-contador-alerta' : ''
                  }`.trim()}
                >
                  {detalhes.length}/1000
                </span>
              </div>

              <button
                type="submit"
                className="btn-primario btn-com-icone"
                disabled={enviando}
                data-testid="btn-enviar-lgpd"
              >
                <Send size={16} aria-hidden="true" />
                <span>{enviando ? 'Enviando pedido...' : 'Enviar pedido'}</span>
              </button>
            </form>
          </section>
        </div>

        <QuadroPendenciasIfrn documentoAtual="titular" />
      </div>
    </main>
  );
}
