# Confidential Legal Lateral Placement Platform — Mobile Migration Plan
**Document Version:** 1.0.0 (Phase 0 Architecture & Execution Blueprint)  
**Author:** Senior React Native / Mobile Platform Engineer  
**Status:** Pending Approval for Phase 1 Execution  

---

## Executive Summary

This document specifies the end-to-end engineering architecture, technical feasibility audit, and phased delivery plan for porting the confidential **Legal Partner** lateral placement platform to a native mobile application (Android-first, iOS-ready).

The mobile client will be constructed in `/mobile` as an independent Expo (SDK 58) TypeScript application calling the existing Express + Mongoose REST API (`/api/v1`). It preserves 100% of the platform's core security invariants (staged consent, anonymised discovery, immutable audit trails, and strict role segregation) while adapting the rich desktop workspace into an ergonomic mobile interface.

---

## 1. Codebase Audit & Reuse Analysis

### 1.1 Pure TypeScript Code Reusability (Directly Shareable or Ported)
The following modules contain zero DOM, browser, Next.js, or CSS dependencies and can be extracted into pure TypeScript libraries or referenced by `/mobile`:

| Domain / Module | Source Location | Mobile Reuse Strategy |
| :--- | :--- | :--- |
| **Platform Roles & Definitions** | `client/app/workspace/page.tsx` (`ROLE_DEFINITIONS`) | Extract to `shared/constants/roles.ts`. Defines 10 platform roles, badge names, descriptions, and `permittedViews`. |
| **Role Scoping Constants** | `server/src/middleware/activeRole.middleware.ts` | Valid roles array (`VALID_PLATFORM_ROLES`) reusable for navigation and scoping guards. |
| **API Response Contract** | `client/lib/api.ts` (`ApiResponse<T>`) | Exact `{ success, data, error: { code, message, details } }` contract reused in mobile API client. |
| **Zod Validation Schemas** | `server/src/routes/auth.routes.ts`, `interview.routes.ts`, `admin.routes.ts` | Client-side input validation for login, signup/access request, interview scheduling, conflict notes, and consent reviews. |
| **Formatters & Helpers** | `client/app/workspace/page.tsx`, `InterviewsView.tsx` | Currency formatters (`£X.XM`), date/time formatters (`en-GB` GMT), and ICS calendar string generators. |
| **Status Badge & Evidence Mappings** | `client/app/workspace/page.tsx` (`getEvidenceBadge`) | Mapping evidence labels (`verified`, `candidate-reported`, `firm-reported`, `estimated`) to tokenized status colors. |
| **Dashboard KPI & Section Types** | `server/src/services/dashboards/types.ts` | `DashboardKpi`, `DashboardUserPayload`, `RoleDashboardResponse`, `HomeType` directly used for typed query hooks. |
| **Portability Model Multipliers** | `client/app/workspace/components/views/PortabilityView.tsx` | 10-dimension assessment scoring, scenario multipliers (`conservative` 0.75, `expected` 1.0, `optimistic` 1.15). |

### 1.2 Web-Bound Code (Must Be Re-engineered for React Native)
The web implementation relies heavily on browser and DOM primitives that cannot execute on React Native:

| Web Implementation | Browser / Web Primitive | Mobile Native Architecture |
| :--- | :--- | :--- |
| **UI Structure & Layout** | `div`, `section`, `main`, `header`, `table`, `thead`, `tbody`, `tr`, `td` | `View`, `SafeAreaView`, `FlatList`, `ScrollView`, customized native `Card` and `ListItem` components. |
| **Styling** | Tailwind CSS utility classes (`className="..."`), PostCSS | StyleSheet API utilizing strict theme tokens (`src/theme/tokens.ts`). No runtime CSS injection. |
| **Motion & Micro-interactions** | `motion/react` (`motion.div`, `AnimatePresence`) | `react-native-reanimated` (v3/v4) running on the UI thread, paired with `react-native-gesture-handler`. Full support for `reducedMotion`. |
| **Session & Token Storage** | `localStorage.getItem('lp_token')`, `sessionStorage` | `expo-secure-store` hardware-backed keychain/keystore. No plain text tokens in storage. |
| **Routing & Navigation** | Next.js App Router (`useRouter`, `useSearchParams`, `next/link`) | `expo-router` (v58) with file-based native stack (`Stack`) and bottom tabs (`Tabs`). |
| **Cookie Authentication** | `credentials: 'include'` (httpOnly cookies) | Explicit `Authorization: Bearer <token>` header injection on all requests. |
| **File Downloads & Sharing** | `Blob`, `URL.createObjectURL`, `<a download="...">` | `expo-file-system` to write to application cache, followed by `expo-sharing` native share sheet. |
| **Modals & Overlays** | Absolute positioned `div` with backdrop blur and CSS fixed positioning | React Native `Modal` or `@gorhom/bottom-sheet` / reanimated bottom sheets with safe-area scrim. |
| **Wide Data Tables** | 8-column wide HTML tables with horizontal overflow (`min-w-[1000px]`) | Mobile Card List with summary chips, expandable accordion panels, and Master-Detail views on tablets. |
| **Active Role Scope Header** | `sessionStorage.getItem('lp_active_scope')` | Persisted in SecureStore or TanStack Query cache, injected as `X-Active-Role` HTTP header. |

---

## 2. Target Mobile Architecture (`/mobile`)

### 2.1 Monorepo Strategy & Dependency Isolation
* **Decision:** `/mobile` will be established as an **independent package OUTSIDE the root npm workspaces** (maintaining its own `package.json`, `package-lock.json`, and `node_modules`).
* **Root Justification:**
  1. The root web workspace operates on **Next.js 14** pinned to **React 18.3.1**.
  2. The latest stable **Expo SDK 58** (`expo@~58.0.26`, `expo-router@~58.0.32`) runs on **React Native 0.78+ / React 19**.
  3. Hoisting React versions across a unified root workspace causes fatal version collisions between Next.js React 18 renderers and React Native React 19 reconcilers.
  4. Metro bundler symlink resolution with hoisted workspace packages introduces fragile resolution issues on Windows.
* **Shared Code Sharing:** Pure TypeScript contracts, zod schemas, and constants are mirrored into `mobile/src/shared/` without modifying `/client` or `/server`. Every mirrored file is tracked with a header tag `// @mirror: [original-path]` for automated deduplication once the web app upgrades.

### 2.2 Directory Structure (`/mobile`)
```
/mobile
├── .env.example                       # Local & staging environment configuration
├── app.config.ts                      # Dynamic Expo config (version, package ID, permissions)
├── app.json                           # Expo manifest
├── babel.config.js                    # Reanimated plugin configuration
├── package.json                       # Independent dependencies & scripts
├── tsconfig.json                      # Strict TypeScript configuration
├── assets/                            # Brand assets (icon, splash, favicon, adaptive-icon)
├── src/
│   ├── api/
│   │   ├── client.ts                  # Typed apiClient (fetch, Bearer token, timeout, error normalization)
│   │   ├── endpoints.ts               # Centralized endpoint string constants
│   │   ├── queryClient.ts             # TanStack Query client & offline cache config
│   │   └── types.ts                   # ApiResponse, ApiError, pagination interfaces
│   ├── auth/
│   │   ├── authContext.tsx            # Auth provider & state machine
│   │   ├── secureStore.ts             # Hardware-backed token & credential storage
│   │   └── useBiometrics.ts           # Optional biometric resume unlock (expo-local-authentication)
│   ├── components/
│   │   ├── common/                    # Core UI Kit
│   │   │   ├── Screen.tsx             # SafeAreaView wrapper with statusBar & background handling
│   │   │   ├── Button.tsx             # Pressable with active opacity, loading spinner, variants
│   │   │   ├── TextField.tsx          # Accessible TextInput with label, error, password toggle
│   │   │   ├── Card.tsx               # Elevated/bordered surface container
│   │   │   ├── KpiCard.tsx            # Key performance indicator card with trend/status
│   │   │   ├── Badge.tsx              # Evidence, stage, and role pill badges
│   │   │   ├── EmptyState.tsx         # Zero-data illustration & action prompt
│   │   │   ├── ErrorPanel.tsx         # Graceful error banner with retry trigger
│   │   │   ├── Skeleton.tsx           # Content placeholder loading animation
│   │   │   ├── BottomSheet.tsx        # Accessible slide-up action sheet / modal
│   │   │   └── Toast.tsx              # Ephemeral feedback alerts
│   │   └── navigation/
│   │       ├── ActiveRoleBanner.tsx   # Header pill indicating preview scope (admin view-as)
│   │       └── NetworkBanner.tsx      # Offline / degraded connectivity banner
│   ├── hooks/                         # Custom application hooks
│   │   ├── useActiveRole.ts           # Role-scoping hook (reads x-effective-role)
│   │   ├── useSecurityPrivacy.ts      # Screen capture prevention & privacy shield
│   │   └── useAppTimeout.ts           # Session inactivity watchdog
│   ├── shared/                        # Mirrored pure-TS contracts from backend
│   │   ├── roles.ts                   # PlatformRole & permittedViews definitions
│   │   ├── schemas.ts                 # Zod validation schemas
│   │   └── formatters.ts              # Currency, date, and reference formatters
│   ├── theme/
│   │   ├── tokens.ts                  # Web-aligned design tokens (Navy, Coral, Cream, Slate)
│   │   └── typography.ts              # Font weights, sizes, line heights, letter spacing
│   └── utils/
│       ├── calendar.ts                # ICS generator for lateral interviews
│       └── export.ts                  # expo-file-system + expo-sharing bridge
└── app/                               # Expo Router file-based route tree
    ├── _layout.tsx                    # Root provider shell (QueryClient, AuthProvider, Theme)
    ├── (auth)/                        # Authentication Route Group
    │   ├── _layout.tsx                # Auth stack layout
    │   ├── login.tsx                  # Sign In (with pending/rejected access feedback)
    │   └── signup.tsx                 # Request Platform Access (with role selection & honeypot)
    ├── (app)/                         # Authenticated Application Route Group
    │   ├── _layout.tsx                # Dynamic role-driven bottom tab navigation
    │   ├── index.tsx                  # Role Home router (delegates to role-specific dashboard)
    │   ├── candidates/                # Anonymised Candidate Discovery
    │   │   ├── index.tsx              # Searchable candidate card list (FlatList)
    │   │   └── [refCode].tsx          # Anonymised candidate dossier & portability breakdown
    │   ├── mandates/                  # Partner Search Mandates
    │   │   ├── index.tsx              # Mandate list & stage chips
    │   │   └── [ref].tsx              # Retained mandate details & candidate pipeline
    │   ├── interviews/                # Lateral Interviews
    │   │   ├── index.tsx              # Scheduled interviews list & calendar export
    │   │   └── [id].tsx               # Interview debrief & feedback submission
    │   ├── messages/                  # Secure Encrypted Communications
    │   │   ├── index.tsx              # Conversations list & unread counters
    │   │   └── [id].tsx               # Thread chat view with keyboard-avoiding container
    │   ├── consent-nda/               # DPDP Consent Ledger & NDAs
    │   │   └── index.tsx              # Staged consents list & countersignature status
    │   ├── conflicts/                 # Lateral Conflict Clearance
    │   │   └── index.tsx              # Matter adverse check register & ethical walls
    │   ├── portability/               # 10-Dimension Portability Model
    │   │   └── index.tsx              # Multi-scenario book projector & evidence audit
    │   ├── analytics/                 # Market Intelligence & Benchmarks
    │   │   └── index.tsx              # Native bar charts & practice distribution
    │   ├── audit-logs/                # Immutable SRA Audit Trail
    │   │   └── index.tsx              # Chronological event log & Merkle root verifier
    │   ├── settings/                  # User Settings & Statutory Controls
    │   │   └── index.tsx              # Preferences, security review, active scope switch
    │   └── more.tsx                   # Overflow menu for role-permitted views not on bottom bar
    └── +not-found.tsx                 # Fallback error screen
```

### 2.3 Data-Fetching & Offline Approach: TanStack Query (Justification)
* **Adoption:** `@tanstack/react-query` (v5) is chosen as the foundational data management engine.
* **Technical Justification:**
  1. **Lifecycle Integration:** Seamlessly integrates with React Native's backgrounding/resuming via `focusManager` and network connectivity via `onlineManager`.
  2. **Cache Isolation by Role:** Automatic query key namespaces `['dashboard', activeRole, userId]` prevent cross-contamination when platform administrators toggle Active Role Scopes.
  3. **Pull-to-Refresh & Optimistic Actions:** Native `RefreshControl` integrates directly with `query.refetch()`. Message sending and task completion leverage optimistic mutations with automatic rollback.
  4. **Strict Confidentiality:** The cache can be configured with `staleTime: 2 * 60 * 1000` (2 minutes) and a zero-persistence policy for sensitive candidate and consent data. On logout or session timeout, `queryClient.clear()` instantly purges all in-memory data.

---

## 3. Web-to-Native Replacement Matrix

| Web Pattern (`/client`) | React Native Equivalent (`/mobile`) | Implementation Notes |
| :--- | :--- | :--- |
| `<div>`, `<section>`, `<main>` | `<View>`, `<SafeAreaView>` | Strict use of `react-native-safe-area-context` to respect notches, camera cutouts, and bottom gesture home indicators. |
| `<h1 className="font-serif">` | `<Text style={typography.headlineXl}>` | Custom font family loader (`expo-font`) supporting *Newsreader* (or serif fallback). |
| `<button className="hover:...">` | `<Pressable style={({ pressed }) => [...]}>` | Eliminates desktop hover states; implements instant active opacity (0.7) and Android ripple effects. |
| `<input type="password">` | `<TextInput secureTextEntry={!visible}>` | Integrated eye icon toggle, `autoCapitalize="none"`, `autoCorrect={false}`, `textContentType="password"`. |
| `<table min-w-[1000px]>` | `<FlatList renderItem={...}>` | Transformed from wide tables into structured cards with badge rows, key metrics, and tap-to-expand details. |
| `motion/react` animations | `react-native-reanimated` | Declarative 60fps UI thread springs and fades; gracefully bypasses animations when system `reducedMotion` is enabled. |
| `window.location.href = '/login'` | `router.replace('/(auth)/login')` | Expo Router programmatic navigation with back-stack purging. |
| `localStorage.setItem('lp_token')`| `SecureStore.setItemAsync('lp_token')` | Stored exclusively in encrypted iOS Keychain / Android EncryptedSharedPreferences. |
| `a.download = 'export.csv'` | `FileSystem.writeAsStringAsync` + `Sharing.shareAsync` | Saves generated/fetched CSV/ICS/JSON to app cache and triggers native OS share sheet. |
| `document.body.appendChild(...)` | Native Share / Save Action | DOM manipulation replaced with platform intent actions. |

---

## 4. Screen Parity & Role-Based Navigation Matrix

### 4.1 Comprehensive Screen Parity Mapping

| Web View / Sub-feature | Mobile Screen Route | Target Priority | Primary Roles | Backend Endpoints Required | Key UX / Risk Considerations |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Authentication / Login** | `/(auth)/login` | Phase 2 (P0) | All Roles | `POST /auth/login`, `GET /auth/demo-accounts` | Show pending/rejected access requests clearly; auto-fill support. |
| **Request Access / Signup** | `/(auth)/signup` | Phase 2 (P0) | Unauthenticated | `POST /auth/signup` | Form field validation matching Zod schema; hidden honeypot. |
| **Role Dashboard (Overview)**| `/(app)/index` | Phase 3 (P0) | All Roles | `GET /workspace/dashboard`, `PATCH /workspace/tasks/:id` | 10 distinct role layouts; pull-to-refresh; interactive checklist tasks. |
| **Mandates** | `/(app)/mandates` | Phase 4 (P0) | Recruiter, AM, Consultant, Admin | `GET /mandates`, `POST /mandates` | Filter by practice & tier; modal for new retained mandate. |
| **Candidates (Discovery)** | `/(app)/candidates` | Phase 4 (P0) | Recruiter, Consultant, Analyst, Admin | `GET /admin/candidates`, `GET /candidate/access-history` | 100% Anonymised; stage badges; match score indicator; card layout. |
| **Candidate Profile** | `/(app)/candidates/[refCode]` | Phase 4 (P0) | Recruiter, Consultant, Firm, Admin | `GET /portability/:candidateRef`, `POST /workspace/candidates/:id/consent-request` | Protected by `expo-screen-capture`; verified matters list. |
| **Lateral Interviews** | `/(app)/interviews` | Phase 4 (P1) | Recruiter, Firm, Consultant, Admin | `GET /interviews`, `POST /interviews`, `POST /interviews/:id/feedback` | Status filter tabs; tap to download `.ics` calendar invitation. |
| **Encrypted Messages** | `/(app)/messages` | Phase 4 (P1) | Recruiter, Firm, Candidate, AM, Admin | `GET /messages/conversations`, `GET /messages/conversations/:id/messages`, `POST ...` | Inverted FlatList; unread badges; end-to-end audit tagging. |
| **Consent & NDA Register** | `/(app)/consent-nda` | Phase 4 (P1) | Compliance, Candidate, Recruiter, Admin | `GET /consents`, `GET /consents/summary`, `GET /ndas`, `PATCH /consents/:id/withdraw` | Cryptographic SHA-256 hash preview; withdrawal action with audit log. |
| **Conflict Checks** | `/(app)/conflicts` | Phase 4 (P1) | Compliance, Senior Consultant, Firm, Admin | `GET /compliance/access-review`, `GET /admin/conflicts` | Adverse conflict alerts; ethical wall indicators. |
| **Portability Model** | `/(app)/portability` | Phase 4 (P1) | All Placement Roles | `GET /portability/:candidateRef`, `POST /portability/:candidateRef/review` | 3 scenarios (conservative/expected/optimistic); 10-dimension audit radar. |
| **Market Analytics** | `/(app)/analytics` | Phase 4 (P2) | Analyst, AM, Senior Consultant, Admin | `GET /analytics/market`, `GET /analytics/market/export` | Clean native bar representations; CSV export via native sharing. |
| **Audit Logs** | `/(app)/audit-logs` | Phase 4 (P2) | Compliance, Admin | `GET /workspace/audit-logs`, `GET /compliance/audit-certificate` | Immutable ledger; hash chain verification; audit pack export. |
| **Settings & Role Scope** | `/(app)/settings` | Phase 4 (P2) | All Roles | `GET /auth/me`, `POST /auth/active-role`, `GET /auth/preferences`, `PUT ...` | Active Role Scope switcher (Admin only); notification toggles. |
| **Admin Console (Desktop)** | `Not in Mobile v1` | Deprioritized | Super Admin | `/admin/*` desktop console | Full desktop tables omitted; essential access request approval in Phase 5. |
| **Placements Calibration** | `In More Menu` | Phase 4 (P2) | Recruiter, AM, Admin | `GET /placements`, `GET /analytics/calibration` | 365-day retention checkpoint tracking. |
| **Firm Readiness** | `In More Menu` | Phase 4 (P2) | AM, Recruiter, Admin | `GET /readiness/:firmId`, `GET /integration-plans/:placementId` | Integration milestone progress cards. |
| **Clearance Packs** | `In More Menu` | Phase 4 (P2) | Recruiter, Compliance, Admin | `GET /clearance-packs` | Regulatory clearance dossier status. |
| **Team Lift-Outs** | `In More Menu` | Phase 4 (P2) | Senior Consultant, Recruiter, Admin | `GET /lift-outs` | Group practice portability matrix. |
| **Bench Depth Mapping** | `In More Menu` | Phase 4 (P2) | Analyst, AM, Admin | `GET /bench-maps` | Succession planning cards. |

---

### 4.2 Role-Tailored Bottom Navigation (Max 5 Tabs Per Role)
Derived dynamically from each role's `permittedViews`:

| Platform Role | Tab 1 (Home) | Tab 2 | Tab 3 | Tab 4 | Tab 5 (More) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **RECRUITER** | Overview | Candidates | Mandates | Messages | More (Interviews, Matching, Consent, Calibration, Lift-Outs) |
| **SENIOR_CONSULTANT** | Overview | Candidates | Mandates | Messages | More (Matching, Interviews, Conflicts, Consent, Analytics) |
| **CONSULTANT** | Overview | Candidates | Mandates | Interviews | More (Portability, Messages, Clearance Packs, Bench) |
| **RESEARCH_ANALYST** | Overview | Law Firms | Candidates | Mandates | More (Market Analytics) |
| **ACCOUNT_MANAGER** | Overview | Law Firms | Mandates | Messages | More (Interviews, Bench Depth, Analytics, Readiness) |
| **FIRM_USER** | Overview | Mandates | Matching | Messages | More (Interviews, Conflicts, Portability, Clearance) |
| **CANDIDATE** | Overview | My Profile | Consent & NDAs | Portability | More (Messages, Candidate Dossier) |
| **COMPLIANCE_OFFICER** | Overview | Consent & NDAs | Conflicts | Audit Logs | More (Mandates, Portability, Clearance, Settings) |
| **PLATFORM_ADMIN** | Overview | Access Requests | Mandates | Audit Logs | More (Candidates, Firms, Messages, Analytics, Scope Switcher) |
| **SUPER_ADMIN** | Overview | Access Requests | Mandates | Audit Logs | More (All platform views + Root Governance) |

---

## 5. Design Tokens & Visual Identity (Executive Legal Partner)

To match the web application exactly, the mobile theme maps directly to the web CSS variables and Tailwind configuration:

### 5.1 Color Palette (`src/theme/tokens.ts`)
```typescript
export const colors = {
  // Primary Navy & Dark Chrome
  navy: {
    primary: '#14213D',
    dark: '#000A24',
    surface: '#1E2D4A',
    border: '#233862',
  },
  // Coral Accent (CTAs, highlight badges, active indicators)
  coral: {
    primary: '#FF6B5B',
    hover: '#FA5846',
    subtle: 'rgba(255, 107, 91, 0.12)',
  },
  // Amber & Status Warning
  amber: {
    primary: '#F4A261',
    subtle: 'rgba(244, 162, 97, 0.15)',
  },
  // Light Canvas & Card Surfaces
  canvas: {
    background: '#F8FAFC',
    cool: '#F1F5F9',
    card: '#FFFFFF',
    cream: '#FAF6F0',
  },
  // Slate Neutral Hierarchy
  slate: {
    border: '#E2E8F0',
    line: '#CBD5E1',
    muted: '#64748B',
    body: '#334155',
    dark: '#0F172A',
  },
  // Semantic Indicators
  semantic: {
    success: '#059669',
    successBg: '#ECFDF5',
    warning: '#D97706',
    warningBg: '#FFFBEB',
    error: '#DC2626',
    errorBg: '#FEF2F2',
    info: '#2563EB',
    infoBg: '#EFF6FF',
  },
};
```

### 5.2 Typography Tokens
* **Headings:** Serif styling using `Newsreader` (or system serif fallback: `Charter` / `Georgia` on iOS, `serif` on Android).
* **Body & Labels:** Clean sans-serif using `Inter` (or system default `Roboto` / `SF Pro`).
* **Technical Codes & Badges:** Monospace `JetBrains Mono` / `SF Mono` for reference IDs (`REF-7718`, `MND-8492`), dates, and SHA-256 hashes.
* **Touch Targets & Geometry:**
  * Minimum touch target: **48dp** on Android, **44pt** on iOS.
  * Border radii: Cards `8dp`, Buttons `6dp`, Badges `4dp`.
  * Elevation / Shadow: Soft diffused ambient shadows (`shadowColor: '#0F172A'`, opacity 0.06).

---

## 6. Security, Privacy & Compliance Architecture

The Legal Partner platform governs high-stakes, strictly confidential partner-level recruitment. The mobile client enforces the following zero-trust controls:

1. **Token Protection:**
   * JWT session tokens are stored exclusively in `expo-secure-store` (hardware-backed Android Keystore / iOS Keychain).
   * Tokens are never written to `AsyncStorage`, application logs, query strings, or crash reports.
2. **Screen Capture & App Switcher Masking:**
   * `expo-screen-capture` is engaged on sensitive routes (Candidate Profile, Messages, Conflicts, Consent, Audit Logs).
   * When the application transitions to the background (app switcher preview), a secure privacy overlay obscures all displayed information to prevent bystander exposure.
3. **Session Inactivity Lockout:**
   * A 15-minute inactivity watchdog tracks user touch interactions and backgrounding.
   * On timeout, the app displays a lock screen requiring biometric verification (`expo-local-authentication`) to resume, or redirects to password login if biometrics are declined.
4. **Anonymisation Strictness:**
   * Candidate identities are never returned in discovery or shortlist payloads. Only cryptographically obscured references (`LP-LON-PE-091`) are displayed.
   * Candidate names and current firm identities exist only in AES-GCM encrypted records on the server and are revealed only following executed Stage 2 bilateral consent.
5. **Zero-Trace Logout:**
   * Logging out or receiving an HTTP 401 response executes an immediate atomic purge:
     1. Deletes tokens from `expo-secure-store`.
     2. Calls `queryClient.clear()` to empty all query cache and user data in memory.
     3. Clears role scopes and resets navigation state to `/(auth)/login`.

---

## 7. Proposed Backend Additions (Additive Only)

To provide first-class mobile capabilities without modifying any existing web routes or response shapes, the following **additive** enhancements are proposed:

| Proposed Route / Enhancement | HTTP Method | Auth / Roles | Justification & Payload Shape |
| :--- | :--- | :--- | :--- |
| `/api/v1/auth/device-token` | `POST` | Authenticated (All Roles) | **Push Notifications (Phase 6):** Registers the mobile device's Expo push token for interview alerts and urgent conflict notifications.<br>`Body: { token: string, platform: 'android' \| 'ios' }` |
| `/api/v1/auth/refresh` | `POST` | Public / Refresh Token | **Token Rotation:** Allows mobile app to refresh the 24-hour JWT session token seamlessly without forcing the user to re-enter credentials daily.<br>`Body: { refreshToken: string }` |
| **Optional Pagination Query Params** | `GET` | Authenticated | **List Virtualization:** Add optional `?page=1&limit=20` query parameter support to `GET /interviews` and `GET /consents` so mobile FlatLists can paginate data efficiently. Existing callers omitting `page` receive the full list as today. |

*(Note: These will not be implemented until reaching Phase 6 and receiving explicit user approval.)*

---

## 8. Technical Risks, Dependencies & Mitigations

| Identified Risk | Severity | Root Cause | Engineering Mitigation |
| :--- | :--- | :--- | :--- |
| **Local Android Emulator Connectivity** | High | Android emulators map `localhost` to the internal emulator loopback, failing to reach host API at `localhost:5000`. | Configure base URL dynamically: use `http://10.0.2.2:5000/api/v1` on Android emulator, LAN IP on physical devices, and strict HTTPS in preview/production. |
| **React 18 vs React 19 Version Clashes** | Critical | Next.js 14 requires React 18; Expo SDK 58 uses React 19. | Monorepo isolation: `/mobile` maintained as an independent project outside root workspaces with isolated `node_modules`. |
| **CORS / Preflight Restrictions** | Medium | Server `app.ts` checks origin for browser clients. Native mobile HTTP clients omit the `Origin` header. | Server `app.ts` already implements `if (!origin) return true;`. For Expo web/Go testing, server `.env` `CLIENT_ORIGIN` can include dev host. |
| **Push Notifications in Expo Go** | Medium | Remote push notifications with custom sound and channel configurations require native credentials and an Expo Development Build. | Defer push notification activation to Phase 6; use in-app notifications and mock banners during Phase 1–4 testing. |
| **File Downloads on Native** | Medium | DOM `Blob` and `<a download>` APIs do not exist in React Native. | Use `expo-file-system` to write UTF-8 / Base64 files to `FileSystem.cacheDirectory`, then open the native OS sharing sheet via `expo-sharing`. |
| **Large Virtualized Lists** | Low | Heavy data lists (e.g. 50+ candidates or audit logs) causing frame drops on budget Android devices. | Employ `FlatList` with `windowSize={5}`, `maxToRenderPerBatch={10}`, `initialNumToRender={8}`, and `getItemLayout` for fixed-height cards. |

---

## 9. Phased Execution Roadmap

* **Phase 0: Analyze and Plan (CURRENT)**
  * Comprehensive codebase inspection, endpoint cataloging, and migration plan creation.
  * Status: Complete. Awaiting approval to proceed to Phase 1.
* **Phase 1: Foundation**
  * Scaffold `/mobile` with Expo SDK 58, Expo Router, TypeScript strict mode.
  * Implement design token system, core UI kit (`Screen`, `Card`, `KpiCard`, `Badge`, `Button`, `TextField`, `Skeleton`, `Toast`).
  * Implement typed `apiClient`, `expo-secure-store` auth store, and role-based shell navigation.
* **Phase 2: Authentication Screens**
  * Implement `/(auth)/login` (with credential validation, error banners, and pending/rejected status handling).
  * Implement `/(auth)/signup` (Request Platform Access with position selection, honeypot, and confirmation state).
  * Session auto-restore and optional biometric unlock.
* **Phase 3: Role-Based Home Screens**
  * Build home screens for all 10 roles (one role at a time), connecting to `GET /workspace/dashboard`.
  * Pull-to-refresh, interactive task checklist, active role scope banner.
* **Phase 4: Core Workspace Screens**
  * Migrate screens one at a time: Mandates -> Candidates & Profile -> Interviews -> Messages -> Consent/NDA -> Conflicts -> Portability -> Analytics -> Audit Logs -> Settings.
* **Phase 5: Admin Essentials**
  * Mobile access request adjudication (Approve with role assignment / Reject with reason).
* **Phase 6: Native Device Capabilities**
  * Deep linking (`legalpartner://`), native file export/sharing, screen capture prevention, offline cache policies.
* **Phase 7: Quality & Rigor**
  * Unit tests, component tests (RNTL), accessibility audit (48dp targets, Dynamic Type, screen reader labels), performance profiling.
* **Phase 8: Build & Release Readiness**
  * Production `app.config.ts`, `eas.json` profiles, Android preview build (APK) guide.

---

## 10. Testing & Verification Protocol

For every screen and phase, the following three-gate verification will be enforced before requesting review:
1. **Static Analysis Gate:**
   * `tsc --noEmit` in `/mobile` must pass with 0 errors in strict mode.
   * `eslint` must pass with 0 errors.
   * Existing web client and server tests must remain 100% green.
2. **Automated Test Gate:**
   * Unit tests covering the API client, auth store, role router, and zod validators using Jest.
   * Screen rendering and interaction tests using React Native Testing Library.
3. **Manual Cross-Role Checklist:**
   * Login/logout with real credentials and session recovery.
   * Role navigation guard verification (verifying forbidden views are blocked).
   * Empty, loading (skeleton), error, and offline retry states.
   * Keyboard avoidance on input forms and chat views.
   * Android back-button behavior and screen-to-screen transitions.

---

## Conclusion & Gate Approval Request

Phase 0 analysis and planning is complete. No app code or repository history has been modified.
Upon your review and command to **"continue"**, Phase 1 (Foundation) will commence immediately.
