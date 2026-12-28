# AGENTS.md — Engineering & Security Invariants

1. **Dependency Direction:** `apps/web` and `apps/runner` may import `@api-playground/core`. `packages/core` must never import DOM, React, or Node-only APIs.
2. **Strict Types:** TypeScript `strict: true` and `@typescript-eslint/no-explicit-any: error` are enforced across all workspaces.
3. **Secrets Policy:** Never persist raw `Bearer` tokens, Basic passwords, or secret API keys to `localStorage`, `IndexedDB`, logs, or default workspace exports. Separate `RequestTemplate` (persisted/sanitized) from `ResolvedRequest` (ephemeral in-memory).
4. **No Public Proxy / No Shell Execution:** Never add a hosted public CORS proxy. Never execute imported cURL strings or read local files from cURL `@file` references.
5. **Truthful Diagnostics:** HTTP 4xx/5xx responses are valid responses, not transport errors. Do not diagnose a browser `TypeError` as definitive CORS without evidence.
6. **Verification Gate:** Before committing, run `pnpm typecheck`, `pnpm lint`, `pnpm test`, and `pnpm build` and report only actual command results.
