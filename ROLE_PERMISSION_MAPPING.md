# ROLE_PERMISSION_MAPPING.md

Roles defined in `server/src/models/user.model.ts` and `server/src/utils/permissions.ts`:

| Role | Scope / Domain | Backend Enforcement | Mobile Experience (`mobile-app/`) |
| --- | --- | --- | --- |
| `SUPER_ADMIN` | Full platform governance, roles, decrypted identities, CMS, marketplace | `requireAdmin`, `requireSuperAdmin`, `ROLE_PERMISSIONS_MATRIX` | Admin Dashboard + Control Center *(pending)* |
| `PLATFORM_ADMIN` | Users, access requests, marketplace admin, CMS, placement oversight | `requireAdmin`, `ROLE_PERMISSIONS_MATRIX` | Admin Dashboard + Control Center *(pending)* |
| `CUSTOMER` | Marketplace buyer: services, bookings, quotations, invoices, documents, reviews | `authenticate` + ownership filters | Dashboard, Discover, Activity (Bookings/Invoices), Profile |
| `PROVIDER`, `PROVIDER_ADMIN`, `PROVIDER_MEMBER` | Law firm / service provider: company profile, services CRUD, bookings, invoices, practice, jobs | `authenticate` + `companyId` scope | Dashboard (Company bookings), Discover, Activity, Practice/Services *(CRUD pending)* |
| `RECRUITER`, `SENIOR_CONSULTANT`, `CONSULTANT`, `LEGAL_CONSULTANT` | Lateral placement CRM: mandates, candidates, interviews, messages, portability | `authenticate` + role/consent filters | Dashboard (Mandates), Activity (Mandates/Consents), Messages/Interviews *(pending)* |
| `RESEARCH_ANALYST` | Market intelligence, bench maps, calibration, exports | `authenticate` + role scope | Dashboard + Analytics *(pending)* |
| `ACCOUNT_MANAGER` | Post-placement check-ins, firm readiness, integration plans | `authenticate` + role scope | Dashboard + Readiness *(pending)* |
| `FIRM_USER` | Hiring committee: shortlists, decision packs, interviews, conflict requests | `authenticate` + `firmId` + consent | Dashboard + Mandates *(pending)* |
| `CANDIDATE` | Lateral partner: own profile, access history, consent approvals, portability | `authenticate` + `candidateId` | Dashboard + Consents *(pending)* |
| `COMPLIANCE_OFFICER` | Consents, NDAs, DPDP ledger, conflict adjudication, audit certificates | `authenticate` + compliance scope | Activity (Consents) + Compliance *(pending)* |
