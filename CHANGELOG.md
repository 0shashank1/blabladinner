# Changelog

## Dark mode fixes
- Set the document colour scheme from the active theme so native date, number, and scrollbar controls render dark in dark mode.
- Gave text inputs and textareas a raised focus surface and added autofill colours that follow the active theme.
- Replaced inverted active-tab styling with a raised surface and separator ring so selected tabs stay visible in both themes.
- Removed MapLibre's default wrapper semantics from price markers, which were creating nested interactive controls in the accessibility tree.
- Expanded axe e2e coverage to dark-mode routes and native input behaviour.

## Final acceptance
- Fixed cascade layering so Tailwind colour utilities can override global element resets; primary buttons now meet 4.5:1 contrast.
- Raised tertiary text contrast and changed inactive mobile tab labels to secondary text.
- Added `allowedDevOrigins` for Playwright and rendered the host layout segment to clear Next.js dev warnings.
- Playwright mobile project now uses Chromium emulation; all eight axe and skip-link e2e checks pass.

## M8 Profile, admin, and polish
- Added guest and host profile forms on `/account` using the live profile operations, plus a separate `/account/security` screen.
- Added **Sign out everywhere**; password change and active session listing are documented as API gaps because no matching operations exist.
- Added `/admin` with explicit-ID actions for suspend/reinstate, grant admin, verify/revoke host, and hide/restore review.
- Added account/admin mock stores, proxy routes, MSW handlers, and React Query hooks for profile and admin flows.
- Added skip link, aria-live search count, admin link in the account menu, axe e2e coverage, README, and Vercel deployment config.

## M0 Foundation (initialised)
- Added design plan, API gaps, and questions docs.
- Set up token-based design system (light/dark), Inter font, Tailwind v4 token mapping, and base UI primitives (button, chip, segmented control, stepper, skeleton, field, sheet, modal, toast).
- Generated typed OpenAPI schema (`src/lib/api/schema.d.ts`) and added typed API client scaffolding.
- Added initial formatting/geo/idempotency/problem utilities and MSW handler scaffold.
- Added Vitest/Playwright config and initial unit tests.
- Replaced default Next.js starter page with BlaBlaDinner foundation shell.

## Notes
- Environment uses `bun` (pnpm not installed). Scripts are runnable via `bun run ...`.

## M0 Foundation (completed)
- Wired MSW browser worker bootstrap (starts only when `NEXT_PUBLIC_API_BASE_URL=mock`).
- Added `public/mockServiceWorker.js` via `msw init`.
- Added base UI primitives: icon button, rating, UI index export.
- Added Prettier config and env example tracking.

## M1 Auth and shell
- Added auth proxy route handlers for login/register/refresh/logout and host role grant; access token kept in-memory, refresh/access tokens stored in httpOnly cookies for server-side proxying (mock mode supported).
- Added session provider/store, single-flight refresh client, and guarded app layout redirecting to `/login?next=...`.
- Added shell: translucent sticky header, account menu, guest/host mode switch, theme toggle, mobile bottom tab bar.
- Added `/login`, `/register`, `/bookings`, `/reviews`, `/account`, `/host`, `/become-a-host`, and placeholder `/search` routes.

## M2 Discovery
- Added home search pill with where/geocode suggestions, use-my-location, date and seats inputs.
- Added `/search` page with URL-synced filters, list/map split, price pins, sort/radius/dietary/cuisine filters, and loading/empty/error states.
- Added discovery API hook and MSW handlers/fixtures for `GET /api/v1/discovery/dinners` (contract-shaped mock results).
- Added "Dinners near you" rail using saved/selected location (no permission prompt on load).

## M3 Dinner detail and price breakdown
- Added server-rendered dinner detail route (`/dinners/[dinnerId]`) with menu, host card, approximate-area map, and metadata.
- Added live quote-driven booking card: seat stepper, debounced quote fetch, API-rendered bill lines/total, loading/error states, and booking CTA states (signed out/sold out/closed/own dinner/approval mode).
- Added mock/proxy API routes for dinner details, menus, host profiles, and booking quotes (contract-shaped).

## M4 Booking
- Added reserve flow (`/dinners/[id]/reserve`): review dinner/seats, live quote-driven price breakdown, attendees/note, and booking creation with per-attempt idempotency key.
- Handles booking errors with user-facing messages (price changed refresh/reconfirm, sold out, closed, slots out of range, auth/conflict).
- Added bookings list (`/bookings` upcoming/past) and booking detail (`/bookings/[id]`) with status messaging, stored bill, cancellation action, and REQUESTED polling (1s/2s/3s, ~20s cap).
- Added mock/proxy API routes for bookings (create/list/detail/cancel) and in-memory mock booking store for local dev.

## M5 Host surface (initial)
- Added host-only dashboard guard/layout and dashboard tabs (Dinners, Bookings, Menus, Profile).
- Host can create menu drafts, activate menus, create dinner drafts from active menu, and publish/close/cancel dinners (mock/proxy-backed).
- Host can approve/reject pending booking requests from dashboard.
- Added mock/proxy routes for menus, host profile, host dinners, dinner actions, and booking approve/reject.

## M5 Host surface (completed)
- Completed host dashboard flows: multi-step dinner draft wizard, menu section/item CRUD + reorder + activate/archive, host profile edit/save, and booking approve/decline list.
- Added mock/proxy API routes for menu section/item/reorder/archive, host booking list, and dinner PATCH/detail.
- Added focused tests for API error mapping and host menu store behavior.

## M6 Host dinners
- Added `/host/dinners` list with status filters and seat usage, plus links into the draft wizard and manage pages.
- Completed `/host/dinners/new` wizard: active-menu preview, details, draggable venue pin with neighbourhood-only public area, schedule, seats and price with API quote preview, rules, review, publish success, and debounced autosave after a draft exists.
- Added `/host/dinners/[id]` manage page with Overview, Reservations, and Details tabs; seat usage, attendee/dietary notes, approve/decline with reason, no-show, close/reopen booking, complete, and cancel confirmation.
- Completed `/host/menus/[id]` editor with drag-and-drop and keyboard reorder, course/dish CRUD, dietary/allergen/spice chips, limits, unique names, activate gating, archive, and clone.
- Extended `become-a-host` with host profile onboarding after the role is granted.
- Added mock/proxy routes and MSW handlers for dinner draft updates, publish/close/reopen/complete/cancel, dinner bookings, menu clone/editor operations, host profile, booking decisions, and no-show.
- Published host dinners now appear in local discovery/search results; quotes for host-created dinners come from the same quote contract.
- Added focused tests for menu cloning, dinner version updates, and published-dinner search visibility.

## M7 Reviews and ratings
- Added `/reviews` with open guest and host review opportunities, deadlines, subject chips, and submit/view actions.
- Added a review sheet with Dinner, Host, and Menu tabs for guests and a Guest tab for hosts, plus star radio input with arrow-key support, labelled ratings, optional criterion rows, title, and a 2000-character counter.
- Added edit state for 48 hours after submit, replies for the subject owner, and **Report** in each review's overflow menu.
- Added a reusable `RatingSummary` and display it on dinner details, host profiles, and the account/guest profile.
- Added host profile pages at `/hosts/[hostId]` with ratings and guest reviews.
- Added mock/proxy routes and MSW handlers for review opportunities, review list/submit/edit/reply/report, and rating summaries.
- Added focused tests for star keyboard navigation and review store behaviour.
