export type PlatformRole =
  | 'PLATFORM_ADMIN'
  | 'SUPER_ADMIN'
  | 'CUSTOMER'
  | 'PROVIDER'
  | 'PROVIDER_ADMIN'
  | 'PROVIDER_MEMBER'
  | 'RECRUITER'
  | 'SENIOR_CONSULTANT'
  | 'CONSULTANT'
  | 'RESEARCH_ANALYST'
  | 'ACCOUNT_MANAGER'
  | 'FIRM_USER'
  | 'CANDIDATE'
  | 'COMPLIANCE_OFFICER'
  | 'LEGAL_CONSULTANT';

export interface UserSession {
  id: string;
  email: string;
  role: PlatformRole;
  fullName: string;
  firmId?: string;
  firmName?: string;
}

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

export interface MandateItem {
  ref: string;
  practice: string;
  sub: string;
  tier: string;
  book: string;
  candidatesCount: number;
  stage: string;
  stageIcon: string;
  status: string;
  statusClass: string;
  dot: string;
}

export interface RoleHomeProps {
  activeRole: PlatformRole;
  user: UserSession | null;
  mandates: MandateItem[];
  mandatesTotal?: number;
  onNavigateView: (view: WorkspaceView) => void;
  onOpenMandateModal: () => void;
  onOpenConflictModal: () => void;
  onExportAuditPack: () => void;
  exportingAuditPack: boolean;
}

export interface DashboardKpi {
  key: string;
  label: string;
  value: number | string;
  helper?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'alert' | 'accent';
  link?: string;
}

export interface DashboardUserPayload {
  id: string;
  fullName: string;
  email: string;
  role: string;
  firmName?: string;
  firmId?: string;
  department?: string;
}

export interface BaseDashboardData<TSections = Record<string, unknown>> {
  role: string;
  homeType: string;
  user: DashboardUserPayload;
  kpis: DashboardKpi[];
  sections: TSections;
  preview?: boolean;
  generatedAt: string;
}
