# Changelog

All notable changes to the ITH Attendance frontend. Newest first.

The format is loosely [Keep a Changelog](https://keepachangelog.com/); the app
is pre-1.0 (`0.1.0`), so entries are grouped by the roadmap section they
delivered rather than by released version.

## [Unreleased]

Roadmap remediation, section by section (`frontend_todo.md`). Each landed as its
own commit with typecheck + lint + full test suite + production build green.

### Evidence & Offline Synchronization (Milestone 15)
- **Lost-evidence detection**: `evidenceService.synchronizePendingWithFiles` now
  detects pending records whose bytes are gone, reports them
  (`lost_evidence_count` / `is_lost`), never uploads them as placeholders, and
  evicts them from IndexedDB after informing the member (`useSynchronization`).
- **Offline → sync loop activated**: new reusable `EvidenceSyncStatus` wires the
  previously-inert pending indicator + auto-sync-on-reconnect + manual "Sync now"
  + lost-evidence recapture into `MemberActivityDetailPage` (which had a
  hard-coded `hasPending={false}` placeholder).
- **Accessibility**: synchronized `EvidenceGallery` thumbnails are now
  keyboard-operable buttons (role/tabIndex/Enter-Space/aria-label/focus ring).
- **Test coverage** added: lost-evidence service behavior, `EvidenceSyncStatus`,
  `UploadProgress`, and `EvidenceGallery`. Suite: 683 → 705 tests.

### Member Activities & Progress Tracking (Milestone 14)
- **Reusable Activity Progress Timeline** (`components/activities/ActivityProgressTimeline`)
  now renders associated evidence per update via `EvidenceDisplay` (additive
  `evidence` field + exported `ProgressTimelineUpdate` type).
- **Member Activity Details** now uses that reusable timeline (mapping the backend
  `Progress` record) instead of a bespoke placeholder block.
- **My Activities** cards gained an accessible latest-progress bar derived from the
  assignment's real hours data; the category chip is now correctly labeled; the
  status badge now uses the assignment-status helpers (was rendering "Unknown"
  for pending/accepted); and card navigation now targets the activity id (was
  404-ing the detail fetch).
- **Test coverage** added for the milestone: `ActivityProgressTimeline`,
  the member-progress hooks (`useStartActivity`, `useSubmitProgressUpdate`,
  `useMemberActivities`, `useActivityHistory`), the `MemberActivitiesPage`, and the
  M14 service methods (`startActivity`, `getActivityProgress`,
  `submitProgressUpdate`, `getActivityHistory`). Suite: 662 → 683 tests.

### Foundation & infrastructure (roadmap §1)
- **Framer Motion** wired for real (was a dependency imported nowhere):
  `lib/motion.ts` presets + app-wide `<MotionConfig reducedMotion="user">`.
- **Environment validation** (`lib/env.ts`): production builds are rejected —
  at build time and at runtime — when `VITE_API_BASE_URL` is missing, localhost,
  or non-HTTPS.
- **Backend connectivity/CORS probe** (`services/health-service.ts` + a dev-only
  `BackendStatusPanel`) turned a manual checklist step into a runnable check.
- Fixed `dev:mock` (missing `concurrently`) and the mock's `/me` vs `/auth/me`
  mismatch that logged users out on every refresh.
- Renamed `lib/validation/` → `lib/api-validation/` to stop colliding with the
  form-schema folder `lib/validations/`.

### Authentication (roadmap §2)
- **Cross-user data disclosure fixed**: logout / 401 / new-login now clear the
  React Query cache, so the previous account's data can't render for the next
  person on a shared device.
- **403 handled distinctly** from 401 (`FORBIDDEN` vs expired session) — no more
  login loop for a permission failure.
- **Mobile navigation**: added an accessible slide-over drawer to
  `DashboardShell`; below 768px the app previously had no navigation at all.

### Event management (roadmap §3)
- Event list gained search, date-range filter, sort and pagination
  (`lib/event-filters.ts`).
- Event detail gained a boundary map preview, attendance summary and timeline
  (`lib/event-detail-utils.ts`).
- **New Member Event View** — makes check-in reachable (the route existed but
  nothing linked to it).
- Fixed a silent blank screen on a failed load (non-exhaustive query states).

### Attendance (roadmap §4)
- **Check-in preparation** step with a privacy notice shown *before* any device
  permission prompt (verified: 0 geolocation calls before consent).
- Fixed **duplicate check-ins** (submit not disabled while pending).
- Success screen now shows the recorded outcome, timestamps, distance, accuracy
  and the backend's `flag_reason`.
- Attendance history: search / filter / sort / pagination.
- Admin session check-ins: search / filter / refresh / server-side export
  (`lib/download.ts`).

### Presence monitoring (roadmap §5)
- **The feature had no data source** — added `usePresenceHeartbeat` +
  `PresenceReporter` (`POST /presence/location`), surfaced to the member.
- Collapsed three duplicate polls into one (`usePresenceMonitoring` +
  `lib/presence-aggregation.ts`); fixed a churning refresh timer.
- Replaced a hardcoded `'healthy'` indicator and absent alerts with derived ones.

### Reporting (roadmap §7)
- **New reporting hub** (`AdminReportingHubPage`) surfaces the events /
  attendance / presence / volunteers report endpoints — three of four had hooks
  but no UI.
- Unified export (`useReportExport` + `ReportExportBar`) for any report type;
  de-hardcoded and fixed the sync-URL-revoke bug in `ExportDialog`.

### Notifications (roadmap §8)
- **Category model** (`lib/notification-categories.ts`) maps raw types to seven
  human categories; the center filters and groups by them.
- **Persistent critical toasts** — action-required notifications no longer
  vanish after five seconds.
- Fixed a latent 404 (emergency notifications routed to a non-existent route).

### Activity management (roadmap §6)
- **New activity edit page** (`AdminActivityEditPage`) — the Edit button
  previously 404'd; draft-only rule enforced on the route.
- Admin nav exposed all areas (was 3 of ~20 routes reachable).
- Removed 3 orphaned dead pages carrying broken links; extracted a shared
  `ActivityForm` for create + edit.

### Quality & testing (roadmap §10, §11)
- Accessibility: labelled 9 unlabelled `<select>` filters and an icon button;
  gave `ExportDialog` real dialog semantics (role, `aria-modal`, Escape, backdrop).
- Route-based code splitting confirmed (95 per-route chunks; main 45 kB gzip).
- Test suite grew from ~247 to **638** passing; added contract-endpoint,
  permission-guard and workflow-integration tests.

### Deployment & docs
- Added `Dockerfile`, `deploy/nginx.conf` (security headers), and GitHub Actions
  CI — none existed.
- Added `docs/ARCHITECTURE.md`, `docs/DEPLOYMENT.md`,
  `docs/BACKEND_REQUIREMENTS.md`, `docs/MODERNIZATION_ROADMAP.md`; refreshed
  `README.md` and `SECURITY.md`.

## [0.1.0] — Phase 3 baseline

Milestones 1–17 (foundation through templates/reports) as delivered before this
remediation pass. See `docs/PHASE_3_IMPLEMENTATION_SUMMARY.md`.
