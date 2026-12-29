import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { AppHeader } from '@/components/navigation/AppHeader';
import { AdminModuleMenuButton } from '@/components/admin/AdminModuleMenu';
import { StatusBadge } from '@/components/admin/StatusBadge';
import { formatCurrency, formatDateShort, formatDateTime } from '@/components/admin/dataFormatters';
import { normalizeStatus } from '@/components/admin/statusUtils';
import { SecondaryButton } from '@/components/common/Buttons';
import { CustomModal } from '@/components/common/Modals';
import { EmptyState, ErrorMessage, LoadingIndicator } from '@/components/common/Feedback';
import { apiClient, extractList } from '@/services/api/apiClient';
import { ENDPOINTS } from '@/services/api/endpoints';
import { colors, radii, spacing, typography } from '@/theme';

interface PopulatedInvoice {
  _id: string;
  invoiceNumber?: string;
  status: string;
  currency?: string;
  subtotal?: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount?: number;
  amount?: number;
  amountPaid?: number;
  outstandingAmount?: number;
  serviceName?: string;
  issuedAt?: string;
  dueDate?: string;
  paidAt?: string;
  createdAt?: string;
  bookingId?: { _id: string; bookingCode?: string; status?: string } | string;
  companyId?: { _id: string; name?: string; slug?: string } | string;
  customerId?: { _id: string; fullName?: string; email?: string } | string;
  lineItems?: Array<{ description: string; quantity?: number; unitPrice?: number; amount: number }>;
}

export default function AdminInvoicesScreen() {
  const router = useRouter();
  const [tab, setTab] = useState<'invoices' | 'transactions'>('invoices');
  const [selectedInvoice, setSelectedInvoice] = useState<PopulatedInvoice | null>(null);

  const invoicesQuery = useQuery({
    queryKey: ['admin-invoices'],
    enabled: tab === 'invoices',
    queryFn: () => apiClient<unknown>(ENDPOINTS.MP_ADMIN_INVOICES),
  });

  const txQuery = useQuery({
    queryKey: ['admin-transactions'],
    enabled: tab === 'transactions',
    queryFn: () => apiClient<unknown>(ENDPOINTS.PAYMENTS_ADMIN_TRANSACTIONS),
  });

  const razorpayQuery = useQuery({
    queryKey: ['admin-razorpay-status'],
    queryFn: () => apiClient<{ mode?: string; configured?: boolean }>(ENDPOINTS.RAZORPAY_STATUS),
  });

  const activeQuery = tab === 'invoices' ? invoicesQuery : txQuery;
  const list = extractList<Record<string, unknown>>(activeQuery.data?.data);
  const summary =
    tab === 'invoices' &&
    invoicesQuery.data?.data &&
    typeof invoicesQuery.data.data === 'object' &&
    'summary' in (invoicesQuery.data.data as Record<string, unknown>)
      ? ((invoicesQuery.data.data as Record<string, unknown>).summary as {
          totalInvoiced?: number;
          totalCollected?: number;
          outstanding?: number;
        })
      : null;

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <AppHeader title="Invoices & Payments" showBack rightAction={<AdminModuleMenuButton />} />
      <View style={styles.tabs}>
        {(['invoices', 'transactions'] as const).map((t) => (
          <Pressable key={t} onPress={() => setTab(t)} style={[styles.tabBtn, tab === t && styles.tabBtnActive]}>
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t.toUpperCase()}</Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {razorpayQuery.data?.success && razorpayQuery.data.data ? (
          <View style={styles.gatewayCard}>
            <Text style={styles.gatewayText}>
              Razorpay Gateway: {razorpayQuery.data.data.configured ? 'Configured' : 'Not Configured'} (
              {razorpayQuery.data.data.mode || 'test'})
            </Text>
          </View>
        ) : null}

        {summary ? (
          <View style={styles.summaryWrap}>
            <View style={styles.summaryPrimaryCard}>
              <Text style={styles.summaryLabelLight}>TOTAL INVOICED</Text>
              <Text style={styles.summaryValueLight}>
                {formatCurrency(summary.totalInvoiced ?? 0, 'INR')}
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <View style={[styles.summaryCard, styles.collectedCard]}>
                <Text style={styles.summaryLabel}>COLLECTED</Text>
                <Text style={[styles.summaryValue, { color: colors.success }]}>
                  {formatCurrency(summary.totalCollected ?? 0, 'INR')}
                </Text>
              </View>
              <View style={[styles.summaryCard, styles.outstandingCard]}>
                <Text style={styles.summaryLabel}>OUTSTANDING</Text>
                <Text style={[styles.summaryValue, { color: colors.warning }]}>
                  {formatCurrency(summary.outstanding ?? 0, 'INR')}
                </Text>
              </View>
            </View>
          </View>
        ) : null}

        {activeQuery.isLoading ? (
          <LoadingIndicator label={`Loading ${tab}...`} />
        ) : activeQuery.data && !activeQuery.data.success ? (
          <ErrorMessage
            message={activeQuery.data.error?.message || `Failed to load ${tab}.`}
            onRetry={() => activeQuery.refetch()}
          />
        ) : list.length === 0 ? (
          <EmptyState title={`No ${tab}`} description="Financial records appear here." />
        ) : (
          list.map((item, idx) => {
            if (tab === 'invoices') {
              const inv = item as unknown as PopulatedInvoice;
              const currency = inv.currency || 'INR';
              const total = inv.totalAmount ?? inv.amount ?? 0;
              const paid = inv.amountPaid ?? (inv.status === 'PAID' ? total : 0);
              const outstanding = inv.outstandingAmount ?? Math.max(0, total - paid);
              const bookingObj = typeof inv.bookingId === 'object' ? inv.bookingId : null;
              const customerObj = typeof inv.customerId === 'object' ? inv.customerId : null;
              const companyObj = typeof inv.companyId === 'object' ? inv.companyId : null;

              return (
                <Pressable
                  key={inv._id || String(idx)}
                  onPress={() => setSelectedInvoice(inv)}
                  style={({ pressed }) => [styles.card, pressed && styles.pressed]}
                >
                  <View style={styles.headerRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.invNumber}>
                        {inv.invoiceNumber || `Invoice #${String(inv._id || '').slice(-6)}`}
                      </Text>
                      <Text style={styles.dateText}>
                        Issued: {formatDateShort(inv.issuedAt || inv.createdAt)}
                        {inv.dueDate ? ` • Due: ${formatDateShort(inv.dueDate)}` : ''}
                      </Text>
                    </View>
                    <StatusBadge status={normalizeStatus(inv.status)} />
                  </View>

                  {inv.serviceName ? <Text style={styles.serviceName}>{inv.serviceName}</Text> : null}
                  {bookingObj?.bookingCode ? (
                    <Text style={styles.bookingRef}>Booking: {bookingObj.bookingCode}</Text>
                  ) : null}

                  <View style={styles.divider} />

                  <View style={styles.partyRow}>
                    <View style={styles.flex1}>
                      <Text style={styles.miniLabel}>CUSTOMER</Text>
                      <Text style={styles.miniVal}>{customerObj?.fullName || 'Unavailable'}</Text>
                      {customerObj?.email ? (
                        <Text style={styles.miniSub} numberOfLines={1}>
                          {customerObj.email}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.flex1}>
                      <Text style={styles.miniLabel}>PROVIDER</Text>
                      <Text style={styles.miniVal}>{companyObj?.name || 'Unavailable'}</Text>
                    </View>
                  </View>

                  <View style={styles.amountStrip}>
                    <View style={styles.amountCell}>
                      <Text style={styles.miniLabel}>TOTAL</Text>
                      <Text style={styles.amountStrong}>{formatCurrency(total, currency)}</Text>
                    </View>
                    <View style={styles.amountCell}>
                      <Text style={styles.miniLabel}>PAID</Text>
                      <Text style={[styles.amountStrong, { color: colors.success }]}>
                        {formatCurrency(paid, currency)}
                      </Text>
                    </View>
                    <View style={styles.amountCell}>
                      <Text style={styles.miniLabel}>DUE</Text>
                      <Text style={[styles.amountStrong, { color: outstanding > 0 ? colors.warning : colors.textSecondary }]}>
                        {formatCurrency(outstanding, currency)}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            }

            const txCurrency = String(item.currency || 'INR');
            return (
              <View key={String(item._id || idx)} style={styles.card}>
                <View style={styles.headerRow}>
                  <Text style={styles.invNumber}>
                    {formatCurrency(typeof item.amount === 'number' ? item.amount : Number(item.amount ?? 0), txCurrency)}
                  </Text>
                  <StatusBadge status={normalizeStatus(String(item.status || 'PENDING'))} />
                </View>
                <Text style={styles.miniVal}>
                  Ref: {String(item.receiptNumber || item.externalReference || item.razorpayOrderId || item._id || 'N/A')}
                </Text>
                <Text style={styles.dateText}>
                  {String(item.paymentMethod || 'GATEWAY')} • {String(item.gateway || 'RAZORPAY')} •{' '}
                  {formatDateShort((item.paidAt || item.createdAt) as string | undefined)}
                </Text>
              </View>
            );
          })
        )}
      </ScrollView>

      <CustomModal
        visible={Boolean(selectedInvoice)}
        title={selectedInvoice?.invoiceNumber || 'Invoice Details'}
        onClose={() => setSelectedInvoice(null)}
      >
        {selectedInvoice ? (
          <ScrollView style={styles.modalScroll}>
            {(() => {
              const currency = selectedInvoice.currency || 'INR';
              const total = selectedInvoice.totalAmount ?? selectedInvoice.amount ?? 0;
              const paid =
                selectedInvoice.amountPaid ?? (selectedInvoice.status === 'PAID' ? total : 0);
              const outstanding =
                selectedInvoice.outstandingAmount ?? Math.max(0, total - paid);
              const bookingObj =
                typeof selectedInvoice.bookingId === 'object' ? selectedInvoice.bookingId : null;
              const customerObj =
                typeof selectedInvoice.customerId === 'object' ? selectedInvoice.customerId : null;
              const companyObj =
                typeof selectedInvoice.companyId === 'object' ? selectedInvoice.companyId : null;

              return (
                <>
                  <View style={styles.headerRow}>
                    <Text style={styles.dateText}>
                      Issued: {formatDateTime(selectedInvoice.issuedAt || selectedInvoice.createdAt)}
                    </Text>
                    <StatusBadge status={normalizeStatus(selectedInvoice.status)} />
                  </View>

                  {selectedInvoice.serviceName ? (
                    <Text style={styles.serviceName}>{selectedInvoice.serviceName}</Text>
                  ) : null}

                  {bookingObj?._id ? (
                    <SecondaryButton
                      label={`Open Booking ${bookingObj.bookingCode || bookingObj._id.slice(-6)}`}
                      onPress={() => {
                        const targetId = bookingObj._id;
                        setSelectedInvoice(null);
                        router.push({ pathname: '/bookings/[id]' as never, params: { id: targetId } } as never);
                      }}
                      style={styles.bookingBtn}
                    />
                  ) : null}

                  <View style={styles.modalSection}>
                    <Text style={styles.miniLabel}>CUSTOMER</Text>
                    <Text style={styles.miniVal}>{customerObj?.fullName || 'Unavailable'}</Text>
                    {customerObj?.email ? <Text style={styles.miniSub}>{customerObj.email}</Text> : null}
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.miniLabel}>SERVICE PROVIDER</Text>
                    <Text style={styles.miniVal}>{companyObj?.name || 'Unavailable'}</Text>
                  </View>

                  <View style={styles.modalSection}>
                    <Text style={styles.miniLabel}>AMOUNT BREAKDOWN</Text>
                    {typeof selectedInvoice.subtotal === 'number' ? (
                      <Text style={styles.miniSub}>
                        Subtotal: {formatCurrency(selectedInvoice.subtotal, currency)}
                      </Text>
                    ) : null}
                    {typeof selectedInvoice.discountAmount === 'number' && selectedInvoice.discountAmount > 0 ? (
                      <Text style={styles.miniSub}>
                        Discount: -{formatCurrency(selectedInvoice.discountAmount, currency)}
                      </Text>
                    ) : null}
                    {typeof selectedInvoice.taxAmount === 'number' ? (
                      <Text style={styles.miniSub}>
                        Tax{selectedInvoice.taxRate ? ` (${selectedInvoice.taxRate}%)` : ''}:{' '}
                        {formatCurrency(selectedInvoice.taxAmount, currency)}
                      </Text>
                    ) : null}
                    <Text style={styles.miniVal}>Total: {formatCurrency(total, currency)}</Text>
                    <Text style={[styles.miniVal, { color: colors.success }]}>
                      Paid: {formatCurrency(paid, currency)}
                    </Text>
                    <Text style={[styles.miniVal, { color: colors.warning }]}>
                      Outstanding: {formatCurrency(outstanding, currency)}
                    </Text>
                  </View>

                  {selectedInvoice.lineItems && selectedInvoice.lineItems.length > 0 ? (
                    <View style={styles.modalSection}>
                      <Text style={styles.miniLabel}>LINE ITEMS</Text>
                      {selectedInvoice.lineItems.map((li, i) => (
                        <Text key={i} style={styles.miniSub}>
                          • {li.description}: {formatCurrency(li.amount, currency)}
                        </Text>
                      ))}
                    </View>
                  ) : null}
                </>
              );
            })()}
            <SecondaryButton
              label="Close"
              onPress={() => setSelectedInvoice(null)}
              style={styles.bookingBtn}
            />
          </ScrollView>
        ) : null}
      </CustomModal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  tabBtn: { flex: 1, minHeight: 40, borderRadius: radii.pill, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  tabBtnActive: { backgroundColor: colors.primary },
  tabText: { ...typography.label, color: colors.textSecondary },
  tabTextActive: { color: colors.onPrimary },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
  gatewayCard: { backgroundColor: colors.infoBg, borderRadius: radii.md, padding: spacing.md, marginBottom: spacing.md },
  gatewayText: { ...typography.bodySm, color: colors.info },
  summaryWrap: { gap: spacing.sm, marginBottom: spacing.lg },
  summaryPrimaryCard: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.lg,
  },
  summaryLabelLight: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.75)', letterSpacing: 0.6 },
  summaryValueLight: { fontSize: 26, fontWeight: '700', color: colors.onPrimary, marginTop: 4 },
  summaryRow: { flexDirection: 'row', gap: spacing.sm },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radii.lg,
    borderWidth: 1,
    padding: spacing.md,
  },
  collectedCard: { borderColor: '#A7F3D0', backgroundColor: colors.successBg },
  outstandingCard: { borderColor: '#FDE68A', backgroundColor: colors.warningBg },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.5 },
  summaryValue: { fontSize: 20, fontWeight: '700', marginTop: 4 },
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
  flex1: { flex: 1 },
  invNumber: { ...typography.h3, color: colors.text },
  dateText: { ...typography.caption, color: colors.textMuted, marginTop: 2 },
  serviceName: { ...typography.bodySm, fontWeight: '600', color: colors.text, marginTop: spacing.xs },
  bookingRef: { ...typography.caption, fontWeight: '700', color: colors.accentDark, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  partyRow: { flexDirection: 'row', gap: spacing.md },
  miniLabel: { fontSize: 10, fontWeight: '700', color: colors.textMuted, letterSpacing: 0.6 },
  miniVal: { ...typography.bodySm, fontWeight: '600', color: colors.text, marginTop: 2 },
  miniSub: { ...typography.caption, color: colors.textSecondary, marginTop: 2 },
  amountStrip: {
    flexDirection: 'row',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginTop: spacing.sm,
  },
  amountCell: { flex: 1 },
  amountStrong: { ...typography.bodySm, fontWeight: '700', color: colors.primary, marginTop: 2 },
  modalScroll: { maxHeight: 480 },
  modalSection: { marginTop: spacing.md },
  bookingBtn: { marginTop: spacing.md },
});
