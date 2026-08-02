# Backend Requirements

Items from the audit that **cannot be completed in this repository**, because they
require server-side enforcement. This repo is a browser SPA: everything it runs
is under the user's control, so it can present a security posture but never
enforce one.

For each item: why it can't be solved here, the required backend change, the
frontend integration **already built and waiting**, the expected contract, and
the security gain once the server side lands.

---

## 1. Move the session credential into a httpOnly cookie

**Why not here.** JavaScript cannot create a `httpOnly` cookie — that is the
entire point of the flag. Any cookie the SPA writes is readable by script, which
gives none of the benefit. Only a `Set-Cookie` response header can do this.

**Current state.** The JWT is held per `VITE_AUTH_TOKEN_STRATEGY`
(default `localStorage`). Anything readable by JS is stealable by one XSS.

**Required backend change.**
- On `POST /auth/login`, set the session cookie instead of (or alongside)
  returning `access_token` in the body:
  `Set-Cookie: session=<jwt>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=…`
- Accept that cookie for authentication on every protected endpoint.
- Add `POST /auth/logout` that clears it (`Max-Age=0`).
- Add `POST /auth/refresh` so sessions survive a page reload.
- Set `Access-Control-Allow-Credentials: true` and an explicit
  `Access-Control-Allow-Origin` (a credentialed request cannot use `*`).
- Because cookies are attached automatically, add CSRF defence: `SameSite=Strict`
  plus a CSRF token on state-changing requests.

**Frontend already prepared.**
- `src/lib/auth/token-storage.ts` — `createCookieTokenStorage()` implemented;
  reports `isReadable: false`.
- `src/lib/api.ts` — sets `withCredentials: true` automatically when the cookie
  strategy is active, and skips the `Authorization` header.
- Switch with one env var: `VITE_AUTH_TOKEN_STRATEGY=cookie`. **No code changes.**

**Contract.**
```http
POST /auth/login
→ 200
Set-Cookie: session=<jwt>; HttpOnly; Secure; SameSite=Strict; Path=/
{ "user": { "id": "...", "full_name": "...", "email": "...", "role": "admin" } }
```

**Gain.** XSS can no longer exfiltrate the session. Today one injected script
anywhere — including in a dependency — hands over a replayable credential.

---

## 2. Authorize every request server-side

**Why not here.** `RoleRoute`, `RequirePermission`, and `usePermissions` only
decide what to *render*. A user can edit the JS, call the API directly with
curl, or replay a request. Frontend checks are a usability feature.

**Required backend change.** Enforce role/ownership on every endpoint:
- Admin-only: `POST /sessions`, `PATCH /sessions/{id}/close`, `/reports/*`,
  `/tickets/{id}/approve|reject`, template management, submission review.
- Ownership: a member may read/modify only their own attendance, activities,
  and evidence — verified against the authenticated subject, never a client id.
- Never trust a client-supplied `user_id`/`role` to select the subject.

**Frontend already prepared.** `src/lib/authz/permissions.ts` is the single
capability catalog; it mirrors what the server should enforce and is documented
as UX-only.

**Gain.** Closes privilege escalation. Right now a member who calls an admin
endpoint directly is stopped only by whatever the server already checks.

---

## 3. Validate and scan uploaded evidence

**Why not here.** `File.type` is derived from the extension and is trivially
spoofed. Magic-byte sniffing runs on attacker-controlled input. A browser cannot
scan for malware.

**Required backend change.**
- Re-validate MIME type, extension, and magic bytes server-side.
- Enforce size and count limits independently of the client.
- Run antivirus/content scanning before the file is stored or served.
- Strip EXIF (evidence photos carry GPS coordinates and device identifiers).
- Serve uploads from a separate origin or with
  `Content-Disposition: attachment` + `X-Content-Type-Options: nosniff`, so a
  stored HTML/SVG file cannot execute as same-origin script.
- Randomise stored filenames; never interpolate user input into a storage path.

**Frontend already prepared.** `src/lib/evidence/file-validation.ts` enforces
type/extension/size/count/duration/duplicates and can sniff magic bytes, with
its own docblock stating it is not a security control.

**Contract.** Reject with `413 PHOTO_TOO_LARGE`, `415 INVALID_PHOTO_TYPE`, or
`422 MALWARE_DETECTED`; the client already surfaces `error.code`.

**Gain.** Prevents stored-XSS via uploaded files, malware distribution through
trusted URLs, and leaking volunteers' home GPS coordinates through EXIF.

---

## 4. Rate limiting and brute-force protection

**Why not here.** Any client-side throttle is bypassed by not using the client.

**Required backend change.** Per-IP and per-account limits on `/auth/login`,
progressive backoff or lockout, limits on evidence upload and check-in, and
`429` with a `Retry-After` header.

**Frontend already prepared.** The HTTP client honours `Retry-After` and applies
jittered exponential backoff (`src/lib/http/retry.ts`), and never retries
non-idempotent writes by default — so it will not amplify an incident.

**Gain.** Credential stuffing and password brute-forcing become impractical.

---

## 5. Security response headers

**Why not here.** A `<meta>` CSP cannot express `frame-ancestors`, HSTS,
`X-Content-Type-Options`, or `Permissions-Policy`. Those must be response
headers from whatever serves the app.

**Required change.** Serve the headers in `deploy/nginx.conf` (already written),
or configure the equivalent on the CDN/host.

**Frontend already prepared.** `vite.config.ts` injects an environment-correct
CSP `<meta>` as defence-in-depth; `deploy/nginx.conf` carries the authoritative
headers.

**Gain.** Clickjacking protection, no MIME-sniffing, enforced HTTPS, and a real
CSP that a `<meta>` tag cannot fully provide.

---

## 6. Session expiry and revocation

**Why not here.** The client cannot invalidate a JWT; it can only forget it.
`expires_in_minutes` is currently returned but never enforced client-side, and a
stolen token stays valid until it expires regardless.

**Required backend change.** Short-lived access tokens plus refresh, a
server-side revocation/denylist for logout, and `401` with a distinguishable
`TOKEN_EXPIRED` code.

**Frontend already prepared.** `setUnauthorizedHandler` in `src/lib/api.ts`
already clears the session and redirects on any `401`.

**Gain.** Bounds the damage window of a leaked token and makes logout real.

---

## 7. Server-side aggregation for monitoring

**Why not here.** `src/services/monitoring-service.ts` fetches raw presence
events and aggregates them in the browser. That does not scale — a large event
means shipping every presence record to every admin — and it exposes more data
than the dashboard needs.

**Required backend change.** Add aggregate endpoints, e.g.
`GET /monitoring/events/{id}/summary` returning pre-computed counts.

**Frontend already prepared.** The service's aggregation helpers are isolated
behind `monitoringService`, so swapping to a server endpoint touches one file.

**Gain.** Bounded payloads and less exposure of individual location traces.

---

---

## 8. Session (event) update endpoint

**Why not here.** `API_contract.md` defines only four session operations:
`POST /sessions`, `GET /sessions`, `GET /sessions/{id}`, and
`PATCH /sessions/{id}/close`. There is no way to modify a session after
creation. The roadmap asks for an "event editing page" and "submit event
updates"; a form cannot be built against an endpoint that does not exist, and
shipping one would produce a screen that silently fails.

**Current behaviour.** A typo in a session title is uncorrectable — the only
remedy is to close the session and create a replacement. The detail page states
this explicitly so administrators are not left hunting for an Edit button.

**Required backend change.**
- Add `PATCH /sessions/{id}` accepting a partial body.
- Reject edits that would invalidate existing attendance — in particular
  changing `boundary`, `start_time`, or `end_time` after check-ins exist, since
  those were the terms every recorded check-in was validated against.
- Return the updated session in the same shape as `POST /sessions`.
- Restrict to administrators, and to sessions the caller may administer.

**Frontend already prepared.**
- `UpdateEventRequest` in `src/types/event.ts` — every field optional.
- `updateEventSchema` / `UpdateEventFormValues` in
  `src/lib/validations/event.ts` — same rules as create, `.partial()` applied,
  cross-field checks re-applied only when both sides are present.
- `EventForm` already takes initial values, so an edit page is largely
  assembly once the endpoint exists.

**Contract.**
```http
PATCH /sessions/{id}
{ "title": "Beach Cleanup (rescheduled)", "start_time": "2026-08-02T09:00:00Z" }
→ 200  { ...full session... }
→ 409  { "error": { "code": "SESSION_HAS_ATTENDANCE", "message": "..." } }
```

**Gain.** Removes a class of unrecoverable data-entry error, and avoids
administrators working around the gap by creating duplicate sessions — which
splits attendance records across two ids and corrupts reporting.

---

---

## 9. Attendance completion (check-out)

**Why not here.** The roadmap's "Attendance Completion" and "Attendance Summary"
sections describe a member ending their attendance and seeing check-out
details. `API_contract.md` defines no such endpoint: attendance exposes only
`POST /attendance/check-in` and `GET /attendance/history`. The contract moved
early departure to the Emergency Tickets module, so a member can *request
leave* but cannot *check out*.

This is a roadmap-versus-contract conflict rather than missing frontend work.
Building a "Check out" button would produce a control with nothing to call.

**Current behaviour.** Attendance ends when the session closes or the session's
`auto_timeout_minutes` elapses — both decided server-side. The member's
check-in receipt shows the recorded outcome, and presence heartbeats stop when
the session leaves its check-in window.

**Required backend change (if check-out is genuinely wanted).**
- `POST /attendance/{id}/check-out` accepting the same GPS + photo evidence as
  check-in, returning the completed record with both timestamps.
- Reject a check-out for an attendance record that is not currently active.
- Decide, and document, whether a check-out outside the boundary is refused or
  flagged — the same question check-in already answers with `flag_reason`.

**Frontend already prepared.**
- `PresenceReporter` / `usePresenceHeartbeat` already stop reporting when the
  session leaves its window, which is the state a check-out would also produce.
- The check-in receipt UI (outcome badge, timestamps, distance, accuracy,
  `flag_reason`) is reusable verbatim for a check-out summary.

**Contract.**
```http
POST /attendance/{attendance_id}/check-out
→ 200 { "id": "...", "check_in_time": "...", "check_out_time": "...",
        "final_status": "present", "flag_reason": null }
→ 409 { "error": { "code": "ATTENDANCE_NOT_ACTIVE", "message": "..." } }
```

**Gain.** A precise departure time rather than an inferred one, which is what
makes hours-served reporting defensible.

---

## Priority

| # | Item | Priority |
|---|---|---|
| 2 | Server-side authorization | **Immediate** — privilege escalation |
| 3 | Upload validation + scanning | **Immediate** — stored XSS / malware |
| 4 | Rate limiting | High |
| 1 | httpOnly cookie auth | High |
| 5 | Response headers | High (config only) |
| 6 | Expiry / revocation | Medium |
| 7 | Server aggregation | Medium (scale) |
| 8 | Session update endpoint | Medium (data quality) |
| 9 | Attendance check-out | Medium (roadmap/contract conflict — needs a decision) |
