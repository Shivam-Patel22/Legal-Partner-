import React, { useState } from 'react';
import { Text, View, StyleSheet } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { colors, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface EnquiryRow { _id: string; name?: string; email?: string; subject?: string; message?: string; status?: string; createdAt?: string; }

export default function AdminInquiriesScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const q = useQuery({ queryKey: ['admin-enquiries'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_ENQUIRIES) });
  const enquiries = extractAdminList<EnquiryRow>(q.data?.data);

  const markResolved = async (row: EnquiryRow) => {
    setBusyId(row._id);
    setNotice(null);
    try {
      const res = await apiClient.patch(ENDPOINTS.CMS_ADMIN_ENQUIRY_BY_ID(row._id), { status: 'RESOLVED' });
      if (res.success) {
        setNotice('Inquiry marked resolved.');
        await queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      } else {
        setNotice(res.error?.message || 'Unable to update inquiry.');
      }
    } finally { setBusyId(null); }
  };

  return (
    <AdminModuleShell
      title="Inquiries"
      subtitle="Contact form enquiries & resolution status"
      isLoading={q.isLoading}
      error={q.data && !q.data.success ? q.data.error?.message : null}
      refreshing={q.isRefetching}
      onRefresh={() => void q.refetch()}
    >
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {enquiries.length === 0 ? (
        <EmptyState title="No inquiries" description="Incoming website enquiries appear here." />
      ) : enquiries.map((e) => (
        <Card key={e._id} style={styles.card}>
          <View style={styles.row}>
            <Text style={styles.title}>{e.subject || e.name || 'Enquiry'}</Text>
            <AdminStatusBadge status={e.status || 'NEW'} />
          </View>
          <Text style={styles.meta}>{e.name || 'Visitor'} · {e.email || '—'} · {formatDateShort(e.createdAt)}</Text>
          {e.message ? <Text style={styles.body} numberOfLines={3}>{e.message}</Text> : null}
          {(e.status || '').toUpperCase() !== 'RESOLVED' ? (
            <Button label="Mark Resolved" variant="outline" size="sm" loading={busyId === e._id} onPress={() => void markResolved(e)} />
          ) : null}
        </Card>
      ))}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  card: { gap: 4 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { flex: 1, fontSize: 13, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
  body: { fontSize: 12, color: colors.slate.body },
});
