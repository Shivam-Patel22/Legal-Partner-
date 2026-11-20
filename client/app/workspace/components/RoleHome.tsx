'use client';

import { RoleDashboard } from './RoleDashboard';
import { AdminHome } from './dashboards/AdminHome';
import { ResearchAnalystHome } from './dashboards/ResearchAnalystHome';
import { AccountManagerHome } from './dashboards/AccountManagerHome';
import { FirmUserHome } from './dashboards/FirmUserHome';
import { CandidateHome } from './dashboards/CandidateHome';
import { ComplianceHome } from './dashboards/ComplianceHome';
import { RoleHomeProps } from './dashboards/types';

export function RoleHome(props: RoleHomeProps) {
  // Feature flag check (default ON unless explicitly set to 'false' or '0')
  const featureRoleHomes =
    process.env.NEXT_PUBLIC_FEATURE_ROLE_HOMES !== 'false' &&
    process.env.NEXT_PUBLIC_FEATURE_ROLE_HOMES !== '0';

  if (!featureRoleHomes) {
    return <RoleDashboard {...props} />;
  }

  // Recruiter, Senior Consultant, and Consultant keep the existing RoleDashboard exactly as today
  switch (props.activeRole) {
    case 'RECRUITER':
    case 'SENIOR_CONSULTANT':
    case 'CONSULTANT':
      return <RoleDashboard {...props} />;

    case 'PLATFORM_ADMIN':
    case 'SUPER_ADMIN':
      return <AdminHome {...props} />;

    case 'RESEARCH_ANALYST':
      return <ResearchAnalystHome {...props} />;

    case 'ACCOUNT_MANAGER':
      return <AccountManagerHome {...props} />;

    case 'FIRM_USER':
      return <FirmUserHome {...props} />;

    case 'CANDIDATE':
      return <CandidateHome {...props} />;

    case 'COMPLIANCE_OFFICER':
      return <ComplianceHome {...props} />;

    default:
      return <RoleDashboard {...props} />;
  }
}
