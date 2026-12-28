# ADMIN_SUBMENU_AND_SCREEN_INVENTORY.md

`VERIFIED IN SOURCE CODE` (`client/app/admin/page.tsx` & `client/app/admin/components/*`).

- **Main Route:** `/admin` (client-side `tab` state across 17 `AdminTab` values) + `/admin/login`.
- **Approvals Sub-Tabs:** `providers`, `categories`, `services`, `rejected`, plus `AccessRequestsSection`.
- **Users Sub-Views:** `directory`, `access-requests`.
- **CMS Sub-Sections (`AdminCmsSection.tsx`):** Pages (`home`, `about`, `contact`, `footer`), Media Library, Catalogue, Blog, Careers, Applications, Partners, Testimonials, Reviews, FAQs, Legal (`privacy`, `terms`).
- **Compliance Sub-Sections (`AdminComplianceAndGovernancePanel.tsx`):** BCI Rule 36 Regulatory Gates, Business Compliance Rules, Workshops Review, Consultations Monitoring, Collaboration Overview.
- **Modals:** `InvoiceDetailModal`, `RejectReasonModal`, `BulkApprovalConfirmModal`, `CreateUserModal`, `ResetPasswordModal`, `InquiryDetailModal`.
