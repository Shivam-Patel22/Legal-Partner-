import React, { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatDateShort, formatDateTime } from '@/components/admin/dataFormatters';
import { normalizeStatus } from '@/components/admin/statusUtils';
import { CustomTextInput } from '@/components/forms/Inputs';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { CustomModal } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface EnquiryItem {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
  subject?: string;
  message?: string;
  status: string;
  internalNotes?: string;
  createdAt?: string;
  updatedAt?: string;
}

const INQUIRY_FILTERS = ['ALL', 'NEW', 'IN_PROGRESS', 'RESOLVED', 'ARCHIVED'] as const;

export default function AdminInquiriesScreen() {
  const queryClient = useQueryClient();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<(typeof INQUIRY_FILTERS)[number]>('ALL');
  const [selected, setSelected] = useState<EnquiryItem | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['admin-enquiries'],
    queryFn: () => apiClient<unknown>(ENDPOINTS.CMS_ADMIN_ENQUIRIES),
  });

  const list = useMemo(() => {
    const items = extractList<EnquiryItem>(query.data?.data);
    if (statusFilter === 'ALL') return items;
    return items.filter((e) => normalizeStatus(e.status) === statusFilter);
  }, [query.data, statusFilter]);

  const openDetail = (item: EnquiryItem) => {
    setSelected(item);
    setInternalNotes(item.internalNotes || '');
    setError(null);
  };

  const updateEnquiry = async (
    id: string,
    status: 'IN_PROGRESS' | 'RESOLVED' | 'ARCHIVED',
    notes?: string
  ) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await apiClient<EnquiryItem>(ENDPOINTS.CMS_ADMIN_ENQUIRY_BY_ID(id), {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          internalNotes: notes?.trim() ? notes.trim() : undefined,
        }),
      });
      if (!res.success) {
        setError(res.error?.message || 'Failed to update inquiry.');
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-enquiries'] });
      if (selected && selected._id === id) {
        setSelected(res.data || { ...selected, status, internalNotes: notes });
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Contact Inquiries" showBack rightAction={<AdminModuleMenuButton />} />
      <ScrollView contentContainerStyle={styles.scroll}>
        {error ? <ErrorMessage message={error} /> : null}

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {INQUIRY_FILTERS.map((st) => {
            const active = statusFilter === st;
            return (
              <Pressable
                key={st}
                onPress={() => setStatusFilter(st)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {st.replace(/_/g, ' ')}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {query.isLoading ? (
          <LoadingIndicator label="Loading inquiries..." />
        ) : query.data && !query.data.success ? (
          <ErrorMessage
            message={query.data.error?.message || 'Failed to load inquiries.'}
            onRetry={() => query.refetch()}
          />
        ) : list.length === 0 ? (
          <EmptyState title="No contact inquiries" description="Website enquiries appear here." />
        ) : (
          list.map((e) => {
            const status = normalizeStatus(e.status, 'NEW');
            return (
              <Pressable
                key={e._id}
                onPress={() => openDetail(e)}
                style={({ pressed }) => [styles.card, pressed && styles.pressed]}
              >
                <View style={styles.headerRow}>
                  <Text style={styles.subject} numberOfLines={2}>
                    {e.subject || 'General Inquiry'}
                  </Text>
                  <StatusBadge status={status} />
                </View>

                <Text style={styles.senderName}>{e.name || 'Unnamed Sender'}</Text>
                {e.email ? (
                  <View style={styles.emailHighlight}>
                    <Text style={styles.emailText} selectable>
                      {e.email}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.metaRow}>
                  {e.phone ? <Text style={styles.meta}>{e.phone}</Text> : null}
                  <Text style={styles.meta}>{formatDateShort(e.createdAt)}</Text>
                </View>

                {e.message ? (
                  <Text style={styles.msg} numberOfLines={3}>
                    {e.message}
                  </Text>
                ) : null}

                {status !== 'RESOLVED' && status !== 'ARCHIVED' ? (
                  <View style={styles.row}>
                    {status !== 'IN_PROGRESS' ? (
                      <SecondaryButton
                        label="In Progress"
                        disabled={busyId === e._id}
                        onPress={() => updateEnquiry(e._id, 'IN_PROGRESS')}
                        style={styles.flexBtn}
                      />
                    ) : null}
                    <PrimaryButton
                      label="Resolve"
                      loading={busyId === e._id}
                      onPress={() => updateEnquiry(e._id, 'RESOLVED')}
                      style={styles.flexBtn}
                    />
                  </View>
                ) : null}
              </Pressable>
            );
          })
        )}
      </ScrollView>

      <CustomModal
        visible={Boolean(selected)}
        title={selected?.subject || 'Inquiry Details'}
        onClose={() => setSelected(null)}
      >
        {selected ? (
          <ScrollView style={styles.modalScroll}>
            <View style={styles.modalTopRow}>
              <Text style={styles.modalId}>ID: {selected._id.slice(-8).toUpperCase()}</Text>
              <StatusBadge status={normalizeStatus(selected.status, 'NEW')} />
            </View>

            <Text style={styles.detailLabel}>SENDER NAME</Text>
            <Text style={styles.detailValue}>{selected.name || 'Unavailable'}</Text>

            <Text style={[styles.detailLabel, styles.topSpace]}>EMAIL ADDRESS</Text>
            <Text style={styles.emailText} selectable>
              {selected.email || 'Unavailable'}
            </Text>

            {selected.phone ? (
              <>
                <Text style={[styles.detailLabel, styles.topSpace]}>CONTACT NUMBER</Text>
                <Text style={styles.detailValue} selectable>
                  {selected.phone}
                </Text>
              </>
            ) : null}

            <Text style={[styles.detailLabel, styles.topSpace]}>SUBMITTED</Text>
            <Text style={styles.detailValue}>{formatDateTime(selected.createdAt)}</Text>

            <Text style={[styles.detailLabel, styles.topSpace]}>MESSAGE</Text>
            <Text style={styles.fullMessage}>{selected.message || 'No message body.'}</Text>

            <View style={styles.contactActions}>
              {selected.email ? (
                <SecondaryButton
                  label="Email Sender"
                  onPress={() => Linking.openURL(`mailto:${selected.email}`)}
                  style={styles.flexBtn}
                />
              ) : null}
              {selected.phone ? (
                <SecondaryButton
                  label="Call Sender"
                  onPress={() => Linking.openURL(`tel:${selected.phone}`)}
                  style={styles.flexBtn}
                />
              ) : null}
            </View>

            <View style={styles.topSpace}>
              <CustomTextInput
                label="Internal Notes"
                value={internalNotes}
                onChangeText={setInternalNotes}
                placeholder="Add internal resolution notes..."
                multiline
              />
            </View>

            <View style={styles.row}>
              <SecondaryButton
                label="In Progress"
                disabled={busyId === selected._id}
                onPress={() => updateEnquiry(selected._id, 'IN_PROGRESS', internalNotes)}
                style={styles.flexBtn}
              />
              <PrimaryButton
                label="Resolve"
                loading={busyId === selected._id}
                onPress={() => updateEnquiry(selected._id, 'RESOLVED', internalNotes)}
                style={styles.flexBtn}
              />
            </View>
            <SecondaryButton
              label="Close"
              onPress={() => setSelected(null)}
              style={styles.closeBtn}
            />
          </ScrollView>
        ) : null}
      </CustomModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  filterRow: { gap: spacing.xs, paddingBottom: spacing.md },
  filterChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterText: { fontSize: 11, fontWeight: '600', color: colors.textSecondary },
  filterTextActive: { color: colors.onPrimary },
  card: {
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.md,
  },
  pressed: { opacity: 0.85 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: spacing.sm },
  subject: { ...typography.h3, color: colors.text, flex: 1 },
  senderName: { ...typography.body, fontWeight: '700', color: colors.primary, marginTop: spacing.xs },
  emailHighlight: {
    backgroundColor: colors.infoBg,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 5,
    marginTop: 6,
    alignSelf: 'flex-start',
  },
  emailText: { ...typography.bodySm, fontWeight: '600', color: colors.info },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: spacing.xs },
  meta: { ...typography.caption, color: colors.textMuted },
  msg: { ...typography.bodySm, color: colors.textSecondary, marginTop: spacing.sm },
  row: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  flexBtn: { flex: 1 },
  modalScroll: { maxHeight: 480 },
  modalTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  modalId: { ...typography.caption, fontWeight: '700', color: colors.textMuted },
  detailLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 },
  detailValue: { ...typography.bodySm, fontWeight: '600', color: colors.text, marginTop: 2 },
  topSpace: { marginTop: spacing.md },
  fullMessage: { ...typography.bodySm, color: colors.text, marginTop: 4, lineHeight: 20 },
  contactActions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  closeBtn: { marginTop: spacing.sm },
});
