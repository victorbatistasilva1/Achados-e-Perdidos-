# Política Permanente e Obrigatória de Atualização de Versões — SIGAP

Este documento define a política operacional de verificação de releases para toda e qualquer manutenção ou evolução no **SIGAP — Sistema de Gestão de Achados & Perdidos do IFRN Campus Natal – Centro Histórico**, em conjunto com as diretrizes permanentes de `CHANGELOG_RULES.md`.

## 1. Regra Final Inegociável

**Nenhuma alteração, melhoria, correção ou nova funcionalidade poderá ser considerada concluída sem a atualização do histórico de novidades da versão (`src/config/atualizacoes.ts`), do registro em `CHANGELOG.md`, do número de versão em `package.json` e da seção de novidades exibida aos usuários, conforme `CHANGELOG_RULES.md`.**

A atualização do histórico faz parte da própria implementação — não é uma etapa opcional, não é uma tarefa para depois e não deve depender da memória do desenvolvedor.

Esta obrigação aplica-se integralmente a:

- Novas funcionalidades
- Melhorias visuais e de identidade visual
- Alterações de responsividade
- Correções de bugs
- Melhorias de acessibilidade
- Otimizações de desempenho
- Correções de segurança e privacidade
- Alterações no Painel Administrativo
- Melhorias no gerador de posts do Instagram
- Modificações em formulários, cadastros e fluxos de utilização
- Atualizações de infraestrutura ou dependências com reflexo no sistema

## 2. Informações Obrigatórias de Cada Registro

Cada versão registrada em `HISTORICO_ATUALIZACOES` e `CHANGELOG.md` deve apresentar:

- **Número da versão**: numeração semântica (`MAJOR.MINOR.PATCH`) única, em ordem cronológica decrescente (versão mais recente no índice `0`), sincronizada com `"version"` em `package.json` e `VERSAO_ATUAL_SIGAP`.
- **Data da atualização**: formato ISO `AAAA-MM-DD`.
- **Nome ou título da atualização**: claro, objetivo e institucional.
- **Descrição objetiva das mudanças realizadas e benefícios práticos para os usuários**: linguagem clara, institucional e compreensível, evitando jargões excessivamente técnicos no resumo principal (detalhes técnicos complementares vão em `detalhesTecnicos`).
- **Categoria de cada alteração**:
  - `novo` — **NOVO**: novas funcionalidades
  - `melhoria` — **MELHORIA**: melhorias implementadas
  - `correcao` — **CORREÇÃO**: correções de bugs e ajustes
  - `seguranca` — **SEGURANÇA**: segurança, autenticação, permissões e privacidade (LGPD)
  - `acessibilidade` — **ACESSIBILIDADE**: melhorias de uso inclusivo, teclado, contraste e leitura
  - `desempenho` — **DESEMPENHO**: otimizações de velocidade, carregamento e eficiência

## 3. Controle de Versões e Preservação do Histórico

O histórico de versões é um registro permanente da evolução do SIGAP.

- Respeitar o Versionamento Semântico (`MAJOR` para mudanças amplas/estruturais, `MINOR` para novas funcionalidades e melhorias relevantes, `PATCH` para correções e ajustes pontuais).
- Nunca apagar atualizações anteriores.
- Nunca substituir todo o histórico por apenas a versão mais recente.
- Não sobrescrever nem duplicar versões já publicadas.
- Registrar cada atualização na posição cronológica correta (mais recente no topo).
- Não publicar nem inventar funcionalidades ou correções ainda não concluídas.
- Manter a versão exibida no aplicativo (`VERSAO_ATUAL_SIGAP`, Menu Lateral, Rodapé, Sobre o SIGAP e Tela de Novidades) sincronizada com o histórico.
- Preservar a identidade visual e a organização da página e do modal de novidades (`TelaAtualizacoes.tsx` e `SobreSigap.tsx`).

## 4. Integração Obrigatória com o Fluxo de Desenvolvimento

Antes de considerar qualquer tarefa concluída:

1. Identificar todas as alterações efetivamente realizadas.
2. Classificar cada alteração na categoria oficial correspondente.
3. Atualizar o número da versão (`package.json`), quando aplicável (ou atualizar a entrega da versão em curso antes da publicação).
4. Registrar as novidades no histórico (`src/config/atualizacoes.ts` e `CHANGELOG.md`).
5. Verificar a sincronização na seção de novidades exibida aos usuários (`TelaAtualizacoes.tsx` e `SobreSigap.tsx`).
6. Executar verificações automatizadas (`npm run verificar:release`, `npm run lint`, suíte de testes incluindo `src/config/atualizacoes.test.ts`, e `npm run build`) confirmando que as informações estão corretas e a interface continua íntegra.

## 5. Validação Final Obrigatória

Ao finalizar qualquer implementação, verificar todos os itens abaixo:

- [ ] As novidades foram registradas?
- [ ] A versão está correta?
- [ ] A data está correta?
- [ ] As mudanças estão descritas fielmente?
- [ ] O histórico anterior foi preservado?
- [ ] A seção de novidades está atualizada?
- [ ] A apresentação visual continua consistente?
- [ ] `npm run verificar:release`, testes automatizados, `npm run lint` e `npm run build` foram executados sem erros?
