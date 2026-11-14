# Product Requirements Document (PRD)

**Confidential Legal Lateral Placement Platform**  
**Version:** 1.0 (Draft for team review) · **Date:** 14 November 2026 · **Status:** Proposed  
**Source basis:** Legal Partner & Associate Lateral Placement Research Report and the Six Differentiation Opportunities brief (both dated 14 November 2026).  
**Mandatory tech stack:** Next.js · Node.js + Express.js · MongoDB · Git + GitHub.

---

## 1. Overview

### 1.1 Product summary
A secure, human-led platform that helps law firms identify, assess and hire lateral partners and associates, and helps candidates explore moves confidentially. It starts as an internal platform for recruiters and authorised firm users, not a public marketplace. Technology organises information, improves research and makes decisions more consistent. Outreach, sensitive assessments, conflict clearance and final hiring decisions stay under accountable human control.

### 1.2 Value proposition
We help Indian and international law firms hire the right corporate partner, not merely the most available one, through confidential market intelligence, rigorous portability assessment and disciplined post-placement support.

### 1.3 Background
Lateral legal recruitment is an established global industry (Major, Lindsey & Africa, Lateral Link, Macrae, Kinney, and in India Vahura). The opportunity is not to invent recruitment but to offer an India-centric, trust-first service with stronger confidentiality, practice-area precision, conflict awareness, portability assessment and post-placement accountability. Initial customers are mid-sized and boutique Indian corporate firms hiring in M&A, private equity, banking and finance, funds, TMT or disputes. Launch city: Mumbai; second corridor: Delhi NCR.

---

## 2. Problem Statement

- Partner hires rely on CVs, reputation and informal conversations, so firms overestimate how much of a partner's book will transfer.
- Keyword search misses real practice, sector and jurisdiction experience.
- Senior lawyers will not publish CVs or reveal identity while employed.
- Hiring committees lack a consistent, evidence-based way to compare senior candidates.
- Most recruiters disappear after the fee is invoiced, so integration and retention are never measured.
- Firms lack a current view of talent availability and hiring demand.

---

## 3. Goals and Non-Goals

### 3.1 Goals
1. Give recruiters one secure workspace for mandates, candidates, consent, interviews and placements.
2. Reduce time to produce a shortlist and a partner assessment.
3. Protect candidate confidentiality through anonymised profiles and staged, consent-based disclosure.
4. Make assessments evidence-based, separating verified, candidate-reported, firm-reported and unverified information.
5. Track outcomes after placement at 30, 90, 180 and 365 days.
6. Build a durable, permission-based body of structured data that competitors cannot copy from public sources.

### 3.2 Non-goals (Release 1)
- No public partner marketplace or open candidate self-listing.
- No autonomous AI outreach, AI hiring decisions or automatic identity exposure.
- No automated numerical portability score until inputs and validation are reliable.
- No compensation benchmarking until legal review is complete.
- No platform-provided legal advice or conflict clearance; hiring firms' authorised legal teams do the final conflict checks.

---

## 4. Users and Roles

| Role | Description | Key permissions |
| --- | --- | --- |
| **Platform Admin** | Operates the platform | Users, roles, audit logs, retention, system settings |
| **Recruiter / Consultant** | Runs mandates and candidates | Full access to own mandates and candidates, create assessments, request disclosures |
| **Research Analyst** | Supports market mapping | Create and edit firm and candidate research records; no identity-reveal rights |
| **Account Manager** | Owns client relationship and post-placement | Mandates of own clients, check-ins, success reports |
| **Firm User** (Managing Partner, Practice Head, Talent Lead) | Authorised hiring-firm user | View own firm's mandates, anonymised shortlists, decision packs; approve interest |
| **Candidate** | Partner, senior associate or counsel | Own profile, visibility settings, consent decisions, withdrawal |
| **Compliance Officer** | Reviews confidentiality and data requests | Read-only audit trail, consent register, data-subject requests |

---

## 5. Scope and Release Plan

The six opportunities are connected modules built in stages. The first release proves the service can manage mandates and candidates securely before advanced analytics.

| Stage | Scope | Modules |
| --- | --- | --- |
| **Stage 1: Operating foundation (MVP)** | Secure CRM, firm and candidate profiles, mandate tracking, consent records, interview pipeline, role-based access, basic analytics | Core platform, Module 3 (basic) |
| **Stage 2: Search and evaluation** | Structured and rules-based matching, anonymous discovery, standard partner assessment | Modules 2, 3, 1 |
| **Stage 3: Hiring decisions** | Partner Performance Dashboard and decision packs | Module 4 |
| **Stage 4: Outcomes and intelligence** | Post-placement tracking, then market intelligence dashboard | Modules 5, 6 |

### 5.1 Suggested first release
- Secure internal platform for recruiters and authorised firm users.
- Structured law-firm mandate form and searchable candidate database.
- Anonymised candidate profile with consent-controlled identity disclosure.
- Rules-based matching with human review and a clear match explanation.
- Partner assessment template separating verified evidence from estimates.
- Basic pipeline analytics: mandates, shortlisted candidates, interviews, offers, placements, time to hire.

---

## 6. Functional Requirements

Priority: **P0** = required for Stage 1, **P1** = Stage 2, **P2** = Stage 3 or later.

### 6.1 Core platform (Stage 1)

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-1.1** | Register, log in and log out with email and password; MFA for all internal users; secure password reset | P0 |
| **FR-1.2** | Role-based access control for the seven roles above, enforced on the server for every route | P0 |
| **FR-1.3** | Law-firm profile: practice strengths, offices, culture notes, compensation approach, hiring preferences | P0 |
| **FR-1.4** | Candidate profile: practice area, sector, jurisdiction, seniority, languages, mobility, confidentiality status | P0 |
| **FR-1.5** | Mandate management: role brief (practice, seniority, geography, sector, experience, team needs, compensation range, partnership expectations), target list, shortlist, interview stages, offer status | P0 |
| **FR-1.6** | Searchable candidate database with filters for practice, sector, seniority, geography, language, jurisdiction, firm type and availability | P0 |
| **FR-1.7** | Private notes, research documents and candidate briefs with per-record access permissions | P0 |
| **FR-1.8** | NDA and consent tracking (candidate NDA, firm mandate NDA, consent forms, status and expiry) | P0 |
| **FR-1.9** | Conflict-check request workflow: staged request to the hiring firm's authorised legal team, status tracking, outcome recorded | P0 |
| **FR-1.10** | Interview scheduling and status tracking | P0 |
| **FR-1.11** | Pipeline analytics: mandates, shortlisted, interviews, offers, placements, time to hire, fee pipeline | P0 |
| **FR-1.12** | Immutable audit log of views, edits, exports, disclosures and permission changes | P0 |
| **FR-1.13** | Introduction register recording who was introduced to whom and when, with validity period | P1 |

### 6.2 Module 3: Confidential Candidate Discovery

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-3.1** | Each candidate gets a unique reference ID and an anonymised professional summary | P0 |
| **FR-3.2** | Direct identifiers, current employer and distinctive client details hidden at the discovery stage | P0 |
| **FR-3.3** | Candidate chooses which firms or recruiters may see more information | P1 |
| **FR-3.4** | Staged disclosure: anonymised profile, then fuller profile after interest and consent, then sensitive details only when necessary | P0 |
| **FR-3.5** | Every disclosure requires explicit candidate approval; consent, access history and withdrawal are recorded | P0 |
| **FR-3.6** | Secure in-platform messaging with a disclosure audit trail | P1 |
| **FR-3.7** | Anonymised profile export (PDF) with watermark and access log | P0 |

### 6.3 Module 2: Law Firm Matching

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-2.1** | Practice-area and sector taxonomy (M&A, PE, banking and finance, funds, TMT, disputes and more) managed by admins | P1 |
| **FR-2.2** | Rules-based matching of mandate requirements against candidate experience, sector, location and stated mobility | P1 |
| **FR-2.3** | Ranked shortlist with explainable match reasons, gap indicators and missing-data notes | P1 |
| **FR-2.4** | Saved searches and shortlist management | P1 |
| **FR-2.5** | Mandatory recruiter review and approval before any candidate is contacted or submitted | P0 |
| **FR-2.6** | Log of match factors, data sources and human overrides | P1 |
| **FR-2.7** | AI-assisted profile summarisation and semantic search, enabled only after the data model is stable | P2 |

The system must not infer billing, client relationships or personal attributes from unverified data, and must not rank candidates opaquely.

### 6.4 Module 1: Partner Portability Intelligence

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-4.1** | Recruiter-led scorecard capturing practice, sector exposure, matter experience, leadership role and business-development history | P1 |
| **FR-4.2** | Evidence label on every field: verified, candidate-reported, firm-reported or unverified | P1 |
| **FR-4.3** | Separate origination from billing contribution and institutional relationships | P1 |
| **FR-4.4** | Team, referral-network and platform-support dependency review | P1 |
| **FR-4.5** | Conflict and restriction flags (non-solicitation, notice, confidentiality) for follow-up | P1 |
| **FR-4.6** | Standard Partner Portability Assessment report with assumptions, risks, scenarios, confidence level and open questions | P1 |
| **FR-4.7** | No stored confidential client details beyond what is needed; staged disclosure for conflicts only | P0 |

Portability is presented as an estimate with uncertainty, never a guarantee.

### 6.5 Module 4: Partner Performance Dashboard

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-5.1** | Candidate brief template: overview, experience timeline, practice and sector view, representative matters | P2 |
| **FR-5.2** | Commercial indicators shown only when lawfully provided and verified, with verified and estimated figures visually distinct | P2 |
| **FR-5.3** | Mandate-fit comparison of candidates against the same criteria | P2 |
| **FR-5.4** | Risk and evidence-gap flags; interview and reference questions | P2 |
| **FR-5.5** | Partner Hiring Decision Pack export; decision notes and approval history | P2 |
| **FR-5.6** | Restricted access to compensation and client-related data | P2 |

No single opaque score. The dashboard informs, and does not replace, the hiring committee.

### 6.6 Module 5: Post-Placement Success Tracking

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-6.1** | Agree success expectations and milestones before the candidate joins | P2 |
| **FR-6.2** | Scheduled check-ins at 30, 90, 180 and 365 days with automatic reminders | P2 |
| **FR-6.3** | Candidate and firm feedback forms; onboarding and integration checklist | P2 |
| **FR-6.4** | Milestone and action tracking; retention and escalation flags | P2 |
| **FR-6.5** | Placement Success Report and cross-placement outcome analytics | P2 |

The system must not monitor private communications or collect unnecessary performance data.

### 6.7 Module 6: Legal Market Intelligence Dashboard

| ID | Requirement | Priority |
| --- | --- | --- |
| **FR-7.1** | Manually curated market map for one or two practice areas and one geography | P2 |
| **FR-7.2** | Every record shows source link, last-updated date and confidence label | P2 |
| **FR-7.3** | Filters by practice, sector, seniority, jurisdiction and geography; public lateral-movement and expansion signals | P2 |
| **FR-7.4** | Talent availability and search-difficulty indicators | P2 |
| **FR-7.5** | Anonymised compensation ranges only after legal review and only where data is sufficient and lawful | P2 |

No confidential candidate data is exposed, and no features may facilitate coordination between competing firms on future pay.

---

## 7. Mandatory Technology Stack

All new projects follow this standardised stack unless an exception is approved by the team.

| Layer | Technology | Use in this product |
| --- | --- | --- |
| **Frontend** | Next.js | Responsive, scalable web app: recruiter workspace, firm portal, candidate portal, dashboards |
| **Backend** | Node.js + Express.js | REST APIs and server-side business logic: auth, RBAC, consent engine, matching rules, workflows, reporting |
| **Database** | MongoDB | Primary data store for all application data |
| **Version control** | Git + GitHub | Pull requests, code review, protected main branch, CI |

### 7.1 Development guidelines for this project
1. Build responsive, reusable Next.js components with consistent coding standards.
2. Keep business logic in Express services; controllers stay thin.
3. Validate every request body and query with a schema validator (for example Zod or Joi) and use centralised error handling.
4. Authenticate every route, authorise by role and ownership, and never trust the client.
5. Use clean code practices and an organised monorepo or two-repo structure (see 8.3).
6. Discuss major architecture changes with the team before implementing them.

### 7.2 Notes on adapting the research report's suggestions to this stack
The research report suggested PostgreSQL with row-level security, Elasticsearch, and NestJS or Django as options. Those are replaced by the mandated stack:
- **Row-level security is replaced by server-enforced authorisation in Express middleware and a data-access layer** that always applies role, firm and ownership filters. No route may query a collection without these filters.
- **Search** uses MongoDB text and compound indexes in Stage 1; MongoDB Atlas Search or vector search may be considered in Stage 2 if the team approves it as part of the same stack.
- **Sensitive fields** (identity, current employer, client identifiers) use MongoDB field-level or application-level encryption.

---

## 8. System Architecture

### 8.1 Overview
Next.js client (recruiter, firm and candidate portals) calls an Express.js REST API over HTTPS. The API handles authentication, RBAC, validation, business services, background jobs and audit logging, and reads and writes MongoDB. Encrypted object storage holds documents such as NDAs and briefs; a background job runner (for example BullMQ or node-cron) handles reminders, exports and notifications.

### 8.2 Key components
- **Auth service:** JWT access tokens plus rotating refresh tokens in httpOnly, secure cookies; MFA for internal users; session revocation.
- **Authorisation layer:** role plus ownership plus consent-aware field projection, so an anonymised view never contains identity fields.
- **Disclosure engine:** controls the stages of identity reveal and records every decision.
- **Matching service:** rules-based scoring with a stored explanation for each match factor.
- **Assessment service:** evidence-labelled scorecards and report generation.
- **Audit service:** append-only writes of every sensitive read, write, export and disclosure.
- **Notification service:** email reminders for check-ins, consent expiry and pending approvals.

### 8.3 Suggested project structure
- `/client` (Next.js): `app/` routes, `components/` reusable UI, `lib/` API client and hooks, `types/`.
- `/server` (Express): `routes/`, `controllers/`, `services/`, `models/`, `middleware/` (auth, rbac, validate, error), `jobs/`, `utils/`, `config/`, `tests/`.
- Shared environment configuration, ESLint, Prettier and commit conventions across both.

---

## 9. Data Model (MongoDB Collections)

| Collection | Purpose and key fields |
| --- | --- |
| `users` | id, name, email, passwordHash, role, firmId (for firm users), mfa settings, status |
| `firms` | name, offices, practiceStrengths, cultureNotes, compensationApproach, hiringPreferences, nda status |
| `candidates` | referenceId (anonymous), anonymisedSummary, practiceAreas, sectors, jurisdictions, seniority, languages, mobility, confidentialityStatus, owner recruiter; identity block stored separately and encrypted |
| `candidateIdentities` | candidateId, name, current employer, contact details (encrypted; accessed only after consent) |
| `mandates` | firmId, practice, seniority, geography, sector, requirements, compensation range, status, stage history |
| `shortlists` | mandateId, candidateId, match reasons, gaps, recruiter review status, submission status |
| `consents` | candidateId, scope, grantedTo (firm or recruiter), stage, grantedAt, expiresAt, withdrawnAt |
| `ndas` | party, type, document reference, signed date, status |
| `disclosures` | candidateId, stage, requestedBy, approvedAt, fields released |
| `conflictRequests` | mandateId, candidateId, requested data scope, status, outcome, handler |
| `assessments` | candidateId, mandateId, evidence-labelled fields, scenarios, risks, confidence, report reference |
| `interviews` | mandateId, candidateId, stage, schedule, feedback, status |
| `offers` and `placements` | mandateId, candidateId, offer terms summary, status, join date, fee details |
| `checkins` | placementId, day (30/90/180/365), forms, milestones, issues, status |
| `marketRecords` | firm, practice, geography, signal, source URL, date, confidence |
| `auditLogs` | actor, action, entity, timestamp, ip, before/after summary (append-only) |

Guidelines: index frequently filtered fields (practice, sector, seniority, geography, status); use references rather than deeply nested documents for data with different access levels; apply TTL or retention policies where required.

---

## 10. Core API Surface (Express.js)

All routes are versioned under `/api/v1`, require authentication, and return a consistent error format.
- **Auth:** `POST /auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/mfa/verify`.
- **Users and roles:** CRUD `/users` (admin only).
- **Firms:** CRUD `/firms`.
- **Candidates:** CRUD `/candidates` plus `/candidates/:id/anonymised`, `/candidates/:id/consents`, `/candidates/:id/disclosures`.
- **Mandates:** CRUD `/mandates`, `/mandates/:id/shortlist`, `/mandates/:id/matches`.
- **Assessments:** `/assessments`, `/assessments/:id/report`.
- **Conflict requests, NDAs, interviews, placements, check-ins:** CRUD under respective resources.
- **Analytics:** `GET /analytics/pipeline`, `/analytics/outcomes`.
- **Audit:** `GET /audit` (admin and compliance only).

---

## 11. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| **Security** | HTTPS everywhere; encryption at rest and in transit; password hashing (bcrypt or argon2); helmet, CORS allow-list, rate limiting; protection against injection (including NoSQL injection via input sanitisation), XSS and CSRF; least-privilege access; secrets in environment or a secrets manager |
| **Privacy and compliance** | Compliance with India's Digital Personal Data Protection Act, 2023 (lawful basis, purpose limitation, consent, retention limits, data-subject rights); legal and data-protection review before launch |
| **Performance** | Typical API responses under 500 ms at expected load; paginated lists; indexed searches |
| **Availability and backup** | Automated daily MongoDB backups with tested restore; target 99.5% uptime in Stage 1 |
| **Auditability** | Every sensitive action is logged and tamper-resistant |
| **Usability** | Responsive on desktop, tablet and mobile; WCAG 2.1 AA aims; clear status and error messages |
| **Quality** | Unit and integration tests for services and APIs; CI on every pull request; code review required |
| **Maintainability** | Consistent linting and formatting; documented APIs (OpenAPI); reusable components |

---

## 12. Confidentiality, Ethics and Compliance Rules

- Anonymisation must be genuine: remove details that could indirectly identify a person; never promise anonymity is guaranteed in small markets.
- Do not ask for a candidate's client list before serious mutual interest; use staged disclosure, and collect only limited client and adverse-party data for conflict screening.
- Do not contact a candidate's clients, colleagues or current firm without explicit consent and lawful purpose.
- Do not promise that clients or revenue will follow a partner; do not advise breaching notice, confidentiality or non-solicitation obligations.
- Do not represent a candidate and multiple competing firms on the same mandate without informed consent and conflict management.
- The platform is a recruitment tool, not a law practice, and gives no legal advice.
- AI may summarise and organise; it must never invent billing, revenue, client or portability claims, contact candidates, expose identities or make hiring decisions.
- Keep human recruiters accountable for outreach, interpretation, presentation and final decisions.

---

## 13. Success Metrics

| Module | Metrics |
| --- | --- |
| **Platform** | Time to create a shortlist; recruiter review time; time to hire; active mandates; unauthorised-access incidents (target: zero) |
| **Discovery** | Candidate opt-in rate; share of disclosures with recorded consent (target: 100%); candidate trust rating |
| **Matching** | Share of shortlisted candidates rated relevant by practice heads; interview conversion; false-positive and missed-match rates |
| **Portability** | Share of assessments supported by evidence; preparation time; hiring-committee usefulness rating; expected versus realised practice development |
| **Dashboard** | Decision-pack preparation time; evidence completeness; evaluation consistency; offer-to-acceptance rate |
| **Post-placement** | Check-in completion rate; 6- and 12-month retention; milestones met; issues resolved |
| **Market intelligence** | Source freshness; share of records with traceable sources; research time saved; client usage |

Business targets from the research (to be validated through pilots): 3–5 pilot mandates and 1–3 placements in year one.

---

## 14. Roadmap

| Period | Milestone |
| --- | --- |
| **Weeks 1–2** | Finalise requirements, taxonomy, wireframes, repository setup, CI, environments |
| **Weeks 3–6** | Auth, RBAC, firms, candidates, mandates, audit log (Next.js, Express, MongoDB foundation) |
| **Weeks 7–10** | Consent, NDA tracking, anonymised profiles and staged disclosure, interview pipeline |
| **Weeks 11–12** | Basic analytics, security review, pilot readiness (Stage 1 MVP) |
| **Months 4–6** | Stage 2: taxonomy, rules-based matching, portability assessment template |
| **Months 7–9** | Stage 3: decision pack and comparison dashboard |
| **Months 10–12** | Stage 4: post-placement tracking; first market map |

---

## 15. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Confidentiality breach or data-security failure | Encryption, RBAC, audit logs, penetration testing, need-to-know disclosure |
| Candidate distrust | Consent-first design, NDAs, transparent controls, no public listing |
| Incorrect portability or billing claims | Evidence labels, estimates with confidence, no guarantees |
| Opaque or biased matching | Explainable rules, human review, override logging |
| Regulatory gaps (DPDP, professional conduct, competition law) | Legal review before launch; legal review before benchmarking |
| MongoDB access-control mistakes (no row-level security) | Central data-access layer, mandatory filters, automated authorisation tests |
| Scope creep across six modules | Stage gates; ship Stage 1 before others |
| Direct hiring after introduction | Introduction register and validity period |

---

## 16. Assumptions and Open Questions

### Assumptions
- The first release is internal and invite-only; no public registration.
- Hosting, email and storage providers will be chosen by the team, within the mandated stack.
- Pilot data comes from consented, verified professional sources.

### Open questions for the team
1. Candidate portal in Stage 1, or recruiter-entered data only?
2. Hosting choice (MongoDB Atlas and region) given data-residency expectations?
3. Field-level encryption approach for the identity data?
4. Which two practice verticals launch first (M&A/PE and banking/funds recommended in the research)?
5. Is any exception to the mandated stack needed (for example search or background jobs)? Any exception needs prior team approval.
6. Final product name: candidates in the research are Portalis Legal, LateralBridge and Meridian Legal Search.

---

## 17. Positioning Rules

- Do not claim that AI matching, confidential recruitment, market mapping or post-placement support are entirely new.
- Describe the six modules as proposed ways to improve consistency, transparency, confidentiality and measurable outcomes.
- Competitor capabilities, regulation, data availability and willingness to pay must be validated before uniqueness claims or launch.
- This PRD is a product-planning document, not legal advice.
