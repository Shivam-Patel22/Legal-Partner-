import React from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList } from '../../src/utils/adminDataFormatters';
import { colors } from '../../src/theme/tokens';

interface RoleRow { _id?: string; role?: string; name?: string; description?: string; permissions?: string[]; }

export default function AdminRolesScreen() {
  const q = useQuery({ queryKey: ['admin-roles'], queryFn: () => apiClient(ENDPOINTS.ADMIN_ROLES) });
  const roles = extractAdminList<RoleRow>(q.data?.data);

  return (
    <AdminModuleShell
      title="Roles & Permissions"
      subtitle="Platform role hierarchy (read-only safety view)"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {roles.length === 0 ? (
        <EmptyState title="No roles loaded" description="Platform roles and permissions appear here." />
      ) : roles.map((r, idx) => (
        <Card key={r._id || r.role || r.name || String(idx)} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{r.name || r.role || 'Role'}</Text>
            <Badge label={`${r.permissions?.length ?? 0} perms`} tone="info" size="sm" />
          </View>
          {r.description ? <Text style={styles.meta}>{r.description}</Text> : null}
          {r.permissions && r.permissions.length > 0 ? (
            <Text style={styles.meta} numberOfLines={3}>{r.permissions.join(', ')}</Text>
          ) : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
