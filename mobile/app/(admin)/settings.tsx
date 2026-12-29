import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList } from '../../src/utils/adminDataFormatters';
import { colors } from '../../src/theme/tokens';

interface SettingRow { _id?: string; key?: string; label?: string; value?: unknown; category?: string; }

export default function AdminPlatformSettingsScreen() {
  const q = useQuery({ queryKey: ['admin-platform-settings'], queryFn: () => apiClient(ENDPOINTS.ADMIN_SETTINGS) });
  const settings = extractAdminList<SettingRow>(q.data?.data);

  return (
    <AdminModuleShell
      title="Platform Settings"
      subtitle="Global configuration (read-only safe view; secrets hidden)"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {settings.length === 0 ? (
        <EmptyState title="No platform settings" description="Global configuration entries appear here." />
      ) : settings.map((s, idx) => (
        <Card key={s._id || s.key || String(idx)} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{s.label || s.key || 'Setting'}</Text>
            <Text style={styles.cat}>{s.category || 'GENERAL'}</Text>
          </View>
          <Text style={styles.meta}>
            Value: {typeof s.value === 'object' ? 'Configured' : String(s.value ?? '—')}
          </Text>
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.slate.dark },
  cat: { fontSize: 10, fontWeight: '700', color: colors.brand.cyanDark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
