# Phase 3 Implementation Plan: Partner Performance Dashboard & Hiring Decisions

**Project:** Confidential Legal Partner & Associate Lateral Placement Platform  
**Target:** Stage 3 — Hiring Decisions & Performance Dashboard (Requirements FR-5.1 to FR-5.6)  
**Engineering Standards:** Ponytail Simplicity + VibeWise Learning-First  
**Date:** 14 November 2026  
**Status:** Audit & Plan Prepared — Awaiting Review & Approval  

---

## 1. Pre-Implementation Audit

### 1.1 Existing Codebase & Verified Baselines
- **Working Foundation:**
  - Next.js 14 frontend (`client/`) running cleanly on port 3000 with dark navy (`#0B192C`), slate-900 canvas, and amber/gold (`#D4AF37`) palette.
  - Express API server (`server/`) with health checks (`/api/v1/health`) and cookie-based HMAC-SHA256 session authentication (`/api/v1/auth/login`, `/me`, `/logout`).
  - Active routes: `/`, `/auth/login`, and role-aware `/workspace` dashboard verifying 7 platform roles.
  - Core Mongoose models: `User`, `Firm`, `Candidate`, `CandidateIdentity`, `Mandate`.
  - Passing quality gates: `vitest` (3/3 tests passing), `eslint` (0 warnings/errors), `tsc --noEmit` (0 errors).

### 1.2 Identified Gaps for Phase 3 (Module 4)
- **Missing Models & Data Structures:**
  - `DecisionPack` / `HiringDecision` model to record mandate comparisons, hiring committee deliberations, and decision notes.
  - `Assessment` / `CommercialIndicator` structure enforcing the 5 mandated evidence labels (`verified`, `candidate-reported`, `firm-reported`, `estimated`, `unverified`).
  - `RiskGap` schema linking identified evidence shortfalls to recommended due-diligence and interview questions.
- **Missing Services & Endpoints:**
  - `comparisonService`: Structured multi-candidate comparison against mandate criteria.
  - `decisionPackService`: Generates executive decision packs with watermarked confidentiality and staged disclosure redactions.
  - `commercialService`: Access-restricted commercial indicator retrieval.
- **Frontend Gaps:**
  - Candidate comparison matrix UI (`/workspace/comparison`).
  - Candidate brief view with evidence label tags (`/workspace/candidates/[id]/brief`).
  - Decision pack export and hiring committee review modal.

---

## 2. Phase 3 Architecture & Functional Requirements

```
┌────────────────────────────────────────────────────────┐
│ Batch 3.1: Candidate Brief & Commercial Indicators     │
│ FR-5.1 (Timeline/Matters), FR-5.2 (5 Evidence Labels)  │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 3.2: Multi-Candidate Comparison Engine           │
│ FR-5.3 (Transparent side-by-side fit matrix)           │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 3.3: Risk & Evidence-Gap Analysis                │
│ FR-5.4 (Diligence flags & structured interview queries)│
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 3.4: Hiring Decision Pack & Redaction Engine     │
│ FR-5.5 (10-point Executive Pack), FR-5.6 (Role RBAC)   │
└───────────────────────────┬────────────────────────────┘
                            │
┌───────────────────────────▼────────────────────────────┐
│ Batch 3.5: Committee Review UI & Export                │
│ Workspace comparison view, brief modal, watermarking   │
└────────────────────────────────────────────────────────┘
```

---

## 3. Detailed Requirement Breakdown

### A. Candidate Brief Template (FR-5.1)
- **Model / Data Schema:** `candidateBrief.model.ts` (or integrated candidate extension)
  - `professionalOverview`: High-level summary of legal career, practice focus, and advisory scope.
  - `experienceTimeline`: Chronological progression (Associate -> Counsel -> Partner -> Equity Partner) with firm tiers.
  - `practiceAreaBreakdown`: Percentage allocations and matter counts per practice area.
  - `representativeMatters`: Curated list of non-confidential / published deals, disputes, or financings.
  - `leadershipQualifications`: Committee memberships, practice head experience, bar admissions.
- **Confidentiality:** Strictly anonymised by default; direct employer names and personal names redacted unless Stage 2 consent is recorded.

### B. Commercial Indicators with Mandatory Evidence Labels (FR-5.2)
- **Structure:**
  - Historical portable billing range (e.g. ₹5 Cr – ₹12 Cr).
  - Origination vs. execution percentage (e.g. 65% origination / 35% execution).
  - Average matter realization rate (e.g. 88%).
  - Client institutionalization index (sponsor-led vs relationship-led).
- **Mandatory Evidence Labeling:** Every single metric must carry an evidence tag:
  - `verified`: Formally verified with audited statements or confirmed billing records.
  - `candidate-reported`: Stated directly by the candidate during intake.
  - `firm-reported`: Stated by hiring firm or previous employer reference.
  - `estimated`: Derived from deal size and industry peer benchmarks.
  - `unverified`: Anecdotal or uncorroborated market signal.
- **Integrity Rule:** Strictly zero auto-manufactured revenue figures or AI-invented financial claims.

### C. Mandate-Fit Comparison View (FR-5.3)
- **Service:** `comparison.service.ts`
- **Side-by-Side Fit Matrix:** Compares 2 to 4 candidates against one specific hiring mandate:
  - Practice Area overlap %
  - Sector exposure compatibility
  - Seniority & PQE alignment
  - Relevant representative matters count
  - Commercial indicator availability (gated by permission)
  - Missing information summary
  - Identified risk count
- **Rule:** No opaque single ranking score. Transparent breakdown of strengths and gaps.

### D. Risk and Evidence-Gap Analysis (FR-5.4)
- **Service:** `riskGap.service.ts`
- **Automated Detection Rules:**
  - *Gap Flag:* Missing evidence for claims above ₹5 Cr portable book.
  - *Risk Flag:* Team dependency (partner reliant on junior team that is not moving).
  - *Conflict Flag:* Unresolved potential adverse party listed in matter history.
  - *Restriction Flag:* Known non-compete or lock-in notice periods exceeding 180 days.
- **Output:** Generates tailored interview and due-diligence questions for the hiring committee.

### E. Partner Hiring Decision Pack (FR-5.5 & FR-5.6)
- **Model:** `decisionPack.model.ts`
- **10-Point Standard Executive Pack:**
  1. Mandate Summary (Firm, Practice, Role requirements)
  2. Candidate Anonymised Profile
  3. Career & Matter Timeline
  4. Comparative Assessment Matrix
  5. Evidence Reference Log
  6. Commercial & Portability Indicators (Authorized viewers only)
  7. Risk Flags & Evidence Gaps
  8. Recruiter Interview Observations
  9. Hiring Committee Decision Notes & Votes
  10. Staged Approval & Audit History
- **Access & Redaction (FR-5.6):**
  - Commercial indicators and compensation expectations are strictly inaccessible to unauthorised viewers.
  - Candidate direct identity is masked unless explicit candidate consent is logged for that firm.
  - Watermarked with: `"CONFIDENTIAL — HIRING COMMITTEE USE ONLY — [FIRM_NAME] — [TIMESTAMP]"`.

---

## 4. UI Preservation & Frontend Design

- **Visual Standards:**
  - Preserves exact existing palette: dark navy (`#0B192C`), slate-900 canvas, amber-500 accents, slate-800 borders.
  - Uses existing typography and layout shell.
- **New Workspace Route Extensions:**
  - `/workspace/comparison`: Multi-candidate side-by-side fit matrix.
  - `/workspace/decision-packs`: List and export interface for generated decision packs.
  - Modal: Candidate Brief drawer with evidence-label badges (`bg-emerald-950 text-emerald-300` for verified, `bg-amber-950 text-amber-300` for candidate-reported, `bg-slate-800 text-slate-400` for unverified).

---

## 5. Testing & Verification Plan

1. **Evidence Label Validation Tests (`server/tests/commercial.test.ts`):**
   - Verify rejection of commercial indicators lacking valid evidence labels.
2. **Comparison Matrix Consistency Tests (`server/tests/comparison.test.ts`):**
   - Verify deterministic candidate ranking against mandate criteria without opaque AI scores.
3. **Risk Flag Engine Tests (`server/tests/riskGap.test.ts`):**
   - Verify detection of unverified claims and generation of diligence queries.
4. **Redaction & Permission Tests (`server/tests/decisionPack.test.ts`):**
   - Verify exclusion of commercial figures and personal identity from unauthorised roles.
5. **Quality & Regression Check:**
   - `npm run lint` -> 0 warnings/errors.
   - `tsc --noEmit` -> 0 errors.
   - Full vitest suite running cleanly.
   - Local dev server on `http://localhost:3000` remains operational with zero CSS regressions.
