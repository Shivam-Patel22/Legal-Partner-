# rules.md — Engineering Rules

Project: Confidential Legal Lateral Placement Platform

Applies to: every team member, every pull request.

## 1. Mandatory Tech Stack (Locked)

| Layer | Technology |
| --- | --- |
| Frontend | Next.js |
| Backend | Node.js + Express.js |
| Database | MongoDB |
| Version control | Git + GitHub |

- This stack is **compulsory** for all new projects and relevant ongoing projects.
- Do **not** introduce another framework, database or backend runtime (no NestJS, Django, FastAPI, PostgreSQL, Elasticsearch, etc.).
- Any exception requires **prior team discussion and approval**. Raise it before writing code.
- Major architecture changes must be discussed with the team first.
- Libraries that run inside this stack (validation, testing, UI, queues) are allowed if they do not replace any layer above and are reviewed in the PR.

## 2. Project Structure

```
/client   Next.js app
/server   Express.js API
```

- Keep the structure defined in `architecture.md`. Do not create parallel folders for the same purpose.
- One responsibility per file. Name files and folders consistently (see section 3).

## 3. Code Style and Clean Code

- Use ESLint and Prettier; the repo config is the single source of truth. CI fails on lint errors.
- Prefer TypeScript on the client and server. If the team uses JavaScript, use JSDoc types on shared functions.
- Naming: `camelCase` variables and functions, `PascalCase` components and classes, `kebab-case` file names for routes and utilities, `UPPER_SNAKE_CASE` constants.
- Functions stay small and do one thing. No dead code, no commented-out code, no unexplained magic numbers.
- Comments explain *why*, not *what*.
- No `console.log` in committed code; use the shared logger.

## 4. Frontend Rules (Next.js)

1. Build responsive layouts that work on mobile, tablet and desktop.
2. Build **reusable components**. If a UI pattern appears twice, extract it into `components/`.
3. Keep data fetching in `lib/api` and hooks; components stay presentational where possible.
4. Use server components by default; use client components only where interactivity requires it.
5. Never put secrets in client code. Only `NEXT_PUBLIC_` variables are exposed to the browser.
6. Handle loading, empty and error states for every screen.
7. Validate forms on the client for usability, but never rely on it for security.
8. Follow accessibility basics: labels, keyboard navigation, sufficient contrast.
9. Never display identity fields in an anonymised view; the API decides what is returned, the UI only renders it.

## 5. Backend Rules (Node.js + Express.js)

1. Layering: **routes → controllers → services → models**. Controllers stay thin; business logic lives in services.
2. All routes are versioned under `/api/v1`.
3. **Validate every input** (body, params, query) with a schema validator before it reaches a service.
4. Use one centralised error-handling middleware and one consistent error response format.
5. Use `async/await` with a wrapper so errors never go unhandled.
6. Never trust the client for role, ownership or consent. Derive them from the authenticated session on the server.
7. Use environment variables for configuration; never hard-code secrets, URLs or keys.
8. Add rate limiting, `helmet` and a CORS allow-list.
9. Long-running work (reminders, exports, notifications) goes to background jobs, not request handlers.
10. **Role Scoping vs Permissions**: Authorization checks must always verify the authenticated user's actual role (`req.user.role`). Active role scope (`req.activeRole` / `X-Active-Role`) is strictly a presentation lens and must NEVER elevate, grant, or alter write/execution permissions.

## 6. Database Rules (MongoDB)

1. MongoDB is the **only** primary data store.
2. Define a schema for every collection (for example with Mongoose) with types, required fields and validation.
3. Index every frequently filtered or sorted field; review indexes when adding queries.
4. MongoDB has no row-level security. **Every query must go through the data-access layer**, which applies role, firm and ownership filters. Direct collection access from controllers is forbidden.
5. Store identity data (name, employer, contact) separately from anonymised candidate data, and encrypt it.
6. Sanitise all query inputs to prevent NoSQL injection (reject objects where strings are expected, strip `$` operators).
7. Use references for data with different access levels; do not embed it in one document.
8. Apply retention rules and TTL indexes where required.
9. Use migrations or seed scripts for schema or data changes; never edit production data by hand.

## 7. Security Rules

1. Authentication on every route except explicit public ones (login, password reset).
2. Authorisation on every route: role **and** ownership **and** consent state.
3. Hash passwords with bcrypt or argon2. Never log passwords, tokens or personal data.
4. MFA is required for all internal users.
5. Use short-lived access tokens, rotating refresh tokens, httpOnly secure cookies and logout revocation.
6. Encrypt data in transit (HTTPS) and at rest; protect backups.
7. Protect against XSS, CSRF, injection and mass assignment (whitelist fields explicitly).
8. Every sensitive read, write, export and disclosure creates an **audit log** entry.
9. Least privilege: users, services and database accounts get only the access they need.
10. Dependencies are audited (`npm audit`) and kept up to date.
11. Secrets live in environment variables or a secrets manager and never in Git.

## 8. Confidentiality and Product Rules

These come from the PRD and are enforced in code and review.

1. No public partner marketplace in Release 1.
2. Anonymised profiles must not contain direct identifiers, current employer or distinctive client details.
3. Identity disclosure is staged and needs **explicit candidate consent** each time; record consent, access and withdrawal.
4. Never request or store confidential client details beyond what conflict screening needs.
5. Every assessment field carries an evidence label: `verified`, `candidate-reported`, `firm-reported` or `unverified`.
6. Portability is an **estimate with a confidence level**, never a guarantee. No opaque single score.
7. AI features may summarise and organise only. They must never invent billing, client or portability claims, contact candidates, expose identities or make hiring decisions.
8. A recruiter must approve any shortlist before a candidate is contacted or submitted.
9. The platform gives no legal advice; the hiring firm's legal team does final conflict clearance.
10. Legal and data-protection review is required before launch and before any compensation benchmarking feature.

## 9. Git and GitHub Workflow

- **Automated Git Operations Policy**: NEVER execute git add, git commit, git push, git merge, or create a pull request automatically. Never publish or synchronize code changes to GitHub without explicit user authorization. Make code changes locally and wait for the user's approval before performing any Git operation that modifies the repository history or remote repository.
- `main` is protected. No direct pushes.
- Branch names: `feature/<short-name>`, `fix/<short-name>`, `chore/<short-name>`.
- Commit messages: Conventional Commits (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- Every change goes through a pull request with at least **one reviewer** approval.
- PRs stay small and focused, link the requirement ID (for example `FR-3.4`) and describe how it was tested.
- CI must pass (lint, tests, build) before merge.
- Never commit `.env` files, keys, dumps or real candidate data.

## 10. Testing

- Unit tests for services, integration tests for API routes, component tests for key UI.
- Mandatory automated tests for: authentication, RBAC, ownership filters, consent and disclosure rules, and anonymised-view field exclusion.
- A bug fix includes a test that would have caught it.
- Use synthetic data only in dev and test environments.

## 11. Error Handling and Logging

- Return consistent errors: `{ success: false, error: { code, message, details? } }`.
- Never leak stack traces or internals to clients.
- Use structured logs with request IDs; never log personal or confidential data.

## 12. Definition of Done

A task is done only when:

- [ ] It meets the requirement and acceptance criteria in the PRD.
- [ ] Inputs are validated, errors handled, and authorisation enforced.
- [ ] Sensitive actions are audit-logged.
- [ ] Tests are written and passing; lint passes.
- [ ] No new technology outside the mandated stack was introduced.
- [ ] Docs (`architecture.md`, API docs) are updated if behaviour or structure changed.
- [ ] A teammate has reviewed and approved the PR.

## 13. Asking for Changes

If you hit a technical difficulty or have an architecture suggestion, **discuss it with the team before making major changes**. Record approved exceptions in a short decision note in `/docs/decisions/`.
