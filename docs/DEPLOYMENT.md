# Deployment

This is a **static SPA**. `npm run build` emits `dist/`, which any static host
can serve. There is no Node server at runtime.

## 1. Configure the environment

Vite inlines `VITE_*` values at build time, so configuration is chosen when the
artifact is **built**, not when it starts. The same `dist/` cannot be repointed
at a different API later — build once per environment.

| Variable | Required | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | **Yes** | Absolute `https://` origin. Rejected if missing, localhost, or `http` in production. |
| `VITE_AUTH_TOKEN_STRATEGY` | No | `localStorage` (default) · `memory` · `cookie`. |
| `VITE_API_TIMEOUT_MS` | No | Default `30000`. |

Never put a secret in a `VITE_*` variable — it ships to the browser in plaintext.

## 2. Build

```bash
VITE_API_BASE_URL=https://api.your-domain.org npm run build
```

The build **fails fast** on an invalid production config:

```
error during build:
Error: Refusing to create a production build with an invalid API configuration:
  • VITE_API_BASE_URL points at localhost ("http://localhost:8000").
  • VITE_API_BASE_URL must use https (received "http:").
```

This is deliberate. A bundle silently pointing at `localhost` looks fine in CI
and fails only once real users load it.

## 3. Serve

Two requirements a static host must satisfy:

1. **SPA fallback** — unknown paths return `index.html` (client-side routing),
   while genuinely missing assets still return 404.
2. **Security headers** — a `<meta>` CSP cannot express `frame-ancestors`,
   HSTS, `X-Content-Type-Options`, or `Permissions-Policy`.

`deploy/nginx.conf` implements both. Replace `API_ORIGIN` in its CSP with the
same origin used for `VITE_API_BASE_URL`.

### Docker

```bash
docker build --build-arg VITE_API_BASE_URL=https://api.your-domain.org -t ith-frontend .
docker run -p 8080:8080 ith-frontend
```

The image type-checks, lints, tests, and builds before producing an artifact,
then ships only static files on nginx as a non-root user. Health: `GET /healthz`.

### Other hosts (Netlify / Vercel / S3+CloudFront)

Configure equivalently:
- SPA rewrite: `/*` → `/index.html` (200, not 302).
- `dist/assets/*` — `Cache-Control: public, max-age=31536000, immutable`.
- `index.html` — `Cache-Control: no-cache`. **This matters**: a cached
  `index.html` keeps referencing asset hashes deleted by the next deploy, so
  users get a blank page until they hard-refresh.
- Copy the headers from `deploy/nginx.conf`.

## 4. Backend requirements

The API must allow the frontend origin via CORS. Under
`VITE_AUTH_TOKEN_STRATEGY=cookie` it must also send
`Access-Control-Allow-Credentials: true` with an explicit
`Access-Control-Allow-Origin` (a credentialed request cannot use `*`).

See `docs/BACKEND_REQUIREMENTS.md` for the security items that only the backend
can complete.

## 5. Pre-deploy checklist

- [ ] `npm run verify` passes (typecheck + lint + test).
- [ ] Built with the correct `VITE_API_BASE_URL` for the target environment.
- [ ] The deployed origin is actually in the bundle:
      `grep -c "api.your-domain.org" dist/assets/*.js`
      (Do **not** grep for `localhost` — the string legitimately appears in the
      env-validator's own hostname list and in react-router internals, so it
      matches on a correctly-configured build.)
- [ ] Security headers present (`curl -I https://your-domain/`).
- [ ] Deep link (e.g. `/admin/reports`) loads directly, not just via navigation.
- [ ] CORS verified from the deployed origin.
- [ ] HTTPS certificate valid; HSTS only after HTTPS is confirmed working.

## 6. Rollback

Artifacts are immutable and content-hashed. Roll back by redeploying the
previous `dist/` (or previous image tag). Because `index.html` is served
`no-cache`, clients pick up the rollback on their next load.
