# BlaBlaDinner frontend

A Next.js app for finding, booking, hosting, and reviewing neighbourhood dinners. The frontend is driven by `openapi.yaml`: UI types come from generated OpenAPI types, and local mocks follow the same contract so the product is usable without a live backend.

## Quick start

Requirements: Node.js 20+, Bun 1.4+.

```bash
bun install
cp .env.example .env.local
bun run dev
```

Open `http://localhost:3000`.

With no `NEXT_PUBLIC_API_BASE_URL`, the app serves contract-shaped mock data from same-origin route handlers. Set `NEXT_PUBLIC_API_BASE_URL=mock` to also start the browser MSW worker.

## Environment

| Variable | Purpose | Default |
|---|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | Live API base, `mock` for browser MSW, or empty for same-origin mocks/proxies | empty |
| `NEXT_PUBLIC_MAP_STYLE_URL` | MapLibre style URL | Carto Positron |
| `NEXT_PUBLIC_GEOCODER_URL` | Geocoding endpoint used by the search pill | Photon Komoot |
| `NEXT_PUBLIC_SITE_URL` | Public site URL for metadata | `http://localhost:3000` |

Auth stays in memory on the client. The thin Next.js auth routes keep httpOnly access/refresh mirrors so the browser never reads refresh tokens. No payment, email, or notification service is integrated.

## Scripts

```bash
bun run dev        # development server
bun run build      # production build
bun run start      # serve a production build
bun run lint       # ESLint
bun run typecheck  # TypeScript, no emit
bun run test       # Vitest unit tests
bun run e2e        # Playwright end-to-end tests
bun run gen:api    # regenerate src/lib/api/schema.d.ts from openapi.yaml
```

Run `bun run gen:api` whenever `openapi.yaml` changes. Do not hand-write API types or invent endpoints; use `components["schemas"]` and generated operation paths.

## Mocks and live API

- Empty `NEXT_PUBLIC_API_BASE_URL`: `src/app/api/v1/**` routes proxy to a live base when configured, otherwise serve local mock data from `src/mocks/**`.
- `NEXT_PUBLIC_API_BASE_URL=mock`: the browser MSW worker intercepts API calls, and route handlers use local mocks.
- Live base URL: auth and domain routes proxy through Next.js route handlers, forwarding the bearer token and JSON body.

Many product operations are marked `x-implementation-status: designed` in `openapi.yaml`. The UI still builds against the typed contract; local mocks keep those flows runnable. Live deployments may return 404 until those operations are implemented. See `API_GAPS.md`.

## Routes

Public: `/`, `/search`, `/dinners/[dinnerId]`, `/hosts/[hostId]`, `/login`, `/register`.
Signed in: `/bookings`, `/reviews`, `/account`, `/account/security`, `/become-a-host`.
Host: `/host`, `/host/menus`, `/host/dinners`.
Admin: `/admin` (requires the `ADMIN` role).

Exact venue addresses are never shown before booking confirmation. Prices come from the API quote/bill operations; the client does not calculate totals.

## Accessibility and quality

Keyboard operation, visible focus rings, semantic landmarks, aria-live status updates, reduced-motion replacements, and a skip link are part of the UI baseline. The theme toggle switches the document colour scheme so native form controls follow the active theme in both light and dark mode. `bun run e2e` runs axe-assisted checks on Chromium desktop and mobile emulation, including dark-mode routes and input states. Lighthouse targets are 90+ for Performance, Accessibility, Best Practices, and SEO on the home, search, and dinner detail pages.

## Deployment

### Vercel

`vercel.json` sets the Next.js framework and simple security headers. Import the repository, set the environment variables above, and deploy. Vercel's free plan is for non-commercial use; use a paid plan for commercial hosting.

### Netlify or Cloudflare Pages

Use the Next.js runtime adapter with build command `bun run build` and publish directory `.next`. Configure the same environment variables. Static export is not supported because the app uses route handlers and server-rendered dynamic pages.

## Project docs

- `blabladinner-frontend-agent-brief.md` — product and engineering brief.
- `DESIGN_PLAN.md` — layout and material decisions.
- `API_GAPS.md` — contract gaps and designed-only endpoints.
- `QUESTIONS.md` — ambiguities and defaults chosen.
- `CHANGELOG.md` — milestone notes.
