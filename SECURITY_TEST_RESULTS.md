# Legal Partner — Security Test Results

**Date:** 2026-12-19

## Automated Checks Executed

| Check | Scope | Result | Notes |
| --- | --- | --- | --- |
| `npm audit fix --omit=dev` (without `--force`) | `server/` | Completed | Confirmed `mongoose@9.13.6` and `zod@4.6.7` are breaking major upgrades; no blind `--force` applied. |
| `npm audit --omit=dev --audit-level=low` | `client/` | 2 advisories reported | `next@14.2.35` (critical) & nested `postcss` (high); staged major upgrade pending. |
| `npm run build` (`tsc`) | `server/` | **PASS** (exit 0) | Clean TypeScript compilation after restoring workspace devDependencies. |
| `npm run lint` (`next lint`) | `client/` | **PASS** (exit 0) | 0 errors; pre-existing `<img>` / hook warnings only. |
| `npm run build` (`next build`) | `client/` | **PASS** (exit 0) | `26/26` static pages compiled cleanly. |

## Manual / Dynamic Tests Not Executed in This Environment
- Live cross-role IDOR/BOLA requests against running MongoDB (`Customer A` vs `Customer B`, `Provider A` vs `Provider B`, `Admin` vs `Super Admin`).
- Revoked-JWT replay test against live server after `POST /api/v1/auth/logout`.
- Live header verification of `client/next.config.mjs` after production deployment to `https://www.mylegalteam.cv/`.
- OWASP ZAP / dynamic penetration testing and Atlas backup restoration drills.
