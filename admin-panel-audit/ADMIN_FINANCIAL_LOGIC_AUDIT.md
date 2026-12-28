# ADMIN_FINANCIAL_LOGIC_AUDIT.md

`VERIFIED IN BACKEND` (`server/src/routes/marketplaceAdmin.routes.ts`, `server/src/routes/razorpay.routes.ts`, `server/src/routes/payments.routes.ts`).

- **Overview & Invoices Aggregation:** Excludes `status: { $in: ['VOID', 'DRAFT'] }`.
  - `totalInvoiced = sum(totalAmount)`
  - `totalCollected = sum(amountPaid ?? (status === 'PAID' ? totalAmount : 0))`
  - `outstandingAmount = Math.max(0, totalInvoiced - totalCollected)`
- **Razorpay Integration:** Controlled by `RAZORPAY_MODE` (`test` | `live`) and `SystemSettingModel` (`razorpay_config`). Server verifies Razorpay signatures via HMAC-SHA256 before activating `UserSubscriptionModel` or marking `SubscriptionPaymentModel` paid.
- **Consultant Payouts:** `POST /consultants/admin/bookings/:id/payout` uses `env.consultantCommissionRate` (default `0.20`, bounded `[0, 0.5]`).
