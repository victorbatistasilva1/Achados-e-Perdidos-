# Histórico de Versões (Changelog) — SIGAP

Todas as alterações relevantes do **SIGAP — Sistema de Gestão de Achados & Perdidos do IFRN Campus Natal – Centro Histórico** são documentadas neste arquivo e sincronizadas com `src/config/atualizacoes.ts` e `package.json`.

Este projeto adota [Versionamento Semântico](https://semver.org/lang/pt-BR/) (`MAJOR.MINOR.PATCH`) e segue as diretrizes permanentes descritas em `CHANGELOG_RULES.md` e `RELEASE_CHECKLIST.md`.

---

## [4.10.0] — 2026-12-17

**Edição Segura de Objetos Cadastrados e Governança Permanente de Novidades**

Implementação da edição administrativa de objetos já registrados no acervo do SIGAP com confirmação obrigatória da senha pessoal a cada alteração, trilha permanente de modificações por objeto, sincronização imediata com o SIGAP Studio e fortalecimento das regras permanentes de registro de novidades.

### Novidades
- **Edição segura de objetos cadastrados**: Usuários autorizados passam a contar com a ação `Editar` (ícone de lápis) para atualizar nome, descrição, local encontrado, sala, turno, data do achado (conforme permissões), dados de quem encontrou e fotografia diretamente no registro existente, preservando o código SIG permanente e refletindo imediatamente no SIGAP Studio.

### Segurança
- **Confirmação obrigatória por senha e histórico permanente de alterações**: Toda edição exige revalidação da senha pessoal no servidor pelo modal `CONFIRMAR ALTERAÇÕES` (sem armazenar senhas em texto puro nem registrar credenciais em logs), bloqueia modificações simultâneas obsoletas e grava um histórico permanente de alterações por objeto com responsável, data, horário e valores anteriores/novos.

### Melhorias
- **Aprimoramento do histórico de atualizações e regras permanentes**: Incorporação do documento permanente `CHANGELOG_RULES.md` e ampliação da validação automatizada de releases para garantir que toda nova funcionalidade, correção ou melhoria seja registrada com consistência e preservação integral das versões anteriores.

### Detalhes técnicos complementares
- `server/app.ts` (`PATCH`/`PUT /api/itens/:id` e `GET /api/itens/:id/historico`), `server/validation.ts`, `server/store.ts`.
- `src/components/ModalEditarObjeto.tsx`, `src/components/EtiquetaObjeto.tsx`, `src/components/PostsInstagramAdmin.tsx`, `src/services/sigapRepo.ts` e `src/App.tsx`.
- `CHANGELOG_RULES.md`, `RELEASE_CHECKLIST.md`, `scripts/verificar-novidades.mjs` e `src/config/atualizacoes.test.ts`.

---

## [4.9.0] — 2026-12-17

**Enquadramento Integral de Fotos, Piso Tipográfico e Limpeza Visual no SIGAP Studio**

Atualização dos 7 templates do SIGAP Studio com remoção de elementos redundantes (`ROCAS · NATAL – RN`, `COAPAC · SEAC · SALA D3` e cruzetas inferiores), emblema ampliado para `64 px`, pisos tipográficos de leitura (`30 px` essenciais e `22 px` secundários) nos formatos prioritários (`4:5`, `1:1` e `9:16`), texto por extenso `documento com foto` e diagramação dedicada para `Aguardando dono` com fotografia inteira sem cortes.

### Melhorias
- **Fotografia inteira (`contain`) e arranjo dedicado no template `Aguardando dono`**: Em `4:5` e `9:16`, a foto passa ao topo do cartão com pelo menos `480 px` de altura e enquadramento `contain` sobre `#F4F6F8`, acompanhada de selo na linha do código e linha única `"Encontrado em:"`. Em `1:1` e `1,91:1` a foto também usa `contain`, e itens sem foto ampliam o título sem caixa vazia.
- **Semáforo âmbar, remoção de `CATALOGADO` e descrição integral sem reticências**: Selo `"Aguardando dono"` e marcador do código passam a usar os tokens âmbar oficiais (`#B45309`), e descrições que não cabem inteiras são omitidas por completo com aviso não bloqueante no estúdio.

### Correções
- **Padronização global nos 7 templates e legibilidade mínima**: Remoção de `ROCAS · NATAL – RN` (em slide único), `COAPAC · SEAC · SALA D3` e das duas cruzetas inferiores, emblema SIGAP com `64 px`, expressão `"documento com foto"` por extenso e pisos tipográficos de `30 px` / `22 px` em `4:5`, `1:1` e `9:16`.

### Detalhes técnicos complementares
- `src/utils/instagramCena.ts`, `src/utils/renderizadorCenaPostCanvas.ts`, `src/utils/instagramArtGenerator.ts`, `src/components/InstagramPostPreview.tsx`, `src/components/PostsInstagramAdmin.tsx` e `src/config/templatesPostsSigap.ts`.

---

## [4.8.0] — 2026-12-17

**Refinamento Final dos Templates do SIGAP Studio — Composição, Hierarquia e Consistência**

Refinamento editorial e estrutural das quatro artes oficiais do SIGAP Studio (Feed Retrato 1080×1350, Quadrado 1080×1080, Stories/Reels 1080×1920 e Paisagem 1080×566), consolidando a hierarquia entre cabeçalho, cartão e rodapé, eliminando repetições institucionais, corrigindo o painel lateral do formato Paisagem, padronizando os cartões de metadados e preservando a descrição do objeto ao lado de fotografias reais.

### Melhorias
- **Hierarquia limpa sem repetições entre cabeçalho, cartão e rodapé**: O cabeçalho exibe a identificação completa do sistema, campus e setor (`COAPAC · SEAC · SALA D3`) em todos os quatro formatos, enquanto o painel interno assume perfil arquitetônico compacto (`ACERVO · SIGAP`) sem repetir logomarca, campus, Sala D3 ou assinatura editorial.
- **Cartão institucional compacto, metadados padronizados e fotos com descrição**: Em Feed, Quadrado e Stories, o painel interno teve a altura reduzida mantendo os arcos circulares e o filete vermelho; os módulos de metadados unificam altura, bordas, tipografia e ícones vetoriais (`MapPin`, `Clock` e `Calendar`) com cores semânticas; e composições com fotografia real preservam a descrição do objeto nos quatro formatos.

### Correções
- **Correção do painel lateral e da margem do rodapé no formato Paisagem**: O rótulo do painel direito no Paisagem foi ajustado para eliminar cortes de texto, mantendo a Rotunda Ferroviária das Rocas subordinada às informações do objeto e garantindo margem direita segura para a assinatura *"Entre Trilhos e Memórias"* e as orientações de retirada.

### Detalhes técnicos complementares
- Refinamento da geometria de cabeçalho, `painelAlternativo`, metadados e rodapé em `src/utils/instagramCena.ts`.
- Renderização vetorial de `MapPin`, `Clock`, `Calendar`, assinatura editorial e arcos proporcionais em `src/utils/renderizadorCenaPostCanvas.ts`.
- Atualização de rótulos em `src/components/InstagramPostPreview.tsx` e `src/components/PostsInstagramAdmin.tsx` e ampliação da suíte de testes automatizados.

---

## [4.7.0] — 2026-12-17

**Identificação Geográfica Institucional e Destaque de Localização nos Quatro Formatos do SIGAP Studio**

Correção completa da apresentação geográfica e da localização dos objetos nos quatro formatos oficiais de publicação (Feed Retrato, Quadrado, Stories/Reels e Paisagem), diferenciando o endereço institucional do IFRN Campus Natal – Centro Histórico (Rocas · Natal – RN) do local exato onde cada item foi encontrado.

### Correções
- **Remoção de coordenadas aproximadas e eliminação de repetições institucionais**: Coordenadas aproximadas foram removidas das artes por não haver fonte geodésica oficial cadastrada no projeto. O cabeçalho e o indicador lateral identificam o campus (`IFRN Campus Natal – Centro Histórico` · `ROCAS · NATAL – RN`), enquanto o painel interno passa a funcionar como assinatura institucional compacta sem repetir informações geográficas.

### Melhorias
- **Campo padronizado "LOCAL ONDE FOI ENCONTRADO" com ícone MapPin**: Todos os quatro formatos exibem com destaque o rótulo padronizado `LOCAL ONDE FOI ENCONTRADO` acompanhado do ícone vetorial Lucide `MapPin` com detalhe gráfico em vermelho institucional e preservação fiel do local cadastrado (ou `Local não informado` quando vazio).
- **Diagramação própria para Feed Retrato, Quadrado, Stories/Reels e Paisagem**: Feed Retrato (4:5), Quadrado (1:1) e Stories/Reels (9:16) adotam grade Bento 1+2 dedicada com leitura ampliada para smartphones no formato vertical, enquanto Paisagem (1,91:1) integra a localização em linha horizontal própria sem comprimir o nome ou a descrição do objeto.

### Detalhes técnicos complementares
- Padronização de `ROTULO_LOCAL_OBJETO_POST` e layout Bento/horizontal por formato em `src/utils/instagramCena.ts`, mantendo compatibilidade com os templates de comunicação.
- Desenho vetorial do Lucide `MapPin` em `src/utils/renderizadorCenaPostCanvas.ts` e fallback neutro `"Local não informado"` em `formatarLocalSeguroPost` e legendas automáticas.
- Testes automatizados ampliados para `Biblioteca`, `Pátio`, `Sala de aula`, `Laboratório`, localizações extensas e campo vazio nos 4 formatos.

---

## [4.6.0] — 2026-12-17

**Reconstrução Editorial e Responsiva dos Quatro Formatos do Estúdio de Posts (4:5, 1:1, 9:16 e 1,91:1)**

Auditoria e reconstrução completa das composições gráficas geradas pelo SIGAP Studio para Instagram em todos os quatro formatos oficiais (Feed Retrato, Quadrado, Stories/Reels e Paisagem), eliminando sobreposições entre fachadas arquitetônicas e textos, garantindo áreas seguras reais, soluções visuais próprias para itens sem fotografia e fidelidade absoluta entre a pré-visualização e os arquivos exportados em JPG e ZIP.

### Correções
- **Faixa arquitetônica dedicada sem colisão com cartões ou rodapés**: As ilustrações históricas do Prédio das Rocas e da Rotunda passaram a ocupar uma faixa patrimonial própria entre o cartão informativo e o rodapé no Feed Retrato, Quadrado e Stories, eliminando completamente sobreposições sobre horários, endereços de retirada e chamadas institucionais.

### Melhorias
- **Composição horizontal autêntica para Paisagem (1080 × 566 px)**: O formato Paisagem agora adota arquitetura horizontal dedicada com coluna informativa à esquerda, painel visual à direita (fotografia em recorte proporcional ou painel patrimonial com a Rotunda das Rocas) e rodapé completo exibindo as instruções de retirada na Sala D3.
- **Tratamento gráfico oficial para objetos sem foto e tipografia Fraunces integrada**: Peças sem fotografia ou protegidas por sigilo LGPD recebem faixa patrimonial ou painel gráfico institucional equilibrado, enquanto a assinatura "Entre Trilhos e Memórias" passa a ser renderizada diretamente com a fonte oficial Fraunces Itálico.
- **Ritmo vertical refinado em Feed Retrato (4:5), Quadrado (1:1) e Stories/Reels (9:16)**: Ancoragem visual equilibrada e respeito rigoroso às áreas seguras superiores, laterais e inferiores de Stories e Reels, assegurando leitura confortável para títulos curtos ou extensos e consistência total nos pacotes individuais e no carrossel semanal.

### Detalhes técnicos complementares
- Grafo de cena único em `src/utils/instagramCena.ts` (v3.0.0) e renderizador Canvas 2D `src/utils/renderizadorCenaPostCanvas.ts` com paridade integral entre prévia e exportação JPG/ZIP.
- Inclusão de `Fraunces` 500 Italic em `FONTES_OBRIGATORIAS_POST_SIGAP` (`src/utils/carregadorAssetsPost.ts`).
- Cobertura de testes automatizados ampliada em `instagramCena.test.ts` e `renderizadorCenaPostCanvas.test.ts` validando não-sobreposição de caixas delimitadoras e composições por formato.

---

## [4.5.0] — 2026-12-17

**Alegação de Propriedade com Vínculos Institucionais Completos e Identificação Unificada**

Aprimoramento do formulário "Este objeto é meu" no acervo público para que estudantes, servidores, trabalhadores terceirizados e público externo informem exatamente o mesmo vínculo e os mesmos campos oficiais de identificação usados na devolução na Sala D3, mantendo validação rigorosa, proteção contra duplicidades e sigilo de dados.

### Novas funcionalidades
- **Seleção de vínculo no fluxo "Este objeto é meu" (Aluno, Servidor, Terceirizado e Público externo)**: Quem solicita a posse de um objeto no acervo público passa a escolher seu vínculo institucional ou condição de público externo, visualizando apenas os campos pertinentes: matrícula numérica para Aluno, CPF com máscara e contato para Público externo e orientação de conferência presencial por documento com foto ou crachá para Servidor e Terceirizado.

### Melhorias
- **Experiência unificada com preservação dos dados ao alternar categorias**: O formulário público reutiliza os mesmos componentes, máscaras e validações da devolução na Sala D3, preservando os valores digitados caso a pessoa alterne entre opções antes de enviar e exibindo alertas acessíveis diretamente em cada campo e no resumo do formulário.
- **Painel de alegações recebidas adaptado para todos os vínculos**: As notificações administrativas exibem o vínculo do solicitante junto aos documentos informados (matrícula, CPF e contato quando aplicável) e preenchem automaticamente os dados corretos do destinatário na devolução após a conferência presencial.

### Segurança e privacidade
- **Prevenção de duplicidades por vínculo, sigilo de dados e aprovação administrativa preservada**: O envio público continua registrando a solicitação como pendente sem devolver o objeto automaticamente, protege CPF, matrícula e contato contra exposição pública ou em confirmações de envio, bloqueia solicitações repetidas por objeto e permite que a equipe confira o vínculo completo ao aprovar ou recusar no painel de notificações.

### Detalhes técnicos complementares
- Componente compartilhado `CamposIdentificacaoDono.tsx` reutilizado por `ModalDevolucao.tsx` e `ModalAlegarObjeto.tsx` com metas de toque de 44 px.
- Validações unificadas em `src/utils/sigapLogic.ts` e `server/validation.ts`, migração segura de `sigap_alegacoes` em `server/store.ts` e regras Firestore sincronizadas em `firebase-blueprint.json` e `firestore.rules`.
- Cobertura automatizada ampliada em `src/utils/sigapLogic.test.ts` e `server/app.security.test.ts` para todos os vínculos, máscaras, deduplicação e aprovação.

---

## [4.4.0] — 2026-12-17

**Central de Downloads da Marca com Pré-visualização Fiel, Proporções Reais e Responsividade Refinada**

Revisão completa da Central de Downloads do Manual de Identidade Visual do SIGAP para eliminar duplicação visual no perfil do Instagram, garantir proporções autênticas em todas as sete composições, oferecer guia circular opcional de 80% e assegurar fidelidade total entre a prévia em tela e os arquivos exportados em qualquer dispositivo.

### Correções
- **Pré-visualização única no Perfil Instagram sem duplicação do símbolo**: Ao selecionar Perfil Instagram (1080 × 1080), a prancheta exibe apenas uma composição principal quadrada e centralizada, eliminando a representação dupla anterior para facilitar a conferência visual direta antes do download.
- **Proporções reais e enquadramento fiel para todas as 7 composições da marca**: As versões Horizontal completa e Horizontal digital preservam formato horizontal, a versão Vertical passa a apresentar formato vertical autêntico (256 × 292) e as versões Símbolo isolado, Ícone de aplicativo, Perfil Instagram (1080 × 1080) e Simplificada (micro) exibem prancheta quadrada 1:1 sem distorções.

### Melhorias
- **Guia circular opcional (80%) exclusivo para prévia e fidelidade integral nos downloads**: Novo botão para ativar ou ocultar o guia circular de área segura (Ø 864 px) diretamente na pré-visualização da variante Perfil Instagram, mantendo todos os arquivos exportados (SVG, PNG, JPG, WebP, PDF, EPS e AI) livres de linhas tracejadas e idênticos à prévia em posição, escala e cor de fundo.
- **Controles organizados e leitura confortável em celulares, tablets e computadores**: Em telas menores, os botões de seleção passam a se alinhar em coluna acima da pré-visualização, evitando cortes na prancheta, apertos no layout ou rolagem lateral indesejada.

### Detalhes técnicos complementares
- Fonte única geométrica e cromática compartilhada por `obterPreviaEstudioLogo` em `exportLogoSigap.ts` e `PranchaMarcaSigap.tsx`, alinhada a `scripts/gerar-pdf-identidade-visual.ts` e `public/SIGAP-Identidade-Visual-v4.0.0.pdf`.
- Regras responsivas da Central de Downloads refinadas em `src/index.css` para empilhamento em coluna no mobile e proporções específicas por orientação (`.prancha-prancheta-*`).
- Cobertura automatizada ampliada em `src/utils/exportLogoSigap.test.ts` validando 7 composições × 5 variantes cromáticas × 3 fundos em SVG, EPS, PDF e AI.

---

## [4.3.0] — 2026-12-17

**Versão Oficial da Logo para Perfil do Instagram e Política Obrigatória de Atualizações**

Ampliação do Manual de Identidade Visual do SIGAP com a variante oficial para fotografia de perfil do Instagram (1080 × 1080 px, exportável em PNG e SVG) e consolidação da regra permanente que exige o registro atualizado de novidades em toda evolução do sistema.

### Novas funcionalidades
- **Versão oficial da logo do SIGAP para fotografia de perfil do Instagram (logo-instagram)**: Nova variante quadrada (1080 × 1080 px, proporção 1:1) concebida com o emblema oficial do SIGAP centralizado em zona circular segura de 80% e versões cromáticas principal (#102C22) e contraste (#FFFFFF), permitindo baixar PNG 1080 × 1080 px, SVG e pacote completo com nitidez imediata mesmo em miniaturas de avatar.

### Melhorias
- **Manual da Marca e guia em PDF ampliados com seção de perfil digital**: Inclusão do capítulo dedicado a Aplicações Digitais — Perfil do Instagram na aba Sobre o SIGAP e da nova Página 8 (Seção 09) no PDF oficial `SIGAP-Identidade-Visual-v4.0.0.pdf`, oferecendo pré-visualizações em recorte circular (150 px, 64 px, 44 px e 32 px), paleta oficial e orientações práticas de uso.
- **Regra permanente e verificação automática do histórico de novidades**: Reforço no fluxo de desenvolvimento e na validação automática de lançamento para garantir que toda nova funcionalidade, ajuste visual, melhoria de acessibilidade, desempenho, segurança, painel administrativo, gerador de posts ou formulário seja obrigatoriamente registrada e preservada no histórico visível aos usuários.

### Detalhes técnicos complementares
- Variante `logo-instagram` integrada a `src/config/identidadeVisual.ts`, `src/config/marcaSigapVetores.ts`, `LogoSigap.tsx`, `PranchaMarcaSigap.tsx` e `exportLogoSigap.ts` utilizando exclusivamente a geometria vetorial oficial.
- Guia em PDF atualizado por `scripts/gerar-pdf-identidade-visual.ts` com 8 páginas oficiais e cobertura automatizada em `identidadeVisual.test.ts` e `exportLogoSigap.test.ts`.
- Controles de conformidade ampliados em `RELEASE_CHECKLIST.md`, `scripts/verificar-novidades.mjs` e `src/config/atualizacoes.test.ts`.

---

## [4.2.0] — 2026-12-15

**Identidade Gráfica Institucional dos Posts do SIGAP — 7 Modelos e Edições Claro/Escuro**

Reformulação visual completa das artes geradas pelo SIGAP Studio com a marca oficial do sistema, assinatura institucional do IFRN Campus Natal – Centro Histórico, traços arquitetônicos do casarão e da Rotunda das Rocas, duas edições cromáticas e uma família integrada de 7 templates para publicações no Instagram.

### Novas funcionalidades
- **Família editorial completa com 7 templates institucionais no SIGAP Studio**: Além de Objetos aguardando dono, o estúdio passa a gerar artes padronizadas para Objeto devolvido, Novos objetos cadastrados (quadro de lote), Avisos e comunicados, Informações sobre retirada, Campanhas de conscientização e Orientações de utilização do SIGAP.
- **Marca oficial do SIGAP e grafismos arquitetônicos e ferroviários exclusivos**: As artes incorporam o emblema oficial do SIGAP sem distorções, assinatura do IFRN Campus Natal – Centro Histórico, silhuetas lineares da fachada histórica e da Rotunda das Rocas, malha técnica sutil e divisor ferroviário com coordenadas do campus.

### Melhorias
- **Edições em fundo escuro (#102C22) e fundo claro (#F4F6F8) com maior presença institucional**: Seletor direto no estúdio para alternar entre a edição verde profunda e a edição clara de alto contraste, com filete tricolor institucional, células modulares de dados e destaque estrutural em vermelho institucional (#C52B40) e verde de ação (#2E8B3C).

### Segurança e Privacidade (LGPD)
- **Prestação de contas de objetos devolvidos e textos automáticos com sigilo LGPD**: O modelo de objeto devolvido omite nome, matrícula, CPF e contato do titular na arte e nas legendas sugeridas, preservando a privacidade em publicações públicas.

### Detalhes técnicos complementares
- Componentes SVG modulares em `GrafismosPostSigap.tsx` compartilhando geometria oficial de `marcaSigapVetores.ts` e `FachadasCampus.tsx` com o exportador Canvas 2D de `instagramArtGenerator.ts`.
- Configuração centralizada dos 7 templates e modelos editáveis de comunicados em `src/config/templatesPostsSigap.ts`.
- Mantido enquadramento progressivo (`fit-to-box`), exportação JPEG 92% e pacotes ZIP em todos os formatos oficiais.

---

## [4.1.1] — 2026-12-15

**Enquadramento Global e Responsividade Completa em Todas as Telas**

Auditoria e correção definitiva de enquadramento, grades fluidas, modais, cabeçalho e fluxo mobile em todas as páginas do SIGAP — de smartphones compactos (320 px) a monitores ultrawide, em modo retrato ou paisagem.

### Correções
- **Eliminação de estouros horizontais em grades, cartões e telas menores**: Ajuste das larguras mínimas de colunas em todo o sistema para respeitar limites estreitos a partir de 320 px, evitando transbordamento lateral no painel principal, na vitrine de acesso, no rodapé, nas páginas Sobre/Manuais e nos cartões de objetos.
- **Prévia do Instagram Studio e controles mobile sem corte de conteúdo**: Escala inicial dinâmica na pré-visualização das artes para evitar estouro ao abrir em telas estreitas, quebra limpa de etapas e abas de publicação no celular e ajuste dos botões de ação no histórico e na tabela de usuários.

### Melhorias
- **Correção de cascata entre contêineres e escalas de desktop e ultrawide**: Reordenação das regras de responsividade para que painéis com menu lateral recolhido ou aberto, tela de login e grades de busca aproveitem melhor o espaço em notebooks, desktops e monitores ultrawide sem cortes ou lacunas.

### Acessibilidade
- **Modais adaptados para modo paisagem, barras do aparelho e toque seguro**: Suporte às áreas seguras (`safe-area`) em celulares com entalhe, redução inteligente de altura em janelas e visualização de fotos em telas baixas (modo paisagem) e quebra segura de rótulos e botões sem sobreposição.

### Detalhes técnicos complementares
- Faixas de grade em `src/index.css` protegidas com `min(..., 100%)` e regras de cascata reordenadas antes das container queries de `@container palco`.
- Escala inicial responsiva de `InstagramPostPreview` alinhada ao espaço útil do container em larguras a partir de 320 px.
- Cobertura específica para telas baixas em paisagem (`@media (max-height: 620px)`), smartphones compactos (`320 px` a `430 px`) e ultrawide (`>= 1680 px`).

---

## [4.1.0] — 2026-12-15

**SIGAP Studio (Posts do Instagram) e Controle Permanente de Versões**

Nova central de criação de materiais para o Instagram institucional no painel administrativo, com melhorias de proteção de dados (LGPD), acessibilidade e validação automática do histórico de novidades a cada nova versão.

### Novas funcionalidades
- **SIGAP Studio — Central de Posts para o Instagram**: Nova área no painel administrativo para selecionar objetos aguardando dono, escolher entre os 4 formatos oficiais (Feed 4:5, Quadrado 1:1, Story/Reels 9:16 com margens de segurança e Paisagem 1,91:1), editar textos e baixar artes em JPG (92%) ou pacote completo ZIP para publicação manual.
- **Fluxo guiado em 3 etapas, prévia ampliada e resumo semanal**: Interface organizada em etapas numeradas (Selecionar objeto, Personalizar arte e Preparar publicação), cartões visuais de formato, abas de legenda, hashtags, Stories e texto alternativo com contador de caracteres, botão para ampliar prévia, alerta de reuso em menos de 7 dias e modo carrossel semanal para itens há mais de 60 dias.

### Correções
- **Enquadramento automático e proteção contra cortes nas artes**: Reestruturação do layout interno das artes com ajuste progressivo do título e dos espaçamentos em todos os formatos, garantindo que cabeçalho e rodapé nunca fiquem encobertos ou cortados e bloqueando o download quando o texto ultrapassar o limite útil.

### Segurança e Privacidade (LGPD)
- **Proteção reforçada de dados pessoais (LGPD) nas publicações**: Mascaramento automático de documentos pessoais, remoção de dados sensíveis nas legendas geradas e confirmação obrigatória antes do download quando houver fotografia anexada ao objeto.

### Acessibilidade
- **Abas acessíveis, prévia ampliada com foco gerenciado e contraste ajustado**: Painel de textos com navegação por abas acessível, janela de prévia ampliada com captura de foco e fechamento por teclado (Esc), áreas de toque ampliadas no celular e contraste preservado nos modos claro e escuro.

### Melhorias
- **Histórico de novidades padronizado com verificação automática**: Inclusão das categorias de Segurança, Acessibilidade e Desempenho nas novidades da versão, detalhes técnicos complementares opcionais e verificação automática de consistência antes de cada build de produção.

### Detalhes técnicos complementares
- Estúdio de publicações implementado em `PostsInstagramAdmin` e `InstagramPostPreview` com exportação local em JPEG (qualidade 92%) e pacotes ZIP via JSZip.
- Grade responsiva controlada por container queries (`@container igstudio`) com reorganização automática para desktop (3 colunas), tablet (2 colunas) e celular.
- Validação automática de versão e integridade do histórico executada por `scripts/verificar-novidades.mjs` antes de cada build e na suíte de testes.

---

## [4.0.0] — 2026-12-13

**Evolução da Identidade Visual v4.0 — Entre Trilhos e Memórias**

- **[Novo]** Tipografia editorial e superfícies em papel arquitetônico.
- **[Novo]** Grafismos de planta técnica ferroviária e horizonte no rodapé.
- **[Melhoria]** Fichas catalográficas refinadas sem cápsulas genéricas.
- **[Novo]** Redesenho geométrico do símbolo oficial do SIGAP.

## [3.17.0] — 2026-12-13

**Ícone Oficial na Tela Inicial e Instalação como Aplicativo (PWA)**

- **[Novo]** Novo ícone oficial do SIGAP para atalhos em Android, iPhone e iPad.
- **[Novo]** Botão de instalação direta e guia rápido para Safari (iOS).

## [3.16.0] — 2026-12-13

**Notificações Automáticas de Alegações Diretamente no Login do SIGAP**

- **[Correção]** Acesso automático às alegações para Administrador Geral e Administrador.
- **[Melhoria]** Sincronização direta entre o acervo público (`/acervo`) e o painel administrativo.

## [3.15.0] — 2026-12-13

**Unidade Visual do Acervo Público (`/acervo`) com o Design System SIGAP**

- **[Melhoria]** Cabeçalho institucional, faixa hero e paleta oficial do SIGAP em `/acervo`.
- **[Melhoria]** Tipografia Manrope/Inter/JetBrains Mono, grade de etiquetas e animações nativas.

## [3.14.0] — 2026-12-13

**Acervo Público para Estudantes (`/acervo`) e Notificações em Tempo Real**

- **[Novo]** Página pública do estudante (`/acervo`) sem necessidade de login.
- **[Novo]** Janela acessível "Este objeto é meu" com proteção contra spam.
- **[Novo]** Sino administrativo em tempo real e alerta de objetos com mais de 60 dias.

## [3.13.0] — 2026-12-08

**Exclusão de Objetos com Senha e Fotos nas Exportações**

- **[Novo]** Exclusão de objetos do acervo protegida por senha.
- **[Novo]** Fotos incluídas em todos os arquivos exportados.

## [3.12.0] — 2026-12-07

**Refinamento Visual Avançado — Entre Trilhos e Memórias**

- **[Melhoria]** Design System semântico e cartões de objetos mais espaçosos.
- **[Melhoria]** Barra de filtros, formulário, Painel Administrativo e Minha conta.
- **[Novo]** Manual da Marca ampliado, Sobre o SIGAP e modais com pré-visualização.

## [3.11.0] — 2026-12-07

**Personalização de Nome e Função + Infraestrutura em Nuvem**

- **[Novo]** Edição de nome de exibição e função em Minha conta.
- **[Correção]** Identificação correta da sessão do Administrador Geral.
- **[Melhoria]** Compatibilidade serverless com banco PostgreSQL e proteção distribuída.

## [3.10.0] — 2026-12-06

**Otimização de Desempenho, Carregamento e Economia de Memória**

- **[Melhoria]** Carregamento inicial muito mais leve e módulos sob demanda.
- **[Melhoria]** Fim das recargas repetidas e compressão automática da API.
- **[Melhoria]** Renderização otimizada, pré-visualização leve de fotos e Web Vitals.

## [3.9.0] — 2026-12-06

**Auditoria Funcional (QA): Confiabilidade, Rede e Proteção contra Duplo Envio**

- **[Melhoria]** Bloqueio contra cliques repetidos e tempo limite de conexão.
- **[Correção]** Recuperação automática de sessão expirada, erro de foto e recarga de listas.
- **[Correção]** Validação de datas reais de calendário e visibilidade correta no Painel Admin.

## [3.8.0] — 2026-12-06

**Acesso por Perfil (E-mail, Matrícula e CPF) e Reforço de Segurança**

- **[Novo]** Login exclusivo por perfil: e-mail, matrícula de servidor e CPF.
- **[Melhoria]** Painel Administrativo e Minha Conta adaptados ao novo identificador.
- **[Correção]** Proteção reforçada de sessões, exportações e recuperação de acesso.

## [3.7.0] — 2026-12-06

**Refinamento Visual, Mobile-First Real e Sobre o SIGAP Editorial**

- **[Melhoria]** Experiência mobile-first em 360px, 390px, 430px e tablets.
- **[Melhoria]** Tipografia Manrope + Inter, contraste e camadas corrigidas.
- **[Novo]** Página Sobre o SIGAP com navegação interna e histórico de versões.
- **[Correção]** Proteção de matrícula, CPF e contato nos cartões conforme o perfil.

## [3.6.0] — 2026-12-06

**Registro Automático Vinculado ao Usuário Autenticado**

- **[Correção]** Vínculo automático e imutável com o usuário logado.
- **[Melhoria]** Transparência no formulário de registro.

## [3.5.0] — 2026-12-06

**Manual Completo da Marca SIGAP e Interface Desktop Mais Limpa**

- **[Novo]** Manual da Marca SIGAP e Identidade Visual em Sobre o SIGAP.
- **[Melhoria]** Limpeza das marcas d’água e redução de ruído visual no desktop.

## [3.4.0] — 2026-12-05

**Enquadramento Responsivo e Posicionamento Preciso da Interface**

- **[Correção]** Menus flutuantes e popovers sempre dentro da área visível.
- **[Melhoria]** Adaptação real ao espaço útil com menu lateral expandido.
- **[Correção]** Ajustes de enquadramento em telas menores e paisagem curta.

## [3.3.0] — 2026-12-05

**Downloads da Logomarca Oficial em SVG, PDF, EPS, AI, PNG, JPG, WebP e ZIP**

- **[Novo]** Download direto nas 8 versões normativas da prancha.
- **[Novo]** Central interativa de variantes e Kit Completo da Marca (.zip).

## [3.2.0] — 2026-12-05

**Protagonismo Arquitetônico — Fachadas e Conceito em Destaque**

- **[Novo]** Prancha panorâmica das fachadas oficiais em Sobre o SIGAP.
- **[Melhoria]** Faixa principal de Objetos, vitrine de acesso e diorama renovados.
- **[Melhoria]** Horizonte arquitetônico reforçado no cabeçalho, abertura e rodapé.

## [3.1.0] — 2026-12-05

**Nova Logomarca Oficial do SIGAP — Entre Trilhos e Memórias**

- **[Novo]** Logomarca vetorial oficial e novo favicon do sistema.
- **[Novo]** Prancha Oficial de Identidade Visual em Sobre o SIGAP.
- **[Melhoria]** Lema operacional e alto contraste em modo claro e escuro.

## [3.0.0] — 2026-12-05

**Entre Trilhos e Memórias — Nova Identidade Visual do SIGAP**

- **[Novo]** Coleção exclusiva de ilustrações patrimoniais e emblema radial da Rotunda.
- **[Melhoria]** Azul Patrimonial complementar, trilha de etapas e acabamentos arquitetônicos.
- **[Novo]** Seção dedicada ao patrimônio e à arquitetura em Sobre o SIGAP.

## [2.9.0] — 2026-12-05

**Identidade arquitetônica do Campus Natal – Centro Histórico**

- **[Novo]** Fachadas oficiais integradas ao cabeçalho e ao rodapé.
- **[Novo]** Composição patrimonial na tela de acesso, entrada e Sobre o SIGAP.
- **[Melhoria]** Arcos nos estados vazios e selo nos relatórios HTML.

## [2.8.0] — 2026-12-05

**Cabeçalho institucional modernizado**

- **[Melhoria]** Filete cromático do IFRN e traço arquitetônico do campus.
- **[Melhoria]** Assinatura SIGAP em placa esmeralda de alto contraste.

## [2.7.0] — 2026-12-05

**Visual inspirado no SUAP, logo interativa e novo rodapé institucional**

- **[Melhoria]** Interface alinhada ao Design System do SUAP (IFRN).
- **[Novo]** Acesso direto ao site do campus pela logo oficial.
- **[Melhoria]** Rodapé institucional redesenhado e sem excesso de blocos.

## [2.6.0] — 2026-12-05

**Identificação por vínculo na devolução de objetos**

- **[Novo]** Opções de vínculo na devolução (Aluno, Servidor, Terceirizado e Público externo).
- **[Melhoria]** Recibo nos cartões e relatórios atualizados.

## [2.5.0] — 2026-12-05

**Reestruturação visual baseada na anatomia de uma Web Page**

- **[Novo]** Faixa de apresentação na área de Objetos.
- **[Melhoria]** Formulário em 4 blocos lógicos e vitrine de acesso ampliada.
- **[Melhoria]** Hierarquia semântica, transições suaves e ajustes no celular.

## [2.4.0] — 2026-12-05

**Exportação em PDF, PNG, JPG, JSON e HTML + ajuste no e-mail da SEAC**

- **[Novo]** Novo menu Exportar com 7 formatos.
- **[Correção]** E-mail oficial da Secretaria Acadêmica (SEAC).

## [2.3.0] — 2026-12-05

**Contatos oficiais da SEAC e da COAPAC atualizados**

- **[Melhoria]** Canais oficiais da SEAC e da COAPAC no rodapé e em Sobre o SIGAP.
- **[Melhoria]** Identificação conjunta SEAC · COAPAC nas telas do sistema.

## [2.2.0] — 2026-12-05

**Cabeçalho visual institucional e nova marca tecnológica do SIGAP**

- **[Novo]** Cabeçalho institucional sem opções de navegação.
- **[Novo]** Novo logotipo tecnológico do SIGAP.

## [2.1.0] — 2026-12-05

**Menu lateral vertical e redesign Green Tech Institucional**

- **[Novo]** Painel lateral com navegação vertical.
- **[Melhoria]** Visual Green Tech Institucional e tema escuro refinado.
- **[Novo]** Ampliação de fotos e formulário organizado por seções.
- **[Melhoria]** Painel administrativo, Minha conta e Sobre o SIGAP aprimorados.

## [2.0.0] — 2026-12-05

**Identidade visual IFRN e aviso automático de atualizações**

- **[Novo]** Aviso automático a cada atualização do site.
- **[Novo]** Identidade visual em verde e vermelho do IFRN.
- **[Melhoria]** Vínculo obrigatório e descrição de "Outro local".
- **[Melhoria]** Tutorial de primeiro acesso e rodapé institucional.

## [1.1.0] — 2026-12-03

**Exportação em Excel, painéis administrativos e tema escuro**

- **[Novo]** Exportação direta em Excel (.xlsx) e CSV.
- **[Melhoria]** Controle de validade para bolsistas.
