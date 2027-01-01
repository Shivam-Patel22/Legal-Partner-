export interface PortalNavItem {
  id: string;
  label: string;
  href: string;
  section?: string;
}

/**
 * Customer Portal navigation items mapped to verified existing native mobile screens.
 * Complete parity with client/app/workspace/components/marketplace/CustomerDashboard.tsx.
 */
export const CUSTOMER_NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', href: '/(customer)', section: 'Workspace' },
  { id: 'bookings', label: 'My Bookings', href: '/(customer)/bookings', section: 'Workspace' },
  { id: 'quotations', label: 'Quotations', href: '/(customer)/bookings', section: 'Workspace' },
  { id: 'consultations', label: 'Consultations', href: '/(customer)/consultations', section: 'Workspace' },
  { id: 'clinics', label: 'Studio & Clinics', href: '/(customer)/clinics', section: 'Workspace' },
  { id: 'team', label: 'Build Legal Team', href: '/(customer)/team', section: 'Workspace' },
  { id: 'engagements', label: 'Engagements & Req.', href: '/(customer)/engagements', section: 'Workspace' },
  { id: 'compliance', label: 'Compliance Calendar', href: '/(customer)/compliance', section: 'Workspace' },
  { id: 'invoices', label: 'Invoices & Billing', href: '/(customer)/invoices', section: 'Billing' },
  { id: 'documents', label: 'Documents', href: '/(customer)/documents', section: 'Records' },
  { id: 'applications', label: 'My Applications', href: '/(customer)/applications', section: 'Records' },
  { id: 'reviews', label: 'Reviews', href: '/(customer)/reviews', section: 'Records' },
  { id: 'messages', label: 'Messages', href: '/(customer)/messages', section: 'Communication' },
  { id: 'notifications', label: 'Notifications', href: '/(customer)/notifications', section: 'Communication' },
  { id: 'services', label: 'Explore Services', href: '/(public)/services', section: 'Discover' },
  { id: 'jobs', label: 'Browse Jobs', href: '/(public)/jobs', section: 'Discover' },
  { id: 'companies', label: 'Law Firms & Providers', href: '/(public)/companies', section: 'Discover' },
  { id: 'account', label: 'Account Settings', href: '/(customer)/profile', section: 'Account' },
  { id: 'help', label: 'Help & Contact', href: '/(public)/contact', section: 'Account' },
];

/**
 * Provider Console navigation items mapped to verified existing native mobile screens.
 * Complete parity with client/app/workspace/components/marketplace/ProviderDashboard.tsx.
 */
export const PROVIDER_NAV_ITEMS: PortalNavItem[] = [
  { id: 'overview', label: 'Overview', href: '/(provider)', section: 'Workspace' },
  { id: 'company', label: 'Company Profile', href: '/(provider)/company', section: 'Workspace' },
  { id: 'services', label: 'My Services', href: '/(provider)/services', section: 'Workspace' },
  { id: 'bookings', label: 'Bookings & Quotes', href: '/(provider)/bookings', section: 'Operations' },
  { id: 'clinics', label: 'Studio & Clinics', href: '/(provider)/clinics', section: 'Operations' },
  { id: 'team', label: 'Collaboration Hub', href: '/(provider)/team', section: 'Operations' },
  { id: 'engagements', label: 'Engagements & Leads', href: '/(provider)/engagements', section: 'Operations' },
  { id: 'invoices', label: 'Invoices', href: '/(provider)/invoices', section: 'Operations' },
  { id: 'practice', label: 'Practice Management', href: '/(provider)/practice', section: 'Operations' },
  { id: 'jobs', label: 'Jobs & Recruitment', href: '/(provider)/jobs', section: 'Growth' },
  { id: 'subscription', label: 'My Subscription', href: '/(provider)/subscription', section: 'Growth' },
  { id: 'pricing', label: 'Plans & Pricing', href: '/(provider)/pricing', section: 'Growth' },
  { id: 'messages', label: 'Messages', href: '/(provider)/messages', section: 'Communication' },
  { id: 'notifications', label: 'Notifications', href: '/(provider)/notifications', section: 'Communication' },
  { id: 'reviews', label: 'Reviews', href: '/(provider)/reviews', section: 'Communication' },
  { id: 'account', label: 'Account Settings', href: '/(provider)/profile', section: 'Account' },
  { id: 'help', label: 'Help & Contact', href: '/(public)/contact', section: 'Account' },
];
