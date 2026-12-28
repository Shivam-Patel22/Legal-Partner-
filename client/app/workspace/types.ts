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
  companyId?: string;
  firmId?: string;
  firmName?: string;
}
