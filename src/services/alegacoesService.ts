import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {
  AlegacaoItem,
  ItemAcervoPublico,
  ItemAchado,
  TipoDono,
} from '../types/sigap';
import {
  obterChaveHoraAtualUtc,
  sanitizarTexto,
  validarAlegacaoCompleta,
} from '../utils/sigapLogic';
import { requisitarApi } from './apiClient';
import { db } from './firebaseClient';

const alegacoesEnviadasSessao = new Set<string>();

export async function listarAcervoPublicoApi(): Promise<ItemAcervoPublico[]> {
  const res = await requisitarApi<{ itens: ItemAcervoPublico[] }>(
    '/api/public/acervo',
    { autenticado: false }
  );
  return Array.isArray(res?.itens) ? res.itens : [];
}

/**
 * Escuta atualizações públicas anônimas em tempo real (sem dados pessoais)
 * para disparar recarga imediata tanto no /acervo quanto no painel admin.
 */
export function observarStatusPendentesPublico(
  aoAtualizar: (itensComAlegacaoPendente: Set<string>) => void
): () => void {
  const q = query(
    collection(db, 'itens_status_alegacao'),
    where('temAlegacaoPendente', '==', true),
    limit(200)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const ids = new Set<string>();
      for (const d of snapshot.docs) {
        const dados = d.data();
        if (dados?.temAlegacaoPendente === true && typeof dados.itemId === 'string') {
          ids.add(dados.itemId);
        }
      }
      aoAtualizar(ids);
    },
    () => {
      // Falha silenciosa em canal auxiliar de tempo real; API principal permanece autoritativa
    }
  );
}

async function espelharAlegacaoFirestoreAuxiliar(params: {
  alegacaoId: string;
  itemId: string;
  codigoItem: string;
  nomeItem: string;
  tipo: TipoDono;
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  chaveSolicitante: string;
  prova: string;
}): Promise<void> {
  const lockId = `${params.itemId}_${params.chaveSolicitante}`;
  const hourKey = obterChaveHoraAtualUtc();

  for (let slot = 1; slot <= 3; slot += 1) {
    const slotId = `${params.chaveSolicitante}_${hourKey}_${slot}`;
    const batch = writeBatch(db);

    batch.set(doc(db, 'alegacoes', params.alegacaoId), {
      id: params.alegacaoId,
      itemId: params.itemId,
      codigoItem: params.codigoItem,
      nomeItem: params.nomeItem,
      tipo: params.tipo,
      nome: params.nome,
      ...(params.tipo === 'Aluno' && params.matricula
        ? { matricula: params.matricula }
        : {}),
      ...(params.tipo === 'Público externo' && params.cpf
        ? { cpf: params.cpf }
        : {}),
      ...(params.tipo === 'Público externo' && params.contato
        ? { contato: params.contato }
        : {}),
      chaveSolicitante: params.chaveSolicitante,
      prova: params.prova,
      criadoEm: serverTimestamp(),
      situacao: 'pendente',
    });

    batch.set(doc(db, 'alegacoes_locks', lockId), {
      alegacaoId: params.alegacaoId,
      itemId: params.itemId,
      chaveSolicitante: params.chaveSolicitante,
      criadoEm: serverTimestamp(),
    });

    batch.set(doc(db, 'alegacoes_slots', slotId), {
      alegacaoId: params.alegacaoId,
      chaveSolicitante: params.chaveSolicitante,
      hourKey,
      slot,
      criadoEm: serverTimestamp(),
    });

    batch.set(doc(db, 'itens_status_alegacao', params.itemId), {
      itemId: params.itemId,
      temAlegacaoPendente: true,
      ultimaAlegacaoId: params.alegacaoId,
      atualizadoEm: serverTimestamp(),
    });

    try {
      await batch.commit();
      return;
    } catch {
      // Tenta próximo slot horário ou encerra silenciosamente
    }
  }
}

export async function enviarAlegacaoPublica(params: {
  item: ItemAcervoPublico;
  tipo?: TipoDono | '';
  nome: string;
  matricula?: string;
  cpf?: string;
  contato?: string;
  prova: string;
  declarouVerdade: boolean;
}): Promise<{ alegacaoId: string }> {
  const validacao = validarAlegacaoCompleta({
    tipo: params.tipo,
    nome: params.nome,
    matricula: params.matricula,
    cpf: params.cpf,
    contato: params.contato,
    prova: params.prova,
    declarouVerdade: params.declarouVerdade,
  });

  if (!validacao.valido || !validacao.dadosLimpos) {
    throw new Error(validacao.erros[0] || 'Dados da alegação inválidos.');
  }

  const {
    tipo,
    nome,
    matricula,
    cpf,
    contato,
    chaveSolicitante,
    prova,
  } = validacao.dadosLimpos;
  const itemId = sanitizarTexto(params.item.id, 128);
  if (!/^[a-zA-Z0-9_\-]+$/.test(itemId)) {
    throw new Error('Identificador do objeto inválido para alegação.');
  }

  const chaveSessao = `${itemId}:${chaveSolicitante}`;
  if (alegacoesEnviadasSessao.has(chaveSessao)) {
    const msgDuplicada =
      tipo === 'Aluno'
        ? 'Esta matrícula já registrou uma alegação para este objeto.'
        : tipo === 'Público externo'
          ? 'Este CPF já registrou uma alegação para este objeto.'
          : 'Já existe uma alegação registrada com este nome e vínculo para este objeto.';
    throw new Error(msgDuplicada);
  }

  const codigoItem = sanitizarTexto(params.item.codigo, 24) || 'SIG-0000';
  const nomeItem = sanitizarTexto(params.item.nome, 80) || 'Objeto';
  const alegacaoId = `aleg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const res = await requisitarApi<{ alegacaoId: string }>('/api/public/alegacoes', {
    metodo: 'POST',
    autenticado: false,
    corpo: {
      itemId,
      alegacaoId,
      tipo,
      nome,
      ...(matricula ? { matricula } : {}),
      ...(cpf ? { cpf } : {}),
      ...(contato ? { contato } : {}),
      prova,
      declarouVerdade: true,
    },
  });

  alegacoesEnviadasSessao.add(chaveSessao);

  // Dispara aviso em tempo real anônimo no Firestore em segundo plano sem bloquear o envio
  void espelharAlegacaoFirestoreAuxiliar({
    alegacaoId: res.alegacaoId || alegacaoId,
    itemId,
    codigoItem,
    nomeItem,
    tipo,
    nome,
    ...(matricula ? { matricula } : {}),
    ...(cpf ? { cpf } : {}),
    ...(contato ? { contato } : {}),
    chaveSolicitante,
    prova,
  });

  return { alegacaoId: res.alegacaoId || alegacaoId };
}

export function interpretarErroEnvioAlegacao(erro: unknown): string {
  const bruto = erro instanceof Error ? erro.message : String(erro || '');
  if (bruto.startsWith('{')) {
    try {
      const parsed = JSON.parse(bruto) as { error?: string };
      const interno = String(parsed.error || '').toLowerCase();
      if (interno.includes('permission') || interno.includes('insufficient')) {
        return 'Não foi possível registrar a alegação. Verifique se você já enviou uma solicitação para este objeto ou se atingiu o limite de 3 envios por hora.';
      }
    } catch {
      // segue para mensagem padrão
    }
  }
  return (
    bruto ||
    'Não foi possível enviar a alegação agora. Tente novamente em instantes.'
  );
}

export async function listarAlegacoesAdminApi(): Promise<AlegacaoItem[]> {
  const res = await requisitarApi<{ alegacoes: AlegacaoItem[] }>('/api/alegacoes');
  return Array.isArray(res?.alegacoes) ? res.alegacoes : [];
}

export async function aprovarEDevolverAlegacaoApi(alegacaoId: string): Promise<{
  alegacao: AlegacaoItem;
  alegacoes: AlegacaoItem[];
  item: ItemAchado;
}> {
  return requisitarApi<{
    alegacao: AlegacaoItem;
    alegacoes: AlegacaoItem[];
    item: ItemAchado;
  }>(`/api/alegacoes/${encodeURIComponent(alegacaoId)}/aprovar`, {
    metodo: 'POST',
  });
}

export async function recusarAlegacaoApi(
  alegacaoId: string,
  motivoRecusa: string
): Promise<{
  alegacao: AlegacaoItem;
  alegacoes: AlegacaoItem[];
}> {
  const motivoLimpo = sanitizarTexto(motivoRecusa, 200);
  if (motivoLimpo.length < 3) {
    throw new Error('Informe um motivo curto para a recusa (mínimo 3 caracteres).');
  }
  return requisitarApi<{
    alegacao: AlegacaoItem;
    alegacoes: AlegacaoItem[];
  }>(`/api/alegacoes/${encodeURIComponent(alegacaoId)}/recusar`, {
    metodo: 'POST',
    corpo: { motivoRecusa: motivoLimpo },
  });
}
