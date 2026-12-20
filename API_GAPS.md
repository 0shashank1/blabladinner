# API gaps

This file records places where the UI needs something the API/OpenAPI does not currently provide. `openapi.yaml` remains the source of truth.

## M0 foundation
- **Most product flows are designed-only:** Discovery, dinner detail/quote/booking, host dinner/menu full lifecycle beyond create-menu, reviews, and admin moderation endpoints are marked `x-implementation-status: designed` in OpenAPI. The UI will be built against these contracts and mocked locally; live backend will return 404 until implemented.
- **No image upload/media endpoint:** Dinner/menu/host images are referenced by UI needs but OpenAPI has no upload or media URL contract. UI will use neutral placeholders / optional URL fields only where schema allows.
- **No "similar dinners" endpoint:** `SOLD_OUT` handling asks to show similar dinners; no endpoint exists. UI will link back to search with same area/filters.
- **No notifications endpoint:** Brief notes no emails/notifications; no in-app notification API either. Status is shown in bookings pages only.
- **Search/filter schema details:** The designed search operation exists, but exact query param names for some filters (dietary/cuisine/minRating/sort cursor shape) must be confirmed against generated schema during M2. UI will follow generated OpenAPI types.
- **Quote endpoint identity:** Brief references "quote operation" for price breakdown; exact operationId/shape will be taken from generated schema during M3. If absent, UI will show a clear "Price breakdown unavailable" state and record gap.
- **Review edit window:** OpenAPI must confirm whether review editing is supported within 48h. UI will only show editable state when API supports it.

## M1 auth/shell
- **Refresh proxy limitation (live API):** OpenAPI refresh requires `Authorization: Bearer <token>` plus refresh token body. The frontend stores tokens in httpOnly cookies and proxies refresh server-side, but if the access token cookie is missing/expired the proxy cannot refresh and users must log in again. A backend cookie/session refresh endpoint would remove this limitation.
- **No current-user endpoint:** OpenAPI has no `/me` identity endpoint; session UI relies on auth response payload (id/email/roles) and local mode state.
- **Host onboarding profile:** `become-a-host` grants HOST role via API but there is no host-profile onboarding form contract beyond profile endpoints; full onboarding flow is deferred.

## M2 discovery
- **Search contract mismatch vs brief:** OpenAPI `searchDinners` supports `lat/lng/radiusKm/from/to/slots/maxPrice/dietary/minRating/sort(distance|startAt)` but does not include `cuisine` or `price` sort. UI keeps cuisine as a client-side filter on mock results and limits sort to distance/date.
- **No total-count field:** Search response has `page.nextCursor` but no total count; UI shows count of loaded results.
- **No "search this area" API semantics:** Map area search updates `lat/lng/radius` query params and refetches; backend behavior depends on designed endpoint implementation.

## M3 dinner detail
- **Menu/host availability:** Dinner detail depends on designed endpoints (`getDinnerDetails`, `getMenu`, `getHostPublicProfile`, `getBookingQuote`). Mock/proxy routes were added for local dev; live backend may return 404 until implemented.
- **Price-change confirmation flow:** Quote is displayed from API, but full M4 reserve-time `PRICE_CHANGED` re-confirmation flow is not implemented yet.
- **Dinner status field:** `DinnerDetailsResponse` schema does not expose an explicit status field; booking-closed state is inferred from `bookingClosesAt`/availability.

## M4 booking
- **Designed booking endpoints:** `requestBooking`, `listMyBookings`, `getBooking`, `cancelBookingByGuest` are contract-defined but marked designed; local mock/proxy routes added for dev.
- **Booking poll semantics:** UI polls `getBooking` after create while status is `REQUESTED` (1s/2s/3s, capped ~20s) then shows timeout guidance; real backend may differ.
- **Address/access notes:** only shown as placeholder after confirmation because OpenAPI booking response has no explicit address/access-note fields.
- **Price-changed reconfirmation:** handled on reserve submit by refetching quote and requiring a new confirm attempt (new idempotency key); no M4 UI for editing seats on reserve page yet.

## M5 host
- **Designed host/menu/dinner endpoints:** many host operations are designed-only in OpenAPI; local mock/proxy routes were added for menus, dinner create/list/actions, host profile, and booking approve/reject.
- **Host booking list contract:** no explicit "list bookings for host" endpoint was wired; dashboard currently reuses `/api/v1/bookings` mock list for demo.
- **Menu editor depth:** dashboard supports create+activate basics; full section/item CRUD/reorder editor UI is still minimal and should be expanded against OpenAPI menu operations.
- **Dinner wizard depth:** create uses sensible defaults from active menu (not full multi-step wizard yet).

## M5 completion notes
- Host booking list uses `/api/v1/bookings/host` mock route (fallback to bookings list when live); OpenAPI has no dedicated host-bookings endpoint.
- Menu update/clone endpoints exist in OpenAPI but UI currently covers create/section+item CRUD/reorder/activate/archive (sufficient for host flow).
- Dinner wizard creates drafts via OpenAPI draft schema; publish checklist is basic (active menu + required fields) and relies on backend validation for full parity.

## M6 host dinners
- **No dinner title/schedule/menu edit operation beyond setters:** The assigned menu and title are fixed once a draft exists. The wizard locks the title after draft creation and documents the limitation in the UI.
- **Autosave uses existing setters:** There is no dedicated autosave or draft-patch endpoint. The wizard debounces writes to `setDinnerVenue`, `setDinnerSchedule`, `setDinnerCapacityAndPrice`, and `setDinnerPolicies` after a draft exists.
- **Menu changes after draft creation:** OpenAPI has no operation to swap a dinner's menu, so the wizard cannot change menu after the draft is created; hosts must cancel and recreate the dinner.
- **Host bookings list:** `/api/v1/dinners/{id}/bookings` is contract-defined; the cross-dinner host list still relies on the local `/api/v1/bookings/host` mock route because OpenAPI has no host-wide bookings operation.
- **No-show timing:** The UI exposes **Record no-show** for confirmed bookings and lets the API decide whether the booking has started; no explicit eligibility field exists in `BookingResponse`.
- **Public search for host-created dinners:** Local mocks synthesize `DinnerSearchResult` entries from published host dinners. Live discovery must return them from the backend; no separate publish-to-index operation exists.

## M8 profile, admin, and polish
- **Password change:** The brief lists password change, but `openapi.yaml` has no operation for it. `/account/security` explains that it isn’t available rather than inventing an endpoint.
- **Session list:** There is no operation to list active sessions. The security page shows the current session only; **Sign out everywhere** uses the live `revokeSessionLive` operation with `all: true`.
- **Profile photo:** Neither guest nor host profile schemas have a photo URL field, so the account forms do not offer one.
- **Admin discovery:** Admin actions are live, but there is no admin list operation for users or reviews. `/admin` asks for an explicit ID and optional reason.
- **Host verification state:** Local mocks mirror verification status into the host profile; live clients rely on the backend to keep profile and verification state consistent.

## M7 reviews and ratings
- **Designed review endpoints:** All review opportunity, review, reply, report, and rating endpoints are marked `x-implementation-status: designed`; local mock/proxy routes keep the flows runnable, but the live backend may return 404.
- **Review opportunities:** `ReviewOpportunity` has no dinner title, guest identity, or explicit reviewer filter. Local mocks derive slots from completed bookings and session identities; live clients must rely on the backend to return only the current user's slots.
- **Edit window:** `ReviewResponse` has `createdAt` and `version` but no `editableUntil` flag. The UI treats a review as editable for 48 hours after `createdAt`; the API remains authoritative and rejects late edits.
- **Reply permission:** `ReviewResponse` does not identify the subject owner. The UI infers reply permission from the current role and subject type; the API must enforce actual ownership.
- **Report reasons:** `ReportReviewRequest.reason` is free text with no enum. The UI sends an optional reason captured in a sheet.
- **Guest rating:** There is no public guest-profile route. The account page uses the session user id as the `GUEST` subject id for `getRatingSummary` and reviews.
