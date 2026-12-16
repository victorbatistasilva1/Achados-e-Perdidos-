import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CASARAO_PATHS,
  CASARAO_VIEWBOX,
  ROTUNDA_PATH,
  ROTUNDA_VIEWBOX,
} from '../components/FachadasCampus';
import {
  FILETE_TRICOLOR_SIGAP,
  PALETA_SIGAP,
  PALETA_SIGAP_RGB,
  TIPOGRAFIA_SIGAP,
} from '../config/identidadeVisual';
import {
  CAMPUS_NOME,
  CONTATOS_SETORES,
  SALA_ENTREGA,
  SETORES_SIGLA,
} from '../config/instituicao';
import type { ItemAchado, StatusItem, Turno } from '../types/sigap';
import {
  formatarDataBR,
  formatarDonoItemSeguro,
  formatarEncontradoPorItem,
  formatarLocalItem,
  mascararContato,
  mascararCpf,
  mascararMatricula,
  obterDataHojeISO,
  sanitizarUrlImagem,
} from './sigapLogic';

export type FormatoExportacao =
  | 'pdf'
  | 'png'
  | 'jpg'
  | 'xlsx'
  | 'csv'
  | 'json'
  | 'html';

export interface ContextoExportacao {
  busca?: string;
  status?: 'todos' | StatusItem;
  turno?: 'todos' | Turno;
  exibirDadosSensiveis?: boolean;
}

interface ResumoContagem {
  total: number;
  aguardando: number;
  devolvidos: number;
}

function calcularResumo(itens: ItemAchado[]): ResumoContagem {
  let aguardando = 0;
  let devolvidos = 0;
  for (const item of itens) {
    if (item.status === 'devolvido') {
      devolvidos += 1;
    } else {
      aguardando += 1;
    }
  }
  return { total: itens.length, aguardando, devolvidos };
}

function descreverFiltros(contexto?: ContextoExportacao): string {
  const partes: string[] = [];
  if (contexto?.status && contexto.status !== 'todos') {
    partes.push(
      `Situação: ${contexto.status === 'devolvido' ? 'Devolvidos' : 'Aguardando dono'}`
    );
  }
  if (contexto?.turno && contexto.turno !== 'todos') {
    partes.push(`Turno: ${contexto.turno}`);
  }
  if (contexto?.busca?.trim()) {
    partes.push(`Busca: "${contexto.busca.trim()}"`);
  }
  return partes.length > 0 ? partes.join(' · ') : 'Todos os registros';
}

function formatarDataHoraAtualBR(): string {
  const agora = new Date();
  const dia = String(agora.getDate()).padStart(2, '0');
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const ano = agora.getFullYear();
  const hora = String(agora.getHours()).padStart(2, '0');
  const min = String(agora.getMinutes()).padStart(2, '0');
  return `${dia}/${mes}/${ano} às ${hora}:${min}`;
}

function escaparHtml(valor: string): string {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface ImagemDataUrlInfo {
  dataUrl: string;
  formatoPdf: 'PNG' | 'JPEG';
  largura?: number;
  altura?: number;
}

function extrairBytesBase64(base64: string): Uint8Array | null {
  try {
    const bin = globalThis.atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i += 1) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

function obterDimensoesPngJpeg(
  bytes: Uint8Array,
  formatoPdf: 'PNG' | 'JPEG'
): { largura: number; altura: number } | null {
  if (formatoPdf === 'PNG' && bytes.length >= 24) {
    const largura =
      ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
    const altura =
      ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
    if (largura > 0 && altura > 0) {
      return { largura, altura };
    }
    return null;
  }

  if (formatoPdf === 'JPEG' && bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    let offset = 2;
    while (offset + 4 < bytes.length) {
      while (offset < bytes.length && bytes[offset] === 0xff) {
        offset += 1;
      }
      if (offset >= bytes.length) break;
      const marcador = bytes[offset];
      offset += 1;

      if (marcador === 0xd8 || marcador === 0xd9 || marcador === 0x00 || (marcador >= 0xd0 && marcador <= 0xd7)) {
        continue;
      }
      if (offset + 2 > bytes.length) break;
      const tamanho = (bytes[offset] << 8) | bytes[offset + 1];
      if (tamanho < 2 || offset + tamanho > bytes.length) break;

      const ehSof =
        (marcador >= 0xc0 && marcador <= 0xc3) ||
        (marcador >= 0xc5 && marcador <= 0xc7) ||
        (marcador >= 0xc9 && marcador <= 0xcb) ||
        (marcador >= 0xcd && marcador <= 0xcf);
      if (ehSof && offset + 7 < bytes.length) {
        const altura = (bytes[offset + 3] << 8) | bytes[offset + 4];
        const largura = (bytes[offset + 5] << 8) | bytes[offset + 6];
        if (largura > 0 && altura > 0) {
          return { largura, altura };
        }
        return null;
      }
      offset += tamanho;
    }
  }
  return null;
}

function extrairImagemParaPdf(url?: string): ImagemDataUrlInfo | null {
  const segura = sanitizarUrlImagem(url);
  if (!segura) return null;
  const match = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/i.exec(segura);
  if (!match) return null;

  const formatoPdf = match[1].toLowerCase() === 'png' ? 'PNG' : 'JPEG';
  const bytes = extrairBytesBase64(match[2]);
  const dims = bytes ? obterDimensoesPngJpeg(bytes, formatoPdf) : null;
  return {
    dataUrl: segura,
    formatoPdf,
    ...(dims ? { largura: dims.largura, altura: dims.altura } : {}),
  };
}

function converterUrlParaJpegCanvas(url: string): Promise<string | null> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    let finalizado = false;
    const encerrar = (res: string | null) => {
      if (finalizado) return;
      finalizado = true;
      window.clearTimeout(timer);
      resolve(res);
    };

    const timer = window.setTimeout(() => encerrar(null), 4000);
    if (/^https:\/\//i.test(url)) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      try {
        const maxDim = 480;
        const escala = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
        const w = Math.max(1, Math.round((img.naturalWidth || 240) * escala));
        const h = Math.max(1, Math.round((img.naturalHeight || 180) * escala));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          encerrar(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        encerrar(canvas.toDataURL('image/jpeg', 0.82));
      } catch {
        encerrar(null);
      }
    };
    img.onerror = () => encerrar(null);
    img.src = url;
  });
}

function carregarElementoImagem(url?: string): Promise<HTMLImageElement | null> {
  const segura = sanitizarUrlImagem(url);
  if (!segura || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const img = new Image();
    let finalizado = false;
    const encerrar = (res: HTMLImageElement | null) => {
      if (finalizado) return;
      finalizado = true;
      window.clearTimeout(timer);
      resolve(res);
    };

    const timer = window.setTimeout(() => encerrar(null), 4000);
    if (/^https:\/\//i.test(segura)) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => encerrar(img);
    img.onerror = () => encerrar(null);
    img.src = segura;
  });
}

function gerarPdfItensComMapaFotos(
  itens: ItemAchado[],
  contexto?: ContextoExportacao,
  fotosConvertidas?: Map<string, ImagemDataUrlInfo>
): Blob {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const larguraPagina = doc.internal.pageSize.getWidth();
  const alturaPagina = doc.internal.pageSize.getHeight();
  const resumo = calcularResumo(itens);
  const filtrosTexto = descreverFiltros(contexto);
  const emitidoEm = formatarDataHoraAtualBR();

  // Faixa institucional verde profundo (#102C22) + detalhe em vermelho institucional (#C52B40)
  doc.setFillColor(...PALETA_SIGAP_RGB.verdeProfundo);
  doc.rect(0, 0, larguraPagina, 26, 'F');
  doc.setFillColor(...PALETA_SIGAP_RGB.vermelhoInstitucional);
  doc.rect(0, 26, larguraPagina, 1.4, 'F');

  doc.setTextColor(...PALETA_SIGAP_RGB.branco);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SIGAP — Relatório de Objetos Registrados', 14, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(...PALETA_SIGAP_RGB.verdeClaroMarca);
  doc.text(
    `${CAMPUS_NOME} · ${SETORES_SIGLA} (${SALA_ENTREGA})`,
    14,
    18.5
  );

  doc.setFontSize(8.5);
  doc.text(`Emitido em ${emitidoEm}`, larguraPagina - 14, 11.5, {
    align: 'right',
  });
  doc.text(`Filtro: ${filtrosTexto}`, larguraPagina - 14, 18.5, {
    align: 'right',
  });

  // Cartões de resumo no topo da página 1
  const yResumo = 32;
  const larguraCard = (larguraPagina - 28 - 10) / 3;
  const cards: Array<{
    rotulo: string;
    valor: number;
    fundo: [number, number, number];
    borda: [number, number, number];
    texto: [number, number, number];
  }> = [
    {
      rotulo: 'Total listado',
      valor: resumo.total,
      fundo: [...PALETA_SIGAP_RGB.cinzaNeutro],
      borda: [...PALETA_SIGAP_RGB.borda],
      texto: [...PALETA_SIGAP_RGB.textoPrincipal],
    },
    {
      rotulo: 'Aguardando dono',
      valor: resumo.aguardando,
      fundo: [...PALETA_SIGAP_RGB.ambarSuave],
      borda: [...PALETA_SIGAP_RGB.ambarBorda],
      texto: [...PALETA_SIGAP_RGB.ambarTexto],
    },
    {
      rotulo: 'Devolvidos',
      valor: resumo.devolvidos,
      fundo: [...PALETA_SIGAP_RGB.verdeSuave],
      borda: [...PALETA_SIGAP_RGB.verdeClaroBorda],
      texto: [...PALETA_SIGAP_RGB.verdeHistorico],
    },
  ];

  cards.forEach((card, indice) => {
    const x = 14 + indice * (larguraCard + 5);
    doc.setFillColor(...card.fundo);
    doc.setDrawColor(...card.borda);
    doc.roundedRect(x, yResumo, larguraCard, 13, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(...PALETA_SIGAP_RGB.textoSecundario);
    doc.text(card.rotulo, x + 4, yResumo + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...card.texto);
    doc.text(String(card.valor), x + 4, yResumo + 10.6);
  });

  const imagensPorLinha: Array<ImagemDataUrlInfo | null> = itens.map((item) => {
    const convertida = fotosConvertidas?.get(item.id);
    if (convertida) return convertida;
    return extrairImagemParaPdf(item.fotoUrl);
  });

  const exibirSensiveis = contexto?.exibirDadosSensiveis !== false;
  const corpoTabela =
    itens.length > 0
      ? itens.map((item, idx) => {
          const devolvido = item.status === 'devolvido';
          const localTexto = item.sala
            ? `${formatarLocalItem(item, false)} · Sala ${item.sala}`
            : formatarLocalItem(item, false);
          const matriculaEnc = mascararMatricula(
            item.encontradoPorMatricula,
            exibirSensiveis
          );
          const encontradoTexto = matriculaEnc
            ? `${formatarEncontradoPorItem(item)} (${matriculaEnc})`
            : formatarEncontradoPorItem(item);
          const donoResumo = formatarDonoItemSeguro(item, exibirSensiveis);
          const situacaoTexto = devolvido
            ? `Devolvido${donoResumo ? `\n${donoResumo}` : ''}${item.devolvidoEm ? `\nEm ${formatarDataBR(item.devolvidoEm)}` : ''}`
            : 'Aguardando dono';
          const temFotoEmbutida = Boolean(imagensPorLinha[idx]);
          const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
          const textoCelulaFoto = temFotoEmbutida
            ? ''
            : fotoSegura
              ? 'Foto anexa'
              : 'Sem foto';

          return [
            item.codigo,
            textoCelulaFoto,
            `${item.nome}${item.descricao ? `\n${item.descricao}` : ''}`,
            localTexto,
            `${item.turno}\n${formatarDataBR(item.dataAchado)}`,
            encontradoTexto,
            situacaoTexto,
          ];
        })
      : [['—', '—', 'Nenhum objeto compatível com os filtros atuais.', '—', '—', '—', '—']];

  const rodapeContatos = CONTATOS_SETORES.map(
    (s) => `${s.sigla}: ${s.email} (${s.telefone})`
  ).join('   |   ');

  autoTable(doc, {
    startY: 50,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [
      [
        'Código',
        'Foto',
        'Objeto e descrição',
        'Local e sala',
        'Turno e data',
        'Encontrado por',
        'Situação',
      ],
    ],
    body: corpoTabela,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 8.5,
      cellPadding: 2.6,
      textColor: [...PALETA_SIGAP_RGB.textoPrincipal],
      lineColor: [...PALETA_SIGAP_RGB.borda],
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [...PALETA_SIGAP_RGB.verdeHistorico],
      textColor: [...PALETA_SIGAP_RGB.branco],
      fontStyle: 'bold',
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [248, 250, 251],
    },
    columnStyles: {
      0: { cellWidth: 22, fontStyle: 'bold', textColor: [...PALETA_SIGAP_RGB.verdeHistorico] },
      1: { cellWidth: 26, halign: 'center' },
      2: { cellWidth: 64 },
      3: { cellWidth: 42 },
      4: { cellWidth: 28 },
      5: { cellWidth: 41 },
      6: { cellWidth: 46 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && itens.length > 0) {
        const temFoto = Boolean(imagensPorLinha[data.row.index]);
        if (temFoto) {
          data.cell.styles.minCellHeight = 19;
        }
        if (data.column.index === 1 && !temFoto) {
          data.cell.styles.textColor = [...PALETA_SIGAP_RGB.textoSuave];
          data.cell.styles.fontSize = 7.5;
        }
        if (data.column.index === 6) {
          const item = itens[data.row.index];
          if (item?.status === 'devolvido') {
            data.cell.styles.fillColor = [...PALETA_SIGAP_RGB.verdeSuave];
            data.cell.styles.textColor = [...PALETA_SIGAP_RGB.verdeHistorico];
            data.cell.styles.fontStyle = 'bold';
          } else {
            data.cell.styles.fillColor = [...PALETA_SIGAP_RGB.ambarSuave];
            data.cell.styles.textColor = [...PALETA_SIGAP_RGB.ambarTexto];
            data.cell.styles.fontStyle = 'bold';
          }
        }
      }
    },
    didDrawCell: (data) => {
      if (data.section !== 'body' || data.column.index !== 1 || itens.length === 0) {
        return;
      }
      const imgInfo = imagensPorLinha[data.row.index];
      if (!imgInfo) return;

      const margem = 2;
      const boxW = Math.max(6, data.cell.width - margem * 2);
      const boxH = Math.max(6, data.cell.height - margem * 2);
      let drawW = boxW;
      let drawH = boxH;

      if (imgInfo.largura && imgInfo.altura) {
        const ratio = imgInfo.largura / imgInfo.altura;
        if (boxW / boxH > ratio) {
          drawH = boxH;
          drawW = drawH * ratio;
        } else {
          drawW = boxW;
          drawH = drawW / ratio;
        }
      }

      const drawX = data.cell.x + (data.cell.width - drawW) / 2;
      const drawY = data.cell.y + (data.cell.height - drawH) / 2;

      try {
        doc.addImage(
          imgInfo.dataUrl,
          imgInfo.formatoPdf,
          drawX,
          drawY,
          drawW,
          drawH,
          undefined,
          'FAST'
        );
        doc.setDrawColor(...PALETA_SIGAP_RGB.borda);
        doc.setLineWidth(0.2);
        doc.rect(drawX, drawY, drawW, drawH);
      } catch {
        // Ignora imagem corrompida sem abortar geração do PDF
      }
    },
    didDrawPage: (data) => {
      const totalPaginas = doc.getNumberOfPages();
      doc.setDrawColor(...PALETA_SIGAP_RGB.borda);
      doc.setLineWidth(0.22);
      doc.line(14, alturaPagina - 12.2, larguraPagina - 14, alturaPagina - 12.2);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(...PALETA_SIGAP_RGB.textoSuave);
      doc.text(rodapeContatos, 14, alturaPagina - 8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...PALETA_SIGAP_RGB.verdeHistorico);
      doc.text(
        `Página ${data.pageNumber} de ${totalPaginas}`,
        larguraPagina - 14,
        alturaPagina - 8,
        { align: 'right' }
      );
    },
  });

  return doc.output('blob');
}

/**
 * Gera um documento PDF A4 paisagem institucional pronto para impressão e arquivamento,
 * incluindo miniaturas das fotos embutidas em Base64 PNG/JPEG.
 */
export function gerarPdfItens(
  itens: ItemAchado[],
  contexto?: ContextoExportacao
): Blob {
  return gerarPdfItensComMapaFotos(itens, contexto);
}

/**
 * Gera o documento PDF resolvendo também imagens WebP ou HTTPS via navegador antes de embutir.
 */
export async function gerarPdfItensComFotos(
  itens: ItemAchado[],
  contexto?: ContextoExportacao
): Promise<Blob> {
  const mapaFotos = new Map<string, ImagemDataUrlInfo>();
  await Promise.all(
    itens.map(async (item) => {
      const direta = extrairImagemParaPdf(item.fotoUrl);
      if (direta) {
        mapaFotos.set(item.id, direta);
        return;
      }
      const segura = sanitizarUrlImagem(item.fotoUrl);
      if (!segura) return;
      const convertida = await converterUrlParaJpegCanvas(segura);
      if (convertida) {
        const info = extrairImagemParaPdf(convertida);
        if (info) {
          mapaFotos.set(item.id, info);
        }
      }
    })
  );
  return gerarPdfItensComMapaFotos(itens, contexto, mapaFotos);
}

function quebrarLinhasCanvas(
  ctx: CanvasRenderingContext2D,
  texto: string,
  larguraMax: number,
  maxLinhas = 2
): string[] {
  const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean);
  if (palavras.length === 0) return ['—'];

  const linhas: string[] = [];
  let atual = '';

  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (ctx.measureText(tentativa).width <= larguraMax) {
      atual = tentativa;
    } else {
      if (atual) {
        linhas.push(atual);
        if (linhas.length >= maxLinhas) {
          const ultima = linhas[linhas.length - 1];
          linhas[linhas.length - 1] =
            ultima.length > 3 ? `${ultima.slice(0, -1)}…` : `${ultima}…`;
          return linhas;
        }
      }
      atual = palavra;
    }
  }
  if (atual) {
    linhas.push(atual);
  }
  return linhas.slice(0, maxLinhas);
}

function desenharRetanguloArredondado(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/**
 * Renderiza um quadro visual nítido em HTML5 Canvas (2x DPI) e exporta como PNG ou JPG.
 */
export async function gerarImagemItens(
  itens: ItemAchado[],
  formato: 'png' | 'jpg',
  contexto?: ContextoExportacao
): Promise<Blob> {
  const escala = 2;
  const largura = 1280;
  const paddingX = 48;
  const resumo = calcularResumo(itens);
  const maxItensImagem = 45;
  const itensExibidos = itens.slice(0, maxItensImagem);
  const ocultados = Math.max(0, itens.length - itensExibidos.length);

  const imagensCarregadas = await Promise.all(
    itensExibidos.map((item) => carregarElementoImagem(item.fotoUrl))
  );

  const alturaCabecalho = 132;
  const alturaCards = 104;
  const alturaHeaderTabela = 46;
  const alturaLinha = 88;
  const alturaAvisoOcultos = ocultados > 0 ? 44 : 0;
  const alturaRodape = 84;

  const totalLinhas = Math.max(1, itensExibidos.length);
  const alturaTotal =
    alturaCabecalho +
    alturaCards +
    alturaHeaderTabela +
    totalLinhas * alturaLinha +
    alturaAvisoOcultos +
    alturaRodape +
    44;

  const canvas = document.createElement('canvas');
  canvas.width = largura * escala;
  canvas.height = alturaTotal * escala;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Contexto 2D indisponível para gerar imagem.');
  }
  ctx.scale(escala, escala);

  // Fundo neutro v4.0.0 (#F4F6F8)
  ctx.fillStyle = PALETA_SIGAP.cinzaNeutro;
  ctx.fillRect(0, 0, largura, alturaTotal);

  // Cabeçalho verde profundo -> histórico + detalhe vermelho institucional (#C52B40)
  const grad = ctx.createLinearGradient(0, 0, largura, alturaCabecalho);
  grad.addColorStop(0, PALETA_SIGAP.verdeProfundo);
  grad.addColorStop(0.62, PALETA_SIGAP.verdeHistorico);
  grad.addColorStop(1, PALETA_SIGAP.verdeAcao);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, largura, alturaCabecalho);

  ctx.fillStyle = PALETA_SIGAP.vermelhoInstitucional;
  ctx.fillRect(0, alturaCabecalho, largura, 4);

  // Marca e título no cabeçalho
  ctx.fillStyle = PALETA_SIGAP.branco;
  ctx.font = `800 28px ${TIPOGRAFIA_SIGAP.marca.stack}`;
  ctx.fillText('SIGAP — Quadro de Achados & Perdidos', paddingX, 54);

  ctx.fillStyle = PALETA_SIGAP.verdeClaroMarca;
  ctx.font = `500 15px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  ctx.fillText(
    `${CAMPUS_NOME} · ${SETORES_SIGLA} (${SALA_ENTREGA})`,
    paddingX,
    84
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = PALETA_SIGAP.verdeDestaqueEscuro;
  ctx.font = `600 13px ${TIPOGRAFIA_SIGAP.mono.stack}`;
  ctx.fillText(`Emitido em ${formatarDataHoraAtualBR()}`, largura - paddingX, 52);
  ctx.fillStyle = PALETA_SIGAP.escuroTextoSuave;
  ctx.font = `500 13px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  ctx.fillText(descreverFiltros(contexto), largura - paddingX, 78);
  ctx.textAlign = 'left';

  // Cartões de KPI
  const yCards = alturaCabecalho + 24;
  const gapCards = 18;
  const larguraCard = (largura - paddingX * 2 - gapCards * 2) / 3;
  const dadosCards = [
    {
      rotulo: 'TOTAL LISTADO',
      valor: String(resumo.total),
      bg: PALETA_SIGAP.branco,
      borda: PALETA_SIGAP.borda,
      corValor: PALETA_SIGAP.textoPrincipal,
    },
    {
      rotulo: 'AGUARDANDO DONO',
      valor: String(resumo.aguardando),
      bg: PALETA_SIGAP.ambarSuave,
      borda: PALETA_SIGAP.ambarBorda,
      corValor: PALETA_SIGAP.ambarTexto,
    },
    {
      rotulo: 'DEVOLVIDOS',
      valor: String(resumo.devolvidos),
      bg: PALETA_SIGAP.verdeSuave,
      borda: PALETA_SIGAP.verdeClaroBorda,
      corValor: PALETA_SIGAP.verdeHistorico,
    },
  ];

  dadosCards.forEach((c, idx) => {
    const x = paddingX + idx * (larguraCard + gapCards);
    desenharRetanguloArredondado(ctx, x, yCards, larguraCard, 74, 14);
    ctx.fillStyle = c.bg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = c.borda;
    ctx.stroke();

    ctx.fillStyle = PALETA_SIGAP.textoSuave;
    ctx.font = `700 11px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    ctx.fillText(c.rotulo, x + 20, yCards + 26);

    ctx.fillStyle = c.corValor;
    ctx.font = `800 28px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
    ctx.fillText(c.valor, x + 20, yCards + 57);
  });

  // Container da tabela
  const yTabela = yCards + alturaCards;
  const larguraTabela = largura - paddingX * 2;
  const alturaTabela = alturaHeaderTabela + totalLinhas * alturaLinha;

  desenharRetanguloArredondado(ctx, paddingX, yTabela, larguraTabela, alturaTabela, 16);
  ctx.fillStyle = PALETA_SIGAP.branco;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = PALETA_SIGAP.borda;
  ctx.stroke();

  // Cabeçalho da tabela
  ctx.save();
  desenharRetanguloArredondado(ctx, paddingX, yTabela, larguraTabela, alturaTabela, 16);
  ctx.clip();

  ctx.fillStyle = PALETA_SIGAP.verdeHistorico;
  ctx.fillRect(paddingX, yTabela, larguraTabela, alturaHeaderTabela);

  const cols = [
    { x: paddingX + 16, titulo: 'CÓDIGO' },
    { x: paddingX + 116, titulo: 'FOTO' },
    { x: paddingX + 214, titulo: 'OBJETO E DESCRIÇÃO' },
    { x: paddingX + 528, titulo: 'LOCAL / SALA' },
    { x: paddingX + 736, titulo: 'TURNO / DATA' },
    { x: paddingX + 890, titulo: 'ENCONTRADO POR' },
    { x: paddingX + 1054, titulo: 'SITUAÇÃO' },
  ];

  ctx.fillStyle = PALETA_SIGAP.branco;
  ctx.font = `700 12px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
  cols.forEach((col) => {
    ctx.fillText(col.titulo, col.x, yTabela + 27);
  });

  if (itensExibidos.length === 0) {
    ctx.fillStyle = PALETA_SIGAP.textoSuave;
    ctx.font = `500 15px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    ctx.fillText(
      'Nenhum objeto compatível com os filtros selecionados.',
      paddingX + 20,
      yTabela + alturaHeaderTabela + 46
    );
  } else {
    itensExibidos.forEach((item, idx) => {
      const yLinha = yTabela + alturaHeaderTabela + idx * alturaLinha;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F8FAFB';
        ctx.fillRect(paddingX, yLinha, larguraTabela, alturaLinha);
      }

      if (idx > 0) {
        ctx.fillStyle = PALETA_SIGAP.bordaDivisoria;
        ctx.fillRect(paddingX, yLinha, larguraTabela, 1);
      }

      const devolvido = item.status === 'devolvido';

      // Código
      ctx.fillStyle = PALETA_SIGAP.verdeHistorico;
      ctx.font = `700 13px ${TIPOGRAFIA_SIGAP.mono.stack}`;
      ctx.fillText(item.codigo, cols[0].x, yLinha + 48);

      // Miniatura da foto
      const thumbX = cols[1].x;
      const thumbY = yLinha + 12;
      const thumbW = 78;
      const thumbH = 64;
      const img = imagensCarregadas[idx];

      if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
        ctx.save();
        desenharRetanguloArredondado(ctx, thumbX, thumbY, thumbW, thumbH, 8);
        ctx.clip();
        const imgRatio = img.naturalWidth / img.naturalHeight;
        const boxRatio = thumbW / thumbH;
        let sx = 0;
        let sy = 0;
        let sw = img.naturalWidth;
        let sh = img.naturalHeight;
        if (imgRatio > boxRatio) {
          sw = img.naturalHeight * boxRatio;
          sx = (img.naturalWidth - sw) / 2;
        } else {
          sh = img.naturalWidth / boxRatio;
          sy = (img.naturalHeight - sh) / 2;
        }
        ctx.drawImage(img, sx, sy, sw, sh, thumbX, thumbY, thumbW, thumbH);
        ctx.restore();

        desenharRetanguloArredondado(ctx, thumbX, thumbY, thumbW, thumbH, 8);
        ctx.lineWidth = 1;
        ctx.strokeStyle = PALETA_SIGAP.borda;
        ctx.stroke();
      } else {
        desenharRetanguloArredondado(ctx, thumbX, thumbY, thumbW, thumbH, 8);
        ctx.fillStyle = PALETA_SIGAP.cinzaNeutro;
        ctx.fill();
        ctx.lineWidth = 1;
        ctx.strokeStyle = PALETA_SIGAP.borda;
        ctx.stroke();

        ctx.fillStyle = PALETA_SIGAP.textoSuave;
        ctx.font = `500 10.5px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
        ctx.textAlign = 'center';
        ctx.fillText('Sem foto', thumbX + thumbW / 2, thumbY + 36);
        ctx.textAlign = 'left';
      }

      // Objeto + descrição
      ctx.fillStyle = PALETA_SIGAP.textoPrincipal;
      ctx.font = `700 14px ${TIPOGRAFIA_SIGAP.titulo.stack}`;
      const tituloLinhas = quebrarLinhasCanvas(ctx, item.nome, 298, 1);
      ctx.fillText(tituloLinhas[0], cols[2].x, yLinha + 36);

      ctx.fillStyle = PALETA_SIGAP.textoSuave;
      ctx.font = `400 12.5px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const descLinhas = quebrarLinhasCanvas(
        ctx,
        item.descricao || 'Sem descrição detalhada',
        298,
        1
      );
      ctx.fillText(descLinhas[0], cols[2].x, yLinha + 57);

      // Local / sala
      ctx.fillStyle = PALETA_SIGAP.textoPrincipal;
      ctx.font = `600 13px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const localLinhas = quebrarLinhasCanvas(
        ctx,
        formatarLocalItem(item, false),
        194,
        1
      );
      ctx.fillText(localLinhas[0], cols[3].x, yLinha + 37);
      if (item.sala) {
        ctx.fillStyle = PALETA_SIGAP.textoSuave;
        ctx.font = `500 12px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
        ctx.fillText(`Sala ${item.sala}`, cols[3].x, yLinha + 56);
      }

      // Turno / data
      ctx.fillStyle = PALETA_SIGAP.textoPrincipal;
      ctx.font = `600 13px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      ctx.fillText(item.turno, cols[4].x, yLinha + 37);
      ctx.fillStyle = PALETA_SIGAP.textoSuave;
      ctx.font = `500 12px ${TIPOGRAFIA_SIGAP.mono.stack}`;
      ctx.fillText(formatarDataBR(item.dataAchado), cols[4].x, yLinha + 56);

      // Encontrado por
      ctx.fillStyle = PALETA_SIGAP.textoSecundario;
      ctx.font = `500 12.5px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      const encLinhas = quebrarLinhasCanvas(ctx, formatarEncontradoPorItem(item), 152, 2);
      ctx.fillText(encLinhas[0], cols[5].x, yLinha + (encLinhas[1] ? 36 : 47));
      if (encLinhas[1]) {
        ctx.fillText(encLinhas[1], cols[5].x, yLinha + 55);
      }

      // Situação
      const badgeW = 114;
      const badgeH = 26;
      const badgeX = cols[6].x;
      const badgeY = yLinha + (devolvido && item.donoNome ? 20 : 31);
      desenharRetanguloArredondado(ctx, badgeX, badgeY, badgeW, badgeH, 8);
      ctx.fillStyle = devolvido ? PALETA_SIGAP.verdeSuave : PALETA_SIGAP.ambarSuave;
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = devolvido
        ? PALETA_SIGAP.verdeClaroBorda
        : PALETA_SIGAP.ambarBorda;
      ctx.stroke();

      ctx.fillStyle = devolvido
        ? PALETA_SIGAP.verdeHistorico
        : PALETA_SIGAP.ambarTexto;
      ctx.font = `700 11px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
      ctx.fillText(
        devolvido ? 'Devolvido' : 'Aguardando dono',
        badgeX + 9,
        badgeY + 17
      );

      if (devolvido && item.donoNome) {
        ctx.fillStyle = PALETA_SIGAP.textoSecundario;
        ctx.font = `500 11.5px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
        const donoLinha = quebrarLinhasCanvas(ctx, item.donoNome, 118, 1)[0];
        ctx.fillText(donoLinha, badgeX, yLinha + 63);
      }
    });
  }

  ctx.restore();

  let yAtual = yTabela + alturaTabela + 20;
  if (ocultados > 0) {
    ctx.fillStyle = PALETA_SIGAP.textoSuave;
    ctx.font = `600 13px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
    ctx.fillText(
      `+ ${ocultados} objeto(s) adicionais não exibidos na prévia em imagem. Para a lista completa, exporte em PDF, Excel ou CSV.`,
      paddingX,
      yAtual + 8
    );
    yAtual += alturaAvisoOcultos;
  }

  // Rodapé com contatos oficiais da SEAC e COAPAC
  ctx.fillStyle = PALETA_SIGAP.borda;
  ctx.fillRect(paddingX, yAtual, largura - paddingX * 2, 1);

  ctx.fillStyle = PALETA_SIGAP.textoSecundario;
  ctx.font = `600 12.5px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  const contatosLinha = CONTATOS_SETORES.map(
    (s) => `${s.nome}: ${s.email} · ${s.telefone}`
  ).join('   |   ');
  ctx.fillText(contatosLinha, paddingX, yAtual + 26);

  ctx.fillStyle = PALETA_SIGAP.textoSuave;
  ctx.font = `500 12px ${TIPOGRAFIA_SIGAP.corpo.stack}`;
  ctx.fillText(
    `SIGAP · Criado e desenvolvido por Victor Batista e Erick Santana`,
    paddingX,
    yAtual + 48
  );

  const mimeType = formato === 'png' ? 'image/png' : 'image/jpeg';
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Falha ao codificar imagem de exportação.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      formato === 'jpg' ? 0.94 : undefined
    );
  });
}

/**
 * Gera um backup estruturado JSON com metadados institucionais, filtros e registros.
 */
export function gerarJsonItens(
  itens: ItemAchado[],
  contexto?: ContextoExportacao
): Blob {
  const exibirSensiveis = contexto?.exibirDadosSensiveis !== false;
  const payload = {
    sistema: 'SIGAP — Sistema de Gestão de Achados & Perdidos',
    instituicao: CAMPUS_NOME,
    setores: CONTATOS_SETORES.map((s) => ({
      sigla: s.sigla,
      nome: s.nome,
      email: s.email,
      telefone: s.telefone,
    })),
    salaEntrega: SALA_ENTREGA,
    exportadoEm: new Date().toISOString(),
    filtrosAplicados: {
      busca: contexto?.busca?.trim() || '',
      situacao: contexto?.status || 'todos',
      turno: contexto?.turno || 'todos',
    },
    resumo: calcularResumo(itens),
    objetos: itens.map((item) => ({
      codigo: item.codigo,
      nome: item.nome,
      descricao: item.descricao,
      local: formatarLocalItem(item, false),
      sala: item.sala || '',
      turno: item.turno,
      dataAchado: item.dataAchado,
      encontradoPor: formatarEncontradoPorItem(item),
      encontradoPorMatricula: mascararMatricula(
        item.encontradoPorMatricula,
        exibirSensiveis
      ),
      registradoPor: item.registradoPor,
      situacao: item.status,
      donoTipo: item.donoTipo || '',
      donoNome: item.donoNome || '',
      donoMatricula: mascararMatricula(item.donoMatricula, exibirSensiveis),
      donoCpf: mascararCpf(item.donoCpf, exibirSensiveis),
      donoContato: mascararContato(item.donoContato, exibirSensiveis),
      devolvidoEm: item.devolvidoEm || '',
      devolvidoPor: item.devolvidoPor || '',
      fotoUrl: sanitizarUrlImagem(item.fotoUrl) || '',
    })),
  };

  return new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
}

/**
 * Gera uma página HTML autônoma formatada para visualização em navegador ou impressão.
 */
export function gerarHtmlRelatorioItens(
  itens: ItemAchado[],
  contexto?: ContextoExportacao
): Blob {
  const exibirSensiveis = contexto?.exibirDadosSensiveis !== false;
  const resumo = calcularResumo(itens);
  const emitidoEm = formatarDataHoraAtualBR();
  const filtrosTexto = descreverFiltros(contexto);

  const linhas =
    itens.length > 0
      ? itens
          .map((item) => {
            const devolvido = item.status === 'devolvido';
            const situacaoClasse = devolvido ? 'status-devolvido' : 'status-aguardando';
            const situacaoTexto = devolvido ? 'Devolvido' : 'Aguardando dono';
            const donoResumo = formatarDonoItemSeguro(item, exibirSensiveis);
            const detalhesDevolucao = devolvido && donoResumo
              ? `<div class="sub">${escaparHtml(donoResumo)}</div>`
              : '';
            const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
            const celulaFoto = fotoSegura
              ? `<img src="${escaparHtml(fotoSegura)}" alt="Foto de ${escaparHtml(item.nome)}" class="foto-thumb" loading="lazy" referrerpolicy="no-referrer" />`
              : `<span class="sem-foto">Sem foto</span>`;

            return `<tr>
              <td class="mono">${escaparHtml(item.codigo)}</td>
              <td class="celula-foto">${celulaFoto}</td>
              <td><strong>${escaparHtml(item.nome)}</strong>${item.descricao ? `<div class="sub">${escaparHtml(item.descricao)}</div>` : ''}</td>
              <td>${escaparHtml(formatarLocalItem(item, false))}${item.sala ? `<div class="sub">Sala ${escaparHtml(item.sala)}</div>` : ''}</td>
              <td>${escaparHtml(item.turno)}<div class="sub mono">${escaparHtml(formatarDataBR(item.dataAchado))}</div></td>
              <td>${escaparHtml(formatarEncontradoPorItem(item))}</td>
              <td><span class="badge ${situacaoClasse}">${situacaoTexto}</span>${detalhesDevolucao}</td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="7" class="vazio">Nenhum objeto compatível com os filtros atuais.</td></tr>`;

  const contatosHtml = CONTATOS_SETORES.map(
    (s) =>
      `<span><strong>${escaparHtml(s.sigla)}:</strong> ${escaparHtml(s.email)} · ${escaparHtml(s.telefone)}</span>`
  ).join(' &nbsp;|&nbsp; ');

  const html = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>SIGAP — Relatório (${obterDataHojeISO()})</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="${TIPOGRAFIA_SIGAP.googleFontsCssUrl}" rel="stylesheet" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ${TIPOGRAFIA_SIGAP.corpo.stack}; background: ${PALETA_SIGAP.cinzaNeutro}; color: ${PALETA_SIGAP.textoPrincipal}; }
    header { position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 20px; background: ${PALETA_SIGAP.verdeProfundo}; color: ${PALETA_SIGAP.branco}; padding: 24px 32px 27px; }
    header::after { content: ""; position: absolute; left: 0; right: 0; bottom: 0; height: 4px; background: linear-gradient(90deg, ${FILETE_TRICOLOR_SIGAP[0].cor} 0% 78%, ${FILETE_TRICOLOR_SIGAP[1].cor} 78% 90%, ${FILETE_TRICOLOR_SIGAP[2].cor} 90% 100%); }
    header .cabecalho-texto { position: relative; z-index: 1; }
    header .cabecalho-fachadas { display: flex; align-items: flex-end; gap: 0; opacity: 0.44; flex-shrink: 0; color: ${PALETA_SIGAP.areiaArquitetonica}; }
    header .cabecalho-fachadas svg { height: 42px; width: auto; display: block; fill: currentColor; }
    header .cabecalho-trilho-elo { width: 42px; height: 8px; border-top: 1.2px solid rgba(126, 227, 168, 0.7); border-bottom: 1px solid rgba(126, 227, 168, 0.38); margin-bottom: 4px; }
    header h1 { margin: 0 0 6px; font-family: ${TIPOGRAFIA_SIGAP.titulo.stack}; font-weight: 800; font-size: 1.45rem; letter-spacing: -0.015em; }
    header p { margin: 0; color: ${PALETA_SIGAP.escuroTextoSuave}; font-size: 0.9rem; }
    main { max-width: 1180px; margin: 24px auto; padding: 0 20px 36px; }
    .resumo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
    .card { background: ${PALETA_SIGAP.branco}; border: 1px solid ${PALETA_SIGAP.borda}; border-radius: 12px; padding: 14px 18px; }
    .card-total { border-top: 3px solid ${PALETA_SIGAP.azulPatrimonio}; }
    .card-aguardando { border-top: 3px solid ${PALETA_SIGAP.ambar}; }
    .card-devolvidos { border-top: 3px solid ${PALETA_SIGAP.verdeAcao}; }
    .card span { display: block; font-size: 0.78rem; color: ${PALETA_SIGAP.textoSuave}; font-weight: 600; }
    .card strong { font-family: ${TIPOGRAFIA_SIGAP.titulo.stack}; font-weight: 800; font-size: 1.5rem; color: ${PALETA_SIGAP.textoPrincipal}; }
    .card-aguardando strong { color: ${PALETA_SIGAP.ambarTexto}; }
    .card-devolvidos strong { color: ${PALETA_SIGAP.verdeHistorico}; }
    table { width: 100%; border-collapse: collapse; background: ${PALETA_SIGAP.branco}; border: 1px solid ${PALETA_SIGAP.borda}; border-radius: 12px; overflow: hidden; }
    th { background: ${PALETA_SIGAP.verdeHistorico}; color: ${PALETA_SIGAP.branco}; text-align: left; font-family: ${TIPOGRAFIA_SIGAP.titulo.stack}; font-weight: 700; font-size: 0.82rem; padding: 11px 14px; border-bottom: 2px solid ${PALETA_SIGAP.vermelhoInstitucional}; }
    td { padding: 11px 14px; border-top: 1px solid ${PALETA_SIGAP.bordaDivisoria}; font-size: 0.88rem; vertical-align: top; }
    tbody tr:nth-child(even) td { background: #F9FBFC; }
    .celula-foto { width: 112px; vertical-align: middle; }
    .foto-thumb { display: block; width: 92px; height: 68px; object-fit: cover; border-radius: 8px; border: 1px solid ${PALETA_SIGAP.borda}; background: ${PALETA_SIGAP.cinzaNeutro}; }
    .sem-foto { display: inline-block; font-size: 0.78rem; color: ${PALETA_SIGAP.textoSuave}; font-style: italic; }
    .sub { font-size: 0.8rem; color: ${PALETA_SIGAP.textoSuave}; margin-top: 3px; }
    .mono { font-family: ${TIPOGRAFIA_SIGAP.mono.stack}; font-weight: 600; color: ${PALETA_SIGAP.verdeHistorico}; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 7px; font-size: 0.76rem; font-weight: 700; }
    .status-aguardando { background: ${PALETA_SIGAP.ambarSuave}; color: ${PALETA_SIGAP.ambarTexto}; border: 1px solid ${PALETA_SIGAP.ambarBorda}; }
    .status-devolvido { background: ${PALETA_SIGAP.verdeSuave}; color: ${PALETA_SIGAP.verdeHistorico}; border: 1px solid ${PALETA_SIGAP.verdeClaroBorda}; }
    .vazio { text-align: center; padding: 28px; color: ${PALETA_SIGAP.textoSuave}; }
    footer { margin-top: 18px; padding-top: 12px; border-top: 1px solid ${PALETA_SIGAP.borda}; font-size: 0.82rem; color: ${PALETA_SIGAP.textoSecundario}; }
    @media (max-width: 720px) { header { flex-direction: column; align-items: flex-start; } .resumo { grid-template-columns: 1fr; } }
    @media print { body { background: ${PALETA_SIGAP.branco}; } .card, table { border-color: ${PALETA_SIGAP.bordaForte}; } }
  </style>
</head>
<body>
  <header>
    <div class="cabecalho-texto">
      <h1>SIGAP — Relatório de Objetos Registrados</h1>
      <p>${escaparHtml(CAMPUS_NOME)} · ${escaparHtml(SETORES_SIGLA)} (${escaparHtml(SALA_ENTREGA)}) · Emitido em ${escaparHtml(emitidoEm)} · ${escaparHtml(filtrosTexto)}</p>
    </div>
    <div class="cabecalho-fachadas" aria-hidden="true">
      <svg viewBox="${CASARAO_VIEWBOX}" xmlns="http://www.w3.org/2000/svg">${CASARAO_PATHS.map((d) => `<path d="${d}" />`).join('')}</svg>
      <span class="cabecalho-trilho-elo"></span>
      <svg viewBox="${ROTUNDA_VIEWBOX}" xmlns="http://www.w3.org/2000/svg"><path d="${ROTUNDA_PATH}" /></svg>
    </div>
  </header>
  <main>
    <div class="resumo">
      <div class="card card-total"><span>Total listado</span><strong>${resumo.total}</strong></div>
      <div class="card card-aguardando"><span>Aguardando dono</span><strong>${resumo.aguardando}</strong></div>
      <div class="card card-devolvidos"><span>Devolvidos</span><strong>${resumo.devolvidos}</strong></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Código</th>
          <th>Foto</th>
          <th>Objeto e descrição</th>
          <th>Local e sala</th>
          <th>Turno e data</th>
          <th>Encontrado por</th>
          <th>Situação</th>
        </tr>
      </thead>
      <tbody>${linhas}</tbody>
    </table>
    <footer>${contatosHtml}</footer>
  </main>
</body>
</html>`;

  return new Blob([html], { type: 'text/html;charset=utf-8' });
}
