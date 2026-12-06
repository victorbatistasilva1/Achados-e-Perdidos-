import type { TipoDireitoLgpd } from '../types/sigap';

/**
 * Metadados e conteúdo normativo (LGPD, Termos de Uso, Armazenamento Técnico
 * e Canal do Titular) do SIGAP.
 * Campos ainda sem definição jurídica/institucional no repositório ficam
 * explicitamente marcados com [PREENCHER: ...].
 */

export const VERSAO_DOCUMENTOS_LEGAIS = '2026.1';
export const DATA_ATUALIZACAO_LEGAL = '2026-12-06';

export const IDENTIFICACAO_CONTROLADOR = [
  {
    rotulo: 'Unidade operacional identificada no sistema',
    valor: 'IFRN Campus Natal – Centro Histórico (SEAC e COAPAC · sala D3)',
  },
  {
    rotulo: 'Razão social oficial e CNPJ do controlador',
    valor: '[PREENCHER: Razão social completa e CNPJ do responsável pelo sistema]',
  },
  {
    rotulo: 'Encarregado pelo tratamento de dados (DPO)',
    valor: '[PREENCHER: Nome completo do responsável legal ou Encarregado (DPO)]',
  },
  {
    rotulo: 'Canal direto do Encarregado (DPO)',
    valor: '[PREENCHER: E-mail e telefone oficiais para assuntos da LGPD]',
  },
  {
    rotulo: 'Finalidades institucionais complementares',
    valor: '[PREENCHER: Finalidades administrativas adicionais e ato normativo correspondente]',
  },
] as const;

export const DADOS_COLETADOS_CATEGORIAS = [
  {
    id: 'contas',
    categoria: 'Contas de acesso (bolsistas e administradores)',
    dados:
      'Nome completo, CPF (para bolsistas), matrícula funcional (para servidores administradores), e-mail administrativo (para Administrador Geral), senha protegida por hash no servidor, datas de validade, registro do aceite destes Termos e sessões ativas.',
    finalidade:
      'Permitir entrada segura no sistema, aprovar novos cadastros de bolsistas, controlar prazos de acesso e manter histórico de ações administrativas.',
    baseLegal: '[PREENCHER: Base legal na LGPD definida pela assessoria jurídica]',
  },
  {
    id: 'achados',
    categoria: 'Registros de objetos encontrados',
    dados:
      'Nome e descrição do item, local, sala, turno, data do achado, foto opcional do objeto (sem metadados de câmera) e nome/vínculo/matrícula opcional de quem entregou o item.',
    finalidade:
      'Organizar e identificar os objetos perdidos entregues na sala D3 para devolução ao dono.',
    baseLegal: '[PREENCHER: Base legal na LGPD definida pela assessoria jurídica]',
  },
  {
    id: 'devolucoes',
    categoria: 'Registros de devolução ao proprietário',
    dados:
      'Nome completo, vínculo (Aluno, Servidor, Terceirizado ou Público externo), matrícula acadêmica (para alunos), CPF e e-mail ou telefone de contato (para público externo), além de data e operador que realizou a entrega.',
    finalidade:
      'Registrar quem retirou o objeto presencialmente na sala D3 e evitar retiradas indevidas.',
    baseLegal: '[PREENCHER: Base legal na LGPD definida pela assessoria jurídica]',
  },
  {
    id: 'titulares',
    categoria: 'Pedidos enviados no Canal do Titular (LGPD)',
    dados:
      'Nome completo, e-mail para resposta, CPF ou matrícula opcional para localizar o cadastro, tipo de pedido e descrição da solicitação.',
    finalidade:
      'Receber, acompanhar e responder solicitações de acesso, correção ou eliminação de dados.',
    baseLegal: '[PREENCHER: Base legal e prazo oficial definidos pelo responsável]',
  },
] as const;

export const REGRAS_COMPARTILHAMENTO = [
  {
    titulo: 'Sem venda de dados ou publicidade',
    descricao:
      'O sistema não vende, aluga nem envia dados pessoais para anunciantes, redes sociais ou plataformas de rastreamento.',
  },
  {
    titulo: 'Mascaramento automático por perfil',
    descricao:
      'No servidor, números de CPF, matrícula e contatos são ocultados parcialmente para bolsistas e ficam visíveis integralmente apenas para administradores autenticados.',
  },
  {
    titulo: 'Fontes tipográficas externas',
    descricao:
      'A interface pode carregar fontes tipográficas do serviço Google Fonts no navegador, sem enviar dados de formulários, senhas ou documentos pessoais.',
  },
  {
    titulo: 'Compartilhamento institucional ou legal',
    descricao:
      '[PREENCHER: Informar órgãos públicos, operadores de hospedagem/armazenamento ou terceiros autorizados com quem os dados possam ser compartilhados e em quais situações]',
  },
] as const;

export const PRAZOS_GUARDA = [
  {
    categoria: 'Sessões de login e links de redefinição',
    prazo:
      '12 horas para sessões ativas, 1 hora para links de redefinição de senha e 24 horas para links de ativação (definido no servidor).',
    descarte: 'Expiração automática e limpeza no servidor.',
  },
  {
    categoria: 'Contas de usuários cadastrados',
    prazo:
      'Enquanto a conta permanecer ativa ou até o usuário solicitar a exclusão. [PREENCHER: Prazo máximo administrativo após encerramento do vínculo]',
    descarte:
      'Exclusão imediata pelo próprio usuário em "Minha conta" (removendo dados pessoais da conta e mantendo objetos do campus com o operador anonimizado).',
  },
  {
    categoria: 'Objetos catalogados e comprovantes de devolução',
    prazo:
      '[PREENCHER: Prazo normativo de guarda para objetos não reclamados e registros de entrega]',
    descarte:
      '[PREENCHER: Critério oficial de descarte, doação ou eliminação definitiva]',
  },
  {
    categoria: 'Registros técnicos de auditoria',
    prazo: 'Retenção rotativa das 2.000 ocorrências mais recentes no servidor.',
    descarte:
      'Substituição progressiva pelos registros novos e anonimização imediata dos dados do usuário quando a conta é excluída.',
  },
  {
    categoria: 'Protocolos de pedidos dos titulares (LGPD)',
    prazo:
      '[PREENCHER: Prazo oficial de guarda dos protocolos após a conclusão do atendimento]',
    descarte:
      '[PREENCHER: Critério de eliminação após o término do prazo legal]',
  },
] as const;

export const ARMAZENAMENTO_TECNICO_INFO = {
  resumo:
    'Este sistema não utiliza cookies de rastreamento, ferramentas de análise de tráfego (analytics) nem anúncios. Por isso, não há coleta não essencial que dependa de banner de consentimento.',
  itens: [
    'Token de sessão em memória: mantido apenas na memória da aba enquanto você navega logado.',
    'sigap_tema (localStorage): guarda apenas sua escolha de tema claro ou escuro.',
    'sigap_tutorial_visto_v2 e sigap_versao_vista_v2 (localStorage): evitam reabrir o tutorial e o aviso de novidades toda vez que você entra.',
    'sigap_entrada_exibida_v1 e sigap_versao_dispensada_sessao (sessionStorage): controlam animações e avisos apenas durante a aba aberta.',
  ],
} as const;

export const TIPOS_SOLICITACAO_LGPD: readonly {
  valor: TipoDireitoLgpd;
  rotulo: string;
  descricao: string;
}[] = [
  {
    valor: 'confirmacao_acesso',
    rotulo: 'Confirmar e acessar meus dados',
    descricao: 'Saber quais informações vinculadas ao seu CPF, matrícula ou e-mail constam no sistema.',
  },
  {
    valor: 'correcao',
    rotulo: 'Corrigir dados errados ou desatualizados',
    descricao: 'Pedir atualização de nome, vínculo, matrícula ou outros dados cadastrais.',
  },
  {
    valor: 'eliminacao_anonimizacao',
    rotulo: 'Excluir ou anonimizar dados pessoais',
    descricao: 'Solicitar remoção ou anonimização de dados que não precisem mais ser mantidos.',
  },
  {
    valor: 'revogacao_consentimento',
    rotulo: 'Revogar consentimento',
    descricao: 'Retirar autorizações dadas anteriormente, quando aplicável.',
  },
  {
    valor: 'informacoes_compartilhamento',
    rotulo: 'Saber com quem os dados são compartilhados',
    descricao: 'Pedir esclarecimentos sobre uso, prazos de guarda e compartilhamento.',
  },
  {
    valor: 'outro',
    rotulo: 'Outro pedido ou dúvida de privacidade',
    descricao: 'Qualquer outra dúvida sobre o tratamento de dados pessoais no SIGAP.',
  },
] as const;
