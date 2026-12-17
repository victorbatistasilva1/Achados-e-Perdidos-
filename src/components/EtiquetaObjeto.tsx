import {
  ArrowUpRight,
  Calendar,
  Clock,
  ImageOff,
  Instagram,
  MapPin,
  Pencil,
  Trash2,
  User,
  UserCheck,
  ZoomIn,
} from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import type { ItemAchado } from '../types/sigap';
import { obterStatusDownloadInstagram } from '../utils/instagramLogic';
import {
  formatarDataBR,
  formatarDonoItemSeguro,
  formatarEncontradoPorItem,
  formatarLocalItem,
  mascararMatricula,
  sanitizarUrlImagem,
} from '../utils/sigapLogic';

interface EtiquetaObjetoProps {
  item: ItemAchado;
  podeVerDadosSensiveis?: boolean;
  podeEditar?: boolean;
  podeExcluir?: boolean;
  podeAbrirInstagram?: boolean;
  aoSolicitarDevolucao: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
  aoSolicitarEdicao?: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
  aoSolicitarExclusao?: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
  aoAbrirCentralInstagram?: (item: ItemAchado, elementoOrigem: HTMLButtonElement) => void;
  aoAmpliarFoto?: (
    item: ItemAchado,
    fotoUrl: string,
    elementoOrigem: HTMLButtonElement
  ) => void;
}

/**
 * Cartão catalográfico institucional para exibição de objeto encontrado ou devolvido,
 * com hierarquia clara, categoria de localização, fotografia ampliável e estado semântico.
 */
export const EtiquetaObjeto = memo(function EtiquetaObjeto({
  item,
  podeVerDadosSensiveis = true,
  podeEditar = false,
  podeExcluir = false,
  podeAbrirInstagram = false,
  aoSolicitarDevolucao,
  aoSolicitarEdicao,
  aoSolicitarExclusao,
  aoAbrirCentralInstagram,
  aoAmpliarFoto,
}: EtiquetaObjetoProps) {
  const [falhaFoto, setFalhaFoto] = useState(false);
  const [recemDevolvido, setRecemDevolvido] = useState(false);
  const statusAnteriorRef = useRef(item.status);
  const devolvido = item.status === 'devolvido';

  useEffect(() => {
    const statusAnterior = statusAnteriorRef.current;
    statusAnteriorRef.current = item.status;

    if (statusAnterior !== 'devolvido' && item.status === 'devolvido') {
      setRecemDevolvido(true);
      const timer = window.setTimeout(() => {
        setRecemDevolvido(false);
      }, 1250);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [item.status]);

  const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
  const localExibido = formatarLocalItem(item, true);
  const encontradoPorExibido = formatarEncontradoPorItem(item);
  const matriculaEncontradaExibida = item.encontradoPorMatricula
    ? mascararMatricula(item.encontradoPorMatricula, podeVerDadosSensiveis)
    : '';
  const categoriaExibida = item.local === 'Outro' ? 'Outro local' : item.local;

  return (
    <article
      className={`etiqueta ${devolvido ? 'etiqueta-devolvido' : 'etiqueta-aguardando'} ${
        recemDevolvido ? 'etiqueta-recem-devolvida' : ''
      }`.trim()}
      aria-label={`${item.codigo} - ${item.nome}`}
    >
      <div className="etiqueta-topo">
        <div className="etiqueta-codigo-grupo">
          <span
            className={`etiqueta-carimbo ${
              devolvido ? 'etiqueta-carimbo-devolvido' : 'etiqueta-carimbo-aguardando'
            }`}
          >
            {item.codigo}
          </span>
          <span className="etiqueta-separador" aria-hidden="true">
            ·
          </span>
          <span className="etiqueta-categoria" title={categoriaExibida}>
            {categoriaExibida}
          </span>
        </div>

        <span
          className={`etiqueta-status ${
            devolvido ? 'etiqueta-status-devolvido' : 'etiqueta-status-aguardando'
          }`}
        >
          <span className="etiqueta-status-ponto" aria-hidden="true" />
          <span>
            {devolvido
              ? `Devolvido em ${formatarDataBR(item.devolvidoEm)}`
              : 'Aguardando dono'}
          </span>
        </span>
      </div>

      {fotoSegura ? (
        <div className="etiqueta-foto-wrap">
          {!falhaFoto ? (
            aoAmpliarFoto ? (
              <button
                type="button"
                className="etiqueta-foto-botao"
                aria-label={`Ampliar foto do objeto ${item.codigo} ${item.nome}`}
                onClick={(e) => aoAmpliarFoto(item, fotoSegura, e.currentTarget)}
              >
                <img
                  src={fotoSegura}
                  alt={`Foto do objeto ${item.nome}`}
                  className="etiqueta-foto"
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setFalhaFoto(true)}
                />
                <span className="etiqueta-foto-zoom-ind" aria-hidden="true">
                  <ZoomIn size={13} />
                  <span>Ampliar</span>
                </span>
              </button>
            ) : (
              <img
                src={fotoSegura}
                alt={`Foto do objeto ${item.nome}`}
                className="etiqueta-foto"
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setFalhaFoto(true)}
              />
            )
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
      ) : (
        <div
          className="etiqueta-pendencia-foto"
          role="note"
          data-testid={`pendencia-foto-${item.codigo}`}
        >
          <ImageOff size={15} aria-hidden="true" />
          <span>Registro legado sem fotografia — pendente de regularização</span>
        </div>
      )}

      <div className="etiqueta-identificacao">
        <h3 className="etiqueta-nome">{item.nome}</h3>

        {item.descricao && <p className="etiqueta-descricao">{item.descricao}</p>}
      </div>

      <div className="etiqueta-meta-bloco">
        <div className="etiqueta-meta-item etiqueta-meta-item-largo">
          <span className="etiqueta-meta-rotulo">
            <MapPin size={13} aria-hidden="true" />
            <span>Localização</span>
          </span>
          <span className="etiqueta-meta-valor">{localExibido}</span>
        </div>

        <div className="etiqueta-meta-item">
          <span className="etiqueta-meta-rotulo">
            <Calendar size={13} aria-hidden="true" />
            <span>Data do achado</span>
          </span>
          <span className="etiqueta-meta-valor">{formatarDataBR(item.dataAchado)}</span>
        </div>

        <div className="etiqueta-meta-item">
          <span className="etiqueta-meta-rotulo">
            <Clock size={13} aria-hidden="true" />
            <span>Turno</span>
          </span>
          <span className="etiqueta-meta-valor">{item.turno}</span>
        </div>
      </div>

      {(encontradoPorExibido || matriculaEncontradaExibida || item.registradoPor) && (
        <ul className="etiqueta-detalhes">
          {(encontradoPorExibido || matriculaEncontradaExibida) && (
            <li>
              <span className="etiqueta-detalhe-rotulo">
                <User size={13} aria-hidden="true" />
                <span>Encontrado por</span>
              </span>
              <span className="etiqueta-detalhe-valor">
                {encontradoPorExibido && matriculaEncontradaExibida
                  ? `${encontradoPorExibido} · matrícula ${matriculaEncontradaExibida}`
                  : encontradoPorExibido || `Matrícula ${matriculaEncontradaExibida}`}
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
      )}

      {devolvido ? (
        <div className="etiqueta-recibo-rodape">
          <div className="etiqueta-recibo">
            <span className="etiqueta-recibo-rotulo">Entregue para</span>
            <span className="etiqueta-recibo-valor">
              {formatarDonoItemSeguro(item, podeVerDadosSensiveis)}
            </span>
          </div>
          {((podeEditar && aoSolicitarEdicao) || (podeExcluir && aoSolicitarExclusao)) && (
            <div className="etiqueta-recibo-acoes">
              {podeEditar && aoSolicitarEdicao && (
                <button
                  type="button"
                  className="btn-etiqueta-editar btn-etiqueta-editar-discreto"
                  aria-label={`Editar objeto ${item.codigo} ${item.nome}`}
                  title="Editar objeto cadastrado"
                  onClick={(e) => aoSolicitarEdicao(item, e.currentTarget)}
                  data-testid={`btn-editar-objeto-${item.codigo}`}
                >
                  <Pencil size={15} aria-hidden="true" />
                  <span>Editar</span>
                </button>
              )}
              {podeExcluir && aoSolicitarExclusao && (
                <button
                  type="button"
                  className="btn-etiqueta-excluir btn-etiqueta-excluir-discreto"
                  aria-label={`Excluir objeto ${item.codigo} ${item.nome} do acervo`}
                  onClick={(e) => aoSolicitarExclusao(item, e.currentTarget)}
                  data-testid={`btn-excluir-objeto-${item.codigo}`}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Excluir do acervo</span>
                </button>
              )}
            </div>
          )}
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
          {podeAbrirInstagram && aoAbrirCentralInstagram && (() => {
            const statusIg = obterStatusDownloadInstagram(item);
            return (
              <button
                type="button"
                className={`btn-etiqueta-instagram ${
                  statusIg.baixadoRecentemente ? 'btn-etiqueta-instagram-recente' : ''
                }`.trim()}
                aria-label={`Posts do Instagram para o objeto ${item.codigo} ${item.nome}`}
                title={
                  statusIg.baixadoRecentemente
                    ? `Post baixado há menos de 7 dias (restam ${statusIg.diasRestantes} dia(s))`
                    : 'Abrir Central de Posts para o Instagram com este objeto'
                }
                onClick={(e) => aoAbrirCentralInstagram(item, e.currentTarget)}
                data-testid={`btn-posts-instagram-${item.codigo}`}
              >
                <Instagram size={15} aria-hidden="true" />
                <span>
                  {statusIg.baixadoRecentemente ? 'Post baixado' : 'Posts do Instagram'}
                </span>
              </button>
            );
          })()}
          {podeEditar && aoSolicitarEdicao && (
            <button
              type="button"
              className="btn-etiqueta-editar"
              aria-label={`Editar objeto ${item.codigo} ${item.nome}`}
              title="Editar objeto cadastrado"
              onClick={(e) => aoSolicitarEdicao(item, e.currentTarget)}
              data-testid={`btn-editar-objeto-${item.codigo}`}
            >
              <Pencil size={15} aria-hidden="true" />
              <span>Editar</span>
            </button>
          )}
          {podeExcluir && aoSolicitarExclusao && (
            <button
              type="button"
              className="btn-etiqueta-excluir"
              aria-label={`Excluir objeto ${item.codigo} ${item.nome} do acervo`}
              title="Excluir objeto do acervo"
              onClick={(e) => aoSolicitarExclusao(item, e.currentTarget)}
              data-testid={`btn-excluir-objeto-${item.codigo}`}
            >
              <Trash2 size={15} aria-hidden="true" />
              <span>Excluir</span>
            </button>
          )}
        </div>
      )}
    </article>
  );
});
