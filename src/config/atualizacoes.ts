import type { RegistroAtualizacao } from '../types/sigap';

/**
 * Histórico oficial de atualizações do SIGAP.
 *
 * Sempre que uma nova atualização for publicada no site, adicione um novo
 * registro no início desta lista com uma versão inédita (ex.: "2.1.0").
 * Todos os usuários passarão a ver automaticamente a tela de novidades
 * referente à nova versão na primeira visita após a publicação.
 */
export const HISTORICO_ATUALIZACOES: RegistroAtualizacao[] = [
  {
    versao: '2.0.0',
    data: '2026-12-05',
    titulo: 'Identidade visual IFRN e aviso automático de atualizações',
    resumo:
      'O SIGAP recebeu uma renovação visual completa nas cores verde e vermelho do IFRN e agora apresenta o resumo das novidades sempre que o site é atualizado.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Aviso automático a cada atualização do site',
        descricao:
          'Sempre que o SIGAP receber melhorias ou novos recursos, esta tela será exibida automaticamente uma vez para apresentar o que mudou desta vez.',
      },
      {
        tipo: 'novo',
        titulo: 'Identidade visual em verde e vermelho do IFRN',
        descricao:
          'Nova paleta institucional nos modos claro e escuro, tipografia editorial, ilustrações 3D isométricas e hierarquia visual aprimorada nos cartões e formulários.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Vínculo obrigatório e descrição de "Outro local"',
        descricao:
          'O cadastro agora exige informar se quem encontrou o item é Aluno, Servidor ou Terceirizado, além de campo específico para descrever locais personalizados.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Tutorial de primeiro acesso e rodapé institucional',
        descricao:
          'Guia interativo em 5 etapas para novos usuários e rodapé detalhado com endereço do campus, contato da Secretaria Acadêmica e links oficiais do IFRN.',
      },
    ],
  },
  {
    versao: '1.1.0',
    data: '2026-12-03',
    titulo: 'Exportação em Excel, painéis administrativos e tema escuro',
    resumo:
      'Ampliação dos recursos operacionais da Secretaria Acadêmica (sala D3) e melhoria na gestão de acesso da equipe.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Exportação direta em Excel (.xlsx) e CSV',
        descricao:
          'Geração instantânea de planilhas respeitando a busca e os filtros ativos por situação e turno escolar.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Controle de validade para bolsistas',
        descricao:
          'Alertas visuais para prazos próximos do vencimento e gestão de contas pelo Painel Administrativo.',
      },
    ],
  },
];

export const VERSAO_ATUAL_SIGAP = HISTORICO_ATUALIZACOES[0]?.versao || '1.0.0';
