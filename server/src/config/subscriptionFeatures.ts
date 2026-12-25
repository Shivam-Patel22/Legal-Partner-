export type CanonicalPlanKey = 'starter' | 'professional' | 'firm' | 'enterprise';

export interface SubscriptionFeatureDefinition {
  key: string;
  label: string;
  description: string;
  category:
    | 'Dashboard & Profile'
    | 'Productivity & Calendar'
    | 'Billing, Documents & Reports'
    | 'Team & Collaboration'
    | 'Enterprise Controls';
  minimumPlan: CanonicalPlanKey;
}

export const SUBSCRIPTION_FEATURE_CATALOG: readonly SubscriptionFeatureDefinition[] = [
  // Starter
  { key: 'profileManagement', label: 'Professional Profile Management', description: 'Manage professional profile and public details.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'basicDashboard', label: 'Personal Dashboard', description: 'View core practice counts and quick summaries.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'clientManagement', label: 'Existing Client Management', description: 'Access and manage authorised client records.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'enquiryManagement', label: 'Basic Enquiry Management', description: 'Track and respond to incoming enquiries.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'appointmentManagement', label: 'Appointment Management', description: 'Create, update, and track client appointments.', category: 'Productivity & Calendar', minimumPlan: 'starter' },
  { key: 'basicTaskManagement', label: 'Basic Task Management', description: 'Create, edit, and complete personal tasks.', category: 'Productivity & Calendar', minimumPlan: 'starter' },
  { key: 'calendar', label: 'Calendar View', description: 'View scheduled appointments and tasks in one calendar.', category: 'Productivity & Calendar', minimumPlan: 'starter' },
  { key: 'basicNotifications', label: 'Basic In-App Notifications', description: 'Receive important in-app updates.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'subscriptionManagement', label: 'Subscription Management', description: 'View active plan details and renewal status.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'paymentHistory', label: 'Payment History', description: 'Access verified subscription transactions and invoices.', category: 'Dashboard & Profile', minimumPlan: 'starter' },
  { key: 'basicActivity', label: 'Basic Activity Overview', description: 'Review recent activity statistics.', category: 'Dashboard & Profile', minimumPlan: 'starter' },

  // Professional
  { key: 'advancedAnalytics', label: 'Advanced Dashboard Analytics', description: 'Monthly trends for enquiries, tasks, and appointments.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'advancedEnquiryManagement', label: 'Advanced Enquiry Management', description: 'Filtered enquiry views and priority tracking.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'advancedTaskManagement', label: 'Advanced Task Management', description: 'Priorities, due dates, filters, and status workflows.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'followUpManagement', label: 'Follow-up Management', description: 'Schedule, complete, and reschedule client follow-ups.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'deadlineReminders', label: 'Automated Task Deadline Reminders', description: 'In-app reminders for upcoming and overdue deadlines.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'advancedCalendar', label: 'Advanced Calendar Management', description: 'Filter calendar items by type and status.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'invoiceGenerator', label: 'Invoice Generator', description: 'Generate numbered service invoices with PDF download.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'quotationGenerator', label: 'Quotation Generator', description: 'Generate numbered service quotations with PDF download.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'reportExport', label: 'PDF and CSV Report Export', description: 'Export enquiries, tasks, appointments, and activity reports.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'documentTemplates', label: 'Document Templates', description: 'Fill predefined legal templates and download locally.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'monthlyReports', label: 'Monthly Performance Reports', description: 'Structured monthly summary reports from MongoDB data.', category: 'Billing, Documents & Reports', minimumPlan: 'professional' },
  { key: 'advancedSearch', label: 'Advanced Search and Filters', description: 'Server-side search and filtering across practice records.', category: 'Productivity & Calendar', minimumPlan: 'professional' },
  { key: 'advancedActivityHistory', label: 'Advanced Activity History', description: 'Detailed filterable activity history.', category: 'Dashboard & Profile', minimumPlan: 'professional' },

  // Firm
  { key: 'teamManagement', label: 'Multiple Team Member Accounts', description: 'Manage team member accounts inside your firm workspace.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'teamMemberAccounts', label: 'Team Member Management', description: 'Add, update roles, activate, or deactivate firm members.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'roleBasedPermissions', label: 'Role-Based Permissions', description: 'Firm Administrator, Senior Professional, Associate, and Staff roles.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'taskAssignment', label: 'Task Assignment', description: 'Assign tasks with deadlines and priorities to team members.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'sharedCalendar', label: 'Shared Team Calendar', description: 'View authorised team schedules filtered by member.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'teamActivityDashboard', label: 'Team Activity Dashboard', description: 'Track team progress and pending workload.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'internalComments', label: 'Internal Notes and Comments', description: 'Add internal comments to tasks and work records.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'teamReports', label: 'Team Performance Reports', description: 'Generate reports on team completion and output.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'teamWorkload', label: 'Team-Wise Work Overview', description: 'Workload distribution across firm members.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'adminActivityLog', label: 'Admin Activity Log', description: 'Organisation-isolated audit trail of important actions.', category: 'Team & Collaboration', minimumPlan: 'firm' },
  { key: 'advancedDashboardFilters', label: 'Advanced Dashboard Filters', description: 'Filter firm dashboards by member, status, and date.', category: 'Team & Collaboration', minimumPlan: 'firm' },

  // Enterprise
  { key: 'customRoles', label: 'Custom User Roles and Permissions', description: 'Create organisation-specific custom roles and permissions.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'departmentManagement', label: 'Multiple Department Management', description: 'Create departments and assign members and tasks.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'organisationMonitoring', label: 'Organisation-Wide Activity Monitoring', description: 'Cross-department metrics and trend monitoring.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'customReports', label: 'Custom Report Generation', description: 'Choose report fields and export tailored PDF/CSV reports.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'bulkCSVExport', label: 'Bulk CSV Exports', description: 'Export large filtered datasets as CSV.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'customDashboard', label: 'Custom Dashboard Configuration', description: 'Select, hide, and reorder organisation dashboard widgets.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'advancedAuditLogs', label: 'Advanced Audit Log Access', description: 'Extended filtering across organisation audit entries.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'customisationSettings', label: 'Customisation Settings', description: 'Configure organisation preferences and workspace defaults.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
  { key: 'prioritySupport', label: 'Priority Technical Support', description: 'Flag support requests with priority routing indicator.', category: 'Enterprise Controls', minimumPlan: 'enterprise' },
] as const;

export const STARTER_FEATURES = [
  'profileManagement',
  'basicDashboard',
  'clientManagement',
  'enquiryManagement',
  'appointmentManagement',
  'basicTaskManagement',
  'calendar',
  'basicNotifications',
  'subscriptionManagement',
  'paymentHistory',
  'basicActivity',
] as const;

export const PROFESSIONAL_ONLY_FEATURES = [
  'advancedAnalytics',
  'advancedEnquiryManagement',
  'advancedTaskManagement',
  'followUpManagement',
  'deadlineReminders',
  'advancedCalendar',
  'invoiceGenerator',
  'quotationGenerator',
  'reportExport',
  'documentTemplates',
  'monthlyReports',
  'advancedSearch',
  'advancedActivityHistory',
] as const;

export const FIRM_ONLY_FEATURES = [
  'teamManagement',
  'teamMemberAccounts',
  'roleBasedPermissions',
  'taskAssignment',
  'sharedCalendar',
  'teamActivityDashboard',
  'internalComments',
  'teamReports',
  'teamWorkload',
  'adminActivityLog',
  'advancedDashboardFilters',
] as const;

export const ENTERPRISE_ONLY_FEATURES = [
  'customRoles',
  'departmentManagement',
  'organisationMonitoring',
  'customReports',
  'bulkCSVExport',
  'customDashboard',
  'advancedAuditLogs',
  'customisationSettings',
  'prioritySupport',
] as const;

export const DEFAULT_PLAN_FEATURES: Record<CanonicalPlanKey, string[]> = {
  starter: [...STARTER_FEATURES],
  professional: [...STARTER_FEATURES, ...PROFESSIONAL_ONLY_FEATURES],
  firm: [...STARTER_FEATURES, ...PROFESSIONAL_ONLY_FEATURES, ...FIRM_ONLY_FEATURES],
  enterprise: [
    ...STARTER_FEATURES,
    ...PROFESSIONAL_ONLY_FEATURES,
    ...FIRM_ONLY_FEATURES,
    ...ENTERPRISE_ONLY_FEATURES,
  ],
};

export const DEFAULT_PLAN_FEATURE_LABELS: Record<CanonicalPlanKey, string[]> = {
  starter: [
    '1 Active Job Requirement Posting',
    'Basic Job & Applicant Management',
    'Professional Profile Management',
    'Personal Dashboard',
    'Existing Client Management',
    'Basic Enquiry Management',
    'Appointment Management',
    'Basic Task Management',
    'Calendar View',
    'Basic In-App Notifications',
    'Subscription Management',
    'Payment History',
    'Basic Activity Overview',
  ],
  professional: [
    'Everything in Starter',
    '3 Active Job Requirement Postings',
    'Custom Screening Questions & Applicant Notes',
    'Interview Scheduling & CSV Applicant Export',
    'Advanced Dashboard Analytics',
    'Advanced Enquiry Management',
    'Advanced Task Management',
    'Follow-up Management',
    'Automated Task Deadline Reminders',
    'Advanced Calendar Management',
    'Invoice Generator',
    'Quotation Generator',
    'PDF and CSV Report Export',
    'Document Templates',
    'Monthly Performance Reports',
    'Advanced Search and Filters',
    'Advanced Activity History',
  ],
  firm: [
    'Everything in Professional',
    '10 Active Job Requirement Postings',
    'Multiple Authorized Recruiters & Team Hiring',
    'Internal Applicant Comments & Recruitment Reports',
    'Multiple Team Member Accounts',
    'Team Member Management',
    'Role-Based Permissions',
    'Task Assignment',
    'Shared Team Calendar',
    'Team Activity Dashboard',
    'Internal Notes and Comments',
    'Team Performance Reports',
    'Task Status Tracking',
    'Team-Wise Work Overview',
    'Admin Activity Log',
    'Advanced Dashboard Filters',
  ],
  enterprise: [
    'Everything in Firm',
    'Custom Active Job Posting Limit',
    'Department-Wise Recruitment Management',
    'Organisation-Wide Recruitment Analytics',
    'Custom User Roles and Permissions',
    'Multiple Department Management',
    'Organisation-Wide Activity Monitoring',
    'Advanced Administrative Reports',
    'Custom Report Generation',
    'Bulk CSV Exports',
    'Custom Dashboard Configuration',
    'Advanced Audit Log Access',
    'Customisation Settings',
    'Priority Technical Support',
  ],
};

export const DEFAULT_PLAN_LIMITS: Record<CanonicalPlanKey, Record<string, number | null>> = {
  starter: { maxTeamMembers: 1, maxDepartments: 1, maxActiveJobs: 1 },
  professional: { maxTeamMembers: 1, maxDepartments: 1, maxActiveJobs: 3 },
  firm: { maxTeamMembers: 25, maxDepartments: 5, maxActiveJobs: 10 },
  enterprise: { maxTeamMembers: null, maxDepartments: null, maxActiveJobs: null },
};

const PLAN_ORDER: Record<CanonicalPlanKey, number> = {
  starter: 1,
  professional: 2,
  firm: 3,
  enterprise: 4,
};

/** Maps historical/CMS planKeys (including 'business') to the canonical 4-tier hierarchy. */
export function normalizePlanKey(rawKey?: string | null): CanonicalPlanKey | null {
  const key = (rawKey || '').trim().toLowerCase();
  if (!key) return null;
  if (key === 'starter' || key === 'basic') return 'starter';
  if (key === 'professional' || key === 'pro') return 'professional';
  if (key === 'firm' || key === 'business' || key === 'team') return 'firm';
  if (key === 'enterprise') return 'enterprise';
  return null;
}

export function getRequiredPlanForFeature(featureKey: string): CanonicalPlanKey {
  const def = SUBSCRIPTION_FEATURE_CATALOG.find((f) => f.key === featureKey);
  return def?.minimumPlan || 'enterprise';
}

export function hasFeature(enabledFeatures: readonly string[], featureKey: string): boolean {
  return enabledFeatures.includes(featureKey);
}

/**
 * Resolves effective feature entitlements using cumulative tier inheritance.
 * Higher plans (Professional, Business/Firm, Enterprise) always retain every
 * feature included in lower tiers, even if a CMS plan document stores only a
 * partial list of tier-specific feature keys.
 */
export function resolveEffectivePlanFeatures(
  planKey: string | null | undefined,
  configuredFeatures?: readonly string[] | null
): string[] {
  const canonical = normalizePlanKey(planKey);
  if (!canonical) return [];
  const inherited = DEFAULT_PLAN_FEATURES[canonical];
  if (!Array.isArray(configuredFeatures) || configuredFeatures.length === 0) {
    return [...inherited];
  }
  return Array.from(new Set([...inherited, ...configuredFeatures]));
}

export function isPlanAtLeast(
  current: CanonicalPlanKey | null,
  required: CanonicalPlanKey
): boolean {
  if (!current) return false;
  return PLAN_ORDER[current] >= PLAN_ORDER[required];
}

export const DOCUMENT_TEMPLATES = [
  {
    key: 'client-engagement-letter',
    title: 'Client Engagement Letter',
    description: 'Standard engagement scope, fee schedule, and confidentiality terms.',
    fields: ['clientName', 'matterTitle', 'scopeOfWork', 'feeAmount', 'effectiveDate'],
  },
  {
    key: 'nda-mutual',
    title: 'Mutual Non-Disclosure Agreement',
    description: 'Bilateral confidentiality agreement for legal consultations and matters.',
    fields: ['partyOneName', 'partyTwoName', 'purpose', 'durationYears', 'effectiveDate'],
  },
  {
    key: 'legal-notice-draft',
    title: 'Formal Legal Notice Draft',
    description: 'Structured notice template with demand summary and response period.',
    fields: ['recipientName', 'recipientAddress', 'subject', 'factsSummary', 'responseDays'],
  },
  {
    key: 'retainer-agreement',
    title: 'Monthly Retainer Agreement',
    description: 'Ongoing advisory scope, billing cycle, and termination clause template.',
    fields: ['clientName', 'monthlyFee', 'billingDay', 'servicesIncluded', 'effectiveDate'],
  },
] as const;
