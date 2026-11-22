# Legal Partner — Mobile Client (React Native + Expo SDK 58)

Confidential Lateral Partner Placement Platform Native Mobile Application. Built with Expo SDK 58, React Native 0.88, React 19, TypeScript (strict mode), and TanStack Query v5.

---

## 1. Quick Start

### Prerequisites
* Node.js v20+
* Android Studio (with an Android 14/15 Virtual Device) or physical Android device
* (Optional) macOS + Xcode 16 for iOS Simulator

### Installation
From the repository root:
```bash
cd mobile
npm install
```

### Running Locally
1. Start the backend server (from repo root in a separate terminal):
```bash
npm run dev:server
```

2. Start the Expo development server:
```bash
cd mobile
npm start
```

Press `a` in the terminal to launch on an Android emulator, or `i` for iOS Simulator.

---

## 2. API Environment & Network Configuration

Create a `.env` file in `/mobile`:
```ini
EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api/v1
```

* **Android Emulator:** Uses `http://10.0.2.2:5000/api/v1` to communicate with the host machine's Express server on `localhost:5000`.
* **Physical Device (Expo Go / Development Client):** Replace `10.0.2.2` with your host computer's local Wi-Fi IP address (e.g. `http://192.168.1.45:5000/api/v1`).
* **Production Builds:** Strictly requires HTTPS (e.g. `https://api.legalpartner.com/api/v1`).

---

## 3. Verification & Quality Commands

```bash
# 1. Strict TypeScript type check
npm run typecheck

# 2. ESLint check across src and app
npm run lint

# 3. Unit and component test suites (37 passing tests across 8 suites)
npm test

# 4. Production Hermes bundle test
npx expo export --platform android
```

---

## 4. Deep Linking

The app registers the custom scheme `legalpartner://`. Test deep links using `uri-scheme`:

```bash
# Open Mandates screen
npx uri-scheme open "legalpartner://mandates" --android

# Open Candidates directory
npx uri-scheme open "legalpartner://candidates" --android

# Open Portability Model
npx uri-scheme open "legalpartner://portability" --android
```

---

## 5. EAS Build & Release Preparation

The app is pre-configured with `eas.json` for three deployment tiers:

### 1. Preview APK (Direct Sideloading for QA / Internal Testers)
Generate a standalone Android `.apk` file that can be installed on any physical device or emulator without Google Play Store approval:
```bash
cd mobile
npx eas build --profile preview --platform android
```

### 2. Local Android Development Build (No cloud account required)
```bash
cd mobile
npx expo run:android
```

### 3. Production App Bundle (.aab)
```bash
cd mobile
npx eas build --profile production --platform android
```

### iOS Notes
* iOS build requires an Apple Developer Account with associated Team ID in `eas.json`.
* Biometric authentication (`NSFaceIDUsageDescription`) is configured in `app.config.ts`.
* For local iOS testing on macOS:
```bash
npx expo run:ios
```

---

## 6. Architecture & Directory Map

```
mobile/
├── app/                             # Expo Router file-based routes
│   ├── _layout.tsx                  # Root layout (QueryClient, AuthProvider, LockOverlay)
│   ├── (auth)/                      # Authentication group
│   │   ├── _layout.tsx
│   │   ├── login.tsx                # Secure sign-in with biometric unlock
│   │   └── signup.tsx               # Access request submission
│   └── (app)/                       # Authenticated workspace tabs & views
│       ├── _layout.tsx              # Dynamic 5-tab bar + hidden route registration
│       ├── index.tsx                # Dynamic role dashboard router (10 roles)
│       ├── mandates.tsx             # Mandate list, practice filters, create modal, tablet master-detail
│       ├── candidates.tsx           # Anonymised candidate directory, Stage-2 consent trigger, screenshot protection
│       ├── interviews.tsx           # Upcoming/past interview lists, ICS calendar export, debrief scorecard
│       ├── messages.tsx             # Encrypted conversation threads, master-detail on tablet
│       ├── consent-nda.tsx          # DPDP Section 6 withdrawal, bilateral NDAs, status filters
│       ├── conflicts.tsx            # SRA Code of Conduct clearance register, ethical wall status
│       ├── portability.tsx          # 10-dimension portability audit, 3 financial scenarios (GBP)
│       ├── analytics.tsx            # Market benchmarks, practice demand, DPDP cell suppression, CSV export
│       ├── audit-logs.tsx           # Cryptographic Merkle tree ledger, chain verification, audit pack export
│       ├── settings.tsx             # Session security, biometrics toggle, DPDP controls
│       ├── notifications.tsx        # Notification feed, mark-read actions
│       ├── more.tsx                 # Secondary workspace navigation, Active Role Scope switcher
│       └── admin/
│           └── access-requests.tsx  # Admin access request approval & role assignment queue
├── src/
│   ├── api/                         # Typed HTTP client, endpoints, React Query client
│   ├── auth/                        # SecureStore persistence, biometric helpers, AuthContext
│   ├── components/
│   │   ├── common/                  # UI kit (Button, Card, Badge, KpiCard, TextField, etc.)
│   │   ├── dashboards/              # 9 dedicated role-specific home components
│   │   └── navigation/              # NetworkBanner, ActiveRoleBanner
│   ├── hooks/                       # useWorkspaceDashboard, useBiometrics
│   ├── shared/                      # Pure TypeScript schemas, roles, formatters
│   └── theme/                       # Design tokens, typography (Newsreader serif, 8dp scale)
├── eas.json                         # EAS build profiles (development, preview APK, production)
└── app.config.ts                    # Dynamic Expo configuration & native plugins
```

---

## 7. Security & Confidentiality Architecture

* **Hardware-backed Storage:** Tokens and credentials are stored strictly in `expo-secure-store` using Android Keystore / iOS Keychain. Never `AsyncStorage`, plaintext logs, or URLs.
* **Screen-Capture Protection:** `expo-screen-capture` activates `FLAG_SECURE` on sensitive candidate, portability, and audit screens to prevent screenshots and screen recording.
* **App-Switcher Privacy & Inactivity Lock:** `LockOverlay.tsx` automatically enforces a 15-minute inactivity lock and conceals confidential client data when switching apps.
* **100% Anonymised Candidate Discovery:** Outside of executed Stage 2 bilateral consent, all candidate references are strictly pseudonymous (`REF-7718`, `LP-LON-PE-091`). Direct candidate names remain AES-256-GCM encrypted on the backend.
