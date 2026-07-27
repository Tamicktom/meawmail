# Meawmail

CLI and SDK to help developers test email receiving in E2E flows.

Create temporary inboxes, receive real mail via SMTP on `meawmail.com`, and assert on HTML with `querySelector`.

## Monorepo

```text
apps/api      HTTP API (Elysia + Drizzle + BullMQ)
apps/smtp     SMTP ingress (separate process)
apps/web      Dashboard (signup / login / API keys)
apps/cli      Terminal UI (Ink → SDK)
packages/sdk  @meawmail/sdk
packages/shared  Shared Zod contracts
```

Architecture notes: [docs/architecture.md](docs/architecture.md)

## Prerequisites

- [Bun](https://bun.sh) >= 1.3
- Docker (Postgres + Redis)

## Setup

```bash
bun install
docker compose up -d
```

## Dev

```bash
bun run dev:api    # http://localhost:3000/health
bun run dev:smtp   # http://localhost:3025/health
bun run dev:web    # http://localhost:3001
bun run dev:cli
```

## Environment

Copy `.env.example` when wiring real services. Scaffold does not require env vars yet.
