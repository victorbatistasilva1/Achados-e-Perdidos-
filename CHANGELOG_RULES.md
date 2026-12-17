# Regras Permanentes de Novidades e Versionamento — SIGAP

Este documento estabelece a regra permanente, obrigatória e inegociável para toda evolução, manutenção ou correção realizada no **SIGAP — Sistema de Gestão de Achados & Perdidos do IFRN Campus Natal – Centro Histórico**.

## Regra Fundamental

**Nenhuma alteração, correção, melhoria ou nova funcionalidade pode ser concluída sem que sua respectiva novidade esteja registrada no histórico persistente de atualizações do SIGAP (`src/config/atualizacoes.ts`), sincronizada com `package.json`, `CHANGELOG.md` e `RELEASE_CHECKLIST.md`.**

Essa obrigação integra o próprio fluxo de desenvolvimento e verificação automatizada (`npm run verificar:release` e `npm run build`) e não deve depender da memória do desenvolvedor nem de lembretes pontuais.

---

## 1. Quando o registro é obrigatório

Deve existir registro correspondente no histórico oficial sempre que houver:

- Novas funcionalidades (ex.: edição segura de objetos, novos fluxos ou módulos)
- Melhorias visuais, editoriais ou de identidade visual
- Ajustes de responsividade e acessibilidade
- Correções de bugs com efeito perceptível ou funcional
- Alterações de segurança, autenticação, autorização, auditoria ou privacidade (LGPD)
- Evoluções no Painel Administrativo, formulários ou gerador de posts do Instagram
- Otimizações de desempenho ou alterações de infraestrutura com reflexo no comportamento do sistema

### Manutenção técnica exclusivamente interna

Quando uma intervenção for **estritamente técnica e interna** (por exemplo: refatoração de código ou ajuste de dependência sem qualquer impacto funcional, visual, de segurança, de desempenho ou de comportamento observável), essa condição deve ser explicitada nos detalhes técnicos do `CHANGELOG.md` ou notas de manutenção, sem inventar ou inflar novidades fictícias para o usuário final.

---

## 2. Onde e como registrar

O registro oficial e persistente reside em **três pontos sincronizados**:

1. **`src/config/atualizacoes.ts`**: fonte oficial consumida pela interface (`TelaAtualizacoes.tsx`, `SobreSigap.tsx`, `MenuLateral.tsx`, `Rodape.tsx` e controle de exibição automática em `App.tsx`).
2. **`package.json`**: campo `"version"` exatamente igual a `VERSAO_ATUAL_SIGAP` e `HISTORICO_ATUALIZACOES[0].versao`.
3. **`CHANGELOG.md`**: espelho em Markdown na raiz do repositório, mantendo cabeçalho `## [VERSÃO] — AAAA-MM-DD`, título, resumo, itens por categoria e detalhes técnicos.

---

## 3. Campos obrigatórios de cada versão

Todo novo registro adicionado ao topo de `HISTORICO_ATUALIZACOES` deve conter:

- **`id`**: identificador único no formato `sigap-MAJOR.MINOR.PATCH` (ex.: `sigap-4.10.0`).
- **`versao`**: Versionamento Semântico (`MAJOR.MINOR.PATCH`) em ordem estritamente decrescente, sem duplicidades.
- **`data`**: data ISO válida (`AAAA-MM-DD`).
- **`titulo`**: título claro, institucional e fiel ao que foi implementado.
- **`resumo`**: descrição objetiva e acessível sobre o que mudou e o benefício prático para a equipe/usuários.
- **`itens`**: lista não vazia de mudanças com `tipo` (`novo`, `melhoria`, `correcao`, `seguranca`, `acessibilidade` ou `desempenho`), `titulo` único na versão e `descricao` fiel ao código implementado.
- **`detalhesTecnicos`** *(recomendado)*: lista objetiva dos módulos, rotas ou componentes realmente modificados.

### Regras de integridade

- **Nunca remover, truncar ou sobrescrever versões anteriores.**
- **Nunca registrar funcionalidades não implementadas ou fictícias.**
- **Sempre inserir a nova versão na posição `0` (topo do array e do `CHANGELOG.md`).**

---

## 4. Portão automatizado de validação (Release Gate)

O comando `npm run verificar:release` (executado automaticamente antes do `npm run build`) valida:

1. Existência e integridade de `CHANGELOG_RULES.md`, `RELEASE_CHECKLIST.md` e `CHANGELOG.md`.
2. Sincronia entre `package.json`, `VERSAO_ATUAL_SIGAP` e `HISTORICO_ATUALIZACOES[0]`.
3. Preservação integral de todas as versões históricas em ordem SemVer decrescente e sem duplicidades de `versao` ou `id`.
4. Completude semântica da versão atual (título, resumo, itens sem duplicidade e presença fiel em `CHANGELOG.md`).
5. Suporte às 6 categorias oficiais na interface (`TelaAtualizacoes.tsx` e `SobreSigap.tsx`).
6. Correlação via Git (`--strict-git`): alterações em `src/` ou `server/` exigem atualização simultânea de `src/config/atualizacoes.ts` e `CHANGELOG.md`.

Antes de encerrar qualquer tarefa, execute obrigatoriamente:

```bash
npm run verificar:release
npx tsx --test src/**/*.test.ts server/*.test.ts
npm run lint
npm run build
```
