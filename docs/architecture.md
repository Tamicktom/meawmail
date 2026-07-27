# Meawmail — estrutura e viabilidade do monorepo

## O que estamos construindo

Ferramenta **multi-user** para developers:

1. Criar conta, login e obter API key (dashboard web mínimo)
2. Criar endereços de email temporários via SDK/CLI
3. Receber emails reais via **SMTP próprio** em `meawmail.com`
4. Consultar HTML/texto e validar com `querySelector` em testes E2E (SDK com **polling**)

Fluxo:

```mermaid
sequenceDiagram
  participant User as Developer
  participant Web as Dashboard
  participant Test as TestE2E
  participant SDK as MeawmailSDK
  participant API as BackendAPI
  participant SMTP as SmtpIngress
  participant App as AppUnderTest

  User->>Web: signup / login
  Web->>API: create session + API key
  API-->>User: meaw_live_...

  Test->>SDK: createMailbox()
  SDK->>API: POST /mailboxes Bearer key
  API-->>SDK: addr@meawmail.com

  Test->>App: signup(email)
  App->>SMTP: SMTP delivery to MX
  SMTP->>API: enqueue raw message
  API-->>API: store + parse job

  Test->>SDK: waitForEmail polling + querySelector
  SDK->>API: GET messages until match
```

---

## Decisões confirmadas

| Tópico | Decisão |
|--------|----------|
| Ingress | SMTP próprio |
| Domínio | `meawmail.com` |
| Multi-user | Desde o dia 1 (users, sessions, API keys, isolamento por `user_id`) |
| NPM | `@meawmail/sdk` — **sem publish** no curto/médio prazo (só workspace) |
| Wait | Polling no SDK |
| Web | Só: criar conta, login, pegar/gerir API key (sem preview de email no MVP) |
| Tooling | Bun workspaces; Turborepo só se doer depois |

---

## Estrutura de pastas proposta

```text
meawmail/
├── apps/
│   ├── api/                 # Elysia + Drizzle + BullMQ (HTTP API)
│   ├── smtp/                # Ingress SMTP (processo separado, porta 25/587)
│   ├── web/                 # TanStack Start — auth + API keys only
│   └── cli/                 # Ink CLI (thin sobre SDK)
├── packages/
│   ├── sdk/                 # @meawmail/sdk (workspace; publish depois)
│   └── shared/              # tipos, zod schemas, contratos API
├── tooling/
│   └── typescript/          # tsconfigs base
├── docker-compose.yml       # Postgres + Redis
├── package.json             # workspaces root
├── bun.lock
└── README.md
```

### Por que `apps/smtp` separado de `apps/api`

- Portas e rede diferentes (25 costuma exigir IP dedicado / firewall / cloud específico)
- Crash do parser SMTP não derruba a API HTTP
- Escala e deploy independentes (MX aponta só para o host SMTP)
- SMTP recebe → valida destinatário → publica job na fila Redis (BullMQ) ou `POST` interno autenticado na API

**MVP de processo:** SMTP não precisa de UI; só ingest + healthcheck.

### Papel de cada pacote

| Pacote | Papel | Publicado? |
|--------|--------|------------|
| `apps/api` | Users, auth, API keys, mailboxes, messages, workers | Não (deploy) |
| `apps/smtp` | Servidor SMTP inbound → fila/API | Não (deploy) |
| `apps/web` | Signup, login, listar/criar/revogar API keys | Não (deploy) |
| `apps/cli` | DX terminal sobre SDK | Depois (binário) |
| `packages/sdk` | Client E2E (`create`, `waitForEmail`, `querySelector`) | Depois (`@meawmail/sdk`) |
| `packages/shared` | Contratos tipados api/sdk/cli/web/smtp | Não (workspace) |

**Parser DOM:** vive dentro de `packages/sdk` no MVP (`querySelector` no client). Extrair `email-dom` só se a API precisar da mesma semântica.

### O que não fazer no dia 1

- Microserviço além de `api` + `smtp`
- Preview HTML / inbox no dashboard
- Publish NPM
- Realtime (SSE/WebSocket) — polling resolve
- Turborepo

---

## Stack por app

- **api:** Bun + Elysia + Drizzle + Postgres; Redis + BullMQ (parse, expire, purge)
- **smtp:** Bun + lib SMTP inbound (ex. stack baseada em `smtp-server` / equivalente estável em Bun) → enqueue
- **web:** TanStack Start + React — auth + API keys
- **sdk:** TypeScript puro; `fetch`; polling; DOM via cheerio/linkedom/happy-dom
- **cli:** Ink sobre `@meawmail/sdk`

```mermaid
flowchart LR
  CLI[apps/cli] --> SDK[packages/sdk]
  Web[apps/web] --> API[apps/api]
  SDK --> API
  Tests[UserE2E] --> SDK
  SMTP[apps/smtp] --> Redis[(Redis/BullMQ)]
  Redis --> API
  API --> PG[(Postgres)]
  MX[MX_meawmail.com] --> SMTP
```

---

## SMTP próprio em `meawmail.com`

### DNS (ops)

- `MX` de `meawmail.com` (ou subdomínio dedicado tipo `mail.meawmail.com` / `in.meawmail.com`) → host do `apps/smtp`
- Preferência por **subdomínio de inbound** (`in.meawmail.com`) se quiser manter apex livre para site/marketing — endereços ficam `abc@in.meawmail.com`
- Se o produto for `*@meawmail.com`, MX no apex; site em `www` ou outro host
- TLS: certificado no SMTP (Let's Encrypt); porta 25 para recebimento MTA-to-MTA

**Default de produto:** endereços `u_<nanoid>@meawmail.com` (ou `@in.meawmail.com` se separar inbound). Catch-all no MTA, mas **só persiste** se o local-part existir e o mailbox estiver ativo/não expirado; senão `550` ou discard (preferir reject 550 para endereços desconhecidos reduz backscatter).

### Pipeline de ingest

1. Conexão SMTP → `RCPT TO` → lookup mailbox ativo no Postgres (ou cache Redis)
2. Se inválido/expirado → reject
3. Se válido → aceitar DATA → gravar raw (arquivo/object store ou bytea) + job `ingest-message`
4. Worker na API: parse MIME (mailparser), extrair html/text/headers/attachments meta → `messages`
5. SDK faz poll em `GET /mailboxes/:id/messages`

### Riscos SMTP (viabilidade)

| Risco | Notas |
|-------|--------|
| Porta 25 bloqueada | Muitos VPS/clouds bloqueiam; escolher provider que permita inbound 25 |
| Spam / abuse | Rate limit por IP; só aceitar RCPT de mailboxes ativos; quotas por user |
| Disponibilidade MX | SMTP precisa uptime alto; health + restart; fila não perde mail se API estiver down (aceitar e enqueue) |
| Bun + SMTP | Validar lib estável cedo; se Bun travar em SMTP, sidecar Node só para `apps/smtp` é plano B aceitável |

---

## Multi-user: modelo de dados mínimo

- `users` — id, email, password_hash (ou magic link depois), created_at
- `sessions` — para o dashboard (cookie httpOnly)
- `api_keys` — `user_id`, prefix, hash, name, last_used_at, revoked_at
- `mailboxes` — `user_id`, address, expires_at, status
- `messages` — `mailbox_id`, from, subject, raw_ref, html, text, headers, received_at
- Jobs BullMQ: `ingest-message`, `expire-mailbox`, `purge-old`

**Isolamento:** toda query de mailbox/message filtra por `user_id` da API key. IDs opacos. 404 genérico se não for dono.

**Auth:**

- Web: signup/login → session cookie → UI para criar/revogar API keys
- SDK/CLI: `Authorization: Bearer meaw_live_...` (key hashed at rest)

Sem OAuth no MVP.

---

## Superfície da API / SDK

```ts
const meaw = new Meawmail({ apiKey: process.env.MEAWMAIL_API_KEY })

const box = await meaw.mailboxes.create({ ttlSeconds: 600 })
// box.address === "u_x7k2...@meawmail.com"

const email = await meaw.mailboxes.waitForEmail(box.id, {
  timeoutMs: 30_000,
  intervalMs: 1_000,
  where: { subject: /confirm/i },
})

const link = email.html.querySelector("a[href*='verify']")?.getAttribute("href")
expect(link).toBeTruthy()
```

- `waitForEmail` = poll até match, timeout ou erro
- `querySelector` no HTML parseado — sem browser
- Filtros subject/from/body

CLI (fase posterior): `meawmail login`, `meawmail box create`, `meawmail box wait <id>`.

Web MVP: signup, login, lista de keys, botão criar/revogar. **Sem** inbox/preview.

---

## Segurança (multi-user)

| Risco | Mitigação |
|-------|-----------|
| Leitura cross-tenant | `user_id` em toda query; testes de isolamento obrigatórios |
| Endereço adivinhável | Alta entropia no local-part; leitura só com API key do dono |
| API key vazada | Hash (argon2); prefixo `meaw_live_`; rotação/revogação no dashboard |
| Session hijack | Cookie secure, httpOnly, SameSite; CSRF nas mutations web |
| Open relay | Nunca relay; só inbound para mailboxes válidos |
| Spam inbound | Reject RCPT desconhecido; rate limit; quota mailboxes/msgs por user |
| Enumeração | 404 genérico; rate limit auth |
| Retenção PII | TTL default curto; purge BullMQ |
| Password | Hash forte; rate limit login |

Preview HTML fora do MVP → XSS de email adiado. Quando existir: iframe sandbox + CSP.

---

## Como testar

```mermaid
flowchart TB
  subgraph unit [Unit]
    Dom[SDK querySelector]
    Auth[password and api key hashing]
    Scope[tenant isolation helpers]
  end
  subgraph integration [Integration]
    ApiHttp[API + Postgres + Redis]
    SmtpLocal[SMTP local accept + enqueue]
    Inject[internal ingest fixture]
  end
  subgraph contract [Contract]
    Shared[packages/shared zod]
  end
  subgraph product [Product]
    WebAuth[signup login API key]
    SdkPoll[SDK waitForEmail polling]
  end
  unit --> integration
  integration --> contract
  contract --> product
```

1. **Unit:** DOM helpers, filtros, hashing, ownership checks
2. **Integration:** API + DB; **dois caminhos de ingest no CI:**
   - `POST /internal/ingest` (dev/test only) — rápido e determinístico
   - SMTP local em porta efêmera: cliente de teste envia MAIL/RCPT/DATA → assert message persistida
3. **Isolamento multi-user:** user A não lê mailbox de user B (teste obrigatório)
4. **Contract:** shared schemas entre API e SDK
5. **Web smoke:** signup → login → create key
6. **Dogfood:** E2E de exemplo com SDK contra staging (MX real opcional fora do CI)

**CI não depende de MX público.** SMTP em localhost + inject interno bastam.

---

## Ordem de construção (quando for codar)

1. Bun workspaces + `shared` + skeleton `api` (schema multi-user)
2. Auth: users, sessions, API keys + web mínimo (signup/login/keys)
3. Mailboxes/messages + workers TTL
4. `apps/smtp` + DNS/MX em staging
5. SDK (`create`, `listMessages`, `waitForEmail` polling, `querySelector`)
6. CLI thin sobre SDK
7. Depois: preview no dashboard, realtime, publish NPM

Prioridade de valor: **API + SMTP + auth web + SDK**. CLI é DX; preview web é debug opcional.

---

## Resumo

- Monorepo: `apps/{api,smtp,web,cli}` + `packages/{sdk,shared}` com Bun workspaces
- Multi-user desde o início: users → API keys → mailboxes isolados
- Ingress: SMTP próprio, MX em `meawmail.com` (ou subdomínio inbound)
- SDK: `@meawmail/sdk` no workspace, polling, sem publish agora
- Web: só conta, login e API keys
- Testes: inject interno + SMTP local; testes de isolamento tenant
