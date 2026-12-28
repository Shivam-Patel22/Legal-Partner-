# ADMIN_MOBILE_PARITY_REQUIREMENTS.md

Requirements derived from `VERIFIED IN SOURCE CODE` and `VERIFIED IN BACKEND` for full native mobile admin parity:

1. Direct 1-tap access to all 17 modules from `Marketplace Admin Overview` with compact, non-sticky header and `My Legal Team` top-left logo.
2. Full approval actions (Access Requests, Providers, Categories, Services, Consultants) with required rejection-reason modals.
3. Full CRUD on Users (create, status toggle, reset password, revoke sessions), Pricing Plans, CMS entities, and Compliance Rule 36 gates.
4. Financial parity: INR Invoice & Payment Summary, Razorpay gateway status, and transaction logs.
5. Security parity: `SUPER_ADMIN` / `PLATFORM_ADMIN` route guard + server-side `requireAdmin` / `requireSuperAdmin` enforcement.
