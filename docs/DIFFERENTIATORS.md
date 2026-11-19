# Platform Differentiating Capabilities: Complete 9-Feature Architecture & Reference Guide

**Project**: Confidential Legal Lateral Placement Platform (Legal Partner)  
**Classification**: Proprietary Institutional Workflow Specification  
**Default Feature Flag Status**: ON in `development` & `test`, OFF in `production`  

---

## Executive Summary

The Legal Partner platform incorporates nine institutional-grade differentiating capabilities designed specifically for the elite legal partner recruitment, lateral hiring, and compliance ecosystem. These capabilities bridge the structural gap between legacy candidate matchmaking and modern institutional law firm governance, providing mathematical calibration, verifiable tamper evidence, strict data protection (DPDP/GDPR), and strategic bench mapping.

All capabilities adhere strictly to the **Human Recruiter Primacy** standard: no automated predictive candidate scoring or opaque rejection algorithms are employed. All legal conflict clearance determinations display explicit disclaimers:
> *"Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team."*

---

## 1. Role-by-Feature Access Matrix

| Feature | Feature Flag | Permitted Roles | API Base Path | Primary UI View |
| :--- | :--- | :--- | :--- | :--- |
| **1. Portability Calibration** | `FEATURE_PORTABILITY_CALIBRATION` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `ACCOUNT_MANAGER`, `RECRUITER`, `SENIOR_CONSULTANT`, `FIRM_USER` | `/api/v1/placements`, `/api/v1/analytics/calibration` | `PlacementsCalibrationView.tsx` (`placements-calibration`) |
| **2. Platform Readiness & Integration** | `FEATURE_FIRM_READINESS` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `ACCOUNT_MANAGER`, `SENIOR_CONSULTANT`, `FIRM_USER` | `/api/v1/readiness`, `/api/v1/integration-plans` | `FirmReadinessIntegrationView.tsx` (`firm-readiness`) |
| **3. Clearance Pack & Timing** | `FEATURE_CLEARANCE_PACK` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `COMPLIANCE_OFFICER`, `RECRUITER`, `SENIOR_CONSULTANT`, `FIRM_USER` | `/api/v1/clearance-packs`, `/api/v1/analytics/clearance-timing` | `ClearancePacksView.tsx` (`clearance-packs`) |
| **4. Tamper-Evident Audit Certificate** | `FEATURE_AUDIT_CERTIFICATE` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `COMPLIANCE_OFFICER` (Public verify at `/verify`) | `/api/v1/compliance/audit-certificate`, `/verify` | `client/app/verify/page.tsx` |
| **5. DPDP Consent Ledger & Workflows** | `FEATURE_DPDP_CONSENT_LEDGER` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `COMPLIANCE_OFFICER` | `/api/v1/dpdp` | `PrivacyRegisterView.tsx` (`privacy-register`) |
| **6. Candidate-Side Value** | `FEATURE_CANDIDATE_VALUE` | `CANDIDATE`, `RECRUITER`, `SENIOR_CONSULTANT`, `PLATFORM_ADMIN`, `SUPER_ADMIN` | `/api/v1/candidate` | `CandidatePortalExtraView.tsx` (`candidate-dossier`) |
| **7. Team Lift-Out Support** | `FEATURE_TEAM_LIFTOUT` / `FEATURE_TEAM_LIFT_OUT` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `RECRUITER`, `SENIOR_CONSULTANT`, `ACCOUNT_MANAGER` | `/api/v1/lift-outs` | `TeamLiftOutView.tsx` (`team-lift-outs`) |
| **8. Succession & Bench-Depth Map** | `FEATURE_BENCH_MAP` | `SUPER_ADMIN`, `PLATFORM_ADMIN`, `ACCOUNT_MANAGER`, `RECRUITER`, `SENIOR_CONSULTANT`, `FIRM_USER` | `/api/v1/bench-maps` | `BenchDepthView.tsx` (`bench-depth`) |
| **9. AI-Readiness Tags** | `FEATURE_AI_READINESS` / `FEATURE_AI_READINESS_TAGS` | All Authenticated Roles (Read), Recruiter/Admin/Firm (Update) | `/api/v1/ai-readiness` | Integrated Badges across Candidates, Firms, Mandates |

---

## 2. Phase 1: Highest Value Capabilities

### Feature 1: Portability Calibration & Outcome Tracking
- **Purpose**: Eliminates partner book-of-business inflation by calibrating recruiter-entered estimates against actual historical realization at 30, 90, 180, and 365 days post-placement.
- **Data Models**:
  - `Placement` (`server/src/models/placement.model.ts`): Tracks candidate placement lifecycle, firm assignment, status, and locked estimates.
  - `PortabilityEstimate`: Immutable snapshot created upon recruiter lock (`isLocked: true`).
  - `OutcomeCheckpoint`: Checkpoints recorded at Day 30, 90, 180, and 365 with realization percentage, variance calculation, and client retention counts.
- **Mathematical Calibration Engine**:
  - Sample threshold rule: Minimum 5 closed placements with checkpoints required before publishing systemic calibration factors; displays *"Insufficient sample size (N < 5)"* when below threshold.
  - Variance formula: $\text{Variance} = \text{Actual Realised} - \text{Estimated Portability}$.
- **Endpoints**:
  - `POST /api/v1/placements`: Initiate new placement tracking.
  - `POST /api/v1/placements/:id/estimate`: Record portability estimate.
  - `POST /api/v1/placements/:id/estimate/lock`: Cryptographically lock estimate.
  - `POST /api/v1/placements/:id/checkpoints`: Record realization milestone checkpoint.
  - `GET /api/v1/placements/:id`: Retrieve placement status and checkpoint timeline.
  - `GET /api/v1/analytics/calibration`: Calculate practice-group and recruiter calibration factors.

### Feature 2: Platform Readiness & Integration Plans
- **Purpose**: Evaluates hiring firm operational readiness across key connectivity pillars (billing, conflict checking, tech stack, partner onboarding) and manages structured 30/90/180/365-day integration plans.
- **Data Models**:
  - `FirmReadiness` (`server/src/models/firmReadiness.model.ts`): Scored assessments across IT, conflict screening latency, compensation transparency, and cross-selling index.
  - `IntegrationPlan`: 30/90/180/365-day milestone schedules with owners, target completion dates, and status tracking.
- **Endpoints**:
  - `POST /api/v1/readiness`: Record firm readiness evaluation.
  - `GET /api/v1/readiness/firm/:firmId`: Retrieve firm readiness profile.
  - `POST /api/v1/integration-plans`: Create lateral partner integration roadmap.
  - `GET /api/v1/integration-plans/placement/:placementId`: Retrieve active integration plan.
  - `PATCH /api/v1/integration-plans/:id/milestones`: Update milestone status and delivery notes.

### Feature 4: Tamper-Evident Audit Certificate & Verification
- **Purpose**: Cryptographic assurance that system audit logs have not been manipulated or deleted, satisfying institutional legal audit and compliance requirements.
- **Mechanism**:
  - HMAC-SHA256 signature calculated over ordered audit log SHA-256 hash chains using `AUDIT_CERT_SECRET`.
  - Merkle root computation over all qualifying audit entries.
  - Public verification endpoint allowing independent verifiers to validate certificate authenticity without authentication.
- **Endpoints**:
  - `GET /api/v1/compliance/audit-certificate`: Generates cryptographic certificate with signature and record count.
  - `POST /api/v1/compliance/audit-certificate/verify`: Public verification endpoint.
- **Public Verification Route**:
  - `client/app/verify/page.tsx`: Self-service verification page.
  - `client/app/robots.ts`: Specifically disallowed from web crawlers (`Disallow: /verify`) to preserve operational confidentiality.

---

## 3. Phase 2: Compliance & Candidate Value Capabilities

### Feature 3: Clearance Pack & Time-to-Clear Analytics
- **Purpose**: Standardized lateral partner conflict clearance dossier assembling strictly necessary disclosure data, notice period timelines, and tracking end-to-end clearance latency.
- **Data Models**:
  - `ClearancePack` (`server/src/models/clearancePack.model.ts`): Minimum necessary client representations, adverse party screenings, ethical wall requirements.
  - `ClearanceTimeline`: Timestamped stage transitions (`INITIATED`, `IN_REVIEW`, `FLAGGED_CONFLICT`, `CLEARED`, `REJECTED`).
- **Endpoints**:
  - `POST /api/v1/clearance-packs`: Create clearance pack.
  - `GET /api/v1/clearance-packs/:id/export?format=json|csv`: Export standardized clearance dossier.
  - `PATCH /api/v1/clearance-packs/:id/timeline`: Transition clearance status.
  - `GET /api/v1/analytics/clearance-timing`: Time-to-clear latency metrics across practice groups.

### Feature 5: DPDP Consent Ledger & Workflows
- **Purpose**: End-to-end compliance with the Digital Personal Data Protection (DPDP) Act 2023 and GDPR: cryptographic consent logging, notice delivery, right to erasure, 72-hour breach reporting, and automated retention sweep.
- **Data Models**:
  - `ConsentRecord` (`server/src/models/dpdp.model.ts`): Notice version, purpose, legal basis, IP, timestamp, and active/withdrawn state.
  - `DataRequest`: Subject access, correction, and erasure requests.
  - `BreachIncident`: Incident severity, affected records, 72-hour regulatory notification countdown.
  - `ErasureReceipt`: Cryptographically verifiable SHA-256 receipt issued upon data destruction.
- **Automated Retention Sweep**:
  - `npm run retention:sweep` (`server/src/scripts/retentionSweep.ts`): Flags expired consent records and archives data past retention boundaries.
- **Consent Manager Adapter**:
  - `server/src/services/consentManagerAdapter.ts`: Extensible interface for enterprise consent management integration.
- **Endpoints**:
  - `POST /api/v1/dpdp/consent`: Log affirmative consent.
  - `POST /api/v1/dpdp/consent/withdraw`: Withdraw consent and trigger downstream workflows.
  - `POST /api/v1/dpdp/requests`: Submit data subject access/erasure request.
  - `POST /api/v1/dpdp/breaches`: Record security incident and activate 72h countdown.
  - `GET /api/v1/dpdp/erasure-receipts/:candidateRef`: Fetch cryptographic proof of erasure.

### Feature 6: Candidate-Side Confidential Value
- **Purpose**: Empowers lateral partner candidates with confidential self-service tools, audit trail of profile disclosures ("Who viewed my profile"), private fit reports, and unilateral cryptographic erasure.
- **Data Models**:
  - `ProfileAccessEvent` (`server/src/models/profileAccessEvent.model.ts`): Logs viewing party, firm tier, and masked reference.
- **Endpoints**:
  - `GET /api/v1/candidate/access-events`: Candidate view of authorized parties who accessed their profile.
  - `GET /api/v1/candidate/fit-report`: Strictly objective attribute match (practice group, book size tier, compensation model alignment) without predictive scoring.
  - `POST /api/v1/candidate/withdraw`: Immediate profile withdrawal generating an immutable `ErasureReceipt`.

---

## 4. Phase 3: Market-Specific Additions

### Feature 7: Team Lift-Out Support
- **Purpose**: Enables lateral recruitment of cohesive practice groups (e.g. Lead Partner + Senior Associates + Counsel) moving together as a practice unit.
- **Data Models**:
  - `LiftOutGroup` (`server/src/models/liftOutGroup.model.ts`): Manages team roster, lead candidate, originating firm, target firm, and key-person dependencies.
- **Key Capabilities**:
  - Aggregated portability calculation broken down by evidence certainty label (`AUDITED_HISTORICAL`, `REPRESENTED_CONFIRMED`, `ESTIMATED_INDICATIVE`).
  - Key-person dependency alerts identifying if team viability depends on specific individuals.
  - Clearance Pack matrix generation per member with required conflict screening checklists.
- **Endpoints**:
  - `POST /api/v1/lift-outs`: Form practice lift-out group.
  - `GET /api/v1/lift-outs`: List active lift-out groups.
  - `GET /api/v1/lift-outs/:id`: Fetch lift-out details and member roster.
  - `POST /api/v1/lift-outs/:id/members`: Add fee-earner to lift-out team.
  - `GET /api/v1/lift-outs/:id/clearance-pack-matrix`: Generate per-member conflict clearance checklists.

### Feature 8: Succession & Bench-Depth Map
- **Purpose**: Practice group risk modeling for law firms to assess retirement horizons, bench depth ratios (associates/counsel per equity partner), and identify vulnerability to sudden departures.
- **Data Models**:
  - `BenchMap` (`server/src/models/benchMap.model.ts`): Senior partner count, counsel/associates count, retirement horizon, single partner risk, and succession urgency.
- **Deterministic Rule**:
  - Single-partner coverage is explicitly flagged if `seniorPartnersCount <= 1` OR `partnerRetirementHorizonYears <= 2`.
  - Explanatory rule text is visibly surfaced: *"Rule: Single-partner risk flagged when senior partner count <= 1 or retirement horizon <= 2 years without dedicated successor in place."*
- **Endpoints**:
  - `POST /api/v1/bench-maps`: Assess practice group bench depth.
  - `GET /api/v1/bench-maps`: List bench maps.
  - `GET /api/v1/bench-maps/firm/:firmId`: Retrieve bench maps for a specific law firm.
  - `GET /api/v1/bench-maps/:id`: Get individual bench map record.

### Feature 9: AI-Readiness Tags
- **Purpose**: Neutral, descriptive metadata tagging candidates, law firms, and hiring mandates with modern Legal AI tools and workflow proficiency.
- **Schema Extensions**:
  - Additive optional sub-documents added to `CandidateModel`, `FirmModel`, and `MandateModel`:
    - `CandidateModel.aiReadiness`: `toolsUsed`, `workflowIntegrationExperience`, `notes`.
    - `FirmModel.aiReadiness`: `legalTechStack`, `workflowMaturity`, `genAIPoliciesInPlace`.
    - `MandateModel.aiReadiness`: `requiresAIFamiliarity`, `expectedTools`, `maturityRequirement`.
- **Governance**:
  - Strictly descriptive filtering only (`GET /api/v1/ai-readiness/candidates?tool=...`).
  - Zero automated scoring, generative ranking, or automated candidate decisions.
- **Endpoints**:
  - `PATCH /api/v1/ai-readiness/candidate/:id`: Update candidate AI readiness metadata.
  - `PATCH /api/v1/ai-readiness/firm/:id`: Update law firm AI readiness metadata.
  - `PATCH /api/v1/ai-readiness/mandate/:id`: Update mandate AI readiness requirements.
  - `GET /api/v1/ai-readiness/candidates`: Filter candidates by descriptive AI tool familiarity.

---

## 5. Verification & Test Suite

All 9 features are covered by dedicated, isolated integration test suites:
- `server/tests/phase1-features.test.ts` (15 tests): Portability Calibration, Firm Readiness & Integration, Tamper-Evident Audit Certificate.
- `server/tests/phase2-features.test.ts` (15 tests): Clearance Packs, DPDP Consent Ledger, Candidate-Side Value.
- `server/tests/phase3-features.test.ts` (12 tests): Team Lift-Out Support, Succession & Bench-Depth Map, AI-Readiness Tags.

Execute test suites:
```bash
# Run all tests
npm test

# Run phase-specific test suites
npx --prefix server vitest run tests/phase1-features.test.ts
npx --prefix server vitest run tests/phase2-features.test.ts
npx --prefix server vitest run tests/phase3-features.test.ts
```
