# Frontend Integrity Report (Phase 3)

> **Read-only.** Verification via `tsc --noEmit`, `eslint .`, `vitest run` (no `vite build`, to avoid writing `dist/`). No files changed.
> **Date:** 2026-07-29

## Toolchain results (ground truth)
| Check | Result |
|---|---|
| TypeScript (`tsc --noEmit`) | ✅ **Clean** — 0 errors (strict mode) |
| ESLint (`eslint .`) | ✅ **Clean** — 0 errors, 0 warnings |
| Unit tests (`vitest run`) | ✅ **210 passed / 15 files** |

Because `tsc` resolves every module (incl. the `@/` alias from `tsconfig.json` + `vite.config.ts`), there are **no broken imports, missing files, invalid TS references, or missing providers** that would break compilation.

## Structural checks
- **Path alias `@/`** → `src/` — configured and resolving. ✅
- **Providers** (`App.tsx`): `QueryClientProvider › BrowserRouter › AuthProvider › ToastProvider › AppRoutes`. All context consumers (`useAuth`, `useToast`) are within their providers. ✅
- **Routes ↔ components**: every `<Route element={…}>` target resolves (tsc-clean). ✅
- **Dependencies**: no missing deps (tsc/eslint/tests all execute).

## Registered routes (`src/routes/AppRoutes.tsx`)
`/`, `/login`, `/admin`, `/admin/events`, `/admin/events/new`, `/admin/events/:id`, `/admin/events/:eventId/monitoring`, `/admin/events/:eventId/report`, `/admin/events/:eventId/tickets`, `/admin/notifications`, `/member`, `/member/check-in/:eventId`, `/member/attendance`, `/member/notifications`, `/unauthorized`, `*`.

## Issues found (non-build-breaking)

### 1. Unreachable pages — **Activity History is built but NOT routed** ⚠️ (High confidence)
`src/pages/admin/AdminActivityHistoryPage.tsx` and `src/pages/member/MemberActivityHistoryPage.tsx` exist and compile, and `activity-service.ts` + `use-activity*` + `components/activities/ActivityHistoryList.tsx` back them — but **no `/activity` route is registered**. These pages are currently **unreachable** (dead/unreachable code). Evidence: no `activity` path in `AppRoutes.tsx`.

### 2. Dead type — `EarlyCheckoutStatus` in `src/types/attendance.ts` (High)
`export type EarlyCheckoutStatus = 'pending' | 'approved' | 'rejected'` remains after the early-checkout→tickets migration. Unused (no importers); harmless but dead.

### 3. Discoverability of routed admin sub-pages (Medium)
`/admin/events/:eventId/{monitoring,report,tickets}` are registered and reachable by URL, but I found no in-UI navigation link to them from the session views (they appear to rely on direct URLs). Not a build issue; a UX/reachability gap.

### 4. Repo hygiene (Low)
Committed `dist/`, and scratch files `test-imports.ts`, `test_out.log`, `test_output.txt`. Not integrity failures.

## Verdict
**Frontend integrity: PASS** for compilation/lint/tests. Two real correctness gaps: the **unrouted Activity History feature** and a **dead type**; plus discoverability and hygiene nits. None break the build.
