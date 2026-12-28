# ADMIN_DATABASE_SCHEMA_AND_RELATIONSHIPS.md

`VERIFIED IN BACKEND` (`server/src/models/`).

## Core Relationships
- `UserModel` (`1`) -> (`*`) `CompanyModel` (`ownerId`), `CompanyMembershipModel` (`userId`), `BookingModel` (`customerId`), `NotificationModel` (`userId`).
- `CompanyModel` (`1`) -> (`*`) `ServiceListingModel` (`companyId`), `BookingModel` (`companyId`), `InvoiceModel` (`companyId`).
- `ServiceCategoryModel` (`1`) -> (`*`) `ServiceSubcategoryModel`, `ServiceListingModel` (`categoryId`).
- `BookingModel` (`1`) -> (`*`) `QuotationModel` (`bookingId`), (`1`) `InvoiceModel` (`bookingId`), (`1`) `ConversationModel` (`bookingId`).
- `InvoiceModel` (`1`) -> (`*`) `PaymentModel` (`invoiceId`).
- `UserModel` / `CompanyModel` -> `UserSubscriptionModel`, `SubscriptionPaymentModel`.
- `AuditLogModel` (append-only, hash-chained) records administrative mutations across all modules.
