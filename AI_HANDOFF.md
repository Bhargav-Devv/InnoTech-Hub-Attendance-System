# AI Development Handoff

> **Living document.** Overwrite with the latest state after every major feature/milestone.
> **Last updated:** 2026-07-28
> **Honesty note:** This supersedes `KIRO_HANDOFF.md`. That document claimed "85% complete, production ready / 282 tests passing." A contract audit in this session disproved it: **only the Auth and Sessions slices actually conform to `API_contract.md`**; the other four slices were built against an invented REST API and will fail against a contract-compliant backend. Percentages and statuses below reflect **contract conformance**, not raw feature count.

---

## 1. Project Overview

- **Purpose:** InnoTech-Hub (ITH) Attendance & Activity Tracking — a verified, evidence-backed attendance system for volunteering events. Members check in with **live GPS + a live-captured photo**, validated **server-side** against a per-event geographic boundary; admins create sessions, monitor check-ins, and export reports.
- **Current frontend scope:** This repo is **frontend only**. The FastAPI/PostgreSQL backend lives in a separate (private) repo and is **not running** locally. Frontend is built strictly against `D:\ITH_attendance_docs-main\API_contract.md`.
- **Contract path decision:** Endpoint base path is **`/sessions`** (contract-literal), not `/events`. The domain word is "event" (DB table `events`), but the contract's endpoint strings say `/sessions`; the frontend follows the contract text.

### Tech stack (from `package.json`)
| Area | Choice |
|---|---|
| Framework | React 18.3 + TypeScript 5.7 (strict) |
| Build | Vite 5.4 (`build` = `tsc --noEmit && vite build`) |
| Styling | Tailwind 3.4 + shadcn/ui (Radix `label`/`slot`), `class-variance-authority`, `tailwind-merge` |
| Routing | react-router-dom 6.28 |
| Server state | @tanstack/react-query 5.62 |
| Auth state | React Context |
| Forms | react-hook-form 7.54 + @hookform/resolvers 3.9 + zod 3.24 |
| HTTP | axios 1.7 (single shared instance) |
| Icons / animation | lucide-react, framer-motion |
| Testing | vitest 2.1 + @testing-library/react + jsdom |

### Folder structure (actual)
```
src/
├── components/
│   ├── ui/          # shadcn primitives: button, card, input, label, textarea, badge, form, alert
│   ├── common/      # EventCard, FullPageSpinner, Logo
│   ├── events/      # EventForm  (contract-synced)
│   ├── attendance/  # CameraCapture, LocationCapture      (OFF-CONTRACT slice)
│   ├── monitoring/  # PresenceTimeline, ParticipantPresenceCard (OFF-CONTRACT + Phase 2)
│   ├── activities/  # ActivityCard   (FABRICATED + Phase 3)
│   └── reporting/   # ReportStatCard, ExportDialog, ExportProgress (OFF-CONTRACT)
├── contexts/        # AuthContext
├── hooks/           # use-auth, use-login, use-events, use-event-mutation (synced) + off-contract hooks
├── layouts/         # AuthLayout, AdminLayout, MemberLayout, DashboardShell
├── lib/
│   ├── api.ts       # shared axios client + interceptors + error normalization
│   ├── env.ts, query-client.ts, utils.ts, error-messages.ts
│   └── validations/ # auth, event (synced); attendance, activity, reporting (off-contract)
├── pages/           # admin/*, member/*, LoginPage, error pages
├── routes/          # AppRoutes, ProtectedRoute, RoleRoute
├── services/        # 6 services (see §8)
├── types/           # api, auth, event (synced); attendance, monitoring, reporting, activity (off-contract)
└── utils/storage.ts # token storage (localStorage)
```

### High-level architecture
`UI (pages/components) → hooks (react-query) → services → shared axios client (lib/api.ts) → backend`.
Auth state is a React Context; all other server state is react-query. Business logic is backend-owned; the frontend validates input (Zod) and renders backend results.

---

## 2. Development Timeline

Chronological, for **this session** (the work actually performed in this working session).

### T1 — Authentication (Milestone 2) made real
- **What:** Replaced the placeholder login with a working, validated login flow.
- **Why:** Prior login page was a stub; auth is the gate for every other feature.
- **Created:** `src/components/ui/form.tsx` (shadcn RHF wrappers), `src/components/ui/alert.tsx` (with `warning/success/info` variants), `src/lib/validations/auth.ts` (Zod `loginSchema`), `src/lib/error-messages.ts` (`getAuthErrorMessage`), `src/hooks/use-login.ts`.
- **Modified:** `src/contexts/AuthContext.tsx` (added `sessionExpired` flag, set on 401, cleared on login/logout), `src/pages/LoginPage.tsx` (RHF + Zod form, loading state, inline backend-error alert, expired-session banner, post-login redirect honoring `from`).
- **Decision:** No toast dependency added — errors render inline (form-level `Alert` + field `FormMessage`); session-expiry surfaces via an in-page banner driven by `AuthContext.sessionExpired`.

### T2 — Full service-layer contract audit
- **What:** Compared all 6 services against `API_contract.md`.
- **Why:** Inherited code + `KIRO_HANDOFF.md` claimed "production ready"; needed verification.
- **Result:** Only `auth-service` matched. `event`, `attendance`, `monitoring`, `reporting`, `activity` services all called an invented `/events/...` REST surface that does not exist in the contract. No files changed (audit only).

### T3 — Contract decision: `/sessions` vs `/events`
- **What:** Resolved the contract's own inconsistency (paths say `/sessions`, everything else says "event").
- **Decision (user):** **`/sessions` — contract-literal.**

### T4 — Sessions/Events slice rewritten to contract (Milestone 3)
- **What:** Rewrote the entire Events vertical to the contract's session model.
- **Why:** Types/service/form/pages all encoded a wrong model (radius boundary, `location`/`description`, `draft/active` statuses, non-existent update/delete/stats/attendees endpoints).
- **Rewrote:** `types/event.ts`, `services/event-service.ts`, `hooks/use-events.ts`, `hooks/use-event-mutation.ts`, `lib/validations/event.ts` (+`.test.ts`), `lib/event-utils.ts` (+`.test.ts`), `components/events/EventForm.tsx`, `components/common/EventCard.tsx`, `pages/admin/EventCreatePage.tsx`, `pages/admin/EventDetailPage.tsx`, `pages/admin/AdminEventsPage.tsx`, `routes/AppRoutes.tsx`.
- **Deleted:** `pages/admin/EventEditPage.tsx`, `components/common/BoundaryInput.tsx` (backed non-existent endpoints/model).
- **Decisions:** (a) status enum lowercase `scheduled/open/closed` (contract wire format, not DB uppercase); (b) `GET /sessions` returns a **bare array** (no pagination); (c) boundary entered as a **`boundary_type` select + validated GeoJSON/points textarea** — a map-based polygon editor is deferred; (d) removed edit/delete/stats — the contract has no such endpoints.

### T5 — Contract-fidelity fix on session detail
- **What:** `EventDetail.created_by`/`created_at` made optional; detail page guards them.
- **Why:** The contract's `GET /sessions/{id}` example omits those fields (they appear only on `POST /sessions`), which would otherwise render "Invalid Date".

---

## 3. Features Implemented

### Authentication — **Complete (contract-synced)**
- Email/password login, Zod-validated, RHF-driven; JWT persisted to `localStorage`; session restore via `GET /me`; role-based redirect; logout; 401 → session-expired handling.
- **Files:** `LoginPage.tsx`, `use-login.ts`, `auth-service.ts`, `AuthContext.tsx`, `validations/auth.ts`, `error-messages.ts`, `components/ui/form.tsx`, `components/ui/alert.tsx`, `routes/ProtectedRoute.tsx`, `routes/RoleRoute.tsx`.

### Sessions / Events management — **Complete (contract-synced)**
- List (`GET /sessions`), create (`POST /sessions` with GeoJSON/captured-points boundary + monitoring timing), detail with embedded check-ins (`GET /sessions/{id}`), close (`PATCH /sessions/{id}/close`).
- **Files:** `event-service.ts`, `use-events.ts`, `use-event-mutation.ts`, `types/event.ts`, `validations/event.ts`, `event-utils.ts`, `EventForm.tsx`, `EventCard.tsx`, `AdminEventsPage.tsx`, `EventCreatePage.tsx`, `EventDetailPage.tsx`.

### Attendance / Check-in — **Partial / OFF-CONTRACT (not fixed)**
- UI exists (`MemberCheckInPage`, `MemberAttendanceHistoryPage`, `AdminAttendancePage`, `CameraCapture`, `LocationCapture`) but the service targets non-existent endpoints and sends JSON base64 instead of the contract's **`POST /attendance/check-in` multipart with a photo file**. Statuses use a wrong enum.

### Presence Monitoring — **OFF-CONTRACT + out of Phase-1 scope**
- Entire `monitoring-*` stack targets invented `/events/:id/monitoring…` endpoints. Contract is `POST /presence/location`, `GET /presence/{attendanceId}`, `GET /presence`. PRD marks presence monitoring **Phase 2**.

### Reporting — **OFF-CONTRACT**
- `reporting-service` invents 10 endpoints (async export + polling, metrics, insights). Contract has sync `GET /reports/{attendance,presence,volunteers,events}`, `GET /reports/export` (CSV/XLSX only), `GET /reports/attendance.xlsx`. PDF/JSON export **forbidden**.

### Activities — **FABRICATED + out of Phase-3 scope**
- 13 invented CRUD/submission/approval endpoints. Contract "Activity" is a **read-only history log**. Not wired into routing. PRD marks activity submission/review **Phase 3**.

---

## 4. Bugs Fixed (this session)

| # | Problem | Root cause | Solution | Files |
|---|---|---|---|---|
| 1 | Login was a non-functional stub | Placeholder never wired to auth | Full RHF+Zod form, mutation, redirect | `LoginPage.tsx`, `use-login.ts` |
| 2 | Expired session gave no feedback | 401 reset state silently | `sessionExpired` flag + in-page banner | `AuthContext.tsx`, `LoginPage.tsx` |
| 3 | Entire Events slice off-contract | Built as generic REST app | Rewrote to `/sessions` model | see §2 T4 |
| 4 | Session detail could render "Invalid Date" | `created_at`/`created_by` assumed present but omitted by `GET /sessions/{id}` | Made optional + guarded render | `types/event.ts`, `EventDetailPage.tsx` |

> **Not a bug but critical:** the previous handoff's "282 tests passing = production ready" was misleading — tests mock the API, so a green suite does **not** prove contract conformance.

---

## 5. Authentication Status (detailed)

- **Login flow:** `LoginPage` → `useLogin` (`authService.login` → `POST /auth/login`) → on success `AuthContext.login(response)` persists token+user → redirect. Already-authenticated visitors to `/login` are redirected to their dashboard (honoring `from` when it's within their role area).
- **Validation:** `loginSchema` (Zod): `email` required + valid email; `password` required.
- **RHF integration:** shadcn `Form`/`FormField`/`FormControl`/`FormMessage` (`components/ui/form.tsx`) wired to `useForm({ resolver: zodResolver(loginSchema) })`.
- **Loading states:** submit `Button loading={isPending}` → "Signing in…"; inputs `disabled` while pending.
- **Backend error handling:** `getAuthErrorMessage` maps `INVALID_CREDENTIALS`/`VALIDATION_ERROR`/`UNAUTHORIZED`/`NETWORK_ERROR` → friendly copy, rendered in a destructive `Alert`.
- **AuthContext:** `{ user, status: 'loading'|'authenticated'|'unauthenticated', isAuthenticated, isLoading, sessionExpired, login(), logout() }`.
- **Session restoration:** on mount, if a token exists → `GET /me`; success → authenticated; failure/401 → unauthenticated.
- **Logout:** clears token + resets state (`sessionExpired=false`).
- **401 handling:** `lib/api.ts` response interceptor → `setUnauthorizedHandler` callback → AuthContext clears state and sets `sessionExpired=true`.
- **Protected routes:** `ProtectedRoute` gates authenticated access; `RoleRoute allow={['admin'|'member']}` enforces role, redirecting to `/unauthorized`.
- **Role-based routing:** `HomeRedirect` sends `/` → `/admin` or `/member`.
- **Improved vs previous:** login went from stub → functional; added `sessionExpired` UX; added shadcn `form.tsx`/`alert.tsx` primitives; centralized auth error copy.

---

## 6. Routing

```
/                                   HomeRedirect → /admin or /member
/login                              LoginPage           (AuthLayout, public)

[ProtectedRoute]
  [RoleRoute allow=admin] (AdminLayout)
    /admin                          AdminDashboardPage
    /admin/events                   AdminEventsPage          ✅ synced
    /admin/events/new               EventCreatePage          ✅ synced
    /admin/events/:id               EventDetailPage          ✅ synced (shows check-ins)
    /admin/events/:eventId/attendance  AdminAttendancePage   ❌ off-contract (redundant w/ detail)
    /admin/events/:eventId/monitoring  AdminMonitoringPage   ❌ off-contract (Phase 2)
    /admin/events/:eventId/report      AdminReportingPage    ❌ off-contract

  [RoleRoute allow=member] (MemberLayout)
    /member                         MemberDashboardPage
    /member/check-in/:eventId       MemberCheckInPage        ❌ off-contract
    /member/attendance              MemberAttendanceHistoryPage ❌ off-contract

/unauthorized                       UnauthorizedPage
/*                                  NotFoundPage
```
- **Removed this session:** `/admin/events/:id/edit` (no update endpoint in contract).
- Activity pages exist but are intentionally **not routed**.

---

## 7. Components

| Component | Purpose | Created | Modified | Status |
|---|---|---|---|---|
| `ui/form.tsx` | shadcn RHF field wrappers | ✅ (this session) | | Complete |
| `ui/alert.tsx` | Alert w/ destructive/warning/success/info | ✅ (this session) | | Complete |
| `ui/{button,card,input,label,textarea,badge}` | shadcn primitives | | | Inherited, fine |
| `common/EventCard` | Session list card | | ✅ (rewritten) | Contract-synced |
| `events/EventForm` | Create-session form (boundary+timing) | | ✅ (rewritten) | Contract-synced |
| `common/{FullPageSpinner,Logo}` | Utility UI | | | Inherited, fine |
| `common/BoundaryInput` | radius boundary input | | 🗑 deleted | Removed (off-model) |
| `attendance/CameraCapture` | Live photo capture | | | Inherited — **reusable**, needs multipart wiring |
| `attendance/LocationCapture` | GPS capture | | | Inherited — reusable |
| `monitoring/{PresenceTimeline,ParticipantPresenceCard}` | Presence UI | | | Off-contract (Phase 2) |
| `reporting/{ReportStatCard,ExportDialog,ExportProgress}` | Reporting UI | | | Off-contract |
| `activities/ActivityCard` | Activity UI | | | Fabricated (Phase 3) |

---

## 8. Services

| Service | Purpose | Status |
|---|---|---|
| `auth-service` | `POST /auth/login`, `GET /me` | ✅ Contract-synced |
| `event-service` | `/sessions` create·list·detail·close | ✅ Contract-synced (this session) |
| `attendance-service` | check-in/history | ❌ Off-contract — targets `/events/:id/check-in` (JSON), invents check-out/current/summary/record |
| `monitoring-service` | presence | ❌ Off-contract — invents `/events/:id/monitoring…`; Phase 2 scope |
| `reporting-service` | reports/export | ❌ Off-contract — invents async export + metrics + insights; forbidden PDF/JSON |
| `activity-service` | activities | ❌ Fabricated — contract Activity is read-only history; Phase 3 scope |

**Not implemented at all (documented modules with zero services):** Emergency Tickets (`/tickets…`), Notifications (`/notifications…`), Volunteer Blocks (`/blocks…`), Audit Logs (`/audit-logs`), real Activity History (`/activity/*`).

---

## 9. Contexts

- **`AuthContext`** — the only app context. Shape in §5. Modified this session to add `sessionExpired` and clear it on `login()`/`logout()`. Consumed via `useAuth()` (`hooks/use-auth.ts`). Server state is deliberately **not** in context (react-query owns it). `QueryClientProvider` is configured in `lib/query-client.ts` and mounted in `App.tsx`/`main.tsx`.

---

## 10. API Layer (`src/lib/api.ts`)

- **Shared client:** single axios instance, `baseURL` from `lib/env.ts` (`VITE_API_BASE_URL`, default `http://localhost:8000`).
- **Request interceptor:** injects `Authorization: Bearer <token>` from `utils/storage.ts`.
- **Response interceptor:** normalizes errors via `normalizeApiError`; on 401 calls the registered `setUnauthorizedHandler` callback.
- **Error normalization handles both contract envelopes:** `{ error: { code, message, details } }` (Phase-1 endpoints incl. auth/sessions) **and** `{ success:false, message, errors:[{code,details}] }` (Phase-2 modules); plus network errors → `{ code:'NETWORK_ERROR', status:0 }`.
- **Exports:** `api`, `normalizeApiError`, `isApiError`, `setUnauthorizedHandler`.
- **Changes this session:** none to `api.ts` itself; the 401 handler now also flips `AuthContext.sessionExpired`.
- **⚠️ Contract note for check-in:** `POST /attendance/check-in` is **multipart/form-data with a photo file** — do not send JSON/base64. Build a `FormData` in the attendance service.

---

## 11. Validation Layer

- **Pattern:** each domain has `src/lib/validations/<domain>.ts` exporting a Zod schema + inferred type; forms use `zodResolver`.
- **Synced schemas:** `auth.ts` (`loginSchema`), `event.ts` (`createEventSchema` — includes `superRefine` validating the boundary JSON string against `boundary_type`: GeoJSON Polygon, or ≥3 captured points).
- **Off-contract schemas (need rework):** `attendance.ts`, `reporting.ts`, `activity.ts` mirror the invented models.
- **Error rendering:** field errors via `FormMessage`; form/submit errors via `Alert` + `getAuthErrorMessage`.
- **Submission flow:** `form.handleSubmit(onSubmit)` → on valid, page transforms values (e.g. `EventCreatePage` parses the boundary JSON string into an object) → calls the mutation → success navigates / failure surfaces via `error` prop.

---

## 12. UI Changes (this session)

- New shadcn `Alert` (semantic variants) and `Form` primitives.
- Login screen: real form, loading button, inline error alert, expired-session warning banner.
- `AdminEventsPage`: removed stats cards + pagination + edit/delete; added status filter (All/Scheduled/Open/Closed) and a **Close** action on open sessions.
- `EventForm`: rebuilt around contract fields (purpose, date, schedule, grace, `boundary_type` select, GeoJSON/points textarea, monitoring timing).
- `EventDetailPage`: shows config + monitoring settings + a **check-ins table** (member, time, distance, GPS accuracy, final status) + Close button; removed edit/delete.
- `EventCard`: trimmed to contract list fields (title, status, date/time) + View/Close.

---

## 13. Files Changed (this session)

| File | Created/Modified/Deleted | Purpose |
|---|---|---|
| `AI_HANDOFF.md` | Created | This handoff |
| `src/components/ui/form.tsx` | Created | shadcn RHF field wrappers |
| `src/components/ui/alert.tsx` | Created | Alert with semantic variants |
| `src/lib/validations/auth.ts` | Created | `loginSchema` |
| `src/lib/error-messages.ts` | Created | `getAuthErrorMessage` |
| `src/hooks/use-login.ts` | Created | Login mutation |
| `src/contexts/AuthContext.tsx` | Modified | Added `sessionExpired` |
| `src/pages/LoginPage.tsx` | Modified | Real RHF+Zod login |
| `src/types/event.ts` | Modified (rewritten) | Contract session model |
| `src/services/event-service.ts` | Modified (rewritten) | `/sessions` endpoints |
| `src/hooks/use-events.ts` | Modified (rewritten) | list/detail queries |
| `src/hooks/use-event-mutation.ts` | Modified (rewritten) | create/close mutations |
| `src/lib/validations/event.ts` | Modified (rewritten) | `createEventSchema` |
| `src/lib/validations/event.test.ts` | Modified (rewritten) | schema tests |
| `src/lib/event-utils.ts` | Modified (rewritten) | status helpers (scheduled/open/closed) |
| `src/lib/event-utils.test.ts` | Modified (rewritten) | util tests |
| `src/components/events/EventForm.tsx` | Modified (rewritten) | contract create form |
| `src/components/common/EventCard.tsx` | Modified (rewritten) | summary card |
| `src/pages/admin/AdminEventsPage.tsx` | Modified (rewritten) | list + close |
| `src/pages/admin/EventCreatePage.tsx` | Modified (rewritten) | create + transform |
| `src/pages/admin/EventDetailPage.tsx` | Modified (rewritten) | detail + check-ins + close |
| `src/routes/AppRoutes.tsx` | Modified | removed edit route |
| `src/pages/admin/EventEditPage.tsx` | Deleted | no update endpoint |
| `src/components/common/BoundaryInput.tsx` | Deleted | radius model removed |

---

## 14. Testing Performed

- **TypeScript:** `tsc --noEmit` — **clean** (strict mode).
- **Production build:** `vite build` — **succeeds** (~471 KB JS / ~140 KB gzip, ~27 KB CSS).
- **Unit tests:** `vitest run` — **275 passing / 16 files** (down from 282 because obsolete radius-model event tests were replaced with contract tests).
- **Browser (manual):** login page rendered and inspected in the dev preview; client-side validation exercised. No end-to-end flows — **no backend is running**.
- **⚠️ Caveat:** tests mock the network. A green suite verifies component/util logic, **not** contract conformance. Contract correctness here was verified by manual endpoint/field comparison against `API_contract.md`, not by tests.

---

## 15. Known Issues

- **No backend running** — every real request is unverified end-to-end. `VITE_API_BASE_URL` defaults to `http://localhost:8000`.
- **4 slices off-contract** (attendance, monitoring, reporting, activities) — they will 404/error against a compliant backend.
- **`MemberCheckInPage` calls `GET /sessions/{id}`** (admin-only) via `useEvent` — a member would get 403. Must source the event from the open-sessions list.
- **Check-in evidence is wrong shape** — sends JSON base64; contract requires **multipart photo file**.
- **Monitoring (Phase 2) and Activities (Phase 3)** are out of the documented Phase-1 scope; their presence is scope creep to be resolved (fix-to-contract vs remove/defer).
- **Boundary input is a raw JSON textarea** — a map-based polygon drawing tool is a planned enhancement.
- **`KIRO_HANDOFF.md` is inaccurate** and should be treated as historical only.
- **React Router v7 future-flag warnings** appear in tests (non-blocking).

---

## 16. Remaining Work

**Milestone 2 — Authentication:** ✅ Complete (contract-synced).
**Milestone 3 — Sessions/Events:** ✅ Complete (contract-synced). Optional: map-based boundary editor.

**Milestone 4 — Attendance / Check-in (NEXT):**
- [ ] `attendance-service`: `POST /attendance/check-in` (multipart: `session_id,lat,lng,gps_accuracy_meters,photo`) + `GET /attendance/history`.
- [ ] `types/attendance.ts`: statuses `present/late/pending_verification/rejected`; check-in request/response per contract; history item `{session_id,session_title,check_in_time,final_status}`.
- [ ] `MemberCheckInPage`: source open sessions from `GET /sessions`; capture GPS + **live** photo; submit multipart; handle `OUTSIDE_BOUNDARY`/`SESSION_NOT_OPEN`/`DUPLICATE_CHECK_IN`/`pending_verification`.
- [ ] `MemberAttendanceHistoryPage`: `GET /attendance/history`.
- [ ] Remove `AdminAttendancePage` + route (admin check-ins already on session detail); remove fabricated check-out/current/summary/record calls.
- [ ] Rewrite `validations/attendance.ts` + tests.

**Milestone 5 — Reporting:** rewrite to sync endpoints (`/reports/{attendance,presence,volunteers,events}`, `/reports/export` CSV/XLSX, `/reports/attendance.xlsx`); remove async export/polling, metrics, insights, PDF/JSON.

**Phase 2 — Presence Monitoring:** decide fix-to-contract (`/presence/*`, uppercase states) vs defer/remove.

**Phase 3 — Activities:** decide implement read-only history (`/activity/*`) vs remove fabricated CRUD.

**Not started (documented modules):** Emergency Tickets, Notifications, Volunteer Blocks, Audit Logs.

---

## 17. Next Development Step

**Continue with Milestone 4 — Attendance / Check-in.**

- **Inspect first:** `D:\ITH_attendance_docs-main\API_contract.md` → *Attendance / Check-in* (`POST /attendance/check-in`, `GET /attendance/history`); then `src/services/event-service.ts` + `src/types/event.ts` (the reference pattern for a synced slice); then the off-contract files to rewrite: `attendance-service.ts`, `types/attendance.ts`, `MemberCheckInPage.tsx`, `MemberAttendanceHistoryPage.tsx`, `use-attendance*.ts`, `validations/attendance.ts`, `AdminAttendancePage.tsx`. Reusable as-is: `CameraCapture.tsx`, `LocationCapture.tsx`, `use-camera.ts`, `use-geolocation.ts`.
- **Implement next:** the check-in multipart flow (highest value + core product requirement: live photo + GPS evidence).
- **Risks:** camera/geolocation are browser-permission-gated and need HTTPS or `localhost`; multipart file upload via axios `FormData`; **live-capture-only** (no gallery upload) is a hard product rule; timezone handling on datetime inputs.
- **Dependencies:** `axios` FormData; existing camera/geo hooks; a compliant backend for real verification (mock until then).
- **Recommended order:** (1) types + validations, (2) service (multipart + history), (3) hooks, (4) MemberCheckInPage, (5) history page, (6) remove AdminAttendancePage + route, (7) `tsc`/build/tests, (8) contract re-verify.

---

## 18. Notes for Claude Code

**Completed this session:** Auth (Milestone 2) built for real and verified against the contract; full service-layer audit; Sessions/Events (Milestone 3) rewritten to the contract and verified; two dead files deleted; one detail-page fidelity fix.

**Important decisions (preserve):**
- Endpoint base path is **`/sessions`** (contract-literal) — do not switch to `/events`.
- Enum casing follows the **contract wire format**: lowercase for core (`admin/member`, `scheduled/open/closed`, `present/late/pending_verification/rejected`), UPPERCASE for Phase-2 modules (presence `CHECK_IN…`, tickets, notifications `UNREAD/READ`, blocks `ACTIVE…`), and `GEOJSON/CAPTURED_POINTS` for boundary type.
- The contract is the source of truth. **Invent nothing.** If a feature isn't in the contract, flag it — don't build an endpoint for it.
- Success envelopes differ by endpoint: Phase-1 (auth/sessions) return **bare objects**; Phase-2 modules wrap in `{success,message,data}`. `lib/api.ts` already normalizes both error envelopes.

**Coding conventions (match these):**
- Files: kebab-case for non-components (`use-events.ts`, `event-service.ts`), PascalCase for components/pages.
- Imports use the `@/` alias.
- Service = `export const xService = { async method(){ const {data} = await api.get(...); return data } }` — always through `lib/api.ts`, never raw axios/fetch.
- Hooks wrap react-query; queries `enabled: !!id`; mutations `useMutation<Res, ApiError, Vars>`.
- Errors: use `isApiError()`; user copy via `error-messages.ts`.
- Forms: shadcn `Form` + `zodResolver`; schema + inferred type exported from `lib/validations/*`.

**Do NOT change:**
- The Auth and Sessions slices (contract-synced) unless the contract changes.
- `lib/api.ts` client/interceptor design and the dual-envelope normalization.
- TypeScript strict mode; the folder structure; localStorage-token-only storage.
- The `/sessions` decision.

**Still requires implementation:** Attendance (next), Reporting, and a scope decision on Monitoring (Phase 2) + Activities (Phase 3); plus the four unbuilt modules (Tickets, Notifications, Blocks, Audit).

**Assumptions to preserve:** backend is authoritative for all business rules; only `admin`/`member` roles exist; dates are ISO 8601; tokens can expire (handle 401); photo evidence must be **live-captured** and uploaded as a **multipart file**.

---

## 19. Overall Progress (honest)

**Completed (contract-synced):**
- ✅ Milestone 1 — Foundation
- ✅ Milestone 2 — Authentication
- ✅ Milestone 3 — Sessions/Events

**Partial / off-contract (UI exists, does not conform):**
- ⚠️ Attendance, Reporting

**Off-contract + out of documented scope:**
- ⚠️ Monitoring (Phase 2), Activities (Phase 3)

**Not started:** Emergency Tickets, Notifications, Volunteer Blocks, Audit Logs.

**Estimated frontend completion (contract-conformant): ~30%.**
Rationale: of the Phase-1 contract surface (auth, session CRUD/close, check-in, attendance history, report export), **2 of ~5 capabilities are contract-correct**. Raw UI coverage is higher, but ~4 of 6 slices need rework to conform. This is a deliberate, honest downgrade from the previous document's "85% / production ready."

**Build health (last verified):** `tsc` clean · `vite build` green · `vitest` 275/16 green (mocked).
