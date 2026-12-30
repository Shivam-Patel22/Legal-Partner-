import { describe, it, expect } from 'vitest';
import { colors, radii, spacing } from '../../theme/tokens';
import { fontFamilies, typography } from '../../theme/typography';
import { ROLE_DEFINITIONS, PlatformRole } from '../../shared/roles';

describe('Design Tokens & Typography', () => {
  it('defines correct core brand colors matching website editorial palette (client/styles/tokens.css)', () => {
    expect(colors.editorial.background).toBe('#F7F4EF');
    expect(colors.editorial.surface).toBe('#EFEBE5');
    expect(colors.editorial.card).toBe('#FFFFFF');
    expect(colors.editorial.inverse).toBe('#080808');
    expect(colors.editorial.text).toBe('#414141');
    expect(colors.editorial.muted).toBe('#5C5A55');
    expect(colors.editorial.border).toBe('#DCD8D1');
    expect(colors.editorial.accent).toBe('#438E91');
    expect(colors.editorial.primaryHighlight).toBe('#357679');

    // Backward-compatible token mappings
    expect(colors.navy.primary).toBe('#080808');
    expect(colors.coral.primary).toBe('#438E91');
    expect(colors.canvas.background).toBe('#F7F4EF');
    expect(colors.slate.body).toBe('#414141');
    expect(colors.slate.border).toBe('#DCD8D1');
  });

  it('provides required semantic tokens for compliance & alerts', () => {
    expect(colors.semantic.success).toBe('#059669');
    expect(colors.semantic.warning).toBe('#D97706');
    expect(colors.semantic.error).toBe('#DC2626');
    expect(colors.semantic.info).toBe('#438E91');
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
    expect(radii['2xl']).toBe(16);
    expect(radii.full).toBe(9999);
  });

  it('maps typography styles exclusively to loaded Inter font families', () => {
    expect(fontFamilies.regular).toBe('Inter_400Regular');
    expect(fontFamilies.medium).toBe('Inter_500Medium');
    expect(fontFamilies.semiBold).toBe('Inter_600SemiBold');
    expect(fontFamilies.bold).toBe('Inter_700Bold');
    expect(fontFamilies.extraBold).toBe('Inter_800ExtraBold');

    expect(typography.h1.fontFamily).toBe(fontFamilies.bold);
    expect(typography.h1.fontSize).toBe(28);
    expect(typography.h2.fontFamily).toBe(fontFamilies.bold);
    expect(typography.h2.fontSize).toBe(22);
    expect(typography.h3.fontFamily).toBe(fontFamilies.semiBold);
    expect(typography.bodyMedium.fontFamily).toBe(fontFamilies.regular);
    expect(typography.bodyMedium.fontSize).toBe(14);
    expect(typography.button.fontFamily).toBe(fontFamilies.semiBold);
    expect(typography.button.fontSize).toBe(14);
    expect(typography.caption.fontFamily).toBe(fontFamilies.medium);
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
