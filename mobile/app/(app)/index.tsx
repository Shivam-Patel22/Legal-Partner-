import React from 'react';
import { View, Text, StyleSheet, RefreshControl, ScrollView } from 'react-native';
import { Screen } from '../../src/components/common/Screen';
import { Skeleton } from '../../src/components/common/Skeleton';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { Badge } from '../../src/components/common/Badge';
import { useAuth } from '../../src/auth/authContext';
import { useWorkspaceDashboard } from '../../src/hooks/useWorkspaceDashboard';
import { ROLE_DEFINITIONS } from '../../src/shared/roles';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

// Role Dashboards
import { RecruiterHome } from '../../src/components/dashboards/RecruiterHome';
import { SeniorConsultantHome } from '../../src/components/dashboards/SeniorConsultantHome';
import { ConsultantHome } from '../../src/components/dashboards/ConsultantHome';
import { ResearchAnalystHome } from '../../src/components/dashboards/ResearchAnalystHome';
import { AccountManagerHome } from '../../src/components/dashboards/AccountManagerHome';
import { FirmUserHome } from '../../src/components/dashboards/FirmUserHome';
import { CandidateHome } from '../../src/components/dashboards/CandidateHome';
import { ComplianceHome } from '../../src/components/dashboards/ComplianceHome';
import { AdminHome } from '../../src/components/dashboards/AdminHome';

export default function HomeScreen() {
  const { user, activeRole } = useAuth();
  const { dashboard, isLoading, isRefetching, error, refetch, toggleTask } = useWorkspaceDashboard();
  const roleMeta = ROLE_DEFINITIONS[activeRole] || ROLE_DEFINITIONS.RECRUITER;

  if (isLoading && !dashboard) {
    return (
      <Screen contentContainerStyle={styles.loadingContainer}>
        <View style={styles.header}>
          <Skeleton width={120} height={24} borderRadius={12} style={{ marginBottom: 8 }} />
          <Skeleton width={200} height={32} style={{ marginBottom: 8 }} />
          <Skeleton width={160} height={18} />
        </View>
        <View style={styles.skeletonGrid}>
          <Skeleton width="48%" height={100} borderRadius={12} />
          <Skeleton width="48%" height={100} borderRadius={12} />
          <Skeleton width="48%" height={100} borderRadius={12} />
          <Skeleton width="48%" height={100} borderRadius={12} />
        </View>
        <Skeleton width="100%" height={160} borderRadius={12} style={{ marginTop: 16 }} />
        <Skeleton width="100%" height={240} borderRadius={12} style={{ marginTop: 16 }} />
      </Screen>
    );
  }

  if (error && !dashboard) {
    return (
      <Screen contentContainerStyle={styles.centerContainer}>
        <ErrorPanel
          title="Dashboard Unavailable"
          message={error.message || 'Could not load workspace metrics from server.'}
          onRetry={refetch}
        />
      </Screen>
    );
  }

  const renderRoleDashboard = () => {
    if (!dashboard) return null;

    switch (activeRole) {
      case 'RECRUITER':
        return <RecruiterHome data={dashboard} onToggleTask={toggleTask} />;
      case 'SENIOR_CONSULTANT':
        return <SeniorConsultantHome data={dashboard} />;
      case 'CONSULTANT':
        return <ConsultantHome data={dashboard} onToggleTask={toggleTask} />;
      case 'RESEARCH_ANALYST':
        return <ResearchAnalystHome data={dashboard} />;
      case 'ACCOUNT_MANAGER':
        return <AccountManagerHome data={dashboard} />;
      case 'FIRM_USER':
        return <FirmUserHome data={dashboard} />;
      case 'CANDIDATE':
        return <CandidateHome data={dashboard} />;
      case 'COMPLIANCE_OFFICER':
        return <ComplianceHome data={dashboard} />;
      case 'PLATFORM_ADMIN':
      case 'SUPER_ADMIN':
        return <AdminHome data={dashboard} />;
      default:
        return <RecruiterHome data={dashboard} onToggleTask={toggleTask} />;
    }
  };

  return (
    <Screen contentContainerStyle={styles.container}>
      <View style={styles.header}>
        <View style={styles.roleRow}>
          <Badge label={roleMeta.badge} variant="solid" size="sm" />
          <Text style={styles.roleSubtext}>Legal Partner Lateral Platform</Text>
        </View>
        <Text style={styles.userName}>{user?.fullName || 'Search Consultant'}</Text>
        <Text style={styles.roleTitle}>{roleMeta.name}</Text>
      </View>

      <ScrollView
        style={styles.scrollArea}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={colors.navy.primary}
            colors={[colors.navy.primary, colors.coral.primary]}
          />
        }
      >
        {renderRoleDashboard()}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    padding: spacing.base,
  },
  centerContainer: {
    flex: 1,
    padding: spacing.base,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.slate.border,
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
    ...typography.h2,
    color: colors.navy.primary,
  },
  roleTitle: {
    ...typography.bodySmall,
    color: colors.slate.muted,
    marginTop: 2,
  },
  scrollArea: {
    flex: 1,
  },
  skeletonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.base,
    marginTop: spacing.base,
  },
});
