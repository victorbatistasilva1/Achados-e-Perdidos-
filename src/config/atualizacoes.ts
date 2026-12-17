import type { RegistroAtualizacao } from '../types/sigap';

/**
 * Histórico oficial de atualizações do SIGAP.
 *
 * REGRA PERMANENTE E INEGOCIÁVEL:
 * Nenhuma alteração, melhoria, correção ou nova funcionalidade pode ser
 * considerada concluída sem a atualização deste histórico em ordem
 * cronológica decrescente (mais recente no topo), mantendo integralmente
 * todas as versões anteriores, a sincronia com "version" no package.json e
 * o registro correspondente em CHANGELOG.md.
 *
 * Todos os usuários autenticados passam a ver automaticamente o resumo da nova
 * versão na primeira visita após a publicação.
 */
export const HISTORICO_ATUALIZACOES: RegistroAtualizacao[] = [
  {
    id: 'sigap-4.10.0',
    versao: '4.10.0',
    data: '2026-12-17',
    titulo: 'Edição Segura de Objetos Cadastrados e Governança Permanente de Novidades',
    resumo:
      'Implementação da edição administrativa de objetos já registrados no acervo do SIGAP com confirmação obrigatória da senha pessoal a cada alteração, trilha permanente de modificações por objeto, sincronização imediata com o SIGAP Studio e fortalecimento das regras permanentes de registro de novidades.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Edição segura de objetos cadastrados',
        descricao:
          'Usuários autorizados passam a contar com a ação Editar (ícone de lápis) para atualizar nome, descrição, local encontrado, sala, turno, data do achado (conforme permissões), dados de quem encontrou e fotografia diretamente no registro existente, preservando o código SIG permanente e refletindo imediatamente no SIGAP Studio.',
      },
      {
        tipo: 'seguranca',
        titulo: 'Confirmação obrigatória por senha e histórico permanente de alterações',
        descricao:
          'Toda edição exige revalidação da senha pessoal no servidor pelo modal "CONFIRMAR ALTERAÇÕES" (sem armazenar senhas em texto puro nem registrar credenciais em logs), bloqueia modificações simultâneas obsoletas e grava um histórico permanente de alterações por objeto com responsável, data, horário e valores anteriores/novos.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Aprimoramento do histórico de atualizações e regras permanentes',
        descricao:
          'Incorporação do documento permanente CHANGELOG_RULES.md e ampliação da validação automatizada de releases para garantir que toda nova funcionalidade, correção ou melhoria seja registrada com consistência e preservação integral das versões anteriores.',
      },
    ],
    detalhesTecnicos: [
      'Rotas PATCH/PUT /api/itens/:id e GET /api/itens/:id/historico em server/app.ts, validação de permissões, diff de campos e concorrência otimista em server/validation.ts.',
      'Preservação permanente de eventos de auditoria de itens (alvoTipo === "item") e índices dedicados em server/store.ts.',
      'Interface de edição, modal de senha e histórico colapsável em src/components/ModalEditarObjeto.tsx, src/components/EtiquetaObjeto.tsx, src/components/PostsInstagramAdmin.tsx e src/App.tsx.',
      'Documentação permanente em CHANGELOG_RULES.md e validação ampliada em scripts/verificar-novidades.mjs e src/config/atualizacoes.test.ts.',
    ],
  },
  {
    versao: '4.9.0',
    data: '2026-12-17',
    titulo: 'Enquadramento Integral de Fotos, Piso Tipográfico e Limpeza Visual no SIGAP Studio',
    resumo:
      'Atualização dos 7 templates do SIGAP Studio com remoção de elementos redundantes (ROCAS · NATAL – RN, COAPAC · SEAC · SALA D3 e cruzetas inferiores), emblema ampliado para 64 px, pisos tipográficos de leitura (30 px essenciais e 22 px secundários) nos formatos prioritários, texto por extenso "documento com foto" e diagramação dedicada para "Aguardando dono" com fotografia inteira sem cortes.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Fotografia inteira (contain) e arranjo dedicado no template Aguardando dono',
        descricao:
          'Nos formatos 4:5 e 9:16, a foto passa a ocupar o topo do cartão com altura mínima de 480 px e enquadramento contain sobre #F4F6F8, acompanhada de selo e código na mesma faixa e linha única de achado ("Encontrado em:"). Em 1:1 e 1,91:1 a foto também é preservada inteira sem cortes, e itens sem foto ampliam o título sem caixas vazias.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Semáforo âmbar, remoção de CATALOGADO e descrição preservada integralmente',
        descricao:
          'O selo "Aguardando dono" e o marcador do código utilizam os tokens âmbar oficiais (#B45309). A descrição nunca é cortada com reticências e, quando excede o espaço útil, é omitida por inteiro com aviso não bloqueante no estúdio.',
      },
      {
        tipo: 'correcao',
        titulo: 'Padronização global nos 7 templates e piso mínimo de legibilidade',
        descricao:
          'Todos os 7 templates removem "ROCAS · NATAL – RN" (em slide único), "COAPAC · SEAC · SALA D3" e as cruzetas inferiores, adotam emblema SIGAP com 64 px, escrevem "documento com foto" por extenso e respeitam 30 px para textos essenciais e 22 px para secundários em 4:5, 1:1 e 9:16.',
      },
    ],
    detalhesTecnicos: [
      'Enquadramento contain (calcularDestinoContain), seloDentroDoCartao, linha_unica_card, pisos tipográficos e omissão integral de descrição em src/utils/instagramCena.ts.',
      'Desenho Canvas de contain, selo interno ao cartão, múltiplas linhas no rodapé e módulo linha_unica_card em src/utils/renderizadorCenaPostCanvas.ts.',
      'Aviso não bloqueante de descrição omitida em src/utils/instagramArtGenerator.ts e src/components/PostsInstagramAdmin.tsx, além de textos por extenso em src/config/templatesPostsSigap.ts.',
    ],
  },
  {
    versao: '4.8.0',
    data: '2026-12-17',
    titulo: 'Refinamento Final dos Templates do SIGAP Studio — Composição, Hierarquia e Consistência',
    resumo:
      'Refinamento editorial e estrutural das quatro artes oficiais do SIGAP Studio (Feed Retrato 1080×1350, Quadrado 1080×1080, Stories/Reels 1080×1920 e Paisagem 1080×566), consolidando a hierarquia entre cabeçalho, cartão e rodapé, eliminando repetições institucionais, corrigindo o painel lateral do formato Paisagem, padronizando os cartões de metadados e preservando a descrição do objeto ao lado de fotografias reais.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Hierarquia limpa sem repetições entre cabeçalho, cartão e rodapé',
        descricao:
          'O cabeçalho passa a exibir a identificação completa do sistema, campus e setor (COAPAC · SEAC · SALA D3) em todos os quatro formatos, enquanto o painel interno assume perfil arquitetônico compacto ("ACERVO · SIGAP") sem repetir logomarca, campus, Sala D3 ou assinatura editorial.',
      },
      {
        tipo: 'correcao',
        titulo: 'Correção do painel lateral e da margem do rodapé no formato Paisagem',
        descricao:
          'O rótulo do painel direito no Paisagem foi ajustado para eliminar cortes de texto, subordinando a ilustração da Rotunda Ferroviária das Rocas ao conteúdo principal do objeto e garantindo margem direita segura para a assinatura "Entre Trilhos e Memórias" e as orientações de retirada.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Cartão institucional compacto, metadados padronizados e fotos com descrição',
        descricao:
          'Nos formatos Feed, Quadrado e Stories, o painel interno teve a altura reduzida preservando os arcos circulares e o filete vermelho; os cartões de metadados unificam altura, tipografia e ícones vetoriais (MapPin, Clock e Calendar) com cores semânticas; e objetos com fotografia mantêm sua descrição visível nos quatro formatos.',
      },
    ],
    detalhesTecnicos: [
      'Refinamento da geometria de cabeçalho, painelAlternativo, metadados grade_colunas/paisagem_inline e rodapé em src/utils/instagramCena.ts.',
      'Renderização vetorial dos ícones MapPin, Clock e Calendar e dos arcos proporcionais da Rotunda em src/utils/renderizadorCenaPostCanvas.ts.',
      'Atualização de textos auxiliares em src/components/InstagramPostPreview.tsx e src/components/PostsInstagramAdmin.tsx e ampliação da suíte de testes de cena e canvas.',
    ],
  },
  {
    versao: '4.7.0',
    data: '2026-12-17',
    titulo: 'Identificação Geográfica Institucional e Destaque de Localização nos Quatro Formatos do SIGAP Studio',
    resumo:
      'Correção completa da apresentação geográfica e da localização dos objetos nos quatro formatos oficiais de publicação (Feed Retrato, Quadrado, Stories/Reels e Paisagem), diferenciando o endereço institucional do IFRN Campus Natal – Centro Histórico (Rocas · Natal – RN) do local exato onde cada item foi encontrado.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Remoção de coordenadas aproximadas e eliminação de repetições institucionais',
        descricao:
          'Coordenadas aproximadas foram removidas das artes por não haver fonte geodésica oficial cadastrada no projeto. O cabeçalho e o indicador lateral identificam o campus (IFRN Campus Natal – Centro Histórico · Rocas · Natal – RN), enquanto o painel interno passa a funcionar como assinatura institucional compacta sem repetir informações geográficas.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Campo padronizado "LOCAL ONDE FOI ENCONTRADO" com ícone MapPin',
        descricao:
          'Todos os quatro formatos exibem com destaque o rótulo padronizado "LOCAL ONDE FOI ENCONTRADO" acompanhado do ícone vetorial Lucide MapPin com detalhe gráfico em vermelho institucional e preservação fiel do local cadastrado (ou "Local não informado" quando vazio).',
      },
      {
        tipo: 'melhoria',
        titulo: 'Diagramação própria para Feed Retrato, Quadrado, Stories/Reels e Paisagem',
        descricao:
          'Feed Retrato (4:5), Quadrado (1:1) e Stories/Reels (9:16) adotam grade Bento 1+2 dedicada com leitura ampliada para smartphones no formato vertical, enquanto Paisagem (1,91:1) integra a localização em linha horizontal própria sem comprimir o nome ou a descrição do objeto.',
      },
    ],
    detalhesTecnicos: [
      'Padronização de ROTULO_LOCAL_OBJETO_POST e layout Bento/horizontal por formato em src/utils/instagramCena.ts, mantendo compatibilidade com os templates de comunicação.',
      'Desenho vetorial do Lucide MapPin em src/utils/renderizadorCenaPostCanvas.ts e fallback neutro "Local não informado" em formatarLocalSeguroPost e legendas automáticas.',
      'Testes automatizados ampliados para Biblioteca, Pátio, Sala de aula, Laboratório, localizações extensas e campo vazio nos 4 formatos.',
    ],
  },
  {
    versao: '4.6.0',
    data: '2026-12-17',
    titulo: 'Reconstrução Editorial e Responsiva dos Quatro Formatos do Estúdio de Posts (4:5, 1:1, 9:16 e 1,91:1)',
    resumo:
      'Auditoria e reconstrução completa das composições gráficas geradas pelo SIGAP Studio para Instagram em todos os quatro formatos oficiais (Feed Retrato, Quadrado, Stories/Reels e Paisagem), eliminando sobreposições entre fachadas arquitetônicas e textos, garantindo áreas seguras reais, soluções visuais próprias para itens sem fotografia e fidelidade absoluta entre a pré-visualização e os arquivos exportados em JPG e ZIP.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Faixa arquitetônica dedicada sem colisão com cartões ou rodapés',
        descricao:
          'As ilustrações históricas do Prédio das Rocas e da Rotunda passaram a ocupar uma faixa patrimonial própria entre o cartão informativo e o rodapé no Feed Retrato, Quadrado e Stories, eliminando completamente sobreposições sobre horários, endereços de retirada e chamadas institucionais.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Composição horizontal autêntica para Paisagem (1080 × 566 px)',
        descricao:
          'O formato Paisagem agora adota arquitetura horizontal dedicada com coluna informativa à esquerda, painel visual à direita (fotografia em recorte proporcional ou painel patrimonial com a Rotunda das Rocas) e rodapé completo exibindo as instruções de retirada na Sala D3.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Tratamento gráfico oficial para objetos sem foto e tipografia Fraunces integrada',
        descricao:
          'Peças sem fotografia ou protegidas por sigilo LGPD recebem faixa patrimonial ou painel gráfico institucional equilibrado, enquanto a assinatura "Entre Trilhos e Memórias" passa a ser renderizada diretamente com a fonte oficial Fraunces Itálico.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Ritmo vertical refinado em Feed Retrato (4:5), Quadrado (1:1) e Stories/Reels (9:16)',
        descricao:
          'Ancoragem visual equilibrada e respeito rigoroso às áreas seguras superiores, laterais e inferiores de Stories e Reels, assegurando leitura confortável para títulos curtos ou extensos e consistência total nos pacotes individuais e no carrossel semanal.',
      },
    ],
    detalhesTecnicos: [
      'Grafo de cena único em src/utils/instagramCena.ts (v3.0.0) e renderizador Canvas 2D src/utils/renderizadorCenaPostCanvas.ts com paridade integral entre prévia e exportação JPG/ZIP.',
      'Inclusão de Fraunces 500 Italic em FONTES_OBRIGATORIAS_POST_SIGAP (src/utils/carregadorAssetsPost.ts).',
      'Cobertura de testes automatizados ampliada em instagramCena.test.ts e renderizadorCenaPostCanvas.test.ts validando não-sobreposição de caixas delimitadoras e composições por formato.',
    ],
  },
  {
    versao: '4.5.0',
    data: '2026-12-17',
    titulo: 'Alegação de Propriedade com Vínculos Institucionais Completos e Identificação Unificada',
    resumo:
      'Aprimoramento do formulário "Este objeto é meu" no acervo público para que estudantes, servidores, trabalhadores terceirizados e público externo informem exatamente o mesmo vínculo e os mesmos campos oficiais de identificação usados na devolução na Sala D3, mantendo validação rigorosa, proteção contra duplicidades e sigilo de dados.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Seleção de vínculo no fluxo "Este objeto é meu" (Aluno, Servidor, Terceirizado e Público externo)',
        descricao:
          'Quem solicita a posse de um objeto no acervo público passa a escolher seu vínculo institucional ou condição de público externo, visualizando apenas os campos pertinentes: matrícula numérica para Aluno, CPF com máscara e contato para Público externo e orientação de conferência presencial por documento com foto ou crachá para Servidor e Terceirizado.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Experiência unificada com preservação dos dados ao alternar categorias',
        descricao:
          'O formulário público reutiliza os mesmos componentes, máscaras e validações da devolução na Sala D3, preservando os valores digitados caso a pessoa alterne entre opções antes de enviar e exibindo alertas acessíveis diretamente em cada campo e no resumo do formulário.',
      },
      {
        tipo: 'seguranca',
        titulo: 'Prevenção de duplicidades por vínculo, sigilo de dados e aprovação administrativa preservada',
        descricao:
          'O envio público continua registrando a solicitação como pendente sem devolver o objeto automaticamente, protege CPF, matrícula e contato contra exposição pública ou em confirmações de envio, bloqueia solicitações repetidas por objeto e permite que a equipe confira o vínculo completo ao aprovar ou recusar no painel de notificações.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Painel de alegações recebidas adaptado para todos os vínculos',
        descricao:
          'As notificações administrativas exibem o vínculo do solicitante junto aos documentos informados (matrícula, CPF e contato quando aplicável) e preenchem automaticamente os dados corretos do destinatário na devolução após a conferência presencial.',
      },
    ],
    detalhesTecnicos: [
      'Componente compartilhado CamposIdentificacaoDono.tsx reutilizado por ModalDevolucao.tsx e ModalAlegarObjeto.tsx com metas de toque de 44 px.',
      'Validações unificadas em src/utils/sigapLogic.ts e server/validation.ts, migração segura de sigap_alegacoes em server/store.ts e regras Firestore sincronizadas em firebase-blueprint.json e firestore.rules.',
      'Cobertura automatizada ampliada em src/utils/sigapLogic.test.ts e server/app.security.test.ts para todos os vínculos, máscaras, deduplicação e aprovação.',
    ],
  },
  {
    versao: '4.4.0',
    data: '2026-12-17',
    titulo: 'Central de Downloads da Marca com Pré-visualização Fiel, Proporções Reais e Responsividade Refinada',
    resumo:
      'Revisão completa da Central de Downloads do Manual de Identidade Visual do SIGAP para eliminar duplicação visual no perfil do Instagram, garantir proporções autênticas em todas as sete composições, oferecer guia circular opcional de 80% e assegurar fidelidade total entre a prévia em tela e os arquivos exportados em qualquer dispositivo.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Pré-visualização única no Perfil Instagram sem duplicação do símbolo',
        descricao:
          'Ao selecionar Perfil Instagram (1080 × 1080), a prancheta exibe apenas uma composição principal quadrada e centralizada, eliminando a representação dupla anterior para facilitar a conferência visual direta antes do download.',
      },
      {
        tipo: 'correcao',
        titulo: 'Proporções reais e enquadramento fiel para todas as 7 composições da marca',
        descricao:
          'As versões Horizontal completa e Horizontal digital preservam formato horizontal, a versão Vertical passa a apresentar formato vertical autêntico (256 × 292) e as versões Símbolo isolado, Ícone de aplicativo, Perfil Instagram (1080 × 1080) e Simplificada (micro) exibem prancheta quadrada 1:1 sem distorções.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Guia circular opcional (80%) exclusivo para prévia e fidelidade integral nos downloads',
        descricao:
          'Novo botão para ativar ou ocultar o guia circular de área segura (Ø 864 px) diretamente na pré-visualização da variante Perfil Instagram, mantendo todos os arquivos exportados (SVG, PNG, JPG, WebP, PDF, EPS e AI) livres de linhas tracejadas e idênticos à prévia em posição, escala e cor de fundo.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Controles organizados e leitura confortável em celulares, tablets e computadores',
        descricao:
          'Em telas menores, os botões de seleção passam a se alinhar em coluna acima da pré-visualização, evitando cortes na prancheta, apertos no layout ou rolagem lateral indesejada.',
      },
    ],
    detalhesTecnicos: [
      'Fonte única geométrica e cromática compartilhada por obterPreviaEstudioLogo em exportLogoSigap.ts e PranchaMarcaSigap.tsx, alinhada a scripts/gerar-pdf-identidade-visual.ts e public/SIGAP-Identidade-Visual-v4.0.0.pdf.',
      'Regras responsivas da Central de Downloads refinadas em src/index.css para empilhamento em coluna no mobile e proporções específicas por orientação (.prancha-prancheta-*).',
      'Cobertura automatizada ampliada em src/utils/exportLogoSigap.test.ts validando 7 composições × 5 variantes cromáticas × 3 fundos em SVG, EPS, PDF e AI.',
    ],
  },
  {
    versao: '4.3.0',
    data: '2026-12-17',
    titulo: 'Versão Oficial da Logo para Perfil do Instagram e Política Obrigatória de Atualizações',
    resumo:
      'Ampliação do Manual de Identidade Visual do SIGAP com a variante oficial para fotografia de perfil do Instagram (1080 × 1080 px, exportável em PNG e SVG) e consolidação da regra permanente que exige o registro atualizado de novidades em toda evolução do sistema.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Versão oficial da logo do SIGAP para fotografia de perfil do Instagram (logo-instagram)',
        descricao:
          'Nova variante quadrada (1080 × 1080 px, proporção 1:1) concebida com o emblema oficial do SIGAP centralizado em zona circular segura de 80% e versões cromáticas principal (#102C22) e contraste (#FFFFFF), permitindo baixar PNG 1080 × 1080 px, SVG e pacote completo com nitidez imediata mesmo em miniaturas de avatar.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Manual da Marca e guia em PDF ampliados com seção de perfil digital',
        descricao:
          'Inclusão do capítulo dedicado a Aplicações Digitais — Perfil do Instagram na aba Sobre o SIGAP e da nova Página 8 (Seção 09) no PDF oficial SIGAP-Identidade-Visual-v4.0.0.pdf, oferecendo pré-visualizações em recorte circular (150 px, 64 px, 44 px e 32 px), paleta oficial e orientações práticas de uso.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Regra permanente e verificação automática do histórico de novidades',
        descricao:
          'Reforço no fluxo de desenvolvimento e na validação automática de lançamento para garantir que toda nova funcionalidade, ajuste visual, melhoria de acessibilidade, desempenho, segurança, painel administrativo, gerador de posts ou formulário seja obrigatoriamente registrada e preservada no histórico visível aos usuários.',
      },
    ],
    detalhesTecnicos: [
      'Variante logo-instagram integrada a src/config/identidadeVisual.ts, src/config/marcaSigapVetores.ts, LogoSigap.tsx, PranchaMarcaSigap.tsx e exportLogoSigap.ts utilizando exclusivamente a geometria vetorial oficial.',
      'Guia em PDF atualizado por scripts/gerar-pdf-identidade-visual.ts com 8 páginas oficiais e cobertura automatizada em identidadeVisual.test.ts e exportLogoSigap.test.ts.',
      'Controles de conformidade ampliados em RELEASE_CHECKLIST.md, scripts/verificar-novidades.mjs e src/config/atualizacoes.test.ts.',
    ],
  },
  {
    versao: '4.2.0',
    data: '2026-12-15',
    titulo: 'Identidade Gráfica Institucional dos Posts do SIGAP — 7 Modelos e Edições Claro/Escuro',
    resumo:
      'Reformulação visual completa das artes geradas pelo SIGAP Studio com a marca oficial do sistema, assinatura institucional do IFRN Campus Natal – Centro Histórico, traços arquitetônicos do casarão e da Rotunda das Rocas, duas edições cromáticas e uma família integrada de 7 templates para publicações no Instagram.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Família editorial completa com 7 templates institucionais no SIGAP Studio',
        descricao:
          'Além de Objetos aguardando dono, o estúdio passa a gerar artes padronizadas para Objeto devolvido, Novos objetos cadastrados (quadro de lote), Avisos e comunicados, Informações sobre retirada, Campanhas de conscientização e Orientações de utilização do SIGAP.',
      },
      {
        tipo: 'novo',
        titulo: 'Marca oficial do SIGAP e grafismos arquitetônicos e ferroviários exclusivos',
        descricao:
          'As artes incorporam o emblema oficial do SIGAP sem distorções, assinatura do IFRN Campus Natal – Centro Histórico, silhuetas lineares da fachada histórica e da Rotunda das Rocas, malha técnica sutil e divisor ferroviário com coordenadas do campus.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Edições em fundo escuro (#102C22) e fundo claro (#F4F6F8) com maior presença institucional',
        descricao:
          'Seletor direto no estúdio para alternar entre a edição verde profunda e a edição clara de alto contraste, com filete tricolor institucional, células modulares de dados e destaque estrutural em vermelho institucional (#C52B40) e verde de ação (#2E8B3C).',
      },
      {
        tipo: 'seguranca',
        titulo: 'Prestação de contas de objetos devolvidos e textos automáticos com sigilo LGPD',
        descricao:
          'O modelo de objeto devolvido omite nome, matrícula, CPF e contato do titular na arte e nas legendas sugeridas, preservando a privacidade em publicações públicas.',
      },
    ],
    detalhesTecnicos: [
      'Componentes SVG modulares em GrafismosPostSigap.tsx compartilhando geometria oficial de marcaSigapVetores.ts e FachadasCampus.tsx com o exportador Canvas 2D de instagramArtGenerator.ts.',
      'Configuração centralizada dos 7 templates e modelos editáveis de comunicados em src/config/templatesPostsSigap.ts.',
      'Mantido enquadramento progressivo (fit-to-box), exportação JPEG 92% e pacotes ZIP em todos os formatos oficiais.',
    ],
  },
  {
    versao: '4.1.1',
    data: '2026-12-15',
    titulo: 'Enquadramento Global e Responsividade Completa em Todas as Telas',
    resumo:
      'Auditoria e correção definitiva de enquadramento, grades fluidas, modais, cabeçalho e fluxo mobile em todas as páginas do SIGAP — de smartphones compactos (320 px) a monitores ultrawide, em modo retrato ou paisagem.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Eliminação de estouros horizontais em grades, cartões e telas menores',
        descricao:
          'Ajuste das larguras mínimas de colunas em todo o sistema para respeitar limites estreitos a partir de 320 px, evitando transbordamento lateral no painel principal, na vitrine de acesso, no rodapé, nas páginas Sobre/Manuais e nos cartões de objetos.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Correção de cascata entre contêineres e escalas de desktop e ultrawide',
        descricao:
          'Reordenação das regras de responsividade para que painéis com menu lateral recolhido ou aberto, tela de login e grades de busca aproveitem melhor o espaço em notebooks, desktops e monitores ultrawide sem cortes ou lacunas.',
      },
      {
        tipo: 'correcao',
        titulo: 'Prévia do Instagram Studio e controles mobile sem corte de conteúdo',
        descricao:
          'Escala inicial dinâmica na pré-visualização das artes para evitar estouro ao abrir em telas estreitas, quebra limpa de etapas e abas de publicação no celular e ajuste dos botões de ação no histórico e na tabela de usuários.',
      },
      {
        tipo: 'acessibilidade',
        titulo: 'Modais adaptados para modo paisagem, barras do aparelho e toque seguro',
        descricao:
          'Suporte às áreas seguras (safe-area) em celulares com entalhe, redução inteligente de altura em janelas e visualização de fotos em telas baixas (modo paisagem) e quebra segura de rótulos e botões sem sobreposição.',
      },
    ],
    detalhesTecnicos: [
      'Faixas de grade em src/index.css protegidas com min(..., 100%) e regras de cascata reordenadas antes das container queries de @container palco.',
      'Escala inicial responsiva de InstagramPostPreview alinhada ao espaço útil do container em larguras a partir de 320 px.',
      'Cobertura específica para telas baixas em paisagem (@media (max-height: 620px)), smartphones compactos (320 px a 430 px) e ultrawide (>= 1680 px).',
    ],
  },
  {
    versao: '4.1.0',
    data: '2026-12-15',
    titulo: 'SIGAP Studio (Posts do Instagram) e Controle Permanente de Versões',
    resumo:
      'Nova central de criação de materiais para o Instagram institucional no painel administrativo, com melhorias de proteção de dados (LGPD), acessibilidade e validação automática do histórico de novidades a cada nova versão.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'SIGAP Studio — Central de Posts para o Instagram',
        descricao:
          'Nova área no painel administrativo para selecionar objetos aguardando dono, escolher entre os 4 formatos oficiais (Feed 4:5, Quadrado 1:1, Story/Reels 9:16 com margens de segurança e Paisagem 1,91:1), editar textos e baixar artes em JPG (92%) ou pacote completo ZIP para publicação manual.',
      },
      {
        tipo: 'novo',
        titulo: 'Fluxo guiado em 3 etapas, prévia ampliada e resumo semanal',
        descricao:
          'Interface organizada em etapas numeradas (Selecionar objeto, Personalizar arte e Preparar publicação), cartões visuais de formato, abas de legenda, hashtags, Stories e texto alternativo com contador de caracteres, botão para ampliar prévia, alerta de reuso em menos de 7 dias e modo carrossel semanal para itens há mais de 60 dias.',
      },
      {
        tipo: 'correcao',
        titulo: 'Enquadramento automático e proteção contra cortes nas artes',
        descricao:
          'Reestruturação do layout interno das artes com ajuste progressivo do título e dos espaçamentos em todos os formatos, garantindo que cabeçalho e rodapé nunca fiquem encobertos ou cortados e bloqueando o download quando o texto ultrapassar o limite útil.',
      },
      {
        tipo: 'seguranca',
        titulo: 'Proteção reforçada de dados pessoais (LGPD) nas publicações',
        descricao:
          'Mascaramento automático de documentos pessoais, remoção de dados sensíveis nas legendas geradas e confirmação obrigatória antes do download quando houver fotografia anexada ao objeto.',
      },
      {
        tipo: 'acessibilidade',
        titulo: 'Abas acessíveis, prévia ampliada com foco gerenciado e contraste ajustado',
        descricao:
          'Painel de textos com navegação por abas acessível, janela de prévia ampliada com captura de foco e fechamento por teclado (Esc), áreas de toque ampliadas no celular e contraste preservado nos modos claro e escuro.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Histórico de novidades padronizado com verificação automática',
        descricao:
          'Inclusão das categorias de Segurança, Acessibilidade e Desempenho nas novidades da versão, detalhes técnicos complementares opcionais e verificação automática de consistência antes de cada build de produção.',
      },
    ],
    detalhesTecnicos: [
      'Estúdio de publicações implementado em PostsInstagramAdmin e InstagramPostPreview com exportação local em JPEG (qualidade 92%) e pacotes ZIP via JSZip.',
      'Grade responsiva controlada por container queries (@container igstudio) com reorganização automática para desktop (3 colunas), tablet (2 colunas) e celular.',
      'Validação automática de versão e integridade do histórico executada por scripts/verificar-novidades.mjs antes de cada build e na suíte de testes.',
    ],
  },
  {
    versao: '4.0.0',
    data: '2026-12-13',
    titulo: 'Evolução da Identidade Visual v4.0 — Entre Trilhos e Memórias',
    resumo:
      'Linguagem visual autoral inspirada na história ferroviária das Rocas, na arquitetura do Campus Natal – Centro Histórico e no design editorial contemporâneo, preservando integralmente os fluxos do sistema e a marca oficial do IFRN.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Tipografia editorial e superfícies em papel arquitetônico',
        descricao:
          'Adoção de Manrope e Plus Jakarta Sans para títulos, Inter para textos funcionais, JetBrains Mono para códigos e Fraunces em itálico editorial para a assinatura "Entre Trilhos e Memórias", com tokens globais nos temas claro e escuro.',
      },
      {
        tipo: 'novo',
        titulo: 'Grafismos de planta técnica ferroviária e horizonte no rodapé',
        descricao:
          'Inclusão de arcos radiais da Rotunda das Rocas, cotas de prancheta e trilhos técnicos nas faixas hero, na vitrine de acesso, na animação de entrada e na linha de horizonte do rodapé.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Fichas catalográficas refinadas sem cápsulas genéricas',
        descricao:
          'Cartões de objetos com aba lateral catalográfica, divisor tracejado inspirado em bilhetes ferroviários e estados semânticos em tipografia monoespaçada limpa.',
      },
      {
        tipo: 'novo',
        titulo: 'Redesenho geométrico do símbolo oficial do SIGAP',
        descricao:
          'Novo emblema modular unificando a arcada de 3 vãos da Rotunda das Rocas, coroa radial, trilhos convergentes e marcador de localização, com escalas dedicadas para 16 px, 32 px e 64 px+, favicon e ícones PWA atualizados.',
      },
    ],
  },
  {
    versao: '3.17.0',
    data: '2026-12-13',
    titulo: 'Ícone Oficial na Tela Inicial e Instalação como Aplicativo (PWA)',
    resumo:
      'Ao adicionar o SIGAP como atalho na tela inicial do celular ou instalar no computador, o sistema agora exibe o novo ícone oficial da marca e funciona como aplicativo dedicado.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Novo ícone oficial do SIGAP para atalhos em Android, iPhone e iPad',
        descricao:
          'Configuração completa de manifesto e ícones em alta resolução (192x192, 512x512, maskable e Apple Touch Icon) com o símbolo oficial Entre Trilhos e Memórias em fundo verde institucional.',
      },
      {
        tipo: 'novo',
        titulo: 'Botão de instalação direta e guia rápido para Safari (iOS)',
        descricao:
          'Inclusão do atalho "Instalar app" no cabeçalho e no menu lateral para instalar o SIGAP com um toque no Android/Chrome ou seguir o passo a passo no iPhone/iPad.',
      },
    ],
  },
  {
    versao: '3.16.0',
    data: '2026-12-13',
    titulo: 'Notificações Automáticas de Alegações Diretamente no Login do SIGAP',
    resumo:
      'Administradores Gerais e Administradores agora visualizam, aprovam e recusam alegações diretamente após entrar com seu login padrão do SIGAP, sem precisar conectar nenhuma conta Google adicional.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Acesso automático às alegações para Administrador Geral e Administrador',
        descricao:
          'Removida a exigência de login secundário com Google no sino de notificações. Assim que o administrador entra com seu e-mail ou matrícula no SIGAP, o contador e a lista de "Alegações recebidas" carregam automaticamente com atualização contínua.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Sincronização direta entre o acervo público (/acervo) e o painel administrativo',
        descricao:
          'As reivindicações enviadas pelos estudantes passam a ser gravadas diretamente com validação de duplicidade e limite horário no servidor, atualizando o selo "Alegação em análise" e encerrando pendências automaticamente após devolução ou recusa.',
      },
    ],
  },
  {
    versao: '3.15.0',
    data: '2026-12-13',
    titulo: 'Unidade Visual do Acervo Público (/acervo) com o Design System SIGAP',
    resumo:
      'A página pública /acervo passa a seguir integralmente a identidade visual oficial do SIGAP, com as mesmas cores institucionais, tipografia, cabeçalho, grade de cartões e microinterações do sistema.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Cabeçalho institucional, faixa hero e paleta oficial do SIGAP em /acervo',
        descricao:
          'Integração do cabeçalho oficial do campus, trilha de navegação, hero verde-floresta com indicador em tempo real e barra de ferramentas padrão nos temas claro e escuro.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Tipografia Manrope/Inter/JetBrains Mono, grade de etiquetas e animações nativas',
        descricao:
          'Os passos de retirada, os cartões de objetos e o botão "É meu" agora utilizam as mesmas transições suaves, sombras, bordas semânticas e grade responsiva do painel principal.',
      },
    ],
  },
  {
    versao: '3.14.0',
    data: '2026-12-13',
    titulo: 'Acervo Público para Estudantes (/acervo) e Notificações em Tempo Real',
    resumo:
      'Estudantes agora podem consultar objetos aguardando retirada em /acervo sem login e enviar alegações com proteção de privacidade, enquanto administradores acompanham os pedidos e prazos acima de 60 dias em tempo real no cabeçalho.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Página pública do estudante (/acervo) sem necessidade de login',
        descricao:
          'Exibe apenas objetos aguardando dono do mais recente ao mais antigo, com busca, filtro por local, passo a passo para retirada na sala D3 e selo anônimo "Alegação em análise" sem expor nomes ou matrículas.',
      },
      {
        tipo: 'novo',
        titulo: 'Janela acessível "Este objeto é meu" com proteção contra spam',
        descricao:
          'Permite enviar nome completo, matrícula numérica e prova de posse protegida por regras do Firestore, bloqueando duplicidades da mesma matrícula para o mesmo objeto e limitando até 3 envios por hora.',
      },
      {
        tipo: 'novo',
        titulo: 'Sino administrativo em tempo real e alerta de objetos com mais de 60 dias',
        descricao:
          'Administradores recebem um contador em tempo real no cabeçalho para abrir "Alegações recebidas", aprovar e concluir devoluções (encerrando outras alegações do item) ou recusar com justificativa, além de revisar itens há mais de 60 dias no acervo.',
      },
    ],
  },
  {
    versao: '3.13.0',
    data: '2026-12-08',
    titulo: 'Exclusão de Objetos com Senha e Fotos nas Exportações',
    resumo:
      'Agora é possível excluir objetos do acervo com confirmação explícita e senha do seu perfil, e todas as exportações passam a incluir automaticamente as fotografias registradas em cada item.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Exclusão de objetos do acervo protegida por senha',
        descricao:
          'Os cartões de objetos passam a oferecer o botão Excluir. Antes da remoção definitiva, uma janela de confirmação exibe o código, o nome, a descrição e a foto do item ("Quer mesmo excluir...?") e exige a senha do seu perfil.',
      },
      {
        tipo: 'novo',
        titulo: 'Fotos incluídas em todos os arquivos exportados',
        descricao:
          'Ao exportar a listagem em PDF, PNG, JPG, HTML, Excel (.xlsx), CSV ou JSON, os objetos registrados com fotografia agora levam sua imagem no documento ou planilha gerada.',
      },
    ],
  },
  {
    versao: '3.12.0',
    data: '2026-12-07',
    titulo: 'Refinamento Visual Avançado — Entre Trilhos e Memórias',
    resumo:
      'Consolidação completa do Design System institucional, cartões de objetos mais espaçosos com semântica cromática âmbar/verde, reorganização do Painel Administrativo e Minha conta, além do novo Manual da Marca e modais mais escaneáveis.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Design System semântico e cartões de objetos mais espaçosos',
        descricao:
          'Consolidação da paleta institucional em tokens semânticos nos modos claro e escuro, grade de 2 colunas mais ampla para os cartões de objetos (3 colunas em telas largas) e destaque âmbar para itens aguardando dono e verde para devolvidos.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Barra de filtros, formulário, Painel Administrativo e Minha conta',
        descricao:
          'Separação visual entre busca/filtros e exportação, trilha de etapas com marcação de conclusão no cadastro, barra de filtro administrativa destacada com nome e função empilhados e grade simétrica em Minha conta.',
      },
      {
        tipo: 'novo',
        titulo: 'Manual da Marca ampliado, Sobre o SIGAP e modais com pré-visualização',
        descricao:
          'Emblema simplificado mais nítido em tamanhos micro (18 px), galeria com 6 aplicações digitais no Manual da Marca, linha do tempo e comparativo de perfis em Sobre o SIGAP, pré-visualizações visuais no Tutorial e resumo escaneável nas novidades.',
      },
    ],
  },
  {
    versao: '3.11.0',
    data: '2026-12-07',
    titulo: 'Personalização de Nome e Função + Infraestrutura em Nuvem',
    resumo:
      'Agora é possível definir e editar seu nome de exibição e função em Minha conta, com atualização imediata em toda a interface, além da adaptação completa do servidor e banco de dados para operação em nuvem.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Edição de nome de exibição e função em Minha conta',
        descricao:
          'Usuários autenticados podem atualizar seu próprio nome e função/cargo diretamente em Minha conta, refletindo na faixa de sessão ativa, no menu lateral e no painel administrativo.',
      },
      {
        tipo: 'correcao',
        titulo: 'Identificação correta da sessão do Administrador Geral',
        descricao:
          'Correção da exibição na faixa de sessão ativa para apresentar o nome do responsável e sua função específica em vez do rótulo genérico repetido.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Compatibilidade serverless com banco PostgreSQL e proteção distribuída',
        descricao:
          'Adaptação da API para execução serverless com persistência em banco de dados PostgreSQL externo, cookies seguros e controle distribuído de tentativas preservando todas as proteções do sistema.',
      },
    ],
  },
  {
    versao: '3.10.0',
    data: '2026-12-06',
    titulo: 'Otimização de Desempenho, Carregamento e Economia de Memória',
    resumo:
      'Redução expressiva do carregamento inicial com divisão sob demanda dos módulos e exportadores, eliminação de consultas repetidas ao servidor, compressão de respostas da API e otimizações para conexões lentas.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Carregamento inicial muito mais leve e módulos sob demanda',
        descricao:
          'Telas secundárias (Sobre o SIGAP, Painel Administrativo, Minha Conta, Tutorial e Atualizações) e bibliotecas de exportação (PDF, Excel e imagens) agora são baixadas apenas quando utilizadas.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Fim das recargas repetidas e compressão automática da API',
        descricao:
          'Alternar entre páginas, cadastrar objetos, registrar devoluções ou gerenciar usuários não dispara mais consultas duplicadas, enquanto respostas maiores da API passam a trafegar compactadas em gzip.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Renderização otimizada, pré-visualização leve de fotos e Web Vitals',
        descricao:
          'Cartões memoizados com renderização incremental para catálogos longos, carregamento preguiçoso de fotos fora da tela, dimensões explícitas nas marcas oficiais para evitar saltos visuais e limpeza automática da memória de pré-visualização.',
      },
    ],
  },
  {
    versao: '3.9.0',
    data: '2026-12-06',
    titulo: 'Auditoria Funcional (QA): Confiabilidade, Rede e Proteção contra Duplo Envio',
    resumo:
      'Aprimoramentos em todo o sistema para impedir envios duplicados, apresentar mensagens claras em falhas de conexão ou imagem, encerrar sessões expiradas automaticamente e alinhar ações administrativas às permissões de cada perfil.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Bloqueio contra cliques repetidos e tempo limite de conexão',
        descricao:
          'Todos os formulários e janelas de confirmação passaram a bloquear cliques simultâneos, enquanto as requisições ao servidor contam com limite de tempo e mensagens claras em português quando a rede é interrompida.',
      },
      {
        tipo: 'correcao',
        titulo: 'Recuperação automática de sessão expirada, erro de foto e recarga de listas',
        descricao:
          'Sessões expiradas redirecionam automaticamente para a tela de acesso, falhas no processamento de imagem exibem alerta explícito em vez de descartar a foto, e falhas de rede ao carregar objetos ou usuários exibem opção para tentar novamente.',
      },
      {
        tipo: 'correcao',
        titulo: 'Validação de datas reais de calendário e visibilidade correta no Painel Admin',
        descricao:
          'Validação rigorosa de datas em objetos e validade de bolsistas, limpeza de avisos ao alternar abas na tela de login e exibição do botão de cadastro de administradores restrita exclusivamente ao Administrador Geral.',
      },
    ],
  },
  {
    versao: '3.8.0',
    data: '2026-12-06',
    titulo: 'Acesso por Perfil (E-mail, Matrícula e CPF) e Reforço de Segurança',
    resumo:
      'O login do SIGAP agora utiliza identificadores específicos para cada perfil de equipe, acompanhado de melhorias gerais de proteção de sessão, validação de arquivos e preservação do acesso administrativo.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Login exclusivo por perfil: e-mail, matrícula de servidor e CPF',
        descricao:
          'Apenas o Administrador Geral acessa com e-mail; Administradores (servidores) utilizam o número de matrícula funcional; e Bolsistas acessam e solicitam primeiro acesso com o próprio CPF.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Painel Administrativo e Minha Conta adaptados ao novo identificador',
        descricao:
          'O cadastro da equipe, a busca de usuários, os links temporários de redefinição de senha e os dados exibidos em Minha conta passam a identificar cada perfil pelo seu usuário específico (e-mail, matrícula ou CPF).',
      },
      {
        tipo: 'correcao',
        titulo: 'Proteção reforçada de sessões, exportações e recuperação de acesso',
        descricao:
          'Aprimoramentos de validação de entrada, controle de tentativas de login, neutralização de fórmulas em planilhas exportadas, cabeçalhos de segurança e validação estrita da conta do Administrador Geral.',
      },
    ],
  },
  {
    versao: '3.7.0',
    data: '2026-12-06',
    titulo: 'Refinamento Visual, Mobile-First Real e Sobre o SIGAP Editorial',
    resumo:
      'Aprimoramento abrangente de responsividade para smartphones, tablets e desktops, tipografia Manrope + Inter, proteção de dados pessoais por perfil e organização editorial da página Sobre o SIGAP.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Experiência mobile-first em 360px, 390px, 430px e tablets',
        descricao:
          'Menu móvel integrado ao cabeçalho institucional, formulário recolhível acima da listagem de objetos, tabela administrativa adaptada em cards responsivos e zero rolagem horizontal.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Tipografia Manrope + Inter, contraste e camadas corrigidas',
        descricao:
          'Adoção de Manrope para títulos e Inter para leitura de interface, correção do monograma em Minha conta, abertura da apresentação limitada a uma vez por sessão e modais renderizados em camada superior sem obstrução pelo rodapé.',
      },
      {
        tipo: 'novo',
        titulo: 'Página Sobre o SIGAP com navegação interna e histórico de versões',
        descricao:
          'Organização editorial com índice rápido entre Identidade, Memória Arquitetônica e Rotunda das Rocas, Funcionamento, Manual da Marca, Governança, Tecnologias, Histórico de versões e Créditos.',
      },
      {
        tipo: 'correcao',
        titulo: 'Proteção de matrícula, CPF e contato nos cartões conforme o perfil',
        descricao:
          'Administradores visualizam os dados completos de identificação e devolução, enquanto bolsistas visualizam dígitos mascarados para resguardar informações pessoais.',
      },
    ],
  },
  {
    versao: '3.6.0',
    data: '2026-12-06',
    titulo: 'Registro Automático Vinculado ao Usuário Autenticado',
    resumo:
      'O cadastro de objetos encontrados agora vincula automaticamente o registro à conta conectada no SIGAP, eliminando o campo editável e evitando registros em nome de terceiros.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Vínculo automático e imutável com o usuário logado',
        descricao:
          'Removido o campo "Servidor que registrou no SIGAP" do formulário de cadastro. Todo novo objeto passa a registrar exclusivamente o nome e o identificador da sessão autenticada no momento do envio.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Transparência no formulário de registro',
        descricao:
          'O formulário exibe de forma clara e automática qual conta conectada ficará vinculada ao item antes mesmo da confirmação.',
      },
    ],
  },
  {
    versao: '3.5.0',
    data: '2026-12-06',
    titulo: 'Manual Completo da Marca SIGAP e Interface Desktop Mais Limpa',
    resumo:
      'A página Sobre o SIGAP recebeu o Manual Oficial da Marca e Identidade Visual em 7 capítulos normativos, enquanto as marcas d’água espalhadas pela interface desktop foram removidas para melhorar a leitura.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Manual da Marca SIGAP e Identidade Visual em Sobre o SIGAP',
        descricao:
          'Estrutura em 7 capítulos reunindo conceito "Entre Trilhos e Memórias", referências do Prédio Histórico e da Rotunda das Rocas em primeiro plano, anatomia do símbolo, área de proteção (1x), redução mínima, usos corretos e proibidos, 8 versões para download, sistema cromático unificado, tipografia e aplicações.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Limpeza das marcas d’água e redução de ruído visual no desktop',
        descricao:
          'Remoção das silhuetas e emblemas sobrepostos atrás de textos no cabeçalho, menu lateral, faixa principal de objetos, vitrine de acesso, rodapé e prancha principal, mantendo os símbolos patrimoniais apenas nos locais expositivos adequados.',
      },
    ],
  },
  {
    versao: '3.4.0',
    data: '2026-12-05',
    titulo: 'Enquadramento Responsivo e Posicionamento Preciso da Interface',
    resumo:
      'Todos os painéis, cartões, menus flutuantes e ilustrações arquitetônicas foram ajustados para permanecerem integralmente dentro dos limites visíveis da tela, com o menu lateral aberto ou recolhido.',
    itens: [
      {
        tipo: 'correcao',
        titulo: 'Menus flutuantes e popovers sempre dentro da área visível',
        descricao:
          'O menu de exportação da listagem e os seletores de download da prancha da marca agora calculam automaticamente os limites horizontais e verticais da janela para nunca ultrapassar as bordas.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Adaptação real ao espaço útil com menu lateral expandido',
        descricao:
          'Cabeçalho, rodapé, formulário de cadastro, painel administrativo, prancha da logomarca e composição das fachadas agora respondem diretamente à largura disponível do conteúdo.',
      },
      {
        tipo: 'correcao',
        titulo: 'Ajustes de enquadramento em telas menores e paisagem curta',
        descricao:
          'Seletores segmentados, cartões da logomarca, linhas de dados da conta, tela de entrada animada e avisos inferiores passaram a quebrar e escalar sem cortes laterais ou verticais.',
      },
    ],
  },
  {
    versao: '3.3.0',
    data: '2026-12-05',
    titulo: 'Downloads da Logomarca Oficial em SVG, PDF, EPS, AI, PNG, JPG, WebP e ZIP',
    resumo:
      'A Prancha Oficial de Identidade Visual em Sobre o projeto SIGAP agora disponibiliza todas as versões e variantes da logomarca para download direto em formatos vetoriais e de imagem.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Download direto nas 8 versões normativas da prancha',
        descricao:
          'Cada cartão da prancha (horizontal, vertical, símbolo isolado, ícone de app/favicon, monocromática verde, branca, preta e simplificada) ganhou menu para baixar em SVG, PDF, EPS, AI, PNG, JPG, WebP ou pacote .zip.',
      },
      {
        tipo: 'novo',
        titulo: 'Central interativa de variantes e Kit Completo da Marca (.zip)',
        descricao:
          'Novo seletor para combinar composição, variante cromática e fundo (automático, transparente ou aplicado), além do botão único para baixar todas as versões e formatos organizados em pastas.',
      },
    ],
  },
  {
    versao: '3.2.0',
    data: '2026-12-05',
    titulo: 'Protagonismo Arquitetônico — Fachadas e Conceito em Destaque',
    resumo:
      'As duas fachadas históricas do Campus Natal – Centro Histórico (Prédio Histórico e Rotunda das Rocas) e o conceito "Entre Trilhos e Memórias" ganharam presença panorâmica e contraste ampliado em todo o SIGAP.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Prancha panorâmica das fachadas oficiais em Sobre o SIGAP',
        descricao:
          'Nova exposição arquitetônica em grande escala apresentando o Prédio Histórico e a Rotunda Ferroviária das Rocas lado a lado, conectadas pelo eixo ferroviário até a sala D3.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Faixa principal de Objetos, vitrine de acesso e diorama renovados',
        descricao:
          'A área de Objetos recebeu faixa esmeralda com horizonte duplo das fachadas e trilhos, enquanto a tela de acesso destacou o conceito "Entre Trilhos e Memórias" e a conexão entre os prédios.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Horizonte arquitetônico reforçado no cabeçalho, abertura e rodapé',
        descricao:
          'As silhuetas completas das duas fachadas agora aparecem com nitidez ampliada na abertura animada, no cabeçalho institucional e no rodapé.',
      },
    ],
  },
  {
    versao: '3.1.0',
    data: '2026-12-05',
    titulo: 'Nova Logomarca Oficial do SIGAP — Entre Trilhos e Memórias',
    resumo:
      'Apresentação da logomarca oficial do SIGAP reunindo a fachada histórica do Campus Natal – Centro Histórico, o arco da Rotunda das Rocas, o marcador de localização e os trilhos de retorno.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Logomarca vetorial oficial e novo favicon do sistema',
        descricao:
          'Símbolo próprio e reconhecível isoladamente aplicado no cabeçalho, menu lateral recolhível, apresentação de entrada e ícone de aplicativo/favicon.',
      },
      {
        tipo: 'novo',
        titulo: 'Prancha Oficial de Identidade Visual em Sobre o SIGAP',
        descricao:
          'Documentação visual com construção geométrica do símbolo, as 8 versões oficiais (horizontal, vertical, isolada, app/favicon, mono verde, branca, preta e simplificada), paleta cromática e aplicações.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Lema operacional e alto contraste em modo claro e escuro',
        descricao:
          'Integração da assinatura completa com "ENCONTRE. IDENTIFIQUE. RECUPERE." e preservação fiel da paleta da marca nos dois temas.',
      },
    ],
  },
  {
    versao: '3.0.0',
    data: '2026-12-05',
    titulo: 'Entre Trilhos e Memórias — Nova Identidade Visual do SIGAP',
    resumo:
      'Evolução visual inspirada na história ferroviária das Rocas, na Rotunda Ferroviária das Rocas e na arquitetura do Campus Natal – Centro Histórico, mantendo o verde institucional como cor dominante.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Coleção exclusiva de ilustrações patrimoniais e emblema radial da Rotunda',
        descricao:
          'Novas ilustrações vetoriais unindo arcos da Rotunda, trilhos e dormentes com objetos pessoais e etiquetas de identificação no catálogo, estados vazios, tela de acesso e carregamento.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Azul Patrimonial complementar, trilha de etapas e acabamentos arquitetônicos',
        descricao:
          'Inclusão do Azul Patrimonial como apoio discreto ao verde institucional, trilha ferroviária de 4 etapas no formulário de registro, ritmo modular nos cartões e carregamento radial inspirado na Rotunda.',
      },
      {
        tipo: 'novo',
        titulo: 'Seção dedicada ao patrimônio e à arquitetura em Sobre o SIGAP',
        descricao:
          'Apresentação do conceito "Entre Trilhos e Memórias" com galeria ilustrada das referências arquitetônicas e paleta cromática institucional nos modos claro e escuro.',
      },
    ],
  },
  {
    versao: '2.9.0',
    data: '2026-12-05',
    titulo: 'Identidade arquitetônica do Campus Natal – Centro Histórico',
    resumo:
      'As silhuetas oficiais do Prédio Histórico e da Rotunda das Rocas passaram a integrar a identidade visual do SIGAP em pontos estratégicos do sistema e dos relatórios.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Fachadas oficiais integradas ao cabeçalho e ao rodapé',
        descricao:
          'O cabeçalho traz o traço sutil do Prédio Histórico e o rodapé ancora a silhueta panorâmica da Rotunda das Rocas sem comprometer a leitura.',
      },
      {
        tipo: 'novo',
        titulo: 'Composição patrimonial na tela de acesso, entrada e Sobre o SIGAP',
        descricao:
          'As duas fachadas aparecem conectadas pela trilha simbólica de devolução até a sala D3, reforçando a memória e o vínculo com o campus.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Arcos nos estados vazios e selo nos relatórios HTML',
        descricao:
          'As ilustrações de busca vazia ganharam moldura inspirada nos arcos plenos da Rotunda e os relatórios HTML exportados agora incluem as fachadas do campus.',
      },
    ],
  },
  {
    versao: '2.8.0',
    data: '2026-12-05',
    titulo: 'Cabeçalho institucional modernizado',
    resumo:
      'O cabeçalho superior do SIGAP ganhou acabamento arquitetônico mais moderno e equilibrado, integrando os elementos do IFRN e do sistema sem perder a leveza visual.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Filete cromático do IFRN e traço arquitetônico do campus',
        descricao:
          'Nova faixa superior verde e carmim, textura sutil em grade e linhas inspiradas nos arcos históricos do Campus Natal – Centro Histórico.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Assinatura SIGAP em placa esmeralda de alto contraste',
        descricao:
          'A marca SIGAP passa a ser exibida em uma placa verde-esmeralda dedicada à direita, com informações diretas de atendimento na sala D3 à esquerda.',
      },
    ],
  },
  {
    versao: '2.7.0',
    data: '2026-12-05',
    titulo: 'Visual inspirado no SUAP, logo interativa e novo rodapé institucional',
    resumo:
      'O SIGAP adotou a linguagem visual do Design System do SUAP (IFRN), ganhou acesso direto ao site oficial do campus pela logo e recebeu um rodapé institucional mais limpo e destacado.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Interface alinhada ao Design System do SUAP (IFRN)',
        descricao:
          'Novo canvas neutro com bordas finas, barra lateral em grafite escuro, cabeçalho limpo com filete verde, trilha de navegação contextual (breadcrumb), botões sólidos e tabelas tabulares nos modos claro e escuro.',
      },
      {
        tipo: 'novo',
        titulo: 'Acesso direto ao site do campus pela logo oficial',
        descricao:
          'Clicar na marca oficial do IFRN Campus Natal – Centro Histórico no cabeçalho, no rodapé ou nas telas de acesso agora abre o portal oficial do campus.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Rodapé institucional redesenhado e sem excesso de blocos',
        descricao:
          'Novo visual em grafite escuro com faixa verde e carmim do IFRN, destaque operacional para retirada presencial na sala D3 e lista enxuta de contatos da SEAC e COAPAC.',
      },
    ],
  },
  {
    versao: '2.6.0',
    data: '2026-12-05',
    titulo: 'Identificação por vínculo na devolução de objetos',
    resumo:
      'A janela "Devolver objeto" agora adapta os campos solicitados conforme quem está retirando o pertence: Aluno, Servidor, Terceirizado ou Público externo.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Opções de vínculo na devolução (Aluno, Servidor, Terceirizado e Público externo)',
        descricao:
          'Ao confirmar uma devolução, selecione o vínculo do dono: para Aluno é solicitada a matrícula; para Servidor ou Terceirizado basta o nome completo; e para Público externo são solicitados nome completo, CPF e contato por e-mail ou telefone.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Recibo nos cartões e relatórios atualizados',
        descricao:
          'Os cartões devolvidos e as exportações em PDF, Excel, CSV, JSON e HTML agora registram e exibem o vínculo, CPF e contato quando aplicáveis.',
      },
    ],
  },
  {
    versao: '2.5.0',
    data: '2026-12-05',
    titulo: 'Reestruturação visual baseada na anatomia de uma Web Page',
    resumo:
      'Refinamento completo de composição, hierarquia semântica, apresentação da área autenticada, formulário por seções lógicas e responsividade para telas pequenas.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Faixa de apresentação na área de Objetos',
        descricao:
          'Nova faixa superior destacando a identidade SEAC · COAPAC (sala D3), a sessão ativa do usuário e os indicadores de objetos aguardando dono e devolvidos.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Formulário em 4 blocos lógicos e vitrine de acesso ampliada',
        descricao:
          'Reorganização do cadastro em Identificação, Características, Localização e data e Registro e situação, além de 4 pilares visuais na tela de acesso.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Hierarquia semântica, transições suaves e ajustes no celular',
        descricao:
          'Padronização de títulos principais em todas as rotas, transições discretas entre seções respeitando redução de movimento e quebra segura de e-mails extensos no mobile.',
      },
    ],
  },
  {
    versao: '2.4.0',
    data: '2026-12-05',
    titulo: 'Exportação em PDF, PNG, JPG, JSON e HTML + ajuste no e-mail da SEAC',
    resumo:
      'O menu de exportação foi ampliado com relatórios visuais e documentos prontos para impressão e envio, além da correção do e-mail oficial da SEAC.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Novo menu Exportar com 7 formatos',
        descricao:
          'Agora é possível baixar a listagem filtrada em PDF (.pdf), Imagem PNG (.png), Imagem JPG (.jpg), Excel (.xlsx), CSV (.csv), Backup JSON (.json) e Página Web (.html).',
      },
      {
        tipo: 'correcao',
        titulo: 'E-mail oficial da Secretaria Acadêmica (SEAC)',
        descricao:
          'Correção do endereço oficial da SEAC para seac.ch@ifrn.edu.br no rodapé, em Sobre o SIGAP e nos relatórios exportados.',
      },
    ],
  },
  {
    versao: '2.3.0',
    data: '2026-12-05',
    titulo: 'Contatos oficiais da SEAC e da COAPAC atualizados',
    resumo:
      'O SIGAP agora destaca os dois setores de origem do projeto — Secretaria Acadêmica (SEAC) e Coordenação de Apoio Acadêmico (COAPAC) — com seus contatos institucionais oficiais.',
    itens: [
      {
        tipo: 'melhoria',
        titulo: 'Canais oficiais da SEAC e da COAPAC no rodapé e em Sobre o SIGAP',
        descricao:
          'Inclusão dos contatos oficiais da Secretaria Acadêmica (seac.ch@ifrn.edu.br · 4005-0960 / 0962 / 0963) e da Coordenação de Apoio Acadêmico (coapac.ch@ifrn.edu.br · 4005-0982).',
      },
      {
        tipo: 'melhoria',
        titulo: 'Identificação conjunta SEAC · COAPAC nas telas do sistema',
        descricao:
          'Atualização das referências institucionais no cabeçalho, menu lateral, apresentação de entrada, cadastro e tutorial.',
      },
    ],
  },
  {
    versao: '2.2.0',
    data: '2026-12-05',
    titulo: 'Cabeçalho visual institucional e nova marca tecnológica do SIGAP',
    resumo:
      'O SIGAP ganhou um cabeçalho superior puramente visual reunindo a marca do IFRN e um novo logotipo tecnológico do SIGAP, mantendo toda a navegação no painel lateral.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Cabeçalho institucional sem opções de navegação',
        descricao:
          'Faixa superior dedicada à representação visual do IFRN Campus Natal – Centro Histórico e do SIGAP, preservando o menu lateral recolhível como único ponto de navegação.',
      },
      {
        tipo: 'novo',
        titulo: 'Novo logotipo tecnológico do SIGAP',
        descricao:
          'Símbolo inédito em formato de etiqueta óptica inteligente com retículas de escaneamento, farol de achado em vermelho IFRN, trilha em "S" e selo esmeralda de devolução segura.',
      },
    ],
  },
  {
    versao: '2.1.0',
    data: '2026-12-05',
    titulo: 'Menu lateral vertical e redesign Green Tech Institucional',
    resumo:
      'O SIGAP passou a contar com um painel lateral recolhível no lugar do cabeçalho superior e recebeu uma renovação visual completa em todas as telas e no tema escuro.',
    itens: [
      {
        tipo: 'novo',
        titulo: 'Painel lateral com navegação vertical',
        descricao:
          'O cabeçalho superior foi removido e substituído por um painel na lateral esquerda. Ao clicar em Menu, as opções de navegação, novidades, tutorial, alternância de tema e saída abrem na vertical, com gaveta adaptada para celulares.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Visual Green Tech Institucional e tema escuro refinado',
        descricao:
          'Nova linguagem visual institucional com gradientes em verde-floresta e esmeralda, tipografia moderna, microinterações discretas e contraste aprimorado para uso em modo claro ou escuro.',
      },
      {
        tipo: 'novo',
        titulo: 'Ampliação de fotos e formulário organizado por seções',
        descricao:
          'As fotografias dos objetos podem ser ampliadas diretamente pelos cartões, os indicadores de aguardando dono e devolvidos ficam em destaque no catálogo e o cadastro ganhou seções numeradas.',
      },
      {
        tipo: 'melhoria',
        titulo: 'Painel administrativo, Minha conta e Sobre o SIGAP aprimorados',
        descricao:
          'O gerenciamento da equipe ganhou cartões de resumo, busca e filtro por perfil, tabelas responsivas e modais de confirmação; Minha conta ganhou controles de visibilidade de senha e Sobre o SIGAP recebeu fluxo visual e ilustração 3D.',
      },
    ],
  },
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
