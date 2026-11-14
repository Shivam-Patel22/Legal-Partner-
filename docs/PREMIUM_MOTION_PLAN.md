# Premium Website Animation Upgrade — Implementation Plan
**Reference:** Zajno Studio (AI / Technology Motion Language)
**Platform:** Legal Partner Confidential Placement Platform
**Design System:** Google Stitch UI (Preserved: Newsreader Serif, Inter, Navy `#14213D`, Cool Grey `#F1F5F9`, Coral `#FF6B5B`, Emerald `#10B981`)

---

## 1. Architectural Principles
1. **Choreographed Masks over Raw Fades**:
   - Replace simple opacity fades with overflow-hidden masked slide-ups and line-by-line staggered typography reveals.
   - Use studio cubic-bezier easing: `[0.16, 1, 0.3, 1]` (silky acceleration, gradual settle).
2. **Intelligent Technology Ambiance**:
   - Subtle background SVG grid with animated data connection nodes (simulating London & New York encrypted legal placement vectors) at 15–20% opacity.
   - Breathing radial ambient light that drifts slowly without layout recalculation.
3. **Illustrative Product Visualizations**:
   - Enrich the 4 Core Pillars with lightweight, animated SVG/DOM conceptual micro-visualizers:
     - *Pillar 1 (Confidential Discovery)*: Encrypted profile token passing through 3-tier cryptographic shield.
     - *Pillar 2 (Portability)*: 3-branch evidence data paths converging into an audited partner dossier.
     - *Pillar 3 (Firm Matching)*: Mandate requirement vectors locking into candidate attributes with a synergy ring.
     - *Pillar 4 (Post-Placement)*: Progressing 30d &rarr; 90d &rarr; 180d &rarr; 365d retention milestone ribbon with animated pulse.
4. **Interactive Placement Workflow**:
   - Elevate the 6-stage legal placement sequence with an animated SVG connecting path, pulse indicators, and active-stage highlights on scroll.
5. **Zero Layout Shift & Accessibility**:
   - Strictly animate `transform` and `opacity`.
   - Implement `useReducedMotion()` support for full accessibility compliance.

---

## 2. Batched Implementation Roadmap

- **Batch 1: Hero Choreography & Technology Background Ambient**
  - Ambient SVG network background with slow pulsing data nodes.
  - Line-by-line masked typography reveal (`Confidential Legal Talent.` + `Intelligent Placement.`).
  - Staggered CTA buttons with directional arrow translate micro-interactions.
  - Live institutional teaser ticker with smooth glowing beacon.

- **Batch 2: Four Pillars Bento Grid with Interactive Micro-Visualizations**
  - Staggered scroll entrance.
  - Micro-visualizations inside each pillar card:
    - Triple-blind cryptographic token.
    - Portability audit tree.
    - Equity synergy index badge.
    - 365-day retention milestone track.
  - Card hover elevation and icon micro-springs.

- **Batch 3: Animated 6-Stage Placement Workflow & Timeline**
  - Transform Staged Disclosure into an illuminated conceptual workflow:
    `Mandate Creation` &rarr; `Candidate Discovery` &rarr; `Anonymised Evaluation` &rarr; `Consent & Disclosure` &rarr; `Interview` &rarr; `Placement`.
  - Responsive SVG connection lines that draw progressively on scroll.

- **Batch 4: Refined Micro-Interactions, Reduced Motion & Verification**
  - Micro-interactions on all links, buttons, and comparison table.
  - Reduced motion fallbacks.
  - Typecheck, ESLint, test suite validation, and live HTTP check.
