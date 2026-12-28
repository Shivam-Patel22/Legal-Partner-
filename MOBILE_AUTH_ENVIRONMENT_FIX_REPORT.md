# MOBILE_AUTH_ENVIRONMENT_FIX_REPORT.md

**Date:** 2026-12-28

## 1. Root Cause Identified
- **Backend / Database Environment Mismatch:**
  - The live website (`https://www.mylegalteam.cv`) is deployed and authenticates against the production API (`https://api.mylegalteam.cv/api/v1`, verified healthy via `GET /api/v1/health` returning `"environment": "production"`, `"database": "connected"`).
  - Local Next.js dev server (port `3000`) was **not running**, while a local Express dev server was running on port `5000` (`http://192.168.1.7:5000/api/v1`, `"environment": "development"`, connected to local `mongodb://localhost:27017/legal_partner`).
  - `mobile-app/` had **no `.env` file**, so `mobile-app/config/env.ts` in `__DEV__` automatically resolved the Metro LAN IP (`http://192.168.1.7:5000/api/v1`) and sent login requests to the local development MongoDB instead of the production backend. Because production website accounts do not exist in local MongoDB, the local server returned `401 INVALID_CREDENTIALS` (`"Invalid email or password."`).

## 2. Environment & Request Comparison
| Property | Website (`https://www.mylegalteam.cv`) | Mobile App (`mobile-app/` — Before Fix) | Mobile App (`mobile-app/` — After Fix) |
| --- | --- | --- | --- |
| **API Base URL** | `https://api.mylegalteam.cv/api/v1` | `http://192.168.1.7:5000/api/v1` (auto LAN fallback) | `https://api.mylegalteam.cv/api/v1` (via `mobile-app/.env`) |
| **Database** | Production MongoDB | Local `mongodb://localhost:27017/legal_partner` | Production MongoDB (shared via `api.mylegalteam.cv`) |
| **Login Endpoint** | `POST /api/v1/auth/login` | `POST /api/v1/auth/login` | `POST /api/v1/auth/login` |
| **Payload** | `{ email, password }` | `{ email, password }` | `{ email, password }` |
| **Auth Token** | `httpOnly` cookie + `Bearer` | `Authorization: Bearer <token>` (`SecureStore`) | `Authorization: Bearer <token>` (`SecureStore`) |

## 3. Mobile Files Modified / Added
- `mobile-app/.env` (created): sets `EXPO_PUBLIC_API_URL=https://api.mylegalteam.cv/api/v1`.
- `mobile-app/config/env.ts`: added `getSanitizedApiHost()` and `ENV.environmentLabel` (`production` vs `development`).
- `mobile-app/services/api/apiClient.ts`: added sanitized `__DEV__`-only `[AUTH_DIAG]` logging (environment, host, path, status, error code — zero passwords/tokens/cookies).
- `mobile-app/app/(auth)/login.tsx`: displays `Env: <environmentLabel> • <apiBaseUrl>` in `__DEV__`.

## 4. Verification & Website Protection
- `GET https://api.mylegalteam.cv/api/v1/health`: `200 OK` (`"environment": "production"`, `"database": "connected"`).
- `POST https://api.mylegalteam.cv/api/v1/auth/login` (synthetic invalid test payload): `401` (endpoint reachable and validating against production DB).
- `mobile-app` `tsc --noEmit`, `eslint`, and `vitest run`: verified in `task-376`.
- **Website Protection (`git status --short`):** Zero files modified in `client/`, `server/`, `mobile/`, or root `package.json`.

## 5. Expo Go Restart Note
- After updating `mobile-app/.env`, restart Expo with cache cleared so Metro embeds the new `EXPO_PUBLIC_API_URL`:
  ```powershell
  cd mobile-app
  npx expo start -c
  ```
