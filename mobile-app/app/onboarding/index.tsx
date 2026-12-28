import React, { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Building2, FileText, MessageSquare, Scale } from 'lucide-react-native';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { PrimaryButton, SecondaryButton } from '@/components/common/Buttons';
import { useAuth } from '@/context/AuthContext';
import { colors, radii, shadows, spacing, typography } from '@/theme';

interface OnboardingSlide {
  id: string;
  badge: string;
  title: string;
  description: string;
  showLogo?: boolean;
  icon: 'scale' | 'building' | 'quote' | 'manage';
}

const SLIDES: OnboardingSlide[] = [
  {
    id: 'discover',
    badge: 'MY LEGAL TEAM',
    title: 'Discover Legal Services',
    description:
      'Browse incorporation, trademark, contract drafting, and corporate compliance services across verified legal practices.',
    showLogo: true,
    icon: 'scale',
  },
  {
    id: 'providers',
    badge: 'VERIFIED DIRECTORY',
    title: 'Compare Verified Providers',
    description:
      'Evaluate verified law firms, practice areas, turnaround times, and transparent pricing before engaging.',
    icon: 'building',
  },
  {
    id: 'book',
    badge: 'TRANSPARENT ENGAGEMENT',
    title: 'Book Services or Request Quotations',
    description:
      'Book fixed-price legal services directly or request custom quotations tailored to your matter requirements.',
    icon: 'quote',
  },
  {
    id: 'manage',
    badge: 'UNIFIED WORKSPACE',
    title: 'Manage Bookings, Documents & Communication',
    description:
      'Track milestones, exchange supporting documents, review invoices, and communicate securely in real time.',
    icon: 'manage',
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { completeOnboarding } = useAuth();
  const listRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => setReduceMotion(Boolean(enabled)))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      fadeAnim.setValue(1);
      return;
    }
    fadeAnim.setValue(0.85);
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 240,
      useNativeDriver: true,
    }).start();
  }, [activeIndex, fadeAnim, reduceMotion]);

  const handleFinish = async (target: '/(auth)/login' | '/(auth)/signup' = '/(auth)/login') => {
    await completeOnboarding();
    router.replace(target);
  };

  const goToIndex = (index: number) => {
    listRef.current?.scrollToIndex({ index, animated: !reduceMotion });
    setActiveIndex(index);
  };

  const isLast = activeIndex === SLIDES.length - 1;

  const renderIcon = (icon: OnboardingSlide['icon']) => {
    if (icon === 'scale') return <Scale size={44} color={colors.accent} />;
    if (icon === 'building') return <Building2 size={44} color={colors.accent} />;
    if (icon === 'quote') return <FileText size={44} color={colors.accent} />;
    return <MessageSquare size={44} color={colors.accent} />;
  };

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.topBar}>
        <View style={styles.stepPill}>
          <Text style={styles.stepText}>
            {activeIndex + 1} / {SLIDES.length}
          </Text>
        </View>
        {!isLast ? (
          <Pressable
            onPress={() => handleFinish('/(auth)/login')}
            accessibilityRole="button"
            accessibilityLabel="Skip onboarding"
            hitSlop={10}
            style={styles.skipButton}
          >
            <Text style={styles.skipText}>Skip</Text>
          </Pressable>
        ) : (
          <View style={styles.skipPlaceholder} />
        )}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        onMomentumScrollEnd={(e) => {
          const next = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
          setActiveIndex(next);
        }}
        renderItem={({ item }) => (
          <Animated.View style={[styles.slide, { width, opacity: fadeAnim }]}>
            <View style={styles.illustrationCard}>
              {item.showLogo ? (
                <Image
                  source={require('@/assets/images/logo.png')}
                  style={styles.logo}
                  resizeMode="contain"
                  accessibilityLabel="My Legal Team logo"
                />
              ) : null}
              <View style={styles.iconCircle}>{renderIcon(item.icon)}</View>
            </View>

            <Text style={styles.badge}>{item.badge}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </Animated.View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dots} accessibilityLabel={`Slide ${activeIndex + 1} of ${SLIDES.length}`}>
          {SLIDES.map((s, idx) => (
            <View key={s.id} style={[styles.dot, idx === activeIndex && styles.dotActive]} />
          ))}
        </View>

        <View style={styles.ctaRow}>
          {activeIndex > 0 ? (
            <SecondaryButton
              label="Previous"
              onPress={() => goToIndex(activeIndex - 1)}
              style={styles.secondaryCta}
            />
          ) : null}
          <PrimaryButton
            label={isLast ? 'Get Started' : 'Next'}
            onPress={() => {
              if (isLast) {
                handleFinish('/(auth)/login');
              } else {
                goToIndex(activeIndex + 1);
              }
            }}
            style={styles.primaryCta}
          />
        </View>

        {isLast ? (
          <Pressable
            onPress={() => handleFinish('/(auth)/signup')}
            accessibilityRole="button"
            style={styles.createAccountLink}
          >
            <Text style={styles.createAccountText}>
              New here? <Text style={styles.createAccountHighlight}>Create an account</Text>
            </Text>
          </Pressable>
        ) : null}
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
  },
  stepPill: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
  },
  stepText: {
    ...typography.caption,
    color: colors.textMuted,
  },
  skipButton: {
    minHeight: 44,
    minWidth: 44,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  skipPlaceholder: {
    minHeight: 44,
    minWidth: 44,
  },
  skipText: {
    ...typography.label,
    color: colors.accentDark,
  },
  slide: {
    flex: 1,
    paddingHorizontal: spacing.xl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  illustrationCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: colors.card,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xxl,
    ...shadows.md,
  },
  logo: {
    width: 180,
    height: 48,
    marginBottom: spacing.lg,
  },
  iconCircle: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.surfaceTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    ...typography.caption,
    color: colors.accentDark,
    letterSpacing: 1,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  title: {
    ...typography.display,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  description: {
    ...typography.bodyLg,
    color: colors.textSecondary,
    textAlign: 'center',
    maxWidth: 340,
  },
  footer: {
    paddingHorizontal: spacing.xl,
    paddingBottom: spacing.xl,
    paddingTop: spacing.md,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xl,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.borderStrong,
  },
  dotActive: {
    width: 24,
    backgroundColor: colors.primary,
  },
  ctaRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  secondaryCta: {
    flex: 1,
  },
  primaryCta: {
    flex: 2,
  },
  createAccountLink: {
    marginTop: spacing.md,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  createAccountText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  createAccountHighlight: {
    ...typography.label,
    color: colors.accentDark,
  },
});
