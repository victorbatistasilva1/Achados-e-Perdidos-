import {
  AlertCircle,
  Check,
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  MapPin,
  PackagePlus,
  SlidersHorizontal,
  Tag,
  UserCheck,
} from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  LOCAIS_OPCOES,
  TURNOS_OPCOES,
  VINCULOS_ENCONTRADO_POR,
  type LocalAchado,
  type NovoItemInput,
  type TipoEncontradoPor,
  type Turno,
} from '../types/sigap';
import { comprimirImagemParaDataUrl } from '../services/sigapRepo';
import {
  MENSAGEM_FOTO_OBRIGATORIA,
  detectarTipoImagemPorBytes,
  ehFotoRealValida,
  obterDataHojeISO,
  validarNovoItem,
} from '../utils/sigapLogic';
import {
  SinalFerroviarioSucesso,
  TrilhaEtapasFerroviaria,
} from './GrafismosSigap';

interface FormularioObjetoProps {
  servidorPadrao: string;
  aoRegistrar: (dados: NovoItemInput, arquivoFoto?: File | null) => Promise<string | void>;
}

/**
 * Formulário da coluna esquerda organizado em grupos lógicos
 * para registrar novos objetos encontrados na Secretaria Acadêmica.
 */
export function FormularioObjeto({
  servidorPadrao,
  aoRegistrar,
}: FormularioObjetoProps) {
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [local, setLocal] = useState<LocalAchado | ''>('');
  const [localOutro, setLocalOutro] = useState('');
  const [dataAchado, setDataAchado] = useState(() => obterDataHojeISO());
  const [sala, setSala] = useState('');
  const [turno, setTurno] = useState<Turno | ''>('');
  const [encontradoPor, setEncontradoPor] = useState('');
  const [encontradoPorTipo, setEncontradoPorTipo] = useState<TipoEncontradoPor | ''>('');
  const [encontradoPorMatricula, setEncontradoPorMatricula] = useState('');
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string>('');
  const [fotoDataUrl, setFotoDataUrl] = useState<string>('');
  const [processandoFoto, setProcessandoFoto] = useState(false);
  const [erros, setErros] = useState<Partial<Record<keyof NovoItemInput, string>>>({});
  const [erroEnvio, setErroEnvio] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);
  const [expandidoMobile, setExpandidoMobile] = useState(false);
  const inputFileRef = useRef<HTMLInputElement | null>(null);
  const timerSucessoRef = useRef<number | null>(null);
  const enviandoRef = useRef(false);

  const previewUrlRef = useRef<string>('');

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
      if (timerSucessoRef.current) {
        window.clearTimeout(timerSucessoRef.current);
      }
      revogarPreviewUrl();
    };
  }, []);

  async function aoSelecionarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) {
      revogarPreviewUrl();
      setArquivoFoto(null);
      setPreviewFoto('');
      setFotoDataUrl('');
      return;
    }

    if (
      arquivo.type &&
      !['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(
        arquivo.type.toLowerCase()
      )
    ) {
      revogarPreviewUrl();
      setArquivoFoto(null);
      setPreviewFoto('');
      setFotoDataUrl('');
      setErros((prev) => ({
        ...prev,
        fotoUrl: 'Selecione apenas imagens nos formatos PNG, JPEG ou WebP.',
      }));
      if (inputFileRef.current) inputFileRef.current.value = '';
      return;
    }

    if (arquivo.size > 4 * 1024 * 1024) {
      revogarPreviewUrl();
      setArquivoFoto(null);
      setPreviewFoto('');
      setFotoDataUrl('');
      setErros((prev) => ({ ...prev, fotoUrl: 'A foto deve ter no máximo 4 MB.' }));
      if (inputFileRef.current) inputFileRef.current.value = '';
      return;
    }

    setProcessandoFoto(true);
    setErros((prev) => ({ ...prev, fotoUrl: undefined }));
    setErroEnvio(null);

    try {
      const buf = await arquivo.slice(0, 16).arrayBuffer();
      const tipoReal = detectarTipoImagemPorBytes(new Uint8Array(buf));
      if (!tipoReal) {
        revogarPreviewUrl();
        setArquivoFoto(null);
        setPreviewFoto('');
        setFotoDataUrl('');
        setErros((prev) => ({
          ...prev,
          fotoUrl: 'Arquivo inválido. Selecione uma foto PNG, JPEG ou WebP autêntica.',
        }));
        if (inputFileRef.current) inputFileRef.current.value = '';
        return;
      }

      const dataUrlComprimida = await comprimirImagemParaDataUrl(arquivo);
      if (!ehFotoRealValida(dataUrlComprimida)) {
        revogarPreviewUrl();
        setArquivoFoto(null);
        setPreviewFoto('');
        setFotoDataUrl('');
        setErros((prev) => ({
          ...prev,
          fotoUrl: 'A imagem selecionada não pôde ser validada como fotografia real.',
        }));
        if (inputFileRef.current) inputFileRef.current.value = '';
        return;
      }

      setArquivoFoto(arquivo);
      setFotoDataUrl(dataUrlComprimida);
      revogarPreviewUrl();
      const urlObjeto = URL.createObjectURL(arquivo);
      previewUrlRef.current = urlObjeto;
      setPreviewFoto(urlObjeto);
    } catch (err) {
      revogarPreviewUrl();
      setArquivoFoto(null);
      setPreviewFoto('');
      setFotoDataUrl('');
      setErros((prev) => ({
        ...prev,
        fotoUrl:
          err instanceof Error
            ? err.message
            : 'Não foi possível validar e preparar o arquivo selecionado.',
      }));
      if (inputFileRef.current) inputFileRef.current.value = '';
    } finally {
      setProcessandoFoto(false);
    }
  }

  function limparFoto() {
    revogarPreviewUrl();
    setArquivoFoto(null);
    setPreviewFoto('');
    setFotoDataUrl('');
    setErros((prev) => ({
      ...prev,
      fotoUrl: MENSAGEM_FOTO_OBRIGATORIA,
    }));
    if (inputFileRef.current) {
      inputFileRef.current.value = '';
    }
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    if (enviandoRef.current || processandoFoto) return;
    setMensagemSucesso(null);
    setErroEnvio(null);

    const payload: NovoItemInput = {
      nome,
      descricao,
      local,
      localOutro: local === 'Outro' ? localOutro : '',
      sala,
      turno,
      dataAchado,
      encontradoPor,
      encontradoPorTipo,
      encontradoPorMatricula:
        encontradoPorTipo === 'Aluno' ? encontradoPorMatricula : '',
      fotoUrl: fotoDataUrl,
    };

    const validacao = validarNovoItem(payload);
    if (!validacao.valido) {
      setErros(validacao.erros);
      setExpandidoMobile(true);
      return;
    }

    setErros({});
    enviandoRef.current = true;
    setEnviando(true);
    try {
      const codigoGerado = await aoRegistrar(payload, arquivoFoto);
      setNome('');
      setDescricao('');
      setLocal('');
      setLocalOutro('');
      setSala('');
      setTurno('');
      setEncontradoPor('');
      setEncontradoPorTipo('');
      setEncontradoPorMatricula('');
      setDataAchado(obterDataHojeISO());
      revogarPreviewUrl();
      setArquivoFoto(null);
      setPreviewFoto('');
      setFotoDataUrl('');
      if (inputFileRef.current) {
        inputFileRef.current.value = '';
      }

      const textoSucesso = codigoGerado
        ? `Objeto catalogado com o código ${codigoGerado}. Fotografia enviada e vinculada com sucesso.`
        : 'Objeto registrado no catálogo da Sala D3 com fotografia vinculada.';
      setMensagemSucesso(textoSucesso);
      if (timerSucessoRef.current) {
        window.clearTimeout(timerSucessoRef.current);
      }
      timerSucessoRef.current = window.setTimeout(() => {
        setMensagemSucesso(null);
      }, 5000);
    } catch (err) {
      setErroEnvio(
        err instanceof Error
          ? err.message
          : 'Não foi possível registrar o objeto. Tente novamente.'
      );
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  const etapa1Completa = nome.trim().length >= 2 && ehFotoRealValida(fotoDataUrl);
  const etapa2Completa = descricao.trim().length > 0;
  const etapa3Completa = Boolean(
    local && dataAchado && turno && (local !== 'Outro' || localOutro.trim().length > 0)
  );
  const etapa4Completa = Boolean(encontradoPorTipo);
  const formularioProntoParaEnvio = Boolean(
    etapa1Completa && etapa3Completa && etapa4Completa
  );

  const etapasTrilho = [
    { id: 'obj', numero: '01', rotulo: 'Objeto e foto', concluida: etapa1Completa, ativa: !etapa1Completa },
    { id: 'det', numero: '02', rotulo: 'Detalhes', concluida: etapa2Completa, ativa: etapa1Completa && !etapa3Completa },
    { id: 'loc', numero: '03', rotulo: 'Local', concluida: etapa3Completa, ativa: etapa1Completa && etapa3Completa && !etapa4Completa },
    { id: 'reg', numero: '04', rotulo: 'Registro', concluida: etapa4Completa, ativa: etapa4Completa },
  ];

  return (
    <aside
      className={`painel-formulario ${
        expandidoMobile ? 'painel-formulario-expandido' : 'painel-formulario-recolhido'
      }`}
      aria-labelledby="titulo-registrar"
    >
      <div className="painel-titulo-linha">
        <div className="painel-titulo-grupo">
          <span className="painel-titulo-icone" aria-hidden="true">
            <PackagePlus size={18} />
          </span>
          <div>
            <h2 id="titulo-registrar" className="painel-titulo">
              Registrar objeto encontrado
            </h2>
            <p className="painel-subtitulo-form">
              Catalogação oficial da SEAC e COAPAC
            </p>
          </div>
        </div>

        <button
          type="button"
          className="form-mobile-toggle"
          onClick={() => setExpandidoMobile((v) => !v)}
          aria-expanded={expandidoMobile}
          aria-controls="form-objeto-corpo"
          data-testid="btn-toggle-formulario-mobile"
        >
          <span>{expandidoMobile ? 'Recolher' : 'Expandir'}</span>
          {expandidoMobile ? (
            <ChevronUp size={15} aria-hidden="true" />
          ) : (
            <ChevronDown size={15} aria-hidden="true" />
          )}
        </button>
      </div>

      <div id="form-objeto-corpo" className="form-mobile-corpo">
        <TrilhaEtapasFerroviaria
          etapas={etapasTrilho}
          compacto
          className="form-trilho-etapas-sigap"
        />

        {mensagemSucesso && (
          <div className="form-sucesso-inline" role="status" aria-live="polite">
            <SinalFerroviarioSucesso tamanho={19} />
            <span>{mensagemSucesso}</span>
          </div>
        )}

        <form onSubmit={aoEnviar} noValidate>
        {/* Seção 1 — Identificação do objeto */}
        <div className={`form-secao ${etapa1Completa ? 'form-secao-completa' : ''}`}>
          <div className="form-secao-cabecalho">
            <h3 className="form-secao-titulo">
              <span className="form-secao-passo" aria-hidden="true">01</span>
              <Tag size={14} aria-hidden="true" />
              <span>Identificação do objeto</span>
            </h3>
            <span
              className={`form-secao-status ${
                etapa1Completa ? 'form-secao-status-ok' : ''
              }`}
            >
              {etapa1Completa ? (
                <>
                  <Check size={11} aria-hidden="true" />
                  <span>Concluída</span>
                </>
              ) : (
                'Obrigatória'
              )}
            </span>
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-objeto" className="form-label">
              Objeto<span className="form-obrigatorio" aria-hidden="true">*</span>
            </label>
            <input
              id="campo-objeto"
              type="text"
              className={`form-input ${
                nome.trim().length >= 2 && !erros.nome ? 'form-campo-valido' : ''
              }`}
              maxLength={60}
              value={nome}
              onChange={(e) => {
                setNome(e.target.value);
                if (erros.nome) setErros((prev) => ({ ...prev, nome: undefined }));
              }}
              placeholder="Ex.: Garrafa térmica azul"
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

          <div className="form-grupo">
            <label htmlFor="campo-foto" className="form-label">
              Fotografia do objeto<span className="form-obrigatorio" aria-hidden="true">*</span>{' '}
              <span className="form-opcional">(PNG, JPEG ou WebP · até 4 MB)</span>
            </label>
            <div className="foto-campo">
              <input
                ref={inputFileRef}
                id="campo-foto"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                aria-required="true"
                aria-invalid={Boolean(erros.fotoUrl)}
                onChange={aoSelecionarFoto}
              />
              <div
                className={`foto-controle ${
                  erros.fotoUrl
                    ? 'foto-controle-erro'
                    : fotoDataUrl
                      ? 'foto-controle-valida'
                      : ''
                }`.trim()}
              >
                <button
                  type="button"
                  className="btn-secundario btn-arquivo"
                  disabled={processandoFoto || enviando}
                  onClick={() => inputFileRef.current?.click()}
                  data-testid="btn-selecionar-foto-cadastro"
                >
                  {processandoFoto ? (
                    <Loader2 size={15} className="girar-icone" aria-hidden="true" />
                  ) : (
                    <ImagePlus size={15} aria-hidden="true" />
                  )}
                  <span>
                    {processandoFoto
                      ? 'Processando...'
                      : previewFoto
                        ? 'Substituir foto'
                        : 'Selecionar foto'}
                  </span>
                </button>
                <span className="foto-nome-arquivo">
                  {processandoFoto
                    ? 'Validando e preparando fotografia...'
                    : arquivoFoto
                      ? arquivoFoto.name
                      : 'Obrigatório anexar fotografia real do objeto'}
                </span>
              </div>
              {previewFoto && (
                <div className="foto-preview-caixa">
                  <div className="foto-preview-info">
                    <img
                      src={previewFoto}
                      alt="Pré-visualização do objeto selecionado"
                      className="foto-preview-img"
                      referrerPolicy="no-referrer"
                    />
                    <span className="foto-preview-dica">
                      Fotografia validada e pronta para envio
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-remover-foto"
                    disabled={enviando || processandoFoto}
                    onClick={limparFoto}
                  >
                    Remover
                  </button>
                </div>
              )}
            </div>
            {erros.fotoUrl && (
              <p className="form-erro" role="alert" data-testid="erro-foto-cadastro">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.fotoUrl}</span>
              </p>
            )}
          </div>
        </div>

        {/* Seção 2 — Características */}
        <div className={`form-secao ${etapa2Completa ? 'form-secao-completa' : ''}`}>
          <div className="form-secao-cabecalho">
            <h3 className="form-secao-titulo">
              <span className="form-secao-passo" aria-hidden="true">02</span>
              <SlidersHorizontal size={14} aria-hidden="true" />
              <span>Características</span>
            </h3>
            <span
              className={`form-secao-status ${
                etapa2Completa ? 'form-secao-status-ok' : ''
              }`}
            >
              {etapa2Completa ? (
                <>
                  <Check size={11} aria-hidden="true" />
                  <span>Preenchida</span>
                </>
              ) : (
                'Opcional'
              )}
            </span>
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-descricao" className="form-label">
              Descrição detalhada <span className="form-opcional">(opcional)</span>
            </label>
            <textarea
              id="campo-descricao"
              className="form-textarea"
              rows={2}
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
        </div>

        {/* Seção 3 — Localização */}
        <div className={`form-secao ${etapa3Completa ? 'form-secao-completa' : ''}`}>
          <div className="form-secao-cabecalho">
            <h3 className="form-secao-titulo">
              <span className="form-secao-passo" aria-hidden="true">03</span>
              <MapPin size={14} aria-hidden="true" />
              <span>Localização e data</span>
            </h3>
            <span
              className={`form-secao-status ${
                etapa3Completa ? 'form-secao-status-ok' : ''
              }`}
            >
              {etapa3Completa ? (
                <>
                  <Check size={11} aria-hidden="true" />
                  <span>Concluída</span>
                </>
              ) : (
                'Obrigatória'
              )}
            </span>
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-local" className="form-label">
              Local onde foi encontrado<span className="form-obrigatorio" aria-hidden="true">*</span>
            </label>
            <select
              id="campo-local"
              className={`form-select ${
                Boolean(local) && !erros.local ? 'form-campo-valido' : ''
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
                if (erros.local) setErros((prev) => ({ ...prev, local: undefined }));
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
                <label htmlFor="campo-local-outro" className="form-label form-label-sub">
                  Qual foi o local?<span className="form-obrigatorio" aria-hidden="true">*</span>
                </label>
                <input
                  id="campo-local-outro"
                  type="text"
                  className={`form-input ${
                    localOutro.trim().length > 0 && !erros.localOutro
                      ? 'form-campo-valido'
                      : ''
                  }`}
                  maxLength={80}
                  value={localOutro}
                  onChange={(e) => {
                    setLocalOutro(e.target.value);
                    if (erros.localOutro) {
                      setErros((prev) => ({ ...prev, localOutro: undefined }));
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

          <div className="form-linha-dupla">
            <div>
              <label htmlFor="campo-data" className="form-label">
                Data do achado<span className="form-obrigatorio" aria-hidden="true">*</span>
              </label>
              <input
                id="campo-data"
                type="date"
                className={`form-input ${
                  Boolean(dataAchado) && !erros.dataAchado ? 'form-campo-valido' : ''
                }`}
                value={dataAchado}
                onChange={(e) => {
                  setDataAchado(e.target.value);
                  if (erros.dataAchado) setErros((prev) => ({ ...prev, dataAchado: undefined }));
                }}
                aria-invalid={Boolean(erros.dataAchado)}
                required
              />
              {erros.dataAchado && (
                <p className="form-erro" role="alert">
                  <AlertCircle size={14} aria-hidden="true" />
                  <span>{erros.dataAchado}</span>
                </p>
              )}
            </div>

            <div>
              <label htmlFor="campo-sala" className="form-label">
                Sala <span className="form-opcional">(opcional)</span>
              </label>
              <input
                id="campo-sala"
                type="text"
                className="form-input"
                maxLength={30}
                value={sala}
                onChange={(e) => setSala(e.target.value)}
                placeholder="Ex.: D3"
              />
            </div>
          </div>

          <div className="form-grupo">
            <span id="rotulo-turno" className="form-label">
              Turno<span className="form-obrigatorio" aria-hidden="true">*</span>
            </span>
            <div
              className="turnos-grupo"
              role="radiogroup"
              aria-labelledby="rotulo-turno"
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
                    className={`btn-turno ${selecionado ? 'btn-turno-ativo' : ''}`}
                    onClick={() => {
                      setTurno(opcao);
                      if (erros.turno) setErros((prev) => ({ ...prev, turno: undefined }));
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
        </div>

        {/* Seção 4 — Registro e situação */}
        <div className={`form-secao ${etapa4Completa ? 'form-secao-completa' : ''}`}>
          <div className="form-secao-cabecalho">
            <h3 className="form-secao-titulo">
              <span className="form-secao-passo" aria-hidden="true">04</span>
              <UserCheck size={14} aria-hidden="true" />
              <span>Registro e situação</span>
            </h3>
            <span
              className={`form-secao-status ${
                etapa4Completa ? 'form-secao-status-ok' : ''
              }`}
            >
              {etapa4Completa ? (
                <>
                  <Check size={11} aria-hidden="true" />
                  <span>Concluída</span>
                </>
              ) : (
                'Obrigatória'
              )}
            </span>
          </div>

          <div className="form-grupo">
            <label htmlFor="campo-encontrado-por" className="form-label">
              Encontrado por <span className="form-opcional">(nome, opcional)</span>
            </label>
            <input
              id="campo-encontrado-por"
              type="text"
              className="form-input"
              maxLength={80}
              value={encontradoPor}
              onChange={(e) => setEncontradoPor(e.target.value)}
              placeholder="Ex.: Maria Oliveira"
            />

            <div className="vinculo-grupo-wrap">
              <span id="rotulo-vinculo" className="form-label form-label-sub">
                Vínculo de quem encontrou<span className="form-obrigatorio" aria-hidden="true">*</span>
              </span>
              <div
                className="turnos-grupo"
                role="radiogroup"
                aria-labelledby="rotulo-vinculo"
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
                      className={`btn-turno ${selecionado ? 'btn-turno-ativo' : ''}`}
                      onClick={() => {
                        setEncontradoPorTipo(opcao);
                        if (erros.encontradoPorTipo) {
                          setErros((prev) => ({
                            ...prev,
                            encontradoPorTipo: undefined,
                          }));
                        }
                        if (opcao !== 'Aluno') {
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
                <label
                  htmlFor="campo-encontrado-matricula"
                  className="form-label form-label-sub"
                >
                  Matrícula do aluno <span className="form-opcional">(opcional)</span>
                </label>
                <input
                  id="campo-encontrado-matricula"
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
              </div>
            )}
          </div>

          <p className="form-registro-automatico" data-testid="registro-automatico-info">
            Registro vinculado automaticamente a <strong>{servidorPadrao}</strong>.
          </p>

          <p className="form-situacao-inicial">
            Situação inicial após salvar: <strong>Aguardando dono na sala D3</strong>.
          </p>
        </div>

        {erroEnvio && (
          <div className="alerta-erro" role="alert">
            <AlertCircle className="alerta-icone" size={17} aria-hidden="true" />
            <span>{erroEnvio}</span>
          </div>
        )}

        <div className="form-submit-area">
          <button
            type="submit"
            className="btn-primario btn-com-icone"
            disabled={enviando || processandoFoto || !formularioProntoParaEnvio}
            data-testid="btn-registrar-objeto"
          >
            {enviando ? (
              <Loader2 size={17} className="girar-icone" aria-hidden="true" />
            ) : (
              <PackagePlus size={17} aria-hidden="true" />
            )}
            <span>
              {enviando
                ? 'Enviando foto e registrando...'
                : processandoFoto
                  ? 'Preparando fotografia...'
                  : 'Registrar objeto'}
            </span>
          </button>
          <p className="form-nota-obrigatorios">
            Campos marcados com <span className="form-obrigatorio">*</span> (incluindo fotografia) são obrigatórios.
          </p>
        </div>
      </form>
      </div>
    </aside>
  );
}
