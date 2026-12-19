# Legal Partner — Security Remediation Report

**Date:** 2026-12-19  
**Workflow:** `/ponytail-audit` → `/ponytail` → `/ponytail-review`  
**Scope:** Targeted, non-breaking remediation of high-value gaps from [SECURITY_GAP_ASSESSMENT.md](SECURITY_GAP_ASSESSMENT.md).

## Completed Fixes

| ID | Issue | Status | Files Modified | Fix Summary |
| --- | --- | --- | --- | --- |
| GAP-04 | Missing frontend security headers (`mylegalteam.cv`) | FIXED BUT NOT FULLY VERIFIED (pending deploy) | `client/next.config.mjs` | Added `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, and `Content-Security-Policy-Report-Only`. |
| GAP-06 | Stateless JWT without server-side revocation | FIXED AND BUILD-VERIFIED | `server/src/models/user.model.ts`, `server/src/utils/token.ts`, `server/src/middleware/auth.middleware.ts`, `server/src/routes/auth.routes.ts` | Added `tokenVersion` (`default: 0`, backward-compatible) to `UserModel`, embedded `tv` claim in JWTs, enforced length check before `crypto.timingSafeEqual`, validated `payload.tv === dbUser.tokenVersion` in `authenticate`, incremented `tokenVersion` on email change and `POST /api/v1/auth/logout`. |
| Earlier Audit | Login open redirect | FIXED AND BUILD-VERIFIED | `client/app/auth/login/page.tsx` | Restricted `redirect` query param to single-leading-slash relative paths. |
| Earlier Audit | Document upload `companyId` spoofing & filename hardening | FIXED AND BUILD-VERIFIED | `server/src/routes/documents.routes.ts` | Derived `companyId` from booking/authenticated user (admin-only override), sanitized `fileName` against path traversal/CRLF, added `X-Content-Type-Options: nosniff`. |

## Pending / External Configuration Required

| ID | Issue | Status | Reason |
| --- | --- | --- | --- |
| GAP-01 | `next@14.2.35` & nested `postcss` CVEs | NOT FIXED | Requires breaking major upgrade (`next@16.5.3` per `npm audit`); must be done in a dedicated staged branch. |
| GAP-02 | `mongodb` driver (via `mongoose`) CVEs | NOT FIXED | `npm audit fix --omit=dev` confirmed no non-breaking patch exists (`mongoose@9.13.6` major upgrade required). |
| GAP-03 | `zod <4.6.6` memory exhaustion advisory | NOT FIXED | Requires breaking major upgrade (`zod@4.6.7`). |
| GAP-05 | Mandatory TOTP MFA for Admin/Super Admin | NOT FIXED | Requires enrollment UI, encrypted secret storage, and recovery-code workflow. |
| GAP-07 | Distributed rate limiting | EXTERNAL CONFIGURATION REQUIRED | Requires Redis / Upstash or MongoDB TTL counter store across serverless instances. |
| GAP-08 | Private object storage & malware scanning | EXTERNAL CONFIGURATION REQUIRED | Requires S3/R2 bucket provisioning and async AV scanner. |
| GAP-09/10 | CSRF token & removing `lp_token` from `localStorage` | PARTIALLY FIXED | Requires unifying API onto same parent domain (`api.mylegalteam.cv`) for `SameSite=Lax` cookie-only auth. |
| GAP-11 | Signup email verification | NOT FIXED | Requires transactional email provider configuration. |
| GAP-12 | Payment gateway webhook HMAC | NOT APPLICABLE (manual flow) | Required when a live payment gateway is integrated. |
| GAP-14 | Atlas backups, IP allowlists, GitHub branch protection | EXTERNAL CONFIGURATION REQUIRED | Verify directly in cloud consoles. |

## `/ponytail-review` Summary
- Zero new npm dependencies added.
- Zero breaking API contract or schema migrations (`tokenVersion` defaults cleanly to `0`).
- Preserved all existing auth, RBAC, document, payment, SSE, UI, and animation behavior.
- Fixed one potential runtime edge case: `verifySessionToken` now checks buffer lengths before calling `crypto.timingSafeEqual`.
