# ADMIN_UI_AND_ANIMATION_AUDIT.md

`VERIFIED IN SOURCE CODE` (`client/app/admin/page.tsx`, `client/styles/tokens.css`, `client/components/reactbits/`).

- **Color Palette:** Warm cream `#F7F4EF` background, `#EFEBE5` secondary surface, `#FFFFFF` cards, `#080808` primary ink, `#438E91` muted teal accent, `#DCD8D1` borders, plus dark mode (`#0B1220` / `#19283B`).
- **Typography:** `Inter` (`--font-lp-sans`), tabular numerals for KPI counts and INR amounts.
- **Animations (`client/components/reactbits/`):** `CountUp` for numeric KPI cards and `AnimatedList` for recent registrations/requests.
- **Responsive Layout:** Desktop sidebar (`lg:w-64`) collapsing into a mobile hamburger drawer (`mobileNavOpen`).
