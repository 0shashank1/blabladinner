# Changelog

## M0 Foundation (initialised)
- Added design plan, API gaps, and questions docs.
- Set up token-based design system (light/dark), Inter font, Tailwind v4 token mapping, and base UI primitives (button, chip, segmented control, stepper, skeleton, field, sheet, modal, toast).
- Generated typed OpenAPI schema (`src/lib/api/schema.d.ts`) and added typed API client scaffolding.
- Added initial formatting/geo/idempotency/problem utilities and MSW handler scaffold.
- Added Vitest/Playwright config and initial unit tests.
- Replaced default Next.js starter page with BlaBlaDinner foundation shell.

## Notes
- Environment uses `bun` (pnpm not installed). Scripts are runnable via `bun run ...`.
