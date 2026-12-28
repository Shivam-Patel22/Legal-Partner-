# My Legal Team — Website Admin Audit vs Mobile Source Comparison

**Comparison inputs**
- `ADMIN_SUBMENU_AND_SCREEN_INVENTORY.zip` (18 Markdown audit documents)
- `MyLegalTeam-Mobile-Source.zip` (90 files)

**Scope and evidence**
- Compared the mobile source tree, all 17 `app/admin` screen routes, shared API client/endpoints, authentication context, navigation, and tests against the supplied website admin audit.
- The audit package states that its admin features were verified in website source code and backend code, but the authenticated production admin UI and screenshots were inaccessible.
- The mobile source ZIP excludes `.env`/production credentials. Therefore, the actual API URL used by the installed build cannot be confirmed from this archive.
- No app was executed, no live API calls were made, and no website or production records were modified. This is a static source comparison, not a runtime certification.

## 1. Executive finding

The mobile project has a screen/route for each of the 17 top-level admin modules and the dashboard contains 17 directly accessible module cards. This is a useful foundation.

However, the presence of 17 route files does **not** mean that the 17 modules have website-level feature parity. Most mobile screens are basic list views with a small subset of the website's operations. Several website submodules and administrative workflows are not implemented in the mobile source.

**No module can be certified as complete feature parity from this source review.** The Dashboard is the closest, but still omits some website dashboard controls/data sections. Service Providers and Consultants, although previously ticked in the manual tracker, are also only partially implemented.

## 2. Main comparison at a glance

| # | Website module | Mobile route exists | Current mobile implementation | Parity assessment |
|---|---|---|---|---|
| 1 | Dashboard | `app/admin/index.tsx` | Live overview query, 12 KPI cards, financial summary, quick actions, recent lists, search and all 17 module cards | Partial; closest to parity |
| 2 | Approvals | `app/admin/approvals.tsx` | Access/provider/category/service tabs; approve/reject actions | Partial; missing rejected tab, bulk actions, detail/reason workflows |
| 3 | Users & Clients | `app/admin/users.tsx` | User list, client-only filter, text search, activate/deactivate, revoke sessions | Partial; missing access-request view, create user, reset password, details, full role/status filters and pagination |
| 4 | Service Providers | `app/admin/providers.tsx` | Provider list and verify/reject actions | Partial; missing provider account management, status/subscription actions, detailed record/document review |
| 5 | Consultants | `app/admin/consultants.tsx` | Application list and approve/reject actions | Partial; missing consultant bookings and payout workflow |
| 6 | Service Management | `app/admin/services.tsx` | Services/categories/jobs tabs and approve/reject or publish status calls | Partial; missing full editing/CRUD, details, filters/search and job category management |
| 7 | Pricing Management | `app/admin/pricing.tsx` | List/create/delete pricing plans | Partial; create form is simplified, no edit flow or complete pricing-plan fields |
| 8 | Service Requests | `app/admin/requests.tsx` | Booking list, client-side text search, opens generic booking detail route | Partial; no admin-specific detail/action workflow, server-side filters or pagination |
| 9 | Contact Inquiries | `app/admin/inquiries.tsx` | List inquiries and mark reviewed/resolve | Partial with a status-contract mismatch |
| 10 | Invoices & Payments | `app/admin/invoices.tsx` | Invoice/transaction list, summary and Razorpay configuration status | Partial/read-only; no invoice detail, PDF, search/filter, pagination or payment operations |
| 11 | Roles & Permissions | `app/admin/roles.tsx` | Loads role matrix; Super Admin can toggle permissions | Partial; permission list is truncated to first 20 and updates immediately without a save/confirm workflow |
| 12 | Reports & Analytics | `app/admin/reports.tsx` | Loads analytics and reports; generate daily report | Partial/minimal; analytics is rendered as truncated JSON, no dashboard charts, filters or report actions |
| 13 | Activity Logs | `app/admin/logs.tsx` | Loads logs, local text search, verifies audit-chain integrity | Partial; first 50 only, no full filters, pagination, detail or export |
| 14 | Content & CMS | `app/admin/cms.tsx` | Blog, FAQ and review tabs with publish/hide/draft actions | Major gap; most website CMS areas and all full content editing workflows are missing |
| 15 | Compliance & Rule 36 | `app/admin/compliance.tsx` | Regulatory gates and workshop list; approve/lock gate | Major gap; business rules, consultation monitoring, collaboration overview and workshop review action missing |
| 16 | Notifications | `app/admin/notifications.tsx` | Notification list, mark read and mark all read | Partial; delete and preferences are not implemented |
| 17 | Settings | `app/admin/settings.tsx` | Generic key/value settings list and save form | Major gap; website settings editor missing and role access conflicts with backend permissions |

## 3. Dashboard comparison

### Present in mobile source
- My Legal Team logo asset at top left.
- Notification, refresh and admin profile controls.
- Platform Admin role badge.
- Compact `Marketplace Admin Overview` heading and subtitle.
- Header is inside the dashboard `ScrollView`, so it is not implemented as a sticky header.
- Live query to `GET /marketplace-admin/overview`.
- 12 KPI cards.
- Invoice/payment summary.
- Review Providers/Categories/Services quick actions.
- Recent registrations, bookings and activities.
- Searchable grid with all 17 module routes.
- Two-column phone layout and four-column tablet layout.

### Gaps compared with the website audit
The website dashboard audit also lists a global admin search, export toolbar, theme toggle and sign-out. These are not present in the mobile dashboard header. The website overview has recent registrations, providers, categories, bookings and activities; the mobile dashboard only renders recent registrations, bookings and activities. `recentProviders` and `recentCategories` are not rendered.

The mobile screen displays 12 KPI cards, while the backend interface type includes fields such as `verifiedProviders` and `pendingServiceApprovals` that are not separately shown as KPI cards. `pendingServiceApprovals` is used in the Approvals badge and quick action count. Several KPI displays use `value ?? 0`, so an omitted/missing API field can appear as a real zero; distinguish unavailable data from an actual zero.

**Important:** The 17 mobile cards are implemented and directly accessible in the source. The manual 2/17 checklist therefore does not accurately represent route/card existence. It may still correctly reflect that only two modules were manually accepted, but neither of those two has full feature parity in this source comparison.

## 4. Detailed module gaps

### 2. Approvals
Website audit documents provider, category, service and rejected tabs, plus Access Requests and bulk approval/rejection flows.

Mobile:
- Tabs: `access`, `providers`, `categories`, `services`.
- List cards show a name/title and status.
- Approve and Reject buttons call existing APIs.
- A single remarks input is provided.

Missing:
- Rejected applications tab/list.
- Bulk approval and bulk confirmation modal.
- Dedicated rejection-reason modal.
- Access request detail screen.
- Full application/provider/category/service detail review.
- Document preview/review.
- Status-specific filters and search.
- Complete action history.

### 3. Users & Clients
Website audit documents directory and access-request subviews, create-user modal, reset-password modal, user status management and session revocation.

Mobile:
- Fetches `/admin/users`.
- Client-side search by name/email/role.
- Filter is only `ALL` or `CUSTOMER`.
- Activate/deactivate and revoke sessions actions.

Missing:
- Access Requests subview.
- Create User form/modal.
- Reset Password form/modal (endpoint constant exists but is not called by this screen).
- User details/profile screen.
- Full role filter and status filter.
- Server-side pagination.
- Full user edit flow.
- Related activity/booking/financial details.

### 4. Service Providers
Mobile uses `/marketplace-admin/providers` and supports verify/reject.

Missing relative to audit:
- Provider Accounts list/create.
- Provider account status update.
- Subscription management.
- Suspend/reactivate workflow.
- Provider detail and document review screens.
- Search/status filters and record history.

The mobile endpoint constants already define provider-account list/status/subscription endpoints, but the admin Providers screen does not call them.

### 5. Consultants
Mobile fetches consultant applications and supports approve/reject.

Missing:
- Consultant bookings list.
- Consultant booking detail.
- Release payout action.
- Payout status/history.
- Rejection reason form/modal (current code sends a hard-coded rejection reason).
- Detail/profile review.

The audit's consultant booking and payout endpoints are defined in mobile `endpoints.ts` but unused by the admin Consultants screen.

### 6. Service Management
Mobile includes Services, Categories and Jobs tabs and approve/reject or publish status calls.

Missing:
- Complete service detail screen.
- Create/edit/archive/delete operations where the website supports them.
- Complete category management and category detail.
- Job category management.
- Search and status filters.
- Sorting and pagination.
- Full validation and field-level forms.
- Rejection reason/detail modal.

### 7. Pricing Management
Mobile supports listing plans, a minimal create form (`name`, `price`, `interval` fixed to `month`) and delete with confirmation.

Website audit lists a much richer pricing form:
- name
- description
- monthlyPrice
- yearlyPrice
- monthlyPeriod
- yearlyPeriod
- billingOptions
- featuresText
- enabledFeatures
- maxActiveJobs
- ctaLabel
- ctaHref
- highlighted
- isEnabled
- displayOrder

Missing:
- Edit plan workflow.
- Full form fields and validation.
- Pricing catalog.
- Monthly/yearly/billing-option logic.
- Feature entitlements.
- Highlight/display-order controls.
- Pricing history if available in the website.

### 8. Service Requests
Mobile fetches bookings and filters the returned list locally by reference/service/status. Tapping a request opens the shared `/bookings/[id]` route.

That generic booking detail screen is built around customer/provider actions, not an admin-specific booking review workflow. It determines `isProvider` only by checking whether the current role is `PROVIDER`; other roles receive the non-provider quotation accept/decline and Cancel Booking UI. This is not an appropriate Platform Admin-specific detail/action interface and needs a dedicated admin booking details view.

Missing:
- Admin booking detail view.
- Status filtering.
- Server-side pagination.
- Complete milestone and event timeline.
- Admin-specific permitted status changes.
- Related invoice, quotation, messages and documents review.
- Audit/history display.

### 9. Contact Inquiries — confirmed status mismatch
Website audit lists inquiry statuses:
`NEW`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`.

Mobile sends:
- `REVIEWED` from the “Mark Reviewed” button.
- `RESOLVED` from “Resolve”.

`REVIEWED` does not appear in the audited status list. The mobile button should map to the actual website-supported `IN_PROGRESS` state, subject to confirmation from the backend validator.

Missing:
- Archive action.
- Inquiry detail modal/screen.
- Search and filters.
- Pagination.
- Assignment/internal notes if available.

### 10. Invoices & Payments
Mobile can load:
- Admin invoice list.
- Admin transactions.
- Razorpay status.
- Invoice summary when returned by the API.

The displayed invoices and transactions are static `FeatureCard` entries, not interactive invoice/transaction detail flows.

Missing:
- Invoice detail modal/screen.
- Transaction detail.
- PDF viewing/download.
- Search and status/date filters.
- Pagination.
- Refund workflows if present in website.
- Reconciliation and full financial record review.

The mobile source should preserve the backend's financial calculations; it should not invent or recalculate financial totals.

### 11. Roles & Permissions
Mobile:
- Loads role matrix and available permissions.
- Shows edit UI only for `SUPER_ADMIN`.
- Platform Admin sees a read-only matrix, which aligns with the supplied permission audit.

Gap:
- Available permissions are limited with `.slice(0, 20)`, so permissions beyond the first 20 cannot be managed.
- Each permission toggle sends a PUT immediately.
- No staged edit/save workflow or confirmation.
- No explicit action-level permission descriptions or full role detail.

Do not relax the backend's `requireSuperAdmin` rule.

### 12. Reports & Analytics
Mobile:
- Loads analytics overview.
- Loads moderation/platform reports.
- Can generate a daily report.

Major gaps:
- Overview data is rendered as `JSON.stringify(...).slice(0, 600)` instead of meaningful cards/charts/tables.
- No date range filters.
- No export controls.
- No detailed report screen.
- No report review/update actions.
- Missing feedback/incident workflows documented in the website audit.

### 13. Activity Logs
Mobile:
- Loads audit logs.
- Local text search across action, user email and resource.
- Displays at most the first 50 records.
- Calls audit chain verification endpoint.

Missing:
- Server-side filtering by actor, action and resource.
- Pagination or load-more.
- Detailed log record view.
- Date range filter.
- Export if supported by the website.
- Full integrity verification result details.

### 14. Content & CMS
Mobile CMS currently has only three tabs:
- Blog
- FAQs
- Reviews

It has publish/unpublish or hide status actions.

Website audit lists these additional CMS sections:
- Pages: home, about, contact, footer.
- Media Library.
- Catalogue.
- Careers.
- Applications.
- Partners.
- Testimonials.
- Reviews.
- FAQs.
- Legal: privacy and terms.
- Blog.

Missing:
- Website page content editor.
- Media library browsing/upload/management.
- Catalogue management.
- Careers and applications.
- Partners.
- Testimonials.
- Privacy and Terms editor.
- Blog create/edit/detail editor.
- FAQ create/edit editor.
- Draft save and preview workflows.
- Archive functionality.
- SEO/content metadata fields.

### 15. Compliance & Rule 36
Mobile currently displays:
- Regulatory approval gates.
- Workshop list.

It supports gate Approve/Lock actions.

Website audit lists five areas:
- BCI Rule 36 Regulatory Gates.
- Business Compliance Rules.
- Workshops Review.
- Consultations Monitoring.
- Collaboration Overview.

Missing:
- Business Compliance Rules list/create/edit.
- Rule detail and evidence.
- Workshop review action (`WORKSHOP_ADMIN_REVIEW` constant exists but is not used).
- Consultations monitoring.
- Collaboration overview.
- Review history and compliance reports.

### 16. Notifications
Mobile:
- List notifications.
- Mark one as read.
- Mark all as read.

Missing:
- Delete notification.
- Notification preferences.
- Notification category/status filters.
- Delivery status and history if present.
- Template management if present in actual website.

`MP_ADMIN_NOTIFICATION_DELETE` and `MP_ADMIN_NOTIFICATION_PREFS` exist in `endpoints.ts` but are unused by this screen.

### 17. Settings — permission and functionality gap
Mobile currently:
- Calls `GET /admin/settings`.
- Displays settings as key/value text.
- Provides a generic key/value PUT form.

Website audit describes:
- Website settings editor through `PUT /cms-admin/pages/settings`.
- System settings through `GET/PUT /admin/settings`, protected by `requireSuperAdmin`.

The mobile route guard permits both `PLATFORM_ADMIN` and `SUPER_ADMIN` to enter the Admin route group, and the Settings screen calls `GET /admin/settings` and displays the Save Setting control without a role-specific guard. The supplied audit describes `GET/PUT /admin/settings` as `requireSuperAdmin`. A Platform Admin can therefore enter a screen whose read and write API calls may be rejected with 403. The UI needs a separate Super Admin-only system-settings route/guard, while the Website Settings editor should use the existing CMS settings endpoint.

Missing:
- Website settings editor fields: siteTitle, siteDescription, SEO title/description, logo URL, contact email/phone, social links and feature flags.
- Separate Website Settings vs protected System Settings screens.
- Explicit Super Admin-only UI for system settings.
- JSON/field validation and audit-friendly confirmation.

Do not weaken backend permissions to make the mobile button work.

## 5. Endpoint integration gap

The mobile `services/api/endpoints.ts` already defines many endpoints, but several are not called by the admin screens.

Notable defined-but-unused admin endpoint constants include:
- `MP_ADMIN_PROVIDER_ACCOUNTS`
- `MP_ADMIN_PROVIDER_ACCOUNT_STATUS`
- `MP_ADMIN_PROVIDER_ACCOUNT_SUB`
- `MP_ADMIN_REPORT_BY_ID`
- `MP_ADMIN_NOTIFICATION_DELETE`
- `MP_ADMIN_NOTIFICATION_PREFS`
- `ADMIN_USER_RESET_PASSWORD`
- `CONSULTANTS_ADMIN_BOOKINGS`
- `CONSULTANTS_ADMIN_PAYOUT`
- `CMS_ADMIN_PAGE`
- `CMS_ADMIN_LEGAL`
- `PLATFORM_ANALYTICS_INCIDENTS`
- `BUSINESS_COMPLIANCE_RULES`
- `BUSINESS_COMPLIANCE_RULE_BY_ID`
- `WORKSHOP_ADMIN_REVIEW`

The current admin screens do not yet include the complete matching UI workflows for those endpoints.

Other website-audited CMS/analytics endpoints do not have corresponding constants or call sites in the mobile source, so their exact route contracts need to be mapped before implementation.

## 6. Action-response handling risk

Several mutation handlers call `apiClient(...)` but do not consistently inspect `res.success` and display an error. Examples include the Providers, Consultants, Service Management, CMS, Contact Inquiries, Compliance, Notifications and Roles screens.

Because `apiClient` returns `{ success: false, error }` for failed HTTP operations rather than necessarily throwing, a handler can finish its `finally` block and refresh the list without clearly informing the user that the operation failed.

A shared admin mutation helper should:
- Check `res.success`.
- Show the real server error safely.
- Invalidate relevant queries only after success.
- Prevent duplicate submissions.
- Keep a visible loading state.
- Require confirmation for consequential actions.

## 7. Data parsing and environment risks

### API list parser
`extractList()` currently recognizes only these object keys:
`items`, `users`, `requests`, `logs`, `settings`, `applications`, `categories`, `enquiries`, `services`, `companies`, `bookings`, `transactions`.

It does not recognize keys such as `providers`, `invoices`, `plans`, `notifications`, `blog`, `faqs` or `reviews`. Some endpoints may return direct arrays or `items`, so this is not confirmed as a production defect. However, each endpoint's real response shape must be compared with this helper; otherwise a populated endpoint may be rendered as an empty list.

### API environment
`.env.example` sets:
`EXPO_PUBLIC_API_URL=http://localhost:5000/api/v1`

The production URL example is commented out:
`https://api.mylegalteam.cv/api/v1`

`config/env.ts` falls back to a LAN Metro host in development, and to Android emulator/iOS localhost in non-development builds when no usable environment URL is set. The real `.env` was intentionally excluded from the ZIP, so the actual installed build's API host cannot be determined here.

Before testing data parity, verify the actual `EXPO_PUBLIC_API_URL` injected into the current development/EAS build and ensure it is the intended My Legal Team production API. Do not assume the `.env.example` value is the live value.

## 8. Authentication and tests

Positive findings:
- Login uses `POST /auth/login` with `{ email, password }`.
- Email is trimmed and lowercased.
- API client reads the access token from SecureStore and attaches a Bearer Authorization header.
- `/auth/me` is called to refresh the cached user on startup.
- Admin route guard only permits `SUPER_ADMIN` and `PLATFORM_ADMIN`.
- The API client handles 401 session expiration and network/timeouts.

Test coverage in the ZIP:
- `apiClient.test.ts`: 7 tests.
- `authAndOnboarding.test.ts`: 2 tests.
- No admin-module-specific test file is present.

The login tests mock fetch. They verify request shape and client behavior, not successful login against the live production backend. No real login, admin API, permission, approval or cross-platform data-sync test is evidenced by this archive.

## 9. Recommended implementation priority

### P0 — Fix correctness and security issues first
1. Confirm the actual production API URL in the installed/EAS build.
2. Fix Contact Inquiry `REVIEWED` status mismatch.
3. Fix Settings role-aware access: Platform Admin must not be shown a Super Admin-only system-setting write action.
4. Replace generic booking detail route for Admin with an admin-specific booking detail screen.
5. Standardize mutation response handling so failed actions are never presented as successful.

### P1 — Complete major missing admin modules
1. CMS: pages, media, catalogue, careers, applications, partners, testimonials, legal, complete blog/FAQ editing.
2. Compliance: business rules CRUD, workshops review, consultation monitoring, collaboration overview.
3. Users: create/edit/reset-password/access requests, proper role/status filters and pagination.
4. Providers: provider account management, status and subscription controls, documents/details.
5. Consultants: bookings and payout workflow.
6. Pricing: full plan editor, all listed fields, monthly/yearly configuration.
7. Service Management: full details, edit and supported lifecycle actions.
8. Service Requests: admin detail, filters, milestones and status workflows.

### P2 — Complete remaining workflows and usability
1. Invoices/payments detail, PDF, filters and history.
2. Reports visualizations, filters, exports and report/incident actions.
3. Activity log filters, pagination, detail and export.
4. Notifications preferences and delete.
5. Approvals rejected queue, bulk actions, detail and proper reason modals.
6. Dashboard missing recent lists and header actions.

### P3 — Verify quality
1. Build endpoint response fixtures from the actual backend schemas.
2. Add unit/component tests for each admin module.
3. Add integration tests for success, validation failure, 403 and network failure.
4. Add role-based tests for Platform Admin vs Super Admin.
5. Test website → mobile and mobile → website record consistency.
6. Verify website source/deployment remain unchanged.

## 10. Recommended instruction for the coding agent

Do not ask the agent to recreate all 17 modules from scratch. All 17 route files and the 17-card dashboard already exist.

Ask it to:
- Preserve the existing 17 route files and dashboard.
- Implement the specific gaps in this report.
- Use the actual website audit and backend API implementation as the source of truth.
- Verify request and response shapes before wiring a feature.
- Never change the existing website or production schema.
- Never mark a module passed merely because its route or card exists.
- Update module acceptance status only after the workflows and tests pass.

**Final assessment:** the mobile application is a functional skeleton with broad module coverage, not yet a feature-complete mobile equivalent of the website admin panel.
