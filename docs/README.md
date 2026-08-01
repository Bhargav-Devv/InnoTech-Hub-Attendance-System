# InnoTech-Hub Attendance — Frontend

React + TypeScript frontend for the InnoTech-Hub Attendance & Activity Tracking Application.
Built against the shared API contract; the backend (FastAPI) lives in a separate repository.

## Tech stack

| Concern | Choice |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS + shadcn/ui |
| Routing | React Router |
| Server state | TanStack Query |
| Forms | React Hook Form + Zod |
| HTTP | Axios (single shared client) |
| Icons | lucide-react |
| Animation | Framer Motion |
| Testing | Vitest + React Testing Library |

## Getting started

```bash
npm install
cp .env.example .env   # then set VITE_API_BASE_URL if the backend isn't on :8000
npm run dev            # http://localhost:5173
```

The app expects the backend at `VITE_API_BASE_URL` (default `http://localhost:8000`).

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run ESLint |
| `npm run format` | Format with Prettier |
| `npm run test` | Run unit tests (Vitest) |

## Project structure

```
src/
├── components/      # Reusable UI — ui/ (shadcn primitives) + common/
├── contexts/        # React contexts (AuthContext)
├── hooks/           # Reusable hooks (useAuth)
├── layouts/         # Auth + dashboard shells
├── lib/             # API client, query client, env, cn()
├── pages/           # Route-level views (admin/, member/, errors)
├── routes/          # Route table + Protected/Role guards
├── services/        # API service modules (auth-service)
├── types/           # Shared types mirroring the API contract
└── utils/           # Framework-agnostic helpers (storage)
```

### Data flow

```
UI component → hook → service → shared API client (lib/api.ts) → backend
```

The backend is the source of truth for all business decisions; the frontend
presents backend data and never reproduces backend logic.

## Status

- **Milestone 1 — Foundation:** ✅ complete (this scaffold).
- Feature milestones (Authentication, Events, Attendance, …) build on top of it.
