import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, RefreshControl, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  MapPin,
  LayoutDashboard,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { Button } from '../../src/components/common/Button';
import { BrandLogo } from '../../src/components/common/BrandLogo';
import { useAuth } from '../../src/auth/authContext';
import { apiClient } from '../../src/api/client';
import { ENDPOINTS } from '../../src/api/endpoints';
import { CategoryItem, CompanySummary, ServiceListing } from '../../src/api/marketplaceTypes';
import { colors, radii, spacing } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function PublicHomeScreen() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [searchText, setSearchText] = useState('');
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [companies, setCompanies] = useState<CompanySummary[]>([]);
  const [services, setServices] = useState<ServiceListing[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    await Promise.allSettled([
      apiClient<CategoryItem[]>(ENDPOINTS.CATEGORIES).then((res) => {
        if (res.success && Array.isArray(res.data)) setCategories(res.data);
      }),
      apiClient<{ items?: CompanySummary[] } | CompanySummary[]>(`${ENDPOINTS.COMPANIES}?limit=4`).then((res) => {
        if (res.success && res.data) {
          const list = Array.isArray(res.data) ? res.data : res.data.items || [];
          setCompanies(list.slice(0, 4));
        }
      }),
      apiClient<{ items?: ServiceListing[] } | ServiceListing[]>(`${ENDPOINTS.SERVICES}?limit=4`).then((res) => {
        if (res.success && res.data) {
          const list = Array.isArray(res.data) ? res.data : res.data.items || [];
          setServices(list.slice(0, 4));
        }
      }),
    ]);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  const goToDashboard = () => {
    if (!user) return router.push('/(auth)/login' as never);
    if (user.role === 'CUSTOMER') return router.push('/(customer)' as never);
    if (['PROVIDER', 'PROVIDER_ADMIN', 'PROVIDER_MEMBER'].includes(user.role)) return router.push('/(provider)' as never);
    if (user.role === 'SUPER_ADMIN' || user.role === 'PLATFORM_ADMIN') return router.push('/(admin)' as never);
    return router.push('/(app)' as never);
  };

  const handleSearch = () => {
    const q = searchText.trim();
    router.push((q ? `/(public)/services?search=${encodeURIComponent(q)}` : '/(public)/services') as never);
  };

  return (
    <Screen edges={['top', 'left', 'right']}>
      {/* Sticky Header */}
      <View style={styles.header}>
        <BrandLogo height={30} />
        <Pressable onPress={goToDashboard} style={styles.headerBtn}>
          {isAuthenticated ? (
            <>
              <LayoutDashboard size={14} color={colors.white} />
              <Text style={styles.headerBtnText}>Dashboard</Text>
            </>
          ) : (
            <Text style={styles.headerBtnText}>Sign In</Text>
          )}
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={styles.hero}>
          <Badge label="VERIFIED LEGAL MARKETPLACE" tone="info" size="sm" />
          <Text style={styles.heroTitle}>Find the Right Legal Expertise for Your Business</Text>
          <Text style={styles.heroSubtitle}>
            Discover verified law firms, compare transparent pricing, request custom quotations, and book legal services in one place.
          </Text>

          <View style={styles.searchBar}>
            <Search size={18} color={colors.slate.muted} />
            <TextInput
              value={searchText}
              onChangeText={setSearchText}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
              placeholder="Search trademark, incorporation, contracts..."
              placeholderTextColor={colors.slate.muted}
              style={styles.searchInput}
            />
            <Pressable onPress={handleSearch} style={styles.searchBtn}>
              <Text style={styles.searchBtnText}>Go</Text>
            </Pressable>
          </View>
        </View>

        {/* Browse Categories */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View>
              <Text style={styles.eyebrow}>PRACTICE TAXONOMY</Text>
              <Text style={styles.sectionTitle}>Browse by Category</Text>
            </View>
            <Pressable onPress={() => router.push('/(public)/services' as never)}>
              <Text style={styles.linkText}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            {categories.slice(0, 6).map((cat) => (
              <Card
                key={cat._id}
                onPress={() => router.push(`/(public)/services?category=${encodeURIComponent(cat.name)}` as never)}
                style={styles.catCard}
              >
                <Text style={styles.catTitle} numberOfLines={2}>
                  {cat.name}
                </Text>
                <Text style={styles.catDesc} numberOfLines={2}>
                  {cat.description || 'Explore verified legal offerings.'}
                </Text>
                <View style={styles.catFooter}>
                  <Text style={styles.catLink}>Explore</Text>
                  <ArrowRight size={13} color={colors.brand.cyanDark} />
                </View>
              </Card>
            ))}
          </View>
        </View>

        {/* Featured Services */}
        {services.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Featured Services</Text>
              <Pressable onPress={() => router.push('/(public)/services' as never)}>
                <Text style={styles.linkText}>See All</Text>
              </Pressable>
            </View>
            {services.map((svc) => (
              <Card
                key={svc._id}
                onPress={() => router.push(`/(public)/services/${svc.slug}` as never)}
                style={styles.listCard}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {svc.title}
                  </Text>
                  <Text style={styles.priceText}>
                    {svc.pricingModel === 'QUOTATION' || svc.price === undefined
                      ? 'Quote'
                      : `${svc.currency} ${svc.price.toLocaleString()}`}
                  </Text>
                </View>
                <Text style={styles.cardSub} numberOfLines={2}>
                  {svc.shortDescription}
                </Text>
                {svc.companyId?.name && (
                  <Text style={styles.metaText}>{svc.companyId.name}</Text>
                )}
              </Card>
            ))}
          </View>
        )}

        {/* Featured Law Firms */}
        {companies.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Verified Providers</Text>
              <Pressable onPress={() => router.push('/(public)/companies' as never)}>
                <Text style={styles.linkText}>Browse All</Text>
              </Pressable>
            </View>
            {companies.map((comp) => (
              <Card
                key={comp._id}
                onPress={() => router.push(`/(public)/companies/${comp.slug}` as never)}
                style={styles.listCard}
              >
                <View style={styles.rowBetween}>
                  <Text style={styles.cardTitle} numberOfLines={1}>
                    {comp.name}
                  </Text>
                  {comp.verificationStatus === 'VERIFIED' && (
                    <ShieldCheck size={16} color={colors.brand.cyan} />
                  )}
                </View>
                {comp.headquarters && (
                  <View style={styles.locRow}>
                    <MapPin size={12} color={colors.slate.muted} />
                    <Text style={styles.metaText}>{comp.headquarters}</Text>
                  </View>
                )}
              </Card>
            ))}
          </View>
        )}

        {/* Quick Links */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Explore Platform</Text>
          <View style={styles.chipWrap}>
            {[
              { label: 'About Us', href: '/(public)/about' },
              { label: 'Insights & Blog', href: '/(public)/blog' },
              { label: 'Careers', href: '/(public)/careers' },
              { label: 'Partners', href: '/(public)/partners' },
              { label: 'Testimonials', href: '/(public)/testimonials' },
              { label: 'FAQs', href: '/(public)/faqs' },
              { label: 'Contact Us', href: '/(public)/contact' },
              { label: 'Privacy Policy', href: '/(public)/legal/privacy' },
              { label: 'Terms of Use', href: '/(public)/legal/terms' },
            ].map((item) => (
              <Pressable
                key={item.href}
                onPress={() => router.push(item.href as never)}
                style={styles.chip}
              >
                <Text style={styles.chipText}>{item.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {!isAuthenticated && (
          <Card style={styles.ctaCard}>
            <Text style={styles.ctaTitle}>Get Started with My Legal Service</Text>
            <Text style={styles.cardSub}>
              Register as a customer to book services or as a law firm to publish your offerings.
            </Text>
            <View style={styles.ctaRow}>
              <Button
                label="Sign In"
                variant="outline"
                onPress={() => router.push('/(auth)/login' as never)}
                style={styles.flex1}
              />
              <Button
                label="Create Account"
                variant="primary"
                onPress={() => router.push('/(auth)/signup' as never)}
                style={styles.flex1}
              />
            </View>
          </Card>
        )}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.cardBorder,
  },
  headerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.brand.cyan,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.lg,
  },
  headerBtnText: { ...typography.bodySmall, color: colors.white, fontFamily: 'Inter_700Bold' },
  scroll: { padding: spacing.base, gap: spacing.lg, paddingBottom: spacing['3xl'] },
  hero: {
    backgroundColor: colors.brand.navy,
    borderRadius: radii['2xl'],
    padding: spacing.lg,
    gap: spacing.sm,
  },
  heroTitle: { ...typography.h2, color: colors.white, lineHeight: 28 },
  heroSubtitle: { ...typography.bodySmall, color: 'rgba(255, 255, 255, 0.8)', lineHeight: 20 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    paddingHorizontal: spacing.sm + 2,
    marginTop: spacing.xs,
    minHeight: 46,
    gap: spacing.xs,
  },
  searchInput: { flex: 1, ...typography.bodySmall, color: colors.slate.dark, paddingVertical: 8 },
  searchBtn: {
    backgroundColor: colors.brand.cyan,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.md,
  },
  searchBtnText: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.white },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  eyebrow: { fontSize: 10, fontFamily: 'Inter_700Bold', letterSpacing: 1, color: colors.brand.cyanDark },
  sectionTitle: { ...typography.h3, color: colors.navy.primary },
  linkText: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  catCard: {
    width: '48.5%',
    backgroundColor: colors.brand.cardBg,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.xl,
    padding: spacing.md,
    gap: 6,
  },
  catTitle: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.navy.primary },
  catDesc: { ...typography.caption, color: colors.slate.muted },
  catFooter: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  catLink: { ...typography.caption, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  listCard: {
    backgroundColor: colors.brand.cardBg,
    borderColor: colors.brand.cardBorder,
    borderRadius: radii.xl,
    gap: 6,
    padding: spacing.md,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm },
  cardTitle: { ...typography.bodyMedium, fontFamily: 'Inter_700Bold', color: colors.navy.primary, flex: 1 },
  cardSub: { ...typography.bodySmall, color: colors.slate.body },
  priceText: { ...typography.bodySmall, fontFamily: 'Inter_700Bold', color: colors.brand.cyanDark },
  metaText: { ...typography.caption, color: colors.slate.muted },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.full,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.brand.cardBorder,
  },
  chipText: { ...typography.caption, fontFamily: 'Inter_600SemiBold', color: colors.navy.primary },
  ctaCard: { gap: spacing.sm, borderColor: colors.brand.cardBorder, backgroundColor: colors.white },
  ctaTitle: { ...typography.h3, color: colors.navy.primary },
  ctaRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xs },
  flex1: { flex: 1 },
});
