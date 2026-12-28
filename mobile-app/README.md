# My Legal Team — Mobile Application (`mobile-app/`)

Native Android and iOS application built with **React Native**, **Expo SDK 58**, **Expo Router**, **TypeScript**, and **TanStack Query**, reusing the existing `/api/v1` Express backend without modifying the Next.js website (`client/`) or backend (`server/`).

## Prerequisites

- Node.js 20+
- Running backend server (`npm run dev:server` from repository root, default port `5000`)
- Android Studio / emulator, Xcode / iOS simulator (macOS), or Expo Go on a physical device

## Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

- `EXPO_PUBLIC_API_URL`: Base URL for the Express `/api/v1` API. In Expo Go development, if unset or set to `localhost`, `config/env.ts` automatically resolves the Metro host machine's LAN IP.

## Installation & Running

```bash
cd mobile-app
npm install
npm run start      # Start Expo dev server
npm run android    # Launch on Android
npm run ios        # Launch on iOS (macOS)
```

## Verification & Quality Checks

```bash
npm run typecheck  # TypeScript strict check (tsc --noEmit)
npm run lint       # ESLint
npm run test       # Vitest unit tests
```

## Production & EAS Builds (`eas.json`)

- **Preview Android APK:** `npx eas-cli build --platform android --profile preview`
- **Production Android AAB:** `npx eas-cli build --platform android --profile production`
- **Production iOS:** `npx eas-cli build --platform ios --profile production`

## Architecture Summary

- `app/onboarding/index.tsx`: 3-step native onboarding with Skip, Next/Previous, pagination dots, and persistent completion flag.
- `app/(auth)/*`: Login, Signup (Customer/Provider), 6-digit Email OTP verification, Forgot Password, Reset Password.
- `app/(tabs)/*`: Role-aware Dashboard, Marketplace/Jobs Discover, Activity (Bookings/Invoices/Mandates/Consents), Profile & Device Security.
- `app/services/[slug].tsx`, `app/companies/[slug].tsx`, `app/jobs/[id].tsx`: Native detail and action screens.
- `services/api/apiClient.ts`: Centralized Bearer-authenticated fetch client with timeout, normalized errors, and 401 session-expiry handling.
- `services/storage/secureStorage.ts`: `expo-secure-store` for JWT tokens & user session; `AsyncStorage` for `onboarding_completed`.
