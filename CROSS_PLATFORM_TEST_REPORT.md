# CROSS_PLATFORM_TEST_REPORT.md

| Operation | Website (`client/`) | Mobile (`mobile-app/`) | Status | Notes |
| --- | --- | --- | --- | --- |
| Login + Email OTP | Implemented | Implemented | Automated unit tests pass (`apiClient`, `authStorage`); live E2E pending | Same `/auth/login`, `/auth/verify-otp` |
| Signup (Customer / Provider) | Implemented | Implemented | Live E2E pending | Same `/auth/signup` |
| Forgot / Reset Password | Implemented | Implemented | Live E2E pending | Same `/auth/forgot-password`, `/reset-password` |
| Update Profile | Implemented | Implemented | Live E2E pending | Same `PATCH /auth/profile` |
| Change Password / Email | Implemented | Not Started | Pending | Endpoint `/auth/change-password` mapped |
| Discover Services / Firms / Jobs | Implemented | Implemented | Live E2E pending | Same `/services`, `/companies`, `/jobs` |
| Create Booking / Apply for Job | Implemented | Implemented | Live E2E pending | Same `POST /bookings`, `POST /jobs/:id/apply` |
| Quotations / Invoices / Practice CRUD | Implemented | Partial (Invoices read) | Pending | Full CRUD to be migrated |
| Lateral Mandates / Consents / Messages | Implemented | Partial (Mandates/Consents read) | Pending | Full CRUD & messaging to be migrated |
| Admin Control Center & Payments | Implemented | Not Started | Pending | Pending |
