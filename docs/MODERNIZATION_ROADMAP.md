# Enterprise Modernization Roadmap

Derived from the 2026-08-01 audit, after full-repository analysis (177 source files, ~25.6k LOC).

## Repository reality check

This repo is a **frontend-only** React 18 + TS + Vite SPA. The FastAPI backend lives in a
separate repository. Therefore:

- Items requiring server enforcement (httpOnly cookies, real authorization, rate limiting,
  virus scanning, CSP response headers) **cannot be completed here**. For each, we build the
  frontend abstraction + contract + documentation, and record the required backend change in
  `docs/BACKEND_REQUIREMENTS.md`.
- No backend logic is faked or mocked as if real.

## Baseline at start

| Check | Status |
|---|---|
| `tsc --noEmit` | ✅ 0 errors |
| `eslint .` | ✅ 0 errors |
| `vitest run` | ❌ **2 failed**, 247 passed, 11 skipped |
| `npm audit --omit=dev` | ⚠️ 1 moderate (react-router RSC CSRF — not applicable to SPA) |
| git | ✅ 9 commits |

---

## Phase 1 — Immediate (correctness; blocks everything else)

| # | Item | Complexity | Risk | Files | Depends on |
|---|---|---|---|---|---|
| 1.1 | Fix `use-evidence-upload.test.tsx` — calls `mutate([file])`, hook takes `{files}`; mocks wrong module path | Low | Low | `src/hooks/use-evidence-upload.test.tsx` | — |
| 1.2 | Fix `routing.test.tsx` member-redirect timeout | Low | Low | `src/routes/routing.test.tsx` | 1.3 |
| 1.3 | Lazy imports pull the `@/pages/member` **barrel** → all member pages land in one chunk, defeating code-splitting and slowing tests | Low | Low | `src/routes/AppRoutes.tsx` | — |
| 1.4 | Sync deletes wrong records: `pending.slice(0, synced_count)` assumes the first N succeeded | Medium | **High** (data loss) | `use-synchronization.ts`, `evidence-service.ts` | — |

## Phase 2 — High priority (security + configuration)

| # | Item | Complexity | Risk | Files |
|---|---|---|---|---|
| 2.1 | **Environment validation** — `env.ts` silently defaults to `localhost` in any mode; production builds must fail fast | Medium | Medium | `src/lib/env.ts` (+ tests) |
| 2.2 | **Auth token abstraction** — replace direct `localStorage` access with a pluggable `TokenStorageStrategy` (memory / localStorage / cookie-ready), switchable by config | Medium | Medium | `src/lib/auth/*`, `utils/storage.ts`, `api.ts`, `AuthContext.tsx` |
| 2.3 | **API client hardening** — timeout, `AbortController`, bounded retry with backoff, typed errors | Medium | Medium | `src/lib/api.ts`, `src/lib/http/*` |
| 2.4 | **Runtime response validation** — services currently trust the server's shape via casts; validate with Zod at the boundary | High | Medium | `src/lib/validation/*`, `services/*` |
| 2.5 | **Centralized authorization** — extract permission model; `RoleRoute` duplicates role logic | Medium | Medium | `src/lib/authz/*`, `routes/*` |
| 2.6 | **CSP from environment** — currently hardcodes `localhost:8000` + `api.example.com` | Low | Low | `index.html`, `vite.config.ts` |
| 2.7 | **Deployment config** — no Dockerfile/CI/host headers exist | Medium | Low | `Dockerfile`, `nginx.conf`, `.github/workflows/ci.yml` |

## Phase 3 — Medium priority (resilience + observability)

| # | Item | Complexity | Risk |
|---|---|---|---|
| 3.1 | Telemetry / analytics / error-reporting abstractions (no-op by default, zero-code-change integration later) | Medium | Low |
| 3.2 | Upload validation hardening — extension allow-list, magic-byte sniffing, count caps, cancellation | Medium | Low |
| 3.3 | Offline retry queue with attempt counts + conflict detection | High | Medium |
| 3.4 | Tests for every new module | Medium | Low |

## Phase 4 — Future (structure)

| # | Item | Notes |
|---|---|---|
| 4.1 | Split `use-activity-management.ts` (912 lines) and `activity-management-service.ts` (876) | Deferred — high import churn (~40 call sites), low defect risk today |
| 4.2 | Virtualization for long lists | Only needed once real data volumes are known |
| 4.3 | Documentation refresh | README, architecture, auth flow, onboarding |

---

## Regression policy

After **every** change: `tsc --noEmit` → `eslint .` → `vitest run`. No change ships that
reduces the passing test count or introduces a type/lint error. No feature is removed;
deprecated paths are kept as thin wrappers where callers still exist.
