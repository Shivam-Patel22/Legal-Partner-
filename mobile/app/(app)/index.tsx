import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { KpiCard } from '../../src/components/common/KpiCard';
import { Badge } from '../../src/components/common/Badge';
import { useAuth } from '../../src/auth/authContext';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function HomeScreen() {
  const { user, activeRole } = useAuth();
  const roleMeta = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.RECRUITER;

  return (
    <Screen
      scrollable
      contentContainerStyle={styles.container}
    >
      <View style={styles.header}>
        <View style={styles.roleRow}>
          <Badge label={roleMeta.badge} tone="navy" variant="solid" />
          <Text style={styles.roleSubtext}>Internal Platform</Text>
        </View>
        <Text style={styles.userName}>{user?.fullName || 'Search Consultant'}</Text>
        <Text style={styles.roleTitle}>{roleMeta.name}</Text>
      </View>

      <View style={styles.kpiRow}>
        <KpiCard
          label="Active Pipeline"
          value="18"
          helper="Candidates in discovery"
          tone="accent"
        />
        <KpiCard
          label="Retained Mandates"
          value="6"
          helper="4 Tier-1 City firms"
          tone="neutral"
        />
      </View>

      <Card style={styles.welcomeCard}>
        <Text style={styles.welcomeTitle}>Phase 1 Mobile Foundation Active</Text>
        <Text style={styles.welcomeDescription}>
          The Legal Partner native mobile runtime is verified. Core tokens, typography, typed API client, secure credential store, and role-based shell navigation are operational.
        </Text>
        <View style={styles.scopeMeta}>
          <Text style={styles.scopeMetaLabel}>Effective Role Scope:</Text>
          <Text style={styles.scopeMetaValue}>{activeRole}</Text>
        </View>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
  },
  header: {
    marginBottom: spacing.base,
  },
  roleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  roleSubtext: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  userName: {
    ...typography.h1,
    color: colors.navy.primary,
  },
  roleTitle: {
    ...typography.bodyMedium,
    color: colors.slate.muted,
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.base,
  },
  welcomeCard: {
    padding: spacing.base,
  },
  welcomeTitle: {
    ...typography.h3,
    color: colors.navy.primary,
    marginBottom: spacing.xs,
  },
  welcomeDescription: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  scopeMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
  },
  scopeMetaLabel: {
    ...typography.caption,
    color: colors.slate.muted,
  },
  scopeMetaValue: {
    ...typography.mono,
    color: colors.navy.primary,
  },
});
