# MOBILE_LOGIN_FIX_REPORT.md

**Date:** 2026-12-28

## 1. Investigation & Root Causes
Side-by-side comparison of `client/app/auth/login/page.tsx`, `client/app/auth/signup/page.tsx`, `server/src/routes/auth.routes.ts`, and `mobile-app/`:

1. **Environment / API Target Mismatch (`mobile-app/.env` absent):**
   - `server/src/routes/auth.routes.ts` returns `401 INVALID_CREDENTIALS` (`"Invalid email or password."`) whenever an email+password is not found in the connected MongoDB instance.
   - Because `mobile-app/.env` was not configured, `mobile-app/config/env.ts` in `__DEV__` auto-targeted the local PC (`http://<LAN_IP>:5000/api/v1`) instead of a production API URL (if the website account was registered on production).
   - Added a non-sensitive `__DEV__` API URL indicator on the login screen (`API: <ENV.apiBaseUrl>`) so Expo Go immediately shows which backend environment it is targeting.
2. **Registration Endpoint & Password Policy Mismatch:**
   - The website (`client/app/auth/signup/page.tsx`) registers `CUSTOMER` / `PROVIDER` accounts via `POST /api/v1/auth/register` with a 10+ character complexity policy (`passwordPolicySchema`).
   - `mobile-app/services/auth/authService.ts` previously called `POST /auth/signup` (legacy `AccessRequest` endpoint requiring `position` + admin approval), and `signup.tsx` only checked `>= 8` chars.
   - Fixed `authService.signup` to call `ENDPOINTS.REGISTER` (`/auth/register`) and aligned `signup.tsx` with the 10-character complexity rule.
3. **Error Handling & Input Normalization:**
   - Updated `mobile-app/services/api/apiClient.ts` to sanitize non-JSON HTML error responses and handle `400`, `401`, `403`, `404`, `429`, `500+`, `TIMEOUT`, and `NETWORK_ERROR`.
   - Updated `mobile-app/app/(auth)/login.tsx` to map `ACCESS_REQUEST_PENDING`, `ACCESS_REQUEST_REJECTED`, `ACCOUNT_INACTIVE`, `ACCOUNT_SUSPENDED`, `RATE_LIMIT_EXCEEDED`, `INVALID_CREDENTIALS`, `SESSION_EXPIRED`, `NETWORK_ERROR`, and `TIMEOUT` cleanly, and added `autoCorrect={false}` / `textContentType="emailAddress"` on the email input.

## 2. Files Modified (Mobile Only)
- `mobile-app/services/api/endpoints.ts`
- `mobile-app/services/api/apiClient.ts`
- `mobile-app/services/auth/authService.ts`
- `mobile-app/app/(auth)/login.tsx`
- `mobile-app/app/(auth)/signup.tsx`
- `mobile-app/tests/apiClient.test.ts`

## 3. Verification
- Local backend `POST http://localhost:5000/api/v1/auth/login` verified directly against demo customer credentials (`success: true`, `hasToken: true`, `role: CUSTOMER`).
- `mobile-app` `tsc --noEmit`, `eslint`, `vitest run`, and `git status --short` verified after final edits.
- **Website Integrity:** Zero files modified in `client/`, `server/`, `mobile/`, or root `package.json`.
