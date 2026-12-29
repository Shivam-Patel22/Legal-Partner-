import React, { useState } from 'react';
import { Text, View, StyleSheet, Pressable, Alert } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AdminModuleShell } from '../../src/components/admin/AdminListScreen';
import { AdminStatusBadge } from '../../src/components/admin/AdminStatusBadge';
import { Card } from '../../src/components/common/Card';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { extractAdminList, formatDateShort } from '../../src/utils/adminDataFormatters';
import { validateCmsBlogInput, validateCmsFaqInput } from '../../src/utils/adminParityValidators';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

interface BlogRow { _id: string; title: string; category?: string; status?: string; publishedAt?: string; createdAt?: string; }
interface FaqRow { _id: string; question: string; answer?: string; category?: string; isEnabled?: boolean; }

export default function AdminCmsScreen() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<'blog' | 'faqs'>('blog');
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('General');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const blogQ = useQuery({ queryKey: ['admin-cms-blog'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_BLOG) });
  const faqQ = useQuery({ queryKey: ['admin-cms-faqs'], queryFn: () => apiClient(ENDPOINTS.CMS_ADMIN_FAQS) });

  const blogs = extractAdminList<BlogRow>(blogQ.data?.data);
  const faqs = extractAdminList<FaqRow>(faqQ.data?.data);

  const handleCreate = async () => {
    if (saving) return;
    setNotice(null);
    if (tab === 'blog') {
      const err = validateCmsBlogInput({ title });
      if (err) { setNotice(err); return; }
      setSaving(true);
      try {
        const res = await apiClient.post(ENDPOINTS.CMS_ADMIN_BLOG, {
          title: title.trim(),
          category: category.trim() || 'General',
          status: 'DRAFT',
        });
        if (res.success) {
          setTitle(''); setShowForm(false); setNotice('Blog draft created.');
          await queryClient.invalidateQueries({ queryKey: ['admin-cms-blog'] });
        } else { setNotice(res.error?.message || 'Unable to create blog post.'); }
      } finally { setSaving(false); }
    } else {
      const err = validateCmsFaqInput({ question: title, answer });
      if (err) { setNotice(err); return; }
      setSaving(true);
      try {
        const res = await apiClient.post(ENDPOINTS.CMS_ADMIN_FAQS, {
          question: title.trim(),
          answer: answer.trim(),
          category: category.trim() || 'General',
          isEnabled: true,
        });
        if (res.success) {
          setTitle(''); setAnswer(''); setShowForm(false); setNotice('FAQ created.');
          await queryClient.invalidateQueries({ queryKey: ['admin-cms-faqs'] });
        } else { setNotice(res.error?.message || 'Unable to create FAQ.'); }
      } finally { setSaving(false); }
    }
  };

  const toggleBlog = (b: BlogRow) => {
    const next = (b.status || '').toUpperCase() === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    Alert.alert(`${next === 'PUBLISHED' ? 'Publish' : 'Unpublish'} Post`, b.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          const res = await apiClient.patch(ENDPOINTS.CMS_ADMIN_BLOG_BY_ID(b._id), { status: next });
          if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-cms-blog'] });
          else setNotice(res.error?.message || 'Unable to update post.');
        },
      },
    ]);
  };

  const toggleFaq = (f: FaqRow) => {
    const next = f.isEnabled === false;
    Alert.alert(`${next ? 'Enable' : 'Disable'} FAQ`, f.question, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          const res = await apiClient.patch(ENDPOINTS.CMS_ADMIN_FAQ_BY_ID(f._id), { isEnabled: next });
          if (res.success) await queryClient.invalidateQueries({ queryKey: ['admin-cms-faqs'] });
          else setNotice(res.error?.message || 'Unable to update FAQ.');
        },
      },
    ]);
  };

  return (
    <AdminModuleShell
      title="CMS Management"
      subtitle="Create, publish & manage blog posts and FAQs"
      isLoading={tab === 'blog' ? blogQ.isLoading : faqQ.isLoading}
      error={tab === 'blog' ? (blogQ.data && !blogQ.data.success ? blogQ.data.error?.message : null) : (faqQ.data && !faqQ.data.success ? faqQ.data.error?.message : null)}
      refreshing={blogQ.isRefetching || faqQ.isRefetching}
      onRefresh={() => { void blogQ.refetch(); void faqQ.refetch(); }}
    >
      <View style={styles.rowBetween}>
        <View style={styles.row}>
          {(['blog', 'faqs'] as const).map((t) => (
            <Pressable key={t} onPress={() => { setTab(t); setShowForm(false); setNotice(null); }} style={[styles.chip, tab === t && styles.chipActive]}>
              <Text style={[styles.chipText, tab === t && styles.chipTextActive]}>
                {t === 'blog' ? `Blog (${blogs.length})` : `FAQs (${faqs.length})`}
              </Text>
            </Pressable>
          ))}
        </View>
        <Button label={showForm ? 'Close' : 'Add'} size="sm" variant="secondary" onPress={() => setShowForm((v) => !v)} />
      </View>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {showForm ? (
        <Card style={styles.card}>
          <TextField label={tab === 'blog' ? 'Blog Title *' : 'Question *'} value={title} onChangeText={setTitle} placeholder={tab === 'blog' ? 'Enter title...' : 'Enter FAQ question...'} />
          {tab === 'faqs' ? (
            <TextField label="Answer *" value={answer} onChangeText={setAnswer} multiline numberOfLines={3} placeholder="Enter answer..." />
          ) : null}
          <TextField label="Category" value={category} onChangeText={setCategory} placeholder="General" />
          <Button label={saving ? 'Saving...' : 'Save'} onPress={handleCreate} loading={saving} />
        </Card>
      ) : null}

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
            <Button
              label={(b.status || '').toUpperCase() === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
              variant="outline"
              size="sm"
              onPress={() => toggleBlog(b)}
            />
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
            <Button
              label={f.isEnabled === false ? 'Enable' : 'Disable'}
              variant="outline"
              size="sm"
              onPress={() => toggleFaq(f)}
            />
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
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontWeight: '600' },
  card: { gap: spacing.xs },
  title: { flex: 1, fontSize: 13, fontWeight: '700', color: colors.slate.dark },
  meta: { fontSize: 11, color: colors.slate.muted },
});
