import type {
  AlteracaoCampoObjeto,
  DevolucaoInput,
  EditarItemInput,
  EventoAuditoria,
  HistoricoAlteracaoItem,
  ItemAchado,
  NovoItemInput,
  SolicitacaoLgpd,
  StatusSolicitacaoLgpd,
  TipoDireitoLgpd,
  UsuarioSistema,
} from '../types/sigap';
import {
  detectarTipoImagemPorBytes,
  ehFotoRealValida,
  MENSAGEM_FOTO_OBRIGATORIA,
  sanitizarTexto,
} from '../utils/sigapLogic';
import { requisitarApi } from './apiClient';

const CHAVE_TUTORIAL_VISTO = 'sigap_tutorial_visto_v2';
const CHAVE_VERSAO_VISTA = 'sigap_versao_vista_v2';

/**
 * Valida magic bytes e redimensiona imagem raster (PNG, JPEG ou WebP) antes do envio.
 */
export async function comprimirImagemParaDataUrl(arquivo: File): Promise<string> {
  const cabecalhoBuffer = await arquivo.slice(0, 16).arrayBuffer();
  const tipoDetectado = detectarTipoImagemPorBytes(new Uint8Array(cabecalhoBuffer));
  if (!tipoDetectado) {
    throw new Error('Formato de imagem inválido. Utilize apenas PNG, JPEG ou WebP.');
  }

  return new Promise((resolve, reject) => {
    const leitor = new FileReader();
    leitor.onerror = () =>
      reject(new Error('Não foi possível ler a imagem selecionada.'));
    leitor.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Arquivo de imagem inválido ou corrompido.'));
      img.onload = () => {
        const maxLargura = 640;
        const escala = img.width > maxLargura ? maxLargura / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * escala));
        canvas.height = Math.max(1, Math.round(img.height * escala));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Falha ao processar imagem.'));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const resultado = canvas.toDataURL('image/jpeg', 0.72);
        if (!ehFotoRealValida(resultado)) {
          reject(new Error('Não foi possível gerar uma fotografia válida a partir deste arquivo.'));
          return;
        }
        resolve(resultado);
      };
      img.src = String(leitor.result);
    };
    leitor.readAsDataURL(arquivo);
  });
}

export async function listarItensApi(): Promise<ItemAchado[]> {
  const res = await requisitarApi<{ itens: ItemAchado[] }>('/api/itens');
  return Array.isArray(res.itens) ? res.itens : [];
}

export async function listarPendenciasFotografiaApi(): Promise<{
  totalAcervo: number;
  totalPendentes: number;
  itens: ItemAchado[];
}> {
  return requisitarApi<{
    totalAcervo: number;
    totalPendentes: number;
    itens: ItemAchado[];
  }>('/api/itens/pendencias-fotografia');
}

export async function registrarItemApi(input: NovoItemInput): Promise<ItemAchado> {
  if (!ehFotoRealValida(input.fotoUrl)) {
    throw new Error(MENSAGEM_FOTO_OBRIGATORIA);
  }
  const res = await requisitarApi<{ item: ItemAchado }>('/api/itens', {
    metodo: 'POST',
    corpo: input,
  });
  return res.item;
}

export async function devolverItemApi(
  itemId: string,
  input: DevolucaoInput
): Promise<ItemAchado> {
  const res = await requisitarApi<{ item: ItemAchado }>(
    `/api/itens/${encodeURIComponent(itemId)}/devolver`,
    {
      metodo: 'POST',
      corpo: input,
    }
  );
  return res.item;
}

export async function editarItemApi(
  itemId: string,
  input: EditarItemInput & { manterEncontradoPorMatricula?: boolean }
): Promise<{
  item: ItemAchado;
  mensagem: string;
  alteracoes: AlteracaoCampoObjeto[];
}> {
  return requisitarApi<{
    item: ItemAchado;
    mensagem: string;
    alteracoes: AlteracaoCampoObjeto[];
  }>(`/api/itens/${encodeURIComponent(itemId)}`, {
    metodo: 'PATCH',
    corpo: input,
  });
}

export async function listarHistoricoItemApi(
  itemId: string
): Promise<HistoricoAlteracaoItem[]> {
  const res = await requisitarApi<{ historico: HistoricoAlteracaoItem[] }>(
    `/api/itens/${encodeURIComponent(itemId)}/historico`
  );
  return Array.isArray(res.historico) ? res.historico : [];
}

export async function excluirItemApi(
  itemId: string,
  senhaAtual: string
): Promise<{ ok: boolean; id: string; codigo: string; nome: string }> {
  return requisitarApi<{ ok: boolean; id: string; codigo: string; nome: string }>(
    `/api/itens/${encodeURIComponent(itemId)}`,
    {
      metodo: 'DELETE',
      corpo: { senhaAtual },
    }
  );
}

export async function registrarAuditoriaExportacaoApi(
  formato: string,
  quantidadeItens: number
): Promise<void> {
  try {
    await requisitarApi<{ ok: boolean }>('/api/auditoria/exportacao', {
      metodo: 'POST',
      corpo: { formato, quantidadeItens },
    });
  } catch {
    // Não bloqueia o download caso a trilha falhe momentaneamente
  }
}

export async function listarUsuariosApi(): Promise<UsuarioSistema[]> {
  const res = await requisitarApi<{ usuarios: UsuarioSistema[] }>('/api/usuarios');
  return Array.isArray(res.usuarios) ? res.usuarios : [];
}

export async function cadastrarUsuarioAdminApi(input: {
  nome: string;
  matricula?: string;
  cpf?: string;
  perfil: 'admin' | 'bolsista';
  acessoValidoAte?: string | null;
  senha?: string;
}): Promise<{ usuario: UsuarioSistema; activationToken?: string }> {
  return requisitarApi<{ usuario: UsuarioSistema; activationToken?: string }>(
    '/api/usuarios',
    {
      metodo: 'POST',
      corpo: input,
    }
  );
}

export async function gerarLinkRedefinicaoUsuarioApi(
  alvoId: string
): Promise<string> {
  const res = await requisitarApi<{ resetToken: string }>(
    `/api/usuarios/${encodeURIComponent(alvoId)}/gerar-link-redefinicao`,
    { metodo: 'POST' }
  );
  return res.resetToken;
}

export async function atualizarValidadeBolsistaApi(
  alvoId: string,
  novaDataISO: string,
  aprovar: boolean = false
): Promise<UsuarioSistema> {
  const res = await requisitarApi<{ usuario: UsuarioSistema }>(
    `/api/usuarios/${encodeURIComponent(alvoId)}/validade`,
    {
      metodo: 'PATCH',
      corpo: { acessoValidoAte: novaDataISO, aprovar },
    }
  );
  return res.usuario;
}

export async function alternarAtivoUsuarioApi(
  alvoId: string,
  ativo: boolean
): Promise<UsuarioSistema> {
  const res = await requisitarApi<{ usuario: UsuarioSistema }>(
    `/api/usuarios/${encodeURIComponent(alvoId)}/ativo`,
    {
      metodo: 'PATCH',
      corpo: { ativo },
    }
  );
  return res.usuario;
}

export async function arquivarUsuarioApi(alvoId: string): Promise<void> {
  await requisitarApi<{ ok: boolean }>(
    `/api/usuarios/${encodeURIComponent(alvoId)}`,
    { metodo: 'DELETE' }
  );
}

export async function listarAuditoriaApi(): Promise<EventoAuditoria[]> {
  const res = await requisitarApi<{ eventos: EventoAuditoria[] }>('/api/auditoria');
  return Array.isArray(res.eventos) ? res.eventos : [];
}

export async function enviarSolicitacaoLgpdApi(input: {
  nome: string;
  emailContato: string;
  identificadorOpcional?: string;
  tipoDireito: TipoDireitoLgpd;
  detalhes: string;
}): Promise<{ protocolo: string; criadoEm: string; mensagem: string }> {
  return requisitarApi<{ protocolo: string; criadoEm: string; mensagem: string }>(
    '/api/lgpd/solicitacoes',
    {
      metodo: 'POST',
      autenticado: false,
      corpo: input,
    }
  );
}

export async function listarSolicitacoesLgpdApi(): Promise<SolicitacaoLgpd[]> {
  const res = await requisitarApi<{ solicitacoes: SolicitacaoLgpd[] }>(
    '/api/lgpd/solicitacoes'
  );
  return Array.isArray(res.solicitacoes) ? res.solicitacoes : [];
}

export async function atualizarSolicitacaoLgpdApi(
  id: string,
  status: StatusSolicitacaoLgpd,
  observacaoResposta?: string
): Promise<SolicitacaoLgpd> {
  const res = await requisitarApi<{ solicitacao: SolicitacaoLgpd }>(
    `/api/lgpd/solicitacoes/${encodeURIComponent(id)}`,
    {
      metodo: 'PATCH',
      corpo: { status, observacaoResposta },
    }
  );
  return res.solicitacao;
}

// Preferências não sensíveis de interface (indexadas por uid opaco, sem dados pessoais)

function lerIdsTutorialVisto(): string[] {
  try {
    const bruto = localStorage.getItem(CHAVE_TUTORIAL_VISTO);
    const parsed = bruto ? JSON.parse(bruto) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function tutorialJaVistoLocal(uid: string): boolean {
  const limpo = sanitizarTexto(uid, 80);
  if (!limpo) return true;
  return lerIdsTutorialVisto().includes(limpo);
}

export function marcarTutorialVistoLocal(uid: string): void {
  const limpo = sanitizarTexto(uid, 80);
  if (!limpo) return;
  const atuais = lerIdsTutorialVisto();
  if (!atuais.includes(limpo)) {
    try {
      localStorage.setItem(
        CHAVE_TUTORIAL_VISTO,
        JSON.stringify([...atuais, limpo])
      );
    } catch {
      // ignora falha de armazenamento
    }
  }
}

interface RegistroVersaoVista {
  visitante?: string;
  porUsuario: Record<string, string>;
}

function lerRegistroVersaoVista(): RegistroVersaoVista {
  try {
    const bruto = localStorage.getItem(CHAVE_VERSAO_VISTA);
    if (!bruto) return { porUsuario: {} };
    const parsed = JSON.parse(bruto) as Partial<RegistroVersaoVista>;
    const porUsuario: Record<string, string> = {};
    if (parsed.porUsuario && typeof parsed.porUsuario === 'object') {
      for (const [chave, valor] of Object.entries(parsed.porUsuario)) {
        if (typeof valor === 'string' && valor.trim()) {
          porUsuario[sanitizarTexto(chave, 80)] = valor.trim();
        }
      }
    }
    return {
      visitante:
        typeof parsed.visitante === 'string' && parsed.visitante.trim()
          ? parsed.visitante.trim()
          : undefined,
      porUsuario,
    };
  } catch {
    return { porUsuario: {} };
  }
}

export function obterVersaoVistaLocal(uid?: string | null): string | null {
  const registro = lerRegistroVersaoVista();
  if (uid) {
    const limpo = sanitizarTexto(uid, 80);
    if (limpo && registro.porUsuario[limpo]) {
      return registro.porUsuario[limpo];
    }
    return null;
  }
  return registro.visitante || null;
}

export function atualizacaoJaVistaLocal(
  versaoAtual: string,
  uid?: string | null
): boolean {
  const vista = obterVersaoVistaLocal(uid);
  return Boolean(vista && vista.trim() === versaoAtual.trim());
}

export function marcarAtualizacaoVistaLocal(
  versao: string,
  uid?: string | null
): void {
  const limpa = versao.trim();
  if (!limpa) return;
  const registro = lerRegistroVersaoVista();
  const proximo: RegistroVersaoVista = {
    visitante: limpa,
    porUsuario: { ...registro.porUsuario },
  };
  if (uid) {
    const limpo = sanitizarTexto(uid, 80);
    if (limpo) {
      proximo.porUsuario[limpo] = limpa;
    }
  }
  try {
    localStorage.setItem(CHAVE_VERSAO_VISTA, JSON.stringify(proximo));
  } catch {
    // ignora falha de armazenamento
  }
}

/**
 * Remove registros técnicos locais vinculados à sessão/usuário ao excluir a conta.
 */
export function limparPreferenciasLocaisNavegador(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CHAVE_TUTORIAL_VISTO);
    window.localStorage.removeItem(CHAVE_VERSAO_VISTA);
    window.localStorage.removeItem('sigap_consentimento_cookies_v1');
    window.sessionStorage.removeItem('sigap_versao_dispensada_sessao');
    window.sessionStorage.removeItem('sigap_entrada_exibida_v1');
  } catch {
    // ignora falha de armazenamento
  }
}

