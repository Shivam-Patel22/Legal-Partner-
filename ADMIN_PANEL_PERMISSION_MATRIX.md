# ADMIN_PANEL_PERMISSION_MATRIX.md

| Role | Admin Panel Access | Restricted Operations |
| --- | --- | --- |
| `SUPER_ADMIN` | Full access to all 17 modules | Exclusive: `PUT /admin/roles/:role` (`requireSuperAdmin`), `candidates.decryptIdentity` |
| `PLATFORM_ADMIN` | Access to all operational admin modules (`requireAdmin`) | Cannot modify role permissions (`PUT /admin/roles/:role` rejected by backend) |
| All Non-Admin Roles (`CUSTOMER`, `PROVIDER`, `CANDIDATE`, `FIRM_USER`, `RECRUITER`, etc.) | **Blocked** at both mobile route guard (`app/admin/_layout.tsx`) and backend (`requireAdmin` -> `403 FORBIDDEN`) | No access to any `/admin/*`, `/marketplace-admin/*`, or `/cms-admin/*` endpoints |
