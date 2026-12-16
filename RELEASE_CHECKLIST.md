# Política Permanente de Versões e Novidades — SIGAP

Este documento define a regra permanente e obrigatória para toda e qualquer alteração no **SIGAP — Sistema de Gestão de Achados & Perdidos do IFRN Campus Natal – Centro Histórico**.

## 1. Regra Inegociável

Nenhuma alteração no sistema pode ser considerada concluída sem a atualização correspondente do histórico de novidades (`src/config/atualizacoes.ts`), da documentação de changelog (`CHANGELOG.md`) e do controle de versão (`package.json`).

A regra aplica-se sem exceções a:

- Novas funcionalidades
- Melhorias visuais, de interface e identidade visual
- Ajustes de responsividade
- Correções de bugs
- Melhorias de acessibilidade e desempenho
- Correções de segurança, permissões e autenticação
- Alterações em formulários, fluxos administrativos e exportações
- Atualizações de bibliotecas e dependências

## 2. Fluxo Obrigatório de Implementação e Release

1. **Planejamento**: identificar escopo e impacto para os usuários e administradores.
2. **Implementação**: desenvolver a alteração preservando regras de segurança e acessibilidade.
3. **Testes e validação**: executar tipagem (`npm run lint`), suíte de testes automatizados e validação funcional.
4. **Atualização do histórico de novidades**: adicionar ou atualizar o registro em `src/config/atualizacoes.ts` e `CHANGELOG.md` mantendo integralmente todas as versões anteriores.
5. **Controle de versão SemVer**:
   - `MAJOR` (`X.0.0`): mudanças estruturais amplas ou incompatíveis.
   - `MINOR` (`4.X.0`): novas funcionalidades e melhorias relevantes.
   - `PATCH` (`4.1.X`): correções pontuais e ajustes menores.
   - Manter `"version"` de `package.json` idêntica à `VERSAO_ATUAL_SIGAP`.
6. **Verificação da interface de novidades**: confirmar exibição correta em `TelaAtualizacoes.tsx` e `SobreSigap.tsx`.
7. **Verificação automatizada e build de produção**: executar `npm run verificar:release` e `npm run build` (que bloqueia o build caso o histórico esteja dessincronizado).
8. **Confirmação de conclusão**: somente concluir após aprovação nos testes e no build.

## 3. Estrutura Padronizada de Cada Versão

Cada registro em `HISTORICO_ATUALIZACOES` deve conter:

- `versao`: número SemVer único em ordem decrescente (`mais recente` no índice `0`).
- `data`: data de lançamento no formato `AAAA-MM-DD`.
- `titulo`: título claro da entrega.
- `resumo`: resumo geral compreensível para usuários comuns.
- `itens`: lista classificada nas categorias oficiais:
  - `novo` (Novas funcionalidades)
  - `melhoria` (Melhorias implementadas)
  - `correcao` (Correções realizadas)
  - `seguranca` (Melhorias de segurança e privacidade)
  - `acessibilidade` (Melhorias de acessibilidade)
  - `desempenho` (Melhorias de desempenho)
- `detalhesTecnicos` (opcional): seção complementar para anotações técnicas que não devem sobrecarregar a leitura do usuário comum.

## 4. Proibições Expressas

- Apagar, sobrescrever ou compactar versões anteriores do histórico.
- Registrar funcionalidades inexistentes, incompletas ou não testadas.
- Alterar `"version"` em `package.json` sem atualizar `src/config/atualizacoes.ts` e `CHANGELOG.md`.
- Ignorar falhas de `npm run verificar:release`.

## 5. Checklist Rápido Antes de Finalizar Qualquer Tarefa

- [ ] Todas as alterações efetivas foram classificadas e descritas em linguagem clara.
- [ ] `src/config/atualizacoes.ts` atualizado com preservação integral das versões anteriores.
- [ ] `CHANGELOG.md` atualizado com a mesma versão e categorias.
- [ ] `package.json` `"version"` sincronizada com `VERSAO_ATUAL_SIGAP`.
- [ ] `npm run lint` sem erros.
- [ ] `npm run verificar:release` aprovado.
- [ ] Suíte de testes (`src/config/atualizacoes.test.ts` e demais testes) aprovada.
- [ ] `npm run build` concluído com sucesso.
