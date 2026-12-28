# API Playground

> **Send. Inspect. Compare.**  
> An open-source, local-first REST API debugging workspace — send a request, pin a baseline, and see exactly what changed on the next response. No account required.

*Status: Early development (Day 1 monorepo & core contracts).*

---

## Architecture

This repository is structured as a `pnpm` monorepo with strict dependency direction (`web` and `runner` depend on `core`; `core` stays pure TypeScript with zero browser or Node runtime APIs):

```text
api-playground/
├── packages/
│   └── core/          # Pure TS models, Zod validators, diff engine, parsers (no DOM/Node APIs)
├── apps/
│   ├── web/           # Vite + React 19 + TypeScript strict + Tailwind CSS workspace UI
│   └── runner/        # Same-origin local Node.js runner for localhost / non-CORS APIs
└── .github/workflows/ # Automated typecheck, lint, test, and build CI
```

## Two Transport Modes (Design)

- **Browser Mode:** Runs directly in the browser using native `fetch()` (subject to browser CORS and forbidden-header policies). Zero installation required.
- **Local Mode (Planned — Day 6):** Runs locally on `127.0.0.1` serving the bundled UI from the same origin, with session token & destination policy enforcement. No hosted public proxy is used.

## Local Development

Requires **Node.js >= 22** and **pnpm 12**.

```bash
pnpm install
pnpm typecheck   # Strict TypeScript check across all workspaces
pnpm lint        # ESLint 9 flat config
pnpm test        # Vitest unit tests in packages/core
pnpm build       # Build core, web, and runner packages
pnpm dev         # Start Vite dev server at http://localhost:5173
```

## Security & Privacy

See [SECURITY.md](SECURITY.md) for the security boundaries, secret-handling rules (in-memory only), and responsible disclosure instructions.

## License

[MIT](LICENSE)
