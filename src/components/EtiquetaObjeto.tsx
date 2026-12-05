import { useState } from 'react';
import type { ItemAchado } from '../types/sigap';
import { formatarDataBR, sanitizarUrlImagem } from '../utils/sigapLogic';

interface EtiquetaObjetoProps {
  item: ItemAchado;
  aoSolicitarDevolucao: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
}

/**
 * Componente visual central: etiqueta física de objeto encontrado.
 */
export function EtiquetaObjeto({ item, aoSolicitarDevolucao }: EtiquetaObjetoProps) {
  const [falhaFoto, setFalhaFoto] = useState(false);
  const devolvido = item.status === 'devolvido';
  const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
  const localExibido = item.sala ? `${item.local} (${item.sala})` : item.local;

  return (
    <article
      className={`etiqueta ${devolvido ? 'etiqueta-devolvido' : 'etiqueta-aguardando'}`}
      aria-label={`${item.codigo} - ${item.nome}`}
    >
      <span className="etiqueta-furo" aria-hidden="true" />

      <div className="etiqueta-topo">
        <span
          className={`etiqueta-carimbo ${
            devolvido ? 'etiqueta-carimbo-devolvido' : 'etiqueta-carimbo-aguardando'
          }`}
        >
          {item.codigo}
        </span>

        <span
          className={`etiqueta-status ${
            devolvido ? 'etiqueta-status-devolvido' : 'etiqueta-status-aguardando'
          }`}
        >
          {devolvido
            ? `Devolvido em ${formatarDataBR(item.devolvidoEm)}`
            : 'Aguardando dono'}
        </span>
      </div>

      {fotoSegura && !falhaFoto && (
        <div className="etiqueta-foto-wrap">
          <img
            src={fotoSegura}
            alt={`Foto do objeto ${item.nome}`}
            className="etiqueta-foto"
            referrerPolicy="no-referrer"
            onError={() => setFalhaFoto(true)}
          />
        </div>
      )}

      <h3 className="etiqueta-nome">{item.nome}</h3>

      {item.descricao && <p className="etiqueta-descricao">{item.descricao}</p>}

      <ul className="etiqueta-detalhes">
        <li>
          <span className="etiqueta-detalhe-rotulo">Local</span>
          <span className="etiqueta-detalhe-valor">{localExibido}</span>
        </li>
        <li>
          <span className="etiqueta-detalhe-rotulo">Turno</span>
          <span className="etiqueta-detalhe-valor">{item.turno}</span>
        </li>
        <li>
          <span className="etiqueta-detalhe-rotulo">Encontrado em</span>
          <span className="etiqueta-detalhe-valor">{formatarDataBR(item.dataAchado)}</span>
        </li>
        {(item.encontradoPor || item.encontradoPorMatricula) && (
          <li>
            <span className="etiqueta-detalhe-rotulo">Encontrado por</span>
            <span className="etiqueta-detalhe-valor">
              {item.encontradoPor && item.encontradoPorMatricula
                ? `${item.encontradoPor} · matrícula ${item.encontradoPorMatricula}`
                : item.encontradoPor || `Matrícula ${item.encontradoPorMatricula}`}
            </span>
          </li>
        )}
        {item.registradoPor && (
          <li>
            <span className="etiqueta-detalhe-rotulo">Registrado por</span>
            <span className="etiqueta-detalhe-valor">{item.registradoPor}</span>
          </li>
        )}
      </ul>

      {devolvido ? (
        <div className="etiqueta-recibo">
          {item.donoNome} · matrícula {item.donoMatricula}
        </div>
      ) : (
        <div className="etiqueta-rodape">
          <button
            type="button"
            className="btn-devolver"
            aria-label={`Devolver objeto ${item.codigo} ${item.nome}`}
            onClick={(e) => aoSolicitarDevolucao(item, e.currentTarget)}
          >
            Devolver objeto
          </button>
        </div>
      )}
    </article>
  );
}
