import { describe, it, expect } from 'vitest';
import { ROLE_DEFINITIONS, PlatformRole } from '../roles';

describe('Role Definitions & Permitted Views', () => {
  const roles: PlatformRole[] = [
    'PLATFORM_ADMIN',
    'SUPER_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'CONSULTANT',
    'RESEARCH_ANALYST',
    'ACCOUNT_MANAGER',
    'FIRM_USER',
    'CANDIDATE',
    'COMPLIANCE_OFFICER',
  ];

  it('defines metadata for all 10 platform roles', () => {
    for (const role of roles) {
      expect(ROLE_DEFINITIONS[role]).toBeDefined();
      expect(ROLE_DEFINITIONS[role].name).toBeTruthy();
      expect(ROLE_DEFINITIONS[role].badge).toBeTruthy();
      expect(ROLE_DEFINITIONS[role].permittedViews.length).toBeGreaterThan(0);
      expect(ROLE_DEFINITIONS[role].bottomTabs.length).toBeLessThanOrEqual(4);
    }
  });

  it('restricts candidate role strictly to permitted self-service views', () => {
    const candidateViews = ROLE_DEFINITIONS.CANDIDATE.permittedViews;
    expect(candidateViews).toContain('candidate-profile');
    expect(candidateViews).toContain('consent-nda');
    expect(candidateViews).toContain('portability');
    expect(candidateViews).not.toContain('firms');
    expect(candidateViews).not.toContain('conflicts');
    expect(candidateViews).not.toContain('audit-logs');
  });

  it('grants administrative oversight to Platform Admin and Super Admin', () => {
    expect(ROLE_DEFINITIONS.SUPER_ADMIN.permittedViews).toContain('audit-logs');
    expect(ROLE_DEFINITIONS.PLATFORM_ADMIN.permittedViews).toContain('audit-logs');
    expect(ROLE_DEFINITIONS.COMPLIANCE_OFFICER.permittedViews).toContain('conflicts');
  });
});
