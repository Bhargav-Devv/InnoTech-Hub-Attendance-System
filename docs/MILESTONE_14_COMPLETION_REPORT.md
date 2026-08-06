# Milestone 14 — Member Activities & Progress Tracking · Completion Report

**Date:** 2026-08-04
**Scope:** Milestone 14 only (`frontend_todo (1).md`)
**Outcome:** Complete — all in-scope, implementable items done and verified. Two items intentionally left unchecked (backend-dependent / doc set not in repo). See *Honest exclusions*.

---

## 1. Method

Per the standing strategy, this milestone was first **audited against the actual codebase** (not the prior-session docs) before writing any code. A prior session had already implemented most of Milestone 14 (pages, hooks, services, reusable components, routing, navigation) as part of the Section-6 Activity Layer work — but the Milestone 14 checklist in `frontend_todo (1).md` was never marked, and a few genuine gaps remained.

Every checklist item was categorised, the real gaps were closed with **additive, backward-compatible** changes, and only fully-satisfied items were checked off.

## 2. Starting state (audit result)

| Area | Status before this session |
| --- | --- |
| My Activities page (`MemberActivitiesPage`, `/member/my-activities`) | ✅ Implemented (list, filter, pagination, loading/empty/error) |
| Member Activity Details (`MemberActivityDetailPage`) | 🟡 Implemented, but progress timeline was a self-labeled *placeholder* |
| Activity Start (`useStartActivity` + confirm dialog) | ✅ Implemented |
| Progress Updates (`ProgressUpdateForm`, `useSubmitProgressUpdate`) | ✅ Implemented |
| Reusable Progress Timeline (`ActivityProgressTimeline`) | 🟡 Existed, but could not display associated evidence |
| Activity History (`MemberActivityHistoryPage`, `useActivityHistory`) | ✅ Implemented |
| Service layer (`startActivity`, `submitProgressUpdate`, `getActivityProgress`, `getActivityHistory`) | ✅ Implemented |
| Tests for the above | ❌ **None existed** |

Estimated completion at audit: **~90% of features, ~5% of the Verification checklist.**

## 3. Gaps closed this session

### Feature gaps
1. **Reusable timeline could not show evidence.** `ActivityProgressTimeline` now accepts optional per-update `evidence` and renders it through the existing `EvidenceDisplay` component. New exported type `ProgressTimelineUpdate`. Fully backward-compatible (evidence is optional).
   → completes *Progress Timeline → Display associated evidence*.
2. **Detail page used an ad-hoc placeholder timeline.** `MemberActivityDetailPage` now renders the reusable `ActivityProgressTimeline`, fed by a memoised mapping of the backend `Progress` record (milestone completions → read-only entries; single-record fallback). Removed the bespoke placeholder block.
   → completes *Member Activity Details → Display progress timeline* using the shared component.
3. **My Activities had no latest-progress indicator.** Added an accessible progress bar (`role="progressbar"`, `aria-valuenow`) derived from the assignment's real `hours_completed / hours_estimated` via `calculateAssignmentProgress`. Also corrected a mislabeled category chip (Calendar-icon raw enum → `Tag` icon + `getCategoryLabel`).
   → completes *My Activities → Display latest progress*.

### Fixes surfaced during browser verification (against the mock backend)
4. **Assignment status showed "Unknown".** `MemberActivitiesPage` was rendering the status with the *activity*-status helpers (`getActivityStatusLabel/Color`), which return "Unknown" for `pending`/`accepted`. Switched to the correct `getAssignmentStatusLabel/Color` (and dropped a stray `text-white`). Verified in-browser: the badge now reads "Accepted"/"Pending". A regression test guards it.
   → makes *My Activities → Display assignment status* actually correct.
5. **My Activities → details navigation 404'd.** Cards linked to `/member/activities/{assignment.id}`, but that route resolves an **activity** id. Now navigates with the activity id; verified the detail page (activity, assignment status, reusable timeline, start workflow, evidence) renders end-to-end.
   → makes the *My Activities → Member Activity Details* flow work.

### Test gaps (Verification checklist)
6. `src/services/activity-management-service.test.ts` — extended with `startActivity`, `getActivityProgress`, `submitProgressUpdate`, and `getActivityHistory` (2 cases).
7. `src/components/activities/ActivityProgressTimeline.test.tsx` — **new** (6 tests): chronological ordering, timestamps/descriptions/status/author, associated-evidence rendering, loading, empty, error+retry.
8. `src/hooks/use-member-progress.test.tsx` — **new** (5 tests): `useStartActivity` and `useSubmitProgressUpdate` (service call + cache invalidation), `useMemberActivities` (user-scoped fetch + no-fetch without a user id), `useActivityHistory`.
9. `src/pages/member/MemberActivitiesPage.test.tsx` — **new** (5 tests): loading/empty/error, list render (title/priority/status/latest-progress), status-label regression guard, status filtering.

## 4. Files touched

**Modified (4)**
- `src/components/activities/ActivityProgressTimeline.tsx`
- `src/components/activities/index.ts`
- `src/pages/member/MemberActivityDetailPage.tsx`
- `src/pages/member/MemberActivitiesPage.tsx`

**Added (3 test files) + extended (1)**
- `src/components/activities/ActivityProgressTimeline.test.tsx`
- `src/hooks/use-member-progress.test.tsx`
- `src/pages/member/MemberActivitiesPage.test.tsx`
- `src/services/activity-management-service.test.ts` (extended)

No existing working code was rewritten; no backend behaviour was faked; no shared component changed in a breaking way (the only shared-component change — `ActivityProgressTimeline` — is purely additive).

## 5. Verification results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| Lint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Tests | `npm run test` | ✅ **53 files / 683 tests** passing (was 50 / 662) |
| Build | `npm run build` | ⚠️ See note |
| Browser (mock backend) | `npm run dev:mock` | ✅ My Activities (latest-progress bars, category, status) and Member Activity Details (reusable timeline, start workflow, evidence) render and navigate correctly |

**Build note.** `npm run build` intentionally fails at config load because the committed `.env` sets `VITE_API_BASE_URL=http://localhost:8000`, and `vite.config.ts`'s `assertProductionEnv` refuses a production build with a localhost/http API URL. This is a **pre-existing environment guard, unrelated to Milestone 14.** Building with a valid origin succeeds:

```bash
VITE_API_BASE_URL="https://api.example.com" npx vite build   # ✓ built in ~6s
```

The `MemberActivityDetailPage` chunk grew (~23 kB) as expected now that it pulls in the reusable timeline.

## 6. Honest exclusions (left unchecked in the roadmap)

- **My Activities → Display associated event.** The member-assignment payload carries no event linkage (activities in this system are standalone; events are attendance sessions). Rather than fabricate an event, the card shows the real activity *category*. Requires a backend field before it can be shown truthfully.
- **Verification → Test Activity Details.** No dedicated render test for `MemberActivityDetailPage` was added (it would require mocking ~8 hooks). Its behaviour is covered indirectly by the start-hook, progress-hook, and timeline-component tests. Left unchecked to stay honest.
- **Verification → Cross-check implementation with documentation.** The referenced spec docs (`frontend_ui_spec.md`, `frontend_routing.md`, `frontend_state_management.md`, `frontend_component_guidelines.md`, `frontend_design_system.md`, `rules_frontend.md`, `API_contract.md`) are **not present in this repository**. Consistent with the Milestone 12 and 13 verification blocks, which also left this item unchecked.

## 7. Backend readiness

The frontend integration is fully prepared against the documented endpoints; the separate backend repo must serve them:

- `POST /assignments/{id}/start`
- `GET /activities/{id}/progress`
- `POST /activities/{id}/progress`
- `GET /activity/{user_id}` (activity-history shape)

The dev **mock server** (`mock-server/server.js`) does not yet implement these four routes. This does not block the milestone — the frontend calls the correct contract endpoints and the real backend is authoritative — but see the handoff report for the dev-experience follow-up.

---

**Stop point:** Milestone 14 is complete. Milestone 15 (Evidence & Offline Synchronization) is the next milestone and was **not** started.
