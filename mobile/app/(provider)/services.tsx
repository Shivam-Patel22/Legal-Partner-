import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  Modal,
  Pressable,
  Alert,
  ScrollView,
} from 'react-native';
import { X } from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { TextField } from '../../src/components/common/TextField';
import { EmptyState } from '../../src/components/common/EmptyState';
import { ErrorPanel } from '../../src/components/common/ErrorPanel';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { ServiceListing } from '../../src/api/marketplaceTypes';
import { validateServiceInput } from '../../src/utils/marketplaceHelpers';
import { getNextServiceActionStatus } from '../../src/utils/invoiceShare';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function ProviderServicesScreen() {
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [detailedDescription, setDetailedDescription] = useState('');
  const [pricingModel, setPricingModel] = useState<'FIXED' | 'STARTING_FROM' | 'QUOTATION'>('FIXED');
  const [price, setPrice] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const res = await apiClient<ServiceListing[]>(ENDPOINTS.SERVICES_MY);
    if (res.success && Array.isArray(res.data)) {
      setServices(res.data);
    } else {
      setError(res.error?.message || 'Unable to load services.');
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setShortDescription('');
    setDetailedDescription('');
    setPricingModel('FIXED');
    setPrice('');
    setFormError(null);
    setShowForm(true);
  };

  const openEdit = (svc: ServiceListing) => {
    setEditingId(svc._id);
    setTitle(svc.title || '');
    setShortDescription(svc.shortDescription || '');
    setDetailedDescription(svc.detailedDescription || '');
    setPricingModel(svc.pricingModel || 'FIXED');
    setPrice(svc.price !== undefined ? String(svc.price) : '');
    setFormError(null);
    setShowForm(true);
  };

  const handleToggleStatus = (svc: ServiceListing) => {
    const { nextStatus, buttonLabel } = getNextServiceActionStatus(svc.status);
    Alert.alert(
      `${buttonLabel} Service`,
      `Set "${svc.title}" to ${nextStatus.replace(/_/g, ' ')}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: async () => {
            const res = await apiClient.patch(ENDPOINTS.SERVICE_BY_ID(svc._id), {
              status: nextStatus,
            });
            if (res.success) {
              setFeedback(`Service updated to ${nextStatus.replace(/_/g, ' ')}.`);
              await load();
            } else {
              setFeedback(res.error?.message || 'Unable to update service status.');
            }
          },
        },
      ]
    );
  };

  const handleDelete = (svc: ServiceListing) => {
    Alert.alert(
      'Delete / Archive Service',
      `Remove "${svc.title}"? Drafts are deleted; services with bookings are archived.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            const res = await apiClient(ENDPOINTS.SERVICE_BY_ID(svc._id), {
              method: 'DELETE',
            });
            if (res.success) {
              setFeedback('Service removed or archived.');
              await load();
            } else {
              setFeedback(res.error?.message || 'Unable to delete service.');
            }
          },
        },
      ]
    );
  };

  const handleSave = async () => {
    if (saving) return;
    const err = validateServiceInput({ title, shortDescription, pricingModel, price });
    if (err) {
      setFormError(err);
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload = {
        title: title.trim(),
        shortDescription: shortDescription.trim(),
        detailedDescription: detailedDescription.trim() || undefined,
        pricingModel,
        price: pricingModel === 'QUOTATION' ? undefined : Number(price),
        currency: 'INR',
      };
      const res = editingId
        ? await apiClient(ENDPOINTS.SERVICE_BY_ID(editingId), {
            method: 'PATCH',
            body: JSON.stringify(payload),
          })
        : await apiClient(ENDPOINTS.SERVICES, {
            method: 'POST',
            body: JSON.stringify(payload),
          });
      if (res.success) {
        setShowForm(false);
        setEditingId(null);
        setFeedback(editingId ? 'Service updated.' : 'Service created.');
        await load();
      } else {
        setFormError(res.error?.message || 'Unable to save service.');
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Services</Text>
        <Button label="Add Service" size="sm" onPress={openCreate} />
      </View>

      {feedback ? <Text style={styles.feedback}>{feedback}</Text> : null}

      <FlatList
        data={services}
        keyExtractor={(s) => s._id}
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          !loading ? (
            error ? (
              <ErrorPanel title="Unable to load services" message={error} onRetry={() => void load()} />
            ) : (
              <EmptyState title="No services published" description="Published services from your firm appear here." />
            )
          ) : undefined
        }
        renderItem={({ item }) => {
          const { buttonLabel } = getNextServiceActionStatus(item.status);
          return (
            <Card style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.title}>{item.title}</Text>
                <Badge
                  label={(item.status || 'DRAFT').replace(/_/g, ' ')}
                  tone={item.status === 'ACTIVE' ? 'success' : item.status === 'PENDING_APPROVAL' ? 'warning' : 'neutral'}
                  size="sm"
                />
              </View>
              <Text style={styles.desc} numberOfLines={2}>{item.shortDescription}</Text>
              <Text style={styles.price}>
                {item.pricingModel === 'QUOTATION' || item.price === undefined
                  ? 'Custom Quote'
                  : `${item.currency} ${item.price.toLocaleString()}`}
              </Text>
              <View style={styles.actions}>
                <Button label="Edit" variant="outline" size="sm" onPress={() => openEdit(item)} />
                <Button label={buttonLabel} variant="outline" size="sm" onPress={() => handleToggleStatus(item)} />
                <Button label="Delete" variant="danger" size="sm" onPress={() => handleDelete(item)} />
              </View>
            </Card>
          );
        }}
      />

      <Modal visible={showForm} transparent animationType="slide" onRequestClose={() => setShowForm(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.row}>
              <Text style={styles.sheetTitle}>{editingId ? 'Edit Legal Service' : 'Add Legal Service'}</Text>
              <Pressable onPress={() => setShowForm(false)}><X size={20} color={colors.slate.muted} /></Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: spacing.sm }}>
              <TextField label="Service Title *" value={title} onChangeText={setTitle} placeholder="e.g. Trademark Registration" />
              <TextField label="Short Description *" value={shortDescription} onChangeText={setShortDescription} multiline numberOfLines={2} placeholder="Key scope & deliverables..." />
              <TextField label="Detailed Description" value={detailedDescription} onChangeText={setDetailedDescription} multiline numberOfLines={3} placeholder="Full terms, timelines & scope (optional)..." />
              <View style={styles.chipRow}>
                {(['FIXED', 'STARTING_FROM', 'QUOTATION'] as const).map((m) => (
                  <Pressable
                    key={m}
                    onPress={() => setPricingModel(m)}
                    style={[styles.chip, pricingModel === m && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, pricingModel === m && styles.chipTextActive]}>
                      {m.replace(/_/g, ' ')}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {pricingModel !== 'QUOTATION' ? (
                <TextField label="Price (INR) *" value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="9999" />
              ) : null}
              {formError ? <Text style={styles.errText}>{formError}</Text> : null}
              <Button label={saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Service'} onPress={handleSave} loading={saving} />
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  headerTitle: { ...typography.h2, color: colors.navy.primary },
  feedback: { paddingHorizontal: spacing.base, paddingTop: spacing.xs, fontSize: 12, fontWeight: '600', color: colors.brand.cyanDark },
  list: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.xs },
  title: { ...typography.bodyMedium, fontWeight: '700', color: colors.navy.primary, flex: 1 },
  desc: { ...typography.bodySmall, color: colors.slate.body },
  price: { ...typography.bodySmall, fontWeight: '700', color: colors.brand.cyanDark },
  actions: { flexDirection: 'row', gap: spacing.xs, marginTop: 2, flexWrap: 'wrap' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '88%', padding: spacing.base, gap: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: { paddingHorizontal: spacing.sm, paddingVertical: 5, borderRadius: radii.full, borderWidth: 1, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  chipActive: { backgroundColor: colors.brand.cyanDark, borderColor: colors.brand.cyanDark },
  chipText: { fontSize: 11, fontWeight: '600', color: colors.slate.muted },
  chipTextActive: { color: colors.white },
  errText: { fontSize: 12, color: colors.semantic.error, fontWeight: '600' },
});
