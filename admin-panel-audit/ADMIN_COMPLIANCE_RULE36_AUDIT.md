# ADMIN_COMPLIANCE_RULE36_AUDIT.md

`VERIFIED IN SOURCE CODE` (`client/components/admin/AdminComplianceAndGovernancePanel.tsx`) & `VERIFIED IN BACKEND` (`server/src/routes/requirements.routes.ts`, `engagements.routes.ts`, `businessCompliance.routes.ts`, `workshops.routes.ts`).

- **What Rule 36 Means:** Bar Council of India (BCI) Rule 36 prohibits advocates/law firms from open competitive bidding and solicitation.
- **Enforced Gates (`RegulatoryApprovalModel`):** Managed via `GET /engagements/regulatory-approvals` and `PATCH /engagements/regulatory-approvals/:featureKey`.
- **Business Compliance Rules:** `GET/POST/PATCH /business-compliance/admin/rules` + reminder sweep `POST /business-compliance/cron/send-reminders`.
- **Workshops, Consultations & Collaboration Monitoring:** `GET /workshops/admin/list`, `PATCH /workshops/:id/admin-review`, `GET /consultations/admin/monitoring`, `GET /collaboration/admin/overview`.
