/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AlertCircle, CheckCircle2, Clock, MapPin, RotateCcw, Search, UserCheck, X } from 'lucide-react';
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimacaoEntradaSigap } from './components/AnimacaoEntradaSigap';
import { Cabecalho } from './components/Cabecalho';
import { MenuLateral, type AbaSigap, type TemaSigap } from './components/MenuLateral';
import { MenuExportacao } from './components/MenuExportacao';
import { ErrorBoundary } from './components/ErrorBoundary';
import { EtiquetaObjeto } from './components/EtiquetaObjeto';
import { GrafismoPlantaFerroviaria } from './components/FachadasCampus';
import { FormularioObjeto } from './components/FormularioObjeto';
import { SinalFerroviarioSucesso } from './components/GrafismosSigap';
import { IlustracaoVazia3D, IndicadorCarregamento } from './components/Ilustracoes3D';
import { Rodape } from './components/Rodape';
import { OfflineIndicator } from './components/PWAInstallButton';
import { TelaLogin } from './components/TelaLogin';
import { VERSAO_ATUAL_SIGAP } from './config/atualizacoes';
import { useFocusTrap } from './hooks/useFocusTrap';
import {
  encerrarSessao,
  observarSessao,
  validarAcessoUsuarioAtual,
  type ResultadoAuth,
} from './services/authService';
import { ErroApiSigap } from './services/apiClient';
import {
  comprimirImagemParaDataUrl,
  devolverItemApi,
  excluirItemApi,
  listarItensApi,
  marcarAtualizacaoVistaLocal,
  marcarTutorialVistoLocal,
  obterVersaoVistaLocal,
  registrarAuditoriaExportacaoApi,
  registrarItemApi,
  tutorialJaVistoLocal,
} from './services/sigapRepo';
import {
  TURNOS_OPCOES,
  type AlegacaoItem,
  type DevolucaoInput,
  type ItemAchado,
  type NovoItemInput,
  type StatusItem,
  type Turno,
  type UsuarioSessao,
} from './types/sigap';
import type { FormatoExportacao } from './utils/exportRelatorios';
import {
  listarAlegacoesAdminApi,
  observarStatusPendentesPublico,
} from './services/alegacoesService';

const AcervoPublico = lazy(() =>
  import('./components/AcervoPublico').then((m) => ({ default: m.AcervoPublico }))
);
const NotificacoesAdmin = lazy(() =>
  import('./components/NotificacoesAdmin').then((m) => ({
    default: m.NotificacoesAdmin,
  }))
);
const MinhaConta = lazy(() =>
  import('./components/MinhaConta').then((m) => ({ default: m.MinhaConta }))
);
const ModalDevolucao = lazy(() =>
  import('./components/ModalDevolucao').then((m) => ({ default: m.ModalDevolucao }))
);
const ModalEditarObjeto = lazy(() =>
  import('./components/ModalEditarObjeto').then((m) => ({
    default: m.ModalEditarObjeto,
  }))
);
const ModalExcluirObjeto = lazy(() =>
  import('./components/ModalExcluirObjeto').then((m) => ({
    default: m.ModalExcluirObjeto,
  }))
);
const PainelAdmin = lazy(() =>
  import('./components/PainelAdmin').then((m) => ({ default: m.PainelAdmin }))
);
const PoliticaPrivacidade = lazy(() =>
  import('./components/PaginasLegais').then((m) => ({
    default: m.PoliticaPrivacidade,
  }))
);
const TermosUso = lazy(() =>
  import('./components/PaginasLegais').then((m) => ({ default: m.TermosUso }))
);
const CanalTitularDados = lazy(() =>
  import('./components/PaginasLegais').then((m) => ({
    default: m.CanalTitularDados,
  }))
);
const SobreSigap = lazy(() =>
  import('./components/SobreSigap').then((m) => ({ default: m.SobreSigap }))
);
const TelaAtualizacoes = lazy(() =>
  import('./components/TelaAtualizacoes').then((m) => ({ default: m.TelaAtualizacoes }))
);
const TelaRedefinirSenha = lazy(() =>
  import('./components/TelaRedefinirSenha').then((m) => ({
    default: m.TelaRedefinirSenha,
  }))
);
const TutorialSigap = lazy(() =>
  import('./components/TutorialSigap').then((m) => ({ default: m.TutorialSigap }))
);
import {
  MENSAGEM_FOTO_OBRIGATORIA,
  caminhoPorAba,
  deveExibirAnimacaoEntrada,
  deveExibirAtualizacaoAutomatica,
  ehFotoRealValida,
  filtrarItens,
  filtrarItensMaisDe60Dias,
  gerarCsvItens,
  obterDataHojeISO,
  podeEditarItemUsuario,
  resolverAbaPorCaminho,
  rotuloFuncaoUsuario,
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

function ehRotaPublicaDireta(aba: AbaSigap): boolean {
  return (
    aba === 'acervo' ||
    aba === 'privacidade' ||
    aba === 'termos' ||
    aba === 'titular' ||
    aba === 'sobre'
  );
}

function lerAbaInicialDaUrl(): AbaSigap {
  if (typeof window === 'undefined') {
    return 'objetos';
  }
  const aba = resolverAbaPorCaminho(window.location.pathname);
  return ehRotaPublicaDireta(aba) ? aba : 'objetos';
}

function ConteudoSigap() {
  const [tema, setTema] = useState<TemaSigap>(() => lerTemaInicial());
  const [usuario, setUsuario] = useState<UsuarioSessao | null>(null);
  const [authCarregando, setAuthCarregando] = useState(true);
  const [mensagemBloqueio, setMensagemBloqueio] = useState<string | null>(null);
  const [abaAtiva, setAbaAtiva] = useState<AbaSigap>(() => lerAbaInicialDaUrl());
  const [menuAberto, setMenuAberto] = useState(false);
  const btnMenuMobileRef = useRef<HTMLButtonElement | null>(null);
  const [resetToken, setResetToken] = useState(() => lerParametroRedefinicao());
  const [entradaVisivel, setEntradaVisivel] = useState(() =>
    ehRotaPublicaDireta(lerAbaInicialDaUrl())
      ? false
      : deveExibirAnimacaoEntrada({
          autostart: lerPularModalInicial(),
          resetToken: lerParametroRedefinicao(),
          jaExibidaSessao: lerEntradaExibidaSessao(),
        })
  );
  const [tutorialAberto, setTutorialAberto] = useState(false);
  const [atualizacoesAberto, setAtualizacoesAberto] = useState(false);

  const [itens, setItens] = useState<ItemAchado[]>([]);
  const [carregandoItens, setCarregandoItens] = useState(false);
  const [erroCarregamentoItens, setErroCarregamentoItens] = useState<string | null>(null);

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
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', escuro ? '#0A1B15' : '#102C22');
    }
    try {
      window.localStorage.setItem('sigap_tema', tema);
    } catch {
      // ignora erro de armazenamento
    }
  }, [tema]);

  const alternarTema = useCallback(() => {
    setTema((prev) => (prev === 'escuro' ? 'claro' : 'escuro'));
  }, []);

  // Filtros e paginação incremental da lista de objetos
  const PASSO_EXIBICAO = 24;
  const [busca, setBusca] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<'todos' | StatusItem>('todos');
  const [filtroTurno, setFiltroTurno] = useState<'todos' | Turno>('todos');
  const [limiteExibicao, setLimiteExibicao] = useState(PASSO_EXIBICAO);

  // Estado do modal de devolução e botão de origem para restauração de foco
  const [itemParaDevolver, setItemParaDevolver] = useState<ItemAchado | null>(null);
  const botaoOrigemModalRef = useRef<HTMLButtonElement | null>(null);

  // Estado do modal de exclusão definitiva e botão de origem para restauração de foco
  const [itemParaExcluir, setItemParaExcluir] = useState<ItemAchado | null>(null);
  const botaoOrigemExcluirRef = useRef<HTMLButtonElement | null>(null);

  // Estado do modal de edição segura e botão de origem para restauração de foco
  const [itemParaEditar, setItemParaEditar] = useState<ItemAchado | null>(null);
  const botaoOrigemEditarRef = useRef<HTMLButtonElement | null>(null);

  // Estado do modal de ampliação de foto (Lightbox)
  const [fotoAmpliada, setFotoAmpliada] = useState<{
    item: Pick<ItemAchado, 'codigo' | 'nome'>;
    url: string;
  } | null>(null);
  const lightboxRef = useRef<HTMLDivElement | null>(null);
  const btnFecharFotoRef = useRef<HTMLButtonElement | null>(null);

  // Estado de notificações administrativas automáticas (API SIGAP + aviso em tempo real + >60 dias)
  const [alegacoesAdmin, setAlegacoesAdmin] = useState<AlegacaoItem[]>([]);
  const [carregandoAlegacoes, setCarregandoAlegacoes] = useState(false);
  const [erroAlegacoesAdmin, setErroAlegacoesAdmin] = useState<string | null>(null);
  const [itemInstagramInicialId, setItemInstagramInicialId] = useState<string | null>(null);
  const [adminAbaSolicitada, setAdminAbaSolicitada] = useState<{
    aba: 'usuarios' | 'instagram' | 'lgpd';
    tick: number;
  }>({ aba: 'usuarios', tick: 0 });
  const [notificacoesAberto, setNotificacoesAberto] = useState(false);
  const btnNotificacoesRef = useRef<HTMLButtonElement | null>(null);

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
  }, []);

  useFocusTrap({
    ativo: Boolean(fotoAmpliada),
    containerRef: lightboxRef,
    aoFechar: fecharFotoAmpliada,
    podeFechar: true,
    focoInicialRef: btnFecharFotoRef,
  });

  const atualizarUrlParaAba = useCallback(
    (novaAba: AbaSigap, substituir: boolean = false) => {
      if (typeof window === 'undefined' || resetToken) return;
      const destino = caminhoPorAba(novaAba);
      if (window.location.pathname !== destino) {
        if (substituir) {
          window.history.replaceState({}, '', destino);
        } else {
          window.history.pushState({}, '', destino);
        }
      }
    },
    [resetToken]
  );

  // Sincroniza botões Voltar/Avançar do navegador com a aba ativa
  useEffect(() => {
    function aoNavegarHistorico() {
      const abaDaUrl = resolverAbaPorCaminho(window.location.pathname);
      if (!usuario && !ehRotaPublicaDireta(abaDaUrl) && abaDaUrl !== 'objetos') {
        setAbaAtiva('objetos');
        window.history.replaceState({}, '', '/');
        return;
      }
      if (
        abaDaUrl === 'admin' &&
        usuario?.perfil !== 'superadmin' &&
        usuario?.perfil !== 'admin'
      ) {
        setAbaAtiva('objetos');
        window.history.replaceState({}, '', '/');
        return;
      }
      setAbaAtiva(abaDaUrl);
    }
    window.addEventListener('popstate', aoNavegarHistorico);
    return () => window.removeEventListener('popstate', aoNavegarHistorico);
  }, [usuario]);

  // Verifica validade e permissão ao navegar entre páginas
  const aoMudarAba = useCallback(
    async (novaAba: AbaSigap) => {
      if (!usuario) {
        if (ehRotaPublicaDireta(novaAba) || novaAba === 'objetos') {
          setAbaAtiva(novaAba);
          atualizarUrlParaAba(novaAba);
        }
        return;
      }

      const check = await validarAcessoUsuarioAtual(usuario);
      if (!check.permitido) {
        setUsuario(null);
        setItens([]);
        setAbaAtiva('objetos');
        atualizarUrlParaAba('objetos', true);
        setMensagemBloqueio(
          check.mensagem || 'Seu acesso expirou. Procure um administrador.'
        );
        return;
      }

      const usuarioAtualizado = check.sessaoAtualizada || usuario;
      if (
        check.sessaoAtualizada &&
        (check.sessaoAtualizada.uid !== usuario.uid ||
          check.sessaoAtualizada.nome !== usuario.nome ||
          check.sessaoAtualizada.funcao !== usuario.funcao ||
          check.sessaoAtualizada.perfil !== usuario.perfil ||
          check.sessaoAtualizada.ativo !== usuario.ativo ||
          check.sessaoAtualizada.acessoValidoAte !== usuario.acessoValidoAte ||
          check.sessaoAtualizada.identificadorLogin !== usuario.identificadorLogin)
      ) {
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
      atualizarUrlParaAba(novaAba);
    },
    [usuario, exibirMensagemStatus, atualizarUrlParaAba]
  );

  const usuarioUid = usuario?.uid ?? null;
  const usuarioRef = useRef<UsuarioSessao | null>(usuario);
  usuarioRef.current = usuario;

  // Carrega catálogo apenas na autenticação ou troca de usuário (evita refetch ao alternar abas)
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

    const sessao = usuarioRef.current;
    if (!usuarioUid || !sessao) {
      setItens([]);
      setErroCarregamentoItens(null);
      setCarregandoItens(false);
      setTutorialAberto(false);
      return;
    }

    const expCheck = verificarExpiracaoUsuario({
      email: sessao.email,
      perfil: sessao.perfil,
      ativo: sessao.ativo,
      acessoValidoAte: sessao.acessoValidoAte,
    });
    if (expCheck.bloqueado) {
      void encerrarSessao().then(() => {
        setUsuario(null);
        setItens([]);
        setErroCarregamentoItens(null);
        setTutorialAberto(false);
        setAtualizacoesAberto(false);
        setMensagemBloqueio(
          expCheck.mensagem || 'Seu acesso expirou. Procure um administrador.'
        );
      });
      return;
    }

    let cancelado = false;
    setCarregandoItens(true);
    setErroCarregamentoItens(null);
    void listarItensApi()
      .then((lista) => {
        if (!cancelado) {
          setItens(lista);
          setErroCarregamentoItens(null);
          setCarregandoItens(false);
        }
      })
      .catch((err) => {
        if (!cancelado) {
          const msg =
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar os objetos registrados.';
          setErroCarregamentoItens(msg);
          setCarregandoItens(false);
          exibirMensagemStatus(msg);
        }
      });

    const precisaTutorial = !tutorialJaVistoLocal(usuarioUid);
    if (precisaTutorial) {
      setTutorialAberto(true);
      setAtualizacoesAberto(false);
      return () => {
        cancelado = true;
      };
    }

    if (
      deveExibirAtualizacaoAutomatica({
        usuarioUid,
        versaoAtual: VERSAO_ATUAL_SIGAP,
        versaoVistaUsuario: obterVersaoVistaLocal(usuarioUid),
        tutorialPendente: precisaTutorial,
        autostart: lerPularModalInicial(),
        resetToken,
        dispensadaNaSessao,
        rotaPublicaDireta: ehRotaPublicaDireta(abaAtiva),
      })
    ) {
      setAtualizacoesAberto(true);
    }

    return () => {
      cancelado = true;
    };
  }, [usuarioUid, authCarregando, resetToken, exibirMensagemStatus, abaAtiva]);

  const concluirTutorial = useCallback(() => {
    if (usuario) {
      marcarTutorialVistoLocal(usuario.uid);
      if (
        deveExibirAtualizacaoAutomatica({
          usuarioUid: usuario.uid,
          versaoAtual: VERSAO_ATUAL_SIGAP,
          versaoVistaUsuario: obterVersaoVistaLocal(usuario.uid),
          autostart: lerPularModalInicial(),
          resetToken,
          dispensadaNaSessao:
            obterVersaoDispensadaSessao() === VERSAO_ATUAL_SIGAP,
          rotaPublicaDireta: ehRotaPublicaDireta(abaAtiva),
        })
      ) {
        setAtualizacoesAberto(true);
      }
    }
    setTutorialAberto(false);
  }, [usuario, resetToken, abaAtiva]);

  const concluirAtualizacoes = useCallback(() => {
    if (usuario?.uid) {
      marcarAtualizacaoVistaLocal(VERSAO_ATUAL_SIGAP, usuario.uid);
      marcarVersaoDispensadaSessao(VERSAO_ATUAL_SIGAP);
    }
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

  const podeVerDadosSensiveis =
    usuario?.perfil === 'superadmin' || usuario?.perfil === 'admin';

  const recarregarAlegacoesAdmin = useCallback(
    async (silencioso = false) => {
      if (!podeVerDadosSensiveis) return;
      if (!silencioso) {
        setCarregandoAlegacoes(true);
        setErroAlegacoesAdmin(null);
      }
      try {
        const lista = await listarAlegacoesAdminApi();
        setAlegacoesAdmin(lista);
        setErroAlegacoesAdmin(null);
      } catch (err) {
        if (!silencioso) {
          setErroAlegacoesAdmin(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar as alegações recebidas.'
          );
        }
      } finally {
        if (!silencioso) {
          setCarregandoAlegacoes(false);
        }
      }
    },
    [podeVerDadosSensiveis]
  );

  useEffect(() => {
    if (!podeVerDadosSensiveis || !usuarioUid) {
      setAlegacoesAdmin([]);
      setErroAlegacoesAdmin(null);
      setCarregandoAlegacoes(false);
      return;
    }

    void recarregarAlegacoesAdmin(false);

    let primeiraEmissao = true;
    const cancelarStatus = observarStatusPendentesPublico(() => {
      if (primeiraEmissao) {
        primeiraEmissao = false;
        return;
      }
      void recarregarAlegacoesAdmin(true);
    });

    const aoFocar = () => {
      void recarregarAlegacoesAdmin(true);
    };
    const aoMudarVisibilidade = () => {
      if (document.visibilityState === 'visible') {
        void recarregarAlegacoesAdmin(true);
      }
    };
    const intervalo = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void recarregarAlegacoesAdmin(true);
      }
    }, 20000);

    window.addEventListener('focus', aoFocar);
    document.addEventListener('visibilitychange', aoMudarVisibilidade);

    return () => {
      cancelarStatus();
      window.clearInterval(intervalo);
      window.removeEventListener('focus', aoFocar);
      document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    };
  }, [podeVerDadosSensiveis, usuarioUid, recarregarAlegacoesAdmin]);

  const totalAlegacoesPendentes = useMemo(
    () => alegacoesAdmin.filter((a) => a.situacao === 'pendente').length,
    [alegacoesAdmin]
  );

  const itensMaisDe60Dias = useMemo(
    () => (podeVerDadosSensiveis ? filtrarItensMaisDe60Dias(itens) : []),
    [podeVerDadosSensiveis, itens]
  );

  const itensFiltrados = useMemo(
    () =>
      filtrarItens(
        itens,
        {
          busca,
          status: filtroStatus,
          turno: filtroTurno,
        },
        { exibirDadosSensiveis: podeVerDadosSensiveis }
      ),
    [itens, busca, filtroStatus, filtroTurno, podeVerDadosSensiveis]
  );

  useEffect(() => {
    setLimiteExibicao(PASSO_EXIBICAO);
  }, [busca, filtroStatus, filtroTurno, usuarioUid]);

  const itensVisiveis = useMemo(
    () => itensFiltrados.slice(0, limiteExibicao),
    [itensFiltrados, limiteExibicao]
  );

  function aoAutenticar(resultado: ResultadoAuth) {
    setMensagemBloqueio(null);
    setAbaAtiva('objetos');
    atualizarUrlParaAba('objetos', true);
    setUsuario(resultado.sessao);
  }

  async function aoSair() {
    await encerrarSessao();
    setUsuario(null);
    setItens([]);
    setItemParaDevolver(null);
    setItemParaExcluir(null);
    setFotoAmpliada(null);
    setTutorialAberto(false);
    setAbaAtiva('objetos');
    atualizarUrlParaAba('objetos', true);
    setMensagemBloqueio(null);
  }

  function aoConcluirExclusaoConta(mensagem: string) {
    setUsuario(null);
    setItens([]);
    setItemParaDevolver(null);
    setItemParaExcluir(null);
    setFotoAmpliada(null);
    setTutorialAberto(false);
    setAbaAtiva('objetos');
    atualizarUrlParaAba('objetos', true);
    setMensagemBloqueio(null);
    exibirMensagemStatus(mensagem);
  }

  const recarregarCatalogo = useCallback(async () => {
    setCarregandoItens(true);
    setErroCarregamentoItens(null);
    try {
      const lista = await listarItensApi();
      setItens(lista);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os objetos registrados.';
      setErroCarregamentoItens(msg);
      exibirMensagemStatus(msg);
    } finally {
      setCarregandoItens(false);
    }
  }, [exibirMensagemStatus]);

  async function aoRegistrarObjeto(
    dados: NovoItemInput,
    arquivoFoto?: File | null
  ): Promise<string | void> {
    if (!usuario) {
      throw new Error('Faça login novamente para registrar um objeto.');
    }

    const acesso = await validarAcessoUsuarioAtual(usuario);
    if (!acesso.permitido) {
      const msg = acesso.mensagem || 'Seu acesso expirou.';
      setUsuario(null);
      setItens([]);
      setMensagemBloqueio(msg);
      throw new Error(msg);
    }

    let fotoUrl = ehFotoRealValida(dados.fotoUrl) ? dados.fotoUrl : undefined;
    if (!fotoUrl && arquivoFoto) {
      try {
        fotoUrl = await comprimirImagemParaDataUrl(arquivoFoto);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Não foi possível processar a fotografia selecionada. Tente outro arquivo PNG, JPEG ou WebP.';
        exibirMensagemStatus(msg);
        throw new Error(msg);
      }
    }

    if (!ehFotoRealValida(fotoUrl)) {
      exibirMensagemStatus(MENSAGEM_FOTO_OBRIGATORIA);
      throw new Error(MENSAGEM_FOTO_OBRIGATORIA);
    }

    try {
      const novo = await registrarItemApi({ ...dados, fotoUrl });
      setItens((prev) => [novo, ...prev.filter((i) => i.id !== novo.id)]);
      setErroCarregamentoItens(null);
      exibirMensagemStatus(`Objeto registrado como ${novo.codigo} com fotografia válida`);
      return novo.codigo;
    } catch (err) {
      const msg =
        err instanceof ErroApiSigap && err.status === 0
          ? 'Falha de conexão com o servidor ao enviar a fotografia e cadastrar o objeto. Verifique sua rede e tente novamente.'
          : err instanceof Error
            ? err.message
            : 'Não foi possível concluir o armazenamento da fotografia e o cadastro do objeto.';
      exibirMensagemStatus(msg);
      throw new Error(msg);
    }
  }

  const aoSolicitarDevolucao = useCallback(
    (item: ItemAchado, origem: HTMLButtonElement) => {
      if (item.status === 'devolvido') return;
      botaoOrigemModalRef.current = origem;
      setItemParaDevolver(item);
    },
    []
  );

  const aoAmpliarFoto = useCallback(
    (
      item: Pick<ItemAchado, 'codigo' | 'nome'>,
      url: string,
      _origem: HTMLButtonElement
    ) => {
      setFotoAmpliada({ item, url });
    },
    []
  );

  const fecharModalDevolucao = useCallback(() => {
    setItemParaDevolver(null);
    window.setTimeout(() => {
      botaoOrigemModalRef.current?.focus();
    }, 0);
  }, []);

  async function aoConfirmarDevolucao(dados: DevolucaoInput) {
    if (!usuario || !itemParaDevolver) {
      throw new Error('Sessão inválida para confirmar a devolução.');
    }

    const acesso = await validarAcessoUsuarioAtual(usuario);
    if (!acesso.permitido) {
      const msg = acesso.mensagem || 'Seu acesso expirou.';
      setItemParaDevolver(null);
      setUsuario(null);
      setItens([]);
      setMensagemBloqueio(msg);
      throw new Error(msg);
    }

    try {
      const atualizado = await devolverItemApi(itemParaDevolver.id, dados);
      setItens((prev) =>
        prev.map((item) => (item.id === atualizado.id ? atualizado : item))
      );
      if (podeVerDadosSensiveis) {
        void recarregarAlegacoesAdmin(true);
      }
      setErroCarregamentoItens(null);
      fecharModalDevolucao();
      exibirMensagemStatus(`Objeto devolvido · ${atualizado.codigo}`);
    } catch (err) {
      exibirMensagemStatus(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar a devolução.'
      );
      throw err;
    }
  }

  const aoAbrirCentralInstagram = useCallback(
    (item: ItemAchado) => {
      if (!podeVerDadosSensiveis) return;
      setItemInstagramInicialId(item.id);
      setAdminAbaSolicitada((prev) => ({
        aba: 'instagram',
        tick: prev.tick + 1,
      }));
      void aoMudarAba('admin');
    },
    [podeVerDadosSensiveis, aoMudarAba]
  );

  const aoSolicitarExclusao = useCallback(
    (item: ItemAchado, origem: HTMLButtonElement) => {
      botaoOrigemExcluirRef.current = origem;
      setItemParaExcluir(item);
    },
    []
  );

  const fecharModalExclusao = useCallback(() => {
    setItemParaExcluir(null);
    window.setTimeout(() => {
      botaoOrigemExcluirRef.current?.focus();
    }, 0);
  }, []);

  async function aoConfirmarExclusao(senhaAtual: string) {
    if (!usuario || !itemParaExcluir) {
      throw new Error('Sessão inválida para excluir o objeto.');
    }

    const acesso = await validarAcessoUsuarioAtual(usuario);
    if (!acesso.permitido) {
      const msg = acesso.mensagem || 'Seu acesso expirou.';
      setItemParaExcluir(null);
      setUsuario(null);
      setItens([]);
      setMensagemBloqueio(msg);
      throw new Error(msg);
    }

    const res = await excluirItemApi(itemParaExcluir.id, senhaAtual);
    setItens((prev) => prev.filter((item) => item.id !== itemParaExcluir.id));
    if (podeVerDadosSensiveis) {
      void recarregarAlegacoesAdmin(true);
    }
    setErroCarregamentoItens(null);
    fecharModalExclusao();
    exibirMensagemStatus(`Objeto ${res.codigo} excluído do acervo`);
  }

  const aoSolicitarEdicao = useCallback(
    (item: ItemAchado, origem: HTMLButtonElement) => {
      botaoOrigemEditarRef.current = origem;
      setItemParaEditar(item);
    },
    []
  );

  const fecharModalEdicao = useCallback(() => {
    setItemParaEditar(null);
    window.setTimeout(() => {
      botaoOrigemEditarRef.current?.focus();
    }, 0);
  }, []);

  const aoAtualizarItemEditado = useCallback(
    (itemAtualizado: ItemAchado, mensagem: string) => {
      setItens((prev) => {
        const existe = prev.some((it) => it.id === itemAtualizado.id);
        if (!existe) return [itemAtualizado, ...prev];
        return prev.map((it) =>
          it.id === itemAtualizado.id ? itemAtualizado : it
        );
      });
      if (podeVerDadosSensiveis) {
        void recarregarAlegacoesAdmin(true);
      }
      setErroCarregamentoItens(null);
      fecharModalEdicao();
      exibirMensagemStatus(mensagem || 'OBJETO ATUALIZADO COM SUCESSO.');
    },
    [
      exibirMensagemStatus,
      fecharModalEdicao,
      podeVerDadosSensiveis,
      recarregarAlegacoesAdmin,
    ]
  );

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
      exibirDadosSensiveis: podeVerDadosSensiveis,
    };

    setExportandoFormato(formato);
    try {
      switch (formato) {
        case 'pdf': {
          const { gerarPdfItensComFotos } = await import('./utils/exportRelatorios');
          const blob = await gerarPdfItensComFotos(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.pdf`);
          exibirMensagemStatus('Relatório PDF exportado');
          break;
        }
        case 'png': {
          const { gerarImagemItens } = await import('./utils/exportRelatorios');
          const blob = await gerarImagemItens(itensFiltrados, 'png', contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.png`);
          exibirMensagemStatus('Imagem PNG exportada');
          break;
        }
        case 'jpg': {
          const { gerarImagemItens } = await import('./utils/exportRelatorios');
          const blob = await gerarImagemItens(itensFiltrados, 'jpg', contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.jpg`);
          exibirMensagemStatus('Imagem JPG exportada');
          break;
        }
        case 'xlsx': {
          const { gerarPlanilhaExcelItens } = await import('./utils/exportExcel');
          const blob = await gerarPlanilhaExcelItens(itensFiltrados, {
            exibirDadosSensiveis: podeVerDadosSensiveis,
          });
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.xlsx`);
          exibirMensagemStatus('Planilha Excel exportada');
          break;
        }
        case 'csv': {
          const conteudoCsv = gerarCsvItens(itensFiltrados, {
            exibirDadosSensiveis: podeVerDadosSensiveis,
          });
          const blob = new Blob([conteudoCsv], {
            type: 'text/csv;charset=utf-8;',
          });
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.csv`);
          exibirMensagemStatus('Tabela CSV exportada');
          break;
        }
        case 'json': {
          const { gerarJsonItens } = await import('./utils/exportRelatorios');
          const blob = gerarJsonItens(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.json`);
          exibirMensagemStatus('Backup JSON exportado');
          break;
        }
        case 'html': {
          const { gerarHtmlRelatorioItens } = await import('./utils/exportRelatorios');
          const blob = gerarHtmlRelatorioItens(itensFiltrados, contexto);
          baixarArquivoBlob(blob, `sigap-objetos-${dataBase}.html`);
          exibirMensagemStatus('Relatório HTML exportado');
          break;
        }
      }
      void registrarAuditoriaExportacaoApi(formato, itensFiltrados.length);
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

  const abrirSecaoLegal = useCallback(
    (aba: 'sobre' | 'privacidade' | 'termos' | 'titular') => {
      setAbaAtiva(aba);
      atualizarUrlParaAba(aba);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [atualizarUrlParaAba]
  );

  const voltarParaInicio = useCallback(() => {
    setAbaAtiva('objetos');
    atualizarUrlParaAba('objetos');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [atualizarUrlParaAba]);

  const abrirMinhaConta = useCallback(() => {
    setAbaAtiva('conta');
    atualizarUrlParaAba('conta');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [atualizarUrlParaAba]);

  const tituloAbaAtual =
    abaAtiva === 'acervo'
      ? 'Acervo Público'
      : abaAtiva === 'admin'
        ? 'Painel administrativo'
        : abaAtiva === 'conta'
          ? 'Minha conta'
          : abaAtiva === 'sobre'
            ? 'Sobre o SIGAP'
            : abaAtiva === 'privacidade'
              ? 'Política de Privacidade'
              : abaAtiva === 'termos'
                ? 'Termos de Uso'
                : abaAtiva === 'titular'
                  ? 'Canal do Titular (LGPD)'
                  : 'Gestão de Achados & Perdidos';

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (abaAtiva === 'acervo') {
      document.title = 'SIGAP – Acervo de Achados & Perdidos | IFRN';
    } else if (abaAtiva === 'privacidade') {
      document.title = 'Política de Privacidade — SIGAP | IFRN';
    } else if (abaAtiva === 'termos') {
      document.title = 'Termos de Uso — SIGAP | IFRN';
    } else if (abaAtiva === 'titular') {
      document.title = 'Canal do Titular (LGPD) — SIGAP | IFRN';
    } else if (abaAtiva === 'conta') {
      document.title = 'Minha conta — SIGAP | IFRN';
    } else {
      document.title = 'SIGAP — Sistema de Gestão de Achados & Perdidos | IFRN';
    }
  }, [abaAtiva]);

  const exibirBreadcrumb =
    !temLinkRedefinicao &&
    !authCarregando &&
    (Boolean(usuario) ||
      abaAtiva === 'acervo' ||
      abaAtiva === 'sobre' ||
      abaAtiva === 'privacidade' ||
      abaAtiva === 'termos' ||
      abaAtiva === 'titular');

  const exibirCabecalhoInstitucional = !temLinkRedefinicao && !authCarregando;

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
        {exibirCabecalhoInstitucional && (
          <Cabecalho
            tema={tema}
            menuAberto={menuAberto}
            aoAlternarMenuMobile={() => setMenuAberto((prev) => !prev)}
            btnMenuMobileRef={btnMenuMobileRef}
            exibirNotificacoesAdmin={podeVerDadosSensiveis}
            totalAlegacoesPendentes={totalAlegacoesPendentes}
            totalItensMais60Dias={itensMaisDe60Dias.length}
            painelNotificacoesAberto={notificacoesAberto}
            aoAbrirNotificacoes={() => {
              setNotificacoesAberto(true);
              void recarregarAlegacoesAdmin(true);
            }}
            btnNotificacoesRef={btnNotificacoesRef}
          />
        )}

        {exibirBreadcrumb && (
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
                <li key={abaAtiva} aria-current="page" className="suap-breadcrumb-atual">
                  {tituloAbaAtual}
                </li>
              </ol>
            </div>
          </nav>
        )}

      {temLinkRedefinicao ? (
        <Suspense
          fallback={
            <main className="login-conteudo">
              <div className="login-cartao login-cartao-centralizado">
                <IndicadorCarregamento mensagem="Carregando redefinição de senha..." />
              </div>
            </main>
          }
        >
          <TelaRedefinirSenha
            resetToken={resetToken}
            aoConcluir={concluirRedefinicao}
            tema={tema}
          />
        </Suspense>
      ) : authCarregando ? (
        <main className="login-conteudo">
          <div className="login-cartao login-cartao-centralizado">
            <IndicadorCarregamento mensagem="Carregando sessão..." />
          </div>
        </main>
      ) : abaAtiva === 'acervo' ? (
        <div key="visao-acervo" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando acervo público..." />
              </main>
            }
          >
            <AcervoPublico
              autenticado={Boolean(usuario)}
              aoVoltarSistema={voltarParaInicio}
              aoAmpliarFoto={aoAmpliarFoto}
            />
          </Suspense>
        </div>
      ) : abaAtiva === 'privacidade' ? (
        <div key="visao-privacidade" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando Política de Privacidade..." />
              </main>
            }
          >
            <PoliticaPrivacidade
              usuario={usuario}
              aoVoltar={voltarParaInicio}
              aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
              aoAbrirTermos={() => abrirSecaoLegal('termos')}
              aoAbrirTitular={() => abrirSecaoLegal('titular')}
              aoAbrirConta={usuario ? abrirMinhaConta : undefined}
            />
          </Suspense>
        </div>
      ) : abaAtiva === 'termos' ? (
        <div key="visao-termos" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando Termos de Uso..." />
              </main>
            }
          >
            <TermosUso
              usuario={usuario}
              aoVoltar={voltarParaInicio}
              aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
              aoAbrirTermos={() => abrirSecaoLegal('termos')}
              aoAbrirTitular={() => abrirSecaoLegal('titular')}
              aoAbrirConta={usuario ? abrirMinhaConta : undefined}
            />
          </Suspense>
        </div>
      ) : abaAtiva === 'titular' ? (
        <div key="visao-titular" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando Canal do Titular (LGPD)..." />
              </main>
            }
          >
            <CanalTitularDados
              usuario={usuario}
              aoVoltar={voltarParaInicio}
              aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
              aoAbrirTermos={() => abrirSecaoLegal('termos')}
              aoAbrirTitular={() => abrirSecaoLegal('titular')}
              aoAbrirConta={usuario ? abrirMinhaConta : undefined}
            />
          </Suspense>
        </div>
      ) : !usuario ? (
        abaAtiva === 'sobre' ? (
          <div key="visao-sobre-publico" className="sigap-visao-transicao">
            <Suspense
              fallback={
                <main className="conteudo-secao">
                  <IndicadorCarregamento mensagem="Carregando informações do SIGAP..." />
                </main>
              }
            >
              <SobreSigap
                aoVoltarLogin={voltarParaInicio}
                aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
              />
            </Suspense>
          </div>
        ) : (
          <div key="visao-login" className="sigap-visao-transicao">
            <TelaLogin
              aoAutenticar={aoAutenticar}
              mensagemBloqueio={mensagemBloqueio}
              tema={tema}
              aoAbrirAcervo={() => {
                setAbaAtiva('acervo');
                atualizarUrlParaAba('acervo');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aoAbrirSobre={() => abrirSecaoLegal('sobre')}
              aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
              aoAbrirTermos={() => abrirSecaoLegal('termos')}
              aoAbrirTitular={() => abrirSecaoLegal('titular')}
            />
          </div>
        )
      ) : abaAtiva === 'sobre' ? (
        <div key="visao-sobre" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando informações do SIGAP..." />
              </main>
            }
          >
            <SobreSigap
              aoAbrirTutorial={() => setTutorialAberto(true)}
              aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
            />
          </Suspense>
        </div>
      ) : abaAtiva === 'admin' &&
        (usuario.perfil === 'superadmin' || usuario.perfil === 'admin') ? (
        <div key="visao-admin" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando painel administrativo..." />
              </main>
            }
          >
            <PainelAdmin
              usuarioAtual={usuario}
              itens={itens}
              aoAtualizarItem={(atualizado) =>
                setItens((prev) =>
                  prev.map((it) => (it.id === atualizado.id ? atualizado : it))
                )
              }
              aoSolicitarEdicaoItem={aoSolicitarEdicao}
              aoNotificar={exibirMensagemStatus}
              abaInicial={adminAbaSolicitada.aba}
              solicitarAbaTick={adminAbaSolicitada.tick}
              itemInstagramInicialId={itemInstagramInicialId}
              aoLimparItemInstagramInicial={() => setItemInstagramInicialId(null)}
            />
          </Suspense>
        </div>
      ) : abaAtiva === 'conta' ? (
        <div key="visao-conta" className="sigap-visao-transicao">
          <Suspense
            fallback={
              <main className="conteudo-secao">
                <IndicadorCarregamento mensagem="Carregando Minha conta..." />
              </main>
            }
          >
            <MinhaConta
              usuario={usuario}
              aoNotificar={exibirMensagemStatus}
              aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
              aoAbrirTermos={() => abrirSecaoLegal('termos')}
              aoAbrirTitular={() => abrirSecaoLegal('titular')}
              aoExcluirConta={aoConcluirExclusaoConta}
            />
          </Suspense>
        </div>
      ) : (
        <div key="visao-objetos" className="sigap-visao-transicao">
          <section className="objetos-hero-faixa" aria-labelledby="titulo-workspace-objetos">
            <GrafismoPlantaFerroviaria className="grafismo-planta-hero" />
            <div className="objetos-hero-interno">
              <div className="objetos-hero-identidade">
                <p className="objetos-hero-kicker">
                  <span className="objetos-hero-kicker-local">
                    <MapPin size={13} aria-hidden="true" />
                    <span>
                      {SETORES_SIGLA} · {SALA_ENTREGA}
                    </span>
                  </span>
                  <span className="objetos-hero-conceito">Entre Trilhos e Memórias</span>
                </p>
                <h1 id="titulo-workspace-objetos" className="objetos-hero-titulo">
                  Gestão de Achados &amp; Perdidos
                </h1>
                <p className="objetos-hero-subtitulo">
                  <UserCheck size={14} aria-hidden="true" />
                  <span>
                    Sessão ativa: <strong>{usuario.nome}</strong> · {rotuloFuncaoUsuario(usuario)}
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
              servidorPadrao={
                usuario.nome || usuario.identificadorLogin || usuario.email
              }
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
              <div className="barra-ferramentas-filtros">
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
              </div>

              <div className="barra-exportacao">
                <MenuExportacao
                  totalItens={itensFiltrados.length}
                  exportandoFormato={exportandoFormato}
                  aoExportar={aoExportarFormato}
                />
              </div>
            </div>

            {erroCarregamentoItens && itens.length > 0 && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroCarregamentoItens}</span>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => void recarregarCatalogo()}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Atualizar</span>
                </button>
              </div>
            )}

            {carregandoItens && itens.length === 0 ? (
              <div className="lista-vazia">
                <IndicadorCarregamento mensagem="Carregando objetos registrados..." />
              </div>
            ) : erroCarregamentoItens && itens.length === 0 ? (
              <div className="lista-vazia">
                <div className="alerta-erro" role="alert">
                  <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                  <span>{erroCarregamentoItens}</span>
                </div>
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => void recarregarCatalogo()}
                >
                  <RotateCcw size={15} aria-hidden="true" />
                  <span>Tentar novamente</span>
                </button>
              </div>
            ) : itensFiltrados.length === 0 ? (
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
              <>
                <div className="grade-etiquetas" data-testid="grade-etiquetas">
                  {itensVisiveis.map((item) => {
                    const podeEditarItem = podeEditarItemUsuario(usuario, item);
                    const podeExcluirItem = podeEditarItem;
                    return (
                      <EtiquetaObjeto
                        key={item.id}
                        item={item}
                        podeVerDadosSensiveis={podeVerDadosSensiveis}
                        podeEditar={podeEditarItem}
                        podeExcluir={podeExcluirItem}
                        podeAbrirInstagram={podeVerDadosSensiveis}
                        aoSolicitarDevolucao={aoSolicitarDevolucao}
                        aoSolicitarEdicao={aoSolicitarEdicao}
                        aoSolicitarExclusao={aoSolicitarExclusao}
                        aoAbrirCentralInstagram={(it) => aoAbrirCentralInstagram(it)}
                        aoAmpliarFoto={aoAmpliarFoto}
                      />
                    );
                  })}
                </div>
                {itensFiltrados.length > itensVisiveis.length && (
                  <div className="lista-acoes-rodape">
                    <button
                      type="button"
                      className="btn-secundario"
                      onClick={() =>
                        setLimiteExibicao((prev) => prev + PASSO_EXIBICAO)
                      }
                    >
                      Mostrar mais objetos (
                      {itensFiltrados.length - itensVisiveis.length} restantes)
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
          </main>
        </div>
      )}

      <Rodape
        tema={tema}
        aoAbrirSobre={() => abrirSecaoLegal('sobre')}
        aoAbrirTutorial={usuario ? () => setTutorialAberto(true) : undefined}
        aoAbrirAtualizacoes={() => setAtualizacoesAberto(true)}
        aoAbrirPrivacidade={() => abrirSecaoLegal('privacidade')}
        aoAbrirTermos={() => abrirSecaoLegal('termos')}
        aoAbrirTitular={() => abrirSecaoLegal('titular')}
      />
      </div>

      {itemParaDevolver && (
        <Suspense fallback={null}>
          <ModalDevolucao
            item={itemParaDevolver}
            aoFechar={fecharModalDevolucao}
            aoConfirmar={aoConfirmarDevolucao}
          />
        </Suspense>
      )}

      {usuario && itemParaEditar && (
        <Suspense fallback={null}>
          <ModalEditarObjeto
            item={itemParaEditar}
            usuario={usuario}
            podeVerDadosSensiveis={podeVerDadosSensiveis}
            aoFechar={fecharModalEdicao}
            aoAtualizarItem={aoAtualizarItemEditado}
            aoRecarregarCatalogo={recarregarCatalogo}
          />
        </Suspense>
      )}

      {itemParaExcluir && (
        <Suspense fallback={null}>
          <ModalExcluirObjeto
            item={itemParaExcluir}
            aoFechar={fecharModalExclusao}
            aoConfirmar={aoConfirmarExclusao}
          />
        </Suspense>
      )}

      {usuario && podeVerDadosSensiveis && notificacoesAberto && (
        <Suspense fallback={null}>
          <NotificacoesAdmin
            aberto={notificacoesAberto}
            aoFechar={() => {
              setNotificacoesAberto(false);
              window.setTimeout(() => {
                btnNotificacoesRef.current?.focus();
              }, 0);
            }}
            alegacoes={alegacoesAdmin}
            carregandoAlegacoes={carregandoAlegacoes}
            erroAlegacoes={erroAlegacoesAdmin}
            aoRecarregarAlegacoes={() => recarregarAlegacoesAdmin(false)}
            itensMaisDe60Dias={itensMaisDe60Dias}
            usuarioSessao={usuario}
            aoAtualizarAposAcao={({ alegacoes, itemDevolvido }) => {
              setAlegacoesAdmin(alegacoes);
              if (itemDevolvido) {
                setItens((prev) =>
                  prev.map((it) =>
                    it.id === itemDevolvido.id ? itemDevolvido : it
                  )
                );
              }
            }}
            aoNotificar={exibirMensagemStatus}
          />
        </Suspense>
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
              ref={lightboxRef}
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
                  decoding="async"
                  className="lightbox-imagem"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </div>,
          document.body
        )}

      {usuario && !temLinkRedefinicao && !entradaVisivel && tutorialAberto && (
        <Suspense fallback={null}>
          <TutorialSigap usuario={usuario} aoConcluir={concluirTutorial} />
        </Suspense>
      )}

      {!temLinkRedefinicao &&
        !authCarregando &&
        !entradaVisivel &&
        !tutorialAberto &&
        atualizacoesAberto && (
          <Suspense fallback={null}>
            <TelaAtualizacoes aoConcluir={concluirAtualizacoes} />
          </Suspense>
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
          <SinalFerroviarioSucesso tamanho={19} variante="clara" />
          <span>{mensagemStatus}</span>
        </div>
      )}

      <OfflineIndicator />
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
