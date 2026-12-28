# COMPLETE_FEATURE_INVENTORY.md

Complete inventory of modules, screens, workflows, and permissions in the existing Next.js website (`client/`) and Express.js API (`server/`).

## 1. Public & Marketing Discovery (`client/app/`)
- **Homepage (`/`)**: Editorial service discovery, categories, featured verified firms, trust metrics (`/categories`, `/services`, `/catalogue`, `/cms/pages/*`).
- **Services Directory & Detail (`/services`, `/services/[slug]`)**: Search/filter legal services, view pricing/turnaround/provider, submit booking or custom quotation request (`POST /bookings`, `POST /catalogue/:slug/enquiry`).
- **Law Firms / Providers Directory & Profile (`/companies`, `/companies/[slug]`)**: Browse verified firms, practice areas, reviews, ratings (`/companies`, `/companies/:slug`, `/reviews`).
- **Legal Job Board (`/jobs`, `/jobs/[jobId]`)**: Browse open legal roles, filter by practice/location, apply with cover note/resume (`POST /jobs/:id/apply`).
- **Workshops (`/workshops`, `/workshops/[id]`) & Consultations (`/consultations/[id]`)**: View workshops and consultation sessions (`/workshops`, `/consultations`).
- **CMS Content Pages**: `/about`, `/partners`, `/testimonials`, `/faqs`, `/blog`, `/blog/[slug]`, `/careers`, `/careers/[slug]`, `/contact`, `/feedback`, `/privacy`, `/terms`.
- **Provider Pricing (`/providers/pricing`) & Certificate Verification (`/verify`)**: View subscription tiers (`/cms/pricing-plans`) and verify audit certificates (`/compliance/audit-certificate/verify`).

## 2. Authentication, Onboarding & Account Management (`client/app/auth/`, `server/src/routes/auth.routes.ts`)
- **Login (`/auth/login`)**: Email + password, 6-digit Email OTP challenge + resend cooldown, demo accounts (dev).
- **Signup (`/auth/signup`)**: Role selection (`CUSTOMER` / `PROVIDER`), firm name for providers, password policy, Email OTP verification.
- **Consultant Registration (`/auth/consultant-register`) & Status (`/consultant/status`)**: Consultant onboarding & approval status.
- **Password Recovery (`/auth/forgot-password`, `/auth/reset-password`)**: Token-based reset flow.
- **Profile & Security**: Update profile (`PATCH /auth/profile`), change password (`POST /auth/change-password`), email change (`POST /auth/request-email-change`, `/confirm-email-change`), preferences (`GET/PUT /auth/preferences`), active role switching (`POST /auth/active-role`), logout & logout-all.

## 3. Marketplace Customer & Provider Modules (`client/app/workspace/components/marketplace/`)
- **Customer Dashboard**: Active bookings, quotations (accept/reject), invoices, payment history, uploaded documents, reviews, notifications.
- **Provider Dashboard**: Company profile & verification submission, service CRUD (`/services/my`, `/services`), incoming bookings & quotation responses, invoices & payment confirmation, practice management (tasks, calendar, appointments, follow-ups, templates, team workload, departments, custom roles), employer job listings & applicant management (`/jobs/employer/*`), subscription & Razorpay payments.

## 4. Confidential Legal Lateral Placement Modules (`client/app/workspace/`)
- **Role-Based Home Dashboards**: `AdminHome`, `RecruiterHome`, `SeniorConsultantHome`, `ConsultantHome`, `ResearchAnalystHome`, `AccountManagerHome`, `FirmUserHome`, `CandidateHome`, `ComplianceHome`.
- **Core CRM & Pipeline**: Firms (`/firms`), Mandates (`/mandates`), Candidates (`/admin/candidates`), Interviews & Feedback (`/interviews`), Encrypted Messages (`/messages/conversations`).
- **Confidentiality & Governance**: Consents (`/consents`), Bilateral NDAs (`/ndas`), DPDP Consent Ledger (`/dpdp`), Conflict Checks (`/admin/conflicts`, `/compliance`), Audit Certificates (`/compliance/audit-certificate`).
- **Differentiating Analytics & Workflows**: 10-Dimension Portability (`/portability`), Placements & Calibration (`/placements`, `/analytics/calibration`), Firm Readiness & Integration Plans (`/readiness`, `/integration-plans`), Clearance Packs (`/clearance-packs`), Team Lift-Outs (`/lift-outs`), Bench-Depth Maps (`/bench-maps`), AI-Readiness Tags (`/ai-readiness`), Market Analytics & Exports (`/analytics/market`).

## 5. Administration & Control Center (`client/app/admin/`)
- **Admin Login (`/admin/login`) & Control Center (`/admin`)**: User management (CRUD, suspend, reset password, revoke sessions), role permission matrix, access request approvals, marketplace provider verification, service/review moderation, CMS management (`/cms-admin/*`), payment transactions (`/payments/admin/transactions`), Razorpay status, website settings, and audit log integrity verification.
