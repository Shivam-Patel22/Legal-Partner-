# ADMIN_BUSINESS_WORKFLOW_DIAGRAMS.md

`VERIFIED IN BACKEND` (`server/src/routes/marketplaceAdmin.routes.ts`, `bookings.routes.ts`, `admin.routes.ts`).

```mermaid
flowchart LR
  P[Provider Submits Company Verification] -->|SUBMITTED| R[Admin Reviews in Approvals/Providers]
  R -->|VERIFIED| V[Publicly Visible in /companies & /services]
  R -->|REJECTED / SUSPENDED| H[Hidden from Public Directory + Notification Sent]
```

```mermaid
flowchart LR
  C[Customer Books Service] -->|PENDING| P[Provider Reviews / Sends Quotation]
  P -->|QUOTATION_SENT| C2[Customer Accepts / Declines]
  C2 -->|ACCEPTED -> IN_PROGRESS| I[Invoice & Milestones]
  I -->|COMPLETED| D[Paid / Closed]
```
