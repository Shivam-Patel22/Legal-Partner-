# MASTER_ADMIN_PANEL_AUDIT.md

**Website:** `https://www.mylegalteam.cv/` (`client/app/admin/`)
**Backend:** Express.js + MongoDB (`server/src/routes/`)
**Evidence Basis:** `VERIFIED IN SOURCE CODE` (`client/`), `VERIFIED IN BACKEND` (`server/`). Live browser inspection of `https://www.mylegalteam.cv/admin` is `INACCESSIBLE` (no live admin credentials/session provided in this audit-only run).

## 1. Architecture Overview
- **Entry Point (`client/app/admin/page.tsx`):** `LegalPartnerAdminPanel` (`'use client'`), gated by `/auth/me` verifying `role === 'SUPER_ADMIN' || role === 'PLATFORM_ADMIN'`, with real-time updates via `useRealtime`.
- **Navigation:** Responsive sidebar (`NAV_ITEMS`, 17 `AdminTab` modules) with live badge counts (`totalPendingApprovals`, `users.length`, `providers.length`, `services.length`, `bookings.length`, `newInquiriesCount`, `invoices.length`), plus `AdminGlobalSearchBar`, `AdminNotificationBell`, `AdminExportToolbar`, `ThemeToggle`, and `Sign Out`.
- **Backend Enforcement:** All admin endpoints enforce `authenticate` + `requireAdmin` (and `requireSuperAdmin` for `PUT /admin/roles/:role` and `PUT /admin/settings`).
