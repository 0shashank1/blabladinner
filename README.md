# BlaBlaDinner frontend

Web frontend for BlaBlaDinner, built with Next.js App Router + TypeScript.

## Status
- **M0 foundation initialised**: design tokens, base UI primitives, typed OpenAPI client scaffolding, mock scaffold, test setup.
- API contract source of truth: `openapi.yaml` (do not hand-edit generated types).

## Setup

This repo currently uses `bun` (`bun.lock` present). The product brief requested `pnpm`; use `pnpm` if available, otherwise `bun`.

```bash
bun install
cp .env.example .env.local
# optional: run with mocks
# set NEXT_PUBLIC_API_BASE_URL=mock in .env.local
```

## Scripts

```bash
bun run dev        # start dev server
bun run build      # production build
bun run lint       # eslint
bun run typecheck  # tsc --noEmit
bun run test       # vitest
bun run e2e        # playwright
bun run gen:api    # regenerate src/lib/api/schema.d.ts from openapi.yaml
```

## Environment variables

See `.env.example`.

- `NEXT_PUBLIC_API_BASE_URL` - API base URL. Use `mock` for local mocked mode (MSW scaffold).
- `NEXT_PUBLIC_MAP_STYLE_URL` - MapLibre style URL.
- `NEXT_PUBLIC_GEOCODER_URL` - Geocoder base URL (Photon/Nominatim-compatible).
- `NEXT_PUBLIC_SITE_URL` - Public site URL.

## Notes
- Generated API types: `src/lib/api/schema.d.ts` (regenerate with `bun run gen:api`).
- Design direction and constraints: `blabladinner-frontend-agent-brief.md`.
- Open decisions/gaps: `QUESTIONS.md`, `API_GAPS.md`.
