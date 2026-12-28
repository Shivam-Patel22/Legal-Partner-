# AUTHENTICATION_COMPATIBILITY.md

## 1. Existing Backend Auth Architecture (`server/src/middleware/auth.middleware.ts`, `server/src/routes/auth.routes.ts`)
- **Dual Token Support:** `authenticate` middleware accepts **both** `httpOnly` cookie (`lp_session`) and `Authorization: Bearer <token>` header (`headerToken` takes precedence over `cookieToken`).
- **Mobile Compatibility:** 100% compatible with React Native **without any backend changes**. Mobile stores the JWT in `expo-secure-store` and attaches `Authorization: Bearer <token>` on every authenticated request.
- **Same Accounts & Credentials:** Users log in with the exact same email, password, 6-digit Email OTP challenge (`POST /auth/verify-otp`), and password reset flow (`POST /auth/forgot-password`, `POST /auth/reset-password`).
- **Session Isolation:** Logging out on mobile calls `POST /auth/logout` and clears only the device's `SecureStore`, without invalidating the user's separate website browser session (unless the user explicitly invokes `POST /auth/logout-all`, which increments `tokenVersion` globally).
- **Session Expiry:** Any HTTP `401` clears `SecureStore` via `registerSessionExpiredHandler` in `mobile-app/services/api/apiClient.ts` and redirects to `/(auth)/login` with an expiry notice.
