import {
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  ImageOff,
  MapPin,
  User,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';
import type { ItemAchado } from '../types/sigap';
import {
  formatarDataBR,
  formatarEncontradoPorItem,
  formatarLocalItem,
  sanitizarUrlImagem,
} from '../utils/sigapLogic';

interface EtiquetaObjetoProps {
  item: ItemAchado;
  aoSolicitarDevolucao: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
}

/**
 * Cartão catalográfico moderno para exibição de objeto encontrado ou devolvido.
 */
export function EtiquetaObjeto({ item, aoSolicitarDevolucao }: EtiquetaObjetoProps) {
  const [falhaFoto, setFalhaFoto] = useState(false);
  const devolvido = item.status === 'devolvido';
  const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
  const localExibido = formatarLocalItem(item, true);
  const encontradoPorExibido = formatarEncontradoPorItem(item);

  return (
    <article
      className={`etiqueta ${devolvido ? 'etiqueta-devolvido' : 'etiqueta-aguardando'}`}
      aria-label={`${item.codigo} - ${item.nome}`}
    >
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
          {devolvido ? (
            <CheckCircle2 size={14} aria-hidden="true" />
          ) : (
            <Clock size={14} aria-hidden="true" />
          )}
          <span>
            {devolvido
              ? `Devolvido em ${formatarDataBR(item.devolvidoEm)}`
              : 'Aguardando dono'}
          </span>
        </span>
      </div>

      {fotoSegura && (
        <div className="etiqueta-foto-wrap">
          {!falhaFoto ? (
            <img
              src={fotoSegura}
              alt={`Foto do objeto ${item.nome}`}
              className="etiqueta-foto"
              referrerPolicy="no-referrer"
              onError={() => setFalhaFoto(true)}
            />
          ) : (
            <div
              className="etiqueta-foto-fallback"
              role="img"
              aria-label={`Foto indisponível para ${item.nome}`}
            >
              <ImageOff size={20} aria-hidden="true" />
              <span>Imagem indisponível</span>
            </div>
          )}
        </div>
      )}

      <h3 className="etiqueta-nome">{item.nome}</h3>

      {item.descricao && <p className="etiqueta-descricao">{item.descricao}</p>}

      <ul className="etiqueta-detalhes">
        <li>
          <span className="etiqueta-detalhe-rotulo">
            <MapPin size={13} aria-hidden="true" />
            <span>Local</span>
          </span>
          <span className="etiqueta-detalhe-valor">{localExibido}</span>
        </li>
        <li>
          <span className="etiqueta-detalhe-rotulo">
            <Clock size={13} aria-hidden="true" />
            <span>Turno</span>
          </span>
          <span className="etiqueta-detalhe-valor">{item.turno}</span>
        </li>
        <li>
          <span className="etiqueta-detalhe-rotulo">
            <Calendar size={13} aria-hidden="true" />
            <span>Encontrado em</span>
          </span>
          <span className="etiqueta-detalhe-valor">{formatarDataBR(item.dataAchado)}</span>
        </li>
        {(encontradoPorExibido || item.encontradoPorMatricula) && (
          <li>
            <span className="etiqueta-detalhe-rotulo">
              <User size={13} aria-hidden="true" />
              <span>Encontrado por</span>
            </span>
            <span className="etiqueta-detalhe-valor">
              {encontradoPorExibido && item.encontradoPorMatricula
                ? `${encontradoPorExibido} · matrícula ${item.encontradoPorMatricula}`
                : encontradoPorExibido || `Matrícula ${item.encontradoPorMatricula}`}
            </span>
          </li>
        )}
        {item.registradoPor && (
          <li>
            <span className="etiqueta-detalhe-rotulo">
              <UserCheck size={13} aria-hidden="true" />
              <span>Registrado por</span>
            </span>
            <span className="etiqueta-detalhe-valor">{item.registradoPor}</span>
          </li>
        )}
      </ul>

      {devolvido ? (
        <div className="etiqueta-recibo">
          <span className="etiqueta-recibo-rotulo">Entregue para</span>
          <span className="etiqueta-recibo-valor">
            {item.donoNome} · matrícula {item.donoMatricula}
          </span>
        </div>
      ) : (
        <div className="etiqueta-rodape">
          <button
            type="button"
            className="btn-devolver"
            aria-label={`Devolver objeto ${item.codigo} ${item.nome}`}
            onClick={(e) => aoSolicitarDevolucao(item, e.currentTarget)}
          >
            <span>Devolver objeto</span>
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </div>
      )}
    </article>
  );
}
