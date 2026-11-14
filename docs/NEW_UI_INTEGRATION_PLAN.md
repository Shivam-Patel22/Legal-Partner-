# Google Stitch "New Ui" Integration Plan

**Date:** 2026-11-14  
**Project:** Confidential Legal Partner & Associate Lateral Placement Platform  
**Target:** Seamless visual integration of the Google Stitch "New Ui" design system while preserving 100% of existing application functionality, APIs, authentication, and database models.

---

## 1. Design Mapping Overview

| Stitch Prototype Element | Target Next.js File | Core Changes to Apply | Reused Logic & APIs |
|---|---|---|---|
| **Institutional Gateway (`new_ui/code.html`)** | `client/app/page.tsx` | - Replace page markup with exact Stitch gateway layout: Encrypted Trust Clearance Bar, Hero with Restricted badge, 4 Trust Metrics, 4 Pillars Bento Grid, Editorial Candidate Spotlight (`£18.4M` book), Staged Disclosure & Conflict Workflow, Comparison Matrix, and Restricted Clearance Gateway Callout.<br>- Apply palette tokens: `#F8FAFC` base, `#14213D` navy, `#E2E8F0` borders, `#64748B` slate, `#FF6B5B` coral.<br>- Link "Access Workspace" button to Next.js route `/workspace` with existing auth check. | Next.js `useRouter`, `Link`, auth token validation in `localStorage`. |
| **Authentication Screen** | `client/app/auth/login/page.tsx` | - Refine visual wrapper to use `#F8FAFC` canvas, crisp white container with `#E2E8F0` border, deep navy headers, and clean 4px rounded action buttons.<br>- Maintain the 1-click test selector for all 7 platform roles. | Existing `/api/v1/auth/login` endpoint, cookie session handler, and redirect query parameter. |
| **Application Shell & Sidebar (`stitch_ui/code.html`)** | `client/app/workspace/page.tsx` | - Upgrade sidebar to 72-unit width (`w-72`), white surface (`#FFFFFF`), `border-r border-[#E2E8F0]`, Partner Search Suite v4.2 chip, partitioned navigation sections (*Primary Operations*, *Governance & Pipeline*, *Intelligence & Security*), and TLS session indicator.<br>- Upgrade header to `left-72` fixed bar with global search, ISO 27001 badge, live role selector, notification bell with unread badge, and user session profile. | Role scoping rules (`ROLE_DEFINITIONS`), live active role switcher, user session persistence via `/api/v1/auth/me`. |
| **Overview Dashboard (`stitch_ui/code.html`)** | `client/app/workspace/page.tsx` (view: `overview`) | - Top Command & Action Bar (`Institutional Governance / ID: EX-DASH-9042`, Q3 2024 active filter, `Export SRA Audit Pack`, `Log Lateral Conflict Check`, `New Confidential Mandate`).<br>- 7-column Institutional Metrics Ribbon (24 Mandates, 88 Anonymized Candidates, 19 Shortlists, 7 Interviews, 5 Pending Consents, 3 Conflict Checks, 14 Placed).<br>- Editorial Dossier Banner Highlight (`#F4EDE0` with Newsreader quote and SRA seal).<br>- Asymmetric 12-column layout (65% left / 35% right).<br>- Left: Active Partner Mandates Table (6 rows) + 6-stage Progression Model + Capacity mini bar chart.<br>- Right: Sensitive Clearances (Consent & SRA Intercept) + Partner Interviews schedule + Immutable Audit Log feed. | Existing mandate data, candidate records, status tracking, interview records. |
| **Candidate Discovery Table** | `client/app/workspace/page.tsx` (view: `candidates`) | - Adopt Stitch high-density table styling: 44px rows, subtle `#F8FAFC` alternating hover states, right-aligned tabular book metrics (`£/₹`), 5-tier evidence badges (`verified`, `candidate-reported`, etc.), and 100% blind screening indicators. | Anonymised candidate data fixtures, practice filters, search query state. |
| **Candidate Brief & Dossier** | `client/app/workspace/page.tsx` (view: `candidate-profile`) | - Integrate Warm Desk Cream (`#F4EDE0`) dossier card with Newsreader quote, published matters list ($50M–$350M), and the partitioned Stage 2 identity disclosure lock. | Stage 2 consent request/revoke toggle, deliberation notes recorder, candidate ID switcher. |
| **Mandates & Search Briefs** | `client/app/workspace/page.tsx` (view: `mandates`) | - Styled with Stitch status chips (`AmLaw 25 UK/US`, `Magic Circle`, book requirements, priority tags). | Retained mandate fixtures, matching candidate count. |
| **Shortlists & Explainable Matching** | `client/app/workspace/page.tsx` (view: `matching`) | - Multi-vector transparent scoring table (Practice 30%, Sector 20%, PQE 15%, Location 15%, Portability 20%), transition gap notes, and the Recruiter Approval Button (FR-2.5). | Recruiter approval state, weighted score calculations. |
| **Interview Pipeline** | `client/app/workspace/page.tsx` (view: `interviews`) | - Card feed with modality (Dinner at The Ned, Encrypted Zoom, Breakfast at Clifford Chance) and NDA verification badges. | Scheduling pipeline records, interviewer notes. |
| **Consent & NDA Governance** | `client/app/workspace/page.tsx` (view: `consent-nda`) | - Sensitive clearances action cards with "Review & Authorize" and "Defer" buttons, tracking bilateral NDAs under DPDP Act 2023. | DPDP Act compliance register, candidate authorization state. |
| **Conflict Checks & Ethical Walls** | `client/app/workspace/page.tsx` (view: `conflicts`) | - SRA Clearance Intercept cards, adversary conflict alerts, and ethical wall audit memo triggers. | Adverse party screening list, conflict status flags. |
| **10-Dimension Portability Model** | `client/app/workspace/page.tsx` (view: `portability`) | - 10 dimensions with 5-tier evidence badges and Conservative/Expected/Optimistic scenario multiplier. | Real-time realization calculation, scenario state. |
| **Market Analytics** | `client/app/workspace/page.tsx` (view: `analytics`) | - Lateral placement timeline breakdown (64-day average) and 365-day partner retention tracking (96.2%). | Analytics fixtures and progress bars. |
| **Secure Messaging** | `client/app/workspace/page.tsx` (view: `messages`) | - AES-256 encrypted confidential channel between recruiter and hiring committee. | Interactive chat message state, new message dispatcher. |
| **Immutable Audit Logs** | `client/app/workspace/page.tsx` (view: `audit-logs`) | - Cryptographic Merkle tree timeline with SHA-256 hashes, timestamps, and ISO 27001 compliance references. | Immutable audit log event records. |
| **Design Tokens & Global CSS** | `client/tailwind.config.ts` & `client/app/globals.css` | - Ensure `#F8FAFC` base background, `#14213D` deep navy, `#E2E8F0` border grey, and `#F4EDE0` cream tokens are cleanly defined and mapped.<br>- Custom scrollbar and font configuration. | Standard Tailwind configuration, zero package changes. |

---

## 2. Batch Implementation Phases

### Batch 1: Design Tokens & Base Configuration
- Files: `client/tailwind.config.ts`, `client/app/globals.css`.
- Update base canvas to `#F8FAFC` (cool technical floor), ensure crisp border `#E2E8F0`, deep navy `#14213D`, slate `#64748B`, and coral `#FF6B5B`.
- Verify zero build warnings.

### Batch 2: Institutional Gateway (`client/app/page.tsx`)
- Implement the complete Stitch homepage prototype from `new_ui/code.html`.
- Preserve working Next.js routing: "Access Workspace" button correctly routes to `/workspace` (with auth redirect to `/auth/login` if unauthenticated).
- Ensure all icons render cleanly via scalable, lightweight inline SVGs.

### Batch 3: Authentication Screen (`client/app/auth/login/page.tsx`)
- Re-style login container to match `#F8FAFC` canvas and `#E2E8F0` border styling.
- Keep the 1-click test selector for all 7 platform roles.
- Ensure successful login transitions smoothly into `/workspace`.

### Batch 4: Application Shell & Overview Dashboard (`client/app/workspace/page.tsx`)
- Implement the fixed white sidebar (`w-72`), top navigation bar (`left-72`), command bar, 7-column metric ribbon, editorial dossier banner, and 12-column split-pane layout (65% mandates / progression; 35% clearances / interviews / audit).
- Integrate all 13 existing sub-views within the unified shell, styled strictly with Stitch tokens.
- Preserve the live role switcher dropdown supporting all 7 platform roles.

### Batch 5: Regression Testing & Acceptance
- TypeScript compilation: `npx tsc -p client/tsconfig.json --noEmit`.
- ESLint: `npm run lint`.
- Backend tests: `npm --workspace=server run test`.
- Web request verification: Verify HTTP 200 and CSS 200 on `/`, `/auth/login`, and `/workspace`.

---

## 3. Strict Prohibitions & Safeguards

1. **No Backend or Database Changes:** The Express backend (`server/src/`), MongoDB schemas, and test suites are untouched.
2. **No Dependency Injections:** No external UI libraries (MUI, Radix, Lucide, FontAwesome) are introduced. Icons are self-contained SVGs.
3. **No Unauthenticated Leaks:** Candidate anonymity and Stage 2 consent gates remain strictly enforced.
4. **Git Identity Policy:** No auto-commit or push. Await user review and approval.
