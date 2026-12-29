import React, { useState } from 'react';
import { Text, View, StyleSheet, Pressable } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { colors, radii, spacing } from '../../src/theme/tokens';

interface BlogRow { _id: string; title: string; category?: string; status?: string; publishedAt?: string; createdAt?: string; }
interface FaqRow { _id: string; question: string; category?: string; isEnabled?: boolean; }

export default function AdminCmsScreen() {
  const [tab, setTab] = useState<'blog' | 'faqs'>('blog');
  const blogQ = useQuery({ queryKey: ['admin-cms-blog'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_BLOG) });
  const faqQ = useQuery({ queryKey: ['admin-cms-faqs'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_FAQS) });

  const blogs = extractAdminList<BlogRow>(blogQ.data?.data);
  const faqs = extractAdminList<FaqRow>(faqQ.data?.data);

  return (
    <AdminModuleShell
      title="CMS Management"
      subtitle="Published blog articles & FAQ knowledge base"
      isLoading={tab === 'blog' ? blogQ.isLoading : faqQ.isLoading}
      error={tab === 'blog' ? (blogQ.data && !blogQ.data.success ? blogQ.data.error?.message : null) : (faqQ.data && !faqQ.data.success ? faqQ.data.error?.message : null)}
      refreshing={blogQ.isRefetching || faqQ.isRefetching}
      onRefresh={() => { void blogQ.refetch(); void faqQ.refetch(); }}
    >
      <View style={styles.row}>
        {(['blog', 'faqs'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.chip, tab === t && styles.chipActive]}>
            <Text style={[styles.chipText, tab === t && styles.chipTextActive]}>
              {t === 'blog' ? `Blog (${blogs.length})` : `FAQs (${faqs.length})`}
            </Text>
          </Pressable>
        ))}
      </View>

      {tab === 'blog' ? (
        blogs.length === 0 ? (
          <EmptyState title="No blog posts" description="CMS blog entries will appear here." />
        ) : blogs.map((b) => (
          <Card key={b._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{b.title}</Text>
              <AdminStatusBadge status={b.status || 'PUBLISHED'} />
            </View>
            <Text style={styles.meta}>{b.category || 'General'} · {formatDateShort(b.publishedAt || b.createdAt)}</Text>
          </Card>
        ))
      ) : (
        faqs.length === 0 ? (
          <EmptyState title="No FAQs found" description="CMS FAQ records will appear here." />
        ) : faqs.map((f) => (
          <Card key={f._id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{f.question}</Text>
              <AdminStatusBadge status={f.isEnabled === false ? 'INACTIVE' : 'ACTIVE'} />
            </View>
            <Text style={styles.meta}>{f.category || 'General'}</Text>
          </Card>
        ))
      )}
    </AdminModuleShell>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: spacing.xs },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 6, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  card: { gap: 4 },
  title: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
