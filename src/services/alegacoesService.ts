import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import type {
  AlegacaoItem,
  ItemAcervoPublico,
  ItemAchado,
  SituacaoAlegacao,
} from '../types/sigap';
import {
  obterChaveHoraAtualUtc,
  sanitizarTexto,
  validarAlegacaoCompleta,
} from '../utils/sigapLogic';
import { requisitarApi } from './apiClient';
import { db, handleFirestoreError, OperationType } from './firebaseClient';
import { devolverItemApi } from './sigapRepo';

const alegacoesEnviadasSessao = new Set<string>();

function converterTimestampIso(valor: unknown): string {
  if (!valor) return new Date().toISOString();
  if (typeof valor === 'string') return valor;
  if (typeof valor === 'object' && valor !== null && 'toDate' in valor) {
    const fn = (valor as Timestamp).toDate;
    if (typeof fn === 'function') {
      return fn.call(valor).toISOString();
    }
  }
  return new Date().toISOString();
}

export async function listarAcervoPublicoApi(): Promise<ItemAcervoPublico[]> {
  const res = await requisitarApi<{ itens: ItemAcervoPublico[] }>(
    '/api/public/acervo',
    { autenticado: false }
  );
  return Array.isArray(res?.itens) ? res.itens : [];
}

export function observarStatusPendentesPublico(
  aoAtualizar: (itensComAlegacaoPendente: Set<string>) => void,
  aoErro?: (erro: Error) => void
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
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'itens_status_alegacao');
      } catch (err) {
        if (aoErro && err instanceof Error) {
          aoErro(err);
        }
      }
    }
  );
}

export async function enviarAlegacaoPublica(params: {
  item: ItemAcervoPublico;
  nome: string;
  matricula: string;
  prova: string;
  declarouVerdade: boolean;
}): Promise<{ alegacaoId: string }> {
  const validacao = validarAlegacaoCompleta({
    nome: params.nome,
    matricula: params.matricula,
    prova: params.prova,
    declarouVerdade: params.declarouVerdade,
  });

  if (!validacao.valido || !validacao.dadosLimpos) {
    throw new Error(validacao.erros[0] || 'Dados da alegação inválidos.');
  }

  const { nome, matricula, prova } = validacao.dadosLimpos;
  const itemId = sanitizarTexto(params.item.id, 128);
  if (!/^[a-zA-Z0-9_\-]+$/.test(itemId)) {
    throw new Error('Identificador do objeto inválido para alegação.');
  }

  const chaveSessao = `${itemId}:${matricula}`;
  if (alegacoesEnviadasSessao.has(chaveSessao)) {
    throw new Error(
      'Esta matrícula já registrou uma alegação para este objeto.'
    );
  }

  const codigoItem = sanitizarTexto(params.item.codigo, 24) || 'SIG-0000';
  const nomeItem = sanitizarTexto(params.item.nome, 80) || 'Objeto';
  const alegacaoId = `aleg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const lockId = `${itemId}_${matricula}`;
  const hourKey = obterChaveHoraAtualUtc();

  let ultimoErro: unknown = null;

  for (let slot = 1; slot <= 3; slot += 1) {
    const slotId = `${matricula}_${hourKey}_${slot}`;
    const batch = writeBatch(db);

    batch.set(doc(db, 'alegacoes', alegacaoId), {
      id: alegacaoId,
      itemId,
      codigoItem,
      nomeItem,
      nome,
      matricula,
      prova,
      criadoEm: serverTimestamp(),
      situacao: 'pendente',
    });

    batch.set(doc(db, 'alegacoes_locks', lockId), {
      alegacaoId,
      itemId,
      matricula,
      criadoEm: serverTimestamp(),
    });

    batch.set(doc(db, 'alegacoes_slots', slotId), {
      alegacaoId,
      matricula,
      hourKey,
      slot,
      criadoEm: serverTimestamp(),
    });

    batch.set(doc(db, 'itens_status_alegacao', itemId), {
      itemId,
      temAlegacaoPendente: true,
      ultimaAlegacaoId: alegacaoId,
      atualizadoEm: serverTimestamp(),
    });

    try {
      await batch.commit();
      alegacoesEnviadasSessao.add(chaveSessao);
      return { alegacaoId };
    } catch (err) {
      ultimoErro = err;
      const msg = err instanceof Error ? err.message.toLowerCase() : '';
      const ehPermissaoOuSlot =
        msg.includes('permission') || msg.includes('insufficient') || msg.includes('already');
      if (!ehPermissaoOuSlot) {
        break;
      }
    }
  }

  handleFirestoreError(
    ultimoErro,
    OperationType.WRITE,
    `alegacoes/${alegacaoId}`
  );
}

export function interpretarErroEnvioAlegacao(erro: unknown): string {
  const bruto = erro instanceof Error ? erro.message : String(erro || '');
  if (bruto.startsWith('{')) {
    try {
      const parsed = JSON.parse(bruto) as { error?: string };
      const interno = String(parsed.error || '').toLowerCase();
      if (interno.includes('permission') || interno.includes('insufficient')) {
        return 'Não foi possível registrar a alegação. Verifique se esta matrícula já enviou uma alegação para este objeto ou se atingiu o limite de 3 envios por hora.';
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

export function observarAlegacoesAdmin(
  aoAtualizar: (lista: AlegacaoItem[]) => void,
  aoErro: (erroJsonOuTexto: string) => void
): () => void {
  const q = query(
    collection(db, 'alegacoes'),
    orderBy('criadoEm', 'desc'),
    limit(100)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const lista: AlegacaoItem[] = snapshot.docs.map((d) => {
        const raw = d.data() as Record<string, unknown>;
        return {
          id: String(raw.id || d.id),
          itemId: String(raw.itemId || ''),
          codigoItem: String(raw.codigoItem || ''),
          nomeItem: String(raw.nomeItem || ''),
          nome: String(raw.nome || ''),
          matricula: String(raw.matricula || ''),
          prova: String(raw.prova || ''),
          criadoEm: converterTimestampIso(raw.criadoEm),
          situacao: (raw.situacao as SituacaoAlegacao) || 'pendente',
          ...(typeof raw.analisadaPor === 'string'
            ? { analisadaPor: raw.analisadaPor }
            : {}),
          ...(raw.analisadaEm
            ? { analisadaEm: converterTimestampIso(raw.analisadaEm) }
            : {}),
          ...(typeof raw.motivoRecusa === 'string'
            ? { motivoRecusa: raw.motivoRecusa }
            : {}),
        };
      });
      aoAtualizar(lista);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'alegacoes');
      } catch (err) {
        aoErro(err instanceof Error ? err.message : 'Erro ao ler alegações.');
      }
    }
  );
}

export async function aprovarEDevolverAlegacao(params: {
  alegacao: AlegacaoItem;
  todasAlegacoes: AlegacaoItem[];
  analisadaPor: string;
}): Promise<{ itemAtualizado: ItemAchado }> {
  const { alegacao, todasAlegacoes } = params;
  const analisadaPor = sanitizarTexto(params.analisadaPor, 120) || 'Administrador SIGAP';

  const itemAtualizado = await devolverItemApi(alegacao.itemId, {
    donoTipo: 'Aluno',
    donoNome: alegacao.nome,
    donoMatricula: alegacao.matricula,
  });

  const batch = writeBatch(db);
  batch.update(doc(db, 'alegacoes', alegacao.id), {
    situacao: 'aprovada',
    analisadaPor,
    analisadaEm: serverTimestamp(),
  });

  for (const outra of todasAlegacoes) {
    if (
      outra.itemId === alegacao.itemId &&
      outra.id !== alegacao.id &&
      outra.situacao === 'pendente'
    ) {
      batch.update(doc(db, 'alegacoes', outra.id), {
        situacao: 'encerrada',
        analisadaPor,
        analisadaEm: serverTimestamp(),
      });
    }
  }

  batch.set(doc(db, 'itens_status_alegacao', alegacao.itemId), {
    itemId: alegacao.itemId,
    temAlegacaoPendente: false,
    ultimaAlegacaoId: alegacao.id,
    atualizadoEm: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `alegacoes/${alegacao.id}`
    );
  }

  return { itemAtualizado };
}

export async function recusarAlegacao(params: {
  alegacao: AlegacaoItem;
  todasAlegacoes: AlegacaoItem[];
  motivoRecusa: string;
  analisadaPor: string;
}): Promise<void> {
  const { alegacao, todasAlegacoes } = params;
  const analisadaPor = sanitizarTexto(params.analisadaPor, 120) || 'Administrador SIGAP';
  const motivoLimpo = sanitizarTexto(params.motivoRecusa, 200);
  if (motivoLimpo.length < 3) {
    throw new Error('Informe um motivo curto para a recusa (mínimo 3 caracteres).');
  }

  const outrasPendentes = todasAlegacoes.filter(
    (a) =>
      a.itemId === alegacao.itemId &&
      a.id !== alegacao.id &&
      a.situacao === 'pendente'
  );

  const batch = writeBatch(db);
  batch.update(doc(db, 'alegacoes', alegacao.id), {
    situacao: 'recusada',
    motivoRecusa: motivoLimpo,
    analisadaPor,
    analisadaEm: serverTimestamp(),
  });

  batch.set(doc(db, 'itens_status_alegacao', alegacao.itemId), {
    itemId: alegacao.itemId,
    temAlegacaoPendente: outrasPendentes.length > 0,
    ultimaAlegacaoId: outrasPendentes[0]?.id || alegacao.id,
    atualizadoEm: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.UPDATE,
      `alegacoes/${alegacao.id}`
    );
  }
}
