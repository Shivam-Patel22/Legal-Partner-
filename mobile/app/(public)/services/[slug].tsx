import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ShieldCheck, CheckCircle2, Clock, X } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { TextField } from '../../../src/components/common/TextField';
import { useAuth } from '../../../src/auth/authContext';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { CatalogueService, ServiceListing } from '../../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function ServiceDetailScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();

  const [catalogue, setCatalogue] = useState<CatalogueService | null>(null);
  const [offerings, setOfferings] = useState<ServiceListing[]>([]);
  const [service, setService] = useState<ServiceListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Booking / Quote Modal
  const [modalMode, setModalMode] = useState<'BOOKING' | 'QUOTATION' | null>(null);
  const [target, setTarget] = useState<ServiceListing | null>(null);
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successCode, setSuccessCode] = useState<string | null>(null);
  const submitLockRef = useRef(false);
  const idempotencyKeyRef = useRef('');

  const createKey = () => `bk-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    apiClient<{ catalogueService: CatalogueService; providerOfferings: ServiceListing[] }>(
      ENDPOINTS.CATALOGUE_BY_SLUG(slug)
    )
      .then(async (catRes) => {
        if (catRes.success && catRes.data?.catalogueService) {
          setCatalogue(catRes.data.catalogueService);
          setOfferings(catRes.data.providerOfferings || []);
          return;
        }
        const svcRes = await apiClient<{ service: ServiceListing }>(ENDPOINTS.SERVICE_BY_SLUG(slug));
        if (svcRes.success && svcRes.data?.service) {
          setService(svcRes.data.service);
        } else {
          setError(svcRes.error?.message || 'Service not found.');
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const openModal = (mode: 'BOOKING' | 'QUOTATION', chosen: ServiceListing) => {
    if (!isAuthenticated) {
      router.push('/(auth)/login' as never);
      return;
    }
    setTarget(chosen);
    setModalMode(mode);
    setFormError(null);
    setSuccessCode(null);
    submitLockRef.current = false;
    idempotencyKeyRef.current = createKey();
  };

  const handleSubmit = async () => {
    if (submitLockRef.current || submitting || !target || !modalMode) return;
    if (requirements.trim().length < 10) {
      setFormError('Please describe your legal requirements in at least 10 characters.');
      return;
    }
    submitLockRef.current = true;
    setSubmitting(true);
    setFormError(null);
    try {
      const requestKey = idempotencyKeyRef.current || createKey();
      idempotencyKeyRef.current = requestKey;
      const res = await apiClient<{ bookingCode: string }>(ENDPOINTS.BOOKINGS, {
        method: 'POST',
        body: JSON.stringify({
          serviceId: target._id,
          requirementsSummary: requirements.trim(),
          customerDetails:
            orgName.trim() || phone.trim()
              ? { organizationName: orgName.trim() || undefined, contactPhone: phone.trim() || undefined }
              : undefined,
          documentIds: [],
          requestType: modalMode,
          idempotencyKey: requestKey,
        }),
      });
      if (res.success && res.data?.bookingCode) {
        idempotencyKeyRef.current = '';
        setSuccessCode(res.data.bookingCode);
        setRequirements('');
      } else {
        setFormError(res.error?.message || 'Unable to submit request. Please try again.');
      }
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  const primaryOffering = offerings[0] || service;
  const title = catalogue?.title || service?.title || 'Service Details';
  const overview = catalogue?.detailedDescription || service?.detailedDescription || catalogue?.shortDescription || service?.shortDescription;
  const scope = catalogue?.scopeOfWork || service?.scopeOfWork || [];

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.brand.cyan} />
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.errText}>{error}</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Card style={styles.card}>
            <View style={styles.badgeRow}>
              {(catalogue?.categoryName || service?.categoryId?.name) && (
                <Badge label={catalogue?.categoryName || service?.categoryId?.name || ''} tone="neutral" size="sm" />
              )}
              {primaryOffering?.companyId?.verificationStatus === 'VERIFIED' && (
                <Badge label="Verified Provider" tone="info" size="sm" />
              )}
            </View>
            <Text style={styles.title}>{title}</Text>
            {overview && <Text style={styles.body}>{overview}</Text>}
          </Card>

          {primaryOffering && (
            <Card style={styles.priceCard}>
              <Text style={styles.eyebrow}>
                {primaryOffering.pricingModel === 'FIXED'
                  ? 'FIXED PRICE'
                  : primaryOffering.pricingModel === 'STARTING_FROM'
                  ? 'STARTING PRICE'
                  : 'CUSTOM QUOTATION'}
              </Text>
              <Text style={styles.priceBig}>
                {primaryOffering.pricingModel === 'QUOTATION' || primaryOffering.price === undefined
                  ? 'Request Quote'
                  : `${primaryOffering.currency} ${primaryOffering.price.toLocaleString()}`}
              </Text>
              {(primaryOffering.estimatedDeliveryText || primaryOffering.estimatedDeliveryDays) && (
                <View style={styles.row}>
                  <Clock size={14} color={colors.brand.cyan} />
                  <Text style={styles.meta}>
                    Timeline: {primaryOffering.estimatedDeliveryText || `${primaryOffering.estimatedDeliveryDays} days`}
                  </Text>
                </View>
              )}
              <View style={styles.btnStack}>
                <Button
                  label={primaryOffering.pricingModel === 'QUOTATION' ? 'Request a Custom Quote' : 'Book This Service'}
                  variant="primary"
                  onPress={() =>
                    openModal(
                      primaryOffering.pricingModel === 'QUOTATION' ? 'QUOTATION' : 'BOOKING',
                      primaryOffering
                    )
                  }
                />
                {primaryOffering.pricingModel !== 'QUOTATION' && (
                  <Button
                    label="Request a Custom Quote"
                    variant="outline"
                    onPress={() => openModal('QUOTATION', primaryOffering)}
                  />
                )}
              </View>
              {primaryOffering.companyId && (
                <View style={styles.providerBox}>
                  <View style={styles.row}>
                    <ShieldCheck size={14} color={colors.brand.cyan} />
                    <Text style={styles.providerName}>{primaryOffering.companyId.name}</Text>
                  </View>
                </View>
              )}
            </Card>
          )}

          {scope.length > 0 && (
            <Card style={styles.card}>
              <Text style={styles.sectionTitle}>Scope of Work</Text>
              {scope.map((s, idx) => (
                <View key={idx} style={styles.bulletRow}>
                  <CheckCircle2 size={15} color={colors.brand.cyan} />
                  <Text style={styles.bulletText}>{s}</Text>
                </View>
              ))}
            </Card>
          )}
        </ScrollView>
      )}

      {/* Booking / Quote Modal */}
      <Modal visible={Boolean(modalMode && target)} transparent animationType="slide" onRequestClose={() => setModalMode(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>
                {modalMode === 'QUOTATION' ? 'Request Custom Quotation' : 'Book Legal Service'}
              </Text>
              <Pressable onPress={() => setModalMode(null)}>
                <X size={20} color={colors.slate.muted} />
              </Pressable>
            </View>

            {successCode ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={32} color={colors.semantic.success} />
                <Text style={styles.successTitle}>Request Submitted!</Text>
                <Text style={styles.body}>Reference: {successCode}</Text>
                <Button
                  label="Go to My Bookings"
                  onPress={() => {
                    setModalMode(null);
                    router.push('/(customer)/bookings' as never);
                  }}
                />
              </View>
            ) : (
              <ScrollView contentContainerStyle={styles.sheetBody}>
                <Text style={styles.meta}>Service: {target?.title}</Text>
                <Text style={styles.meta}>Provider: {target?.companyId?.name}</Text>
                <TextField label="Organization Name (optional)" value={orgName} onChangeText={setOrgName} placeholder="Acme Pvt Ltd" />
                <TextField label="Contact Phone (optional)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+91 98..." />
                <TextField
                  label="Legal Requirements *"
                  value={requirements}
                  onChangeText={setRequirements}
                  multiline
                  numberOfLines={4}
                  placeholder="Describe your legal requirements (min 10 chars)..."
                  error={formError}
                />
                <Button
                  label={modalMode === 'QUOTATION' ? 'Submit Quote Request' : 'Confirm & Submit Booking'}
                  onPress={handleSubmit}
                  loading={submitting}
                />
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.lg },
  errText: { ...typography.bodyMedium, color: colors.semantic.error },
  scroll: { padding: spacing.base, gap: spacing.md, paddingBottom: spacing['3xl'] },
  card: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  priceCard: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.white, borderRadius: radii.xl },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  eyebrow: { fontSize: 10, fontFamily: 'Inter_700Bold', letterSpacing: 0.8, color: colors.slate.muted },
  title: { ...typography.h2, color: colors.navy.primary },
  priceBig: { ...typography.h1, color: colors.navy.primary },
  body: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 20 },
  meta: { ...typography.caption, color: colors.slate.muted },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  btnStack: { gap: spacing.xs, marginTop: spacing.xs },
  providerBox: { paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.slate.border },
  providerName: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  sectionTitle: { ...typography.h3, color: colors.navy.primary },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs },
  bulletText: { ...typography.bodySmall, color: colors.slate.body, flex: 1 },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radii['2xl'], borderTopRightRadius: radii['2xl'], maxHeight: '85%', padding: spacing.base },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  sheetTitle: { ...typography.h3, color: colors.navy.primary },
  sheetBody: { gap: spacing.xs, paddingBottom: spacing.xl },
  successBox: { alignItems: 'center', gap: spacing.md, paddingVertical: spacing.lg },
  successTitle: { ...typography.h2, color: colors.navy.primary },
});
