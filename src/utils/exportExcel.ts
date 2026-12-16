import writeXlsxFile, {
  type Image,
  type Row,
  type SheetData,
} from 'write-excel-file/universal';
import { PALETA_SIGAP } from '../config/identidadeVisual';
import type { ItemAchado } from '../types/sigap';
import {
  detectarTipoImagemPorBytes,
  formatarDataBR,
  formatarEncontradoPorItem,
  formatarLocalItem,
  mascararContato,
  mascararCpf,
  mascararMatricula,
  sanitizarUrlImagem,
} from './sigapLogic';

/**
 * Neutraliza prefixos de fórmula em planilhas para evitar execução indevida no Excel.
 */
export function sanitizarCelulaPlanilha(valor: string): string {
  const texto = String(valor ?? '').replace(/\r?\n/g, ' ').trim();
  if (/^[=+\-@\t\r]/.test(texto)) {
    return `'${texto}`;
  }
  return texto;
}

const ESTILO_CABECALHO = {
  fontWeight: 'bold' as const,
  textColor: PALETA_SIGAP.branco,
  backgroundColor: PALETA_SIGAP.verdeHistorico,
  borderColor: PALETA_SIGAP.verdeProfundo,
  borderStyle: 'thin' as const,
  bottomBorderColor: PALETA_SIGAP.vermelhoInstitucional,
  bottomBorderStyle: 'medium' as const,
  alignVertical: 'center' as const,
  height: 26,
  wrap: true,
};

const LARGURAS_COLUNAS = [
  { width: 12 }, // Código
  { width: 17 }, // Foto
  { width: 30 }, // Objeto
  { width: 36 }, // Descrição
  { width: 16 }, // Local
  { width: 10 }, // Sala
  { width: 13 }, // Turno
  { width: 16 }, // Data do achado
  { width: 26 }, // Encontrado por
  { width: 24 }, // Matrícula (encontrado por)
  { width: 24 }, // Registrado por
  { width: 18 }, // Situação
  { width: 26 }, // Nome do dono
  { width: 18 }, // Matrícula do dono
  { width: 18 }, // Data da devolução
  { width: 18 }, // Vínculo do dono
  { width: 18 }, // CPF do dono
  { width: 28 }, // Contato do dono
];

const CABECALHOS = [
  'Código',
  'Foto',
  'Objeto',
  'Descrição',
  'Local',
  'Sala',
  'Turno',
  'Data do achado',
  'Encontrado por',
  'Matrícula (encontrado por)',
  'Registrado por',
  'Situação',
  'Nome do dono',
  'Matrícula do dono',
  'Data da devolução',
  'Vínculo do dono',
  'CPF do dono',
  'Contato do dono',
];

function decodificarBase64ParaBytes(base64: string): Uint8Array | null {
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

function obterDimensoesNaturaisImagem(
  bytes: Uint8Array,
  contentType: string
): { largura: number; altura: number } | null {
  if (contentType === 'image/png' && bytes.length >= 24) {
    const largura =
      ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0;
    const altura =
      ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0;
    if (largura > 0 && altura > 0) return { largura, altura };
  }

  if (
    contentType === 'image/jpeg' &&
    bytes.length >= 4 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8
  ) {
    let offset = 2;
    while (offset + 4 < bytes.length) {
      while (offset < bytes.length && bytes[offset] === 0xff) {
        offset += 1;
      }
      if (offset >= bytes.length) break;
      const marcador = bytes[offset];
      offset += 1;

      if (
        marcador === 0xd8 ||
        marcador === 0xd9 ||
        marcador === 0x00 ||
        (marcador >= 0xd0 && marcador <= 0xd7)
      ) {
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
        if (largura > 0 && altura > 0) return { largura, altura };
        return null;
      }
      offset += tamanho;
    }
  }
  return null;
}

function calcularTamanhoMiniaturaExcel(
  dims: { largura: number; altura: number } | null
): { width: number; height: number } {
  const maxW = 98;
  const maxH = 62;
  if (!dims || dims.largura <= 0 || dims.altura <= 0) {
    return { width: 82, height: 62 };
  }
  const escala = Math.min(maxW / dims.largura, maxH / dims.altura);
  return {
    width: Math.max(16, Math.round(dims.largura * escala)),
    height: Math.max(16, Math.round(dims.altura * escala)),
  };
}

async function resolverImagemParaExcel(
  item: ItemAchado,
  linhaExcel1Based: number
): Promise<Image | null> {
  const urlSegura = sanitizarUrlImagem(item.fotoUrl);
  if (!urlSegura) return null;

  let bytes: Uint8Array | null = null;
  let contentType: 'image/png' | 'image/jpeg' | 'image/webp' | null = null;

  const matchData = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/i.exec(
    urlSegura
  );
  if (matchData) {
    const tipoBruto = matchData[1].toLowerCase();
    contentType =
      tipoBruto === 'png'
        ? 'image/png'
        : tipoBruto === 'webp'
          ? 'image/webp'
          : 'image/jpeg';
    bytes = decodificarBase64ParaBytes(matchData[2]);
  } else if (/^https:\/\//i.test(urlSegura) && typeof fetch === 'function') {
    try {
      const resp = await fetch(urlSegura, {
        signal: AbortSignal.timeout(4000),
      });
      if (resp.ok) {
        const buf = await resp.arrayBuffer();
        if (buf.byteLength > 12 && buf.byteLength <= 2_500_000) {
          const u8 = new Uint8Array(buf);
          const detectado = detectarTipoImagemPorBytes(u8);
          if (detectado) {
            bytes = u8;
            contentType = detectado;
          }
        }
      }
    } catch {
      return null;
    }
  }

  if (!bytes || !contentType) return null;

  const dims = obterDimensoesNaturaisImagem(bytes, contentType);
  const { width, height } = calcularTamanhoMiniaturaExcel(dims);

  const bufferExato = bytes.buffer.slice(
    bytes.byteOffset,
    bytes.byteOffset + bytes.byteLength
  ) as ArrayBuffer;

  return {
    content: bufferExato,
    contentType,
    width,
    height,
    dpi: 96,
    anchor: {
      row: linhaExcel1Based,
      column: 2,
    },
    offsetX: 6,
    offsetY: 4,
    title: item.codigo,
    description: `Foto de ${item.nome}`,
  };
}

/**
 * Monta os dados tabulares tipados para exportação em planilha Excel (.xlsx),
 * mascarando documentos e contatos quando o usuário não tem acesso completo.
 */
export function montarDadosPlanilhaExcel(
  itens: ItemAchado[],
  opcoes?: {
    exibirDadosSensiveis?: boolean;
    linhasComImagemEmbutida?: Set<number>;
  }
): SheetData {
  const exibirSensiveis = opcoes?.exibirDadosSensiveis !== false;
  const linhaCabecalho: Row = CABECALHOS.map((titulo) => ({
    value: titulo,
    type: String,
    ...ESTILO_CABECALHO,
  }));

  const linhasDados: Row[] = itens.map((item, idx) => {
    const devolvido = item.status === 'devolvido';
    const situacao = devolvido ? 'Devolvido' : 'Aguardando dono';
    const fundoLinha = idx % 2 === 1 ? '#F9FBFC' : PALETA_SIGAP.branco;
    const estiloCelula = {
      backgroundColor: fundoLinha,
      textColor: PALETA_SIGAP.textoPrincipal,
      borderColor: PALETA_SIGAP.borda,
      borderStyle: 'thin' as const,
      alignVertical: 'center' as const,
    };
    const estiloSituacao = devolvido
      ? {
          backgroundColor: PALETA_SIGAP.verdeSuave,
          textColor: PALETA_SIGAP.verdeHistorico,
          borderColor: PALETA_SIGAP.verdeClaroBorda,
          borderStyle: 'thin' as const,
          fontWeight: 'bold' as const,
          alignVertical: 'center' as const,
        }
      : {
          backgroundColor: PALETA_SIGAP.ambarSuave,
          textColor: PALETA_SIGAP.ambarTexto,
          borderColor: PALETA_SIGAP.ambarBorda,
          borderStyle: 'thin' as const,
          fontWeight: 'bold' as const,
          alignVertical: 'center' as const,
        };
    const fotoEmbutida = opcoes?.linhasComImagemEmbutida?.has(idx) ?? false;
    const fotoSegura = sanitizarUrlImagem(item.fotoUrl);
    const valorCelulaFoto = fotoEmbutida
      ? ''
      : fotoSegura
        ? sanitizarCelulaPlanilha(fotoSegura)
        : 'Sem foto';
    const estiloLinhaFoto = fotoEmbutida ? { height: 56 } : {};

    return [
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(item.codigo),
        type: String,
        fontWeight: 'bold',
        textColor: PALETA_SIGAP.verdeHistorico,
        ...estiloLinhaFoto,
      },
      {
        ...estiloCelula,
        value: valorCelulaFoto,
        type: String,
        textColor: fotoEmbutida
          ? PALETA_SIGAP.textoPrincipal
          : PALETA_SIGAP.textoSuave,
        align: 'center' as const,
      },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.nome), type: String, wrap: true },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.descricao || ''), type: String, wrap: true },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(formatarLocalItem(item, false)), type: String },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.sala || ''), type: String },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.turno), type: String },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(formatarDataBR(item.dataAchado)), type: String },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(formatarEncontradoPorItem(item)), type: String },
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(
          mascararMatricula(item.encontradoPorMatricula, exibirSensiveis)
        ),
        type: String,
      },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.registradoPor || ''), type: String },
      { value: situacao, type: String, ...estiloSituacao },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.donoNome || ''), type: String },
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(
          mascararMatricula(item.donoMatricula, exibirSensiveis)
        ),
        type: String,
      },
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(
          item.devolvidoEm ? formatarDataBR(item.devolvidoEm) : ''
        ),
        type: String,
      },
      { ...estiloCelula, value: sanitizarCelulaPlanilha(item.donoTipo || ''), type: String },
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(mascararCpf(item.donoCpf, exibirSensiveis)),
        type: String,
      },
      {
        ...estiloCelula,
        value: sanitizarCelulaPlanilha(
          mascararContato(item.donoContato, exibirSensiveis)
        ),
        type: String,
      },
    ];
  });

  return [linhaCabecalho, ...linhasDados];
}

/**
 * Gera um Blob .xlsx real compatível com Microsoft Excel, LibreOffice e Google Sheets,
 * embutindo as fotos dos objetos diretamente nas células da coluna Foto.
 */
export async function gerarPlanilhaExcelItens(
  itens: ItemAchado[],
  opcoes?: { exibirDadosSensiveis?: boolean }
): Promise<Blob> {
  const imagensResolvidas = await Promise.all(
    itens.map((item, idx) => resolverImagemParaExcel(item, idx + 2))
  );
  const linhasComImagemEmbutida = new Set<number>();
  const images: Image[] = [];

  imagensResolvidas.forEach((img, idx) => {
    if (img) {
      linhasComImagemEmbutida.add(idx);
      images.push(img);
    }
  });

  const dados = montarDadosPlanilhaExcel(itens, {
    ...opcoes,
    linhasComImagemEmbutida,
  });

  const bruto = await writeXlsxFile(
    dados,
    {
      sheet: 'Objetos registrados',
      columns: LARGURAS_COLUNAS,
      stickyRowsCount: 1,
      ...(images.length > 0 ? { images } : {}),
    },
    {
      fontFamily: 'Inter',
      fontSize: 11,
    }
  ).toBlob();

  const buffer = await bruto.arrayBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
