# Architecture

React 18 + TypeScript SPA built with Vite. The FastAPI backend lives in a
separate repository; this app talks to it over HTTP and holds no server logic.

## Layering

Strictly one direction — a layer may only import from the ones below it.

```
pages/ · components/        UI. Rendering and local interaction only.
        ↓
hooks/                      React Query bindings, app state, permission checks.
        ↓
services/                   Endpoint shapes. One module per API domain.
        ↓
lib/api.ts                  The ONLY HTTP client. Auth, timeout, retry, errors.
        ↓
lib/validation/             Runtime contract enforcement at the boundary.
```

**Rule:** no component or hook may call `axios`/`fetch` directly. Everything
goes through a service so auth, retry, error normalisation, and validation
apply uniformly and in one place.

## Directory map

| Path | Responsibility |
|---|---|
| `src/routes/` | Route table and guards (`ProtectedRoute`, `RoleRoute`, `RequirePermission`) |
| `src/layouts/` | Shell chrome per audience (auth / admin / member) |
| `src/pages/` | One component per route; lazy-loaded individually |
| `src/components/` | Reusable UI; `components/ui/` is the shadcn primitive layer |
| `src/hooks/` | Data-fetching and behaviour hooks |
| `src/services/` | API calls, one module per domain |
| `src/lib/` | Framework-agnostic infrastructure (below) |
| `src/types/` | Shared TypeScript contracts |
| `src/contexts/` | `AuthContext` — the only React context |

### `src/lib/`

| Module | Purpose |
|---|---|
| `api.ts` | Shared axios client: auth injection, timeout, retry, error normalisation |
| `env.ts` | Validated environment. Throws on an invalid production config |
| `auth/token-storage.ts` | Pluggable credential strategies (memory / localStorage / cookie) |
| `authz/permissions.ts` | Capability catalog and role→permission map |
| `http/retry.ts` | Retry policy: idempotent-only, jittered backoff, `Retry-After` |
| `validation/` | Zod schemas + `parseResponse` boundary enforcement |
| `observability/` | Error-reporting / analytics / metrics abstractions (no-op by default) |
| `evidence/file-validation.ts` | Upload type/size/count/duration/duplicate rules |
| `db/offline-db.ts` | IndexedDB store for offline evidence (holds real Blobs) |
| `logger.ts` | Level-gated logging with production redaction |

## Data flow

**Reads** — component → hook (`useQuery`) → service → `api` → `parseResponse` →
typed data → React Query cache. TanStack Query owns all server state; there is
no Redux/Zustand store, and server data is never copied into `useState`.

**Writes** — component → mutation hook → service → `api`, then
`invalidateQueries` to refetch. Non-idempotent writes are never auto-retried.

## Authentication

1. `POST /auth/login` → token + profile, both runtime-validated.
2. Token handed to the configured storage strategy.
3. `api` request interceptor attaches `Authorization` — unless the cookie
   strategy is active, where the browser attaches the credential itself.
4. On reload, `AuthProvider` calls `GET /me` to restore the session.
5. Any `401` clears the session and redirects, via `setUnauthorizedHandler` —
   which keeps `api.ts` free of React imports.

## Authorization

Three distinct concerns, deliberately not merged:

| Concern | Mechanism | Question |
|---|---|---|
| Authentication | `<ProtectedRoute>` | Is there a session? |
| Role partition | `<RoleRoute allow={[...]}>` | Admin area or member area? |
| Capability | `<RequirePermission all={[...]}>` / `usePermissions()` | May they do this? |

Prefer capabilities over role comparisons: ask "may this user review
submissions?", not "is this user an admin?".

> **All of this is UX only.** It runs in the user's browser. The backend is the
> sole authority and must re-check every request — see `docs/BACKEND_REQUIREMENTS.md`.

## Error handling

- `<ErrorBoundary>` wraps the route tree; render errors show a recoverable
  fallback instead of a blank page, and report via `errorReporter`.
- Every network failure is normalised to `ApiError { code, message, status }`,
  with distinct codes for `TIMEOUT`, `NETWORK_ERROR`, `REQUEST_CANCELLED`, and
  `INVALID_RESPONSE`.
- Contract violations surface at the boundary rather than as a downstream
  `undefined`.

## Offline evidence

Capture while offline writes the **actual file Blob** to IndexedDB. On
reconnect, `useSynchronization` rebuilds `File` objects and uploads them through
the same multipart path used online, then deletes **only** the records the
server confirmed — identified by explicit `synced_ids`, never by positional
guessing off a count.

## Performance

- Every route is lazily imported from its own module. Never lazy-import a
  barrel (`@/pages/member`) — that pulls every page into one chunk and silently
  defeats code splitting.
- Vendor chunks (`react`, `query`, `forms`) are split so app deploys don't
  invalidate them.
- Query defaults: `staleTime` 30s, one retry, no refetch on window focus.

## Known debt

- `use-activity-management.ts` (~912 lines) and `activity-management-service.ts`
  (~876) should be split by concern. Deferred: ~40 import sites, low defect risk.
- `monitoring-service.ts` aggregates presence client-side; needs a server
  aggregate endpoint to scale (`BACKEND_REQUIREMENTS.md` §7).
- Runtime response validation covers auth, events, attendance, evidence, and
  notifications. Activity/template/reporting services still rely on cast types.
