# ADMIN_API_ENDPOINT_MAPPING.md

`VERIFIED IN BACKEND` (`server/src/routes/`). All endpoints prefixed by `/api/v1` and protected by `authenticate` + `requireAdmin` (`SUPER_ADMIN` / `PLATFORM_ADMIN`).

- **Dashboard:** `GET /marketplace-admin/overview`
- **Approvals:** `GET /admin/access-requests`, `GET /admin/access-requests/:id`, `POST /admin/access-requests/:id/approve`, `POST /admin/access-requests/:id/reject`, `PATCH /marketplace-admin/providers/:id/verify`, `PATCH /marketplace-admin/categories/:id/review`, `PATCH /marketplace-admin/services/:id/moderate`
- **Users:** `GET /admin/users`, `POST /admin/users`, `PUT /admin/users/:id`, `PATCH /admin/users/:id/status`, `POST /admin/users/:id/reset-password`, `POST /admin/users/:id/revoke-sessions`
- **Providers:** `GET /marketplace-admin/providers`, `GET /marketplace-admin/provider-accounts`, `POST /marketplace-admin/provider-accounts`, `PATCH /marketplace-admin/provider-accounts/:id/status`, `PATCH /marketplace-admin/provider-accounts/:id/subscription`
- **Consultants:** `GET /consultants/admin/applications`, `PATCH /consultants/admin/applications/:id/status`, `GET /consultants/admin/bookings`, `POST /consultants/admin/bookings/:id/payout`
- **Services/Jobs:** `GET /marketplace-admin/services`, `GET /marketplace-admin/categories`, `GET /jobs/admin/listings`, `PATCH /jobs/admin/listings/:id/status`, `GET /jobs/admin/categories`
- **Pricing:** `GET /cms-admin/pricing-plans`, `GET /cms-admin/pricing-plans/catalog`, `POST /cms-admin/pricing-plans`, `PATCH /cms-admin/pricing-plans/:id`, `DELETE /cms-admin/pricing-plans/:id`
- **Requests/Invoices/Payments:** `GET /marketplace-admin/bookings`, `GET /marketplace-admin/invoices`, `GET /payments/admin/transactions`, `GET /razorpay/status`
- **Roles/Logs/Settings:** `GET /admin/roles`, `PUT /admin/roles/:role` (`requireSuperAdmin`), `GET /admin/audit-logs`, `POST /admin/audit-logs/verify`, `GET /admin/settings`, `PUT /admin/settings` (`requireSuperAdmin`)
- **Analytics/Reports:** `GET /marketplace-admin/reports`, `PATCH /marketplace-admin/reports/:id`, `GET /platform-analytics/overview`, `POST /platform-analytics/reports/daily/generate`, `PATCH /platform-analytics/feedback/:id`, `PATCH /platform-analytics/admin/incidents/:id`
- **CMS:** `GET/PUT /cms-admin/pages/:key`, `GET/POST/PATCH /cms-admin/media`, `/blog`, `/careers`, `/partners`, `/testimonials`, `/faqs`, `/enquiries`, `GET/PUT /cms-admin/legal/:type`, `GET/PATCH /catalogue/admin`, `GET /marketplace-admin/reviews`, `PATCH /marketplace-admin/reviews/:id/moderate`
- **Compliance & Rule 36:** `GET/PATCH /engagements/regulatory-approvals`, `GET/POST/PATCH /business-compliance/admin/rules`, `GET /workshops/admin/list`, `PATCH /workshops/:id/admin-review`, `GET /consultations/admin/monitoring`, `GET /collaboration/admin/overview`
- **Notifications:** `GET /marketplace-admin/notifications`, `PATCH /marketplace-admin/notifications/:id/read`, `POST /marketplace-admin/notifications/read-all`, `DELETE /marketplace-admin/notifications/:id`, `GET/PUT /marketplace-admin/notifications/preferences`
