import {
  AlertCircle,
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  History,
  ImagePlus,
  Loader2,
  Lock,
  Pencil,
  RotateCcw,
  Save,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { createPortal } from 'react-dom';
import {
  LOCAIS_OPCOES,
  TURNOS_OPCOES,
  VINCULOS_ENCONTRADO_POR,
  type HistoricoAlteracaoItem,
  type ItemAchado,
  type LocalAchado,
  type NovoItemInput,
  type TipoEncontradoPor,
  type Turno,
  type UsuarioSessao,
} from '../types/sigap';
import {
  comprimirImagemParaDataUrl,
  editarItemApi,
  listarHistoricoItemApi,
} from '../services/sigapRepo';
import { ErroApiSigap } from '../services/apiClient';
import {
  MENSAGEM_FOTO_OBRIGATORIA_EDICAO,
  detectarTipoImagemPorBytes,
  ehFotoRealValida,
  formatarDataBR,
  obterCamposModificadosEdicaoItem,
  podeEditarDataAchado,
  rotuloPerfil,
  sanitizarUrlImagem,
  validarNovoItem,
} from '../utils/sigapLogic';

interface ModalEditarObjetoProps {
  item: ItemAchado;
  usuario: UsuarioSessao;
  podeVerDadosSensiveis: boolean;
  aoFechar: () => void;
  aoAtualizarItem: (itemAtualizado: ItemAchado, mensagem: string) => void;
  aoRecarregarCatalogo?: () => Promise<void>;
}

const ROTULOS_CAMPOS: Record<string, string> = {
  nome: 'Nome do objeto',
  fotoUrl: 'Fotografia do objeto',
  descricao: 'Descrição e características',
  local: 'Local',
  localOutro: 'Outro local',
  sala: 'Sala',
  dataAchado: 'Data do achado',
  turno: 'Turno',
  encontradoPor: 'Encontrado por',
  encontradoPorTipo: 'Vínculo de quem encontrou',
  encontradoPorMatricula: 'Matrícula de quem encontrou',
};

function formatarDataHoraBR(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return formatarDataBR(iso) || iso;
  const dia = String(dt.getDate()).padStart(2, '0');
  const mes = String(dt.getMonth() + 1).padStart(2, '0');
  const ano = dt.getFullYear();
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${ano} às ${hh}:${mm}`;
}

function rotuloAcaoHistorico(acao: string): string {
  switch (acao) {
    case 'ITEM_EDITADO':
      return 'Edição registrada';
    case 'ITEM_REGISTRADO':
      return 'Cadastro inicial';
    case 'ITEM_DEVOLVIDO':
      return 'Devolução registrada';
    default:
      return acao;
  }
}

/**
 * Modal administrativa de edição segura de objetos cadastrados, com destaque de
 * campos modificados, histórico de alterações e etapa obrigatória de confirmação
 * por senha pessoal validada no servidor.
 */
export function ModalEditarObjeto({
  item,
  usuario,
  podeVerDadosSensiveis,
  aoFechar,
  aoAtualizarItem,
  aoRecarregarCatalogo,
}: ModalEditarObjetoProps) {
  const fotoOriginalSegura = sanitizarUrlImagem(item.fotoUrl) || '';
  const matriculaOriginalMascarada = Boolean(
    !podeVerDadosSensiveis &&
      item.encontradoPorMatricula &&
      item.encontradoPorMatricula.includes('•')
  );
  const podeAlterarData = podeEditarDataAchado(usuario.perfil);

  const [nome, setNome] = useState(item.nome);
  const [descricao, setDescricao] = useState(item.descricao || '');
  const [local, setLocal] = useState<LocalAchado | ''>(item.local);
  const [localOutro, setLocalOutro] = useState(item.localOutro || '');
  const [sala, setSala] = useState(item.sala || '');
  const [dataAchado, setDataAchado] = useState(item.dataAchado);
  const [turno, setTurno] = useState<Turno | ''>(item.turno);
  const [encontradoPor, setEncontradoPor] = useState(item.encontradoPor || '');
  const [encontradoPorTipo, setEncontradoPorTipo] = useState<
    TipoEncontradoPor | ''
  >(item.encontradoPorTipo || '');
  const [manterMatriculaOculta, setManterMatriculaOculta] = useState(
    matriculaOriginalMascarada
  );
  const [encontradoPorMatricula, setEncontradoPorMatricula] = useState(
    matriculaOriginalMascarada ? '' : item.encontradoPorMatricula || ''
  );

  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [previewNovaFoto, setPreviewNovaFoto] = useState('');
  const [novaFotoDataUrl, setNovaFotoDataUrl] = useState('');
  const [processandoFoto, setProcessandoFoto] = useState(false);

  const [erros, setErros] = useState<
    Partial<Record<keyof NovoItemInput, string>>
  >({});
  const [erroFormulario, setErroFormulario] = useState<string | null>(null);

  // Etapa de confirmação de senha ("CONFIRMAR ALTERAÇÕES")
  const [etapaConfirmacao, setEtapaConfirmacao] = useState(false);
  const [senhaAtual, setSenhaAtual] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [conflitoVersao, setConflitoVersao] = useState(false);
  const [salvando, setSalvando] = useState(false);

  // Histórico de alterações do objeto
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const [historico, setHistorico] = useState<HistoricoAlteracaoItem[]>([]);
  const [carregandoHistorico, setCarregandoHistorico] = useState(false);
  const [erroHistorico, setErroHistorico] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const modalConfirmacaoRef = useRef<HTMLDivElement | null>(null);
  const inputNomeRef = useRef<HTMLInputElement | null>(null);
  const inputSenhaRef = useRef<HTMLInputElement | null>(null);
  const inputFileRef = useRef<HTMLInputElement | null>(null);
  const previewUrlRef = useRef<string>('');
  const salvandoRef = useRef(false);

  const revogarPreviewUrl = (url?: string) => {
    const alvo = url || previewUrlRef.current;
    if (alvo && alvo.startsWith('blob:')) {
      URL.revokeObjectURL(alvo);
    }
    if (!url || url === previewUrlRef.current) {
      previewUrlRef.current = '';
    }
  };

  useEffect(() => {
    return () => {
      revogarPreviewUrl();
    };
  }, []);

  useEffect(() => {
    if (etapaConfirmacao) {
      window.setTimeout(() => {
        inputSenhaRef.current?.focus();
      }, 0);
    } else {
      window.setTimeout(() => {
        inputNomeRef.current?.focus();
      }, 0);
    }
  }, [etapaConfirmacao]);

  useEffect(() => {
    let ativo = true;
    setCarregandoHistorico(true);
    setErroHistorico(null);
    void listarHistoricoItemApi(item.id)
      .then((lista) => {
        if (ativo) setHistorico(lista);
      })
      .catch((err) => {
        if (ativo) {
          setErroHistorico(
            err instanceof Error
              ? err.message
              : 'Não foi possível carregar o histórico de alterações.'
          );
        }
      })
      .finally(() => {
        if (ativo) setCarregandoHistorico(false);
      });
    return () => {
      ativo = false;
    };
  }, [item.id]);

  useEffect(() => {
    function aoPressionarTecla(evento: KeyboardEvent) {
      if (evento.key === 'Escape' && !salvando) {
        evento.preventDefault();
        if (etapaConfirmacao) {
          setEtapaConfirmacao(false);
          setSenhaAtual('');
          setErroSenha(null);
        } else {
          aoFechar();
        }
        return;
      }

      const containerAtivo = etapaConfirmacao
        ? modalConfirmacaoRef.current
        : modalRef.current;
      if (evento.key === 'Tab' && containerAtivo) {
        const focaveis = Array.from(
          containerAtivo.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focaveis.length === 0) return;
        const primeiro = focaveis[0];
        const ultimo = focaveis[focaveis.length - 1];
        if (evento.shiftKey && document.activeElement === primeiro) {
          evento.preventDefault();
          ultimo.focus();
        } else if (!evento.shiftKey && document.activeElement === ultimo) {
          evento.preventDefault();
          primeiro.focus();
        }
      }
    }

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [aoFechar, etapaConfirmacao, salvando]);

  const itemLegadoSemFoto = !fotoOriginalSegura;
  const fotoAlterada = Boolean(arquivoFoto && ehFotoRealValida(novaFotoDataUrl));
  const fotoExibida = previewNovaFoto || fotoOriginalSegura;
  const fotoEfetivaValidacao = fotoAlterada
    ? novaFotoDataUrl
    : fotoOriginalSegura;
  const possuiFotoValidaParaSalvar = ehFotoRealValida(fotoEfetivaValidacao);

  const camposModificados = useMemo(
    () =>
      obterCamposModificadosEdicaoItem(item, {
        nome,
        descricao,
        local,
        localOutro,
        sala,
        turno,
        dataAchado,
        encontradoPor,
        encontradoPorTipo,
        encontradoPorMatricula: manterMatriculaOculta
          ? item.encontradoPorMatricula || ''
          : encontradoPorMatricula,
        fotoAlterada,
      }),
    [
      item,
      nome,
      descricao,
      local,
      localOutro,
      sala,
      turno,
      dataAchado,
      encontradoPor,
      encontradoPorTipo,
      encontradoPorMatricula,
      manterMatriculaOculta,
      fotoAlterada,
    ]
  );

  const temAlteracoes = camposModificados.size > 0;

  async function aoSelecionarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) return;

    if (
      arquivo.type &&
      !['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
        arquivo.type.toLowerCase()
      )
    ) {
      setErros((prev) => ({
        ...prev,
        fotoUrl: 'Selecione apenas imagens nos formatos PNG, JPEG ou WebP.',
      }));
      if (inputFileRef.current) inputFileRef.current.value = '';
      return;
    }

    if (arquivo.size > 4 * 1024 * 1024) {
      setErros((prev) => ({
        ...prev,
        fotoUrl: 'A foto deve ter no máximo 4 MB.',
      }));
      if (inputFileRef.current) inputFileRef.current.value = '';
      return;
    }

    setProcessandoFoto(true);
    setErros((prev) => ({ ...prev, fotoUrl: undefined }));

    try {
      const buf = await arquivo.slice(0, 16).arrayBuffer();
      const tipoReal = detectarTipoImagemPorBytes(new Uint8Array(buf));
      if (!tipoReal) {
        setErros((prev) => ({
          ...prev,
          fotoUrl:
            'Arquivo inválido. Selecione uma foto PNG, JPEG ou WebP autêntica.',
        }));
        if (inputFileRef.current) inputFileRef.current.value = '';
        return;
      }

      const dataUrlComprimida = await comprimirImagemParaDataUrl(arquivo);
      if (!ehFotoRealValida(dataUrlComprimida)) {
        setErros((prev) => ({
          ...prev,
          fotoUrl: 'Não foi possível validar a fotografia selecionada.',
        }));
        if (inputFileRef.current) inputFileRef.current.value = '';
        return;
      }

      revogarPreviewUrl();
      const urlObjeto = URL.createObjectURL(arquivo);
      previewUrlRef.current = urlObjeto;
      setArquivoFoto(arquivo);
      setPreviewNovaFoto(urlObjeto);
      setNovaFotoDataUrl(dataUrlComprimida);
    } catch (err) {
      setErros((prev) => ({
        ...prev,
        fotoUrl:
          err instanceof Error
            ? err.message
            : 'Não foi possível validar o arquivo selecionado.',
      }));
      if (inputFileRef.current) inputFileRef.current.value = '';
    } finally {
      setProcessandoFoto(false);
    }
  }

  function restaurarFotoOriginal() {
    revogarPreviewUrl();
    setArquivoFoto(null);
    setPreviewNovaFoto('');
    setNovaFotoDataUrl('');
    if (inputFileRef.current) {
      inputFileRef.current.value = '';
    }
    setErros((prev) => ({ ...prev, fotoUrl: undefined }));
  }

  function restaurarCamposOriginais() {
    setNome(item.nome);
    setDescricao(item.descricao || '');
    setLocal(item.local);
    setLocalOutro(item.localOutro || '');
    setSala(item.sala || '');
    setDataAchado(item.dataAchado);
    setTurno(item.turno);
    setEncontradoPor(item.encontradoPor || '');
    setEncontradoPorTipo(item.encontradoPorTipo || '');
    setManterMatriculaOculta(matriculaOriginalMascarada);
    setEncontradoPorMatricula(
      matriculaOriginalMascarada ? '' : item.encontradoPorMatricula || ''
    );
    restaurarFotoOriginal();
    setErros({});
    setErroFormulario(null);
  }

  function aoSolicitarSalvar(evento: FormEvent) {
    evento.preventDefault();
    setErroFormulario(null);
    if (processandoFoto) return;

    if (!possuiFotoValidaParaSalvar) {
      setErros((prev) => ({
        ...prev,
        fotoUrl: MENSAGEM_FOTO_OBRIGATORIA_EDICAO,
      }));
      setErroFormulario(MENSAGEM_FOTO_OBRIGATORIA_EDICAO);
      return;
    }

    if (!temAlteracoes) return;

    const payloadValidacao: NovoItemInput = {
      nome,
      descricao,
      local,
      localOutro: local === 'Outro' ? localOutro : '',
      sala,
      turno,
      dataAchado: podeAlterarData ? dataAchado : item.dataAchado,
      encontradoPor,
      encontradoPorTipo,
      encontradoPorMatricula:
        encontradoPorTipo === 'Aluno' && !manterMatriculaOculta
          ? encontradoPorMatricula
          : '',
      fotoUrl: fotoEfetivaValidacao,
    };

    const validacao = validarNovoItem(payloadValidacao);
    if (!validacao.valido) {
      setErros(validacao.erros);
      setErroFormulario(
        'Revise os campos destacados antes de confirmar as alterações.'
      );
      return;
    }

    setErros({});
    setErroSenha(null);
    setConflitoVersao(false);
    setSenhaAtual('');
    setMostrarSenha(false);
    setEtapaConfirmacao(true);
  }

  async function aoConfirmarComSenha(evento: FormEvent) {
    evento.preventDefault();
    if (salvandoRef.current) return;
    setErroSenha(null);
    setConflitoVersao(false);

    if (!senhaAtual) {
      setErroSenha('Informe sua senha para autorizar a edição deste objeto.');
      inputSenhaRef.current?.focus();
      return;
    }

    salvandoRef.current = true;
    setSalvando(true);
    try {
      let novaFotoUrl = novaFotoDataUrl || undefined;
      if (!novaFotoUrl && arquivoFoto) {
        novaFotoUrl = await comprimirImagemParaDataUrl(arquivoFoto);
      }

      const resposta = await editarItemApi(item.id, {
        nome,
        descricao,
        local,
        localOutro: local === 'Outro' ? localOutro : '',
        sala,
        turno,
        dataAchado: podeAlterarData ? dataAchado : item.dataAchado,
        encontradoPor,
        encontradoPorTipo,
        encontradoPorMatricula:
          encontradoPorTipo === 'Aluno' && !manterMatriculaOculta
            ? encontradoPorMatricula
            : '',
        manterEncontradoPorMatricula:
          encontradoPorTipo === 'Aluno' && manterMatriculaOculta,
        ...(novaFotoUrl ? { fotoUrl: novaFotoUrl } : {}),
        removerFoto: false,
        atualizadoEmEsperado: item.atualizadoEm || item.criadoEm,
        senhaAtual,
      });

      setSenhaAtual('');
      aoAtualizarItem(
        resposta.item,
        resposta.mensagem || 'OBJETO ATUALIZADO COM SUCESSO.'
      );
    } catch (err) {
      if (err instanceof ErroApiSigap && err.status === 409) {
        setConflitoVersao(true);
      }
      setSenhaAtual('');
      setErroSenha(
        err instanceof Error
          ? err.message
          : 'Não foi possível salvar as alterações. Tente novamente.'
      );
      inputSenhaRef.current?.focus();
    } finally {
      salvandoRef.current = false;
      setSalvando(false);
    }
  }

  return createPortal(
    <>
      <div
        className="modal-fundo"
        role="presentation"
        onClick={(e) => {
          if (e.target === e.currentTarget && !salvando && !etapaConfirmacao) {
            aoFechar();
          }
        }}
      >
        <div
          ref={modalRef}
          className="modal-cartao modal-editar-cartao"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-editar-titulo"
          data-testid="modal-editar-objeto"
        >
          <div className="modal-cabecalho">
            <div>
              <div className="modal-editar-etiqueta-topo">
                <span className="modal-item-codigo">{item.codigo}</span>
                <span
                  className={`modal-editar-status ${
                    item.status === 'devolvido'
                      ? 'modal-editar-status-devolvido'
                      : 'modal-editar-status-aguardando'
                  }`}
                >
                  {item.status === 'devolvido' ? 'Devolvido' : 'Aguardando dono'}
                </span>
                {temAlteracoes && (
                  <span
                    className="modal-editar-badge-alteracoes"
                    data-testid="badge-campos-modificados"
                  >
                    {camposModificados.size}{' '}
                    {camposModificados.size === 1
                      ? 'campo modificado'
                      : 'campos modificados'}
                  </span>
                )}
              </div>
              <h2 id="modal-editar-titulo" className="modal-titulo">
                Editar objeto cadastrado
              </h2>
              <p className="modal-subtitulo">
                Código SIG e registro de origem são preservados permanentemente.
              </p>
            </div>
            <button
              type="button"
              className="tutorial-btn-fechar"
              onClick={aoFechar}
              disabled={salvando}
              aria-label="Fechar janela de edição"
            >
              <X size={17} aria-hidden="true" />
            </button>
          </div>

          {erroFormulario && (
            <div className="alerta-erro" role="alert">
              <AlertCircle
                className="alerta-icone"
                size={17}
                aria-hidden="true"
              />
              <span>{erroFormulario}</span>
            </div>
          )}

          <form onSubmit={aoSolicitarSalvar} noValidate>
            {/* Nome do objeto */}
            <div
              className={`form-grupo ${
                camposModificados.has('nome')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <label htmlFor="editar-campo-nome" className="form-label">
                  Nome do objeto
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>
                </label>
                {camposModificados.has('nome') && (
                  <span className="tag-campo-modificado">Modificado</span>
                )}
              </div>
              <input
                ref={inputNomeRef}
                id="editar-campo-nome"
                type="text"
                className={`form-input ${
                  camposModificados.has('nome') ? 'form-input-modificado' : ''
                }`}
                maxLength={60}
                value={nome}
                onChange={(e) => {
                  setNome(e.target.value);
                  if (erros.nome) {
                    setErros((prev) => ({ ...prev, nome: undefined }));
                  }
                }}
                aria-invalid={Boolean(erros.nome)}
                required
              />
              <span
                className={`form-contador-chars ${
                  nome.length >= 50 ? 'form-contador-alerta' : ''
                }`}
              >
                {nome.length}/60
              </span>
              {erros.nome && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{erros.nome}</span>
                </p>
              )}
            </div>

            {/* Fotografia do objeto */}
            <div
              className={`form-grupo ${
                camposModificados.has('fotoUrl')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <label htmlFor="editar-campo-foto" className="form-label">
                  Fotografia do objeto
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>{' '}
                  <span className="form-opcional">(obrigatória · PNG, JPEG ou WebP até 4 MB)</span>
                </label>
                {camposModificados.has('fotoUrl') && (
                  <span className="tag-campo-modificado">Modificada</span>
                )}
              </div>

              {itemLegadoSemFoto && !fotoAlterada && (
                <div
                  className="alerta-atencao modal-editar-pendencia-foto"
                  role="status"
                  data-testid="aviso-legado-sem-foto"
                >
                  <AlertTriangle className="alerta-icone" size={16} aria-hidden="true" />
                  <span>
                    Registro legado sem fotografia. Anexe uma fotografia real deste objeto para regularizá-lo e salvar alterações.
                  </span>
                </div>
              )}

              <div className="foto-campo">
                <input
                  ref={inputFileRef}
                  id="editar-campo-foto"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  aria-required={itemLegadoSemFoto}
                  aria-invalid={Boolean(erros.fotoUrl)}
                  onChange={aoSelecionarFoto}
                />
                <div
                  className={`foto-controle ${
                    erros.fotoUrl
                      ? 'foto-controle-erro'
                      : possuiFotoValidaParaSalvar
                        ? 'foto-controle-valida'
                        : ''
                  }`.trim()}
                >
                  <button
                    type="button"
                    className="btn-secundario btn-arquivo"
                    disabled={processandoFoto || salvando}
                    onClick={() => inputFileRef.current?.click()}
                    data-testid="btn-selecionar-foto-edicao"
                  >
                    {processandoFoto ? (
                      <Loader2 size={15} className="girar-icone" aria-hidden="true" />
                    ) : (
                      <ImagePlus size={15} aria-hidden="true" />
                    )}
                    <span>
                      {processandoFoto
                        ? 'Processando...'
                        : fotoExibida
                          ? 'Substituir foto'
                          : 'Adicionar fotografia'}
                    </span>
                  </button>
                  <span className="foto-nome-arquivo">
                    {processandoFoto
                      ? 'Validando e preparando nova fotografia...'
                      : arquivoFoto
                        ? arquivoFoto.name
                        : fotoOriginalSegura
                          ? 'Fotografia atual mantida (obrigatória)'
                          : 'Nenhuma fotografia anexada — envio obrigatório'}
                  </span>
                </div>

                {fotoExibida && (
                  <div className="foto-preview-caixa">
                    <div className="foto-preview-info">
                      <img
                        src={fotoExibida}
                        alt={`Pré-visualização de ${nome || item.nome}`}
                        className="foto-preview-img"
                        referrerPolicy="no-referrer"
                      />
                      <span className="foto-preview-dica">
                        {arquivoFoto
                          ? 'Nova fotografia validada e pronta para salvar'
                          : 'Fotografia atual cadastrada (preservada)'}
                      </span>
                    </div>
                    {arquivoFoto && (
                      <div className="modal-editar-foto-acoes">
                        <button
                          type="button"
                          className="btn-secundario btn-arquivo"
                          disabled={salvando || processandoFoto}
                          onClick={restaurarFotoOriginal}
                        >
                          <RotateCcw size={13} aria-hidden="true" />
                          <span>
                            {fotoOriginalSegura ? 'Manter original' : 'Limpar seleção'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {erros.fotoUrl && (
                <p className="form-erro" role="alert" data-testid="erro-foto-edicao">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{erros.fotoUrl}</span>
                </p>
              )}
            </div>

            {/* Descrição e características */}
            <div
              className={`form-grupo ${
                camposModificados.has('descricao')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <label htmlFor="editar-campo-descricao" className="form-label">
                  Descrição e características{' '}
                  <span className="form-opcional">(opcional)</span>
                </label>
                {camposModificados.has('descricao') && (
                  <span className="tag-campo-modificado">Modificado</span>
                )}
              </div>
              <textarea
                id="editar-campo-descricao"
                className={`form-textarea ${
                  camposModificados.has('descricao')
                    ? 'form-input-modificado'
                    : ''
                }`}
                rows={3}
                maxLength={200}
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Cor, marca, adesivos ou detalhes que ajudem a identificar o pertence"
              />
              <span
                className={`form-contador-chars ${
                  descricao.length >= 175 ? 'form-contador-alerta' : ''
                }`}
              >
                {descricao.length}/200
              </span>
            </div>

            {/* Local onde foi encontrado */}
            <div
              className={`form-grupo ${
                camposModificados.has('local') ||
                camposModificados.has('localOutro')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <label htmlFor="editar-campo-local" className="form-label">
                  Local onde foi encontrado
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>
                </label>
                {(camposModificados.has('local') ||
                  camposModificados.has('localOutro')) && (
                  <span className="tag-campo-modificado">Modificado</span>
                )}
              </div>
              <select
                id="editar-campo-local"
                className={`form-select ${
                  camposModificados.has('local') ? 'form-input-modificado' : ''
                }`}
                value={local}
                onChange={(e) => {
                  const novoLocal = e.target.value as LocalAchado | '';
                  setLocal(novoLocal);
                  if (novoLocal !== 'Outro') {
                    setLocalOutro('');
                    if (erros.localOutro) {
                      setErros((prev) => ({ ...prev, localOutro: undefined }));
                    }
                  }
                  if (erros.local) {
                    setErros((prev) => ({ ...prev, local: undefined }));
                  }
                }}
                aria-invalid={Boolean(erros.local)}
                required
              >
                <option value="">Selecione o local</option>
                {LOCAIS_OPCOES.map((opcao) => (
                  <option key={opcao} value={opcao}>
                    {opcao === 'Outro' ? 'Outro local' : opcao}
                  </option>
                ))}
              </select>
              {erros.local && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{erros.local}</span>
                </p>
              )}

              {local === 'Outro' && (
                <div className="form-subcampo">
                  <label
                    htmlFor="editar-campo-local-outro"
                    className="form-label form-label-sub"
                  >
                    Qual foi o local?
                    <span className="form-obrigatorio" aria-hidden="true">
                      *
                    </span>
                  </label>
                  <input
                    id="editar-campo-local-outro"
                    type="text"
                    className="form-input"
                    maxLength={80}
                    value={localOutro}
                    onChange={(e) => {
                      setLocalOutro(e.target.value);
                      if (erros.localOutro) {
                        setErros((prev) => ({
                          ...prev,
                          localOutro: undefined,
                        }));
                      }
                    }}
                    placeholder="Ex.: Banco do estacionamento"
                    aria-invalid={Boolean(erros.localOutro)}
                    required
                  />
                  {erros.localOutro && (
                    <p className="form-erro" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      <span>{erros.localOutro}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Data do achado e Sala */}
            <div className="form-linha-dupla modal-editar-linha-dupla">
              <div
                className={
                  camposModificados.has('dataAchado')
                    ? 'form-campo-modificado-grupo'
                    : ''
                }
              >
                <div className="form-label-linha">
                  <label htmlFor="editar-campo-data" className="form-label">
                    Data do achado
                    <span className="form-obrigatorio" aria-hidden="true">
                      *
                    </span>
                  </label>
                  {camposModificados.has('dataAchado') && (
                    <span className="tag-campo-modificado">Modificada</span>
                  )}
                </div>
                <input
                  id="editar-campo-data"
                  type="date"
                  className={`form-input ${
                    camposModificados.has('dataAchado')
                      ? 'form-input-modificado'
                      : ''
                  }`}
                  value={dataAchado}
                  disabled={!podeAlterarData}
                  onChange={(e) => {
                    setDataAchado(e.target.value);
                    if (erros.dataAchado) {
                      setErros((prev) => ({ ...prev, dataAchado: undefined }));
                    }
                  }}
                  aria-invalid={Boolean(erros.dataAchado)}
                  required
                />
                {!podeAlterarData && (
                  <p className="form-ajuda modal-editar-ajuda-lock">
                    <Lock size={12} aria-hidden="true" />
                    <span>
                      Somente administradores podem alterar a data do achado.
                    </span>
                  </p>
                )}
                {erros.dataAchado && (
                  <p className="form-erro" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{erros.dataAchado}</span>
                  </p>
                )}
              </div>

              <div
                className={
                  camposModificados.has('sala')
                    ? 'form-campo-modificado-grupo'
                    : ''
                }
              >
                <div className="form-label-linha">
                  <label htmlFor="editar-campo-sala" className="form-label">
                    Sala <span className="form-opcional">(opcional)</span>
                  </label>
                  {camposModificados.has('sala') && (
                    <span className="tag-campo-modificado">Modificada</span>
                  )}
                </div>
                <input
                  id="editar-campo-sala"
                  type="text"
                  className={`form-input ${
                    camposModificados.has('sala') ? 'form-input-modificado' : ''
                  }`}
                  maxLength={30}
                  value={sala}
                  onChange={(e) => setSala(e.target.value)}
                  placeholder="Ex.: D3"
                />
              </div>
            </div>

            {/* Turno */}
            <div
              className={`form-grupo ${
                camposModificados.has('turno')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <span id="editar-rotulo-turno" className="form-label">
                  Turno em que foi encontrado
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>
                </span>
                {camposModificados.has('turno') && (
                  <span className="tag-campo-modificado">Modificado</span>
                )}
              </div>
              <div
                className="turnos-grupo"
                role="radiogroup"
                aria-labelledby="editar-rotulo-turno"
                aria-required="true"
              >
                {TURNOS_OPCOES.map((opcao) => {
                  const selecionado = turno === opcao;
                  return (
                    <button
                      key={opcao}
                      type="button"
                      role="radio"
                      aria-checked={selecionado}
                      className={`btn-turno ${
                        selecionado ? 'btn-turno-ativo' : ''
                      }`}
                      onClick={() => {
                        setTurno(opcao);
                        if (erros.turno) {
                          setErros((prev) => ({ ...prev, turno: undefined }));
                        }
                      }}
                    >
                      {opcao}
                    </button>
                  );
                })}
              </div>
              {erros.turno && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{erros.turno}</span>
                </p>
              )}
            </div>

            {/* Encontrado por */}
            <div
              className={`form-grupo ${
                camposModificados.has('encontradoPor') ||
                camposModificados.has('encontradoPorTipo') ||
                camposModificados.has('encontradoPorMatricula')
                  ? 'form-campo-modificado-grupo'
                  : ''
              }`}
            >
              <div className="form-label-linha">
                <label
                  htmlFor="editar-campo-encontrado-por"
                  className="form-label"
                >
                  Encontrado por{' '}
                  <span className="form-opcional">(nome, opcional)</span>
                </label>
                {(camposModificados.has('encontradoPor') ||
                  camposModificados.has('encontradoPorTipo') ||
                  camposModificados.has('encontradoPorMatricula')) && (
                  <span className="tag-campo-modificado">Modificado</span>
                )}
              </div>
              <input
                id="editar-campo-encontrado-por"
                type="text"
                className="form-input"
                maxLength={80}
                value={encontradoPor}
                onChange={(e) => setEncontradoPor(e.target.value)}
                placeholder="Ex.: Maria Oliveira"
              />

              <div className="vinculo-grupo-wrap">
                <span
                  id="editar-rotulo-vinculo"
                  className="form-label form-label-sub"
                >
                  Vínculo de quem encontrou
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>
                </span>
                <div
                  className="turnos-grupo"
                  role="radiogroup"
                  aria-labelledby="editar-rotulo-vinculo"
                  aria-required="true"
                >
                  {VINCULOS_ENCONTRADO_POR.map((opcao) => {
                    const selecionado = encontradoPorTipo === opcao;
                    return (
                      <button
                        key={opcao}
                        type="button"
                        role="radio"
                        aria-checked={selecionado}
                        className={`btn-turno ${
                          selecionado ? 'btn-turno-ativo' : ''
                        }`}
                        onClick={() => {
                          setEncontradoPorTipo(opcao);
                          if (erros.encontradoPorTipo) {
                            setErros((prev) => ({
                              ...prev,
                              encontradoPorTipo: undefined,
                            }));
                          }
                          if (opcao !== 'Aluno') {
                            setManterMatriculaOculta(false);
                            setEncontradoPorMatricula('');
                            if (erros.encontradoPorMatricula) {
                              setErros((prev) => ({
                                ...prev,
                                encontradoPorMatricula: undefined,
                              }));
                            }
                          }
                        }}
                      >
                        {opcao}
                      </button>
                    );
                  })}
                </div>
                {erros.encontradoPorTipo && (
                  <p className="form-erro" role="alert">
                    <AlertCircle size={14} aria-hidden="true" />
                    <span>{erros.encontradoPorTipo}</span>
                  </p>
                )}
              </div>

              {encontradoPorTipo === 'Aluno' && (
                <div className="form-subcampo">
                  <div className="form-label-linha">
                    <label
                      htmlFor="editar-campo-matricula"
                      className="form-label form-label-sub"
                    >
                      Matrícula do aluno{' '}
                      <span className="form-opcional">(opcional)</span>
                    </label>
                    {matriculaOriginalMascarada && (
                      <button
                        type="button"
                        className="btn-link-inline"
                        onClick={() => {
                          setManterMatriculaOculta((v) => !v);
                          setEncontradoPorMatricula('');
                          setErros((prev) => ({
                            ...prev,
                            encontradoPorMatricula: undefined,
                          }));
                        }}
                      >
                        {manterMatriculaOculta
                          ? 'Substituir matrícula'
                          : 'Manter matrícula atual'}
                      </button>
                    )}
                  </div>

                  {manterMatriculaOculta ? (
                    <p className="form-ajuda">
                      Matrícula protegida preservada ({item.encontradoPorMatricula}).
                    </p>
                  ) : (
                    <>
                      <input
                        id="editar-campo-matricula"
                        type="text"
                        inputMode="numeric"
                        className="form-input"
                        maxLength={15}
                        value={encontradoPorMatricula}
                        onChange={(e) => {
                          setEncontradoPorMatricula(e.target.value);
                          if (erros.encontradoPorMatricula) {
                            setErros((prev) => ({
                              ...prev,
                              encontradoPorMatricula: undefined,
                            }));
                          }
                        }}
                        placeholder="Ex.: 20241012345"
                        aria-invalid={Boolean(erros.encontradoPorMatricula)}
                      />
                      {erros.encontradoPorMatricula && (
                        <p className="form-erro" role="alert">
                          <AlertCircle size={14} aria-hidden="true" />
                          <span>{erros.encontradoPorMatricula}</span>
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Metadados imutáveis informativos */}
            <div className="modal-editar-metadados">
              <span>
                Registrado por <strong>{item.registradoPor}</strong> em{' '}
                {formatarDataBR(item.criadoEm)}
              </span>
              {item.atualizadoEm && (
                <span>
                  Última edição em {formatarDataHoraBR(item.atualizadoEm)}
                  {item.atualizadoPor ? ` por ${item.atualizadoPor}` : ''}
                </span>
              )}
            </div>

            {/* Seção administrativa: Histórico de alterações */}
            <section
              className="modal-editar-historico"
              aria-labelledby="titulo-historico-alteracoes"
            >
              <button
                type="button"
                className="modal-editar-historico-toggle"
                aria-expanded={historicoAberto}
                onClick={() => setHistoricoAberto((v) => !v)}
                data-testid="btn-toggle-historico-alteracoes"
              >
                <span id="titulo-historico-alteracoes" className="modal-editar-historico-titulo">
                  <History size={15} aria-hidden="true" />
                  <span>Histórico de alterações</span>
                  {historico.length > 0 && (
                    <span className="modal-editar-historico-contagem">
                      {historico.length}
                    </span>
                  )}
                </span>
                {historicoAberto ? (
                  <ChevronUp size={16} aria-hidden="true" />
                ) : (
                  <ChevronDown size={16} aria-hidden="true" />
                )}
              </button>

              {historicoAberto && (
                <div
                  className="modal-editar-historico-corpo"
                  data-testid="lista-historico-alteracoes"
                >
                  {carregandoHistorico ? (
                    <p className="modal-editar-historico-vazio">
                      <Loader2 size={14} className="girar-icone" aria-hidden="true" />
                      <span>Carregando histórico de alterações...</span>
                    </p>
                  ) : erroHistorico ? (
                    <p className="form-erro" role="alert">
                      <AlertCircle size={14} aria-hidden="true" />
                      <span>{erroHistorico}</span>
                    </p>
                  ) : historico.length === 0 ? (
                    <p className="modal-editar-historico-vazio">
                      Nenhuma alteração registrada até o momento.
                    </p>
                  ) : (
                    <ul className="modal-editar-historico-lista">
                      {historico.map((ev) => (
                        <li key={ev.id} className="modal-editar-historico-item">
                          <div className="modal-editar-historico-topo">
                            <span className="modal-editar-historico-acao">
                              {rotuloAcaoHistorico(ev.acao)}
                            </span>
                            <span className="modal-editar-historico-data">
                              {formatarDataHoraBR(ev.criadoEm)}
                            </span>
                          </div>
                          <p className="modal-editar-historico-autor">
                            Responsável:{' '}
                            <strong>{ev.atorNome || ev.atorIdentificador}</strong>{' '}
                            ({rotuloPerfil(ev.atorPerfil as UsuarioSessao['perfil']) || ev.atorPerfil})
                          </p>
                          {ev.alteracoes && ev.alteracoes.length > 0 ? (
                            <ul className="modal-editar-historico-diffs">
                              {ev.alteracoes.map((alt, i) => (
                                <li key={`${ev.id}-${alt.campo}-${i}`}>
                                  <strong>{alt.rotulo}:</strong>{' '}
                                  <span className="diff-anterior">
                                    {alt.valorAnterior}
                                  </span>{' '}
                                  →{' '}
                                  <span className="diff-novo">
                                    {alt.valorNovo}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="modal-editar-historico-detalhe">
                              {ev.detalhes}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </section>

            <div className="modal-acoes modal-editar-acoes">
              {temAlteracoes && (
                <button
                  type="button"
                  className="btn-secundario"
                  onClick={restaurarCamposOriginais}
                  disabled={salvando}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  <span>Descartar</span>
                </button>
              )}
              <button
                type="button"
                className="btn-secundario"
                onClick={aoFechar}
                disabled={salvando}
                data-testid="btn-cancelar-edicao-objeto"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="btn-primario btn-com-icone"
                disabled={
                  !temAlteracoes ||
                  !possuiFotoValidaParaSalvar ||
                  processandoFoto ||
                  salvando
                }
                data-testid="btn-salvar-alteracoes-objeto"
              >
                <Save size={15} aria-hidden="true" />
                <span>Salvar alterações</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {etapaConfirmacao && (
        <div
          className="modal-fundo modal-fundo-superior"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget && !salvando) {
              setEtapaConfirmacao(false);
              setSenhaAtual('');
              setErroSenha(null);
            }
          }}
        >
          <div
            ref={modalConfirmacaoRef}
            className="modal-cartao modal-confirmar-edicao"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="modal-confirmar-alteracoes-titulo"
            aria-describedby="modal-confirmar-alteracoes-texto"
            data-testid="modal-confirmar-alteracoes"
          >
            <div className="modal-cabecalho">
              <div>
                <span className="modal-etapa-seguranca">
                  <ShieldCheck size={13} aria-hidden="true" />
                  <span>Autorização obrigatória</span>
                </span>
                <h2
                  id="modal-confirmar-alteracoes-titulo"
                  className="modal-titulo"
                >
                  CONFIRMAR ALTERAÇÕES
                </h2>
              </div>
              <button
                type="button"
                className="tutorial-btn-fechar"
                onClick={() => {
                  if (salvando) return;
                  setEtapaConfirmacao(false);
                  setSenhaAtual('');
                  setErroSenha(null);
                }}
                disabled={salvando}
                aria-label="Cancelar confirmação de senha"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>

            <p
              id="modal-confirmar-alteracoes-texto"
              className="modal-subtitulo"
            >
              Para garantir a segurança do acervo, informe sua senha para
              autorizar a edição deste objeto.
            </p>

            <div className="modal-item-resumo">
              <span className="modal-item-codigo">{item.codigo}</span>
              <span className="modal-item-nome">{nome.trim() || item.nome}</span>
            </div>

            <div className="modal-confirmar-campos-lista" role="note">
              <span className="modal-confirmar-campos-rotulo">
                <Pencil size={13} aria-hidden="true" />
                <span>Campos alterados ({camposModificados.size}):</span>
              </span>
              <div className="modal-confirmar-campos-tags">
                {Array.from(camposModificados).map((campo) => (
                  <span key={campo} className="tag-campo-modificado">
                    <Check size={11} aria-hidden="true" />
                    <span>{ROTULOS_CAMPOS[campo] || campo}</span>
                  </span>
                ))}
              </div>
            </div>

            {erroSenha && (
              <div
                className="alerta-erro"
                role="alert"
                data-testid="alerta-erro-confirmar-edicao"
              >
                <AlertCircle
                  className="alerta-icone"
                  size={17}
                  aria-hidden="true"
                />
                <div className="alerta-erro-conteudo">
                  <span>{erroSenha}</span>
                  {conflitoVersao && aoRecarregarCatalogo && (
                    <button
                      type="button"
                      className="btn-secundario btn-arquivo"
                      onClick={() => {
                        void aoRecarregarCatalogo().finally(() => {
                          setEtapaConfirmacao(false);
                          aoFechar();
                        });
                      }}
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      <span>Atualizar dados</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <form onSubmit={aoConfirmarComSenha} noValidate>
              <div className="form-grupo">
                <label htmlFor="editar-objeto-senha" className="form-label">
                  Senha da conta atual
                  <span className="form-obrigatorio" aria-hidden="true">
                    *
                  </span>
                </label>
                <div className="campo-senha-wrap">
                  <input
                    ref={inputSenhaRef}
                    id="editar-objeto-senha"
                    type={mostrarSenha ? 'text' : 'password'}
                    className="form-input campo-senha-input"
                    maxLength={128}
                    value={senhaAtual}
                    onChange={(e) => {
                      setSenhaAtual(e.target.value);
                      if (erroSenha) setErroSenha(null);
                    }}
                    placeholder="Informe sua senha atual"
                    autoComplete="off"
                    aria-invalid={Boolean(erroSenha)}
                    required
                  />
                  <button
                    type="button"
                    className="btn-ver-senha"
                    onClick={() => setMostrarSenha((v) => !v)}
                    aria-label={
                      mostrarSenha ? 'Ocultar senha' : 'Visualizar senha'
                    }
                  >
                    {mostrarSenha ? (
                      <EyeOff size={16} aria-hidden="true" />
                    ) : (
                      <Eye size={16} aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              <div className="alerta-atencao" role="note">
                <AlertTriangle
                  className="alerta-icone"
                  size={16}
                  aria-hidden="true"
                />
                <span>
                  A alteração será registrada permanentemente no histórico de
                  auditoria vinculado ao seu usuário.
                </span>
              </div>

              <div className="modal-acoes">
                <button
                  type="button"
                  className="btn-secundario"
                  disabled={salvando}
                  onClick={() => {
                    setEtapaConfirmacao(false);
                    setSenhaAtual('');
                    setErroSenha(null);
                  }}
                  data-testid="btn-cancelar-confirmar-alteracoes"
                >
                  CANCELAR
                </button>
                <button
                  type="submit"
                  className="btn-primario btn-com-icone"
                  disabled={salvando}
                  data-testid="btn-confirmar-e-salvar-alteracoes"
                >
                  {salvando ? (
                    <Loader2
                      size={15}
                      className="girar-icone"
                      aria-hidden="true"
                    />
                  ) : (
                    <Save size={15} aria-hidden="true" />
                  )}
                  <span>
                    {salvando ? 'SALVANDO...' : 'CONFIRMAR E SALVAR'}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>,
    document.body
  );
}
