# Questions

## Package manager
- **Question:** The brief specifies `pnpm`, but this environment has `bun` installed (repo already uses `bun.lock` and `packageManager: bun@1.4.3`) and `pnpm` is not available.
- **Default chosen:** Use `bun`/`bunx` commands for now and keep scripts runnable. Scripts are written to work with `bun run ...`; `pnpm` equivalents are documented in README. Switch to `pnpm` when available.

## API base/auth shape
- **Question:** The brief assumes a token mechanism that may support cookie-based refresh proxying. The current OpenAPI (`/api/v1/auth/login|register|refresh|logout`) uses bearer JWT + refresh token in JSON body (no cookie auth scheme).
- **Default chosen:** Keep access token in memory and persist refresh token in an httpOnly SameSite cookie via Next.js route handlers that proxy auth calls. Route handlers will also store the access token server-side only for refresh coordination where needed; client uses in-memory access token.

## Designed endpoints
- **Question:** Most product endpoints (discovery, booking, reviews, dinner/menu full lifecycle) are marked `x-implementation-status: designed` in OpenAPI and return 404 on the live API today.
- **Default chosen:** Generate types from the full OpenAPI and build UI against the contract. Use MSW mocks (from examples/shapes) for local development so flows are runnable.

## M1
- **Question:** Live refresh endpoint requires bearer access token and refresh token. How should browser refresh work when access token is expired/missing?
- **Default chosen:** Store access+refresh tokens in httpOnly cookies and proxy refresh from a Next.js route handler; if access token cookie is unavailable, clear session and require login.

## M6
- **Question:** How often should the dinner wizard autosave, and should partial steps be persisted?
- **Default chosen:** Debounce valid step data by 800 ms after a draft exists. Incomplete fields are not sent until the host chooses **Save and continue**; this avoids validation noise on every keystroke.
- **Question:** Can a host change the assigned menu or title after creating the draft?
- **Default chosen:** No. OpenAPI has no operation for either; the UI locks the title and menu after draft creation and suggests recreating the dinner if a different menu is needed.
- **Question:** When should **Record no-show** be available?
- **Default chosen:** Show it for confirmed bookings and let the API enforce timing and eligibility, since `BookingResponse` has no eligibility flag.
- **Question:** Should a published host-created dinner appear immediately in discovery?
- **Default chosen:** Yes. Local mocks add it to discovery results from `publicArea`; live behaviour depends on backend indexing.

## M8
- **Question:** How should password change and active sessions appear without matching API operations?
- **Default chosen:** Show the current session and **Sign out everywhere**. Display an explicit unavailable note for password change and session listing.
- **Question:** How should admin users find IDs without an admin list operation?
- **Default chosen:** Provide action-specific ID fields on `/admin`. The API still validates IDs and role permissions.
- **Question:** What is the accessibility release bar?
- **Default chosen:** Zero serious/critical axe violations on home, search, and dinner detail; keyboard skip link; visible focus; reduced-motion replacements. Lighthouse target is 90+ across Performance, Accessibility, Best Practices, and SEO.

## M7
- **Question:** Which subjects should a guest review, and which should a host review?
- **Default chosen:** Guests review Dinner, Host, and Menu in one sheet; hosts review the Guest. This follows the brief and `ReviewSubjectType`.
- **Question:** How long should a submitted review stay editable?
- **Default chosen:** 48 hours from `createdAt`, shown as **Edit review**; the API still decides whether the edit is accepted.
- **Question:** Who may reply to a review?
- **Default chosen:** The subject owner. Locally, hosts can reply to dinner/host/menu reviews and guests can reply to reviews about them; the API enforces real ownership.
- **Question:** How should review deadlines be shown?
- **Default chosen:** Use `reviewWindow.closesAt` and show **Review by 24 Jan**, with expired slots marked **Expired**.
