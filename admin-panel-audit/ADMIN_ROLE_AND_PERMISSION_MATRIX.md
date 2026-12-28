# ADMIN_ROLE_AND_PERMISSION_MATRIX.md

`VERIFIED IN BACKEND` (`server/src/utils/permissions.ts` & `server/src/middleware/auth.middleware.ts`).

| Role | `/admin` Panel | `PUT /admin/roles/:role` & `PUT /admin/settings` | `candidates.decryptIdentity` | Marketplace/CMS/Compliance Admin |
| --- | --- | --- | --- | --- |
| `SUPER_ADMIN` | Allowed | Allowed (`requireSuperAdmin`) | Allowed | Full |
| `PLATFORM_ADMIN` | Allowed | **Denied (`403`)** | **Denied** | Full |
| `CUSTOMER`, `PROVIDER`, `PROVIDER_ADMIN`, `PROVIDER_MEMBER`, `CONSULTANT`, `SENIOR_CONSULTANT`, `LEGAL_CONSULTANT`, `RECRUITER`, `RESEARCH_ANALYST`, `ACCOUNT_MANAGER`, `FIRM_USER`, `CANDIDATE`, `COMPLIANCE_OFFICER` | **Denied (`403`)** | **Denied (`403`)** | Role-gated (`COMPLIANCE` / `RECRUITER` only where consented) | **Denied (`403`)** |
