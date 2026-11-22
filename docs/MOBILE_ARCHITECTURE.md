# Legal Partner Mobile Architecture Specification
**Document Version:** 1.0.0  
**Stack:** React Native (0.88+) + Expo SDK 58 + Expo Router (v58) + TypeScript Strict  
**Security Tier:** High-Confidentiality Legal Lateral Recruitment Platform  

---

## 1. System Topology & Monorepo Boundaries

```
[ Next.js 14 Web Client ]       [ React Native / Expo 58 Mobile ]
(React 18.3, Web / DOM)         (React 19.3, Android & iOS Native)
           \                                    /
            \                                  /
         [ Express.js REST API (/api/v1) ]
                        |
            [ MongoDB Database (Mongoose) ]
```

### Dependency Isolation
* `/mobile` is an **independent package** located outside root npm workspaces.
* Node modules, TypeScript configurations, and lockfiles are isolated to prevent version collisions between Next.js React 18 and Expo React 19.
* Pure TypeScript contracts and schemas are mirrored in `mobile/src/shared/` with `@mirror:` tracking annotations.

---

## 2. Security & Confidentiality Architecture

### 2.1 Hardware-Backed Token & Credential Storage
* Auth tokens and active user records are stored exclusively via `expo-secure-store` using Android Keystore (AES-256 GCM) and iOS Keychain (`kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`).
* Plaintext storage engines (`AsyncStorage`) and browser-bound APIs (`localStorage`, `sessionStorage`) are prohibited.
* Zero storage of plaintext passwords, MFA secrets, or sensitive candidate dossiers.

### 2.2 Screen Privacy & App-Switcher Shield
* Sensitive routes (Candidate Dossiers, Confidential Messages, Conflict Checks, DPDP Consent Register, SRA Audit Logs) activate `expo-screen-capture` (`preventScreenCaptureAsync()`) to block OS screenshots and screen recorders.
* An application lifecycle listener (`AppState`) displays an opaque privacy cover screen whenever the app is backgrounded to prevent exposure in the native task switcher / recent apps carousel.

### 2.3 Strict Anonymisation Boundary
* Candidates are addressed and displayed strictly by reference codes (e.g. `REF-7718`, `LP-LON-PE-091`).
* Unredacted candidate identity (legal names, contact phone, personal email, current firm) is retained solely in server-side AES-GCM encrypted collections (`CandidateIdentityModel`) and is never decrypted until Stage 2 bilateral consent is sealed and executed.

### 2.4 Inactivity Watchdog & Biometric Re-authentication
* A 15-minute background/idle timer locks the workspace.
* Resuming the locked app presents a biometric prompt (`expo-local-authentication`) for authorized users, with a fallback to credentials.
* On HTTP 401 or user logout, an atomic cleanup triggers:
  1. Purges tokens in `expo-secure-store`.
  2. Clears TanStack Query cache in memory (`queryClient.clear()`).
  3. Resets Expo Router navigation history to `/(auth)/login`.

---

## 3. Navigation & Route Architecture

Expo Router v58 leverages file-based routing with native navigation primitives:

```
app/
├── _layout.tsx                     # Root App Shell (QueryClientProvider, AuthProvider, Theme)
├── (auth)/                         # Unauthenticated Stack
│   ├── _layout.tsx                 # Stack navigator with header disabled
│   ├── login.tsx                   # Password sign-in, access request alerts
│   └── signup.tsx                  # Request Platform Access (role select + honeypot)
└── (app)/                          # Authenticated Shell
    ├── _layout.tsx                 # Dynamic Bottom Tabs (Role-tailored, max 5 tabs)
    ├── index.tsx                   # Overview Dashboard (delegates to role-specific dashboard)
    ├── candidates/
    │   ├── index.tsx               # Anonymised Discovery FlatList
    │   └── [refCode].tsx           # Confidential candidate profile & matter log
    ├── mandates/
    │   ├── index.tsx               # Retained search mandates list & filter chips
    │   └── [ref].tsx               # Mandate pipeline details
    ├── interviews/
    │   ├── index.tsx               # Lateral interviews list & ICS export
    │   └── [id].tsx                # Debrief & scorecard feedback
    ├── messages/
    │   ├── index.tsx               # Encrypted conversations list
    │   └── [id].tsx                # Message thread (Inverted FlatList + KeyboardAvoidingView)
    ├── consent-nda/
    │   └── index.tsx               # DPDP consent ledger & bilateral NDAs
    ├── conflicts/
    │   └── index.tsx               # Matter conflict clearance register
    ├── portability/
    │   └── index.tsx               # 10-dimension assessment & scenario modeling
    ├── analytics/
    │   └── index.tsx               # Market intelligence & CSV export
    ├── audit-logs/
    │   └── index.tsx               # SRA compliance audit trail & cryptographic integrity
    ├── settings/
    │   └── index.tsx               # Settings & Active Role Scope Switcher
    └── more.tsx                    # Overflow sheet for views not pinned to bottom tabs
```

---

## 4. Design Tokens & Styling Architecture

### 4.1 Token Schema (`src/theme/tokens.ts`)
* **Navy Primary:** `#14213D` (Dark: `#000A24`, Surface: `#1E2D4A`, Border: `#233862`)
* **Coral Accent:** `#FF6B5B` (Active CTA, unread pills, focus rings)
* **Amber Neutral:** `#F4A261` (Warnings, pending stages, review tags)
* **Canvas Surfaces:** `#F8FAFC` (App background), `#F1F5F9` (Subtle container), `#FFFFFF` (Cards)
* **Slate Text:** Body `#334155`, Muted `#64748B`, Dark `#0F172A`, Line `#E2E8F0`

### 4.2 Typography & Accessibility
* **Headings:** Newsreader serif styling.
* **Body Text:** Inter sans-serif styling.
* **Data & Badges:** Monospace styling for reference codes and cryptographic hashes.
* **Minimum Touch Target:** 48dp on Android, 44pt on iOS.
* **Layout Geometry:** 8dp modular spacing rhythm (4, 8, 12, 16, 20, 24, 32, 48).
