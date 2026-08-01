# Architecture Review Report (Phase 6)

> **Read-only.** Evidence: `src/` layering, `lib/api.ts`, services, hooks, contexts.
> **Date:** 2026-07-29

## Layering — ✅ Sound
`UI (pages/components) → hooks (react-query) → services → shared axios client (lib/api.ts) → API`.
- **API layer is separated from UI.** No page/component calls `axios`/`fetch` directly; all go through `src/services/*` which use the single `api` instance. ✅ (verified: no raw `axios`/`fetch` in pages/components.)
- **Error handling centralized** in `lib/api.ts` (`normalizeApiError`, `isApiError`, `setUnauthorizedHandler`) — dual envelope handling; 401 → auth reset. ✅
- **Services return typed data**; hooks wrap `useQuery`/`useMutation`; components consume hooks. Consistent. ✅

## State management — ✅ Appropriate
- **Server state** → TanStack Query (`query-client.ts`). **Auth** → React Context (`AuthContext`). **Toasts** → small `ToastProvider`. This split is correct; no global store overkill. ✅

## Security-sensitive logic — ✅ None in frontend
- No password hashing, token signing, or authorization decisions computed in the frontend. JWT is issued by the backend; the client only stores it (localStorage) and attaches it. `RoleRoute` gates UI by role, but the backend remains authoritative (contract endpoints enforce roles). ✅
- Note: token in `localStorage` is a deliberate, documented trade-off (XSS exposure) — acceptable and out of scope to change here.

## Business logic placement — ⚠️ One real concern
**`monitoring-service.ts` performs backend-shaped derivation in the frontend.** Evidence:
- `aggregatePresenceToEventMonitoring()` computes `present_count`/`absent_count`/`completed_count`, `elapsed_seconds`, and event-level status from raw `/presence` events.
- `groupPresenceByStatus()` derives per-participant presence groupings.
- `calculateTotalPresentDuration()` computes durations.
- It **fabricates display data** the API doesn't return: `Participant ${id.slice(0,8)}` names, `status:'active'`, invented event names.

This is **aggregation/analytics that ideally belongs on the backend** (the contract even defines `/reports/presence` for presence stats). The frontend is synthesizing a dashboard model from row-level events. It's presentation-adjacent but crosses into business derivation, and the fabricated names/durations can misrepresent real data. **Recommendation:** consume `/reports/presence` for stats and show only fields the API returns; drop client-side fabrication.

## Duplicated business rules — Low
- Validation is duplicated by design (client Zod + backend) — acceptable. `attendance-utils.calculateDistance` (Haversine) exists client-side but is not used for accept/reject decisions (the backend owns boundary validation) — acceptable as a display helper, though redundant.

## Dead / disconnected architecture
- **Activity History** feature (service/hooks/pages/component) is fully wired internally but **not routed** — a complete slice disconnected from the app graph.
- **Dead type** `EarlyCheckoutStatus` (`types/attendance.ts`).
- **Legacy monitoring view-model types** (`EventMonitoring`, `MonitoringSummary`, `PresenceHistory`, `TimelineEvent`) persist only to satisfy the aggregation shim; they don't mirror any contract response.

## Verdict
Architecture is **clean and conventional** (good layering, state split, centralized API/error handling, no security logic leakage). The **one substantive issue** is client-side presence **aggregation/fabrication** in `monitoring-service.ts`; plus **dead/disconnected code** (unrouted Activity History, dead type).
