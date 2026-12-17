import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  ImageOff,
  Pencil,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import {
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { TIPOS_SOLICITACAO_LGPD } from '../config/privacidade';
import {
  alternarAtivoUsuarioApi,
  arquivarUsuarioApi,
  atualizarSolicitacaoLgpdApi,
  atualizarValidadeBolsistaApi,
  cadastrarUsuarioAdminApi,
  listarSolicitacoesLgpdApi,
  listarUsuariosApi,
} from '../services/sigapRepo';
import type {
  ItemAchado,
  SolicitacaoLgpd,
  StatusSolicitacaoLgpd,
  UsuarioSessao,
  UsuarioSistema,
} from '../types/sigap';
import {
  adicionarDiasISO,
  formatarCpf,
  formatarDataBR,
  listarItensSemFotoValida,
  obterDataHojeISO,
  obterIdentificadorUsuario,
  obterStatusVisualBolsista,
  parseDataLocalISO,
  podeCriarPerfil,
  podeGerenciarUsuario,
  rotuloPerfil,
  validarCpf,
  validarMatricula,
} from '../utils/sigapLogic';
import { IlustracaoVazia3D, IndicadorCarregamento } from './Ilustracoes3D';

const PostsInstagramAdmin = lazy(() =>
  import('./PostsInstagramAdmin').then((m) => ({
    default: m.PostsInstagramAdmin,
  }))
);

type AbaPainelAdmin = 'usuarios' | 'instagram' | 'lgpd';

interface PainelAdminProps {
  usuarioAtual: UsuarioSessao;
  itens: ItemAchado[];
  aoAtualizarItem: (item: ItemAchado) => void;
  aoSolicitarEdicaoItem?: (item: ItemAchado, origem: HTMLButtonElement) => void;
  aoNotificar: (msg: string) => void;
  abaInicial?: AbaPainelAdmin;
  solicitarAbaTick?: number;
  itemInstagramInicialId?: string | null;
  aoLimparItemInstagramInicial?: () => void;
}

type FiltroPerfilAdmin = 'todos' | 'admin' | 'bolsista';

interface ConfirmacaoAcaoAdmin {
  tipo: 'remover' | 'desativar';
  usuario: UsuarioSistema;
}

function obterIniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return 'SG';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}

function descreverValidadeDetalhe(diasRestantes: number | null, ativo: boolean): string {
  if (!ativo) return 'Acesso suspenso manualmente';
  if (diasRestantes === null) return 'Sem data válida';
  if (diasRestantes < 0) {
    const atraso = Math.abs(diasRestantes);
    return `Vencido há ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`;
  }
  if (diasRestantes === 0) return 'Vence hoje';
  return `Restam ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`;
}

/**
 * Painel administrativo exclusivo para "superadmin" e "admin".
 */
export function PainelAdmin({
  usuarioAtual,
  itens,
  aoAtualizarItem,
  aoSolicitarEdicaoItem,
  aoNotificar,
  abaInicial = 'usuarios',
  solicitarAbaTick = 0,
  itemInstagramInicialId = null,
  aoLimparItemInstagramInicial,
}: PainelAdminProps) {
  const temPermissao =
    usuarioAtual.perfil === 'superadmin' || usuarioAtual.perfil === 'admin';

  const [usuarios, setUsuarios] = useState<UsuarioSistema[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [buscaUsuario, setBuscaUsuario] = useState('');
  const [filtroPerfil, setFiltroPerfil] = useState<FiltroPerfilAdmin>('todos');

  // Modal de cadastro (admin ou bolsista)
  const [tipoCadastro, setTipoCadastro] = useState<'admin' | 'bolsista' | null>(null);
  const [nomeNovo, setNomeNovo] = useState('');
  const [matriculaNovo, setMatriculaNovo] = useState('');
  const [cpfNovo, setCpfNovo] = useState('');
  const [validadeNovo, setValidadeNovo] = useState(() => adicionarDiasISO(90));
  const [senhaInicial, setSenhaInicial] = useState('');
  const [mostrarSenhaInicial, setMostrarSenhaInicial] = useState(false);
  const [erroForm, setErroForm] = useState<string | null>(null);
  const [erroLista, setErroLista] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const salvandoRef = useRef(false);

  // Edição da validade de bolsista
  const [bolsistaEditando, setBolsistaEditando] = useState<UsuarioSistema | null>(null);
  const [novaValidade, setNovaValidade] = useState('');
  const [erroEdicao, setErroEdicao] = useState<string | null>(null);

  // Modal de confirmação para ações críticas (desativar ou remover)
  const [confirmacao, setConfirmacao] = useState<ConfirmacaoAcaoAdmin | null>(null);
  const modalCadastroRef = useRef<HTMLDivElement | null>(null);
  const inputNomeCadastroRef = useRef<HTMLInputElement | null>(null);
  const modalValidadeRef = useRef<HTMLDivElement | null>(null);
  const inputValidadeEditRef = useRef<HTMLInputElement | null>(null);
  const modalConfirmacaoRef = useRef<HTMLDivElement | null>(null);
  const btnCancelarConfirmacaoRef = useRef<HTMLButtonElement | null>(null);

  const [abaPainel, setAbaPainel] = useState<AbaPainelAdmin>(abaInicial);
  const [solicitacoesLgpd, setSolicitacoesLgpd] = useState<SolicitacaoLgpd[]>([]);
  const [carregandoLgpd, setCarregandoLgpd] = useState(false);
  const [erroLgpd, setErroLgpd] = useState<string | null>(null);
  const [atualizandoLgpdId, setAtualizandoLgpdId] = useState<string | null>(null);

  useEffect(() => {
    if (solicitarAbaTick > 0) {
      setAbaPainel(abaInicial);
    }
  }, [abaInicial, solicitarAbaTick]);

  const atorRbac = useMemo(
    () => ({ email: usuarioAtual.email, perfil: usuarioAtual.perfil }),
    [usuarioAtual.email, usuarioAtual.perfil]
  );

  useEffect(() => {
    if (!temPermissao) {
      setCarregando(false);
      return;
    }

    let ativo = true;
    setCarregando(true);
    setErroLista(null);
    setCarregandoLgpd(true);
    setErroLgpd(null);

    void Promise.allSettled([
      listarUsuariosApi(),
      listarSolicitacoesLgpdApi(),
    ]).then(([resUsuarios, resLgpd]) => {
      if (!ativo) return;

      if (resUsuarios.status === 'fulfilled') {
        setUsuarios(resUsuarios.value);
        setErroLista(null);
      } else {
        const msg =
          resUsuarios.reason instanceof Error
            ? resUsuarios.reason.message
            : 'Não foi possível carregar os usuários.';
        setErroLista(msg);
        aoNotificar(msg);
      }
      setCarregando(false);

      if (resLgpd.status === 'fulfilled') {
        setSolicitacoesLgpd(resLgpd.value);
        setErroLgpd(null);
      } else {
        setErroLgpd(
          resLgpd.reason instanceof Error
            ? resLgpd.reason.message
            : 'Não foi possível carregar os pedidos LGPD.'
        );
      }
      setCarregandoLgpd(false);
    });

    return () => {
      ativo = false;
    };
  }, [temPermissao, aoNotificar]);

  const algumModalAberto = Boolean(tipoCadastro || bolsistaEditando || confirmacao);

  useFocusTrap({
    ativo: Boolean(tipoCadastro),
    containerRef: modalCadastroRef,
    aoFechar: () => setTipoCadastro(null),
    podeFechar: !salvando,
    focoInicialRef: inputNomeCadastroRef,
    focoChave: tipoCadastro,
  });

  useFocusTrap({
    ativo: Boolean(bolsistaEditando),
    containerRef: modalValidadeRef,
    aoFechar: () => setBolsistaEditando(null),
    podeFechar: !salvando,
    focoInicialRef: inputValidadeEditRef,
  });

  useFocusTrap({
    ativo: Boolean(confirmacao),
    containerRef: modalConfirmacaoRef,
    aoFechar: () => setConfirmacao(null),
    podeFechar: !salvando,
    focoInicialRef: btnCancelarConfirmacaoRef,
  });

  if (!temPermissao) {
    return (
      <main className="conteudo-secao">
        <div className="alerta-erro" role="alert">
          Acesso restrito a administradores.
        </div>
      </main>
    );
  }

  function aplicarUsuarioAtualizado(atualizado: UsuarioSistema) {
    setErroLista(null);
    setUsuarios((prev) => {
      const existe = prev.some((u) => u.id === atualizado.id);
      const proxima = existe
        ? prev.map((u) => (u.id === atualizado.id ? atualizado : u))
        : [...prev, atualizado];
      return proxima.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    });
  }

  async function tentarRecarregarLista() {
    setCarregando(true);
    setErroLista(null);
    try {
      const lista = await listarUsuariosApi();
      setUsuarios(lista);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os usuários.';
      setErroLista(msg);
      aoNotificar(msg);
    } finally {
      setCarregando(false);
    }
  }

  function abrirCadastro(tipo: 'admin' | 'bolsista') {
    if (!podeCriarPerfil(usuarioAtual.perfil, tipo)) {
      aoNotificar('Apenas o administrador geral pode cadastrar novos administradores.');
      return;
    }
    setTipoCadastro(tipo);
    setNomeNovo('');
    setMatriculaNovo('');
    setCpfNovo('');
    setValidadeNovo(adicionarDiasISO(90));
    setSenhaInicial('');
    setMostrarSenhaInicial(false);
    setErroForm(null);
  }

  async function aoSalvarCadastro(evento: FormEvent) {
    evento.preventDefault();
    if (!tipoCadastro || salvandoRef.current) return;
    setErroForm(null);

    if (!nomeNovo.trim()) {
      setErroForm('Informe o nome completo do usuário.');
      return;
    }

    if (tipoCadastro === 'admin') {
      const matCheck = validarMatricula(matriculaNovo);
      if (!matCheck.valido) {
        setErroForm(
          matCheck.erro ||
            'Informe a matrícula de servidor (5 a 15 dígitos numéricos).'
        );
        return;
      }
      salvandoRef.current = true;
      setSalvando(true);
      try {
        const res = await cadastrarUsuarioAdminApi({
          nome: nomeNovo,
          matricula: matCheck.matriculaLimpa,
          perfil: 'admin',
          acessoValidoAte: null,
          senha: senhaInicial || undefined,
        });
        aplicarUsuarioAtualizado(res.usuario);
        aoNotificar('Administrador cadastrado com sucesso');
        setTipoCadastro(null);
      } catch (err) {
        setErroForm(
          err instanceof Error
            ? err.message
            : 'Não foi possível cadastrar o administrador.'
        );
      } finally {
        salvandoRef.current = false;
        setSalvando(false);
      }
      return;
    }

    const cpfCheck = validarCpf(cpfNovo);
    if (!cpfCheck.valido) {
      setErroForm(cpfCheck.erro || 'Informe um CPF válido com 11 dígitos.');
      return;
    }

    if (!validadeNovo || !parseDataLocalISO(validadeNovo)) {
      setErroForm('Informe uma data válida em "Acesso válido até" para o bolsista.');
      return;
    }
    if (validadeNovo < obterDataHojeISO()) {
      setErroForm('A data de validade do bolsista não pode ser anterior a hoje.');
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);
    try {
      const res = await cadastrarUsuarioAdminApi({
        nome: nomeNovo,
        cpf: cpfCheck.cpfFormatado,
        perfil: 'bolsista',
        acessoValidoAte: validadeNovo,
        senha: senhaInicial || undefined,
      });
      aplicarUsuarioAtualizado(res.usuario);
      aoNotificar('Bolsista cadastrado com sucesso');
      setTipoCadastro(null);
    } catch (err) {
      setErroForm(
        err instanceof Error ? err.message : 'Não foi possível cadastrar o bolsista.'
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  function abrirEdicaoValidade(u: UsuarioSistema) {
    setBolsistaEditando(u);
    setNovaValidade(u.acessoValidoAte || adicionarDiasISO(30));
    setErroEdicao(null);
  }

  async function aoSalvarValidade(evento: FormEvent) {
    evento.preventDefault();
    if (!bolsistaEditando || salvandoRef.current) return;
    setErroEdicao(null);

    if (!novaValidade || !parseDataLocalISO(novaValidade)) {
      setErroEdicao('Informe uma data de validade válida.');
      return;
    }
    if (novaValidade < obterDataHojeISO()) {
      setErroEdicao('A data de validade do bolsista não pode ser anterior a hoje.');
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);

    try {
      const atualizado = await atualizarValidadeBolsistaApi(
        bolsistaEditando.id,
        novaValidade,
        Boolean(bolsistaEditando.pendenteAprovacao)
      );
      aplicarUsuarioAtualizado(atualizado);
      setBolsistaEditando(null);
      aoNotificar('Data de validade atualizada');
    } catch (err) {
      setErroEdicao(
        err instanceof Error ? err.message : 'Falha ao atualizar validade.'
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  async function aoAlternarAtivo(u: UsuarioSistema) {
    if (salvandoRef.current) return;
    if (u.ativo) {
      setConfirmacao({ tipo: 'desativar', usuario: u });
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);
    try {
      const atualizado = await alternarAtivoUsuarioApi(u.id, true);
      aplicarUsuarioAtualizado(atualizado);
      aoNotificar('Acesso reativado');
    } catch (err) {
      aoNotificar(err instanceof Error ? err.message : 'Operação não permitida.');
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  function solicitarRemocao(u: UsuarioSistema) {
    if (salvandoRef.current) return;
    setConfirmacao({ tipo: 'remover', usuario: u });
  }

  async function aoConfirmarAcaoCritica() {
    if (!confirmacao || salvandoRef.current) return;
    salvandoRef.current = true;
    setSalvando(true);

    try {
      if (confirmacao.tipo === 'remover') {
        const removidoId = confirmacao.usuario.id;
        await arquivarUsuarioApi(removidoId);
        setUsuarios((prev) => prev.filter((u) => u.id !== removidoId));
        aoNotificar('Usuário removido');
      } else {
        const atualizado = await alternarAtivoUsuarioApi(confirmacao.usuario.id, false);
        aplicarUsuarioAtualizado(atualizado);
        aoNotificar('Acesso desativado');
      }
    } catch (err) {
      aoNotificar(
        err instanceof Error ? err.message : 'Não foi possível concluir a operação.'
      );
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
      setConfirmacao(null);
    }
  }

  const resumo = useMemo(() => {
    let totalAdmins = 0;
    let bolsistasAtivos = 0;
    let expirados = 0;
    let perto = 0;

    for (const u of usuarios) {
      if (u.perfil === 'superadmin' || u.perfil === 'admin') {
        totalAdmins += 1;
        continue;
      }
      if (u.perfil === 'bolsista') {
        const st = obterStatusVisualBolsista(u.acessoValidoAte, u.ativo);
        if (st.status === 'ativo') bolsistasAtivos += 1;
        if (st.status === 'expirado') expirados += 1;
        if (st.status === 'perto_expirar') perto += 1;
      }
    }

    return {
      total: usuarios.length,
      totalAdmins,
      bolsistasAtivos,
      expirados,
      perto,
      alertas: expirados + perto,
    };
  }, [usuarios]);

  const usuariosFiltrados = useMemo(() => {
    const termo = buscaUsuario.trim().toLowerCase();
    return usuarios.filter((u) => {
      if (
        filtroPerfil === 'admin' &&
        u.perfil !== 'admin' &&
        u.perfil !== 'superadmin'
      ) {
        return false;
      }
      if (filtroPerfil === 'bolsista' && u.perfil !== 'bolsista') {
        return false;
      }
      if (!termo) return true;
      return `${u.nome} ${u.funcao || ''} ${obterIdentificadorUsuario(u)} ${u.email} ${u.matricula || ''} ${u.cpf || ''} ${rotuloPerfil(u.perfil)}`
        .toLowerCase()
        .includes(termo);
    });
  }, [usuarios, buscaUsuario, filtroPerfil]);

  const pendentesLgpd = useMemo(
    () => solicitacoesLgpd.filter((s) => s.status !== 'atendida').length,
    [solicitacoesLgpd]
  );

  const itensSemFoto = useMemo(() => listarItensSemFotoValida(itens), [itens]);

  async function aoAtualizarStatusLgpd(
    solicitacao: SolicitacaoLgpd,
    novoStatus: StatusSolicitacaoLgpd
  ) {
    if (atualizandoLgpdId) return;
    setAtualizandoLgpdId(solicitacao.id);
    try {
      const atualizada = await atualizarSolicitacaoLgpdApi(
        solicitacao.id,
        novoStatus
      );
      setSolicitacoesLgpd((prev) =>
        prev.map((item) => (item.id === atualizada.id ? atualizada : item))
      );
      aoNotificar(`Pedido ${atualizada.protocolo} atualizado.`);
    } catch (err) {
      aoNotificar(
        err instanceof Error
          ? err.message
          : 'Não foi possível atualizar o pedido LGPD.'
      );
    } finally {
      setAtualizandoLgpdId(null);
    }
  }

  return (
    <main className="conteudo-secao" aria-labelledby="titulo-painel-admin">
      <div className="secao-cabecalho admin-cabecalho-refinado">
        <div className="admin-cabecalho-titulo-grupo">
          <h1 id="titulo-painel-admin" className="lista-titulo">
            Painel administrativo
          </h1>
          <p className="secao-subtitulo">
            Gerencie administradores, bolsistas, estúdio de publicações e pedidos de titulares de dados (LGPD).
          </p>
        </div>

        <div className="admin-acoes-topo">
          <div
            className="filtro-segmentado admin-nav-abas"
            role="tablist"
            aria-label="Áreas do painel administrativo"
          >
            <button
              type="button"
              role="tab"
              aria-selected={abaPainel === 'usuarios'}
              className={`filtro-seg-btn admin-nav-aba-btn ${
                abaPainel === 'usuarios' ? 'filtro-seg-ativo admin-nav-aba-ativa' : ''
              }`}
              onClick={() => setAbaPainel('usuarios')}
            >
              <Users size={15} aria-hidden="true" />
              <span>Usuários e bolsistas</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={abaPainel === 'instagram'}
              className={`filtro-seg-btn admin-nav-aba-btn ${
                abaPainel === 'instagram' ? 'filtro-seg-ativo admin-nav-aba-ativa' : ''
              }`}
              onClick={() => setAbaPainel('instagram')}
              data-testid="tab-admin-instagram"
            >
              <ImageIcon size={15} aria-hidden="true" />
              <span>Posts do Instagram</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={abaPainel === 'lgpd'}
              className={`filtro-seg-btn admin-nav-aba-btn ${
                abaPainel === 'lgpd' ? 'filtro-seg-ativo admin-nav-aba-ativa' : ''
              }`}
              onClick={() => setAbaPainel('lgpd')}
              data-testid="tab-admin-lgpd"
            >
              <FileText size={15} aria-hidden="true" />
              <span>Pedidos LGPD{pendentesLgpd > 0 ? ` (${pendentesLgpd})` : ''}</span>
            </button>
          </div>

          {abaPainel === 'usuarios' && (
            <div className="admin-nav-acoes-usuarios">
              {podeCriarPerfil(usuarioAtual.perfil, 'admin') && (
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => abrirCadastro('admin')}
                >
                  <ShieldCheck size={16} aria-hidden="true" />
                  <span>Cadastrar administrador</span>
                </button>
              )}
              <button
                type="button"
                className="btn-primario btn-primario-auto"
                onClick={() => abrirCadastro('bolsista')}
              >
                <UserPlus size={16} aria-hidden="true" />
                <span>Cadastrar bolsista</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {abaPainel === 'instagram' ? (
        <Suspense
          fallback={
            <div className="cartao-tabela lista-vazia">
              <IndicadorCarregamento mensagem="Carregando Central de Posts do Instagram..." />
            </div>
          }
        >
          <PostsInstagramAdmin
            itens={itens}
            itemSelecionadoInicialId={itemInstagramInicialId}
            aoLimparItemInicial={aoLimparItemInstagramInicial}
            aoItemAtualizado={aoAtualizarItem}
            aoNotificar={aoNotificar}
          />
        </Suspense>
      ) : abaPainel === 'lgpd' ? (
        <section
          key="aba-lgpd"
          className="cartao-tabela sigap-aba-conteudo"
          aria-label="Solicitações de titulares de dados (LGPD)"
        >
          {carregandoLgpd ? (
            <div className="lista-vazia">
              <IndicadorCarregamento mensagem="Carregando pedidos de titulares..." />
            </div>
          ) : erroLgpd ? (
            <div className="lista-vazia">
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroLgpd}</span>
              </div>
            </div>
          ) : solicitacoesLgpd.length === 0 ? (
            <div className="lista-vazia">
              <FileText size={32} aria-hidden="true" />
              <h2 className="lista-vazia-titulo">Nenhum pedido LGPD registrado</h2>
              <p>
                As solicitações enviadas pelo Canal do Titular aparecerão aqui para atendimento.
              </p>
            </div>
          ) : (
            <div className="tabela-scroll">
              <table className="tabela-usuarios">
                <thead>
                  <tr>
                    <th>Protocolo</th>
                    <th>Titular</th>
                    <th>Direito / Pedido</th>
                    <th>Status</th>
                    <th>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {solicitacoesLgpd.map((sol) => {
                    const rotuloDireito =
                      TIPOS_SOLICITACAO_LGPD.find((op) => op.valor === sol.tipoDireito)
                        ?.rotulo || sol.tipoDireito;
                    const ocupada = atualizandoLgpdId === sol.id;

                    return (
                      <tr key={sol.id}>
                        <td data-label="Protocolo" className="celula-mono">
                          <div className="validade-celula">
                            <strong>{sol.protocolo}</strong>
                            <span className="validade-sub">
                              {formatarDataBR(sol.criadoEm.slice(0, 10))}
                            </span>
                          </div>
                        </td>
                        <td data-label="Titular">
                          <div className="validade-celula">
                            <span>{sol.nome}</span>
                            <span className="validade-sub celula-mono">
                              {sol.emailContato}
                              {sol.identificadorOpcional
                                ? ` · ${sol.identificadorOpcional}`
                                : ''}
                            </span>
                          </div>
                        </td>
                        <td data-label="Direito / Pedido">
                          <div className="validade-celula">
                            <strong>{rotuloDireito}</strong>
                            <span className="validade-sub">{sol.detalhes}</span>
                          </div>
                        </td>
                        <td data-label="Status">
                          <span
                            className={`tag-status ${
                              sol.status === 'atendida'
                                ? 'tag-status-ativo'
                                : sol.status === 'em_analise'
                                  ? 'tag-status-perto_expirar'
                                  : 'tag-status-inativo'
                            }`}
                          >
                            {sol.status === 'atendida' ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : sol.status === 'em_analise' ? (
                              <Clock size={14} aria-hidden="true" />
                            ) : (
                              <AlertCircle size={14} aria-hidden="true" />
                            )}
                            <span>
                              {sol.status === 'atendida'
                                ? 'Atendida'
                                : sol.status === 'em_analise'
                                  ? 'Em análise'
                                  : 'Pendente'}
                            </span>
                          </span>
                        </td>
                        <td data-label="Ações">
                          <div className="acoes-linha">
                            {sol.status !== 'em_analise' && (
                              <button
                                type="button"
                                className="btn-tabela"
                                disabled={ocupada}
                                onClick={() =>
                                  void aoAtualizarStatusLgpd(sol, 'em_analise')
                                }
                              >
                                Em análise
                              </button>
                            )}
                            {sol.status !== 'atendida' && (
                              <button
                                type="button"
                                className="btn-tabela"
                                disabled={ocupada}
                                onClick={() =>
                                  void aoAtualizarStatusLgpd(sol, 'atendida')
                                }
                              >
                                Marcar atendida
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : (
        <div key="aba-usuarios" className="sigap-aba-conteudo">

      {!carregando && (
        <section className="admin-resumo-grade" aria-label="Resumo de contas cadastradas">
          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Total de usuários</span>
              <strong className="admin-resumo-valor">{resumo.total}</strong>
              <span className="admin-resumo-sub">Contas cadastradas</span>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <Users size={18} />
            </span>
          </article>

          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Administradores</span>
              <strong className="admin-resumo-valor">{resumo.totalAdmins}</strong>
              <span className="admin-resumo-sub">SEAC e COAPAC</span>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <ShieldCheck size={18} />
            </span>
          </article>

          <article className="admin-resumo-cartao">
            <div>
              <span className="admin-resumo-rotulo">Bolsistas regulares</span>
              <strong className="admin-resumo-valor">{resumo.bolsistasAtivos}</strong>
              <span className="admin-resumo-sub">Acesso ativo</span>
            </div>
            <span className="admin-resumo-icone" aria-hidden="true">
              <GraduationCap size={18} />
            </span>
          </article>

          <article
            className={`admin-resumo-cartao ${
              resumo.expirados > 0
                ? 'admin-resumo-cartao-perigo'
                : resumo.perto > 0
                  ? 'admin-resumo-cartao-alerta'
                  : ''
            }`}
          >
            <div>
              <span className="admin-resumo-rotulo">Prazos em atenção</span>
              <strong className="admin-resumo-valor">{resumo.alertas}</strong>
              <span className="admin-resumo-sub">
                {resumo.expirados > 0
                  ? `${resumo.expirados} expirado(s)`
                  : resumo.perto > 0
                    ? 'Próx. do vencimento'
                    : 'Tudo em dia'}
              </span>
            </div>
            <span
              className={`admin-resumo-icone ${
                resumo.expirados > 0
                  ? 'admin-resumo-icone-vermelho'
                  : resumo.perto > 0
                    ? 'admin-resumo-icone-atencao'
                    : ''
              }`}
              aria-hidden="true"
            >
              <Clock size={18} />
            </span>
          </article>
        </section>
      )}

      {(resumo.expirados > 0 || resumo.perto > 0) && (
        <div className="alerta-atencao" role="status">
          <AlertTriangle className="alerta-icone" size={17} aria-hidden="true" />
          <div>
            {resumo.expirados > 0 && (
              <span>
                <strong>{resumo.expirados}</strong>{' '}
                {resumo.expirados === 1
                  ? 'bolsista com acesso expirado'
                  : 'bolsistas com acesso expirado'}
                .{' '}
              </span>
            )}
            {resumo.perto > 0 && (
              <span>
                <strong>{resumo.perto}</strong>{' '}
                {resumo.perto === 1
                  ? 'bolsista perto de expirar'
                  : 'bolsistas perto de expirar'}
                .
              </span>
            )}
          </div>
        </div>
      )}

      {itensSemFoto.length > 0 && (
        <section
          className="admin-pendencias-foto-cartao"
          aria-labelledby="titulo-pendencias-foto-admin"
          data-testid="painel-pendencias-fotografia"
        >
          <div className="admin-pendencias-foto-cabecalho">
            <div className="admin-pendencias-foto-titulo-grupo">
              <span className="admin-pendencias-foto-icone" aria-hidden="true">
                <ImageOff size={18} />
              </span>
              <div>
                <h2 id="titulo-pendencias-foto-admin" className="admin-pendencias-foto-titulo">
                  Pendências de fotografia em registros legados ({itensSemFoto.length})
                </h2>
                <p className="admin-pendencias-foto-subtitulo">
                  Objetos anteriores à regra institucional seguem preservados no acervo sem imagens fictícias. Anexe uma fotografia real para regularizar cada registro.
                </p>
              </div>
            </div>
          </div>

          <ul className="admin-pendencias-foto-lista">
            {itensSemFoto.map((item) => (
              <li key={item.id} className="admin-pendencias-foto-item">
                <div className="admin-pendencias-foto-meta">
                  <span className="modal-item-codigo">{item.codigo}</span>
                  <strong className="admin-pendencias-foto-nome">{item.nome}</strong>
                  <span className="admin-pendencias-foto-detalhe">
                    {item.local === 'Outro' && item.localOutro ? item.localOutro : item.local}
                    {' · '}
                    {formatarDataBR(item.dataAchado)}
                    {' · '}
                    {item.status === 'devolvido' ? 'Devolvido' : 'Aguardando dono'}
                  </span>
                </div>
                {aoSolicitarEdicaoItem && (
                  <button
                    type="button"
                    className="btn-secundario btn-arquivo"
                    onClick={(e) => aoSolicitarEdicaoItem(item, e.currentTarget)}
                    data-testid={`btn-regularizar-foto-${item.codigo}`}
                  >
                    <Pencil size={14} aria-hidden="true" />
                    <span>Adicionar fotografia</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {!carregando && usuarios.length > 0 && (
        <div className="admin-barra-filtro">
          <div className="campo-busca-wrap admin-busca-wrap">
            <Search size={15} className="campo-busca-icone" aria-hidden="true" />
            <input
              type="search"
              className="form-input campo-busca-input"
              value={buscaUsuario}
              onChange={(e) => setBuscaUsuario(e.target.value)}
              placeholder="Buscar por nome, matrícula, CPF ou e-mail..."
              aria-label="Buscar usuário por nome, matrícula, CPF ou e-mail"
            />
          </div>

          <div className="filtro-segmentado" role="group" aria-label="Filtrar por perfil">
            {(
              [
                { id: 'todos', rotulo: 'Todos' },
                { id: 'admin', rotulo: 'Administradores' },
                { id: 'bolsista', rotulo: 'Bolsistas' },
              ] as const
            ).map((opcao) => (
              <button
                key={opcao.id}
                type="button"
                aria-pressed={filtroPerfil === opcao.id}
                className={`filtro-seg-btn ${
                  filtroPerfil === opcao.id ? 'filtro-seg-ativo' : ''
                }`}
                onClick={() => setFiltroPerfil(opcao.id)}
              >
                {opcao.rotulo}
              </button>
            ))}
          </div>

          {(buscaUsuario.trim() !== '' || filtroPerfil !== 'todos') && (
            <button
              type="button"
              className="btn-secundario"
              onClick={() => {
                setBuscaUsuario('');
                setFiltroPerfil('todos');
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Limpar</span>
            </button>
          )}
        </div>
      )}

      <section className="cartao-tabela" aria-label="Lista de usuários">

        {carregando ? (
          <div className="lista-vazia">
            <IndicadorCarregamento mensagem="Carregando usuários..." />
          </div>
        ) : erroLista && usuarios.length === 0 ? (
          <div className="lista-vazia">
            <div className="alerta-erro" role="alert">
              <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
              <span>{erroLista}</span>
            </div>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => void tentarRecarregarLista()}
            >
              Tentar novamente
            </button>
          </div>
        ) : usuarios.length === 0 ? (
          <div className="lista-vazia">
            <IlustracaoVazia3D />
            <h2 className="lista-vazia-titulo">Nenhum usuário cadastrado</h2>
            <p>Cadastre administradores ou bolsistas pelos botões acima.</p>
          </div>
        ) : usuariosFiltrados.length === 0 ? (
          <div className="lista-vazia">
            <IlustracaoVazia3D />
            <h2 className="lista-vazia-titulo">Nenhum usuário encontrado</h2>
            <p>Limpe a busca ou troque o filtro de perfil para ver todas as contas.</p>
            <button
              type="button"
              className="btn-secundario"
              onClick={() => {
                setBuscaUsuario('');
                setFiltroPerfil('todos');
              }}
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span>Limpar filtros</span>
            </button>
          </div>
        ) : (
          <div className="tabela-scroll">
            <table className="tabela-usuarios">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Usuário de acesso</th>
                  <th>Perfil</th>
                  <th>Status</th>
                  <th>Acesso válido até</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u) => {
                  const ehSuper = u.perfil === 'superadmin';
                  const statusBolsista =
                    u.perfil === 'bolsista'
                      ? obterStatusVisualBolsista(u.acessoValidoAte, u.ativo)
                      : null;
                  const podeEditar = podeGerenciarUsuario(atorRbac, u, 'editar');
                  const podeRemover = podeGerenciarUsuario(atorRbac, u, 'remover');
                  const ehProprioUsuario = u.uid
                    ? u.uid === usuarioAtual.uid
                    : u.id === usuarioAtual.uid;
                  const identificadorExibicao =
                    u.perfil === 'admin'
                      ? `Matrícula ${obterIdentificadorUsuario(u)}`
                      : u.perfil === 'bolsista'
                        ? `CPF ${obterIdentificadorUsuario(u)}`
                        : obterIdentificadorUsuario(u);

                  return (
                    <tr
                      key={u.id}
                      className={
                        statusBolsista?.status === 'expirado'
                          ? 'linha-expirada'
                          : statusBolsista?.status === 'perto_expirar'
                            ? 'linha-perto-expirar'
                            : ''
                      }
                    >
                      <td data-label="Nome">
                        <div className="usuario-celula-identidade">
                          <span className="tabela-avatar" aria-hidden="true">
                            {obterIniciais(u.nome)}
                          </span>
                          <div className="usuario-celula-nome-bloco">
                            <div className="usuario-celula-nome-linha">
                              <span className="usuario-celula-nome">{u.nome}</span>
                              {ehProprioUsuario && (
                                <span className="tag-voce">· Você</span>
                              )}
                            </div>
                            {u.funcao && (
                              <span className="usuario-celula-funcao">{u.funcao}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td data-label="Usuário de acesso" className="celula-mono">
                        {identificadorExibicao}
                      </td>
                      <td data-label="Perfil">
                        <span
                          className={`tag-perfil ${
                            ehSuper
                              ? 'tag-perfil-super'
                              : u.perfil === 'admin'
                                ? 'tag-perfil-admin'
                                : 'tag-perfil-bolsista'
                          }`}
                        >
                          {ehSuper ? (
                            <ShieldAlert size={14} aria-hidden="true" />
                          ) : u.perfil === 'admin' ? (
                            <ShieldCheck size={14} aria-hidden="true" />
                          ) : (
                            <GraduationCap size={14} aria-hidden="true" />
                          )}
                          <span>{rotuloPerfil(u.perfil)}</span>
                        </span>
                      </td>
                      <td data-label="Status">
                        {u.perfil === 'bolsista' && statusBolsista ? (
                          <span
                            className={`tag-status tag-status-${statusBolsista.status}`}
                          >
                            {statusBolsista.status === 'ativo' ? (
                              <CheckCircle2 size={14} aria-hidden="true" />
                            ) : statusBolsista.status === 'perto_expirar' ? (
                              <Clock size={14} aria-hidden="true" />
                            ) : (
                              <XCircle size={14} aria-hidden="true" />
                            )}
                            <span>{statusBolsista.rotulo}</span>
                          </span>
                        ) : u.ativo ? (
                          <span className="tag-status tag-status-ativo">
                            <CheckCircle2 size={14} aria-hidden="true" />
                            <span>Ativo</span>
                          </span>
                        ) : (
                          <span className="tag-status tag-status-inativo">
                            <XCircle size={14} aria-hidden="true" />
                            <span>Inativo</span>
                          </span>
                        )}
                      </td>
                      <td data-label="Acesso válido até" className="celula-mono">
                        {u.perfil === 'bolsista' && u.acessoValidoAte ? (
                          <div className="validade-celula">
                            <span>{formatarDataBR(u.acessoValidoAte)}</span>
                            {statusBolsista && (
                              <span className="validade-sub">
                                {descreverValidadeDetalhe(
                                  statusBolsista.diasRestantes,
                                  u.ativo
                                )}
                              </span>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td data-label="Ações">
                        {ehSuper ? (
                          <span className="texto-protegido">
                            <UserCheck size={14} aria-hidden="true" />
                            <span>Protegido</span>
                          </span>
                        ) : (
                          <div className="acoes-linha">
                            {u.perfil === 'bolsista' && podeEditar && (
                              <button
                                type="button"
                                className="btn-tabela"
                                onClick={() => abrirEdicaoValidade(u)}
                                disabled={salvando}
                              >
                                Editar validade
                              </button>
                            )}
                            {podeEditar && (
                              <button
                                type="button"
                                className="btn-tabela"
                                onClick={() => aoAlternarAtivo(u)}
                                disabled={salvando}
                              >
                                {u.ativo ? 'Desativar' : 'Ativar'}
                              </button>
                            )}
                            {podeRemover && (
                              <button
                                type="button"
                                className="btn-tabela btn-tabela-perigo"
                                onClick={() => solicitarRemocao(u)}
                                disabled={salvando}
                              >
                                Remover
                              </button>
                            )}
                            {!podeEditar && !podeRemover && (
                              <span className="texto-secundario-tabela">
                                <Users size={14} aria-hidden="true" />
                                <span>Somente leitura</span>
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
        </div>
      )}

      {algumModalAberto &&
        createPortal(
          <>
            {tipoCadastro && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setTipoCadastro(null);
            }
          }}
        >
          <div
            ref={modalCadastroRef}
            className="modal-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-cadastro-usuario"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-cadastro-usuario" className="modal-titulo">
                  {tipoCadastro === 'admin'
                    ? 'Cadastrar administrador'
                    : 'Cadastrar bolsista'}
                </h3>
                <p className="modal-subtitulo">
                  {tipoCadastro === 'admin'
                    ? 'O administrador entrará no sistema utilizando sua matrícula de servidor e senha.'
                    : 'O bolsista entrará com seu CPF e senha até a data limite definida.'}
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setTipoCadastro(null)}
                disabled={salvando}
                aria-label="Fechar janela de cadastro"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {erroForm && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroForm}</span>
              </div>
            )}

            <form onSubmit={aoSalvarCadastro} noValidate>
              <div className="form-grupo">
                <label htmlFor="admin-cad-nome" className="form-label">
                  Nome completo
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  ref={inputNomeCadastroRef}
                  id="admin-cad-nome"
                  type="text"
                  className="form-input"
                  maxLength={80}
                  value={nomeNovo}
                  onChange={(e) => setNomeNovo(e.target.value)}
                  placeholder="Ex.: Lucas Ferreira"
                  required
                />
              </div>

              {tipoCadastro === 'admin' ? (
                <div className="form-grupo">
                  <label htmlFor="admin-cad-matricula" className="form-label">
                    Matrícula de servidor (usuário de acesso)
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="admin-cad-matricula"
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    maxLength={15}
                    value={matriculaNovo}
                    onChange={(e) =>
                      setMatriculaNovo(e.target.value.replace(/\D/g, '').slice(0, 15))
                    }
                    placeholder="Ex.: 1234567"
                    required
                  />
                </div>
              ) : (
                <div className="form-grupo">
                  <label htmlFor="admin-cad-cpf" className="form-label">
                    CPF (usuário de acesso)
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="admin-cad-cpf"
                    type="text"
                    inputMode="numeric"
                    className="form-input"
                    maxLength={14}
                    value={cpfNovo}
                    onChange={(e) => setCpfNovo(formatarCpf(e.target.value))}
                    placeholder="000.000.000-00"
                    required
                  />
                </div>
              )}

              {tipoCadastro === 'bolsista' && (
                <div className="form-grupo">
                  <label htmlFor="admin-cad-validade" className="form-label">
                    Acesso válido até
                    <span className="form-obrigatorio" aria-hidden="true">*</span>
                  </label>
                  <input
                    id="admin-cad-validade"
                    type="date"
                    className="form-input"
                    value={validadeNovo}
                    onChange={(e) => setValidadeNovo(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="form-grupo">
                <label htmlFor="admin-cad-senha" className="form-label">
                  Senha inicial <span className="form-opcional">(opcional)</span>
                </label>
                <div className="campo-senha-wrap">
                  <input
                    id="admin-cad-senha"
                    type={mostrarSenhaInicial ? 'text' : 'password'}
                    className="form-input campo-senha-input"
                    value={senhaInicial}
                    onChange={(e) => setSenhaInicial(e.target.value)}
                    placeholder="Mínimo 8 caracteres com letras e números (ou definida no primeiro acesso)"
                  />
                  <button
                    type="button"
                    className="btn-ver-senha"
                    onClick={() => setMostrarSenhaInicial((v) => !v)}
                    aria-label={mostrarSenhaInicial ? 'Ocultar senha inicial' : 'Mostrar senha inicial'}
                  >
                    {mostrarSenhaInicial ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setTipoCadastro(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Confirmar cadastro'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {bolsistaEditando && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setBolsistaEditando(null);
            }
          }}
        >
          <div
            ref={modalValidadeRef}
            className="modal-cartao"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-validade"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-validade" className="modal-titulo">
                  Editar validade do bolsista
                </h3>
                <p className="modal-subtitulo">
                  {bolsistaEditando.nome} ({obterIdentificadorUsuario(bolsistaEditando)})
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setBolsistaEditando(null)}
                disabled={salvando}
                aria-label="Fechar edição de validade"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            {erroEdicao && (
              <div className="alerta-erro" role="alert">
                <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
                <span>{erroEdicao}</span>
              </div>
            )}

            <form onSubmit={aoSalvarValidade} noValidate>
              <div className="form-grupo">
                <label htmlFor="admin-edit-validade" className="form-label">
                  Acesso válido até
                  <span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  ref={inputValidadeEditRef}
                  id="admin-edit-validade"
                  type="date"
                  className="form-input"
                  value={novaValidade}
                  onChange={(e) => setNovaValidade(e.target.value)}
                  required
                />
              </div>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={() => setBolsistaEditando(null)}
                  disabled={salvando}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn-primario" disabled={salvando}>
                  {salvando ? 'Salvando...' : 'Salvar nova data'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {confirmacao && (
        <div
          className="modal-fundo"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setConfirmacao(null);
            }
          }}
        >
          <div
            ref={modalConfirmacaoRef}
            className="modal-cartao"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-confirmacao"
            aria-describedby="desc-modal-confirmacao"
          >
            <div className="modal-cabecalho">
              <div>
                <h3 id="titulo-modal-confirmacao" className="modal-titulo">
                  {confirmacao.tipo === 'remover'
                    ? 'Remover usuário do sistema'
                    : 'Desativar acesso do usuário'}
                </h3>
                <p id="desc-modal-confirmacao" className="modal-subtitulo">
                  {confirmacao.tipo === 'remover'
                    ? 'A conta será excluída permanentemente e perderá acesso imediato ao SIGAP.'
                    : 'A conta permanecerá registrada, mas ficará impedida de entrar até ser reativada.'}
                </p>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => setConfirmacao(null)}
                disabled={salvando}
                aria-label="Cancelar e fechar confirmação"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <div className="modal-item-resumo">
              <span className="modal-item-codigo">
                {rotuloPerfil(confirmacao.usuario.perfil)}
              </span>
              <span className="modal-item-nome">
                {confirmacao.usuario.nome} · {obterIdentificadorUsuario(confirmacao.usuario)}
              </span>
            </div>

            <div className="modal-acoes">
              <button
                ref={btnCancelarConfirmacaoRef}
                type="button"
                className="btn-secundario"
                onClick={() => setConfirmacao(null)}
                disabled={salvando}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="btn-perigo"
                onClick={aoConfirmarAcaoCritica}
                disabled={salvando}
              >
                {salvando ? (
                  <span>Processando...</span>
                ) : confirmacao.tipo === 'remover' ? (
                  <>
                    <Trash2 size={15} aria-hidden="true" />
                    <span>Confirmar remoção</span>
                  </>
                ) : (
                  <>
                    <XCircle size={15} aria-hidden="true" />
                    <span>Confirmar desativação</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
          </>,
          document.body
        )}
    </main>
  );
}
