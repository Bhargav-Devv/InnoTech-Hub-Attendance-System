# Security Guidelines — ITH Attendance Frontend

This document outlines security measures and best practices for the ITH Attendance application.

## Issue #4 — Content Security Policy & Token Storage

### Content Security Policy (CSP)

**Status:** ✅ Implemented (2026-08-01)

A Content Security Policy has been added to `index.html` to mitigate XSS attacks:

```html
<meta http-equiv="Content-Security-Policy" content="
  default-src 'self';
  script-src 'self';
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: https:;
  font-src 'self' data:;
  connect-src 'self' http://localhost:8000 https://api.example.com;
  frame-ancestors 'none';
  base-uri 'self';
  form-action 'self';
  upgrade-insecure-requests;
" />
```

#### CSP Directives Explained

- **`default-src 'self'`** — Only load resources from the same origin by default
- **`script-src 'self'`** — Only execute scripts from the same origin (blocks inline scripts and eval)
- **`style-src 'self' 'unsafe-inline'`** — Allow same-origin styles + inline styles (required for CSS-in-JS libraries)
- **`img-src 'self' data: https:`** — Allow images from same origin, data URIs, and HTTPS URLs
- **`font-src 'self' data:`** — Allow fonts from same origin and data URIs
- **`connect-src 'self' http://localhost:8000 https://api.example.com`** — API endpoints for fetch/XHR
- **`frame-ancestors 'none'`** — Prevent clickjacking (no iframe embedding)
- **`base-uri 'self'`** — Prevent base tag injection attacks
- **`form-action 'self'`** — Forms can only submit to same origin
- **`upgrade-insecure-requests`** — Automatically upgrade HTTP to HTTPS in production

#### Production Deployment

⚠️ **IMPORTANT:** In production, configure CSP via **HTTP headers** instead of meta tags for stronger enforcement:

**Nginx Example:**
```nginx
add_header Content-Security-Policy "default-src 'self'; script-src 'self'; ...";
```

**Express/Node.js Example:**
```javascript
app.use((req, res, next) => {
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; ...");
  next();
});
```

### JWT Token Storage

**Current Implementation:** JWT tokens are stored in `localStorage` via `src/utils/storage.ts`.

#### Security Considerations

**Risk Level:** 🟡 **MEDIUM** (acceptable for current threat model)

- **Pros:**
  - Simple implementation
  - Works across tabs/windows
  - Survives page refreshes
  - Not vulnerable to CSRF attacks

- **Cons:**
  - ⚠️ Readable by any JavaScript on the origin (XSS = token theft)
  - No HttpOnly protection
  - No SameSite protection

#### Mitigation Strategies (Current)

1. ✅ **Content Security Policy** — Blocks most XSS attack vectors
2. ✅ **ESLint Rules** — Bans `dangerouslySetInnerHTML` to prevent XSS sinks
3. ✅ **No XSS Sinks** — Codebase audited, no dangerous patterns found
4. ✅ **Defensive Storage Wrapper** — All access guarded against errors

#### Token Lifetime Policy

**Token Expiration:** (To be configured by backend)

- **Access Token:** Recommended 15-60 minutes
- **Refresh Token:** Recommended 7-30 days (if implemented)
- **Session Timeout:** Recommended 24 hours of inactivity

**Current Status:** Token lifetime is managed by the backend. Frontend respects backend expiration.

#### Future Enhancements (Not Implemented)

These are **NOT required** for current risk level but could be considered:

1. **HttpOnly Cookies** — Move tokens to HttpOnly cookies (requires backend changes)
2. **Token Refresh Flow** — Implement refresh tokens for longer sessions
3. **Fingerprinting** — Add device/browser fingerprinting for token validation
4. **Token Rotation** — Rotate tokens on each request
5. **Secure Storage Libraries** — Use encrypted storage libraries

### ESLint Security Rules

**Status:** ✅ Implemented (2026-08-01)

ESLint is configured to block dangerous patterns:

```javascript
// Blocked: dangerouslySetInnerHTML in JSX
<div dangerouslySetInnerHTML={{ __html: userInput }} /> // ❌ ERROR

// Blocked: React.dangerouslySetInnerHTML property
React.createElement('div', { dangerouslySetInnerHTML: { __html: html } }) // ❌ ERROR
```

If you need to render HTML safely, use:
- **DOMPurify** — Sanitize HTML before rendering
- **Markdown Libraries** — Parse markdown safely (e.g., react-markdown)
- **Component-based Rendering** — Build UI with React components, not HTML strings

### Reporting Security Issues

If you discover a security vulnerability:

1. **DO NOT** open a public GitHub issue
2. Contact the security team at: `security@example.com`
3. Provide:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if available)

### Security Checklist for Developers

When adding new features:

- [ ] No `dangerouslySetInnerHTML` usage
- [ ] No `eval()` or `Function()` constructors
- [ ] User input is validated and sanitized
- [ ] API responses are validated against schemas
- [ ] No sensitive data in console.log (production)
- [ ] No hardcoded secrets or tokens
- [ ] Forms have CSRF protection (handled by backend)
- [ ] File uploads are validated (type, size, content)
- [ ] URLs are validated before navigation
- [ ] External links use `rel="noopener noreferrer"`

### Security Audit History

| Date | Auditor | Findings | Status |
|------|---------|----------|--------|
| 2026-08-01 | Kiro AI | Initial security audit | ✅ Addressed |
| 2026-08-01 | Kiro AI | Issue #4: CSP & Token Storage | ✅ Implemented |

### References

- [OWASP XSS Prevention Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html)
- [Content Security Policy Reference](https://content-security-policy.com/)
- [JWT Security Best Practices](https://tools.ietf.org/html/rfc8725)
- [React Security Best Practices](https://reactjs.org/docs/dom-elements.html#dangerouslysetinnerhtml)

---

**Last Updated:** 2026-08-01  
**Version:** 1.0  
**Status:** Active
