# InnoTech-Hub Attendance — Frontend

React + TypeScript frontend for the InnoTech-Hub Attendance & Activity Tracking
Application. Built against the shared API contract; the backend (FastAPI) lives
in a separate repository.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | React 18 + TypeScript (strict) |
| Build tool | Vite |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | React Router v7 |
| Server state | TanStack Query |
| Forms | React Hook Form + Zod |
| HTTP | Axios (single shared client) |
| Runtime validation | Zod at the API boundary |
| Testing | Vitest + React Testing Library |

## Getting started

```bash
npm install
cp .env.example .env   # then set VITE_API_BASE_URL if the backend isn't on :8000
npm run dev            # http://localhost:5173
```

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run typecheck` | TypeScript only, no emit |
| `npm run lint` | Run ESLint |
| `npm run test` | Run unit tests |
| `npm run test:watch` | Tests in watch mode |
| `npm run verify` | typecheck + lint + test (what CI runs) |

## Configuration

All configuration is build-time (`VITE_*` values are inlined into the bundle,
so **never put a secret in one**). See `.env.example` for the full list.

A production build with a missing, `localhost`, or non-HTTPS `VITE_API_BASE_URL`
is **rejected at build time** — a bundle that silently points at localhost is
the failure mode this prevents.

## Documentation

| Document | Contents |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Layering, data flow, auth, authorization, known debt |
| [Deployment](docs/DEPLOYMENT.md) | Build, serve, headers, checklist, rollback |
| [Backend requirements](docs/BACKEND_REQUIREMENTS.md) | What only the server can fix, and the contracts prepared for it |
| [Security](SECURITY.md) | Token storage, CSP, reporting |
| [Modernization roadmap](docs/MODERNIZATION_ROADMAP.md) | Audit remediation plan and status |
| [Changelog](CHANGELOG.md) | What changed, grouped by roadmap section |

## Security posture (read before relying on the UI)

Route guards, permission checks, and file validation in this repo are **UX
affordances, not security controls**. Everything here runs in the user's
browser. The backend is the sole authority and must independently authorize
every request and re-validate every upload — see
[docs/BACKEND_REQUIREMENTS.md](docs/BACKEND_REQUIREMENTS.md).

## Project layout

```
src/
  routes/       route table + guards
  layouts/      shell chrome per audience
  pages/        one component per route (lazy-loaded)
  components/   reusable UI (ui/ = shadcn primitives)
  hooks/        data fetching and behaviour
  services/     API calls, one module per domain
  lib/          infrastructure (api, env, auth, authz, validation, observability)
  types/        shared contracts
deploy/         nginx config with security headers
docs/           architecture, deployment, backend requirements
```
