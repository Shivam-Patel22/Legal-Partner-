# ADMIN_PANEL_FEATURE_INVENTORY.md

Complete audit of the 17 Platform Admin modules in `client/app/admin/page.tsx` and `client/app/admin/components/*`.

| # | Module (`AdminTab`) | Website Source | Key Features & Actions |
| --- | --- | --- | --- |
| 1 | **Dashboard** (`dashboard`) | `client/app/admin/page.tsx` (`OverviewStats`) | Live metrics (Users, Clients, Providers, Pending/Approved/Rejected approvals, Published Services, Bookings by status, Total Invoiced / Collected / Outstanding), Quick Pending Actions, Recent Registrations/Providers/Categories/Bookings, Refresh |
| 2 | **Approvals** (`approvals`) | `AccessRequestsSection.tsx`, `page.tsx` | Access Requests (Pending/Approved/Rejected, approve/reject with reason), Provider Verifications, Category Approvals (`/marketplace-admin/categories/:id/review`), Service Approvals (`/marketplace-admin/services/:id/moderate`) |
| 3 | **Users & Clients** (`users`) | `page.tsx` | Search, role/status filters, activate/suspend/deactivate, reset password, revoke sessions |
| 4 | **Service Providers** (`providers`) | `AdminProvidersSection.tsx` | Providers directory & provider accounts, verify/reject, manage subscription & status, reset password |
| 5 | **Consultants** (`consultants`) | `AdminConsultantsSection.tsx` | Consultant applications (approve/reject with reason), consultant bookings & payout release |
| 6 | **Service Management** (`services`) | `page.tsx`, `AdminJobsSection.tsx` | Services moderation (approve/reject/publish/archive), Categories management, Jobs moderation |
| 7 | **Pricing Management** (`pricing`) | `PricingPlansManager.tsx` | Pricing plans CRUD (`GET/POST/PATCH/DELETE /cms-admin/pricing-plans`), catalog view |
| 8 | **Service Requests** (`requests`) | `page.tsx` | Marketplace bookings list, search/status filter, detail view |
| 9 | **Contact Inquiries** (`inquiries`) | `ContactInquiriesSection.tsx` | Enquiries list, status filter, read message, update status (`NEW`, `REVIEWED`, `RESOLVED`) |
| 10 | **Invoices & Payments** (`invoices`) | `page.tsx`, `PaymentTransactionsSection.tsx`, `RazorpayStatusCard.tsx` | Invoices list & detail, Payment transactions history, Razorpay gateway status |
| 11 | **Roles & Permissions** (`roles`) | `page.tsx` | View roles & permissions matrix, edit role permissions (`PUT /admin/roles/:role` — `SUPER_ADMIN` only) |
| 12 | **Reports & Analytics** (`reports`) | `AdminAnalyticsSection.tsx` | Platform analytics, daily report generation, feedback & incident review, marketplace reports |
| 13 | **Activity Logs** (`logs`) | `page.tsx` | Audit logs list, search/filter, cryptographic chain integrity verification (`POST /admin/audit-logs/verify`) |
| 14 | **Content & CMS** (`cms`) | `AdminCmsSection.tsx` | Pages (`home`, `about`, `contact`, `footer`), Blog, Careers, Applications, Partners, Testimonials, FAQs, Legal docs, Media, Reviews moderation |
| 15 | **Compliance & Rule 36** (`governance`) | `AdminComplianceAndGovernancePanel.tsx` | BCI Rule 36 regulatory approval gates (`/engagements/regulatory-approvals`), Business compliance rules CRUD, Workshops admin review, Consultations monitoring, Collaboration overview |
| 16 | **Notifications** (`notifications`) | `AdminNotificationsPanel.tsx` | Admin notifications list, mark read, mark all read, delete, notification preferences |
| 17 | **Settings** (`settings`) | `WebsiteSettingsForm.tsx`, `AccountProfileSettings.tsx`, `page.tsx` | Website settings (`/cms-admin/pages/settings`), Platform settings (`/admin/settings`), Admin account profile |
