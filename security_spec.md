# Especificação de Segurança Firestore — SIGAP (Alegações & Notificações)

## 1. Invariantes de Dados
1. Toda `alegacao` criada publicamente deve iniciar com `situacao == "pendente"`, sem campos `analisadaPor`, `analisadaEm` ou `motivoRecusa`, e com `criadoEm == request.time`.
2. Nenhum documento em `alegacoes`, `alegacoes_locks` ou `alegacoes_slots` pode ser lido (get/list) por usuários anônimos ou não administradores, preservando nome, matrícula e prova de posse dos alunos.
3. Uma mesma `matricula` nunca pode criar duas alegações para o mesmo `itemId` (garantido atomicamente por `/alegacoes_locks/{itemId}_{matricula}`).
4. Uma mesma `matricula` pode enviar no máximo 3 alegações por hora UTC (garantido atomicamente por `/alegacoes_slots/{matricula}_{hourKey}_{1..3}`).
5. O indicador público `/itens_status_alegacao/{itemId}` não contém dados pessoais (apenas `itemId`, `temAlegacaoPendente`, `ultimaAlegacaoId`, `atualizadoEm`) e só pode ser marcado como `temAlegacaoPendente == true` por não-admins quando acompanhado no mesmo lote por uma nova `alegacao` válida para aquele `itemId`.
6. Somente administradores autenticados com e-mail verificado (Administrador Geral `ericksantana.profissional@gmail.com` ou UID ativo em `/admins/{uid}`) podem ler, aprovar, recusar, encerrar ou excluir alegações.

## 2. Payloads "Dirty Dozen" (Devem falhar com PERMISSION_DENIED)
1. **Leitura anônima de PII**: `getDocs(collection(db, 'alegacoes'))` sem autenticação admin.
2. **Alegação já pré-aprovada na criação**: `situacao: "aprovada"` enviado por aluno anônimo no `create`.
3. **Campo fantasma (Shadow field)**: inclusão de `isVerified: true` ou `analisadaPor: "fake"` no payload de criação.
4. **Matrícula inválida**: `matricula: "ABC123"` ou `"123"` (menos de 5 dígitos) ou `"1234567890123456"` (>15 dígitos).
5. **Prova curta demais ou gigante (Denial of Wallet)**: `prova: "meu"` (<10 chars) ou string de 5.000 caracteres (>300 chars).
6. **ID venenoso**: `alegacaoId` com `/` ou 500 caracteres ou diferente de `incoming().id`.
7. **Timestamp forjado no cliente**: `criadoEm: "2020-01-01T00:00:00Z"` diferente de `request.time`.
8. **Duplicidade matrícula + itemId**: segunda criação de `alegacao` sem trava inédita `/alegacoes_locks/{itemId}_{matricula}`.
9. **Bypass de cota horária (>3/hora)**: quarta tentativa na mesma hora UTC quando slots 1, 2 e 3 já existem.
10. **Falsificação de status público**: gravar `/itens_status_alegacao/{itemId}` com `temAlegacaoPendente: true` sem criar `alegacao` vinculada no mesmo lote.
11. **Atualização direta por aluno / usuário comum**: `updateDoc` em `alegacoes/{id}` sem privilégio `isAdmin()`.
12. **E-mail não verificado tentando acessar como admin**: `request.auth.token.email == 'ericksantana.profissional@gmail.com'` com `email_verified == false`.
