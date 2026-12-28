# WEBSITE_REGRESSION_REPORT.md

**Audit Date:** 2026-12-28

## 1. Git Integrity Check (`git status --short`)
- **Website (`client/`):** 0 modified files, 0 untracked files.
- **Backend (`server/`):** 0 modified files, 0 untracked files.
- **Root Config (`package.json`, `package-lock.json`):** 0 modified files.
- **Existing `mobile/`:** 0 modified files.
- **New Additions Only:** `mobile-app/` and the migration/QA documentation files at the repository root.

## 2. Website & Backend Baseline Checks (Observed)
| Check | Command | Result | Notes |
| --- | --- | --- | --- |
| Website Lint | `npm --workspace=client run lint` | **PASS** (0 errors) | Existing `no-img-element` / `exhaustive-deps` warnings only |
| Backend Tests | `npm --workspace=server run test` | **239 / 244 passed** (50 / 54 files) | 5 pre-existing failures (`admin.test.ts`, `roleHomes.test.ts`, `simplifiedBookingFlow.test.ts`, `workspace.test.ts`) unrelated to mobile |
