import writeXlsxFile, { type Row, type SheetData } from 'write-excel-file/universal';
import type { ItemAchado } from '../types/sigap';
import {
  formatarDataBR,
  formatarEncontradoPorItem,
  formatarLocalItem,
  mascararContato,
  mascararCpf,
  mascararMatricula,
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
  textColor: '#FFFFFF',
  backgroundColor: '#0E5A2A',
  alignVertical: 'center' as const,
  height: 26,
  wrap: true,
};

const LARGURAS_COLUNAS = [
  { width: 12 }, // Código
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

/**
 * Monta os dados tabulares tipados para exportação em planilha Excel (.xlsx),
 * mascarando documentos e contatos quando o usuário não tem acesso completo.
 */
export function montarDadosPlanilhaExcel(
  itens: ItemAchado[],
  opcoes?: { exibirDadosSensiveis?: boolean }
): SheetData {
  const exibirSensiveis = opcoes?.exibirDadosSensiveis !== false;
  const linhaCabecalho: Row = CABECALHOS.map((titulo) => ({
    value: titulo,
    type: String,
    ...ESTILO_CABECALHO,
  }));

  const linhasDados: Row[] = itens.map((item) => {
    const devolvido = item.status === 'devolvido';
    const situacao = devolvido ? 'Devolvido' : 'Aguardando dono';
    const estiloSituacao = devolvido
      ? { backgroundColor: '#EEF6EF', textColor: '#0E5A2A', fontWeight: 'bold' as const }
      : { backgroundColor: '#FDF1F2', textColor: '#9E1520', fontWeight: 'bold' as const };

    return [
      { value: sanitizarCelulaPlanilha(item.codigo), type: String, fontWeight: 'bold' },
      { value: sanitizarCelulaPlanilha(item.nome), type: String, wrap: true },
      { value: sanitizarCelulaPlanilha(item.descricao || ''), type: String, wrap: true },
      { value: sanitizarCelulaPlanilha(formatarLocalItem(item, false)), type: String },
      { value: sanitizarCelulaPlanilha(item.sala || ''), type: String },
      { value: sanitizarCelulaPlanilha(item.turno), type: String },
      { value: sanitizarCelulaPlanilha(formatarDataBR(item.dataAchado)), type: String },
      { value: sanitizarCelulaPlanilha(formatarEncontradoPorItem(item)), type: String },
      {
        value: sanitizarCelulaPlanilha(
          mascararMatricula(item.encontradoPorMatricula, exibirSensiveis)
        ),
        type: String,
      },
      { value: sanitizarCelulaPlanilha(item.registradoPor || ''), type: String },
      { value: situacao, type: String, ...estiloSituacao },
      { value: sanitizarCelulaPlanilha(item.donoNome || ''), type: String },
      {
        value: sanitizarCelulaPlanilha(
          mascararMatricula(item.donoMatricula, exibirSensiveis)
        ),
        type: String,
      },
      {
        value: sanitizarCelulaPlanilha(
          item.devolvidoEm ? formatarDataBR(item.devolvidoEm) : ''
        ),
        type: String,
      },
      { value: sanitizarCelulaPlanilha(item.donoTipo || ''), type: String },
      {
        value: sanitizarCelulaPlanilha(mascararCpf(item.donoCpf, exibirSensiveis)),
        type: String,
      },
      {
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
 * Gera um Blob .xlsx real compatível com Microsoft Excel, LibreOffice e Google Sheets.
 */
export async function gerarPlanilhaExcelItens(
  itens: ItemAchado[],
  opcoes?: { exibirDadosSensiveis?: boolean }
): Promise<Blob> {
  const dados = montarDadosPlanilhaExcel(itens, opcoes);
  const bruto = await writeXlsxFile(
    dados,
    {
      sheet: 'Objetos registrados',
      columns: LARGURAS_COLUNAS,
      stickyRowsCount: 1,
    },
    {
      fontFamily: 'Calibri',
      fontSize: 11,
    }
  ).toBlob();

  const buffer = await bruto.arrayBuffer();
  return new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}
