import type { TipoDireitoLgpd } from '../types/sigap';

/**
 * Conteúdo normativo preliminar (LGPD, Termos de Uso, Armazenamento Técnico
 * e Canal do Titular) do SIGAP.
 *
 * IMPORTANTE: Os dados operacionais refletem o comportamento técnico atual do sistema,
 * mas campos jurídicos, de governança, prazos administrativos e designação formal do DPO
 * permanecem pendentes de validação pelo IFRN antes da publicação definitiva.
 */

export const VERSAO_DOCUMENTOS_LEGAIS = '2026.1-minuta';
export const DATA_ATUALIZACAO_LEGAL = '2026-12-06';

export const STATUS_MINUTA_LEGAL = {
  rotulo: 'Minuta Preliminar · Em Revisão Institucional',
  aviso:
    'Este documento encontra-se em fase de elaboração técnica e não constitui instrumento jurídico definitivo publicado. Campos institucionais, bases legais, prazos administrativos e dados do Encarregado (DPO) dependem de confirmação formal pelo IFRN antes da vigência oficial.',
} as const;

export interface PendenciaValidacaoIfrn {
  id: string;
  documento: 'privacidade' | 'termos' | 'titular';
  item: string;
  responsavelSugerido: string;
  oQueConfirmar: string;
}

export const PENDENCIAS_VALIDACAO_IFRN: readonly PendenciaValidacaoIfrn[] = [
  {
    id: 'controlador-cnpj',
    documento: 'privacidade',
    item: 'Razão social oficial e CNPJ do controlador',
    responsavelSugerido: 'Diretoria-Geral / Administração do Campus (IFRN)',
    oQueConfirmar:
      'Confirmar razão social completa, CNPJ aplicável (Reitoria ou Campus Natal – Centro Histórico) e unidade administrativa formalmente responsável.',
  },
  {
    id: 'dpo-identificacao',
    documento: 'titular',
    item: 'Designação e canais oficiais do Encarregado (DPO)',
    responsavelSugerido: 'Comitê Gestor de Proteção de Dados / Reitoria IFRN',
    oQueConfirmar:
      'Confirmar nome completo, portaria ou ato de designação, e-mail institucional e telefone oficiais do Encarregado pelo tratamento de dados.',
  },
  {
    id: 'finalidades-ato-normativo',
    documento: 'privacidade',
    item: 'Finalidades complementares e ato normativo interno',
    responsavelSugerido: 'SEAC / COAPAC e Direção Acadêmica',
    oQueConfirmar:
      'Validar se há finalidades institucionais adicionais (ex.: estatísticas internas, auditoria ou relatórios gerenciais) e o regulamento interno aplicável.',
  },
  {
    id: 'bases-legais-lgpd',
    documento: 'privacidade',
    item: 'Enquadramento das bases legais na LGPD (4 fluxos)',
    responsavelSugerido: 'Assessoria Jurídica / Procuradoria Federal junto ao IFRN',
    oQueConfirmar:
      'Definir formalmente a hipótese legal da Lei nº 13.709/2018 aplicável a contas de acesso, catálogo de objetos encontrados, comprovantes de devolução e pedidos no Canal do Titular.',
  },
  {
    id: 'compartilhamento-operadores',
    documento: 'privacidade',
    item: 'Compartilhamento institucional e operadores de tecnologia',
    responsavelSugerido: 'Gestão de TIC e Procuradoria Jurídica do IFRN',
    oQueConfirmar:
      'Listar formalmente os provedores de hospedagem/armazenamento homologados e eventuais órgãos públicos ou setores internos com acesso autorizado.',
  },
  {
    id: 'prazos-guarda-descarte',
    documento: 'privacidade',
    item: 'Prazos administrativos de guarda, destinação e descarte',
    responsavelSugerido: 'SEAC / COAPAC, Patrimônio e Comissão de Avaliação Documental',
    oQueConfirmar:
      'Estabelecer prazo máximo após término de vínculo de bolsista/servidor, prazo de guarda de objetos não reclamados e critério oficial de doação, descarte ou eliminação de protocolos LGPD.',
  },
  {
    id: 'termos-sancoes-tic',
    documento: 'termos',
    item: 'Normas internas de TIC e regime disciplinar',
    responsavelSugerido: 'Gestão de TIC e Corregedoria / Assessoria Jurídica do IFRN',
    oQueConfirmar:
      'Referenciar política de segurança da informação institucional e responsabilidades administrativas/disciplinares aplicáveis aos operadores.',
  },
  {
    id: 'termos-alteracoes-foro',
    documento: 'termos',
    item: 'Rito de atualização dos Termos e foro competente',
    responsavelSugerido: 'Assessoria Jurídica / Procuradoria Federal junto ao IFRN',
    oQueConfirmar:
      'Definir o prazo e meio oficial de comunicação de alterações dos Termos de Uso e indicar expressamente a seção judiciária / foro competente.',
  },
  {
    id: 'titular-prazo-resposta',
    documento: 'titular',
    item: 'Prazo oficial de resposta aos titulares',
    responsavelSugerido: 'Encarregado (DPO) e Ouvidoria / SEAC IFRN',
    oQueConfirmar:
      'Confirmar o prazo máximo de resposta e o fluxo de encaminhamento interno para os protocolos gerados no Canal do Titular.',
  },
] as const;

export interface CampoControlador {
  rotulo: string;
  valor?: string;
  pendenteConfirmacao?: boolean;
  detalhePendencia?: string;
}

export const IDENTIFICACAO_CONTROLADOR: readonly CampoControlador[] = [
  {
    rotulo: 'Unidade operacional identificada no sistema',
    valor: 'IFRN Campus Natal – Centro Histórico (SEAC e COAPAC · sala D3)',
  },
  {
    rotulo: 'Razão social oficial e CNPJ do controlador',
    pendenteConfirmacao: true,
    detalhePendencia:
      'Aguardando confirmação oficial da razão social completa e do CNPJ aplicável pelo IFRN antes da publicação.',
  },
  {
    rotulo: 'Encarregado pelo tratamento de dados (DPO)',
    pendenteConfirmacao: true,
    detalhePendencia:
      'Aguardando indicação formal do responsável ou Encarregado (DPO) designado pelo IFRN.',
  },
  {
    rotulo: 'Canal direto do Encarregado (DPO)',
    pendenteConfirmacao: true,
    detalhePendencia:
      'Aguardando confirmação de e-mail e telefone institucionais exclusivos para demandas da LGPD.',
  },
  {
    rotulo: 'Finalidades institucionais complementares e normativo',
    pendenteConfirmacao: true,
    detalhePendencia:
      'Aguardando validação de eventual ato normativo interno e finalidades administrativas adicionais pelo IFRN.',
  },
] as const;

export const DADOS_COLETADOS_CATEGORIAS = [
  {
    id: 'contas',
    categoria: 'Contas de acesso (bolsistas e administradores)',
    dados:
      'Nome completo, CPF (para bolsistas), matrícula funcional (para servidores administradores), e-mail administrativo (para Administrador Geral), senha protegida por hash no servidor, datas de validade, registro técnico de aceite desta minuta e sessões ativas.',
    finalidade:
      'Permitir autenticação segura no sistema, aprovar solicitações de acesso de bolsistas, controlar prazos de validade e registrar auditoria administrativa.',
    baseLegalPendente:
      'Enquadramento legal na LGPD aguardando definição formal pela Assessoria Jurídica do IFRN.',
  },
  {
    id: 'achados',
    categoria: 'Registros de objetos encontrados',
    dados:
      'Nome e descrição do item, local, sala, turno, data do achado, foto opcional do objeto (sem metadados de câmera) e nome, vínculo e matrícula opcional de quem entregou o item.',
    finalidade:
      'Organizar e identificar os objetos perdidos entregues na sala D3 para conferência e devolução ao proprietário.',
    baseLegalPendente:
      'Enquadramento legal na LGPD aguardando definição formal pela Assessoria Jurídica do IFRN.',
  },
  {
    id: 'devolucoes',
    categoria: 'Registros de devolução ao proprietário',
    dados:
      'Nome completo, vínculo (Aluno, Servidor, Terceirizado ou Público externo), matrícula acadêmica (para alunos), CPF e e-mail ou telefone de contato (para público externo), além de data e operador que efetuou a entrega.',
    finalidade:
      'Comprovar quem retirou o objeto presencialmente na sala D3 e prevenir retiradas indevidas.',
    baseLegalPendente:
      'Enquadramento legal na LGPD aguardando definição formal pela Assessoria Jurídica do IFRN.',
  },
  {
    id: 'titulares',
    categoria: 'Pedidos enviados no Canal do Titular (LGPD)',
    dados:
      'Nome completo, e-mail para resposta, CPF ou matrícula opcional para localizar o cadastro, tipo de pedido e descrição da solicitação.',
    finalidade:
      'Receber, protocolar e encaminhar solicitações de acesso, correção ou eliminação de dados para análise administrativa.',
    baseLegalPendente:
      'Enquadramento legal e prazo oficial de resposta aguardando definição formal pelo IFRN.',
  },
] as const;

export const REGRAS_COMPARTILHAMENTO = [
  {
    titulo: 'Sem comercialização de dados ou publicidade',
    descricao:
      'O sistema não vende, aluga nem envia dados pessoais para anunciantes, redes sociais ou plataformas comerciais de rastreamento.',
    pendente: false,
  },
  {
    titulo: 'Mascaramento automático por perfil',
    descricao:
      'No servidor, números de CPF, matrícula e contatos são parcialmente mascarados para bolsistas e exibidos integralmente apenas para administradores autenticados.',
    pendente: false,
  },
  {
    titulo: 'Recursos tipográficos externos',
    descricao:
      'A interface pode carregar fontes tipográficas externas no navegador, sem transmitir dados de formulários, senhas ou documentos pessoais.',
    pendente: false,
  },
  {
    titulo: 'Compartilhamento institucional, hospedagem e terceiros',
    descricao:
      'A relação oficial de operadores de infraestrutura/hospedagem, órgãos públicos ou setores destinatários e respectivas hipóteses de compartilhamento aguarda confirmação formal pelo IFRN antes da publicação definitiva.',
    pendente: true,
  },
] as const;

export const PRAZOS_GUARDA = [
  {
    categoria: 'Sessões de login e links de redefinição',
    prazo:
      '12 horas para sessões ativas, 1 hora para links de redefinição de senha e 24 horas para links de ativação (regra técnica do servidor).',
    descarte: 'Expiração automática e limpeza no servidor.',
    pendente: false,
  },
  {
    categoria: 'Contas de usuários cadastrados',
    prazo:
      'Enquanto a conta permanecer ativa ou até solicitação de exclusão; o prazo máximo administrativo após encerramento do vínculo aguarda definição pelo IFRN.',
    descarte:
      'Exclusão imediata pelo próprio usuário em "Minha conta", mantendo objetos do campus com o identificador do operador anonimizado.',
    pendente: true,
  },
  {
    categoria: 'Objetos catalogados e comprovantes de devolução',
    prazo:
      'Prazo normativo de guarda para objetos não reclamados e registros de entrega aguardando definição formal pelo IFRN.',
    descarte:
      'Critério oficial de doação, destinação patrimonial ou eliminação definitiva aguardando regulamentação pelo IFRN.',
    pendente: true,
  },
  {
    categoria: 'Registros técnicos de auditoria',
    prazo: 'Retenção técnica rotativa das 2.000 ocorrências mais recentes no servidor.',
    descarte:
      'Substituição progressiva pelos registros novos e anonimização imediata do identificador do usuário quando a conta é excluída.',
    pendente: false,
  },
  {
    categoria: 'Protocolos de pedidos dos titulares (LGPD)',
    prazo:
      'Prazo oficial de guarda dos protocolos após a conclusão do atendimento aguardando confirmação pelo IFRN.',
    descarte:
      'Critério oficial de arquivamento ou eliminação após o término do prazo legal aguardando definição pelo IFRN.',
    pendente: true,
  },
] as const;

export const ARMAZENAMENTO_TECNICO_INFO = {
  resumo:
    'Esta aplicação não utiliza cookies de rastreamento, ferramentas de análise de tráfego (analytics) nem anúncios. O armazenamento no navegador restringe-se a preferências técnicas e estado de sessão.',
  itens: [
    'Token de sessão: mantido durante a navegação autenticada para validar requisições ao servidor.',
    'sigap_tema (localStorage): guarda apenas sua preferência de tema claro ou escuro.',
    'sigap_tutorial_visto_v2 e sigap_versao_vista_v2 (localStorage): controlam o tutorial inicial e a exibição única de novidades por usuário autenticado.',
    'sigap_entrada_exibida_v1 e sigap_versao_dispensada_sessao (sessionStorage): controlam a animação inicial e avisos na aba aberta.',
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
    descricao:
      'Saber quais informações vinculadas ao seu CPF, matrícula ou e-mail constam no sistema.',
  },
  {
    valor: 'correcao',
    rotulo: 'Corrigir dados errados ou desatualizados',
    descricao: 'Pedir atualização de nome, vínculo, matrícula ou outros dados cadastrais.',
  },
  {
    valor: 'eliminacao_anonimizacao',
    rotulo: 'Excluir ou anonimizar dados pessoais',
    descricao:
      'Solicitar remoção ou anonimização de dados que não precisem mais ser mantidos.',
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
