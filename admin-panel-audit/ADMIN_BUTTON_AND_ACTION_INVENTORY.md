# ADMIN_BUTTON_AND_ACTION_INVENTORY.md

`VERIFIED IN SOURCE CODE` (`client/app/admin/`).

| Module | Button / Action | Confirmation / Modal | Backend Endpoint |
| --- | --- | --- | --- |
| Header | Refresh Data | None | Re-fetches active tab + `/marketplace-admin/overview` |
| Header | Sign Out | None | `POST /auth/logout` |
| Approvals | Approve / Reject / Bulk Approve | `bulkConfirm` / `rejectTarget` modal | `PATCH /marketplace-admin/*`, `POST /admin/access-requests/:id/*` |
| Users | Create User | `createUserOpen` modal | `POST /admin/users` |
| Users | Reset Password | `resetPwdUser` modal | `POST /admin/users/:id/reset-password` |
| Users | Activate / Suspend / Revoke Sessions | Immediate / inline | `PATCH /admin/users/:id/status`, `POST /admin/users/:id/revoke-sessions` |
| Providers | Verify / Reject / Suspend / Subscription | Notes / Manage modal | `PATCH /marketplace-admin/providers/:id/verify`, `/provider-accounts/:id/*` |
| Consultants | Approve / Reject / Release Payout | Reason modal for reject | `PATCH /consultants/admin/applications/:id/status`, `POST /consultants/admin/bookings/:id/payout` |
| Pricing | Create / Edit / Delete Plan | Delete confirmation | `POST/PATCH/DELETE /cms-admin/pricing-plans` |
| Inquiries | Mark In Review / Resolve / Archive | None | `PATCH /cms-admin/enquiries/:id` |
| Roles | Save Role Permissions (`SUPER_ADMIN`) | None | `PUT /admin/roles/:role` |
| Logs | Verify Integrity | None | `POST /admin/audit-logs/verify` |
| CMS | Save Draft / Publish / Archive | None | `PUT /cms-admin/pages/:key`, `PATCH /cms-admin/*` |
| Compliance | Approve / Lock Rule 36 Gate, Review Workshop | None | `PATCH /engagements/regulatory-approvals/:key`, `PATCH /workshops/:id/admin-review` |
| Settings | Save Draft / Publish Website Settings | JSON validation | `PUT /cms-admin/pages/settings`, `PUT /admin/settings` |
