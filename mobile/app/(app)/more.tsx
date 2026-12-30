import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter, Href } from 'expo-router';
import {
  Calendar,
  FileCheck,
  ShieldAlert,
  Scale,
  BarChart3,
  FileText,
  Settings,
  LogOut,
  ChevronRight,
  Shield,
  UserCheck,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { Badge } from '../../src/components/common/Badge';
import { BottomSheet } from '../../src/components/common/BottomSheet';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS, PlatformRole } from '../../src/shared/roles';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

const ALL_ROLES: PlatformRole[] = [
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

export default function MoreScreen() {
  const router = useRouter();
  const { user, actualRole, activeRole, switchActiveRole, logout } = useAuth();
  const [roleSheetVisible, setRoleSheetVisible] = useState(false);
  const [switchingRole, setSwitchingRole] = useState(false);

  const isAdmin = actualRole === 'SUPER_ADMIN' || actualRole === 'PLATFORM_ADMIN';
  const roleMeta = ROLE_DEFINITIONS[activeRole];

  const secondaryNavigation: Array<{
    label: string;
    view: string;
    href: Href;
    icon: React.ReactNode;
  }> = [
    { label: 'Interviews & Calendar', view: 'interviews', href: '/(app)/interviews', icon: <Calendar size={18} color={colors.navy.primary} /> },
    { label: 'Consent & NDA Register', view: 'consent-nda', href: '/(app)/consent-nda', icon: <FileCheck size={18} color={colors.navy.primary} /> },
    { label: 'Lateral Conflict Clearance', view: 'conflicts', href: '/(app)/conflicts', icon: <ShieldAlert size={18} color={colors.navy.primary} /> },
    { label: 'Portability Model (10D)', view: 'portability', href: '/(app)/portability', icon: <Scale size={18} color={colors.navy.primary} /> },
    { label: 'Market Analytics', view: 'analytics', href: '/(app)/analytics', icon: <BarChart3 size={18} color={colors.navy.primary} /> },
    { label: 'SRA Audit Logs', view: 'audit-logs', href: '/(app)/audit-logs', icon: <FileText size={18} color={colors.navy.primary} /> },
    { label: 'Settings & Compliance', view: 'settings', href: '/(app)/settings', icon: <Settings size={18} color={colors.navy.primary} /> },
  ].filter((item) => roleMeta?.permittedViews.includes(item.view as any));

  return (
    <Screen scrollable contentContainerStyle={styles.container}>
      <Card style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {user?.fullName?.slice(0, 2).toUpperCase() || 'LP'}
            </Text>
          </View>
          <View style={styles.profileMeta}>
            <Text style={styles.userName}>{user?.fullName || 'Search Consultant'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'authenticated@legalpartner.com'}</Text>
            <View style={styles.badgeRow}>
              <Badge label={actualRole} tone="navy" variant="solid" />
              {isAdmin && activeRole !== actualRole && (
                <Badge label={`Scoped: ${activeRole}`} tone="accent" variant="subtle" />
              )}
            </View>
          </View>
        </View>

        {isAdmin && (
          <Button
            label="Switch Active Role Scope"
            onPress={() => setRoleSheetVisible(true)}
            variant="outline"
            size="sm"
            icon={<Shield size={14} color={colors.navy.primary} />}
            style={styles.scopeButton}
          />
        )}
      </Card>

      <Text style={styles.sectionHeading}>Permitted Workspace Views</Text>
      <Card style={styles.menuCard}>
        {secondaryNavigation.map((item, index) => (
          <Pressable
            key={item.view}
            onPress={() => router.push(item.href)}
            style={[
              styles.menuItem,
              index < secondaryNavigation.length - 1 && styles.menuItemBorder,
            ]}
            accessibilityRole="button"
          >
            <View style={styles.menuLeft}>
              <View style={styles.menuIconWrapper}>{item.icon}</View>
              <Text style={styles.menuLabel}>{item.label}</Text>
            </View>
            <ChevronRight size={18} color={colors.slate.muted} />
          </Pressable>
        ))}
      </Card>

      {isAdmin && (
        <>
          <Text style={styles.sectionHeading}>Platform Governance</Text>
          <Card style={styles.menuCard}>
            <Pressable
              onPress={() => router.push('/(app)/admin/access-requests')}
              style={styles.menuItem}
              accessibilityRole="button"
            >
              <View style={styles.menuLeft}>
                <View style={styles.menuIconWrapper}>
                  <UserCheck size={18} color={colors.navy.primary} />
                </View>
                <Text style={styles.menuLabel}>Access Requests & User Approval</Text>
              </View>
              <ChevronRight size={18} color={colors.slate.muted} />
            </Pressable>
          </Card>
        </>
      )}

      <Button
        label="Sign Out"
        onPress={logout}
        variant="danger"
        icon={<LogOut size={16} color={colors.white} />}
        style={styles.logoutButton}
      />

      {/* Role Switcher Sheet */}
      <BottomSheet
        visible={roleSheetVisible}
        onClose={() => setRoleSheetVisible(false)}
        title="Active Role Scope Switcher"
      >
        <Text style={styles.sheetDescription}>
          Select a role to inspect its personalized dashboard and permission boundaries.
        </Text>
        <View style={styles.roleList}>
          {ALL_ROLES.map((role) => (
            <Pressable
              key={role}
              disabled={switchingRole}
              onPress={async () => {
                if (switchingRole) return;
                setSwitchingRole(true);
                try {
                  await switchActiveRole(role);
                  setRoleSheetVisible(false);
                } finally {
                  setSwitchingRole(false);
                }
              }}
              style={[
                styles.roleOption,
                activeRole === role && styles.roleOptionActive,
              ]}
            >
              <View>
                <Text
                  style={[
                    styles.roleOptionName,
                    activeRole === role && styles.roleOptionTextActive,
                  ]}
                >
                  {ROLE_DEFINITIONS[role].name}
                </Text>
                <Text style={styles.roleOptionMeta}>{role}</Text>
              </View>
              {activeRole === role && (
                <Badge label="ACTIVE" tone="accent" variant="solid" />
              )}
            </Pressable>
          ))}
        </View>
      </BottomSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
  },
  profileCard: {
    padding: spacing.base,
    marginBottom: spacing.base,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.navy.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.h3,
    color: colors.white,
    fontFamily: 'Inter_700Bold',
  },
  profileMeta: {
    flex: 1,
  },
  userName: {
    ...typography.h3,
    color: colors.navy.primary,
  },
  userEmail: {
    ...typography.caption,
    color: colors.slate.muted,
    marginBottom: spacing.xs,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  scopeButton: {
    marginTop: spacing.md,
  },
  sectionHeading: {
    ...typography.caption,
    fontFamily: 'Inter_700Bold',
    color: colors.slate.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  menuCard: {
    padding: 0,
    marginBottom: spacing.xl,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  menuIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuLabel: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.slate.dark,
  },
  logoutButton: {
    marginTop: spacing.base,
  },
  sheetDescription: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginBottom: spacing.md,
  },
  roleList: {
    gap: spacing.xs,
  },
  roleOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.canvas.cool,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  roleOptionActive: {
    backgroundColor: 'rgba(255, 107, 91, 0.08)',
    borderColor: colors.coral.primary,
  },
  roleOptionName: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_600SemiBold',
    color: colors.navy.primary,
  },
  roleOptionTextActive: {
    color: colors.coral.primary,
  },
  roleOptionMeta: {
    ...typography.monoBadge,
    color: colors.slate.muted,
    fontSize: 9,
    marginTop: 2,
  },
});
