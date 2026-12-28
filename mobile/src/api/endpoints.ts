export const ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  REGISTER: '/auth/register',
  SIGNUP: '/auth/signup',
  VERIFY_OTP: '/auth/verify-otp',
  RESEND_OTP: '/auth/resend-otp',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  UPDATE_PROFILE: '/auth/profile',
  PERMISSIONS: '/auth/permissions',
  PREFERENCES: '/auth/preferences',
  ACTIVE_ROLE: '/auth/active-role',
  DEMO_ACCOUNTS: '/auth/demo-accounts',
  CHANGE_PASSWORD: '/auth/change-password',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  REQUEST_EMAIL_CHANGE: '/auth/request-email-change',
  CONFIRM_EMAIL_CHANGE: '/auth/confirm-email-change',

  // Marketplace Public Discovery
  CATEGORIES: '/categories',
  CATALOGUE: '/catalogue',
  CATALOGUE_BY_SLUG: (slug: string) => `/catalogue/${slug}`,
  CATALOGUE_ENQUIRY: (slug: string) => `/catalogue/${slug}/enquiry`,
  SERVICES: '/services',
  SERVICES_MY: '/services/my',
  SERVICE_BY_SLUG: (slug: string) => `/services/${slug}`,
  SERVICE_BY_ID: (id: string) => `/services/${id}`,
  COMPANIES: '/companies',
  COMPANIES_ME: '/companies/me',
  COMPANY_SUBMIT_VERIFICATION: '/companies/me/submit-verification',
  COMPANY_BY_SLUG: (slug: string) => `/companies/${slug}`,
  CMS_PAGE: (slug: string) => `/cms/pages/${slug}`,
  CMS_BLOG: '/cms/blog',
  CMS_BLOG_BY_SLUG: (slug: string) => `/cms/blog/${slug}`,
  CMS_CAREERS: '/cms/careers',
  CMS_PARTNERS: '/cms/partners',
  CMS_TESTIMONIALS: '/cms/testimonials',
  CMS_FAQS: '/cms/faqs',
  CMS_CONTACT: '/cms/contact',

  // Marketplace Bookings, Quotations, Invoices, Reviews, Docs, Notifications
  BOOKINGS: '/bookings',
  BOOKINGS_MY: '/bookings/my',
  BOOKINGS_COMPANY: '/bookings/company',
  BOOKING_BY_ID: (id: string) => `/bookings/${id}`,
  BOOKING_STATUS: (id: string) => `/bookings/${id}/status`,
  BOOKING_QUOTATIONS: (id: string) => `/bookings/${id}/quotations`,
  QUOTATION_RESPOND: (id: string) => `/bookings/quotations/${id}/respond`,
  INVOICES: '/invoices',
  INVOICES_MY: '/invoices/my',
  INVOICES_COMPANY: '/invoices/company',
  INVOICE_BY_ID: (id: string) => `/invoices/${id}`,
  INVOICE_STATUS: (id: string) => `/invoices/${id}/status`,
  INVOICE_PAYMENTS: (id: string) => `/invoices/${id}/payments`,
  INVOICE_PAYMENT_CONFIRM: (invId: string, payId: string) => `/invoices/${invId}/payments/${payId}/confirm`,
  REVIEWS: '/reviews',
  REVIEWS_MY: '/reviews/my',
  REVIEW_RESPOND: (id: string) => `/reviews/${id}/respond`,
  DOCUMENTS: '/documents',
  DOCUMENTS_MY: '/documents/my',
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATION_READ: (id: string) => `/notifications/${id}/read`,

  // Marketplace Admin
  MP_ADMIN_OVERVIEW: '/marketplace-admin/overview',
  MP_ADMIN_PROVIDERS: '/marketplace-admin/providers',
  MP_ADMIN_PROVIDER_VERIFY: (id: string) => `/marketplace-admin/providers/${id}/verify`,
  MP_ADMIN_CATEGORIES: '/marketplace-admin/categories',
  MP_ADMIN_SERVICES: '/marketplace-admin/services',
  MP_ADMIN_SERVICE_STATUS: (id: string) => `/marketplace-admin/services/${id}/status`,
  MP_ADMIN_BOOKINGS: '/marketplace-admin/bookings',
  MP_ADMIN_INVOICES: '/marketplace-admin/invoices',
  MP_ADMIN_REVIEWS: '/marketplace-admin/reviews',
  MP_ADMIN_REVIEW_STATUS: (id: string) => `/marketplace-admin/reviews/${id}/status`,
  ADMIN_ROLES: '/admin/roles',
  ADMIN_SETTINGS: '/admin/settings',
  ADMIN_AUDIT_LOGS: '/admin/audit-logs',

  // Practice Management & Subscription Entitlements
  PRACTICE_ENTITLEMENTS: '/practice/entitlements',
  PRACTICE_ANALYTICS: '/practice/analytics',
  PRACTICE_TEAM_WORKLOAD: '/practice/team/workload',
  PRACTICE_DASHBOARD_CONFIG: '/practice/dashboard-config',

  // Workspace & Dashboards
  WORKSPACE_DASHBOARD: '/workspace/dashboard',
  WORKSPACE_TASKS: (id: string) => `/workspace/tasks/${id}`,
  WORKSPACE_NOTIFICATIONS: '/workspace/notifications',
  WORKSPACE_NOTIFICATION_READ: (id: string) => `/workspace/notifications/${id}/read`,
  WORKSPACE_AUDIT_LOGS: '/workspace/audit-logs',
  WORKSPACE_INTERVIEWS: '/workspace/interviews',
  WORKSPACE_CONSENT_NDA: '/workspace/consent-nda',
  WORKSPACE_ANALYTICS: '/workspace/analytics',
  CANDIDATE_CONSENT_REQUEST: (id: string) => `/workspace/candidates/${id}/consent-request`,

  // Mandates
  MANDATES: '/mandates',

  // Candidates & Portability
  CANDIDATES: '/admin/candidates',
  CANDIDATE_PORTABILITY: (ref: string) => `/portability/${ref}`,
  PORTABILITY_REVIEW: (ref: string) => `/portability/${ref}/review`,
  CANDIDATE_ACCESS_HISTORY: '/candidate/access-history',

  // Interviews
  INTERVIEWS: '/interviews',
  INTERVIEW_BY_ID: (id: string) => `/interviews/${id}`,
  INTERVIEW_FEEDBACK: (id: string) => `/interviews/${id}/feedback`,

  // Messages
  CONVERSATIONS: '/messages/conversations',
  CONVERSATION_MESSAGES: (id: string) => `/messages/conversations/${id}/messages`,
  PARTICIPANTS: '/messages/participants',

  // Consent & NDAs
  CONSENTS: '/consents',
  CONSENTS_SUMMARY: '/consents/summary',
  CONSENT_WITHDRAW: (id: string) => `/consents/${id}/withdraw`,
  NDAS: '/ndas',
  NDAS_SUMMARY: '/ndas/summary',

  // Compliance & Conflicts
  COMPLIANCE_ACCESS_REVIEW: '/compliance/access-review',
  AUDIT_CERTIFICATE: '/compliance/audit-certificate',
  AUDIT_CERTIFICATE_VERIFY: '/compliance/audit-certificate/verify',
  ADMIN_CONFLICTS: '/admin/conflicts',

  // Analytics
  MARKET_ANALYTICS: '/analytics/market',
  MARKET_EXPORT: '/analytics/market/export',

  // Admin Essentials
  ADMIN_USERS: '/admin/users',
  ADMIN_ACCESS_REQUESTS: '/admin/access-requests',
  ADMIN_ACCESS_REQUEST_APPROVE: (id: string) => `/admin/access-requests/${id}/approve`,
  ADMIN_ACCESS_REQUEST_REJECT: (id: string) => `/admin/access-requests/${id}/reject`,
} as const;
