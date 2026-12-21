// @mirror: client/app/workspace/page.tsx & server/src/middleware/activeRole.middleware.ts

export type PlatformRole =
  | 'CUSTOMER'
  | 'PROVIDER'
  | 'PROVIDER_ADMIN'
  | 'PROVIDER_MEMBER'
  | 'PLATFORM_ADMIN'
  | 'SUPER_ADMIN'
  | 'RECRUITER'
  | 'SENIOR_CONSULTANT'
  | 'CONSULTANT'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER';

export type WorkspaceView =
  | 'overview'
  | 'firms'
  | 'candidates'
  | 'candidate-profile'
  | 'mandates'
  | 'matching'
  | 'interviews'
  | 'consent-nda'
  | 'conflicts'
  | 'portability'
  | 'analytics'
  | 'messages'
  | 'audit-logs'
  | 'settings'
  | 'placements-calibration'
  | 'readiness-integration'
  | 'clearance-packs'
  | 'privacy-register'
  | 'candidate-dossier'
  | 'team-lift-outs'
  | 'bench-depth';

export interface RoleMeta {
  name: string;
  badge: string;
  description: string;
  permittedViews: WorkspaceView[];
  bottomTabs: WorkspaceView[];
}

export const ROLE_DEFINITIONS: Record<PlatformRole, RoleMeta> = {
  CUSTOMER: {
    name: 'Customer',
    badge: 'Customer Portal',
    description: 'Browse legal services, book consultations, request quotations, pay invoices, and submit reviews.',
    permittedViews: ['overview', 'messages'],
    bottomTabs: ['overview', 'messages'],
  },
  PROVIDER: {
    name: 'Service Provider',
    badge: 'Provider Console',
    description: 'Manage company profile, publish legal services, respond to bookings, and issue invoices.',
    permittedViews: ['overview', 'messages'],
    bottomTabs: ['overview', 'messages'],
  },
  PROVIDER_ADMIN: {
    name: 'Provider Administrator',
    badge: 'Provider Console',
    description: 'Manage company profile, verification, legal services, bookings, quotations, and invoices.',
    permittedViews: ['overview', 'messages'],
    bottomTabs: ['overview', 'messages'],
  },
  PROVIDER_MEMBER: {
    name: 'Provider Team Member',
    badge: 'Provider Console',
    description: 'Collaborate on company bookings, quotations, client messages, and legal service delivery.',
    permittedViews: ['overview', 'messages'],
    bottomTabs: ['overview', 'messages'],
  },
  PLATFORM_ADMIN: {
    name: 'Platform Administrator',
    badge: 'Super Admin',
    description: 'System governance, user provisioning, role assignments, immutable audit trail oversight.',
    permittedViews: [
      'overview', 'firms', 'candidates', 'candidate-profile', 'mandates', 'matching',
      'interviews', 'consent-nda', 'conflicts', 'portability', 'placements-calibration',
      'readiness-integration', 'clearance-packs', 'privacy-register', 'candidate-dossier',
      'team-lift-outs', 'bench-depth', 'analytics', 'messages', 'audit-logs', 'settings',
    ],
    bottomTabs: ['overview', 'mandates', 'candidates', 'audit-logs'],
  },
  SUPER_ADMIN: {
    name: 'Super Administrator',
    badge: 'Root Governance',
    description: 'Master platform administrative control, audit verifications, Merkle tree integrity and user provisioning.',
    permittedViews: [
      'overview', 'firms', 'candidates', 'candidate-profile', 'mandates', 'matching',
      'interviews', 'consent-nda', 'conflicts', 'portability', 'placements-calibration',
      'readiness-integration', 'clearance-packs', 'privacy-register', 'candidate-dossier',
      'team-lift-outs', 'bench-depth', 'analytics', 'messages', 'audit-logs', 'settings',
    ],
    bottomTabs: ['overview', 'mandates', 'candidates', 'audit-logs'],
  },
  RECRUITER: {
    name: 'Recruiter',
    badge: 'Placement Lead',
    description: 'Personal recruitment pipeline, assigned candidates, interviews and completed placements.',
    permittedViews: [
      'overview', 'candidates', 'candidate-profile', 'mandates', 'matching',
      'interviews', 'consent-nda', 'portability', 'placements-calibration',
      'readiness-integration', 'clearance-packs', 'team-lift-outs', 'bench-depth',
      'messages', 'audit-logs',
    ],
    bottomTabs: ['overview', 'candidates', 'mandates', 'messages'],
  },
  SENIOR_CONSULTANT: {
    name: 'Senior Consultant',
    badge: 'Senior Placement Lead',
    description: 'Portfolio oversight, team workload balance, shortlist reviews and approval center.',
    permittedViews: [
      'overview', 'candidates', 'candidate-profile', 'mandates', 'matching',
      'interviews', 'consent-nda', 'conflicts', 'portability', 'placements-calibration',
      'readiness-integration', 'clearance-packs', 'privacy-register', 'candidate-dossier',
      'team-lift-outs', 'bench-depth', 'analytics', 'messages', 'audit-logs',
    ],
    bottomTabs: ['overview', 'candidates', 'mandates', 'messages'],
  },
  CONSULTANT: {
    name: 'Consultant',
    badge: 'Lateral Consultant',
    description: 'Personal productivity workspace, daily tasks, candidate assessments and coordination.',
    permittedViews: [
      'overview', 'candidates', 'candidate-profile', 'mandates', 'interviews',
      'portability', 'clearance-packs', 'team-lift-outs', 'bench-depth', 'messages',
    ],
    bottomTabs: ['overview', 'candidates', 'mandates', 'interviews'],
  },
  RESEARCH_ANALYST: {
    name: 'Research Analyst',
    badge: 'Market Intelligence',
    description: 'Market mapping, firm profiles, practice intelligence, structured legal taxonomy curation.',
    permittedViews: ['overview', 'firms', 'candidates', 'candidate-profile', 'mandates', 'analytics'],
    bottomTabs: ['overview', 'firms', 'candidates', 'mandates'],
  },
  ACCOUNT_MANAGER: {
    name: 'Client Account Manager',
    badge: 'Partner Relations',
    description: 'Law-firm client accounts, active mandate health, post-placement integration milestones.',
    permittedViews: [
      'overview', 'firms', 'mandates', 'interviews', 'placements-calibration',
      'readiness-integration', 'bench-depth', 'analytics', 'messages',
    ],
    bottomTabs: ['overview', 'firms', 'mandates', 'messages'],
  },
  FIRM_USER: {
    name: 'Hiring Committee Member',
    badge: 'AmLaw / Magic Circle Portal',
    description: 'Authorised review of anonymised candidate shortlists, stage-2 consent requests, committee notes.',
    permittedViews: [
      'overview', 'mandates', 'candidate-profile', 'matching', 'interviews',
      'conflicts', 'portability', 'readiness-integration', 'clearance-packs',
      'team-lift-outs', 'bench-depth', 'messages',
    ],
    bottomTabs: ['overview', 'mandates', 'matching', 'messages'],
  },
  CANDIDATE: {
    name: 'Lateral Partner Candidate',
    badge: 'Confidential Portal',
    description: 'Candidate self-service: anonymised profile review, firm visibility controls, disclosure authorizations.',
    permittedViews: ['overview', 'candidate-profile', 'consent-nda', 'portability', 'candidate-dossier', 'messages'],
    bottomTabs: ['overview', 'candidate-profile', 'consent-nda', 'portability'],
  },
  COMPLIANCE_OFFICER: {
    name: 'Compliance & Ethics Officer',
    badge: 'SRA & Bar Compliance',
    description: 'Independent oversight of consent registers, bilateral NDAs, conflict checks, and audit logs.',
    permittedViews: [
      'overview', 'mandates', 'consent-nda', 'conflicts', 'portability',
      'clearance-packs', 'privacy-register', 'audit-logs', 'settings',
    ],
    bottomTabs: ['overview', 'consent-nda', 'conflicts', 'audit-logs'],
  },
};
