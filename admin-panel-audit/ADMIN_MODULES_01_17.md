# ADMIN_MODULES_01_17.md

Detailed 22-point inventory of all 17 modules (`VERIFIED IN SOURCE CODE` & `VERIFIED IN BACKEND`; live UI screenshots `INACCESSIBLE`).

## 1. Dashboard (`dashboard`)
- **Purpose:** Live operational overview of users, approvals, services, bookings, and INR revenue.
- **Access:** `PLATFORM_ADMIN`, `SUPER_ADMIN`.
- **API:** `GET /api/v1/marketplace-admin/overview`.
- **Database:** `UserModel`, `CompanyModel`, `ServiceCategoryModel`, `ServiceListingModel`, `BookingModel`, `ListingReportModel`, `InvoiceModel`, `AuditLogModel`.
- **Mobile Requirements:** Native KPI grid, INR summary, Quick Pending Actions, recent lists, pull-to-refresh.

## 2. Approvals (`approvals`)
- **Submodules:** `providers`, `categories`, `services`, `rejected`, plus `AccessRequestsSection`.
- **APIs:** `GET /admin/access-requests`, `POST /admin/access-requests/:id/approve`, `/reject`, `PATCH /marketplace-admin/providers/:id/verify`, `PATCH /marketplace-admin/categories/:id/review`, `PATCH /marketplace-admin/services/:id/moderate`, bulk approval endpoints in `adminControlCenter.routes.ts`.
- **Business Rules:** Category rejection requires `rejectionReason`; provider verification triggers `NotificationModel` + `AuditLogModel`.

## 3. Users & Clients (`users`)
- **Submodules:** `directory`, `access-requests`.
- **APIs:** `GET/POST/PUT /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/reset-password`, `POST /admin/users/:id/revoke-sessions`.
- **Filters:** Search (`fullName`, `email`, `department`), Role (`ALL`, `CUSTOMER`, etc.), Status (`ACTIVE`, `SUSPENDED`, `INACTIVE`, `LOCKED`), Pagination.

## 4. Service Providers (`providers`)
- **Source:** `AdminProvidersSection.tsx`.
- **APIs:** `GET /marketplace-admin/providers`, `PATCH /marketplace-admin/providers/:id/verify`, `GET/POST /marketplace-admin/provider-accounts`, `PATCH /marketplace-admin/provider-accounts/:id/status`, `PATCH /marketplace-admin/provider-accounts/:id/subscription`.

## 5. Consultants (`consultants`)
- **Source:** `AdminConsultantsSection.tsx`.
- **Distinction:** Independent legal consultants (`ConsultantModel`) vs corporate law firms/providers (`CompanyModel`).
- **APIs:** `GET /consultants/admin/applications`, `PATCH /consultants/admin/applications/:id/status`, `GET /consultants/admin/bookings`, `POST /consultants/admin/bookings/:id/payout`.

## 6. Service Management (`services`)
- **Submodules:** Service Listings, Categories, and `AdminJobsSection`.
- **APIs:** `GET /marketplace-admin/services`, `PATCH /marketplace-admin/services/:id/moderate`, `GET /marketplace-admin/categories`, `PATCH /marketplace-admin/categories/:id/review`, `GET /jobs/admin/listings`, `PATCH /jobs/admin/listings/:id/status`.

## 7. Pricing Management (`pricing`)
- **Source:** `PricingPlansManager.tsx`.
- **APIs:** `GET/POST /cms-admin/pricing-plans`, `GET /cms-admin/pricing-plans/catalog`, `PATCH/DELETE /cms-admin/pricing-plans/:id`.

## 8. Service Requests (`requests`)
- **APIs:** `GET /marketplace-admin/bookings`, `GET /bookings/:id`, `PATCH /bookings/:id/status`.
- **Statuses:** `PENDING`, `UNDER_REVIEW`, `QUOTATION_SENT`, `AWAITING_CUSTOMER_APPROVAL`, `ACCEPTED`, `IN_PROGRESS`, `ADDITIONAL_INFO_REQUIRED`, `COMPLETED`, `CANCELLED`, `REJECTED`.

## 9. Contact Inquiries (`inquiries`)
- **Source:** `ContactInquiriesSection.tsx`.
- **APIs:** `GET /cms-admin/enquiries`, `PATCH /cms-admin/enquiries/:id` (`NEW`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`).

## 10. Invoices & Payments (`invoices`)
- **Source:** `page.tsx`, `InvoiceDetailModal.tsx`, `PaymentTransactionsSection.tsx`, `RazorpayStatusCard.tsx`.
- **APIs:** `GET /marketplace-admin/invoices`, `GET /payments/admin/transactions`, `GET /razorpay/status`.

## 11. Roles & Permissions (`roles`)
- **APIs:** `GET /admin/roles` (`{ matrix, availablePermissions }`), `PUT /admin/roles/:role` (`SUPER_ADMIN` only).

## 12. Reports & Analytics (`reports`)
- **Source:** `AdminAnalyticsSection.tsx`.
- **APIs:** `GET /platform-analytics/overview`, `POST /platform-analytics/reports/daily/generate`, `PATCH /platform-analytics/feedback/:id`, `PATCH /platform-analytics/admin/incidents/:id`, `GET/PATCH /marketplace-admin/reports`.

## 13. Activity Logs (`logs`)
- **APIs:** `GET /admin/audit-logs`, `POST /admin/audit-logs/verify` (Merkle/cryptographic chain integrity).

## 14. Content & CMS (`cms`)
- **Source:** `AdminCmsSection.tsx`.
- **APIs:** `/cms-admin/pages/:key` (`home`, `about`, `contact`, `footer`), `/cms-admin/media`, `/cms-admin/blog`, `/cms-admin/careers`, `/cms-admin/applications`, `/cms-admin/partners`, `/cms-admin/testimonials`, `/cms-admin/faqs`, `/cms-admin/legal/:type`, `/catalogue/admin`, `/marketplace-admin/reviews/:id/moderate`.

## 15. Compliance & Rule 36 (`governance`)
- **Source:** `AdminComplianceAndGovernancePanel.tsx`.
- **Rule 36 Meaning:** Bar Council of India (BCI) Rule 36 — prohibits advocates/law firms from open competitive bidding/solicitation; enforced via `RegulatoryApprovalModel` gates.
- **APIs:** `GET/PATCH /engagements/regulatory-approvals`, `GET/POST/PATCH /business-compliance/admin/rules`, `GET /workshops/admin/list`, `PATCH /workshops/:id/admin-review`, `GET /consultations/admin/monitoring`, `GET /collaboration/admin/overview`.

## 16. Notifications (`notifications`)
- **Source:** `AdminNotificationsPanel.tsx`.
- **APIs:** `GET /marketplace-admin/notifications`, `PATCH /marketplace-admin/notifications/:id/read`, `POST /marketplace-admin/notifications/read-all`, `DELETE /marketplace-admin/notifications/:id`, `GET/PUT /marketplace-admin/notifications/preferences`.

## 17. Settings (`settings`)
- **Source:** `WebsiteSettingsForm.tsx`, `AccountProfileSettings.tsx`, `page.tsx`.
- **APIs:** `GET/PUT /cms-admin/pages/settings`, `GET/PUT /admin/settings` (`requireSuperAdmin`).
