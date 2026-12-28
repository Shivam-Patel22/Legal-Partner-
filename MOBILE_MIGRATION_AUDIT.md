# MOBILE_MIGRATION_AUDIT.md — Phase 0 Existing Project Audit

**Project:** Legal Partner / My Legal Team (`legal-partner`)
**Audit Date:** 2026-12-28
**Scope:** Read-only audit of `client/` (Next.js 14 website), `server/` (Express.js + MongoDB API), and existing `mobile/` (Expo Router app). No website or backend files were modified during this audit.

---

## 1. Existing Architecture Overview

The repository is an npm workspace monorepo (`package.json`) containing:

| Layer | Directory | Stack | Purpose |
| --- | --- | --- | --- |
| **Website Frontend** | `client/` | Next.js `^14.2.24`, React `^18.3.1`, TypeScript `^5.7.3`, Tailwind CSS `^3.4.17`, Radix UI, Lucide, Motion | Dual-domain web app: (1) Legal Services Marketplace ("My Legal Team") & (2) Confidential Legal Lateral Placement Platform ("Legal Partner") |
| **Backend API** | `server/` | Node.js, Express `^4.21.2`, Mongoose `^8.10.1` (MongoDB), Zod `^3.24.2`, Helmet, CORS, Cookie-Parser | REST API under `/api/v1/*`, JWT + httpOnly cookie & Bearer auth, RBAC, audit logging, Razorpay payments, file/export generation (`xlsx`, `jszip`) |
| **Existing Mobile App** | `mobile/` | Expo `~58.1.5`, Expo Router `~58.1.2`, React Native `0.88.2`, React `19.3.0`, TanStack Query `^5.108.2`, SecureStore, LocalAuthentication | Existing native mobile client already built in `/mobile` with 70+ routes and 22 Vitest suites (103 tests passing; 2 `tsc` module-declaration errors in `NativeCompanyMediaPicker.tsx`). |

> **Important Finding:** A mature Expo Router mobile application already exists in `mobile/`, and `AGENTS.md` includes a **Mobile EAS Update Policy** targeting `/mobile`. Before starting Phase 1, confirm whether to **extend/complete `mobile/`** or **scaffold a separate `mobile-app/`**.

---

## 2. Complete Screen Inventory (`client/app/`)

### 2.1 Public & Marketing Routes
| Web Route | Purpose | Key APIs Used | Mobile Equivalent Needed |
| --- | --- | --- | --- |
| `/` (`page.tsx`, `HomePageClient.tsx`) | Editorial homepage, service discovery, trust metrics | `/cms/pages/*`, `/categories`, `/services`, `/catalogue` | Public Home / Discovery tab + Onboarding entry |
| `/about`, `/partners`, `/testimonials`, `/faqs`, `/privacy`, `/terms` | Static/CMS informational pages | `/cms/pages/*`, `/cms/partners`, `/cms/testimonials`, `/cms/faqs` | Native CMS / Info screens |
| `/blog`, `/blog/[slug]` | Editorial articles & detail | `/cms/blog`, `/cms/blog/:slug` | Native Blog list & reader |
| `/careers`, `/careers/[slug]` | Open positions | `/cms/careers` | Native Careers list & detail |
| `/contact` | Contact inquiry form | `/cms/contact` | Native Contact form |
| `/feedback` | Platform feedback submission | `/reviews` / `/cms/contact` | Native Feedback screen |
| `/services`, `/services/[slug]` | Legal service catalogue & detail + enquiry/booking | `/services`, `/services/:slug`, `/categories`, `/bookings` | Native Service Catalogue & Detail |
| `/companies`, `/companies/[slug]` | Verified law firms & provider profiles | `/companies`, `/companies/:slug` | Native Firm Directory & Profile |
| `/jobs`, `/jobs/[jobId]` | Legal job board & application flow | `/jobs`, `/jobs/:id`, `/jobs/:id/apply` | Native Jobs list, detail, & apply sheet |
| `/providers/pricing` | Provider subscription tiers | `/cms/pricing-plans`, `/payments/*` | Native Pricing & Entitlements view |
| `/workshops`, `/workshops/[id]` | Legal workshops listing & detail | `/workshops` | Native Workshops list & detail *(gap in `mobile/`)* |
| `/consultations/[id]` | Consultation session detail | `/consultations` | Native Consultation detail *(gap in `mobile/`)* |
| `/verify` | Audit certificate / credential verification | `/compliance/audit-certificate/verify` | Native Verification screen *(gap in `mobile/`)* |

### 2.2 Authentication & Onboarding Routes
| Web Route | Purpose | Key APIs Used | Mobile Equivalent Needed |
| --- | --- | --- | --- |
| `/auth/login` | Email/password login + 6-digit Email OTP + Demo accounts | `POST /auth/login`, `POST /auth/verify-otp`, `POST /auth/resend-otp`, `GET /auth/demo-accounts` | Native Login + OTP modal/step |
| `/auth/signup` | Customer / Provider registration + Email OTP | `POST /auth/signup`, `POST /auth/verify-otp` | Native Signup with role selector |
| `/auth/forgot-password` | Request password reset | `POST /auth/forgot-password` | Native Forgot Password |
| `/auth/reset-password` | Complete password reset with token | `POST /auth/reset-password` | Native Reset Password |
| `/auth/consultant-register` | Consultant onboarding registration | `POST /consultants/*` | Native Consultant Registration *(gap in `mobile/`)* |
| `/admin/login` | Admin portal login | `POST /auth/login` | Unified Login with role-based routing |

### 2.3 Authenticated Workspace (`/workspace`), Consultant, & Payment Routes
| Web Route / View | Purpose | Roles | Mobile Equivalent |
| --- | --- | --- | --- |
| `/workspace` (`RoleHome`) | Role-specific KPIs & action queues | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `RECRUITER`, `SENIOR_CONSULTANT`, `CONSULTANT`, `RESEARCH_ANALYST`, `ACCOUNT_MANAGER`, `FIRM_USER`, `CANDIDATE`, `COMPLIANCE_OFFICER`, `CUSTOMER`, `PROVIDER` | Role-switched native Home dashboards |
| `CustomerDashboard` | Bookings, quotations, invoices, documents, reviews | `CUSTOMER` | `(customer)` tab group |
| `ProviderDashboard` | Company profile, services, bookings, invoices, practice tools, jobs | `PROVIDER` | `(provider)` tab group |
| `FirmsView`, `Mandates`, `Candidates` | Lateral placement CRM & matching | `RECRUITER`, `RESEARCH_ANALYST`, `PLATFORM_ADMIN` | `(app)` Mandates, Candidates, Firms |
| `InterviewsView`, `MessagesView` | Lateral interviews & encrypted messaging | All placement roles | `(app)` Interviews & Messages |
| `ConsentRegisterView`, `PrivacyRegisterView` | Statutory consent, bilateral NDAs, DPDP ledger | `COMPLIANCE_OFFICER`, `CANDIDATE`, `RECRUITER` | `(app)` Consent & NDA |
| `PortabilityView`, `PlacementsCalibrationView` | 10-dimension portability model & calibration | `RECRUITER`, `FIRM_USER`, `CANDIDATE` | `(app)` Portability |
| `ClearancePacksView`, `FirmReadinessIntegrationView`, `TeamLiftOutView`, `BenchDepthView` | Advanced lateral placement workflows | `RECRUITER`, `FIRM_USER`, `ACCOUNT_MANAGER` | Native views / secondary screens |
| `MarketAnalysisView`, `SettingsAccessView` | Market analytics, exports, settings, access requests | `RESEARCH_ANALYST`, `PLATFORM_ADMIN`, all | `(app)` Analytics & Settings |
| `/admin` | Super Admin & Marketplace Admin control center | `SUPER_ADMIN`, `PLATFORM_ADMIN` | `(admin)` tab group |
| `/consultant/status` | Consultant approval status | `CONSULTANT`, `SENIOR_CONSULTANT` | Native Consultant status |
| `/payment/success`, `/payment/failed`, `/payment/pending`, `/payment/cancelled` | Razorpay checkout outcome pages | `/payments/status/:id`, `/payments/verify` | Native Payment status / deep-link handler |

---

## 3. API Endpoint Inventory (`server/src/routes/index.ts`)

All endpoints are mounted under `/api/v1` (52 route modules):

- **Core & Auth:** `/health`, `/auth` (`/login`, `/signup`, `/register`, `/verify-otp`, `/resend-otp`, `/logout`, `/logout-all`, `/me`, `/permissions`, `/preferences`, `/active-role`, `/profile`, `/change-password`, `/request-email-change`, `/confirm-email-change`, `/forgot-password`, `/reset-password`, `/demo-accounts`)
- **Lateral Placement:** `/workspace`, `/decision-packs`, `/mandates`, `/firms`, `/interviews`, `/messages`, `/compliance`, `/placements`, `/analytics`, `/analytics/calibration`, `/analytics/clearance-timing`, `/readiness`, `/integration-plans`, `/clearance-packs`, `/dpdp`, `/candidate`, `/lift-outs`, `/bench-maps`, `/ai-readiness`, `/consents`, `/ndas`, `/portability`, `/settings`, `/admin`
- **Marketplace & Practice:** `/categories`, `/companies`, `/services`, `/bookings`, `/documents`, `/reviews`, `/notifications`, `/marketplace-admin`, `/catalogue`, `/invoices`, `/payments`, `/payments/razorpay`, `/practice`, `/jobs`, `/cms`, `/cms-admin`, `/realtime`, `/platform-analytics`, `/consultants`, `/requirements`, `/engagements`, `/business-compliance`, `/recommendations`, `/consultations`, `/workshops`, `/collaboration`

---

## 4. Authentication & Security Analysis

- **Mechanism (`server/src/middleware/auth.middleware.ts`):**
  - Supports **both** `Authorization: Bearer <token>` header **and** `lp_session` `httpOnly` cookie (`headerToken` takes precedence over `cookieToken`).
  - **Mobile compatibility:** Fully compatible with React Native without backend changes! Mobile should send `Authorization: Bearer <token>` and store the token in `expo-secure-store` (never `AsyncStorage` or `localStorage`).
- **OTP & Trusted Devices:** Login and signup may return `{ otpRequired: true, challengeId, maskedEmail }`, requiring `POST /auth/verify-otp` (6-digit code) or `POST /auth/resend-otp`.
- **RBAC & Active Role Scope:** `authenticate` verifies `isActive`, `isSuspended`, `tokenVersion`, and supports `POST /auth/active-role` role switching.
- **Confidentiality:** Identity fields live in `candidateIdentities` (encrypted) and are gated by staged disclosure + consent + audit logs.

---

## 5. Categorization of Existing Functionality

- **A. Reusable Backend Functionality (100% reusable as-is):** All 52 Express `/api/v1/*` route modules, MongoDB models, Zod validators, RBAC middleware, and Bearer token auth.
- **B. Reusable Framework-Independent Business Logic:** Role permission helpers, Zod schemas, currency/date formatters, portability/calibration calculation helpers, API endpoint constants.
- **C. Website-Specific Frontend (Rebuild/Keep Native):** Next.js App Router pages, `window`/`document`/`localStorage` access (`client/lib/api.ts`, `THEME_INIT_SCRIPT`), Tailwind CSS classes, Radix UI DOM primitives, `loadRazorpay.ts` browser script loader, `motion/react` web animations.

---

## 6. Mobile-Specific Implementation Requirements & Potential Blockers

1. **Directory Decision (`mobile/` vs `mobile-app/`):** `mobile/` already exists with 70+ Expo Router screens and 103 passing tests, and `AGENTS.md` mandates EAS updates for `/mobile`. Creating a duplicate `mobile-app/` from scratch would duplicate work unless explicitly desired.
2. **Missing/Broken Type Declarations in `mobile/`:** `npm --prefix mobile run typecheck` currently fails with 2 errors in `src/components/upload/NativeCompanyMediaPicker.tsx` (`expo-image-picker` and `expo-document-picker` missing).
3. **Onboarding Gap:** No dedicated 3-step WhatsApp-style onboarding carousel (`onboarding_completed` flag in local storage, Skip / Next / Get Started -> Login/Signup) is currently wired in `mobile/`.
4. **Feature Gaps vs Website:** `/workshops`, `/consultations/[id]`, `/verify`, `/auth/consultant-register`, and `/payment/*` outcome screens need parity verification/implementation.
5. **Payments (Razorpay):** Browser `checkout.js` (`loadRazorpay.ts`) cannot run in React Native without either `react-native-razorpay` (native module) or an external browser/deep-link checkout flow compliant with App Store / Play Store policies.
6. **Realtime:** `client/lib/useRealtime.ts` (SSE/WebSocket) must use React Native-compatible polling or `EventSource`/WebSocket polyfill.

---

## 7. Recommended Mobile Architecture & Phase-Wise Plan

- **Architecture:** Expo Router (file-based navigation) + TanStack Query + `expo-secure-store` (auth tokens) + `expo-local-authentication` (biometric lock) + centralized `apiClient` with Bearer header, timeout, retry, and 401 session-expiry handler.
- **Design System:** Align with `client/styles/tokens.css` (warm cream `#F7F4EF`, ink `#080808`, muted teal `#438E91`) and `DESIGN.md` (executive navy `#000A24` / `#14213D`) using a unified semantic token layer.
- **Phase-Wise Plan:**
  - **Phase 1–2:** Resolve `mobile/` vs `mobile-app/` target, fix `tsc` errors, finalize design tokens & reusable UI primitives.
  - **Phase 3:** Build native 3-screen project-specific onboarding flow (Welcome, Confidential Discovery & Marketplace, Verified Governance & Placement) with persistent `onboarding_completed` state.
  - **Phase 4:** Verify/complete Auth (Login, Signup, 6-digit OTP, Forgot/Reset Password, Session expiry, SecureStore).
  - **Phase 5–7:** Complete missing feature screens (Workshops, Consultations, Verify, Consultant Registration, Payment deep-link states) and native permissions/uploads.
  - **Phase 8–10:** Full QA (`tsc`, `eslint`, `vitest`, Android/iOS checks, `git diff` verification against website), EAS preview/production builds, and final documentation.
