# Phase 2 Implementation Plan: Search and Evaluation

**Project:** Confidential Legal Partner & Associate Lateral Placement Platform  
**Target:** Stage 2 — Search and Evaluation (P1 Requirements)  
**Engineering Standard:** Ponytail Simplicity + VibeWise Learning-First  
**Date:** 14 November 2026  
**Status:** Audit & Plan Prepared — Awaiting Review & Approval  

---

## 1. Pre-Implementation Audit & Dependency Analysis

### 1.1 Existing Codebase State
- **Phase 0 Scaffolding:** Clean monorepo (`/client` in Next.js 14, `/server` in Express with TypeScript, Mongoose models, and GitHub Actions CI).
- **Existing Models:**
  - `User`: 7 roles (`PLATFORM_ADMIN`, `RECRUITER`, `RESEARCH_ANALYST`, `ACCOUNT_MANAGER`, `FIRM_USER`, `CANDIDATE`, `COMPLIANCE_OFFICER`).
  - `Firm`: Law firm details, tiers, practice areas, compensation models.
  - `Candidate`: Anonymised attributes (practice areas, sectors, seniority, PQE, mobility).
  - `CandidateIdentity`: Encrypted personal data (`node:crypto` AES-256-GCM).
  - `Mandate`: Hiring briefs and status.
- **Frontend State:**
  - Responsive landing page (`client/app/page.tsx`) with dark navy (`#0B192C`), slate-900, and amber/gold (`#D4AF37`) palette.
  - "API Health Check" removed; "Access Workspace" intact.
  - Zero styling regressions; dev server running cleanly.

### 1.2 Critical Prerequisite Observation
Per prompt specification: *"Phase 1 must be completed and approved before starting this phase."*
- Currently, the Phase 1 foundation (Auth endpoints, RBAC middleware, and Data-Access Layer) was planned in [docs/PHASE_1_IMPLEMENTATION_PLAN.md](PHASE_1_IMPLEMENTATION_PLAN.md) but has not yet been committed to code.
- Phase 2 features (Rules-Based Matching, Saved Searches, Shortlists, Candidate Visibility, Secure Messaging, and Portability Assessments) directly depend on:
  1. **Authentication & RBAC Context:** Resolving `req.user` (role, `firmId`, `candidateId`) to enforce candidate-controlled visibility and recruiter review permissions.
  2. **Data-Access Layer:** Applying scoping filters so matching and search queries never bypass ownership rules.
- **Recommendation:** Implement the foundational Data-Access Layer and Auth/RBAC primitives alongside Batch A of Phase 2 so all P1 requirements operate on a secure, functioning backend.

---

## 2. Phase 2 Functional Architecture (P1 Requirements)

### A. Legal Practice-Area & Sector Taxonomy (FR-2.1)
- **Model:** `taxonomy.model.ts`
  - Canonical practice areas: M&A, Private Equity, Banking & Finance, Funds & Investment Management, TMT, Disputes & Arbitration, Competition/Antitrust, Tax, Real Estate, Employment, Capital Markets, Restructuring/Insolvency.
  - Standardized sector verticals: Financial Services, Technology, Energy & Infrastructure, Healthcare/Pharma, Manufacturing, Consumer/Retail.
  - Jurisdictions & Geographies: Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, International.
- **Service & API:** `GET /api/v1/taxonomies` (cached/reusable across frontend forms and search filters) and admin management endpoints.

### B. Rules-Based Matching Engine (FR-2.2)
- **Service:** `server/src/services/matching.service.ts`
- **Transparent Weighted Algorithm:**
  - Evaluates candidate compatibility against mandate criteria without black-box AI:
    - *Practice Area Match* (Weight: 35%)
    - *Seniority & PQE Alignment* (Weight: 25%)
    - *Sector Compatibility* (Weight: 15%)
    - *Geographic & Jurisdictional Fit* (Weight: 15%)
    - *Stated Mobility Preference* (Weight: 10%)
- **Output Structure:**
  - Computes an explainable match breakdown:
    - `matchScore`: Numerical percentage (0–100%)
    - `matchReasons`: Array of explicit positive match factors
    - `qualificationGaps`: Explicit mismatches (e.g. PQE shortfall, secondary location only)
    - `missingData`: Unspecified fields required by the mandate

### C. Explainable Shortlisting & Human Approval Gate (FR-2.3, FR-2.5, FR-2.6)
- **Models:** `shortlist.model.ts`, `matchOverride.model.ts`
- **Shortlist Record Structure:**
  - `mandateId`, `candidateId` (anonymised reference ID)
  - `score`, `reasons`, `gaps`, `missingInfo`
  - `recruiterApproval`:
    - `status`: `PENDING_REVIEW` | `APPROVED` | `REJECTED`
    - `approvedBy`: Recruiter User ID
    - `approvedAt`: ISO Timestamp
    - **Constraint (FR-2.5):** Candidates cannot be contacted or submitted to a firm without `status: APPROVED`.
  - `overrides`: Audit log of any manual recruiter adjustments to match rankings with recorded justification (`FR-2.6`).

### D. Saved Searches & Shortlist Management (FR-2.4)
- **Model:** `savedSearch.model.ts`
  - Criteria payload (practice areas, sectors, seniority, locations, min PQE)
  - Ownership: Scoped strictly to the creating recruiter/analyst (`userId`)
- **Endpoints:**
  - `POST /api/v1/saved-searches`
  - `GET /api/v1/saved-searches`
  - `DELETE /api/v1/saved-searches/:id`

### E. Candidate-Controlled Visibility (FR-3.3)
- **Model:** `candidateVisibility.model.ts` (or field within candidate record)
  - Settings: `blockedFirmIds`, `allowedFirmIds`, `visibilityTier` (`ANONYMISED_ONLY` vs `SELECTIVE_EXPANDED`).
- **Enforcement:** Applied directly in the `data-access` layer on candidate queries; firm users cannot view or match candidates who have blocked their firm.

### F. Secure In-Platform Messaging (FR-3.6)
- **Models:** `conversation.model.ts`, `message.model.ts`
  - Participants restricted to authenticated parties with active, consented mandate interest.
  - Strict absence of personal contact details; messages route internally with audit trail.
  - Endpoints: `GET /api/v1/conversations`, `POST /api/v1/conversations/:id/messages`.

### G. Partner Portability Assessment (FR-4.1 to FR-4.6)
- **Model:** `assessment.model.ts`
  - Recruiter-led 10-dimension evaluation:
    1. Practice and sector exposure
    2. Matter experience
    3. Leadership role
    4. Business development history
    5. Origination vs. billing contribution
    6. Institutional client relationships
    7. Team dependencies
    8. Referral-network dependencies
    9. Platform support requirements
    10. Conflict and non-compete restriction flags
  - **Mandatory Evidence Labeling:** Every claim tagged with one of:
    - `verified`
    - `candidate-reported`
    - `firm-reported`
    - `unverified`
  - **Portability Estimates:** Range-based scenarios (Conservative, Expected, Optimistic) accompanied by an explicit confidence level (`HIGH`, `MEDIUM`, `LOW`). **Zero guaranteed single-number metrics.**

---

## 3. UI Preservation & Frontend Design

- **Visual Standards:**
  - Preserves exact existing palette: dark navy (`#0B192C`), slate-900 canvas, amber-500 accents, slate-800 borders.
  - Uses existing typography and layout shell.
- **New Workspace Views (Extending Existing Design):**
  - `/workspace/matching`: Mandate candidate matcher with explainable score cards, gap badges, and approval toggle.
  - `/workspace/assessments`: Recruiter assessment form with evidence-label selectors and scenario summary.
  - `/workspace/saved-searches`: Saved filter cards matching the landing page card styling.

---

## 4. Implementation Batches

```
┌────────────────────────────────────────────────────────┐
│ Batch 2.1: Foundations & Legal Taxonomy (FR-2.1)       │
│ Data-access layer, Auth context, Taxonomy API & cache │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 2.2: Rules-Based Matching Engine (FR-2.2, FR-2.3)│
│ Transparent scoring, explainable reasons & gaps        │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 2.3: Shortlists, Overrides & Approval (2.4, 2.5) │
│ Recruiter contact approval gate, override audit trail  │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 2.4: Candidate Visibility & Messaging (3.3, 3.6) │
│ Firm-blocking filters, secure authenticated chat thread│
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 2.5: Partner Portability Assessment (FR-4.1–4.6) │
│ 10 dimensions, 4 evidence labels, scenario estimates   │
└────────────────────────────────────────────────────────┘
```

---

## 5. Testing & Verification Plan

1. **Matching Logic Unit Tests (`server/tests/matching.test.ts`):**
   - Verify calculation weights.
   - Verify identification of gaps and missing fields.
   - Verify deterministic, explainable output without AI inference.
2. **Shortlist & Approval Tests (`server/tests/shortlist.test.ts`):**
   - Verify rejection of contact actions when `recruiterApproval` is pending.
   - Verify immutability of override audit logs.
3. **Visibility & Scoping Tests (`server/tests/visibility.test.ts`):**
   - Verify candidates blocked from a firm never appear in that firm's search/shortlists.
4. **Portability Evidence Tests (`server/tests/assessment.test.ts`):**
   - Validate strict schema enforcement requiring evidence labels for every dimension.
5. **Quality & Regression Check:**
   - `npm run lint` -> 0 warnings/errors.
   - TypeScript compilation check (`tsc --noEmit`) -> 0 errors.
   - Live dev server check on `http://localhost:3000` -> zero CSS regressions.
