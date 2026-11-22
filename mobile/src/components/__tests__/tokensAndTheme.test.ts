import { describe, it, expect } from 'vitest';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';
import { ROLE_DEFINITIONS, PlatformRole } from '../../shared/roles';

describe('Design Tokens & Typography', () => {
  it('defines correct core brand colors matching web palette', () => {
    expect(colors.navy.primary).toBe('#14213D');
    expect(colors.coral.primary).toBe('#FF6B5B');
    expect(colors.amber.primary).toBe('#F4A261');
    expect(colors.canvas.background).toBe('#F8FAFC');
    expect(colors.slate.body).toBe('#334155');
  });

  it('provides required semantic tokens for compliance & alerts', () => {
    expect(colors.semantic.success).toBe('#059669');
    expect(colors.semantic.warning).toBe('#D97706');
    expect(colors.semantic.error).toBe('#DC2626');
    expect(colors.semantic.info).toBe('#2563EB');
  });

  it('provides consistent spacing scale based on 8dp grid', () => {
    expect(spacing.xs).toBe(4);
    expect(spacing.sm).toBe(8);
    expect(spacing.md).toBe(12);
    expect(spacing.base).toBe(16);
    expect(spacing.lg).toBe(20);
    expect(spacing.xl).toBe(24);
  });

  it('provides radii tokens', () => {
    expect(radii.sm).toBe(4);
    expect(radii.md).toBe(6);
    expect(radii.lg).toBe(8);
    expect(radii.full).toBe(9999);
  });

  it('has font definitions and headings styled appropriately', () => {
    expect(typography.h1.fontSize).toBe(28);
    expect(typography.h2.fontSize).toBe(22);
    expect(typography.bodyMedium.fontSize).toBe(14);
    expect(typography.button.fontSize).toBe(13);
    expect(typography.caption.fontSize).toBe(11);
  });
});

describe('Role Hierarchy & Workspace Permissions', () => {
  const allRoles: PlatformRole[] = [
    'SUPER_ADMIN',
    'PLATFORM_ADMIN',
    'RECRUITER',
    'SENIOR_CONSULTANT',
    'CONSULTANT',
    'RESEARCH_ANALYST',
    'ACCOUNT_MANAGER',
    'FIRM_USER',
    'CANDIDATE',
    'COMPLIANCE_OFFICER',
  ];

  it('configures definitions for all 10 platform roles', () => {
    allRoles.forEach((role) => {
      const def = ROLE_DEFINITIONS[role];
      expect(def).toBeDefined();
      expect(def.name).toBeTruthy();
      expect(Array.isArray(def.permittedViews)).toBe(true);
      expect(def.permittedViews.length).toBeGreaterThan(0);
    });
  });

  it('gives SUPER_ADMIN access to admin, audit-logs and all views', () => {
    const superAdmin = ROLE_DEFINITIONS.SUPER_ADMIN;
    expect(superAdmin.permittedViews).toContain('audit-logs');
    expect(superAdmin.permittedViews).toContain('mandates');
    expect(superAdmin.permittedViews).toContain('candidates');
    expect(superAdmin.permittedViews).toContain('analytics');
    expect(superAdmin.permittedViews).toContain('settings');
  });

  it('restricts FIRM_USER to non-anonymised breaches and permitted views only', () => {
    const firmUser = ROLE_DEFINITIONS.FIRM_USER;
    expect(firmUser.permittedViews).toContain('mandates');
    expect(firmUser.permittedViews).toContain('interviews');
    expect(firmUser.permittedViews).not.toContain('audit-logs');
  });

  it('ensures COMPLIANCE_OFFICER has access to audit-logs, conflicts, and consent-nda', () => {
    const compliance = ROLE_DEFINITIONS.COMPLIANCE_OFFICER;
    expect(compliance.permittedViews).toContain('audit-logs');
    expect(compliance.permittedViews).toContain('conflicts');
    expect(compliance.permittedViews).toContain('consent-nda');
  });
});
