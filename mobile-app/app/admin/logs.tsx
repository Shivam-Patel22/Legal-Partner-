import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton } from '@/components/common/Buttons';
import { EmptyState, ErrorMessage, FeatureCard, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface AuditLogEntry {
  _id: string;
  action: string;
  userEmail?: string;
  userRole?: string;
  resource?: string;
  status?: string;
  createdAt?: string;
}

export default function AdminLogsScreen() {
  const [search, setSearch] = useState('');
  const [verifyMsg, setVerifyMsg] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const query = useQuery({
    queryKey: ['admin-audit-logs'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.ADMIN_AUDIT_LOGS),
  });

  const logs = extractList<AuditLogEntry>(query.data?.data).filter((l) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      l.action.toLowerCase().includes(q) ||
      (l.userEmail || '').toLowerCase().includes(q) ||
      (l.resource || '').toLowerCase().includes(q)
    );
  });

  const verifyIntegrity = async () => {
    setVerifying(true);
    try {
      const res = await apiClient<{ verified?: boolean; chainState?: string }>(
        ENDPOINTS.ADMIN_AUDIT_LOGS_VERIFY,
        { method: 'POST' }
      );
      if (res.success && res.data) {
        setVerifyMsg(
          `Integrity: ${res.data.verified ? 'VERIFIED' : 'CHECK FAILED'} (${res.data.chainState || 'OK'})`
        );
      }
    } finally {
      setVerifying(false);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Activity & Audit Logs" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        <PrimaryButton label="Verify Audit Chain Integrity" onPress={verifyIntegrity} loading={verifying} />
        {verifyMsg ? (
          <View style={styles.verifyBox}>
            <Text style={styles.verifyText}>{verifyMsg}</Text>
          </View>
        ) : null}

        <CustomTextInput label="Filter Logs" value={search} onChangeText={setSearch} placeholder="Action, actor, resource..." />

        {query.isLoading ? (
          <LoadingIndicator label="Loading audit logs..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage message={query.data.error?.message || 'Failed to load logs.'} onRetry={() => query.refetch()} />
        ) : logs.length === 0 ? (
          <EmptyState title="No audit logs" description="Recorded platform events appear here." />
        ) : (
          logs.slice(0, 50).map((log) => (
            <FeatureCard
              key={log._id}
              title={log.action}
              subtitle={`${log.userEmail || 'System'} (${log.userRole || 'N/A'}) • ${log.resource || ''}`}
              meta={log.status || log.createdAt}
            />
          ))
        )}
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  verifyBox: { backgroundColor: colors.infoBg, borderRadius: radii.md, padding: spacing.md, marginVertical: spacing.md },
  verifyText: { ...typography.bodySm, color: colors.info },
});
