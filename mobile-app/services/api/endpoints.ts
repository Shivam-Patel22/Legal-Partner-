export const ENDPOINTS = {
  HEALTH: '/health',

  // Auth
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
  VERIFY_OTP: '/auth/verify-otp',
  RESEND_OTP: '/auth/resend-otp',
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  ME: '/auth/me',
  LOGOUT: '/auth/logout',
  UPDATE_PROFILE: '/auth/profile',
  CHANGE_PASSWORD: '/auth/change-password',
  ACTIVE_ROLE: '/auth/active-role',
  DEMO_ACCOUNTS: '/auth/demo-accounts',

  // Public Discovery & Marketplace
  CATEGORIES: '/categories',
  CATALOGUE: '/catalogue',
  SERVICES: '/services',
  SERVICES_MY: '/services/my',
  SERVICE_BY_SLUG: (slug: string) => `/services/${slug}`,
  COMPANIES: '/companies',
  COMPANIES_ME: '/companies/me',
  COMPANY_BY_SLUG: (slug: string) => `/companies/${slug}`,
  WORKSHOPS: '/workshops',
  JOBS: '/jobs',
  JOB_BY_ID: (id: string) => `/jobs/${id}`,
  JOB_APPLY: (id: string) => `/jobs/${id}/apply`,
  JOB_APPLICATIONS_MY: '/jobs/applications/my',

  // Bookings, Invoices, Documents, Notifications
  BOOKINGS: '/bookings',
  BOOKINGS_MY: '/bookings/my',
  BOOKINGS_COMPANY: '/bookings/company',
  BOOKING_BY_ID: (id: string) => `/bookings/${id}`,
  BOOKING_STATUS: (id: string) => `/bookings/${id}/status`,
  INVOICES_MY: '/invoices/my',
  INVOICES_COMPANY: '/invoices/company',
  DOCUMENTS: '/documents',
  DOCUMENTS_MY: '/documents/my',
  NOTIFICATIONS: '/notifications',
  NOTIFICATIONS_READ_ALL: '/notifications/read-all',
  NOTIFICATION_READ: (id: string) => `/notifications/${id}/read`,

  // Lateral Placement Workspace
  WORKSPACE_DASHBOARD: '/workspace/dashboard',
  MANDATES: '/mandates',
  INTERVIEWS: '/interviews',
  CONSENTS: '/consents',
  NDAS: '/ndas',
  CONVERSATIONS: '/messages/conversations',
  CONVERSATION_MESSAGES: (id: string) => `/messages/conversations/${id}/messages`,
  AUDIT_CERTIFICATE_VERIFY: '/compliance/audit-certificate/verify',

  // Practice & Admin
  PRACTICE_DASHBOARD: '/practice/dashboard',
  PRACTICE_TASKS: '/practice/tasks',
  MP_ADMIN_OVERVIEW: '/marketplace-admin/overview',
  ADMIN_ACCESS_REQUESTS: '/admin/access-requests',
} as const;
