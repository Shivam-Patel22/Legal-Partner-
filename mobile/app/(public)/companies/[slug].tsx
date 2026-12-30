import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ShieldCheck, MapPin } from 'lucide-react-native';
import { Screen } from '../../../src/components/common/Screen';
import { Card } from '../../../src/components/common/Card';
import { apiClient } from '../../../src/api/client';
import { ENDPOINTS } from '../../../src/api/endpoints';
import { CompanySummary, ServiceListing } from '../../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../../src/theme/tokens';
import { typography } from '../../../src/theme/typography';

export default function CompanyProfileScreen() {
  const router = useRouter();
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [company, setCompany] = useState<CompanySummary | null>(null);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    apiClient<{ company: CompanySummary; services?: ServiceListing[] }>(ENDPOINTS.COMPANY_BY_SLUG(slug))
      .then((res) => {
        if (res.success && res.data?.company) {
          setCompany(res.data.company);
          setServices(res.data.services || []);
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={colors.navy.primary} />
        </Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{company?.name || 'Company Profile'}</Text>
      </View>
      {loading ? (
        <View style={styles.center}><ActivityIndicator color={colors.brand.cyan} /></View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Card style={styles.card}>
            <View style={styles.row}>
              <Text style={styles.name}>{company?.name}</Text>
              {company?.verificationStatus === 'VERIFIED' && <ShieldCheck size={18} color={colors.brand.cyan} />}
            </View>
            {company?.headquarters && (
              <View style={styles.locRow}>
                <MapPin size={13} color={colors.slate.muted} />
                <Text style={styles.meta}>{company.headquarters}</Text>
              </View>
            )}
            <Text style={styles.body}>{company?.description || company?.introduction}</Text>
          </Card>
          {services.map((svc) => (
            <Card key={svc._id} onPress={() => router.push(`/(public)/services/${svc.slug}` as never)} style={styles.card}>
              <Text style={styles.svcTitle}>{svc.title}</Text>
              <Text style={styles.body} numberOfLines={2}>{svc.shortDescription}</Text>
            </Card>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, padding: spacing.base, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.brand.cardBorder },
  iconBtn: { padding: 4 },
  headerTitle: { ...typography.h3, color: colors.navy.primary, flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.base, gap: spacing.sm },
  card: { gap: 6, borderColor: colors.brand.cardBorder, backgroundColor: colors.brand.cardBg, borderRadius: radii.xl },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { ...typography.h2, color: colors.navy.primary, flex: 1 },
  svcTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  meta: { ...typography.caption, color: colors.slate.muted },
  body: { ...typography.bodySmall, color: colors.slate.body, lineHeight: 20 },
});
