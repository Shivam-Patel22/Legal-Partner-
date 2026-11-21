# architecture.md — System Architecture

Project: Confidential Legal Lateral Placement Platform
Companion documents: PRD, `rules.md`

## 1. Locked Technology Stack

| Layer | Technology | Role |
| --- | --- | --- |
| Frontend | **Next.js** | Recruiter workspace, firm portal, candidate portal, dashboards |
| Backend | **Node.js + Express.js** | REST API, business logic, auth, RBAC, consent, workflows |
| Database | **MongoDB** | Primary data store |
| Version control | **Git + GitHub** | Collaboration, review, CI |

The stack is fixed. Anything below (libraries, hosting, queues) must work **inside** these three layers and must not replace any of them. Changes need prior team approval (see `rules.md`).

## 2. High-Level Architecture

```
 Browser (recruiter / firm user / candidate)
        │  HTTPS
        ▼
 ┌────────────────────────────┐
 │  Next.js (client)          │  UI, routing, forms, dashboards
 └─────────────┬──────────────┘
               │  REST /api/v1 (JSON, httpOnly cookies)
               ▼
 ┌────────────────────────────────────────────────────┐
 │  Express.js API (Node.js)                          │
 │  middleware: helmet · cors · rate-limit · auth ·   │
 │  rbac · validate · audit · error                   │
 │  routes → controllers → services → data-access     │
 └───────┬──────────────────┬─────────────────┬───────┘
         │                  │                 │
         ▼                  ▼                 ▼
   MongoDB            Object storage     Background jobs
 (all app data)    (NDAs, briefs, PDFs)  (reminders, exports)
```

Background jobs run inside the Node.js backend (for example BullMQ or node-cron). If a queue needs a broker, the team approves it as a supporting component, never as a replacement for MongoDB.

## 3. Repository Structure

```
/
├─ client/                     # Next.js
│  ├─ app/                     # routes (recruiter, firm, candidate, auth)
│  ├─ components/              # reusable UI (ui/, forms/, tables/, dashboard/)
│  ├─ lib/                     # api client, hooks, utils, constants
│  ├─ types/
│  └─ public/
├─ server/                     # Express.js
│  ├─ src/
│  │  ├─ config/               # env, db connection, constants
│  │  ├─ routes/               # route definitions (versioned)
│  │  ├─ controllers/          # thin request handlers
│  │  ├─ services/             # business logic
│  │  ├─ data-access/          # the ONLY layer that queries MongoDB
│  │  ├─ models/               # schemas
│  │  ├─ middleware/           # auth, rbac, validate, audit, error
│  │  ├─ validators/           # request schemas
│  │  ├─ jobs/                 # background jobs
│  │  └─ utils/
│  └─ tests/
├─ docs/                       # PRD, architecture, decisions/
└─ .github/workflows/          # CI
```

## 4. Request Flow

1. Next.js sends a request to `/api/v1/...` with the session cookie.
2. Express runs security middleware (helmet, CORS, rate limit).
3. `auth` verifies the session; `rbac` checks role and route permission.
4. `validate` checks body, params and query against a schema.
5. Controller calls a service.
6. Service applies business and consent rules and calls the data-access layer.
7. Data-access layer **always injects role, firm and ownership filters** and field projections.
8. `audit` middleware or service writes an append-only log entry for sensitive actions.
9. Response returns in the standard format; errors go through the central error handler.

## 5. Authentication and Authorisation

- **Authentication:** email and password (bcrypt or argon2), MFA for internal users, short-lived JWT access token, rotating refresh token, both in httpOnly secure cookies, server-side revocation.
- **Authorisation:** three checks on every protected request: role, ownership or firm scope, and consent state.
- **Roles:** Platform Admin, Recruiter, Research Analyst, Account Manager, Firm User, Candidate, Compliance Officer (permissions defined in the PRD).
- **MongoDB note:** MongoDB has no row-level security, so isolation is enforced in the data-access layer and verified by automated tests.

## 6. Confidential Disclosure Design

Candidate confidentiality is the core design constraint.

| Stage | What is visible | Who can see | Gate |
| --- | --- | --- | --- |
| 0. Anonymised | Reference ID, anonymised summary, practice, sector, seniority, region | Recruiters, authorised firm users | Candidate visibility settings |
| 1. Expanded profile | Fuller professional profile (still no direct identifiers unless approved) | Approved firm | Candidate consent recorded |
| 2. Identity | Name, current employer, contact | Named recipients only | Explicit candidate approval per disclosure |
| 3. Conflict data | Limited client and adverse-party list for screening | Firm's authorised legal team | Serious mutual interest and recorded consent |

- Identity data lives in a **separate collection** and is encrypted (field-level or application-level encryption).
- The anonymised response is built by an allow-list projection, so identity fields cannot leak by accident.
- Every release is written to `disclosures` and `auditLogs`.

## 7. Data Architecture (MongoDB)

### 7.1 Collections

| Collection | Purpose |
| --- | --- |
| users | Accounts, roles, MFA settings |
| firms | Law-firm profiles and hiring preferences |
| candidates | Anonymised profile and professional attributes |
| candidateIdentities | Encrypted identity and contact data |
| mandates | Hiring briefs and status history |
| shortlists | Matched candidates, reasons, gaps, review status |
| consents / ndas / disclosures | Consent register, NDA status, disclosure decisions |
| conflictRequests | Staged conflict-check requests and outcomes |
| assessments | Evidence-labelled partner assessments |
| interviews / offers / placements | Pipeline and outcomes |
| checkins | 30, 90, 180 and 365-day reviews |
| marketRecords | Sourced market intelligence |
| auditLogs | Append-only action history |

### 7.2 Relationships (by reference)

```
firms 1─* mandates 1─* shortlists *─1 candidates 1─1 candidateIdentities
candidates 1─* consents / disclosures / assessments
mandates 1─* interviews 1─* offers 1─1 placements 1─* checkins
```

### 7.3 Data guidelines

- Reference rather than embed data that has different access levels.
- Index: practice, sector, seniority, geography, status, mandateId, candidateId, firmId.
- Text search uses MongoDB text and compound indexes in Stage 1. Atlas Search or vector search may be proposed later **only as part of MongoDB** and with team approval.
- `auditLogs` is append-only; enforce with restricted database permissions.
- Apply retention and TTL policies per the data-protection review.

## 8. Module Mapping

| Module | Backend service | Main collections | Frontend area |
| --- | --- | --- | --- |
| Core CRM and pipeline | firmService, candidateService, mandateService, interviewService | firms, candidates, mandates, interviews | Recruiter workspace |
| Confidential Discovery | disclosureService, consentService | consents, disclosures, candidateIdentities | Candidate and recruiter views |
| Law Firm Matching | matchingService | shortlists | Mandate shortlist view |
| Portability Intelligence | assessmentService | assessments | Assessment forms and reports |
| Performance Dashboard | decisionPackService | assessments, shortlists | Firm comparison dashboard |
| Post-Placement Tracking | checkinService | placements, checkins | Account manager dashboard |
| Market Intelligence | marketService | marketRecords | Market map dashboard |

## 9. Matching Design (Stage 2)

- Rules-based: weighted criteria (practice, sector, seniority, geography, language, jurisdiction, stated mobility).
- Each match stores **reasons, gaps and missing data**, the data source and any human override.
- Output is a ranked, explainable shortlist; a recruiter must approve it before any contact.
- AI-assisted summarisation and semantic search come later, only on structured data and never making decisions.

## 10. Background Jobs

| Job | Trigger |
| --- | --- |
| Check-in reminders (30/90/180/365 days) | Scheduled |
| Consent and NDA expiry alerts | Scheduled |
| Pending approval notifications | Event |
| PDF and report exports | On demand |
| Data-retention cleanup | Scheduled |

## 11. Security Architecture

- HTTPS everywhere; encryption at rest; encrypted backups.
- Helmet, CORS allow-list, rate limiting, request size limits.
- Schema validation on every input; NoSQL-injection sanitisation; explicit field whitelisting.
- Secrets in environment variables or a secrets manager.
- Audit logging of sensitive reads, writes, exports and disclosures.
- Least-privilege database users; separate credentials per environment.
- Regular dependency audits and a penetration test before pilot launch.

## 12. Environments and Deployment

| Environment | Purpose |
| --- | --- |
| Local | Development with synthetic data only |
| Staging | Integration testing and demos |
| Production | Live; restricted access |

- GitHub Actions CI: install, lint, test, build on every pull request.
- Deploy `client` and `server` as separate deployable units; MongoDB hosted (for example Atlas), with region chosen after the data-residency review.
- Environment variables per environment; no shared secrets.
- Automated daily backups with a tested restore.

## 13. Observability

- Structured JSON logs with request IDs; no personal or confidential data in logs.
- Health endpoint `/api/v1/health`.
- Error tracking and basic metrics (latency, error rate, job failures).

## 14. Non-Functional Targets

| Area | Target |
| --- | --- |
| Performance | Typical API response under 500 ms; paginated lists |
| Availability | 99.5% in Stage 1 |
| Security | Zero unauthorised-access incidents |
| Accessibility | WCAG 2.1 AA aims |
| Quality | Tests on auth, RBAC, consent and anonymisation; CI gate on every PR |

## 15. Staged Delivery

| Stage | Architecture focus |
| --- | --- |
| 1. Foundation | Auth, RBAC, data-access layer, firms, candidates, mandates, consent, audit, interviews, basic analytics |
| 2. Search and evaluation | Taxonomy, rules-based matching, anonymous discovery, assessment template |
| 3. Hiring decisions | Comparison dashboard and decision packs |
| 4. Outcomes and intelligence | Check-in tracking, market intelligence |

## 16. Architecture Decision Process

- Major architecture changes are **discussed with the team before implementation**.
- Record each approved decision in `/docs/decisions/NNN-title.md` with context, decision and consequences.
- The tech stack in section 1 may only change through an approved exception.

## 17. Role-Specific Workspace Dashboards (Role Homes)

Every platform role receives a tailored workspace home view built to match that role's responsibilities and strictly enforced server-side scoping. The feature is controlled by `FEATURE_ROLE_HOMES` (server) and `NEXT_PUBLIC_FEATURE_ROLE_HOMES` (client), default ON. When disabled, the platform gracefully reverts to the legacy dashboard.

### Role to Home to Endpoint to Data Sources

| Role | Home Component | Backend Builder | Endpoint | Primary Data Sources & Enforced Scoping |
| --- | --- | --- | --- | --- |
| `PLATFORM_ADMIN` / `SUPER_ADMIN` | `AdminHome.tsx` | `buildAdminDashboard` (`admin.ts`) | `GET /api/v1/workspace/dashboard` | `UserModel`, `FirmModel`, `MandateModel`, `AuditLogModel` (HMAC-SHA256 Merkle integrity validation) |
| `RECRUITER` | `RoleDashboard.tsx` | Native recruiter branch in `workspace.routes.ts` | `GET /api/v1/workspace/dashboard` | Personal pipeline stages, assigned candidates, recruiter tasks |
| `SENIOR_CONSULTANT` | `RoleDashboard.tsx` | Native senior consultant branch in `workspace.routes.ts` | `GET /api/v1/workspace/dashboard` | Team workload balance, mandate progression, review & approval center |
| `CONSULTANT` | `RoleDashboard.tsx` | Native consultant branch in `workspace.routes.ts` | `GET /api/v1/workspace/dashboard` | Daily tasks, candidate assessments, coordination activities |
| `RESEARCH_ANALYST` | `ResearchAnalystHome.tsx` | `buildResearchAnalystDashboard` (`researchAnalyst.ts`) | `GET /api/v1/workspace/dashboard` | `FirmModel`, `CandidateModel` (anonymised macro distribution, practice taxonomy, data quality flags) |
| `ACCOUNT_MANAGER` | `AccountManagerHome.tsx` | `buildAccountManagerDashboard` (`accountManager.ts`) | `GET /api/v1/workspace/dashboard` | `FirmModel`, `MandateModel`, `OutcomeCheckpointModel`, `WorkspaceStateModel` |
| `FIRM_USER` | `FirmUserHome.tsx` | `buildFirmUserDashboard` (`firmUser.ts`) | `GET /api/v1/workspace/dashboard` | Strictly scoped to `user.firmId`; queries `MandateModel` for own firm, anonymised `CandidateModel` shortlists (no PII), and firm-specific `ConflictCheckModel` |
| `CANDIDATE` | `CandidateHome.tsx` | `buildCandidateDashboard` (`candidate.ts`) | `GET /api/v1/workspace/dashboard` | Strictly scoped to candidate's own record via `user.candidateId` or `user.candidateRef`; `ConsentRecordModel`, `WorkspaceStateModel` (no firm pipeline or platform metrics) |
| `COMPLIANCE_OFFICER` | `ComplianceHome.tsx` | `buildComplianceDashboard` (`compliance.ts`) | `GET /api/v1/workspace/dashboard` | `ConsentRecordModel`, `ConflictCheckModel`, `ClearanceTimelineModel`, `AuditLogModel` |

### Key Scoping & Security Invariants
- **Firm Isolation:** `FIRM_USER` queries are strictly bounded to `user.firmId`. Mandates, interviews, shortlists, and conflict checks from other firms are strictly omitted.
- **Candidate Isolation:** `CANDIDATE` queries only resolve the authenticated user's own profile and consent ledger. When absent or unlinked, an empty state is returned instead of unauthorized candidate documents.
- **Admin Preview Mode & Active Role Scope (`X-Active-Role` / `?viewAs=ROLE`):**
  - Architecture cleanly decouples `actualRole` (immutable server-verified session role, `req.user.role`) from `activeRole` (view lens scope, `req.activeRole`).
  - Active role scope only alters presentation/dashboard projection (`req.activeRole`); authorization and permission guards (`requireRole`, write operations, exports) strictly evaluate `actualRole`.
  - Non-administrators cannot switch scope (`activeRole` is forced to `actualRole`).
  - Scope switching is sent via the `X-Active-Role` HTTP header (or `viewAs` query param) and confirmed via `X-Effective-Role` response header.
  - Scope changes by admins are audited via `POST /api/v1/auth/active-role` recording `ROLE_SCOPE_SWITCHED` events.
  - Previews of personal roles (`FIRM_USER`, `CANDIDATE`) for admins return platform-aggregate, non-personal data with `preview: true`.
- **SRA Regulatory Notice:** All compliance and conflict panels carry the mandatory disclaimer: *"Indicative only. Final conflict clearance and legal review rest with the hiring firm's authorised legal team."*
- **Database Availability (503):** When MongoDB connection is down (`readyState !== 1`) and `FEATURE_ROLE_HOMES` is enabled, `/workspace/dashboard` returns HTTP 503 (`SERVICE_UNAVAILABLE`) with retry capabilities instead of synthetic fixtures.

