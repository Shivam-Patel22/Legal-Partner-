export type HomeType =
  | 'admin'
  | 'research_analyst'
  | 'account_manager'
  | 'firm_user'
  | 'candidate'
  | 'compliance';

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

export interface RoleDashboardResponse<TSections = Record<string, unknown>> {
  role: string;
  homeType: HomeType;
  user: DashboardUserPayload;
  kpis: DashboardKpi[];
  sections: TSections;
  preview?: boolean;
  generatedAt: string;
}
