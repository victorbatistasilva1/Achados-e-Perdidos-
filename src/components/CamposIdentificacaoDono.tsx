import { AlertCircle } from 'lucide-react';
import type { RefObject } from 'react';
import { VINCULOS_DONO, type TipoDono } from '../types/sigap';
import { formatarCpf } from '../utils/sigapLogic';

export interface ErrosIdentificacaoDono {
  donoTipo?: string;
  donoNome?: string;
  donoMatricula?: string;
  donoCpf?: string;
  donoContato?: string;
}

interface CamposIdentificacaoDonoProps {
  idPrefixo: string;
  rotuloVinculo: string;
  donoTipo: TipoDono | '';
  donoNome: string;
  donoMatricula: string;
  donoCpf: string;
  donoContato: string;
  erros?: ErrosIdentificacaoDono;
  mensagemVinculoSemNumero: string;
  nomePlaceholder?: string;
  matriculaPlaceholder?: string;
  limparMatriculaDigitada?: boolean;
  primeiroVinculoRef?: RefObject<HTMLButtonElement | null>;
  aoSelecionarTipo: (opcao: TipoDono) => void;
  aoMudarNome: (valor: string) => void;
  aoMudarMatricula: (valor: string) => void;
  aoMudarCpf: (valor: string) => void;
  aoMudarContato: (valor: string) => void;
}

/**
 * Conjunto reutilizável de campos de vínculo e identificação do proprietário
 * (Aluno, Servidor, Terceirizado e Público externo), compartilhado pelos fluxos
 * de alegação pública e confirmação de devolução na Sala D3.
 */
export function CamposIdentificacaoDono({
  idPrefixo,
  rotuloVinculo,
  donoTipo,
  donoNome,
  donoMatricula,
  donoCpf,
  donoContato,
  erros = {},
  mensagemVinculoSemNumero,
  nomePlaceholder = 'Ex.: Maria Oliveira da Silva',
  matriculaPlaceholder = 'Ex.: 20241012345',
  limparMatriculaDigitada = false,
  primeiroVinculoRef,
  aoSelecionarTipo,
  aoMudarNome,
  aoMudarMatricula,
  aoMudarCpf,
  aoMudarContato,
}: CamposIdentificacaoDonoProps) {
  const idRotuloVinculo = `${idPrefixo}-rotulo-vinculo`;
  const idNome = `${idPrefixo}-nome`;
  const idMatricula = `${idPrefixo}-matricula`;
  const idCpf = `${idPrefixo}-cpf`;
  const idContato = `${idPrefixo}-contato`;

  return (
    <>
      <div className="form-grupo">
        <span id={idRotuloVinculo} className="form-label">
          {rotuloVinculo}
          <span className="form-obrigatorio" aria-hidden="true">
            *
          </span>
        </span>
        <div
          className="turnos-grupo turnos-grupo-quatro"
          role="radiogroup"
          aria-labelledby={idRotuloVinculo}
          aria-required="true"
        >
          {VINCULOS_DONO.map((opcao, indice) => {
            const selecionado = donoTipo === opcao;
            return (
              <button
                key={opcao}
                ref={indice === 0 ? primeiroVinculoRef : undefined}
                type="button"
                role="radio"
                aria-checked={selecionado}
                className={`btn-turno ${selecionado ? 'btn-turno-ativo' : ''}`}
                onClick={() => aoSelecionarTipo(opcao)}
                data-testid={`${idPrefixo}-vinculo-${opcao
                  .toLowerCase()
                  .normalize('NFD')
                  .replace(/[\u0300-\u036f]/g, '')
                  .replace(/\s+/g, '-')}`}
              >
                {opcao}
              </button>
            );
          })}
        </div>
        {erros.donoTipo && (
          <p className="form-erro" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{erros.donoTipo}</span>
          </p>
        )}
      </div>

      <div className="form-grupo">
        <label htmlFor={idNome} className="form-label">
          Nome completo
          <span className="form-obrigatorio" aria-hidden="true">
            *
          </span>
        </label>
        <input
          id={idNome}
          type="text"
          className={`form-input ${
            donoNome.trim().length >= 3 && !erros.donoNome ? 'form-campo-valido' : ''
          }`.trim()}
          maxLength={80}
          value={donoNome}
          onChange={(e) => aoMudarNome(e.target.value)}
          placeholder={nomePlaceholder}
          autoComplete="name"
          aria-invalid={Boolean(erros.donoNome)}
          required
        />
        {erros.donoNome && (
          <p className="form-erro" role="alert">
            <AlertCircle size={14} aria-hidden="true" />
            <span>{erros.donoNome}</span>
          </p>
        )}
      </div>

      {donoTipo === 'Aluno' && (
        <div className="form-grupo form-subcampo-animado">
          <label htmlFor={idMatricula} className="form-label">
            Matrícula
            <span className="form-obrigatorio" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id={idMatricula}
            type="text"
            inputMode="numeric"
            className={`form-input ${
              donoMatricula.trim().length >= 5 && !erros.donoMatricula
                ? 'form-campo-valido'
                : ''
            }`.trim()}
            maxLength={15}
            value={donoMatricula}
            onChange={(e) =>
              aoMudarMatricula(
                limparMatriculaDigitada
                  ? e.target.value.replace(/\D/g, '')
                  : e.target.value
              )
            }
            placeholder={matriculaPlaceholder}
            autoComplete="off"
            aria-invalid={Boolean(erros.donoMatricula)}
            required
          />
          {erros.donoMatricula && (
            <p className="form-erro" role="alert">
              <AlertCircle size={14} aria-hidden="true" />
              <span>{erros.donoMatricula}</span>
            </p>
          )}
        </div>
      )}

      {donoTipo === 'Público externo' && (
        <div className="form-subcampo-animado">
          <div className="form-grupo">
            <label htmlFor={idCpf} className="form-label">
              CPF
              <span className="form-obrigatorio" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={idCpf}
              type="text"
              inputMode="numeric"
              className={`form-input ${
                donoCpf.replace(/\D/g, '').length === 11 && !erros.donoCpf
                  ? 'form-campo-valido'
                  : ''
              }`.trim()}
              maxLength={14}
              value={donoCpf}
              onChange={(e) => aoMudarCpf(formatarCpf(e.target.value))}
              placeholder="000.000.000-00"
              autoComplete="off"
              aria-invalid={Boolean(erros.donoCpf)}
              required
            />
            {erros.donoCpf && (
              <p className="form-erro" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.donoCpf}</span>
              </p>
            )}
          </div>

          <div className="form-grupo">
            <label htmlFor={idContato} className="form-label">
              Contato (e-mail ou telefone)
              <span className="form-obrigatorio" aria-hidden="true">
                *
              </span>
            </label>
            <input
              id={idContato}
              type="text"
              className={`form-input ${
                donoContato.trim().length >= 5 && !erros.donoContato
                  ? 'form-campo-valido'
                  : ''
              }`.trim()}
              maxLength={160}
              value={donoContato}
              onChange={(e) => aoMudarContato(e.target.value)}
              placeholder="Ex.: nome@exemplo.com ou (84) 99999-9999"
              aria-invalid={Boolean(erros.donoContato)}
              required
            />
            {erros.donoContato && (
              <p className="form-erro" role="alert">
                <AlertCircle size={14} aria-hidden="true" />
                <span>{erros.donoContato}</span>
              </p>
            )}
          </div>
        </div>
      )}

      {(donoTipo === 'Servidor' || donoTipo === 'Terceirizado') && (
        <p className="form-situacao-inicial form-subcampo-animado">
          {mensagemVinculoSemNumero}
        </p>
      )}
    </>
  );
}
