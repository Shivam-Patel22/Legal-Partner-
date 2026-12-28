# ADMIN_TABLE_AND_FILTER_INVENTORY.md

`VERIFIED IN SOURCE CODE` (`client/app/admin/`).

| Module | Search | Filters | Pagination / Sorting |
| --- | --- | --- | --- |
| Users & Clients | `userSearch` (name, email) | `userRoleFilter` (`ALL`, roles) | `page`, `limit` (`admin.routes.ts`); sorted `createdAt: -1` |
| Service Providers | Search | `providerStatusFilter` (`ALL`, `SUBMITTED`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED`, `SUSPENDED`) | Sorted `updatedAt: -1` |
| Categories | `catSearch` | `catStatusFilter` (`ALL`, `APPROVED`, `PENDING`, `REJECTED`) | Sorted `createdAt: -1, order: 1` |
| Services | `svcSearch` | `svcStatusFilter` (`ALL`, `ACTIVE`, `PENDING_APPROVAL`, `REJECTED`, `DRAFT`, `ARCHIVED`) | Sorted `updatedAt: -1` |
| Service Requests | Search | `reqStatusFilter` (`ALL`, booking statuses) | Limit 100, sorted `createdAt: -1` |
| Contact Inquiries | `searchQuery` | `statusFilter` (`ALL`, `NEW`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`) | `PAGE_SIZE = 10` client-side |
| Invoices | Search | Status | Limit 200, sorted `createdAt: -1` |
| Activity Logs | Search | Actor, action, resource | Sorted `timestamp: -1` |
