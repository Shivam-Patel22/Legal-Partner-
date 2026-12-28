# ADMIN_PANEL_API_MAPPING.md

| Module | Method & Endpoint | Auth / Role |
| --- | --- | --- |
| **Dashboard** | `GET /marketplace-admin/overview` | `PLATFORM_ADMIN`, `SUPER_ADMIN` |
| **Approvals** | `GET /admin/access-requests`, `POST /admin/access-requests/:id/approve`, `POST /admin/access-requests/:id/reject`, `PATCH /marketplace-admin/providers/:id/verify`, `PATCH /marketplace-admin/categories/:id/review`, `PATCH /marketplace-admin/services/:id/moderate` | Admin |
| **Users & Clients** | `GET /admin/users`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/reset-password`, `POST /admin/users/:id/revoke-sessions` | Admin |
| **Service Providers** | `GET /marketplace-admin/providers`, `GET /marketplace-admin/provider-accounts`, `PATCH /marketplace-admin/provider-accounts/:id/status`, `PATCH /marketplace-admin/provider-accounts/:id/subscription` | Admin |
| **Consultants** | `GET /consultants/admin/applications`, `PATCH /consultants/admin/applications/:id/status`, `GET /consultants/admin/bookings`, `POST /consultants/admin/bookings/:id/payout` | Admin |
| **Services & Categories** | `GET /marketplace-admin/services`, `PATCH /marketplace-admin/services/:id/moderate`, `GET /marketplace-admin/categories`, `PATCH /marketplace-admin/categories/:id/review`, `GET /jobs/admin/listings`, `PATCH /jobs/admin/listings/:id/status` | Admin |
| **Pricing** | `GET /cms-admin/pricing-plans`, `POST /cms-admin/pricing-plans`, `PATCH /cms-admin/pricing-plans/:id`, `DELETE /cms-admin/pricing-plans/:id` | Admin |
| **Service Requests** | `GET /marketplace-admin/bookings` | Admin |
| **Contact Inquiries** | `GET /cms-admin/enquiries`, `PATCH /cms-admin/enquiries/:id` | Admin |
| **Invoices & Payments** | `GET /marketplace-admin/invoices`, `GET /payments/admin/transactions`, `GET /razorpay/status` | Admin |
| **Roles & Permissions** | `GET /admin/roles`, `PUT /admin/roles/:role` | Admin (`PUT` requires `SUPER_ADMIN`) |
| **Reports & Analytics** | `GET /marketplace-admin/reports`, `PATCH /marketplace-admin/reports/:id`, `GET /platform-analytics/overview`, `POST /platform-analytics/reports/daily/generate`, `GET /platform-analytics/admin/incidents` | Admin |
| **Activity Logs** | `GET /admin/audit-logs`, `POST /admin/audit-logs/verify` | Admin |
| **Content & CMS** | `GET/PUT /cms-admin/pages/:key`, `GET/POST/PATCH /cms-admin/blog`, `/careers`, `/faqs`, `/testimonials`, `/partners`, `GET/PUT /cms-admin/legal/:type`, `PATCH /marketplace-admin/reviews/:id/moderate` | Admin |
| **Compliance & Rule 36** | `GET /engagements/regulatory-approvals`, `PATCH /engagements/regulatory-approvals/:key`, `GET/POST/PATCH /business-compliance/admin/rules`, `GET /workshops/admin/list`, `PATCH /workshops/:id/admin-review`, `GET /consultations/admin/monitoring` | Admin |
| **Notifications** | `GET /marketplace-admin/notifications`, `PATCH /marketplace-admin/notifications/:id/read`, `POST /marketplace-admin/notifications/read-all`, `DELETE /marketplace-admin/notifications/:id`, `GET/PUT /marketplace-admin/notifications/preferences` | Admin |
| **Settings** | `GET/PUT /admin/settings`, `GET/PUT /cms-admin/pages/settings` | Admin |
