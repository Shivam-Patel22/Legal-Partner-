import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { BellRing, CheckCircle2, Download, FileText } from 'lucide-react-native';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { TextField } from '../common/TextField';
import { EmptyState } from '../common/EmptyState';
import { Skeleton } from '../common/Skeleton';
import { useAuth } from '../../auth/authContext';
import { apiClient } from '../../api/client';
import { ENDPOINTS } from '../../api/endpoints';
import {
  PracticeBillingDoc,
  PracticeDocumentTemplate,
  PracticeFollowUp,
} from '../../api/marketplaceTypes';
import { downloadAuthenticatedFile } from '../../utils/fileDownload';
import {
  formatShortDate,
  validateBillingDocInput,
  validateFollowUpInput,
} from '../../utils/subscriptionHelpers';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

export function PracticeFollowUpsPanel({ canReminders }: { canReminders: boolean }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [clientName, setClientName] = useState('');
  const [description, setDescription] = useState('');
  const [followUpDate, setFollowUpDate] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: items = [], isLoading } = useQuery<PracticeFollowUp[]>({
    queryKey: ['practice-follow-ups', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<PracticeFollowUp[]>(ENDPOINTS.PRACTICE_FOLLOW_UPS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const handleCreate = async () => {
    if (saving) return;
    const err = validateFollowUpInput({ description, followUpDate });
    if (err) {
      setNotice(err);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiClient(ENDPOINTS.PRACTICE_FOLLOW_UPS, {
        method: 'POST',
        body: JSON.stringify({
          clientName: clientName.trim() || undefined,
          description: description.trim(),
          followUpDate: followUpDate.trim(),
          priority: 'MEDIUM',
        }),
      });
      if (res.success) {
        setClientName('');
        setDescription('');
        setFollowUpDate('');
        setShowForm(false);
        setNotice('Follow-up created.');
        void queryClient.invalidateQueries({ queryKey: ['practice-follow-ups', user?.id] });
      } else {
        setNotice(res.error?.message || 'Unable to create follow-up.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleComplete = async (item: PracticeFollowUp) => {
    const res = await apiClient(ENDPOINTS.PRACTICE_FOLLOW_UP_BY_ID(item._id), {
      method: 'PATCH',
      body: JSON.stringify({ status: 'COMPLETED' }),
    });
    if (res.success) {
      void queryClient.invalidateQueries({ queryKey: ['practice-follow-ups', user?.id] });
    }
  };

  const handleCheckReminders = async () => {
    const res = await apiClient<{ remindersCreated: number }>(ENDPOINTS.PRACTICE_REMINDERS_CHECK, {
      method: 'POST',
    });
    if (res.success) {
      setNotice(`Deadline reminders triggered: ${res.data?.remindersCreated ?? 0} created.`);
    } else {
      setNotice(res.error?.message || 'Unable to check reminders.');
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Follow-ups & Reminders</Text>
        <Button label={showForm ? 'Close' : 'Add'} variant="secondary" onPress={() => setShowForm((v) => !v)} />
      </View>

      {canReminders ? (
        <Pressable style={styles.actionLink} onPress={handleCheckReminders}>
          <BellRing size={14} color={colors.brand.cyanDark} />
          <Text style={styles.actionLinkText}>Run Deadline Reminder Check (48h)</Text>
        </Pressable>
      ) : null}

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      {showForm ? (
        <Card style={styles.formCard}>
          <TextField label="Client Name" value={clientName} onChangeText={setClientName} placeholder="Optional client name" />
          <TextField label="Description *" value={description} onChangeText={setDescription} placeholder="Follow up on signed NDA" multiline />
          <TextField label="Date (YYYY-MM-DD) *" value={followUpDate} onChangeText={setFollowUpDate} placeholder="2026-12-30" />
          <Button label={saving ? 'Saving...' : 'Save Follow-up'} onPress={handleCreate} loading={saving} />
        </Card>
      ) : null}

      {isLoading ? (
        <Skeleton height={90} />
      ) : items.length === 0 ? (
        <EmptyState title="No follow-ups" description="Track upcoming client follow-ups and reminders here." />
      ) : (
        items.map((item) => (
          <Card key={item._id} style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{item.clientName || 'Follow-up'}</Text>
              <Badge label={item.status} tone={item.status === 'COMPLETED' ? 'success' : 'warning'} />
            </View>
            <Text style={styles.itemDesc}>{item.description}</Text>
            <Text style={styles.metaText}>
              Date: {formatShortDate(item.followUpDate)} · Priority: {item.priority}
            </Text>
            {item.status !== 'COMPLETED' ? (
              <Pressable style={styles.actionLink} onPress={() => handleComplete(item)}>
                <CheckCircle2 size={14} color={colors.semantic.success} />
                <Text style={styles.actionLinkText}>Mark Completed</Text>
              </Pressable>
            ) : null}
          </Card>
        ))
      )}
    </View>
  );
}

export function PracticeTemplatesPanel() {
  const { user } = useAuth();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: templates = [], isLoading } = useQuery<PracticeDocumentTemplate[]>({
    queryKey: ['practice-templates', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<PracticeDocumentTemplate[]>(ENDPOINTS.PRACTICE_TEMPLATES);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const handleDownload = async (tpl: PracticeDocumentTemplate) => {
    if (busy) return;
    setBusy(true);
    setNotice(null);
    try {
      const result = await downloadAuthenticatedFile({
        path: ENDPOINTS.PRACTICE_TEMPLATE_DOWNLOAD(tpl.key),
        method: 'POST',
        body: { values },
        filename: `${tpl.key}.pdf`,
        mimeType: 'application/pdf',
        dialogTitle: tpl.title,
      });
      if (!result.ok) setNotice(result.error);
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) return <Skeleton height={100} />;

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.sectionTitle}>Document Templates</Text>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {templates.length === 0 ? (
        <EmptyState title="No templates available" description="Document templates could not be loaded." />
      ) : (
        templates.map((tpl) => {
          const isOpen = selectedKey === tpl.key;
          return (
            <Card key={tpl.key} style={styles.itemCard}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.itemTitle}>{tpl.title}</Text>
                  <Text style={styles.itemDesc}>{tpl.description}</Text>
                </View>
                <FileText size={16} color={colors.brand.cyanDark} />
              </View>
              <Button
                label={isOpen ? 'Close Form' : 'Fill & Download PDF'}
                variant="secondary"
                onPress={() => {
                  setSelectedKey(isOpen ? null : tpl.key);
                  setValues({});
                }}
              />
              {isOpen ? (
                <View style={{ gap: spacing.xs, marginTop: spacing.xs }}>
                  {tpl.fields.map((field) => (
                    <TextField
                      key={field}
                      label={field}
                      value={values[field] || ''}
                      onChangeText={(txt) => setValues((prev) => ({ ...prev, [field]: txt }))}
                      placeholder={`Enter ${field}`}
                    />
                  ))}
                  <Button
                    label={busy ? 'Generating PDF...' : 'Generate & Share PDF'}
                    onPress={() => handleDownload(tpl)}
                    loading={busy}
                  />
                </View>
              ) : null}
            </Card>
          );
        })
      )}
    </View>
  );
}

export function PracticeBillingDocsPanel() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [docType, setDocType] = useState<'INVOICE' | 'QUOTATION'>('INVOICE');
  const [customerName, setCustomerName] = useState('');
  const [description, setDescription] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [rate, setRate] = useState('');
  const [taxRate, setTaxRate] = useState('18');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const { data: docs = [], isLoading } = useQuery<PracticeBillingDoc[]>({
    queryKey: ['practice-billing-docs', user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const res = await apiClient<PracticeBillingDoc[]>(ENDPOINTS.PRACTICE_DOCUMENTS);
      return res.success && Array.isArray(res.data) ? res.data : [];
    },
  });

  const handleCreate = async () => {
    if (saving) return;
    const err = validateBillingDocInput({ customerName, description, quantity, rate, taxRate });
    if (err) {
      setNotice(err);
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const res = await apiClient<PracticeBillingDoc>(ENDPOINTS.PRACTICE_DOCUMENTS, {
        method: 'POST',
        body: JSON.stringify({
          docType,
          customerName: customerName.trim(),
          lineItems: [
            { description: description.trim(), quantity: Number(quantity), rate: Number(rate) },
          ],
          taxRate: Number(taxRate || 0),
          currency: 'INR',
        }),
      });
      if (res.success) {
        setCustomerName('');
        setDescription('');
        setRate('');
        setShowForm(false);
        setNotice(`${docType === 'INVOICE' ? 'Invoice' : 'Quotation'} generated.`);
        void queryClient.invalidateQueries({ queryKey: ['practice-billing-docs', user?.id] });
      } else {
        setNotice(res.error?.message || 'Unable to generate document.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handlePdf = async (doc: PracticeBillingDoc) => {
    const result = await downloadAuthenticatedFile({
      path: ENDPOINTS.PRACTICE_DOCUMENT_PDF(doc._id),
      filename: `${doc.docNumber}.pdf`,
      mimeType: 'application/pdf',
      dialogTitle: doc.docNumber,
    });
    if (!result.ok) setNotice(result.error);
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <View style={styles.rowBetween}>
        <Text style={styles.sectionTitle}>Invoice & Quotation Generator</Text>
        <Button label={showForm ? 'Close' : 'Generate'} variant="secondary" onPress={() => setShowForm((v) => !v)} />
      </View>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      {showForm ? (
        <Card style={styles.formCard}>
          <View style={styles.chipRow}>
            {(['INVOICE', 'QUOTATION'] as const).map((t) => (
              <Pressable
                key={t}
                style={[styles.chip, docType === t && styles.chipActive]}
                onPress={() => setDocType(t)}
              >
                <Text style={[styles.chipText, docType === t && styles.chipTextActive]}>{t}</Text>
              </Pressable>
            ))}
          </View>
          <TextField label="Customer Name *" value={customerName} onChangeText={setCustomerName} placeholder="Client or company name" />
          <TextField label="Service Description *" value={description} onChangeText={setDescription} placeholder="Advisory & drafting" />
          <TextField label="Quantity *" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
          <TextField label="Rate (INR) *" value={rate} onChangeText={setRate} keyboardType="numeric" placeholder="5000" />
          <TextField label="Tax Rate (%)" value={taxRate} onChangeText={setTaxRate} keyboardType="numeric" placeholder="18" />
          <Button label={saving ? 'Generating...' : `Create ${docType}`} onPress={handleCreate} loading={saving} />
        </Card>
      ) : null}
      {isLoading ? (
        <Skeleton height={90} />
      ) : docs.length === 0 ? (
        <EmptyState title="No generated documents" description="Totals and taxes are computed authoritatively by the server." />
      ) : (
        docs.map((d) => (
          <Card key={d._id} style={styles.itemCard}>
            <View style={styles.rowBetween}>
              <Text style={styles.itemTitle}>{d.docNumber}</Text>
              <Badge label={d.docType} tone={d.docType === 'INVOICE' ? 'info' : 'neutral'} />
            </View>
            <Text style={styles.itemDesc}>{d.customerName}</Text>
            <Text style={styles.metaText}>
              Total: {d.currency} {Number(d.totalAmount || 0).toLocaleString('en-IN')} (Tax: {d.taxRate}%)
            </Text>
            <Pressable style={styles.actionLink} onPress={() => handlePdf(d)}>
              <Download size={14} color={colors.brand.cyanDark} />
              <Text style={styles.actionLinkText}>Download & Share PDF</Text>
            </Pressable>
          </Card>
        ))
      )}
    </View>
  );
}

export function PracticeReportsPanel() {
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const exportReport = async (type: 'tasks' | 'appointments', format: 'csv' | 'pdf') => {
    const key = `${type}-${format}`;
    if (busyKey) return;
    setBusyKey(key);
    setNotice(null);
    try {
      const result = await downloadAuthenticatedFile({
        path: `${ENDPOINTS.PRACTICE_REPORTS_EXPORT}?type=${type}&format=${format}`,
        filename: `${type}-report.${format}`,
        mimeType: format === 'pdf' ? 'application/pdf' : 'text/csv',
        dialogTitle: `${type} ${format.toUpperCase()} Report`,
      });
      if (!result.ok) setNotice(result.error);
      else setNotice(`Exported ${type}-report.${format}.`);
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <View style={{ gap: spacing.sm }}>
      <Text style={styles.sectionTitle}>PDF & CSV Report Exports</Text>
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      <Card style={styles.itemCard}>
        <Text style={styles.itemTitle}>Tasks Report</Text>
        <Text style={styles.itemDesc}>Export your tasks, priorities, statuses, and deadlines.</Text>
        <View style={styles.btnRow}>
          <Button label="Tasks CSV" variant="secondary" loading={busyKey === 'tasks-csv'} onPress={() => exportReport('tasks', 'csv')} />
          <Button label="Tasks PDF" variant="secondary" loading={busyKey === 'tasks-pdf'} onPress={() => exportReport('tasks', 'pdf')} />
        </View>
      </Card>
      <Card style={styles.itemCard}>
        <Text style={styles.itemTitle}>Appointments Report</Text>
        <Text style={styles.itemDesc}>Export scheduled, completed, and cancelled appointments.</Text>
        <View style={styles.btnRow}>
          <Button label="Appointments CSV" variant="secondary" loading={busyKey === 'appointments-csv'} onPress={() => exportReport('appointments', 'csv')} />
          <Button label="Appointments PDF" variant="secondary" loading={busyKey === 'appointments-pdf'} onPress={() => exportReport('appointments', 'pdf')} />
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  sectionTitle: { ...typography.h3, color: colors.slate.dark },
  notice: { ...typography.caption, color: colors.brand.cyanDark, fontFamily: 'Inter_600SemiBold' },
  formCard: { gap: spacing.xs },
  itemCard: { gap: 6 },
  itemTitle: { flex: 1, fontSize: 14, fontFamily: 'Inter_700Bold', color: colors.slate.dark },
  itemDesc: { fontSize: 12, color: colors.slate.muted },
  metaText: { fontSize: 11, color: colors.slate.muted },
  actionLink: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 4 },
  actionLinkText: { fontSize: 12, fontFamily: 'Inter_600SemiBold', color: colors.brand.cyanDark },
  chipRow: { flexDirection: 'row', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
    backgroundColor: colors.white,
  },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontFamily: 'Inter_600SemiBold', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  btnRow: { flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap', marginTop: 4 },
});
