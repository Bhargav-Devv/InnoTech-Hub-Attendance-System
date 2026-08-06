# Milestone 14 — Handoff Report

**Date:** 2026-08-04
**From:** Milestone 14 verification & gap-closure pass
**To:** Next implementer (Milestone 15 — Evidence & Offline Synchronization)

---

## TL;DR

Milestone 14 (Member Activities & Progress Tracking) is **complete and verified**. The bulk of it was already built in a prior session; this pass closed the three real gaps (reusable timeline evidence, detail-page timeline wiring, latest-progress indicator), added the missing test coverage, and marked the roadmap. `typecheck`, `lint`, and the full test suite (682 tests) are green.

## What changed (quick map)

| File | Change |
| --- | --- |
| `src/components/activities/ActivityProgressTimeline.tsx` | Optional per-update `evidence` (rendered via `EvidenceDisplay`); new exported `ProgressTimelineUpdate` type |
| `src/components/activities/index.ts` | Re-export `ProgressTimelineUpdate` |
| `src/pages/member/MemberActivityDetailPage.tsx` | Reusable timeline replaces the placeholder; `timelineUpdates` memo maps the backend `Progress` record |
| `src/pages/member/MemberActivitiesPage.tsx` | Accessible latest-progress bar (hours-based); category chip fixed; status badge now uses assignment-status helpers (was "Unknown"); card links now target the activity id (was 404-ing details) |
| `+ 3 test files, + service-test extension` | Timeline component, member-progress hooks, My-Activities page, and 5 service-method cases |

## How to run / verify

```bash
npm run typecheck        # 0 errors
npm run lint             # 0 errors, 0 warnings
npm run test             # 53 files, 682 tests

# Production build guard: default fails on the localhost .env. Build like this:
VITE_API_BASE_URL="https://api.example.com" npx vite build
```

To exercise the member flow against the mock backend:

```bash
npm run dev:mock         # starts mock-server (:8000) + Vite
# log in as a member (see mock-server/README.md), then visit:
#   /member/my-activities        → My Activities
#   /member/activities/:id        → Member Activity Details (start / progress / timeline)
#   /member/history               → Activity History
```

## ⚠️ Known gaps / follow-ups

1. **Mock server is missing 4 Milestone-14 routes.** The frontend calls the correct contract endpoints, but `mock-server/server.js` does not implement them, so the *local mock* experience for start/progress/history is incomplete:
   - `POST /assignments/:id/start`
   - `GET /activities/:id/progress`
   - `POST /activities/:id/progress`
   - `GET /activity/:userId`
   
   The real backend (separate repo) is authoritative and must serve these. **Recommended follow-up:** add these routes to the mock server for a complete dev/demo loop. This was deliberately *not* done here to avoid faking backend behaviour inside the app; adding them to the dedicated mock tool is safe and is a good first task if you want a full local walkthrough.

2. **"Display associated event" (My Activities) is backend-dependent.** The assignment payload carries no event linkage. If product wants the event shown on assignment cards, the backend must include `event_id`/`event_title` on the member-assignment response; then surface it in `MemberActivitiesPage` next to the category chip.

3. **No render test for `MemberActivityDetailPage`.** Covered indirectly. If you want the checkbox, add a page test that mocks `useActivity`, `useMemberAssignments`, `useActivityProgress`, `useStartActivity`, `useSubmitProgressUpdate`, `useEvidenceGalleryQuery`, `useOfflineState`, and the accept/decline mutations.

4. **Spec-doc cross-check pending.** `frontend_ui_spec.md`, `frontend_routing.md`, etc. are not in this repo. If/when they land, cross-check M12–M14 against them (the M12/M13 verification blocks also carry this item open).

## Architecture notes for Milestone 15

Milestone 15 (Evidence & Offline Synchronization) will build directly on pieces touched here — read these first:

- **Reusable evidence UI already exists:** `EvidenceDisplay` (activities), `EvidenceGallery` / `EvidencePreview` / `OfflinePendingIndicator` (`src/components/evidence/`). The timeline now consumes `EvidenceDisplay` — keep its `{ id, filename, file_type, file_size?, upload_date?, url? }` shape stable, or update both call sites.
- **Evidence upload + offline plumbing:** `src/hooks/use-evidence-upload.ts`, `use-offline-state.ts`, `use-synchronization.ts`, and `src/lib/db/offline-db.ts` (IndexedDB) already exist and are tested. Milestone 15 is largely wiring/limits/UX on top of these.
- **Progress data model caveat:** the backend `Progress` record is a *single* record (with optional `milestone_completions`), not a list of discrete update events. `MemberActivityDetailPage` maps it to timeline entries. If the backend later exposes a true progress-update feed, feed that array straight into `ActivityProgressTimeline` (it already sorts newest-first and renders per-update evidence).

## Guardrails honoured

- No working code rewritten; the only shared-component change is additive and backward-compatible.
- No backend functionality faked; frontend integration prepared against the documented contract.
- Only fully-satisfied roadmap items were checked; backend-dependent and doc-dependent items left open and documented.

**Next milestone:** Milestone 15 — Evidence & Offline Synchronization (not started).
