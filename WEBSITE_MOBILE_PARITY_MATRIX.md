# WEBSITE_MOBILE_PARITY_MATRIX.md

Status legend: `Not Started` | `In Development` | `Implemented` | `Testing` | `Passed` | `Blocked`

| Module / Feature | Website Route / View | Mobile Screen (`mobile-app/`) | Status | Notes |
| --- | --- | --- | --- | --- |
| Onboarding Flow | N/A (Web Landing) | `app/onboarding/index.tsx` | Implemented | 3-step native flow + persisted completion |
| Login & 6-Digit OTP | `/auth/login` | `app/(auth)/login.tsx` | Implemented | Needs live E2E test against server |
| Signup & Role Selection | `/auth/signup` | `app/(auth)/signup.tsx` | Implemented | Customer / Provider + OTP |
| Forgot & Reset Password | `/auth/forgot-password`, `/reset-password` | `app/(auth)/forgot-password.tsx`, `reset-password.tsx` | Implemented | Needs live E2E test |
| Change Password / Email / Preferences | `/workspace` Settings | `app/settings/security.tsx` | Implemented | Password, email change, preferences, logout-all |
| Consultant Registration & Status | `/auth/consultant-register`, `/consultant/status` | `app/consultant/index.tsx` | Implemented | Registration & approval status check |
| Role-Aware Dashboard | `/workspace` (`RoleHome`) | `app/(tabs)/index.tsx` | In Development | Marketplace + Mandates KPIs done; full 15-role widgets pending |
| Services Discovery & Booking | `/services`, `/services/[slug]` | `app/(tabs)/discover.tsx`, `app/services/[slug].tsx` | Implemented | Search, detail, booking request |
| Firms Directory & Profile | `/companies`, `/companies/[slug]` | `app/(tabs)/discover.tsx`, `app/companies/[slug].tsx` | Implemented | Search & firm detail |
| Jobs Board & Application | `/jobs`, `/jobs/[jobId]` | `app/(tabs)/discover.tsx`, `app/jobs/[id].tsx` | Implemented | Search, detail, apply |
| Bookings & Invoices CRUD | `CustomerDashboard`, `ProviderDashboard` | `app/(tabs)/activity.tsx`, `app/bookings/[id].tsx` | Implemented | Booking detail, status updates, quotations send/accept/decline |
| Provider Services & Company CRUD | `ProviderDashboard` | `app/provider/services.tsx` | Implemented | Create/delete services & submit firm verification |
| Practice Management (Tasks, Calendar, Docs) | `ProviderDashboard` | `app/practice/index.tsx` | In Development | Tasks CRUD implemented; calendar/templates pending |
| Lateral Mandates, Firms, Interviews, Messages | `/workspace` views | `app/placement/mandates.tsx`, `interviews.tsx`, `messages.tsx` | Implemented | Mandates CRUD, Interviews feedback, Encrypted Messages |
| Consents, NDAs, Conflicts, DPDP, Portability | `/workspace` views | `app/placement/governance.tsx` | Implemented | Consents, Conflicts, 10-Dimension Portability lookup |
| Payments & Subscriptions (Razorpay) | `/providers/pricing`, `/payment/*` | `app/payments/pricing.tsx` | Implemented | Plans, current subscription & payment history (checkout gated by store policy) |
| Workshops, Consultations, Verify, CMS Pages | `/workshops`, `/consultations/[id]`, `/verify`, `/blog`, `/faqs` | `app/workshops/index.tsx`, `consultations/[id].tsx`, `verify/index.tsx`, `cms/[slug].tsx` | Implemented | All public/utility views migrated |
| Admin Control Center | `/admin` | `app/admin/index.tsx` | In Development | Access requests approve/reject & users toggle implemented |
