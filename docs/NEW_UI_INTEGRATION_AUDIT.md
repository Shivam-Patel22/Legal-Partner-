# Google Stitch "New Ui" Integration Audit

**Date:** 2026-11-14  
**Auditor:** Senior Next.js Frontend Engineer & Software Architect  
**Project:** Confidential Legal Partner & Associate Lateral Placement Platform  
**Methodology:** Ponytail (Minimalism, Strict Component Reuse, Zero Regressions)

---

## 1. Executive Summary & File Location

A search across the repository discovered the uploaded Google Stitch artifact files in the root workspace:

- **Primary Upload:** `D:\PROJECTS\Legal_Partner\new_ui.zip` (Extracted to `D:\PROJECTS\Legal_Partner\new_ui\`)
  - **Timestamp:** 2026-11-14 17:22:20 IST
  - **Size:** 543,052 bytes
  - **Contents:**
    1. `new_ui/code.html` (28,786 bytes) — Production HTML/CSS prototype of the **Institutional Gateway & Homepage**.
    2. `new_ui/DESIGN.md` (11,655 bytes) — Complete executive legal design system specification, design tokens, typography rules, component constraints, and color palette.
    3. `new_ui/screen.png` (562,463 bytes, 1920×1536) — Rendered high-fidelity screenshot of the Institutional Gateway.
- **Companion Stitch Upload:** `D:\PROJECTS\Legal_Partner\stitch_legal_partner_placement_platform.zip` (Extracted to `D:\PROJECTS\Legal_Partner\stitch_ui\`)
  - **Timestamp:** 2026-11-14 16:43:44 IST
  - **Size:** 919,204 bytes
  - **Contents:**
    1. `stitch_ui/code.html` (51,171 bytes) — Production HTML/CSS prototype of the **Enterprise Lateral Placement Dashboard & Application Shell**.
    2. `stitch_ui/DESIGN.md` (11,655 bytes) — Shared design system tokens.
    3. `stitch_ui/screen.png` (938,933 bytes, 1920×2452) — Rendered high-fidelity screenshot of the full 12-column split-pane workspace dashboard.

---

## 2. Design System Tokens & Visual Language ("New Ui")

The design system is named **"Executive Legal Partner"** and synthesizes high-density modern software productivity with the discretion and prestige of top AmLaw 50 / Magic Circle corporate legal practices.

### Color Palette Architecture
| Token Name | Hex Code | Semantic Role in Application |
|---|---|---|
| **Primary Navy** | `#14213D` | Primary brand anchor, primary action buttons, active navigational selection, executive seals |
| **Deep Dark Primary** | `#000A24` | Primary hover state, high-contrast dark accents |
| **Secondary Slate** | `#64748B` | Supporting metadata, table column headers, breadcrumbs, secondary borders |
| **Body Charcoal Ink** | `#334155` / `#0F172A` | Primary readable typographic ink for high optical contrast |
| **Base Canvas** | `#F8FAFC` | Main application background (cool technical floor preventing fatigue) |
| **Primary White Surface** | `#FFFFFF` | Card containers, active tables, modals, flyouts |
| **Cool Grey Tint** | `#F1F5F9` | Section fills, bento cards, table hover rows, trust bar backgrounds |
| **Structural Border Grey** | `#E2E8F0` / `#CBD5E1` | Crisp 1px structural dividing lines |
| **Warm Desk Cream** | `#F4EDE0` | High-value dossier banners, executive partner spotlights, offer previews |
| **Tertiary Coral Accent** | `#FF6B5B` | "Restricted" clearance badges, critical alert indicators, revocation/withdrawn actions |
| **Verified Green** | `#10B981` / `#065F46` | Cleared conflict seals, audited portable book status, ISO 27001 enforcement |
| **Restrained Amber** | `#F4A261` / `#92400E` | Pending Stage-2 candidate consent, in-review background verifications |

### Typography & Fonts
- **Headings & Editorial Statements:** `Newsreader` (Weights: 400, 500, 600, Italic) — Reserved for hero titles, dossier quotes, and institutional certificates.
- **Operational Interface & Data:** `Inter` (Weights: 400, 500, 600, 700) with `tnum` (tabular numerals) enabled for financial books of business (`£/₹ Cr/M`), billing realization percentages, and PQE metrics.
- **Micro Labels & Codes:** Monospace font for reference tags (e.g. `REF-7718`, `LP-MUM-MA-001`), timestamped audit hashes, and cryptographic signatures.

### Shapes, Density & Elevation
- **Border Radius:** Restrained 4px (`rounded`, `0.25rem`) for buttons and badges; 8px (`rounded-lg`, `0.5rem`) for cards and table modules. Zero consumer-grade pill geometry.
- **Elevation:** Flat, architectural depth relying on 1px crisp borders (`#E2E8F0` / `#CBD5E1`) and subtle low-dispersion box shadows (`0 4px 20px -2px rgba(15, 23, 42, 0.05)`).
- **Density:** 4px baseline grid (`0.25rem`), compact row heights (44px compact, 56px detailed), 36px inputs, maximizing above-the-fold legal data density.

---

## 3. Screen Identification & Route Mapping

| Google Stitch Screen | Prototype Source File | Existing Application Route | Integration Target & Preservation Plan |
|---|---|---|---|
| **Institutional Gateway / Homepage** | `new_ui/code.html` | `/` (`client/app/page.tsx`) | Replace existing landing page structure with exact Stitch layout: Trust bar, Hero with restricted action, 4 Trust Metrics, Bento grid (4 Pillars), Editorial Spotlight (`£18.4M` case brief), Staged Disclosure workflow, Comparison matrix, and Clearance Gateway. Connect "Access Workspace" button to router auth guard. |
| **Authentication & Clearance** | Inferred from Gateway + Session | `/auth/login` (`client/app/auth/login/page.tsx`) | Retain existing 7-role test authentication presets while upgrading visual container to match `#F8FAFC` base, `#14213D` navy card headers, and `#E2E8F0` borders. |
| **Executive Placement Dashboard** | `stitch_ui/code.html` | `/workspace` (`client/app/workspace/page.tsx`) &rarr; `overview` | Implement the 12-column asymmetric split layout (65% left: Active Mandates Table + 6-Stage Progression Model + Pipeline Capacity Chart; 35% right: Sensitive Clearances + Partner Interviews + Immutable Audit feed). |
| **Candidate Discovery & Search** | `stitch_ui/code.html` | `/workspace` &rarr; `candidates` | Align Candidate table with Stitch tabular styles: anonymised ref IDs, verified book badges, 100% blind screening indicators. |
| **Candidate Brief & Dossier** | `new_ui/DESIGN.md` | `/workspace` &rarr; `candidate-profile` | Embed Warm Desk Cream (`#F4EDE0`) dossier card with Newsreader quote, published matters list, and partitioned Stage 2 identity disclosure lock. |
| **Mandates & Search Briefs** | `stitch_ui/code.html` | `/workspace` &rarr; `mandates` | Active partner briefs styled with Stitch status chips (`AmLaw 25 UK/US`, `Magic Circle`, book requirements). |
| **Shortlists & Explainable Matching** | `stitch_ui/code.html` | `/workspace` &rarr; `matching` | Multi-vector transparent scoring table with gap notes and the existing Recruiter Approval Button (FR-2.5). |
| **Lateral Interview Pipeline** | `stitch_ui/code.html` (col-span-4) | `/workspace` &rarr; `interviews` | Card feed with meeting modality (Dinner at The Ned, Encrypted Zoom, Breakfast at Clifford Chance) and NDA verification badges. |
| **Consent & NDA Governance** | `stitch_ui/code.html` | `/workspace` &rarr; `consent-nda` | Sensitive clearances action cards with "Review & Authorize" and "Defer" buttons, tracking bilateral NDAs under DPDP Act 2023. |
| **Conflict Checks & Ethical Walls** | `stitch_ui/code.html` (col-span-4) | `/workspace` &rarr; `conflicts` | SRA Clearance Intercept cards, adversary conflict alerts (e.g. Kirkland & Ellis / SFO litigation), and ethical wall audit memo triggers. |
| **10-Dimension Portability Model** | `new_ui/DESIGN.md` | `/workspace` &rarr; `portability` | 10 dimensions with 5-tier evidence badges and Conservative/Expected/Optimistic scenario multiplier. |
| **Market Analytics** | `stitch_ui/code.html` | `/workspace` &rarr; `analytics` | Macro time-to-hire metrics (64-day average) and 365-day partner retention tracking (96.2%). |
| **Secure Messaging** | `stitch_ui/code.html` | `/workspace` &rarr; `messages` | AES-256 encrypted confidential channel between recruiter and hiring committee. |
| **Immutable Audit Logs** | `stitch_ui/code.html` (col-span-4) | `/workspace` &rarr; `audit-logs` | Cryptographic Merkle tree timeline with SHA-256 hashes, timestamps, and ISO 27001 compliance references. |

---

## 4. Components & Reusability Assessment

### Stitch Elements to Adapt into React / Next.js
1. **Material Symbols Outlined**: Stitch uses Google Material Symbols web font. To ensure zero runtime flickers and self-contained Next.js bundle isolation, we will render clean inline SVGs matching every icon (`verified_user`, `lock`, `visibility_off`, `balance`, `query_stats`, `hub`, `monitoring`, `gavel`, `account_balance`, `shield_person`, `fingerprint`).
2. **Fixed Navigation Sidebar (w-72)**: Monogram logo, Partner Search Suite v4.2 chip, partitioned navigation categories (*Primary Operations*, *Governance & Pipeline*, *Intelligence & Security*), and TLS session indicator.
3. **Fixed Top Header (left-72)**: Global search input, ISO 27001 encrypted status badge, active role indicator, notification counter with unread alert dot, and user avatar.
4. **Institutional Metrics Ribbon (7 columns)**: Responsive grid displaying Retained Mandates, Active Review Candidates, Advanced Stage, Fortnight Interviews, Pending Consents, Conflict Checks, and YTD Placements.
5. **Dossier Banner Highlight (`#F4EDE0`)**: Editorial serif highlight panel with Newsreader quote and SRA compliance seal.
6. **Mandate Stage Progression Model**: 6-step visual track (01 Sourcing &rarr; 02 Staged NDA &rarr; 03 Portability Audit &rarr; 04 Formal Conflict &rarr; 05 Board Vote &rarr; 06 Offer Signed).

### Existing Application Functionality to Preserve (Non-Negotiable)
- **Session & Auth Guard**: Next.js App Router client session check via `/api/v1/auth/me` with cookie persistence and fallback to `localStorage`.
- **7-Role RBAC Navigation**: Platform Admin, Recruiter, Research Analyst, Account Manager, Firm User, Candidate, Compliance Officer. Sidebar modules dynamically toggle based on role permissions.
- **Live Role Switcher**: Retained inside the top header so evaluators can preview all 7 role perspectives instantly.
- **Stage 2 Disclosure Consent Toggle**: Candidate consent state transitions with audit logging.
- **Recruiter Approval Mechanism (FR-2.5)**: Interactive approve/defer toggle on shortlists.
- **Audit Logging API**: Real-time event capture and ISO 27001 verification.
- **Zero Broken Routes & No 404s**: `/`, `/auth/login`, and `/workspace` remain 100% active.

---

## 5. Technology Stack Verification

| Rule | Status | Note |
|---|---|---|
| Next.js App Router | **PRESERVED** | Running on port 3000, App Router inside `client/app/` |
| Express.js API | **PRESERVED** | Running on port 5000, routes in `server/src/routes/` |
| MongoDB + Mongoose | **PRESERVED** | Existing models and connection unchanged |
| TypeScript Strict Mode | **ENFORCED** | `tsc -p client/tsconfig.json --noEmit` verified |
| ESLint Rules | **ENFORCED** | Zero warnings, zero errors |
| No Foreign Frameworks | **CONFIRMED** | No Django, Flask, FastAPI, NestJS, Postgres, Firebase |
| No New Dependencies | **CONFIRMED** | Native Tailwind CSS, standard React hooks, zero bloat |

---

## 6. Audit Conclusion & Next Actions

The Google Stitch design package `New Ui` (`new_ui.zip` and `stitch_legal_partner_placement_platform.zip`) has been fully inspected, decoded, and mapped to the existing codebase. 

No application code was altered during this audit step. The next step is documenting the phased integration plan in `docs/NEW_UI_INTEGRATION_PLAN.md`.
