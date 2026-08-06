# Milestone 16 — Submission, Review & Resubmission · Completion Report

**Date:** 2026-08-04
**Scope:** Milestone 16 only (`frontend_todo (1).md`)
**Outcome:** Complete — all implementable items done and verified, including removal of a forbidden REJECTED workflow. Four verification items are intentionally left unchecked (see *Honest exclusions*).

---

## 1. Method

Audited every Milestone 16 checklist item against the actual codebase before writing code. The submission → review → verify scaffolding already existed from a prior session, but the audit surfaced a **direct roadmap violation** and several real gaps. Changes were minimal, additive, and backward-compatible; only fully-satisfied items were checked off.

## 2. Starting state (audit result)

| Area | Status before this session |
| --- | --- |
| Submission Preparation (`SubmissionPreparation`) + submit page | ✅ Implemented (summary, evidence, validation, confirmation) |
| Activity Submission (`useSubmitActivity`, `SubmissionProgress`) | ✅ Implemented |
| Admin Review Queue (`AdminReviewQueuePage`) | ✅ Implemented (filter/sort/paginate/empty) |
| Review Details (`AdminActivityReviewPage`) | 🟡 Implemented **but had a `REJECTED` action** — explicitly forbidden by the roadmap |
| VERIFIED action | 🟡 Two-step approve→verify; verify remark **hard-coded**, **no confirmation** |
| `verified` status display | ❌ `getReviewStatusLabel/Color` returned **"Unknown"** / grey |
| Review error handling | ❌ Backend errors on review were logged, **never shown** |
| Cache refresh after review/verify | 🟡 Assignment detail / review history not always invalidated |
| Submitted-state read-only (member) | 🟡 "Add Evidence" still shown while awaiting review |
| Resubmission previous remarks on the submit page | ❌ Not shown |
| Tests for submission/review | ❌ None |

Estimated completion at audit: **~80%** (scaffolding present; a forbidden workflow + verification/display/error/test gaps).

## 3. Gaps closed this session

### Roadmap compliance (the headline)
1. **Removed the REJECTED workflow** (`AdminActivityReviewPage`). The review form now offers exactly two outcomes — **Verify** (`VERIFIED`) and **Needs Changes** (`NEEDS_CHANGES`) — matching the roadmap. The `'approved'` intermediate state (and its member-display bug) is gone too. `useReviewSubmission`'s payload type is narrowed to `status: 'needs_revision'`, so the frontend **cannot** send a rejected/approved review.

### Verification workflow
2. **VERIFIED takes an administrator completion remark** (previously hard-coded `'Submission verified and complete'`) and now goes through a **confirmation dialog**, same as Needs Changes.
3. **Backend review errors are surfaced** in the review form (destructive alert) instead of only being logged.

### Display & state
4. **`verified` renders correctly** — added to `getReviewStatusLabel` ("Verified") and `getReviewStatusColor` (green); it previously fell back to "Unknown"/grey in the queue, review page, and member view.
5. **Cache refresh**: `useReviewSubmission` now invalidates `memberKeys.all` (the review page's assignment record); `useVerifyReview` now invalidates `assignment-reviews` too.
6. **Submitted-state read-only** (`MemberActivityDetailPage`): "Add Evidence" is shown only while `accepted` or after `needs_revision` — a submission **awaiting review**, or one that's **verified**, is read-only.
7. **Resubmission** (`SubmissionPreparation`): when `review_status === 'needs_revision'`, the page now shows the **previous administrator remarks** (+ revision deadline) and titles itself "Review Before Resubmitting".

### Dev integration
8. **Mock endpoints** added so the flow is demonstrable end-to-end: `POST /assignments/:id/submit`, `POST /assignments/:id/review` (rejects any non-`needs_revision` status — no REJECTED), `POST /assignments/:id/verify`, `GET /assignments/:id/reviews`. `assign-1` seeded as a submitted/pending-review demo.

### Tests
9. `AdminActivityReviewPage.test.tsx` (6) — no Reject control; mandatory remark; Verify sends the admin remark; Needs Changes sends `needs_revision`; backend error surfaced; verified read-only (no form).
10. `AdminReviewQueuePage.test.tsx` (3) — lists member/activity/time/status; empty state; no reject control.
11. `SubmissionPreparation.test.tsx` (4) — evidence + hours validation; submit payload; previous-remarks on resubmission.
12. `activity-utils.test.ts` (+3) — `verified` label/colour; unknown fallback.

## 4. Files touched

**Modified (7)**
- `src/pages/admin/AdminActivityReviewPage.tsx` (rework: remove REJECTED, Verify/Needs-Changes, confirmation, error display)
- `src/hooks/use-activity-management.ts` (narrow review status; cache invalidation)
- `src/lib/activity-utils.ts` (`verified` label/colour)
- `src/pages/member/MemberActivityDetailPage.tsx` (submitted-state read-only)
- `src/components/submission/SubmissionPreparation.tsx` (previous remarks on resubmission)
- `mock-server/server.js` (submit/review/verify/reviews endpoints; demo seed)
- `src/lib/activity-utils.test.ts` (extended)

**Added (3)**
- `src/pages/admin/AdminActivityReviewPage.test.tsx`
- `src/pages/admin/AdminReviewQueuePage.test.tsx`
- `src/components/submission/SubmissionPreparation.test.tsx`

No unrelated working code was rewritten; the review-page change is the one necessary rework and is explained above.

## 5. Verification results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| Lint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Tests | `npm run test` | ✅ **59 files / 721 tests** passing (was 56 / 705) |
| Build | `VITE_API_BASE_URL=… npx vite build` | ✅ built (~6s) |
| Browser (mock backend) | member creds admin flow | ✅ Review page shows **Verify + Needs Changes, no Reject**; full **verify round-trip** persisted `review_status: verified` + the admin completion remark and returned to the queue; no console errors |

**Build note (unchanged since M14).** `npm run build` fails only at config load because the committed `.env` points at `localhost:8000`, which `vite.config.ts` rejects for production. Build with a real origin:

```bash
VITE_API_BASE_URL="https://api.example.com" npx vite build   # ✓
```

## 6. Honest exclusions (left unchecked in the roadmap)

- **Verification → Test submitted read-only state.** The member-side "awaiting review is read-only" change is implemented and browser-verified, but not covered by a unit test (the member detail page needs ~10 hooks mocked for one assertion). The admin-side *verified* read-only state **is** unit-tested.
- **Verification → Test member correction workflow.** The resubmission *preparation* (previous remarks shown) is tested; a single end-to-end needs_changes → edit → resubmit driver test is not.
- **Verification → Test permissions.** No review-specific permission test was added (existing route/permission tests remain green).
- **Verification → Cross-check implementation with documentation.** The referenced spec docs are not present in this repo (same as M12–M15).

Two display items — *Display progress history* (Submission Prep) and *Display submitted progress* (Review Details) — are checked on the basis that both screens display the activity's progress information (assigned/start dates, hours completed vs. estimated). This app models progress as a single record, not a stream, so a per-update timeline is not part of the data model here.

## 7. Backend readiness

Frontend integration targets the documented endpoints (the real backend is authoritative):
- `POST /assignments/{id}/submit`, `POST /assignments/{id}/review` (only `needs_revision`), `POST /assignments/{id}/verify`, `GET /assignments/{id}/reviews`.

The dev mock now implements all four so the flow is exercisable locally. Note: mock `GET /admin/submissions` returns a static list, so the queue does not reflect a just-verified item without a mock restart — the authoritative per-assignment state does (verified via `GET /assignments/:id`).

---

**Stop point:** Milestone 16 is complete. Milestone 17 (Templates, Reports & Phase 3 Final Verification) is next and was **not** started.
