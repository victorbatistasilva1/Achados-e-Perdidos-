# Especificação de Segurança Firestore — SIGAP (Alegações & Notificações)

## 1. Invariantes de Dados
1. Toda `alegacao` criada publicamente deve informar `tipo` válido (`"Aluno"`, `"Servidor"`, `"Terceirizado"` ou `"Público externo"`), iniciar com `situacao == "pendente"`, sem campos `analisadaPor`, `analisadaEm` ou `motivoRecusa`, e com `criadoEm == request.time`.
2. Campos condicionais por vínculo são estritamente isolados: `"Aluno"` exige `matricula` (5–15 dígitos) e proíbe `cpf`/`contato`; `"Público externo"` exige `cpf` formatado e `contato` (5–160 chars) e proíbe `matricula`; `"Servidor"` e `"Terceirizado"` proíbem `matricula`, `cpf` e `contato`.
3. Nenhum documento em `alegacoes`, `alegacoes_locks` ou `alegacoes_slots` pode ser lido (get/list) por usuários anônimos ou não administradores, preservando nome, vínculo, matrícula, CPF, contato e prova de posse dos solicitantes.
4. Um mesmo solicitante (`chaveSolicitante`) nunca pode criar duas alegações para o mesmo `itemId` (garantido atomicamente por `/alegacoes_locks/{itemId}_{chaveSolicitante}`).
5. Um mesmo solicitante pode enviar no máximo 3 alegações por hora UTC (garantido atomicamente por `/alegacoes_slots/{chaveSolicitante}_{hourKey}_{1..3}`).
6. O indicador público `/itens_status_alegacao/{itemId}` não contém dados pessoais (apenas `itemId`, `temAlegacaoPendente`, `ultimaAlegacaoId`, `atualizadoEm`) e só pode ser marcado como `temAlegacaoPendente == true` por não-admins quando acompanhado no mesmo lote por uma nova `alegacao` válida para aquele `itemId`.
7. Somente administradores autenticados com e-mail verificado (Administrador Geral `ericksantana.profissional@gmail.com` ou UID ativo em `/admins/{uid}`) podem ler, aprovar, recusar, encerrar ou excluir alegações.

## 2. Payloads "Dirty Dozen" (Devem falhar com PERMISSION_DENIED)
1. **Leitura anônima de PII**: `getDocs(collection(db, 'alegacoes'))` sem autenticação admin.
2. **Alegação já pré-aprovada na criação**: `situacao: "aprovada"` enviado por solicitante anônimo no `create`.
3. **Campo fantasma (Shadow field)**: inclusão de `isVerified: true` ou `analisadaPor: "fake"` no payload de criação.
4. **Vínculo inválido ou campos trocados**: `tipo: "Visitante"`, ou `tipo: "Aluno"` com `cpf`, ou `tipo: "Público externo"` sem `cpf`/`contato`.
5. **Matrícula/CPF inválidos**: `matricula: "ABC123"` (<5 ou >15 dígitos) ou `cpf: "123"` fora do formato `000.000.000-00`.
6. **Prova curta demais ou gigante (Denial of Wallet)**: `prova: "meu"` (<10 chars) ou string de 5.000 caracteres (>300 chars).
7. **ID venenoso**: `alegacaoId` com `/` ou 500 caracteres ou diferente de `incoming().id`.
8. **Timestamp forjado no cliente**: `criadoEm: "2020-01-01T00:00:00Z"` diferente de `request.time`.
9. **Duplicidade chaveSolicitante + itemId**: segunda criação de `alegacao` sem trava inédita `/alegacoes_locks/{itemId}_{chaveSolicitante}`.
10. **Bypass de cota horária (>3/hora)**: quarta tentativa na mesma hora UTC quando slots 1, 2 e 3 já existem.
11. **Falsificação de status público**: gravar `/itens_status_alegacao/{itemId}` com `temAlegacaoPendente: true` sem criar `alegacao` vinculada no mesmo lote.
12. **Atualização direta por usuário comum / e-mail não verificado**: `updateDoc` em `alegacoes/{id}` sem privilégio `isAdmin()` ou com `email_verified == false`.
