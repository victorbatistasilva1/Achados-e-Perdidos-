/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CheckCircle2, Clock, MapPin, RotateCcw, Search, UserCheck, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimacaoEntradaSigap } from './components/AnimacaoEntradaSigap';
import { Cabecalho } from './components/Cabecalho';
import { MenuLateral, type AbaSigap, type TemaSigap } from './components/MenuLateral';
import { MenuExportacao } from './components/MenuExportacao';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EtiquetaObjeto } from './components/EtiquetaObjeto';
import { FormularioObjeto } from './components/FormularioObjeto';
import { IlustracaoVazia3D, IndicadorCarregamento } from './components/Ilustracoes3D';
import { MinhaConta } from './components/MinhaConta';
import { ModalDevolucao } from './components/ModalDevolucao';
import { PainelAdmin } from './components/PainelAdmin';
import { Rodape } from './components/Rodape';
import { SobreSigap } from './components/SobreSigap';
import { TelaLogin } from './components/TelaLogin';
import { TelaAtualizacoes } from './components/TelaAtualizacoes';
import { TelaRedefinirSenha } from './components/TelaRedefinirSenha';
import { TutorialSigap } from './components/TutorialSigap';
import { VERSAO_ATUAL_SIGAP } from './config/atualizacoes';
import {
  encerrarSessao,
  observarSessao,
  validarAcessoUsuarioAtual,
  type ResultadoAuth,
} from './services/authService';
import {
  atualizacaoJaVistaLocal,
  comprimirImagemParaDataUrl,
  devolverItemLocal,
  listarItensLocal,
  marcarAtualizacaoVistaLocal,
  marcarTutorialVistoLocal,
  obterVersaoVistaLocal,
  registrarItemLocal,
  tutorialJaVistoLocal,
} from './services/localStorageRepo';
import {
  TURNOS_OPCOES,
  type DevolucaoInput,
  type ItemAchado,
  type NovoItemInput,
  type StatusItem,
  type Turno,
  type UsuarioSessao,
} from './types/sigap';
import { gerarPlanilhaExcelItens } from './utils/exportExcel';
import {
  gerarHtmlRelatorioItens,
  gerarImagemItens,
  gerarJsonItens,
  gerarPdfItens,
  type FormatoExportacao,
} from './utils/exportRelatorios';
import {
  deveExibirAnimacaoEntrada,
  filtrarItens,
  gerarCsvItens,
  obterDataHojeISO,
  precisaExibirAtualizacao,
  rotuloPerfil,
  verificarExpiracaoUsuario,
} from './utils/sigapLogic';
import { SALA_ENTREGA, SETORES_SIGLA } from './config/instituicao';

const CHAVE_VERSAO_SESSAO = 'sigap_versao_dispensada_sessao';
const CHAVE_ENTRADA_SESSAO = 'sigap_entrada_exibida_v1';

function lerEntradaExibidaSessao(): boolean {
  try {
    return window.sessionStorage.getItem(CHAVE_ENTRADA_SESSAO) === '1';
  } catch {
    return false;
  }
}

function marcarEntradaExibidaSessao(): void {
  try {
    window.sessionStorage.setItem(CHAVE_ENTRADA_SESSAO, '1');
  } catch {
    // ignora erro de armazenamento
  }
}

function lerParametroRedefinicao(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get('resetToken');
}

function lerPularModalInicial(): boolean {
  if (typeof window === 'undefined') {
    return false;
  }
  const params = new URLSearchParams(window.location.search);
  return params.get('autostart') === '1';
}

function obterVersaoDispensadaSessao(): string | null {
  try {
    return window.sessionStorage.getItem(CHAVE_VERSAO_SESSAO);
  } catch {
    return null;
  }
}

function marcarVersaoDispensadaSessao(versao: string): void {
  try {
    window.sessionStorage.setItem(CHAVE_VERSAO_SESSAO, versao);
  } catch {
    // ignora erro de armazenamento
  }
}

function lerTemaInicial(): TemaSigap {
  if (typeof window === 'undefined') {
    return 'claro';
  }
  try {
    const salvo = window.localStorage.getItem('sigap_tema');
    if (salvo === 'claro' || salvo === 'escuro') {
      return salvo;
    }
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'escuro';
    }
  } catch {
    // ignora erro de acesso ao armazenamento
  }
  return 'claro';
}

function ConteudoSigap() {
  const [tema, setTema] = useState<TemaSigap>(() => lerTemaInicial());
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [authCarregando, setAuthCarregando] = useState(true);
  const [mensagemBloqueio, setMensagemBloqueio] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaSigap>('objetos');
  const [menuAberto, setMenuAberto] = useState(false);
  const btnMenuMobileRef = useRef<HTMLButtonElement | null>(null);
  const [resetToken, setResetToken] = useState(() => lerParametroRedefinicao());
  const [entradaVisivel, setEntradaVisivel] = useState(() =>
    deveExibirAnimacaoEntrada({
      autostart: lerPularModalInicial(),
      resetToken: lerParametroRedefinicao(),
      jaExibidaSessao: lerEntradaExibidaSessao(),
    })
  );
  const [tutorialAberto, setTutorialAberto] = useState(false);
  const [atualizacoesAberto, setAtualizacoesAberto] = useState(false);

  const [itens, setItens] = useState<ItemAchado[]>([]);

  useEffect(() => {
    if (entradaVisivel) {
      marcarEntradaExibidaSessao();
    }
  }, [entradaVisivel]);

  useEffect(() => {
    const root = document.documentElement;
    const escuro = tema === 'escuro';
    root.classList.toggle('dark', escuro);
    root.style.colorScheme = escuro ? 'dark' : 'light';
    try {
      window.localStorage.setItem('sigap_tema', tema);
    } catch {
      // ignora erro de armazenamento
    }
  }, [tema]);

  const alternarTema = useCallback(() => {
    setTema((prev) => (prev === 'escuro' ? 'claro' : 'escuro'));
  }, []);

  // Filtros da lista de objetos
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | StatusItem>('todos');
  const [filtroTurno, setFiltroTurno] = useState<'todos' | Turno>('todos');

  // Estado do modal de devolução e botão de origem para restauração de foco
  const [itemParaDevolver, setItemParaDevolver] = useState<ItemAchado | null>(null);
  const botaoOrigemModalRef = useRef<HTMLButtonElement | null>(null);

  // Estado do modal de ampliação de foto (Lightbox)
  const [fotoAmpliada, setFotoAmpliada] = useState<{
    item: ItemAchado;
    url: string;
  } | null>(null);
  const botaoOrigemFotoRef = useRef<HTMLButtonElement | null>(null);
  const btnFecharFotoRef = useRef<HTMLButtonElement | null>(null);

  // Estado de exportação
  const [exportandoFormato, setExportandoFormato] =
    useState<FormatoExportacao | null>(null);

  // Notificação temporária inferior (role="status")
  const [mensagemStatus, setMensagemStatus] = useState<string | null>(null);
  const timerStatusRef = useRef<number | null>(null);

  const exibirMensagemStatus = useCallback((texto: string) => {
    setMensagemStatus(texto);
    if (timerStatusRef.current) {
      window.clearTimeout(timerStatusRef.current);
    }
    timerStatusRef.current = window.setTimeout(() => {
      setMensagemStatus(null);
    }, 4500);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 860px)');
    const aoMudarLargura = (e: MediaQueryListEvent) => {
      if (e.matches) {
        setMenuAberto(false);
      }
    };
    mq.addEventListener('change', aoMudarLargura);

    const cancelar = observarSessao((sessaoAtual, erroBloqueio) => {
      if (erroBloqueio) {
        setMensagemBloqueio(erroBloqueio);
      }
      setUsuario(sessaoAtual);
      setAuthCarregando(false);
    });
    return () => {
      mq.removeEventListener('change', aoMudarLargura);
      cancelar();
      if (timerStatusRef.current) {
        window.clearTimeout(timerStatusRef.current);
      }
    };
  }, []);

  const fecharFotoAmpliada = useCallback(() => {
    setFotoAmpliada(null);
    window.setTimeout(() => {
      botaoOrigemFotoRef.current?.focus();
    }, 0);
  }, []);

  useEffect(() => {
    if (!fotoAmpliada) return;
    btnFecharFotoRef.current?.focus();
    function aoPressionarEsc(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        fecharFotoAmpliada();
      }
    }
    document.addEventListener('keydown', aoPressionarEsc);
    return () => document.removeEventListener('keydown', aoPressionarEsc);
  }, [fotoAmpliada, fecharFotoAmpliada]);

  // Verifica validade e permissão ao navegar entre páginas
  const aoMudarAba = useCallback(
    async (novaAba: AbaSigap) => {
      if (!usuario) {
        if (novaAba === 'objetos' || novaAba === 'sobre') {
          setAbaAtiva(novaAba);
        }
        return;
      }

      const check = await validarAcessoUsuarioAtual(usuario);
      if (!check.permitido) {
        setUsuario(null);
        setItens([]);
        setAbaAtiva('objetos');
        setMensagemBloqueio(
          check.mensagem || 'Seu acesso expirou. Procure um administrador.'
        );
        return;
      }

      const usuarioAtualizado = check.sessaoAtualizada || usuario;
      if (check.sessaoAtualizada) {
        setUsuario(check.sessaoAtualizada);
      }

      if (
        novaAba === 'admin' &&
        usuarioAtualizado.perfil !== 'superadmin' &&
        usuarioAtualizado.perfil !== 'admin'
      ) {
        exibirMensagemStatus('Acesso restrito a administradores');
        return;
      }

      setAbaAtiva(novaAba);
    },
    [usuario, exibirMensagemStatus]
  );

  // Carrega dados locais quando autenticado e exibe tutorial ou aviso de atualização sem colisão
  useEffect(() => {
    if (authCarregando) {
      return;
    }

    if (resetToken) {
      setAtualizacoesAberto(false);
      setTutorialAberto(false);
      return;
    }

    const dispensadaNaSessao =
      obterVersaoDispensadaSessao() === VERSAO_ATUAL_SIGAP ||
      lerPularModalInicial();

    if (!usuario) {
      setItens([]);
      setTutorialAberto(false);
      if (
        !dispensadaNaSessao &&
        precisaExibirAtualizacao(VERSAO_ATUAL_SIGAP, obterVersaoVistaLocal(null))
      ) {
        setAtualizacoesAberto(true);
      }
      return;
    }

    const expCheck = verificarExpiracaoUsuario({
      email: usuario.email,
      perfil: usuario.perfil,
      ativo: usuario.ativo,
      acessoValidoAte: usuario.acessoValidoAte,
    });
    if (expCheck.bloqueado) {
      void encerrarSessao().then(() => {
        setUsuario(null);
        setItens([]);
        setTutorialAberto(false);
        setAtualizacoesAberto(false);
        setMensagemBloqueio(
          expCheck.mensagem || 'Seu acesso expirou. Procure um administrador.'
        );
      });
      return;
    }

    setItens(listarItensLocal());

    const precisaTutorial = !tutorialJaVistoLocal(usuario.email);
    if (precisaTutorial) {
      setTutorialAberto(true);
      setAtualizacoesAberto(false);
      return;
    }

    if (dispensadaNaSessao) {
      if (!atualizacaoJaVistaLocal(VERSAO_ATUAL_SIGAP, usuario.email)) {
        marcarAtualizacaoVistaLocal(VERSAO_ATUAL_SIGAP, usuario.email);
      }
      setAtualizacoesAberto(false);
      return;
    }

    if (
      precisaExibirAtualizacao(
        VERSAO_ATUAL_SIGAP,
        obterVersaoVistaLocal(usuario.email)
      )
    ) {
      setAtualizacoesAberto(true);
    }
  }, [usuario, authCarregando, resetToken]);

  const concluirTutorial = useCallback(() => {
    if (usuario) {
      marcarTutorialVistoLocal(usuario.email);
      if (obterVersaoDispensadaSessao() === VERSAO_ATUAL_SIGAP) {
        marcarAtualizacaoVistaLocal(VERSAO_ATUAL_SIGAP, usuario.email);
      } else if (
        !lerPularModalInicial() &&
        precisaExibirAtualizacao(
          VERSAO_ATUAL_SIGAP,
          obterVersaoVistaLocal(usuario.email)
        )
      ) {
        setAtualizacoesAberto(true);
      }
    }
    setTutorialAberto(false);
  }, [usuario]);

  const concluirAtualizacoes = useCallback(() => {
    marcarAtualizacaoVistaLocal(VERSAO_ATUAL_SIGAP, usuario?.email);
    marcarVersaoDispensadaSessao(VERSAO_ATUAL_SIGAP);
    setAtualizacoesAberto(false);
  }, [usuario]);

  const totais = useMemo(() => {
    let aguardando = 0;
    let devolvidos = 0;
    for (const item of itens) {
      if (item.status === 'devolvido') {
        devolvidos += 1;
      } else {
        aguardando += 1;
      }
    }
    return { aguardando, devolvidos };
  }, [itens]);

  const itensFiltrados = useMemo(
    () =>
      filtrarItens(itens, {
        busca,
        status: filtroStatus,
        turno: filtroTurno,
      }),
    [itens, busca, filtroStatus, filtroTurno]
  );

  function aoAutenticar(resultado: ResultadoAuth) {
    setMensagemBloqueio(null);
    setAbaAtiva('objetos');
    setUsuario(resultado.sessao);
  }

  async function aoSair() {
    await encerrarSessao();
    setUsuario(null);
    setItens([]);
    setItemParaDevolver(null);
    setFotoAmpliada(null);
    setTutorialAberto(false);
    setAbaAtiva('objetos');
    setMensagemBloqueio(null);
  }

  async function aoRegistrarObjeto(
    dados: NovoItemInput,
    arquivoFoto?: File | null
  ): Promise<string | void> {
    if (!usuario) return;

    const acesso = await validarAcessoUsuarioAtual(usuario);
    if (!acesso.permitido) {
      setUsuario(null);
      setItens([]);
      setMensagemBloqueio(acesso.mensagem || 'Seu acesso expirou.');
      return;
    }

    let fotoUrl: string | undefined;
    if (arquivoFoto) {
      try {
        fotoUrl = await comprimirImagemParaDataUrl(arquivoFoto);
      } catch {
        fotoUrl = undefined;
      }
    }
    const novo = registrarItemLocal({ ...dados, fotoUrl }, usuario);
    setItens(listarItensLocal());
    exibirMensagemStatus(`Objeto registrado como ${novo.codigo}`);
    return novo.codigo;
  }

  function aoSolicitarDevolucao(item: ItemAchado, origem: HTMLButtonElement) {
    if (item.status === 'devolvido') return;
    botaoOrigemModalRef.current = origem;
    setItemParaDevolver(item);
  }

  function aoAmpliarFoto(
    item: ItemAchado,
    url: string,
    origem: HTMLButtonElement
  ) {
    botaoOrigemFotoRef.current = origem;
    setFotoAmpliada({ item, url });
  }

  function fecharModalDevolucao() {
    setItemParaDevolver(null);
    window.setTimeout(() => {
      botaoOrigemModalRef.current?.focus();
    }, 0);
  }

  async function aoConfirmarDevolucao(dados: DevolucaoInput) {
    if (!usuario || !itemParaDevolver) return;

    const acesso = await validarAcessoUsuarioAtual(usuario);
    if (!acesso.permitido) {
      setItemParaDevolver(null);
      setUsuario(null);
      setItens([]);
      setMensagemBloqueio(acesso.mensagem || 'Seu acesso expirou.');
      return;
    }

    devolverItemLocal(itemParaDevolver.id, dados, usuario);
    setItens(listarItensLocal());
    fecharModalDevolucao();
    exibirMensagemStatus('Objeto devolvido');
  }

  function baixarArquivoBlob(blob: Blob, nomeArquivo: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = nomeArquivo;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function aoExportarFormato(formato: FormatoExportacao) {
    const dataBase = obterDataHojeISO();
    const contexto = {
      busca,
      status: filtroStatus,
      turno: filtroTurno,
    };

    setExportandoFormato(formato);
    try {
      switch (formato) {
        case 'pdf': {
          const blob = gerarPdfItens(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.pdf`);
          exibirMensagemStatus('Relatório PDF exportado');
          break;
        }
        case 'png': {
          const blob = await gerarImagemItens(itensFiltrados, 'png', contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.png`);
          exibirMensagemStatus('Imagem PNG exportada');
          break;
        }
        case 'jpg': {
          const blob = await gerarImagemItens(itensFiltrados, 'jpg', contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.jpg`);
          exibirMensagemStatus('Imagem JPG exportada');
          break;
        }
        case 'xlsx': {
          const blob = await gerarPlanilhaExcelItens(itensFiltrados);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.xlsx`);
          exibirMensagemStatus('Planilha Excel exportada');
          break;
        }
        case 'csv': {
          const conteudoCsv = gerarCsvItens(itensFiltrados);
          const blob = new Blob([conteudoCsv], {
            type: 'text/csv;charset=utf-8;',
          });
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.csv`);
          exibirMensagemStatus('Tabela CSV exportada');
          break;
        }
        case 'json': {
          const blob = gerarJsonItens(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.json`);
          exibirMensagemStatus('Backup JSON exportado');
          break;
        }
        case 'html': {
          const blob = gerarHtmlRelatorioItens(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.html`);
          exibirMensagemStatus('Relatório HTML exportado');
          break;
        }
      }
    } catch {
      exibirMensagemStatus(`Não foi possível gerar o arquivo ${formato.toUpperCase()}`);
    } finally {
      setExportandoFormato(null);
    }
  }

  function concluirRedefinicao() {
    if (typeof window !== 'undefined') {
      window.history.replaceState({}, '', window.location.pathname);
    }
    setResetToken(null);
  }

  const temLinkRedefinicao = Boolean(resetToken);

  const temFiltrosAtivos =
    busca.trim() !== '' || filtroStatus !== 'todos' || filtroTurno !== 'todos';

  const tituloAbaAtual =
    abaAtiva === 'admin'
      ? 'Painel administrativo'
      : abaAtiva === 'conta'
        ? 'Minha conta'
        : abaAtiva === 'sobre'
          ? 'Sobre o SIGAP'
          : 'Gestão de Achados & Perdidos';

  return (
    <div className="sigap-app sigap-com-lateral">
      {!temLinkRedefinicao && !authCarregando && (
        <MenuLateral
          usuario={usuario}
          abaAtiva={abaAtiva}
          aoMudarAba={(aba) => void aoMudarAba(aba)}
          aoAbrirTutorial={usuario ? () => setTutorialAberto(true) : undefined}
          aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
          aoSair={aoSair}
          tema={tema}
          aoAlternarTema={alternarTema}
          menuAberto={menuAberto}
          aoAlterarMenuAberto={setMenuAberto}
          btnMobileRef={btnMenuMobileRef}
        />
      )}

      <div className="sigap-palco-conteudo">
        {!temLinkRedefinicao && !authCarregando && (
          <Cabecalho
            tema={tema}
            menuAberto={menuAberto}
            aoAlternarMenuMobile={() => setMenuAberto((prev) => !prev)}
            btnMenuMobileRef={btnMenuMobileRef}
          />
        )}

        {!temLinkRedefinicao && !authCarregando && (usuario || abaAtiva === 'sobre') && (
          <nav className="suap-breadcrumb" aria-label="Trilha de navegação">
            <div className="suap-breadcrumb-interno">
              <ol className="suap-breadcrumb-lista">
                <li>
                  {abaAtiva === 'objetos' && usuario ? (
                    <span className="suap-breadcrumb-raiz">Início</span>
                  ) : (
                    <button
                      type="button"
                      className="suap-breadcrumb-link"
                      onClick={() => void aoMudarAba('objetos')}
                    >
                      {usuario ? 'Início' : 'Acesso ao SIGAP'}
                    </button>
                  )}
                </li>
                <li aria-hidden="true" className="suap-breadcrumb-sep">
                  /
                </li>
                <li>
                  <span className="suap-breadcrumb-modulo">SIGAP</span>
                </li>
                <li aria-hidden="true" className="suap-breadcrumb-sep">
                  /
                </li>
                <li aria-current="page" className="suap-breadcrumb-atual">
                  {tituloAbaAtual}
                </li>
              </ol>
            </div>
          </nav>
        )}

      {temLinkRedefinicao ? (
        <TelaRedefinirSenha
          resetToken={resetToken}
          aoConcluir={concluirRedefinicao}
          tema={tema}
        />
      ) : authCarregando ? (
        <main className="login-conteudo">
          <div className="login-cartao login-cartao-centralizado">
            <IndicadorCarregamento mensagem="Carregando sessão..." />
          </div>
        </main>
      ) : !usuario ? (
        abaAtiva === 'sobre' ? (
          <SobreSigap
            aoVoltarLogin={() => setAbaAtiva('objetos')}
            aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
          />
        ) : (
          <TelaLogin
            aoAutenticar={aoAutenticar}
            mensagemBloqueio={mensagemBloqueio}
            tema={tema}
            aoAbrirSobre={() => setAbaAtiva('sobre')}
          />
        )
      ) : abaAtiva === 'sobre' ? (
        <div key="visao-sobre" className="sigap-visao-transicao">
          <SobreSigap
            aoAbrirTutorial={() => setTutorialAberto(true)}
            aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
          />
        </div>
      ) : abaAtiva === 'admin' &&
        (usuario.perfil === 'superadmin' || usuario.perfil === 'admin') ? (
        <div key="visao-admin" className="sigap-visao-transicao">
          <PainelAdmin usuarioAtual={usuario} aoNotificar={exibirMensagemStatus} />
        </div>
      ) : abaAtiva === 'conta' ? (
        <div key="visao-conta" className="sigap-visao-transicao">
          <MinhaConta usuario={usuario} aoNotificar={exibirMensagemStatus} />
        </div>
      ) : (
        <div key="visao-objetos" className="sigap-visao-transicao">
          <section className="objetos-hero-faixa" aria-labelledby="titulo-workspace-objetos">
            <div className="objetos-hero-interno">
              <div className="objetos-hero-identidade">
                <p className="objetos-hero-kicker">
                  <MapPin size={13} aria-hidden="true" />
                  <span>
                    {SETORES_SIGLA} · {SALA_ENTREGA}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="objetos-hero-conceito">Entre Trilhos e Memórias</span>
                </p>
                <h1 id="titulo-workspace-objetos" className="objetos-hero-titulo">
                  Gestão de Achados &amp; Perdidos
                </h1>
                <p className="objetos-hero-subtitulo">
                  <UserCheck size={14} aria-hidden="true" />
                  <span>
                    Sessão ativa: <strong>{usuario.nome}</strong> · {rotuloPerfil(usuario.perfil)}
                  </span>
                </p>
              </div>

              <div className="objetos-indicadores" aria-label="Resumo dos objetos registrados">
                <div className="objetos-ind-cartao objetos-ind-aguardando">
                  <span className="objetos-ind-icone" aria-hidden="true">
                    <Clock size={17} />
                  </span>
                  <div>
                    <span className="objetos-ind-rotulo">Aguardando dono</span>
                    <strong className="objetos-ind-valor" data-testid="contador-aguardando">
                      {totais.aguardando}
                    </strong>
                  </div>
                </div>

                <div className="objetos-ind-cartao objetos-ind-devolvidos">
                  <span className="objetos-ind-icone" aria-hidden="true">
                    <CheckCircle2 size={17} />
                  </span>
                  <div>
                    <span className="objetos-ind-rotulo">Devolvidos</span>
                    <strong className="objetos-ind-valor" data-testid="contador-devolvidos">
                      {totais.devolvidos}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <main className="conteudo-principal">
            <FormularioObjeto
              key={usuario.uid}
              servidorPadrao={usuario.nome || usuario.email}
              aoRegistrar={aoRegistrarObjeto}
            />

            <section className="painel-lista" aria-labelledby="titulo-objetos">
              <div className="lista-cabecalho">
                <h2 id="titulo-objetos" className="lista-titulo">
                  Objetos registrados
                </h2>
                <span className="lista-contagem">
                  {itensFiltrados.length}{' '}
                  {itensFiltrados.length === 1 ? 'objeto exibido' : 'objetos exibidos'}
                </span>
              </div>

            <div className="barra-ferramentas">
              <div className="campo-busca-wrap">
                <label htmlFor="filtro-busca" className="sr-only">
                  Buscar por objeto, local, descrição ou código
                </label>
                <Search className="campo-busca-icone" size={16} aria-hidden="true" />
                <input
                  id="filtro-busca"
                  type="search"
                  className="form-input campo-busca-input"
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar por objeto, local, descrição ou código"
                />
              </div>

              <div
                className="filtro-segmentado"
                role="group"
                aria-label="Filtrar por situação"
              >
                <button
                  type="button"
                  aria-pressed={filtroStatus === 'todos'}
                  className={`filtro-seg-btn ${filtroStatus === 'todos' ? 'filtro-seg-ativo' : ''}`}
                  onClick={() => setFiltroStatus('todos')}
                >
                  Todos
                </button>
                <button
                  type="button"
                  aria-pressed={filtroStatus === 'aguardando'}
                  className={`filtro-seg-btn ${filtroStatus === 'aguardando' ? 'filtro-seg-ativo' : ''}`}
                  onClick={() => setFiltroStatus('aguardando')}
                >
                  Aguardando
                </button>
                <button
                  type="button"
                  aria-pressed={filtroStatus === 'devolvido'}
                  className={`filtro-seg-btn ${filtroStatus === 'devolvido' ? 'filtro-seg-ativo' : ''}`}
                  onClick={() => setFiltroStatus('devolvido')}
                >
                  Devolvidos
                </button>
              </div>

              <div className="filtro-turno-wrap">
                <label htmlFor="filtro-turno" className="sr-only">
                  Filtrar por turno
                </label>
                <select
                  id="filtro-turno"
                  className="form-select"
                  value={filtroTurno}
                  onChange={(e) =>
                    setFiltroTurno(e.target.value as 'todos' | Turno)
                  }
                >
                  <option value="todos">Todos os turnos</option>
                  {TURNOS_OPCOES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="barra-exportacao">
                <MenuExportacao
                  totalItens={itensFiltrados.length}
                  exportandoFormato={exportandoFormato}
                  aoExportar={aoExportarFormato}
                />
              </div>
            </div>

            {itensFiltrados.length === 0 ? (
              <div className="lista-vazia">
                <IlustracaoVazia3D />
                <h3 className="lista-vazia-titulo">Nenhum objeto encontrado</h3>
                <p>
                  {temFiltrosAtivos
                    ? 'Não há objetos compatíveis com os filtros informados. Limpe os filtros ou registre um novo item ao lado.'
                    : 'Nenhum objeto foi cadastrado ainda. Use o formulário ao lado para registrar o primeiro item encontrado.'}
                </p>
                {temFiltrosAtivos && (
                  <button
                    type="button"
                    className="btn-secundario"
                    onClick={() => {
                      setBusca('');
                      setFiltroStatus('todos');
                      setFiltroTurno('todos');
                    }}
                  >
                    <RotateCcw size={15} aria-hidden="true" />
                    <span>Limpar filtros</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grade-etiquetas" data-testid="grade-etiquetas">
                {itensFiltrados.map((item) => (
                  <EtiquetaObjeto
                    key={item.id}
                    item={item}
                    podeVerDadosSensiveis={
                      usuario.perfil === 'superadmin' || usuario.perfil === 'admin'
                    }
                    aoSolicitarDevolucao={aoSolicitarDevolucao}
                    aoAmpliarFoto={aoAmpliarFoto}
                  />
                ))}
              </div>
            )}
          </section>
          </main>
        </div>
      )}

      <Rodape
        tema={tema}
        aoAbrirSobre={() => {
          setAbaAtiva('sobre');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        aoAbrirTutorial={usuario ? () => setTutorialAberto(true) : undefined}
        aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
      />
      </div>

      {itemParaDevolver && (
        <ModalDevolucao
          item={itemParaDevolver}
          aoFechar={fecharModalDevolucao}
          aoConfirmar={aoConfirmarDevolucao}
        />
      )}

      {fotoAmpliada &&
        createPortal(
          <div
            className="modal-fundo"
            role="presentation"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                fecharFotoAmpliada();
              }
            }}
          >
            <div
              className="lightbox-cartao"
              role="dialog"
              aria-modal="true"
              aria-labelledby="lightbox-titulo"
            >
              <div className="lightbox-cabecalho">
                <div className="lightbox-titulo-wrap">
                  <span className="lightbox-codigo">{fotoAmpliada.item.codigo}</span>
                  <h2 id="lightbox-titulo" className="lightbox-titulo">
                    {fotoAmpliada.item.nome}
                  </h2>
                </div>
                <button
                  ref={btnFecharFotoRef}
                  type="button"
                  className="tutorial-btn-fechar"
                  aria-label="Fechar ampliação da foto"
                  onClick={fecharFotoAmpliada}
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
              <div className="lightbox-imagem-caixa">
                <img
                  src={fotoAmpliada.url}
                  alt={`Foto ampliada de ${fotoAmpliada.item.nome}`}
                  className="lightbox-imagem"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {usuario && !temLinkRedefinicao && !entradaVisivel && tutorialAberto && (
        <TutorialSigap usuario={usuario} aoConcluir={concluirTutorial} />
      )}

      {!temLinkRedefinicao &&
        !authCarregando &&
        !entradaVisivel &&
        !tutorialAberto &&
        atualizacoesAberto && (
          <TelaAtualizacoes aoConcluir={concluirAtualizacoes} />
        )}

      {entradaVisivel && (
        <AnimacaoEntradaSigap
          aoConcluir={() => {
            marcarEntradaExibidaSessao();
            setEntradaVisivel(false);
          }}
        />
      )}

      {mensagemStatus && (
        <div
          key={mensagemStatus}
          className="toast-status"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{mensagemStatus}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ConteudoSigap />
    </ErrorBoundary>
  );
}
