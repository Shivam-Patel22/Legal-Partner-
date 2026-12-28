# ADMIN_FORM_FIELD_INVENTORY.md

`VERIFIED IN SOURCE CODE` (`client/app/admin/` & `server/src/validators/`).

- **Create User (`page.tsx`):** `fullName` (text, required), `email` (email, required), `password` (password, `PasswordStrengthChecklist`: 10+ chars, upper/lower/digit/symbol), `role` (select).
- **Reset Password (`page.tsx`):** `password` (password, `PasswordStrengthChecklist`).
- **Reject Reason (`page.tsx` / `approvals`):** `reason` / `rejectionReason` (textarea; required for category rejection and consultant rejection).
- **Pricing Plan (`PricingPlansManager.tsx`):** `name`, `description`, `monthlyPrice`, `yearlyPrice`, `monthlyPeriod`, `yearlyPeriod`, `billingOptions` (`BOTH` | `MONTHLY_ONLY` | `YEARLY_ONLY` | `CUSTOM`), `featuresText`, `enabledFeatures[]`, `maxActiveJobs`, `ctaLabel`, `ctaHref`, `highlighted`, `isEnabled`, `displayOrder`.
- **Website Settings (`WebsiteSettingsForm.tsx`):** `siteTitle`, `siteDescription`, `seoTitle`, `seoDescription`, `logoUrl`, `contactEmail`, `contactPhone`, `socialLinksJson` (JSON array `{ label, url }`), `featureFlags` (`showTestimonials`, `showBlog`, `showCareers`, `showPricing`, `showAnnouncements`).
- **System Setting (`page.tsx`):** `key` (string, required), `value` (string/JSON).
