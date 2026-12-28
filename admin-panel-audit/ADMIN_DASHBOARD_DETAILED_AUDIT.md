# ADMIN_DASHBOARD_DETAILED_AUDIT.md

**Source:** `VERIFIED IN SOURCE CODE` (`client/app/admin/page.tsx`) & `VERIFIED IN BACKEND` (`server/src/routes/marketplaceAdmin.routes.ts` `GET /api/v1/marketplace-admin/overview`).

## 1. Header Elements
- Brand logo: `/brand/my-legal-team-logo-1.png` (`MY LEGAL TEAM`) + `Platform Admin` label
- `AdminGlobalSearchBar` (global admin search)
- `AdminNotificationBell` (unread badge + quick drawer)
- `AdminExportToolbar` (CSV/JSON export trigger)
- `ThemeToggle` & `Refresh Data` button (`RefreshCw`)
- `Sign Out` button (`POST /auth/logout` + clears `lp_user`, `lp_token`, `sessionStorage`)

## 2. Statistics Cards (Backend: `GET /marketplace-admin/overview`)
| Metric | Backend Calculation (`marketplaceAdmin.routes.ts`) | Destination Tab |
| --- | --- | --- |
| `totalUsers` | `UserModel.countDocuments()` | `users` |
| `totalCustomers` | `UserModel.countDocuments({ role: { $in: ['CUSTOMER', 'CANDIDATE'] } })` | `users` |
| `totalCompanies` | `CompanyModel.countDocuments()` | `providers` |
| `verifiedProviders` | `CompanyModel.countDocuments({ verificationStatus: 'VERIFIED', isActive: true })` | `providers` |
| `pendingVerifications` | `CompanyModel.countDocuments({ verificationStatus: { $in: ['SUBMITTED', 'UNDER_REVIEW'] } })` | `approvals` |
| `pendingCategoryApprovals` | `ServiceCategoryModel.countDocuments({ approvalStatus: 'PENDING' })` | `approvals` |
| `approvedCategories` | `ServiceCategoryModel.countDocuments({ approvalStatus: { $nin: ['PENDING', 'REJECTED'] }, isActive: true })` | `services` |
| `rejectedApplications` | `rejectedProviders + rejectedCategories + rejectedServices` | `approvals` |
| `publishedServices` | `ServiceListingModel.countDocuments({ status: 'ACTIVE' })` | `services` |
| `pendingServiceApprovals` | `ServiceListingModel.countDocuments({ status: 'PENDING_APPROVAL' })` | `approvals` |
| `totalBookings` | `BookingModel.countDocuments()` | `requests` |
| `pendingBookings` | `BookingModel.countDocuments({ status: { $in: ['PENDING', 'UNDER_REVIEW', 'QUOTATION_SENT', 'AWAITING_CUSTOMER_APPROVAL'] } })` | `requests` |
| `inProgressBookings` | `BookingModel.countDocuments({ status: { $in: ['ACCEPTED', 'IN_PROGRESS', 'ADDITIONAL_INFO_REQUIRED'] } })` | `requests` |
| `completedBookings` | `BookingModel.countDocuments({ status: 'COMPLETED' })` | `requests` |

## 3. Invoice & Payment Summary
- **Aggregation (`InvoiceModel`):** Excludes `VOID` and `DRAFT`. `totalInvoiced = sum(totalAmount)`, `totalCollected = sum(amountPaid ?? (status === 'PAID' ? totalAmount : 0))`, `outstandingAmount = Math.max(0, totalInvoiced - totalCollected)`.
- **Why Collected can exceed Invoiced:** If an invoice's `amountPaid` exceeds `totalAmount` or partial/overpayments exist across records, `totalCollected > totalInvoiced` is returned verbatim while `outstandingAmount` is floored at `0`.

## 4. Quick Pending Actions & Recent Lists
- **Quick Pending Actions:** Review Providers, Review Categories, Review Services.
- **Recent Lists:** `recentRegistrations` (5), `recentProviders` (5), `recentCategories` (5), `recentBookings` (5), `recentActivities` (8 from `AuditLogModel`).
