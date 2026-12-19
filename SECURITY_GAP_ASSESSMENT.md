# Legal Partner / MY LEGAL TEAM — Security Gap Assessment

**Live Website:** https://www.mylegalteam.cv/  
**Assessment Date:** 2026-12-19  
**Scope:** Assessment-only audit of repository code, dependencies, and non-destructive live public response headers. No application source code, database schemas, or live configurations were modified during this audit.

---

## A. Executive Summary

Legal Partner has a solid baseline in several core areas (server-side RBAC with DB-checked user status on every request, MIME/signature-checked document uploads, server-authoritative payment confirmation, and Helmet/CORS on Express). However, **critical and high-priority gaps remain** before handling high-volume sensitive legal documents and real online payments at production scale.

| Severity | Count | Key Themes |
| --- | ---: | --- |
| **Critical** | 2 | Vulnerable production npm packages (`next`, `mongodb`/`mongoose`) |
| **High** | 6 | `zod` DoS advisory, missing Next.js security headers, missing MFA/TOTP enforcement, stateless JWT without server-side revocation, in-memory rate limiting on serverless, inline base64 document storage without malware scanning |
| **Medium** | 4 | Missing CSRF token with `SameSite=None`, `localStorage` bearer token duplication, no email-verification flow, no live payment gateway webhook verification |
| **Low / Informational** | 3 | SSE room granularity & serverless persistence, backup/DR not verifiable from repo, `Access-Control-Allow-Origin: *` on static Vercel HTML |

**Final Verdict:** **Critical security issues identified / High-priority remediation required** (primarily dependency upgrades and frontend/session/MFA hardening).

---

## B. Security Status Matrix

| Control Area | Status | Notes |
| --- | --- | --- |
| Password hashing & no plaintext storage | **PASS** | `passwordHash` used across `user.model.ts` / `auth.routes.ts`; excluded via `.select('-passwordHash')` on admin queries. |
| Authentication & active-account DB check | **PASS** | `auth.middleware.ts` checks `isActive`, `isSuspended`, `role`, and `companyId` against MongoDB on every request when DB is connected. |
| Role-Based Access Control (RBAC) | **PASS** | `requireRole` / `requireAdmin` / `requireSuperAdmin` enforced server-side across route modules. |
| Document upload validation & download auth | **PARTIAL** | MIME allowlist, 2 MB cap, magic-byte check, filename sanitization, `nosniff`, and participant/owner checks are implemented; malware scanning and private object storage (S3/R2) are missing. |
| Payment integrity | **PARTIAL** | Only provider/admin can confirm `PAID` (customer submissions stay `PENDING`); no live gateway webhook signature verification or idempotency keys yet. |
| Error handling (prod stack trace suppression) | **PASS** | `errorHandler.ts` suppresses 500 details and stack traces when `env.isProduction`. |
| Production dependency security | **FAIL** | Critical advisories in `client` (`next`) and `server` (`mongodb`/`mongoose`); high advisory in `server` (`zod`). |
| Frontend security headers (`mylegalteam.cv`) | **FAIL** | HSTS is present (`max-age=63072000`), but `CSP`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` are missing on Next.js responses. |
| MFA / TOTP for Admin & Super Admin | **NOT IMPLEMENTED** | `mfaEnabled` exists on `UserModel`, but no TOTP enrollment, verification, or recovery-code flow is enforced on `/auth/login`. |
| Server-side session revocation / refresh rotation | **NOT IMPLEMENTED** | Logout calls `res.clearCookie('lp_session')`; no server-side JWT denylist or session store invalidates stolen tokens before expiry. |
| Distributed rate limiting | **PARTIAL** | `loginRateLimiter`, `signupRateLimiter`, and `accountUpdateRateLimiter` are in-memory (`rateLimiter.ts`), so limits reset on serverless cold starts and are not shared across instances. |
| CSRF protection for cross-site cookies | **PARTIAL** | Production cookies use `SameSite=None; Secure; HttpOnly` with CORS allowlist, but no explicit CSRF token header/double-submit protection. |
| Email verification | **NOT IMPLEMENTED** | No time-limited, single-use email-verification activation workflow during registration. |
| Browser token storage | **PARTIAL** | `localStorage` stores `lp_token` alongside the `HttpOnly` `lp_session` cookie (increases blast radius if an XSS bug is introduced). |
| Real-time SSE authorization | **PARTIAL** | `/api/v1/realtime/stream` requires `authenticate` and derives rooms server-side (`user:{id}`, `company:{id}`, `admin`). `NotificationSchema.post('save')` forwards notification metadata to `admin` room without fine-grained sub-admin permission filtering. |
| Backups, MongoDB Atlas TLS/IP rules, GitHub branch protection | **NOT VERIFIED** | Configured outside repository code; requires hosting/database console verification. |

---

## C. Finding Details

### GAP-01 — Critical Advisories in `next` & Nested `postcss`
- **Severity:** Critical
- **Affected Component:** `client/package.json` (`next@14.2.35`, nested `postcss <=8.5.22`)
- **Evidence:** `npm audit --omit=dev` reported **2 vulnerabilities (1 high, 1 critical)**, including RCE / Server Action / Image Optimization advisories (`GHSA-955p-x3mx-jcvp`, `GHSA-p293-qw3h-jr36`, `GHSA-2xp9-vwfh-vxw4`, `GHSA-2464-fhr4-w9xw`, `GHSA-p3m5-59mp-jv5r`, `GHSA-pc58-hwjq-p385`) and PostCSS advisories (`GHSA-qx2v-qp2m-jg93`, `GHSA-6g55-p6wh-862q`, `GHSA-fxqj-rqcc-2cmp`, `GHSA-r28c-9q8g-f849`).
- **Recommended Fix:** Plan a tested upgrade to a patched Next.js release (note: `npm audit fix --force` proposes a breaking jump to `next@16.5.3` — test in a dedicated branch/staging environment first).

### GAP-02 — Critical Advisories in `mongodb` Driver (via `mongoose`)
- **Severity:** Critical
- **Affected Component:** `server/package.json` (`mongoose` / `mongodb`)
- **Evidence:** `npm audit --omit=dev` reported `GHSA-qmhq-mh7j-xr7c` (SRV validation redirect), `GHSA-77w5-j825-v4qm` (timeout reply exposure), and `GHSA-c5cf-gf4q-92vj` (OIDC host bypass).
- **Recommended Fix:** Run non-breaking `npm audit fix` in `server/`, run `npm run build` + `npm run test`, and verify MongoDB Atlas connectivity.

### GAP-03 — High Advisory in `zod`
- **Severity:** High
- **Affected Component:** `server/package.json` (`zod <4.6.6`)
- **Evidence:** `npm audit --omit=dev` reported `GHSA-mrhx-c7xc-m3w5` (memory exhaustion while validating oversized constrained collections).
- **Recommended Fix:** Upgrade `zod` (breaking major jump to `4.6.7` — validate schemas and tests before shipping) or enforce explicit array/payload limits at Express body-parser and schema boundaries.

### GAP-04 — Missing Security Headers on Live Frontend (`mylegalteam.cv`)
- **Severity:** High
- **Affected Component:** `client/next.config.mjs`
- **Evidence:** Live `HEAD https://www.mylegalteam.cv/` returned `Strict-Transport-Security: max-age=63072000`, but **no** `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`. `next.config.mjs` only sets `poweredByHeader: false`.
- **Recommended Fix:** Add a `headers()` configuration in `client/next.config.mjs` (or Vercel `headers`) and test CSP in report-only mode before enforcing.

### GAP-05 — Missing Mandatory MFA / TOTP for Privileged Admins
- **Severity:** High
- **Affected Component:** `server/src/routes/auth.routes.ts`, `server/src/models/user.model.ts`
- **Evidence:** `mfaEnabled` boolean exists on user records, but no TOTP enrollment, challenge verification, or recovery-code flow is enforced during `/auth/login`.
- **Recommended Fix:** Implement TOTP MFA (`otplib` or equivalent) with hashed backup codes, mandatory for `SUPER_ADMIN` and `PLATFORM_ADMIN`.

### GAP-06 — Stateless JWT Without Server-Side Revocation
- **Severity:** High
- **Affected Component:** `server/src/routes/auth.routes.ts`
- **Evidence:** Logout only clears the `lp_session` cookie (`res.clearCookie`). If a token or cookie is stolen prior to logout or password reset, it remains accepted until expiration.
- **Recommended Fix:** Store a `tokenVersion` on `UserModel` (increment on logout/password change/suspension) or maintain a MongoDB/Redis session revocation list checked during `authenticate`.

### GAP-07 — In-Memory Rate Limiting on Serverless Runtime
- **Severity:** High
- **Affected Component:** `server/src/utils/rateLimiter.ts`, `server/src/routes/auth.routes.ts`
- **Evidence:** Rate limiters run in-process (`signupRateLimiter`, `loginRateLimiter`, `accountUpdateRateLimiter`), which reset across Vercel serverless cold starts and are not shared between instances.
- **Recommended Fix:** Move rate-limit counters to Redis/Upstash or MongoDB TTL collection.

### GAP-08 — Inline Base64 Document Storage & No Malware Scanning
- **Severity:** High
- **Affected Component:** `server/src/models/marketplaceDocument.model.ts`, `server/src/routes/documents.routes.ts`
- **Evidence:** Files up to 2 MB are stored inline in MongoDB (`contentBase64`). No antivirus/malware scanner runs on uploaded legal documents.
- **Recommended Fix:** Move files to private encrypted object storage (S3/R2) with short-lived signed URLs and asynchronous malware scanning.

### GAP-09 — `SameSite=None` Cookies Without Explicit CSRF Token
- **Severity:** Medium
- **Affected Component:** `server/src/routes/auth.routes.ts` (`lines 253, 725, 1193`)
- **Evidence:** Production cookies use `sameSite: 'none'; secure: true; httpOnly: true` for cross-origin API calls, relying on CORS origin allowlisting without an explicit CSRF token.
- **Recommended Fix:** Either serve API under the same site (`api.mylegalteam.cv` with `SameSite=Lax`) or enforce a double-submit CSRF token / custom header check on state-changing routes.

### GAP-10 — Bearer Token Stored in `localStorage`
- **Severity:** Medium
- **Affected Component:** `client/lib/api.ts`, `client/app/auth/login/page.tsx`
- **Evidence:** `lp_token` is stored in `localStorage` in addition to the `HttpOnly` `lp_session` cookie.
- **Recommended Fix:** Rely strictly on `HttpOnly` cookies for web sessions once cross-site cookie delivery is unified on a shared parent domain.

### GAP-11 — No Email Verification Flow on Signup
- **Severity:** Medium
- **Affected Component:** `server/src/routes/auth.routes.ts`
- **Evidence:** No time-limited, single-use email-verification token workflow found during registration.
- **Recommended Fix:** Add `emailVerifiedAt` + single-use hashed verification token via transactional email provider.

### GAP-12 — No Live Payment Gateway Webhook Verification
- **Severity:** Medium
- **Affected Component:** `server/src/routes/invoices.routes.ts`
- **Evidence:** Current payment workflow records `MANUAL` references verified by provider/admin. No gateway webhook signature check or idempotency key is implemented yet.
- **Recommended Fix:** When integrating Razorpay/Stripe, verify HMAC webhook signatures against the raw body, confirm amount/currency, and enforce idempotent processing.

### GAP-13 — Real-Time SSE Room Granularity & Serverless Limits
- **Severity:** Low
- **Affected Component:** `server/src/routes/realtime.routes.ts`, `server/src/models/notification.model.ts`
- **Evidence:** In-memory SSE rooms are scoped to `user:{id}`, `company:{id}`, and `admin`, and `NotificationSchema.post('save')` emits notification summaries to the `admin` room. On Vercel serverless, persistent SSE connections are short-lived and fall back to `visibilitychange` sync.
- **Recommended Fix:** Add Redis pub/sub if scaling horizontally on stateful Node.js; filter admin events by fine-grained permission when sub-admin roles are introduced.

### GAP-14 — Backup, Atlas Network Restrictions & CI Secrets
- **Severity:** Informational
- **Affected Component:** External infrastructure (MongoDB Atlas, Vercel, GitHub)
- **Evidence:** Not verifiable from repository source code alone.
- **Recommended Fix:** Verify Atlas IP allowlist, TLS enforcement, automated encrypted backups, tested restores, GitHub branch protection, and secret scanning manually.

---

## D. Pending Security Checklist

| ID | Security Requirement | Current Status | Severity | Recommended Action |
| --- | --- | --- | --- | --- |
| GAP-01 | Patch Next.js & PostCSS CVEs | FAIL | Critical | Test & upgrade Next.js in staging |
| GAP-02 | Patch MongoDB driver CVEs | FAIL | Critical | Run `npm audit fix` in `server/` and test |
| GAP-03 | Patch Zod DoS advisory | FAIL | High | Upgrade Zod (or cap array payloads) |
| GAP-04 | Frontend security headers (CSP, XFO, nosniff, Referrer-Policy) | FAIL | High | Add `headers()` in `client/next.config.mjs` |
| GAP-05 | Mandatory MFA / TOTP for Admins | NOT IMPLEMENTED | High | Implement TOTP + backup codes |
| GAP-06 | Server-side session revocation (`tokenVersion`) | NOT IMPLEMENTED | High | Add `tokenVersion` check in `authenticate` |
| GAP-07 | Shared/distributed rate limiting | PARTIAL | High | Move rate limits to Redis/Upstash or Mongo TTL |
| GAP-08 | Private object storage & malware scanning | NOT IMPLEMENTED | High | Migrate inline base64 to S3/R2 + scanner |
| GAP-09 | CSRF protection for `SameSite=None` cookies | PARTIAL | Medium | Same-site API subdomain or CSRF token |
| GAP-10 | Remove `lp_token` from `localStorage` | PARTIAL | Medium | Migrate web client to cookie-only auth |
| GAP-11 | Email verification on signup | NOT IMPLEMENTED | Medium | Add single-use hashed email verification |
| GAP-12 | Payment gateway webhook HMAC + idempotency | NOT IMPLEMENTED | Medium | Add when gateway is integrated |
| GAP-13 | Fine-grained SSE admin room filtering | PARTIAL | Low | Scope by admin permission if sub-admins added |
| GAP-14 | Atlas backups, restore test, GitHub branch protection | NOT VERIFIED | Info | Verify in cloud consoles |

---

## E. Production Security Review (`https://www.mylegalteam.cv/`)

Verified via read-only `HEAD` request (`2026-12-19`):
- **HTTPS / HSTS:** `HTTP/1.1 200 OK`, `Strict-Transport-Security: max-age=63072000` (PASS).
- **Missing Headers:** No `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`.
- **Caching / Server:** `Server: Vercel`, `Cache-Control: public, max-age=0, must-revalidate`, `Access-Control-Allow-Origin: *` (public static HTML).
- **Authenticated / Infrastructure Items:** Database TLS, Atlas IP allowlist, Vercel runtime env secrets, and live API CORS/cookie flags require authenticated staging/console access (**NOT VERIFIED**).

---

## F. Role-Based Testing Status

| Role | Static Code Review | Live Dynamic Test |
| --- | --- | --- |
| Customer | Scoped queries verified on bookings, invoices, documents | **NOT VERIFIED** (no live test session run in this audit) |
| Service Provider | Scoped by `companyId`; cannot self-confirm `PAID` or approve verification | **NOT VERIFIED** |
| Admin (`PLATFORM_ADMIN`) | Guarded by `requireAdmin` | **NOT VERIFIED** |
| Super Admin (`SUPER_ADMIN`) | Guarded by `requireSuperAdmin`; **MFA not enforced (GAP-05)** | **NOT VERIFIED** |

---

## G. Recommended Fix Sequence

1. **Immediate (Critical):** `GAP-02` (`server` `npm audit fix` for `mongodb`/`mongoose`), `GAP-01` (staged Next.js upgrade).
2. **Short-Term (High):** `GAP-04` (Next.js security headers), `GAP-06` (`tokenVersion` revocation), `GAP-05` (Admin TOTP MFA), `GAP-07` (distributed rate limiting), `GAP-03` (`zod` upgrade).
3. **Medium-Term:** `GAP-08` (S3/R2 + malware scanning), `GAP-09`/`GAP-10` (same-site cookie-only auth / CSRF), `GAP-11` (email verification), `GAP-12` (payment gateway webhooks).
4. **Operational / Ongoing:** `GAP-13` (SSE permission scoping), `GAP-14` (Atlas backups, restore drills, GitHub branch protection, OWASP ZAP staging run).

---

## H. Final Verdict

**Critical security issues identified / High-priority remediation required.**

**Limitations:** This assessment is based on static source inspection, `npm audit --omit=dev`, and a non-destructive `HEAD` request to `https://www.mylegalteam.cv/`. No live penetration tests, authenticated cross-role dynamic API tests, or cloud-console audits (MongoDB Atlas, Vercel, GitHub settings) were performed.
