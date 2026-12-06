# Security Summary

**Reviewed Files**: 47
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Untrusted Proxy Header in CORS | `server/app.ts` | 185 | `origemPermitida` trusted `X-Forwarded-Host` from any remote client, allowing origin validation spoofing when requests reached the app directly. | High | Fixed | Restricted `X-Forwarded-Host` acceptance exclusively to loopback and private-network proxy sockets (`ehIpProxyLocalOuPrivado`), rejected credentialed/malformed `Origin` URLs, and enforced `https:` origins on HTTPS requests. |
| Unhandled Route Errors & URL Crash | `server/app.ts` | 69 | Async route handlers lacked an Express error wrapper, and `decodeURIComponent(req.params.id)` could throw an uncaught `URIError` on malformed `%` sequences. | High | Fixed | Added `asyncHandler` on all async routes, replaced redundant `decodeURIComponent` with `limparParametroId`, and added a centralized Express error middleware returning sanitized 400/500 JSON responses. |
| Client-Side PII Exposure in Search & Exports | `src/App.tsx` | 439 | `filtrarItens` and report export handlers (`PDF`, `PNG`, `JPG`, `XLSX`, `CSV`, `JSON`, `HTML`) omitted `{ exibirDadosSensiveis: false }` for `bolsista` accounts. | Medium | Fixed | Computed `podeVerDadosSensiveis` from the authenticated role (`superadmin` or `admin`) and enforced it across filtering and all export formats. |
| Permissive Image URL Validation | `server/validation.ts` | 259 | HTTPS `fotoUrl` checks used only a prefix check (`startsWith('https://')`) and silent slicing, allowing embedded credentials, whitespace, or malformed URLs. | Medium | Fixed | Replaced prefix matching with strict `new URL(...)` validation in both `sanitizarFotoUrlServidor` and client-side `sanitizarUrlImagem`, rejecting credentials, whitespace, invalid hostnames, and URLs over 500 characters with explicit errors. |
| Login Timing Enumeration, Per-Account Rate Limit & Audit Input Allowlist | `server/app.ts` | 552 | Unknown-email logins returned without running `scrypt`, login/recovery rate limiting was shared per IP path only, and `/api/auditoria/exportacao` accepted arbitrary `formato` strings. | Medium | Fixed | Added `DUMMY_SCRYPT_HASH` verification when an account does not exist or lacks a password hash, added per-account rate limiting (`limitadorAuthPorConta`), and enforced an explicit `FORMATOS_EXPORTACAO_PERMITIDOS` allowlist. |
| Unbounded Sessions & Silent Weak Env Config | `server/app.ts` | 89 | Repeated logins created unlimited active session tokens per user, and weak/incomplete `SIGAP_SUPERADMIN_*` environment configs were silently ignored in `server/store.ts`. | Medium | Fixed | Capped concurrent active sessions per user at 10 (`registrarSessaoComLimite`, revoking oldest tokens) and aligned `sincronizarSuperAdminDeEnv` with password complexity rules plus explicit startup warnings. |
| Outdated Privilege-Escalation Test | `src/utils/sigapLogic.test.ts` | 98 | An existing unit test still expected `determinarPerfilInicial` to grant `superadmin` based on an email address, causing test suite failures. | Medium | Fixed | Updated the test to assert least-privilege behavior (`bolsista` regardless of email) alongside new `sanitizarUrlImagem` negative tests. |
| Missing Boolean Guard & Self-Lockout Check | `server/app.ts` | 1623 | `PATCH /api/usuarios/:id/ativo` coerced omitted `ativo` values via `Boolean(...)` and allowed admins to deactivate or archive their own accounts. | Low | Fixed | Required explicit `typeof req.body.ativo === 'boolean'`, added plain-object JSON checks (`ehObjetoJson`), and blocked self-deactivation and self-archiving (`alvo.uid === ator.uid`). |
| Inconsistent Password Policy Hint | `src/components/PainelAdmin.tsx` | 789 | Admin user-creation form placeholder still displayed "Mínimo 6 caracteres" while the server enforces 8 characters with letters and numbers. | Low | Fixed | Updated the input placeholder to match the 8-character alphanumeric policy. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Password Storage | `server/crypto.ts` | Uses Node `crypto.scrypt` with random 16-byte salts and `crypto.timingSafeEqual` verification. |
| Session & Reset Tokens | `server/app.ts` | Generates 256-bit/192-bit random hex tokens, stores only SHA-256 digests in the store, compares hashes in constant time, and revokes old sessions on password change/reset. |
| CSRF & Origin Protection | `server/app.ts` | Enforces `X-Requested-With: SIGAP-SPA` on state-changing `/api/*` requests and restricts CORS `Access-Control-Allow-Origin` to validated same-origin, configured `APP_ALLOWED_ORIGIN`, or trusted local proxy hosts. |
| Role-Based Access Control & PII Projection | `server/validation.ts` | Enforces server-side authentication (`exigirAutenticacao`) and admin role checks (`exigirAdmin`), and masks student IDs, CPFs, and external contacts for `bolsista` sessions via `projetarItemParaPerfil`. |
| User Isolation & API Authorization | `server/isolation.test.ts` | Verified across separate accounts (User A, User B, Server Admin, Superadmin, and logged-out callers) on `GET`, `POST`, `PATCH`, `PUT`, and `DELETE`: unauthenticated requests return `401`, non-admins are blocked (`403`) from user lists, audit logs, role elevation, and cross-account edits/deletions, and server-side ownership assignment ignores forged client fields. (Note: this project uses Express + `StoreSigap`, not Supabase/PostgreSQL RLS.) |
| Spreadsheet & HTML Export Injection | `src/utils/exportExcel.ts` | Neutralizes spreadsheet formula prefixes (`=`, `+`, `-`, `@`, tab, CR) in `.xlsx`/`.csv` exports and escapes HTML entities in printable reports (`src/utils/exportRelatorios.ts`). |
| Dependency Security | `package.json` | Audited 286 installed packages via `bun audit` with 0 known vulnerabilities reported. |

---

## PoC Verification

### 1. Untrusted `Origin` and `X-Forwarded-Host` Bypass Prevention

#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Origin / Proxy Header Trust |
| Impact | High |
| Affected File | `server/app.ts:185` |
| Test Scenario | `GET /api/auth/bootstrap-status` sent with untrusted `Origin: https://evil.example`, `Origin: https://usuario:segredo@127.0.0.1`, `Origin: null`, and `Origin: javascript:alert(1)`. |

#### How It Was Fixed
`origemPermitida` now parses the `Origin` header with `new URL(...)`, rejects non-HTTP(S) schemes, rejects embedded credentials (`username`/`password`), enforces HTTPS when `req.protocol === 'https'`, and only evaluates `X-Forwarded-Host` when `ehIpProxyLocalOuPrivado(req.socket?.remoteAddress)` confirms the TCP connection comes from a loopback or private proxy address.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request reaches `/api` middleware at `server/app.ts:305` with untrusted or credentialed `Origin` | Enters origin validation |
| 2 | `origemPermitida(req)` checks `APP_ALLOWED_ORIGIN`, parses `new URL(origin)`, validates protocol/credentials, and checks `Host` or trusted-proxy `X-Forwarded-Host` (`server/app.ts:198-250`) | Returns `false` |
| 3 | Middleware responds immediately at `server/app.ts:310` with HTTP `403` and no `Access-Control-Allow-Origin` header | **Handled Safely** |

#### Conclusion
**Fix Verified** - Automated API integration tests confirm untrusted, null, non-HTTP, and credentialed origins are rejected with HTTP `403` while valid same-host origins succeed.

---

### 2. Malformed URL Parameter Handling & Centralized Error Boundary

#### Summary
| Field | Value |
|---|---|
| Issue Type | Uncaught Route Exception / Error Information Leakage Risk |
| Impact | High |
| Affected File | `server/app.ts:69`, `server/app.ts:1788` |
| Test Scenario | Authenticated requests to `DELETE /api/usuarios/%ZZ` and `POST /api/usuarios/%25ZZ/gerar-link-redefinicao`, plus malformed JSON payload `{json-invalido` to `POST /api/itens`. |

#### How It Was Fixed
Removed manual `decodeURIComponent(req.params.id || '')` calls in favor of `limparParametroId`, wrapped all async route handlers with `asyncHandler`, and registered a centralized Express error middleware at the bottom of `/api`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `%ZZ` or `%25ZZ` in `:id` arrives at `/api/usuarios/:id` (`server/app.ts:1707`) | Enters `asyncHandler` |
| 2 | `limparParametroId(req.params.id)` (`server/app.ts:85`) sanitizes the string without throwing `URIError` | Safe string lookup |
| 3 | Missing target returns `404` JSON; malformed JSON or unexpected errors trigger centralized error handlers (`server/app.ts:294`, `server/app.ts:1788`) returning `400`/`500` without stack traces | **Handled Safely** |

#### Conclusion
**Fix Verified** - Automated tests confirm malformed percent-encoded IDs and broken JSON bodies return clean JSON error responses with zero uncaught exceptions or `URIError` leaks.

---

### 3. Strict Image URL Validation & Client/Server PII Enforcement

#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive URL Validation & Client PII Projection Gap |
| Impact | Medium |
| Affected File | `server/validation.ts:245`, `src/utils/sigapLogic.ts:48`, `src/App.tsx:439` |
| Test Scenario | `POST /api/itens` with `fotoUrl` values `javascript:alert(1)`, `https://user:pass@evil.example/a.png`, forged `data:image/png;base64,AAAA`, and 500+ char HTTPS URLs; plus `GET /api/itens` and `filtrarItens` under a `bolsista` session. |

#### How It Was Fixed
Replaced prefix checks with `new URL(...)` validation rejecting embedded credentials, spaces, and oversized URLs on both server and client, retained magic-byte header verification for raster `data:image/*` uploads, and wired `podeVerDadosSensiveis` into `filtrarItens` and all export routines in `src/App.tsx`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/itens` passes `body.fotoUrl` to `sanitizarFotoUrlServidor` (`server/app.ts:1124`) | Enters image sanitizer |
| 2 | `sanitizarFotoUrlServidor` (`server/validation.ts:259-334`) rejects credentials, whitespace, invalid magic bytes, and disallowed schemes | Returns `{ valido: false }` -> HTTP `400` |
| 3 | `GET /api/itens` passes items through `projetarItemParaPerfil` (`server/validation.ts:473`) and `src/App.tsx:439` passes `exibirDadosSensiveis: podeVerDadosSensiveis` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Unit and API integration tests verify malicious/malformed `fotoUrl` payloads return `400` and `bolsista` accounts receive masked CPFs, contacts, and student IDs across API responses, client search, and exports.

---

### 4. Session Bounds, Rate Limiting, Self-Lockout & Allowlist Enforcement

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Bounds, Per-Account Rate Limit & Strict Request Validation |
| Impact | Medium / Low |
| Affected File | `server/app.ts:89`, `server/app.ts:355`, `server/app.ts:1299`, `server/app.ts:1629` |
| Test Scenario | 11 consecutive logins checking oldest token eviction; 4 failed logins hitting HTTP `429`; `POST /api/auditoria/exportacao` with `{ formato: 'EXE' }`; `PATCH /api/usuarios/:id/ativo` with `{}` or self-UID. |

#### How It Was Fixed
Added `registrarSessaoComLimite` (max 10 active sessions per user), `limitadorAuthPorConta` keyed by email and endpoint, `FORMATOS_EXPORTACAO_PERMITIDOS` validation on audit export logging, explicit boolean type enforcement on `/ativo`, and self-deactivation/self-archiving guards.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Repeated logins enter `registrarSessaoComLimite` (`server/app.ts:89`) | Revokes oldest active session beyond 10 |
| 2 | Brute-force attempts hit `limitadorAuthPorConta` (`server/app.ts:355`) | Returns HTTP `429` after threshold |
| 3 | Invalid `formato` (`EXE`), omitted boolean `ativo`, or self-target `alvo.uid === ator.uid` hits explicit validation (`server/app.ts:1299`, `1629`, `1644`) | Returns HTTP `400` or `403` |

#### Conclusion
**Fix Verified** - Integration tests confirm oldest session eviction, HTTP `429` lockout, HTTP `400` on invalid formats or non-boolean `ativo`, and HTTP `403` on self-lockout attempts.
