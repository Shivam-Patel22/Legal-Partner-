# ADMIN_PANEL_MOBILE_MIGRATION_PLAN.md

## Navigation Architecture (`mobile-app/app/admin/`)
- **Role Guard (`app/admin/_layout.tsx`):** Checks `user?.role === 'SUPER_ADMIN' || user?.role === 'PLATFORM_ADMIN'`; non-admins are redirected immediately.
- **Admin Hub & Drawer/Grid (`app/admin/index.tsx`):** Live Marketplace Admin Overview (all real metrics from `GET /marketplace-admin/overview`, clickable stat cards, Quick Pending Actions, Recent Registrations/Providers/Categories/Bookings, plus searchable 17-module navigation bar).
- **Dedicated Functional Module Screens (`app/admin/<module>.tsx`):**
  1. `index.tsx` — Dashboard Overview
  2. `approvals.tsx` — Approvals (Access Requests, Providers, Categories, Services)
  3. `users.tsx` — Users & Clients (search, filter, status toggle, reset password, revoke sessions)
  4. `providers.tsx` — Service Providers & Provider Accounts (verify/reject, status, subscription)
  5. `consultants.tsx` — Consultants (applications approve/reject, bookings & payout)
  6. `services.tsx` — Service, Category & Job Management (moderate, review, status)
  7. `pricing.tsx` — Pricing Plans CRUD
  8. `requests.tsx` — Service Requests (Bookings)
  9. `inquiries.tsx` — Contact Inquiries (read & status update)
  10. `invoices.tsx` — Invoices, Payment Transactions & Razorpay Status
  11. `roles.tsx` — Roles & Permissions (`SUPER_ADMIN` edit gated)
  12. `reports.tsx` — Reports & Analytics (platform analytics, daily report, moderation reports)
  13. `logs.tsx` — Activity / Audit Logs + Merkle/Chain Integrity Verify
  14. `cms.tsx` — Content & CMS (Blog, FAQs, Pages, Legal, Reviews)
  15. `compliance.tsx` — Compliance & BCI Rule 36 (Regulatory gates, Compliance rules, Workshops review)
  16. `notifications.tsx` — Admin Notifications & Preferences
  17. `settings.tsx` — Platform & Website Settings
