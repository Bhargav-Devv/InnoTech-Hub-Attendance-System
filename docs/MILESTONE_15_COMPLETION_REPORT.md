# Milestone 15 — Evidence & Offline Synchronization · Completion Report

**Date:** 2026-08-04
**Scope:** Milestone 15 only (`frontend_todo (1).md`)
**Outcome:** Complete — all implementable items done and verified. Two items intentionally left unchecked (out-of-scope offline feature + doc set not in repo). See *Honest exclusions*.

---

## 1. Method

Audited every Milestone 15 checklist item against the actual codebase before writing code. Most of the milestone (capture, limits, upload, gallery) was already implemented in a prior session; the offline→sync machinery existed at the unit level but was **never wired into a screen**, and **Lost Evidence handling was absent**. Real gaps were closed with additive, backward-compatible changes; only fully-satisfied items were checked off.

## 2. Starting state (audit result)

| Area | Status before this session |
| --- | --- |
| Evidence Capture (`EvidenceCapture`, `EvidencePreview`) | ✅ Implemented (camera/gallery/file, requirements, previews, removal) |
| Evidence Limits (`lib/evidence/file-validation`) | ✅ Implemented (10 photos / 2 videos / 60s / size, batch-aware, tested) |
| Evidence Upload (`UploadProgress`, `use-evidence-upload`) | ✅ Implemented (overall + per-file progress, states, failure) |
| Evidence Gallery (`EvidenceGallery`) | ✅ Implemented (photo/video, status badges, lightbox) |
| Offline storage (`lib/db/offline-db`, IndexedDB w/ ArrayBuffer) | ✅ Implemented + tested |
| Synchronization (`use-synchronization`, `evidence-service`) | 🟡 Built but **wired nowhere** — `useAutoSyncOnConnect` never mounted |
| Offline pending indicator (`OfflinePendingIndicator`) | 🟡 Rendered with `hasPending={false}` hard-coded; no real data |
| Lost Evidence | ❌ Types existed (`lost_evidence_count`, `is_lost`) but **no detection logic** |
| Tests for gallery / upload / sync-integration / lost | ❌ None |

Estimated completion at audit: **~78%** (Phases 1–4 done; Phases 5–7 built-but-inert; lost evidence missing).

## 3. Gaps closed this session

### Functional
1. **Lost Evidence detection** (`services/evidence-service.ts`). New exported pure helper `isPendingEvidenceAvailable(blob)`; `synchronizePendingWithFiles` now partitions pending records, **never uploads** ones whose bytes are gone, and reports them via `lost_evidence_count` + `errors[].is_lost`. No placeholder is created; nothing missing is marked submitted.
2. **Evict lost records after reporting** (`hooks/use-synchronization.ts`). Lost `local_id`s are deleted from IndexedDB alongside synced ones (they can never upload), so they don't linger as phantom "pending" forever.
3. **Wired the offline→sync loop into the member flow.** New reusable component **`components/evidence/EvidenceSyncStatus.tsx`**:
   - reads real pending evidence via `usePendingEvidenceQuery`,
   - renders `OfflinePendingIndicator` with accurate `hasPending` / `pendingCount` / `isSyncing`,
   - **auto-syncs on reconnect** (`useOnConnectivityChange` + `useSynchronization`, single-fire guard → "prevent duplicate synchronization"),
   - offers a manual **"Sync now"** while online with pending work,
   - surfaces **lost evidence** with a "Capture again" action.
   Wired into `MemberActivityDetailPage`, replacing the hard-coded `hasPending={false}` indicator.

### Accessibility
4. **Keyboard-accessible gallery thumbnails** (`EvidenceGallery`). Synchronized items are now real buttons (`role`, `tabIndex`, Enter/Space, `aria-label`, focus ring) so the lightbox opens from the keyboard; video playback already used native `<video controls>`.

### Tests
5. `services/evidence-service.test.ts` — extended: `isPendingEvidenceAvailable` + lost-evidence sync behavior (not uploaded, reported, not marked synced).
6. `components/evidence/EvidenceSyncStatus.test.tsx` — **new** (7): renders-nothing case, offline, manual sync, syncing, auto-sync on reconnect, lost-evidence + recapture.
7. `pages/member/evidence/UploadProgress.test.tsx` — **new** (6): overall %, counts, per-file labels, retry callback, success + partial-failure summaries.
8. `components/evidence/EvidenceGallery.test.tsx` — **new** (5): loading/empty/error, photo+video+badges+duration, keyboard-accessible thumbnail opens lightbox.

## 4. Files touched

**Modified (4)**
- `src/services/evidence-service.ts`
- `src/hooks/use-synchronization.ts`
- `src/components/evidence/EvidenceGallery.tsx`
- `src/pages/member/MemberActivityDetailPage.tsx`

**Added (5)**
- `src/components/evidence/EvidenceSyncStatus.tsx`
- `src/components/evidence/EvidenceSyncStatus.test.tsx`
- `src/components/evidence/EvidenceGallery.test.tsx`
- `src/pages/member/evidence/UploadProgress.test.tsx`
- `src/services/evidence-service.test.ts` (extended)

No working code was rewritten; no backend behavior was faked; the only shared-component change (`EvidenceGallery` a11y) is additive.

## 5. Verification results

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| Lint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Tests | `npm run test` | ✅ **56 files / 705 tests** passing (was 53 / 683) |
| Build | `npm run build` | ⚠️ See note |
| Browser (mock backend) | `npm run dev:mock` | ✅ Detail page renders the wired sync status; dispatching an `offline` event shows the live "You are offline … Changes will sync when connected" indicator |

**Build note (unchanged from M14).** `npm run build` intentionally fails at config load because the committed `.env` sets `VITE_API_BASE_URL=http://localhost:8000`, which `vite.config.ts`'s `assertProductionEnv` rejects. Pre-existing environment guard, unrelated to M15. Building with a valid origin succeeds:

```bash
VITE_API_BASE_URL="https://api.example.com" npx vite build   # ✓ built in ~6s
```

## 6. Honest exclusions (left unchecked in the roadmap)

- **Offline Pending State → Preserve supported pending progress updates locally.** The offline architecture (and its `PENDING_UPDATES_STORE`) targets **evidence**; `useSubmitProgressUpdate` has no offline branch, so progress-update text is not preserved offline. Implementing it would add offline handling to the progress mutation + a sync path for updates — a separate, larger change. Left unchecked rather than claimed.
- **Verification → Cross-check implementation with documentation.** The referenced spec docs (`frontend_ui_spec.md`, `API_contract.md`, etc.) are not present in this repository. Consistent with the Milestone 12–14 verification blocks.

## 7. Backend readiness

Frontend integration is prepared against the documented endpoints; the separate backend must serve them:
- `POST /activities/{id}/evidence` (multipart) — used for both online upload and reconnect sync.
- `GET /activities/{id}/evidence`.

The dev **mock server** implements `GET`/`POST /activities/:id/evidence` but does not persist uploaded files, so a full offline→reconnect→gallery round-trip isn't demonstrable there. This does not block the milestone — the frontend calls the correct contract endpoints and the real backend is authoritative.

---

**Stop point:** Milestone 15 is complete. Milestone 16 (Submission, Review & Resubmission) is next and was **not** started.
