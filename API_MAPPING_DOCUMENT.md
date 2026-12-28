# API_MAPPING_DOCUMENT.md

All backend endpoints are served under `/api/v1` (`server/src/routes/index.ts`). Mobile sends `Authorization: Bearer <token>` stored in `expo-secure-store`.

| Domain | Method & Path | Auth / Role | Mobile Screen / Service |
| --- | --- | --- | --- |
| Auth | `POST /auth/login`, `/signup`, `/verify-otp`, `/resend-otp` | Public | `(auth)/login.tsx`, `(auth)/signup.tsx` |
| Auth | `POST /auth/forgot-password`, `/reset-password` | Public | `(auth)/forgot-password.tsx`, `reset-password.tsx` |
| Auth | `GET /auth/me`, `PATCH /auth/profile`, `POST /auth/change-password`, `POST /auth/logout` | Authenticated | `AuthContext.tsx`, `(tabs)/profile.tsx` |
| Auth | `GET/PUT /auth/preferences`, `POST /auth/active-role`, `GET /auth/permissions` | Authenticated | `services/api/endpoints.ts` (to wire in Settings) |
| Marketplace | `GET /categories`, `/catalogue`, `/services`, `/services/:slug`, `/companies`, `/companies/:slug` | Public | `(tabs)/discover.tsx`, `services/[slug].tsx`, `companies/[slug].tsx` |
| Marketplace | `POST /bookings`, `GET /bookings/my`, `GET /bookings/company`, `PATCH /bookings/:id/status`, `POST /bookings/:id/quotations` | `CUSTOMER` / `PROVIDER` | `services/[slug].tsx`, `(tabs)/activity.tsx` |
| Invoices & Docs | `GET /invoices/my`, `/invoices/company`, `GET /documents/my`, `POST /documents` | Authenticated | `(tabs)/activity.tsx`, `(tabs)/profile.tsx` |
| Jobs | `GET /jobs`, `/jobs/:id`, `POST /jobs/:id/apply`, `GET /jobs/applications/my`, `/jobs/employer/*` | Public / Auth / `PROVIDER` | `(tabs)/discover.tsx`, `jobs/[id].tsx` |
| Notifications | `GET /notifications`, `PATCH /notifications/:id/read`, `POST /notifications/read-all` | Authenticated | `(tabs)/index.tsx` |
| Lateral Placement | `GET /workspace/dashboard`, `/mandates`, `/firms`, `/interviews`, `/consents`, `/ndas`, `/portability/:ref`, `/messages/conversations` | Placement Roles | `(tabs)/index.tsx`, `(tabs)/activity.tsx` |
| Practice | `/practice/dashboard`, `/practice/tasks`, `/practice/appointments`, `/practice/documents` | `PROVIDER` | Pending migration |
| Payments | `/payments/config`, `/payments/create-order`, `/payments/verify`, `/payments/history`, `/payments/subscription/me` | `PROVIDER` / `ADMIN` | Pending migration |
| Admin | `/admin/*`, `/marketplace-admin/*`, `/cms-admin/*` | `SUPER_ADMIN`, `PLATFORM_ADMIN` | Pending migration |
