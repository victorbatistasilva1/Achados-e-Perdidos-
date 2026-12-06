import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  CASARAO_PATHS,
  CASARAO_VIEWBOX,
  ROTUNDA_PATH,
  ROTUNDA_VIEWBOX,
} from '../components/FachadasCampus';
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

/**
 * Gera um documento PDF A4 paisagem institucional pronto para impressão e arquivamento.
 */
export function gerarPdfItens(
  itens: ItemAchado[],
  contexto?: ContextoExportacao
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

  // Faixa institucional verde-floresta + filete vermelho IFRN
  doc.setFillColor(7, 58, 29);
  doc.rect(0, 0, larguraPagina, 26, 'F');
  doc.setFillColor(200, 30, 43);
  doc.rect(0, 26, larguraPagina, 1.4, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SIGAP — Relatório de Objetos Registrados', 14, 11.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(209, 250, 229);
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
      fundo: [244, 247, 245],
      borda: [216, 227, 220],
      texto: [13, 31, 21],
    },
    {
      rotulo: 'Aguardando dono',
      valor: resumo.aguardando,
      fundo: [254, 242, 242],
      borda: [254, 202, 202],
      texto: [153, 27, 27],
    },
    {
      rotulo: 'Devolvidos',
      valor: resumo.devolvidos,
      fundo: [236, 253, 243],
      borda: [167, 226, 190],
      texto: [10, 66, 33],
    },
  ];

  cards.forEach((card, indice) => {
    const x = 14 + indice * (larguraCard + 5);
    doc.setFillColor(...card.fundo);
    doc.setDrawColor(...card.borda);
    doc.roundedRect(x, yResumo, larguraCard, 13, 2, 2, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(67, 87, 75);
    doc.text(card.rotulo, x + 4, yResumo + 5.2);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(...card.texto);
    doc.text(String(card.valor), x + 4, yResumo + 10.6);
  });

  const exibirSensiveis = contexto?.exibirDadosSensiveis !== false;
  const corpoTabela =
    itens.length > 0
      ? itens.map((item) => {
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

          return [
            item.codigo,
            `${item.nome}${item.descricao ? `\n${item.descricao}` : ''}`,
            localTexto,
            `${item.turno}\n${formatarDataBR(item.dataAchado)}`,
            encontradoTexto,
            situacaoTexto,
          ];
        })
      : [['—', 'Nenhum objeto compatível com os filtros atuais.', '—', '—', '—', '—']];

  const rodapeContatos = CONTATOS_SETORES.map(
    (s) => `${s.sigla}: ${s.email} (${s.telefone})`
  ).join('   |   ');

  autoTable(doc, {
    startY: 50,
    margin: { left: 14, right: 14, bottom: 18 },
    head: [
      [
        'Código',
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
      cellPadding: 2.8,
      textColor: [13, 31, 21],
      lineColor: [216, 227, 220],
      lineWidth: 0.2,
      valign: 'middle',
      overflow: 'linebreak',
    },
    headStyles: {
      fillColor: [14, 90, 42],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    alternateRowStyles: {
      fillColor: [247, 252, 249],
    },
    columnStyles: {
      0: { cellWidth: 24, fontStyle: 'bold', textColor: [10, 66, 33] },
      1: { cellWidth: 74 },
      2: { cellWidth: 46 },
      3: { cellWidth: 30 },
      4: { cellWidth: 45 },
      5: { cellWidth: 50 },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 5 && itens.length > 0) {
        const item = itens[data.row.index];
        if (item?.status === 'devolvido') {
          data.cell.styles.fillColor = [236, 253, 243];
          data.cell.styles.textColor = [10, 66, 33];
          data.cell.styles.fontStyle = 'bold';
        } else {
          data.cell.styles.fillColor = [254, 242, 242];
          data.cell.styles.textColor = [153, 27, 27];
          data.cell.styles.fontStyle = 'bold';
        }
      }
    },
    didDrawPage: (data) => {
      const totalPaginas = doc.getNumberOfPages();
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(7.8);
      doc.setTextColor(96, 117, 104);
      doc.text(rodapeContatos, 14, alturaPagina - 8);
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

  const alturaCabecalho = 132;
  const alturaCards = 104;
  const alturaHeaderTabela = 46;
  const alturaLinha = 74;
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

  // Fundo neutro
  ctx.fillStyle = '#F4F7F5';
  ctx.fillRect(0, 0, largura, alturaTotal);

  // Cabeçalho verde-floresta -> esmeralda + filete vermelho IFRN
  const grad = ctx.createLinearGradient(0, 0, largura, alturaCabecalho);
  grad.addColorStop(0, '#041D0F');
  grad.addColorStop(0.55, '#073A1D');
  grad.addColorStop(1, '#0E5C2F');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, largura, alturaCabecalho);

  ctx.fillStyle = '#C81E2B';
  ctx.fillRect(0, alturaCabecalho, largura, 4);

  // Marca e título no cabeçalho
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 28px "Plus Jakarta Sans", Manrope, system-ui, sans-serif';
  ctx.fillText('SIGAP — Quadro de Achados & Perdidos', paddingX, 54);

  ctx.fillStyle = '#D1FAE5';
  ctx.font = '500 15px Manrope, system-ui, sans-serif';
  ctx.fillText(
    `${CAMPUS_NOME} · ${SETORES_SIGLA} (${SALA_ENTREGA})`,
    paddingX,
    84
  );

  ctx.textAlign = 'right';
  ctx.fillStyle = '#A7F3D0';
  ctx.font = '600 13px "JetBrains Mono", monospace';
  ctx.fillText(`Emitido em ${formatarDataHoraAtualBR()}`, largura - paddingX, 52);
  ctx.fillStyle = 'rgba(236, 253, 245, 0.85)';
  ctx.font = '500 13px Manrope, system-ui, sans-serif';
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
      bg: '#FFFFFF',
      borda: '#D8E3DC',
      corValor: '#0D1F15',
    },
    {
      rotulo: 'AGUARDANDO DONO',
      valor: String(resumo.aguardando),
      bg: '#FEF2F2',
      borda: '#FECACA',
      corValor: '#991B1B',
    },
    {
      rotulo: 'DEVOLVIDOS',
      valor: String(resumo.devolvidos),
      bg: '#ECFDF3',
      borda: '#A7E2BE',
      corValor: '#0A4221',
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

    ctx.fillStyle = '#607568';
    ctx.font = '700 11px Manrope, system-ui, sans-serif';
    ctx.fillText(c.rotulo, x + 20, yCards + 26);

    ctx.fillStyle = c.corValor;
    ctx.font = '800 28px "Plus Jakarta Sans", Manrope, system-ui, sans-serif';
    ctx.fillText(c.valor, x + 20, yCards + 57);
  });

  // Container da tabela
  const yTabela = yCards + alturaCards;
  const larguraTabela = largura - paddingX * 2;
  const alturaTabela = alturaHeaderTabela + totalLinhas * alturaLinha;

  desenharRetanguloArredondado(ctx, paddingX, yTabela, larguraTabela, alturaTabela, 16);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = '#D8E3DC';
  ctx.stroke();

  // Cabeçalho da tabela
  ctx.save();
  desenharRetanguloArredondado(ctx, paddingX, yTabela, larguraTabela, alturaTabela, 16);
  ctx.clip();

  ctx.fillStyle = '#0E5A2A';
  ctx.fillRect(paddingX, yTabela, larguraTabela, alturaHeaderTabela);

  const cols = [
    { x: paddingX + 18, titulo: 'CÓDIGO' },
    { x: paddingX + 132, titulo: 'OBJETO E DESCRIÇÃO' },
    { x: paddingX + 492, titulo: 'LOCAL / SALA' },
    { x: paddingX + 716, titulo: 'TURNO / DATA' },
    { x: paddingX + 876, titulo: 'ENCONTRADO POR' },
    { x: paddingX + 1052, titulo: 'SITUAÇÃO' },
  ];

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 12px Manrope, system-ui, sans-serif';
  cols.forEach((col) => {
    ctx.fillText(col.titulo, col.x, yTabela + 27);
  });

  if (itensExibidos.length === 0) {
    ctx.fillStyle = '#607568';
    ctx.font = '500 15px Manrope, system-ui, sans-serif';
    ctx.fillText(
      'Nenhum objeto compatível com os filtros selecionados.',
      paddingX + 20,
      yTabela + alturaHeaderTabela + 42
    );
  } else {
    itensExibidos.forEach((item, idx) => {
      const yLinha = yTabela + alturaHeaderTabela + idx * alturaLinha;
      if (idx % 2 === 1) {
        ctx.fillStyle = '#F8FBF9';
        ctx.fillRect(paddingX, yLinha, larguraTabela, alturaLinha);
      }

      if (idx > 0) {
        ctx.fillStyle = '#E5EEE8';
        ctx.fillRect(paddingX, yLinha, larguraTabela, 1);
      }

      const devolvido = item.status === 'devolvido';

      // Código
      ctx.fillStyle = '#0A4221';
      ctx.font = '700 13px "JetBrains Mono", monospace';
      ctx.fillText(item.codigo, cols[0].x, yLinha + 41);

      // Objeto + descrição
      ctx.fillStyle = '#0D1F15';
      ctx.font = '700 14px Manrope, system-ui, sans-serif';
      const tituloLinhas = quebrarLinhasCanvas(ctx, item.nome, 340, 1);
      ctx.fillText(tituloLinhas[0], cols[1].x, yLinha + 30);

      ctx.fillStyle = '#607568';
      ctx.font = '400 12.5px Manrope, system-ui, sans-serif';
      const descLinhas = quebrarLinhasCanvas(
        ctx,
        item.descricao || 'Sem descrição detalhada',
        340,
        1
      );
      ctx.fillText(descLinhas[0], cols[1].x, yLinha + 51);

      // Local / sala
      ctx.fillStyle = '#0D1F15';
      ctx.font = '600 13px Manrope, system-ui, sans-serif';
      const localLinhas = quebrarLinhasCanvas(
        ctx,
        formatarLocalItem(item, false),
        208,
        1
      );
      ctx.fillText(localLinhas[0], cols[2].x, yLinha + 31);
      if (item.sala) {
        ctx.fillStyle = '#607568';
        ctx.font = '500 12px Manrope, system-ui, sans-serif';
        ctx.fillText(`Sala ${item.sala}`, cols[2].x, yLinha + 50);
      }

      // Turno / data
      ctx.fillStyle = '#0D1F15';
      ctx.font = '600 13px Manrope, system-ui, sans-serif';
      ctx.fillText(item.turno, cols[3].x, yLinha + 31);
      ctx.fillStyle = '#607568';
      ctx.font = '500 12px "JetBrains Mono", monospace';
      ctx.fillText(formatarDataBR(item.dataAchado), cols[3].x, yLinha + 50);

      // Encontrado por
      ctx.fillStyle = '#43574B';
      ctx.font = '500 12.5px Manrope, system-ui, sans-serif';
      const encLinhas = quebrarLinhasCanvas(ctx, formatarEncontradoPorItem(item), 160, 2);
      ctx.fillText(encLinhas[0], cols[4].x, yLinha + (encLinhas[1] ? 30 : 41));
      if (encLinhas[1]) {
        ctx.fillText(encLinhas[1], cols[4].x, yLinha + 49);
      }

      // Situação
      const badgeW = 122;
      const badgeH = 26;
      const badgeX = cols[5].x;
      const badgeY = yLinha + (devolvido && item.donoNome ? 14 : 24);
      desenharRetanguloArredondado(ctx, badgeX, badgeY, badgeW, badgeH, 8);
      ctx.fillStyle = devolvido ? '#ECFDF3' : '#FEF2F2';
      ctx.fill();
      ctx.lineWidth = 1;
      ctx.strokeStyle = devolvido ? '#A7E2BE' : '#FECACA';
      ctx.stroke();

      ctx.fillStyle = devolvido ? '#0A4221' : '#991B1B';
      ctx.font = '700 11.5px Manrope, system-ui, sans-serif';
      ctx.fillText(
        devolvido ? 'Devolvido' : 'Aguardando dono',
        badgeX + 10,
        badgeY + 17
      );

      if (devolvido && item.donoNome) {
        ctx.fillStyle = '#43574B';
        ctx.font = '500 11.5px Manrope, system-ui, sans-serif';
        const donoLinha = quebrarLinhasCanvas(ctx, item.donoNome, 126, 1)[0];
        ctx.fillText(donoLinha, badgeX, yLinha + 57);
      }
    });
  }

  ctx.restore();

  let yAtual = yTabela + alturaTabela + 20;
  if (ocultados > 0) {
    ctx.fillStyle = '#607568';
    ctx.font = '600 13px Manrope, system-ui, sans-serif';
    ctx.fillText(
      `+ ${ocultados} objeto(s) adicionais não exibidos na prévia em imagem. Para a lista completa, exporte em PDF, Excel ou CSV.`,
      paddingX,
      yAtual + 8
    );
    yAtual += alturaAvisoOcultos;
  }

  // Rodapé com contatos oficiais da SEAC e COAPAC
  ctx.fillStyle = '#D8E3DC';
  ctx.fillRect(paddingX, yAtual, largura - paddingX * 2, 1);

  ctx.fillStyle = '#43574B';
  ctx.font = '600 12.5px Manrope, system-ui, sans-serif';
  const contatosLinha = CONTATOS_SETORES.map(
    (s) => `${s.nome}: ${s.email} · ${s.telefone}`
  ).join('   |   ');
  ctx.fillText(contatosLinha, paddingX, yAtual + 26);

  ctx.fillStyle = '#607568';
  ctx.font = '500 12px Manrope, system-ui, sans-serif';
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

            return `<tr>
              <td class="mono">${escaparHtml(item.codigo)}</td>
              <td><strong>${escaparHtml(item.nome)}</strong>${item.descricao ? `<div class="sub">${escaparHtml(item.descricao)}</div>` : ''}</td>
              <td>${escaparHtml(formatarLocalItem(item, false))}${item.sala ? `<div class="sub">Sala ${escaparHtml(item.sala)}</div>` : ''}</td>
              <td>${escaparHtml(item.turno)}<div class="sub mono">${escaparHtml(formatarDataBR(item.dataAchado))}</div></td>
              <td>${escaparHtml(formatarEncontradoPorItem(item))}</td>
              <td><span class="badge ${situacaoClasse}">${situacaoTexto}</span>${detalhesDevolucao}</td>
            </tr>`;
          })
          .join('')
      : `<tr><td colspan="6" class="vazio">Nenhum objeto compatível com os filtros atuais.</td></tr>`;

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
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f4f7f5; color: #0d1f15; }
    header { position: relative; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 20px; background: linear-gradient(132deg, #16271e, #244735); color: #fff; padding: 24px 32px; border-bottom: 3px solid #c62828; }
    header .cabecalho-texto { position: relative; z-index: 1; }
    header .cabecalho-fachadas { display: flex; align-items: flex-end; gap: 12px; opacity: 0.22; flex-shrink: 0; color: #d1fae5; }
    header .cabecalho-fachadas svg { height: 42px; width: auto; display: block; fill: currentColor; }
    header h1 { margin: 0 0 6px; font-size: 1.45rem; }
    header p { margin: 0; color: #d1fae5; font-size: 0.9rem; }
    main { max-width: 1180px; margin: 24px auto; padding: 0 20px 36px; }
    .resumo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 18px; }
    .card { background: #fff; border: 1px solid #d8e3dc; border-radius: 12px; padding: 14px 18px; }
    .card span { display: block; font-size: 0.78rem; color: #607568; font-weight: 600; }
    .card strong { font-size: 1.5rem; }
    table { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #d8e3dc; border-radius: 12px; overflow: hidden; }
    th { background: #2e7d32; color: #fff; text-align: left; font-size: 0.82rem; padding: 11px 14px; }
    td { padding: 11px 14px; border-top: 1px solid #e5eee8; font-size: 0.88rem; vertical-align: top; }
    .sub { font-size: 0.8rem; color: #607568; margin-top: 3px; }
    .mono { font-family: ui-monospace, monospace; font-weight: 600; }
    .badge { display: inline-block; padding: 3px 9px; border-radius: 7px; font-size: 0.76rem; font-weight: 700; }
    .status-aguardando { background: #fef2f2; color: #991b1b; border: 1px solid #fecaca; }
    .status-devolvido { background: #ecfdf3; color: #0a4221; border: 1px solid #a7e2be; }
    .vazio { text-align: center; padding: 28px; color: #607568; }
    footer { margin-top: 18px; font-size: 0.82rem; color: #43574b; }
    @media (max-width: 720px) { header { flex-direction: column; align-items: flex-start; } }
    @media print { body { background: #fff; } .card, table { border-color: #cbd5e1; } }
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
      <svg viewBox="${ROTUNDA_VIEWBOX}" xmlns="http://www.w3.org/2000/svg"><path d="${ROTUNDA_PATH}" /></svg>
    </div>
  </header>
  <main>
    <div class="resumo">
      <div class="card"><span>Total listado</span><strong>${resumo.total}</strong></div>
      <div class="card"><span>Aguardando dono</span><strong>${resumo.aguardando}</strong></div>
      <div class="card"><span>Devolvidos</span><strong>${resumo.devolvidos}</strong></div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Código</th>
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
