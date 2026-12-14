import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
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
  PRAZOS_GUARDA,
  REGRAS_COMPARTILHAMENTO,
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

/**
 * Renderiza texto destacando qualquer trecho [PREENCHER: ...] com alto contraste
 * para facilitar a revisão antes da publicação definitiva.
 */
function TextoComPreencher({ texto }: { texto: string }) {
  const partes = texto.split(/(\[PREENCHER:[^\]]+\])/g);
  return (
    <>
      {partes.map((parte, indice) =>
        parte.startsWith('[PREENCHER:') ? (
          <mark key={indice} className="legal-campo-preencher">
            {parte}
          </mark>
        ) : (
          <Fragment key={indice}>{parte}</Fragment>
        )
      )}
    </>
  );
}

/**
 * Rota /privacidade — Política de Privacidade clara, com uso técnico de navegador
 * e destaque visível para campos institucionais pendentes ([PREENCHER]).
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
              Política de Privacidade
            </h1>
            <p className="secao-subtitulo">
              {CAMPUS_NOME} · {SETORES_SIGLA} · Versão {VERSAO_DOCUMENTOS_LEGAIS} (atualizada em{' '}
              {formatarDataBR(DATA_ATUALIZACAO_LEGAL)})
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

      <div className="alerta-atencao legal-aviso-preencher" role="note">
        <AlertTriangle className="alerta-icone" size={18} aria-hidden="true" />
        <div>
          <strong>Campos pendentes de preenchimento pelo responsável</strong>
          <p className="legal-alerta-texto">
            Os trechos destacados com{' '}
            <mark className="legal-campo-preencher">[PREENCHER]</mark> indicam
            informações jurídicas ou institucionais que ainda precisam ser confirmadas e
            preenchidas antes da publicação oficial.
          </p>
        </div>
      </div>

      <div className="sobre-layout">
        <section className="painel-cartao legal-cartao" aria-labelledby="priv-controlador">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
            <div>
              <h2 id="priv-controlador" className="painel-titulo">
                1. Quem responde pelo sistema
              </h2>
              <p className="painel-subtitulo-form">
                Identificação do titular do sistema, setores responsáveis e canal de contato.
              </p>
            </div>
          </div>

          <p className="sobre-texto legal-medida-leitura">
            O <strong>SIGAP (Sistema de Gestão de Achados &amp; Perdidos)</strong> apoia o
            atendimento da <strong>{SETORES_COMPLETOS}</strong> no{' '}
            <strong>{CAMPUS_NOME}</strong> ({CAMPUS_ENDERECO}), exclusivamente para
            registrar pertences entregues na {SALA_ENTREGA}, controlar o acesso de quem
            opera o sistema e confirmar devoluções aos proprietários.
          </p>

          <dl className="conta-detalhes legal-dl-controlador">
            {IDENTIFICACAO_CONTROLADOR.map((item) => (
              <div key={item.rotulo} className="conta-linha">
                <dt>{item.rotulo}</dt>
                <dd>
                  <TextoComPreencher texto={item.valor} />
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
                2. Quais dados coletamos e para que servem
              </h2>
              <p className="painel-subtitulo-form">
                Explicação simples dos dados informados nas telas do SIGAP.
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
                    <dd>
                      <TextoComPreencher texto={cat.dados} />
                    </dd>
                  </div>
                  <div>
                    <dt>Finalidade</dt>
                    <dd>
                      <TextoComPreencher texto={cat.finalidade} />
                    </dd>
                  </div>
                  <div>
                    <dt>Base legal</dt>
                    <dd>
                      <TextoComPreencher texto={cat.baseLegal} />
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
                Quem pode ver os dados e como protegemos informações sensíveis.
              </p>
            </div>
          </div>

          <div className="legal-grade-dupla">
            {REGRAS_COMPARTILHAMENTO.map((regra) => (
              <article key={regra.titulo} className="legal-subcard">
                <h3>{regra.titulo}</h3>
                <p>
                  <TextoComPreencher texto={regra.descricao} />
                </p>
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
                4. Por quanto tempo guardamos os dados
              </h2>
              <p className="painel-subtitulo-form">
                Prazos técnicos aplicados pelo servidor e prazos administrativos a preencher.
              </p>
            </div>
          </div>

          <div className="tabela-scroll">
            <table className="tabela-usuarios legal-tabela">
              <thead>
                <tr>
                  <th scope="col">Tipo de dado</th>
                  <th scope="col">Prazo de guarda</th>
                  <th scope="col">O que acontece após o prazo</th>
                </tr>
              </thead>
              <tbody>
                {PRAZOS_GUARDA.map((item) => (
                  <tr key={item.categoria}>
                    <td data-label="Tipo de dado">
                      <strong>{item.categoria}</strong>
                    </td>
                    <td data-label="Prazo de guarda">
                      <TextoComPreencher texto={item.prazo} />
                    </td>
                    <td data-label="Descarte">
                      <TextoComPreencher texto={item.descarte} />
                    </td>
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
                5. Armazenamento técnico no navegador e seus direitos
              </h2>
              <p className="painel-subtitulo-form">
                Ausência de cookies de rastreamento, pedidos de titularidade e exclusão de conta.
              </p>
            </div>
          </div>

          <div className="legal-lista-blocos">
            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">
                Uso apenas técnico no navegador (sem cookies não essenciais)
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
                Você pode pedir acesso, correção ou eliminação de dados pelo{' '}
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
                . Se tiver conta ativa no SIGAP, também pode removê-la diretamente em{' '}
                <strong>Minha conta</strong>, confirmando a ação em duas etapas: seus
                dados de acesso e sessões são apagados no servidor, enquanto os objetos
                perdidos do campus são mantidos com seu nome substituído por{' '}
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
      </div>
    </main>
  );
}

/**
 * Rota /termos — Termos de Uso do SIGAP com estrutura completa e campos [PREENCHER].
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
              Termos de Uso
            </h1>
            <p className="secao-subtitulo">
              Regras de acesso e utilização do SIGAP · Versão {VERSAO_DOCUMENTOS_LEGAIS} (
              {formatarDataBR(DATA_ATUALIZACAO_LEGAL)})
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

      <div className="alerta-atencao legal-aviso-preencher" role="note">
        <AlertTriangle className="alerta-icone" size={18} aria-hidden="true" />
        <div>
          <strong>Campos pendentes de preenchimento pelo responsável</strong>
          <p className="legal-alerta-texto">
            Revise e preencha os trechos marcados com{' '}
            <mark className="legal-campo-preencher">[PREENCHER]</mark> antes de adotar este
            documento formalmente.
          </p>
        </div>
      </div>

      <div className="sobre-layout">
        <section className="painel-cartao legal-cartao" aria-label="Cláusulas dos Termos de Uso">
          <div className="painel-titulo-linha">
            <span className="painel-titulo-icone" aria-hidden="true">
              <FileText size={18} />
            </span>
            <div>
              <h2 className="painel-titulo">Condições de Uso do Sistema</h2>
              <p className="painel-subtitulo-form">
                Leia antes de solicitar acesso ou utilizar o SIGAP na {SALA_ENTREGA}.
              </p>
            </div>
          </div>

          <div className="legal-lista-blocos legal-medida-leitura">
            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">1. Responsável e finalidade do sistema</h3>
              <p className="sobre-texto">
                O <strong>SIGAP</strong> é utilizado no atendimento da{' '}
                <strong>{SETORES_COMPLETOS}</strong> do <strong>{CAMPUS_NOME}</strong> (
                {SALA_ENTREGA}) para registrar, organizar e controlar a devolução de objetos
                encontrados no campus.
              </p>
              <p className="sobre-texto legal-paragrafo-espaco">
                Controlador / Titular formal:{' '}
                <TextoComPreencher texto="[PREENCHER: Razão social oficial, CNPJ e contato administrativo/jurídico do responsável pelo sistema]" />
                . Finalidades complementares:{' '}
                <TextoComPreencher texto="[PREENCHER: Finalidades institucionais ou acadêmicas adicionais, se houver]" />
                .
              </p>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">2. Cadastro, aceite e prazo de acesso</h3>
              <ul className="legal-lista-pontos">
                <li>
                  Pedidos de primeiro acesso feitos por bolsistas (com CPF) ficam pendentes
                  até aprovação e definição de validade por um administrador da SEAC ou
                  COAPAC.
                </li>
                <li>
                  Para enviar o pedido de cadastro, é obrigatório ler e concordar com estes
                  Termos de Uso e com a{' '}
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
                  O acesso de bolsistas tem validade configurada pela administração e pode
                  ser renovado, suspenso ou encerrado a qualquer momento.
                </li>
              </ul>
            </article>

            <TrilhoDivisor variante="simples" />

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">3. Cuidados com senha e dados de terceiros</h3>
              <ul className="legal-lista-pontos">
                <li>
                  Sua senha é pessoal e não deve ser compartilhada. Sempre encerre a sessão
                  ao sair de computadores compartilhados.
                </li>
                <li>
                  Ao cadastrar objetos, informe dados verdadeiros e evite fotografar números
                  completos de documentos pessoais, cartões ou senhas visíveis.
                </li>
                <li>
                  Relatórios exportados que contenham informações de retirada devem ser
                  usados apenas no trabalho da equipe, sendo proibido divulgá-los em redes
                  sociais ou meios públicos.
                </li>
                <li>
                  <TextoComPreencher texto="[PREENCHER: Sanções disciplinares, normas internas de TIC ou responsabilidades adicionais aplicáveis aos usuários]" />
                </li>
              </ul>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">4. Devolução presencial de pertences</h3>
              <p className="sobre-texto">
                A entrega dos objetos ao proprietário acontece presencialmente na{' '}
                <strong>{SALA_ENTREGA}</strong> ({HORARIO_ATENDIMENTO}) mediante conferência
                de documento com foto, matrícula ou vínculo.
              </p>
            </article>

            <article className="legal-bloco-item">
              <h3 className="legal-bloco-titulo">5. Exclusão da conta pelo próprio usuário</h3>
              <p className="sobre-texto">
                Qualquer usuário logado pode excluir a própria conta em{' '}
                <strong>Minha conta</strong>, passando por confirmação em duas etapas com sua
                senha atual. Todos os dados pessoais da conta e sessões são removidos no
                servidor; os objetos registrados para o campus permanecem no catálogo com o
                nome do operador anonimizado. Caso prefira ajuda, utilize o{' '}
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
              <h3 className="legal-bloco-titulo">6. Licença do código, alterações e foro</h3>
              <p className="sobre-texto">
                O código-fonte deste sistema é distribuído sob licença{' '}
                <strong>Apache-2.0</strong>, respeitando as marcas do {CAMPUS_NOME}.{' '}
                <TextoComPreencher texto="[PREENCHER: Regra de notificação sobre alterações destes Termos e indicação do foro/jurisdição competente]" />
              </p>
            </article>
          </div>
        </section>
      </div>
    </main>
  );
}

/**
 * Rota /titular — Canal de contato oficial e envio de pedidos dos titulares (LGPD).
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
              Canal do Titular de Dados
            </h1>
            <p className="secao-subtitulo">
              Atendimento para dúvidas, acesso, correção ou exclusão de dados · {SETORES_SIGLA} ·{' '}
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

      <TrilhoDivisor variante="rotunda" rotulo="Atendimento LGPD" />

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
                Atendimento pelos setores do campus e espaço reservado para o Encarregado (DPO).
              </p>
            </div>
          </div>

          <p className="sobre-texto">
            Use o formulário ao lado para enviar seu pedido ou fale diretamente com os setores responsáveis abaixo:
          </p>

          <div className="legal-canais-lista">
            <div className="legal-canal-item">
              <h3>Encarregado pelo tratamento de dados (DPO)</h3>
              <p className="legal-canal-linha">
                <TextoComPreencher texto="[PREENCHER: Nome completo do Encarregado (DPO)]" />
              </p>
              <p className="legal-canal-linha">
                <Mail size={14} aria-hidden="true" />
                <TextoComPreencher texto="[PREENCHER: E-mail oficial do Encarregado (DPO)]" />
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
                Gera um número de protocolo para acompanhamento.{' '}
                <TextoComPreencher texto="[PREENCHER: Prazo oficial de resposta aos titulares]" />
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
    </main>
  );
}
