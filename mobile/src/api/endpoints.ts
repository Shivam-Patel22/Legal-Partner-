export const ENDPOINTS = {
  // Auth
  LOGIN: '/auth/login',
  SIGNUP: '/auth/signup',
  LOGOUT: '/auth/logout',
  ME: '/auth/me',
  PERMISSIONS: '/auth/permissions',
  PREFERENCES: '/auth/preferences',
  ACTIVE_ROLE: '/auth/active-role',
  DEMO_ACCOUNTS: '/auth/demo-accounts',
  CHANGE_PASSWORD: '/auth/change-password',
  REQUEST_EMAIL_CHANGE: '/auth/request-email-change',
  CONFIRM_EMAIL_CHANGE: '/auth/confirm-email-change',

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
