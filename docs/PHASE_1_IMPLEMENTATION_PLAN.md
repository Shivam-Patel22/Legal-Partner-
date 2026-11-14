# Phase 1 Implementation Plan

**Project:** Confidential Legal Lateral Placement Platform  
**Target:** Stage 1 MVP — Operating Foundation (P0 Requirements)  
**Engineering Mode:** Ponytail Simplicity + VibeWise Learning-First  
**Companion Document:** [PHASE_1_PRE_IMPLEMENTATION_AUDIT.md](PHASE_1_PRE_IMPLEMENTATION_AUDIT.md)  

---

## 1. Batch Breakdown & Sequence

To prevent regressions, ensure rigorous testing, and preserve existing UI design tokens, Phase 1 is executed across five sequential, independently verifiable batches.

```
┌────────────────────────────────────────────────────────┐
│ Batch 1: Authentication & Access Control (FR-1.1, 1.2) │
│ Tokens, httpOnly cookies, MFA, 7 roles, RBAC middleware│
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 2: Core CRM — Firms, Candidates & Notes (1.3,4,6)│
│ Data-access layer, allow-list projections, search/page │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 3: Mandate Pipeline & Interviews (FR-1.5, 1.10)  │
│ Mandates, shortlists, human approval gate (FR-2.5)     │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 4: Confidentiality & Disclosure (FR-1.8,9,3.1-5) │
│ Consent register, staged disclosure, conflicts, crypto │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 5: Audit, Analytics & PDF Export (FR-1.11,12,3.7)│
│ Immutable audit logs, pipeline metrics, watermarked PDF│
└────────────────────────────────────────────────────────┘
```

---

## 2. Detailed Batch Specifications

### Batch 1: Authentication and Access Control
- **PRD Requirements:** FR-1.1, FR-1.2
- **Scope:**
  - Password hashing via `bcryptjs` (or argon2).
  - JWT access token (15m expiry) and rotating refresh token (7d expiry) stored in `httpOnly`, `sameSite: 'lax'`, `secure` cookies.
  - Server-side session revocation in memory or database token versioning.
  - Two-factor authentication (MFA) TOTP challenge for internal roles.
  - Server-side RBAC middleware covering all seven roles:
    1. `PLATFORM_ADMIN`
    2. `RECRUITER`
    3. `RESEARCH_ANALYST`
    4. `ACCOUNT_MANAGER`
    5. `FIRM_USER`
    6. `CANDIDATE`
    7. `COMPLIANCE_OFFICER`
  - Auth routes: `/api/v1/auth/login`, `/api/v1/auth/logout`, `/api/v1/auth/refresh`, `/api/v1/auth/me`, `/api/v1/auth/mfa/verify`.
  - Frontend auth views (`client/app/auth/login`, `client/app/auth/mfa`) adhering strictly to existing slate/navy visual hierarchy.
- **Verification Tests:**
  - `server/tests/auth.test.ts` (successful login, invalid credentials, token rotation, logout cookie clearing, MFA enforcement).
  - `server/tests/rbac.test.ts` (route authorization per role, unauthorized 403 checks).

---

### Batch 2: Core CRM — Firms, Candidates, Search & Notes
- **PRD Requirements:** FR-1.3, FR-1.4, FR-1.6, FR-1.7
- **Scope:**
  - Introduce `server/src/data-access/` with `firm.data.ts`, `candidate.data.ts`, `note.data.ts`.
  - Firm management: create, read, update law firms with practice strengths, offices, compensation model.
  - Candidate management: strictly anonymised candidate records with practice areas, sectors, seniority, PQE, mobility.
  - Multi-facet search endpoint `GET /api/v1/candidates` with compound MongoDB indexes and pagination (limit/cursor/skip).
  - Private recruiter notes & research documents (`note.model.ts`) with role-based access restrictions.
  - Frontend workspace view for firms and candidate search (`client/app/workspace/...`).
- **Verification Tests:**
  - `server/tests/crm.test.ts` (firm CRUD, candidate creation without direct identity, search filtering by practice/sector/location, private note access isolation).

---

### Batch 3: Mandate Pipeline & Interview Workflow
- **PRD Requirements:** FR-1.5, FR-1.10, FR-2.5
- **Scope:**
  - Mandate management: briefs, target lists, shortlists, status tracking (`OPEN`, `SHORTLISTING`, `INTERVIEWING`, `OFFER`, `CLOSED`).
  - Shortlist model (`shortlist.model.ts`) linking candidates to mandates with match notes and gaps.
  - **Human Recruiter Approval Gate (FR-2.5):** explicit recruiter approval flag required before candidate submission or contact.
  - Interview tracking (`interview.model.ts`): scheduling stages, feedback notes, access restrictions.
  - Frontend mandate and pipeline board within the workspace.
- **Verification Tests:**
  - `server/tests/mandate.test.ts` (mandate lifecycle, recruiter scoping, shortlist addition, recruiter contact approval enforcement, interview stage progression).

---

### Batch 4: Confidential Candidate Discovery & Staged Disclosure
- **PRD Requirements:** FR-1.8, FR-1.9, FR-3.1, FR-3.2, FR-3.4, FR-3.5
- **Scope:**
  - Strict separate encrypted storage: `candidateIdentities` with AES-256-GCM.
  - Candidate NDA tracking and Firm Mandate NDA tracking (`nda.model.ts`).
  - Consent register (`consent.model.ts`) tracking candidate consent per firm and mandate.
  - Staged disclosure engine:
    - *Stage 0 (Anonymised):* Non-identifying summary only.
    - *Stage 1 (Expanded):* Rich experience profile without direct identifiers.
    - *Stage 2 (Identity Reveal):* Requires candidate's explicit, recorded consent.
    - *Stage 3 (Conflict Check):* Adverse party / client check workflow (`conflictRequest.model.ts`).
  - Candidate consent withdrawal mechanism immediately revoking disclosure access.
- **Verification Tests:**
  - `server/tests/confidentiality.test.ts` (identity collection unqueriable by general routes, allow-list projection verification, consent recording, disclosure rejection without active consent, consent withdrawal effect).

---

### Batch 5: Immutable Audit Logging, Analytics & PDF Export
- **PRD Requirements:** FR-1.11, FR-1.12, FR-3.7
- **Scope:**
  - Append-only `auditLogs` collection (`auditLog.model.ts` and `audit.service.ts`).
  - Automatic audit interceptors for sensitive actions: views of protected records, exports, disclosure requests, consent grants/withdrawals.
  - Read-only audit access for `COMPLIANCE_OFFICER` and `PLATFORM_ADMIN`. No update or delete operations exposed.
  - Pipeline analytics endpoint (`GET /api/v1/analytics/pipeline`): active mandates, shortlisted candidates, interview conversions, time to hire.
  - Anonymised Candidate Profile PDF Export with dynamic watermarking ("CONFIDENTIAL — NOT FOR REDISTRIBUTION") that strictly verifies no identity leakage.
- **Verification Tests:**
  - `server/tests/audit.test.ts` (audit record creation on sensitive events, immutability check, compliance officer read access).
  - `server/tests/analytics.test.ts` (metric calculation accuracy).
  - `server/tests/pdfExport.test.ts` (PDF stream verification, lack of plaintext identity metadata).

---

## 3. Strict Verification & Definition of Done per Batch

Each batch must satisfy:
1. All referenced PRD FR IDs verified with passing automated tests.
2. Zero regressions on existing `/api/v1/health` and landing page.
3. ESLint and TypeScript compilation pass with 0 errors.
4. Git commit follows Conventional Commits format referencing the batch and FR IDs.
5. Review checkpoint presented before proceeding to the subsequent batch.
