import { AlertCircle, ImagePlus, PackagePlus } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  LOCAIS_OPCOES,
  TURNOS_OPCOES,
  VINCULOS_ENCONTRADO_POR,
  type LocalAchado,
  type NovoItemInput,
  type TipoEncontradoPor,
  type Turno,
} from '../types/sigap';
import { obterDataHojeISO, validarNovoItem } from '../utils/sigapLogic';

interface FormularioObjetoProps {
  servidorPadrao: string;
  aoRegistrar: (dados: NovoItemInput, arquivoFoto?: File | null) => Promise<void>;
}

/**
 * Formulário fixo da coluna esquerda para registrar novos objetos encontrados.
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
  const [registradoPor, setRegistradoPor] = useState(servidorPadrao);
  const [arquivoFoto, setArquivoFoto] = useState<File | null>(null);
  const [previewFoto, setPreviewFoto] = useState<string>('');
  const [erros, setErros] = useState<Partial<Record<keyof NovoItemInput, string>>>({});
  const [enviando, setEnviando] = useState(false);
  const inputFileRef = useRef<HTMLInputElement | null>(null);

  function aoSelecionarFoto(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0];
    if (!arquivo) {
      setArquivoFoto(null);
      setPreviewFoto('');
      return;
    }

    if (!arquivo.type.startsWith('image/')) {
      setErros((prev) => ({ ...prev, fotoUrl: 'Selecione um arquivo de imagem válido.' }));
      return;
    }

    if (arquivo.size > 4 * 1024 * 1024) {
      setErros((prev) => ({ ...prev, fotoUrl: 'A foto deve ter no máximo 4 MB.' }));
      return;
    }

    setErros((prev) => ({ ...prev, fotoUrl: undefined }));
    setArquivoFoto(arquivo);

    const leitor = new FileReader();
    leitor.onload = () => {
      setPreviewFoto(String(leitor.result || ''));
    };
    leitor.readAsDataURL(arquivo);
  }

  function limparFoto() {
    setArquivoFoto(null);
    setPreviewFoto('');
    if (inputFileRef.current) {
      inputFileRef.current.value = '';
    }
  }

  async function aoEnviar(evento: FormEvent) {
    evento.preventDefault();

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
      registradoPor: registradoPor.trim() || servidorPadrao,
    };

    const validacao = validarNovoItem(payload);
    if (!validacao.valido) {
      setErros(validacao.erros);
      return;
    }

    setErros({});
    setEnviando(true);
    try {
      await aoRegistrar(payload, arquivoFoto);
      setNome('');
      setDescricao('');
      setLocal('');
      setLocalOutro('');
      setSala('');
      setTurno('');
      setEncontradoPor('');
      setEncontradoPorTipo('');
      setEncontradoPorMatricula('');
      setRegistradoPor(servidorPadrao);
      setDataAchado(obterDataHojeISO());
      limparFoto();
    } finally {
      setEnviando(false);
    }
  }

  return (
    <aside className="painel-formulario" aria-labelledby="titulo-registrar">
      <div className="painel-titulo-linha">
        <span className="painel-titulo-icone" aria-hidden="true">
          <PackagePlus size={18} />
        </span>
        <h2 id="titulo-registrar" className="painel-titulo">
          Registrar objeto encontrado
        </h2>
      </div>

      <form onSubmit={aoEnviar} noValidate>
        <div className="form-grupo">
          <label htmlFor="campo-objeto" className="form-label">
            Objeto
          </label>
          <input
            id="campo-objeto"
            type="text"
            className="form-input"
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
          <span className="form-contador-chars">{nome.length}/60</span>
          {erros.nome && (
            <p className="form-erro" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{erros.nome}</span>
            </p>
          )}
        </div>

        <div className="form-grupo">
          <label htmlFor="campo-descricao" className="form-label">
            Descrição <span className="form-opcional">(opcional)</span>
          </label>
          <textarea
            id="campo-descricao"
            className="form-textarea"
            rows={2}
            maxLength={200}
            value={descricao}
            onChange={(e) => setDescricao(e.target.value)}
            placeholder="Cor, marca, adesivos ou detalhes"
          />
          <span className="form-contador-chars">{descricao.length}/200</span>
        </div>

        <div className="form-grupo">
          <label htmlFor="campo-local" className="form-label">
            Local onde foi encontrado
          </label>
          <select
            id="campo-local"
            className="form-select"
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
                Qual foi o local?
              </label>
              <input
                id="campo-local-outro"
                type="text"
                className="form-input"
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
              Data do achado
            </label>
            <input
              id="campo-data"
              type="date"
              className="form-input"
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
            Turno
          </span>
          <div
            className="turnos-grupo"
            role="radiogroup"
            aria-labelledby="rotulo-turno"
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

        <div className="form-grupo">
          <label htmlFor="campo-registrado-por" className="form-label">
            Servidor que registrou no SIGAP
          </label>
          <input
            id="campo-registrado-por"
            type="text"
            className="form-input"
            maxLength={120}
            value={registradoPor}
            onChange={(e) => setRegistradoPor(e.target.value)}
            placeholder={servidorPadrao}
          />
        </div>

        <div className="form-grupo">
          <label htmlFor="campo-foto" className="form-label">
            Foto do objeto <span className="form-opcional">(opcional)</span>
          </label>
          <div className="foto-campo">
            <input
              ref={inputFileRef}
              id="campo-foto"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={aoSelecionarFoto}
            />
            <div className="foto-controle">
              <button
                type="button"
                className="btn-secundario btn-arquivo"
                onClick={() => inputFileRef.current?.click()}
              >
                <ImagePlus size={15} aria-hidden="true" />
                <span>Selecionar foto</span>
              </button>
              <span className="foto-nome-arquivo">
                {arquivoFoto ? arquivoFoto.name : 'Nenhuma foto selecionada'}
              </span>
            </div>
            {previewFoto && (
              <div className="foto-preview-caixa">
                <img
                  src={previewFoto}
                  alt="Pré-visualização do objeto selecionado"
                  className="foto-preview-img"
                  referrerPolicy="no-referrer"
                />
                <button
                  type="button"
                  className="btn-remover-foto"
                  onClick={limparFoto}
                >
                  Remover foto
                </button>
              </div>
            )}
          </div>
          {erros.fotoUrl && (
            <p className="form-erro" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{erros.fotoUrl}</span>
            </p>
          )}
        </div>

        <button type="submit" className="btn-primario btn-com-icone" disabled={enviando}>
          <PackagePlus size={17} aria-hidden="true" />
          <span>{enviando ? 'Registrando...' : 'Registrar objeto'}</span>
        </button>
      </form>
    </aside>
  );
}
