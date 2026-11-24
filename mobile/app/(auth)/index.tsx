import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import {
  ShieldCheck,
  Lock,
  Briefcase,
  Scale,
  ArrowRight,
  Shield,
  FileCheck2,
} from 'lucide-react-native';
import { Screen } from '../../src/components/common/Screen';
import { Button } from '../../src/components/common/Button';
import { Card } from '../../src/components/common/Card';
import { Badge } from '../../src/components/common/Badge';
import { colors, spacing, radii } from '../../src/theme/tokens';
import { typography } from '../../src/theme/typography';

export default function WelcomeLandingScreen() {
  const router = useRouter();

  return (
    <Screen
      scrollable
      edges={['top', 'bottom', 'left', 'right']}
      contentContainerStyle={styles.container}
    >
      {/* 1. TOP SUBTLE TRUST BAR */}
      <View style={styles.trustBar} accessibilityRole="header">
        <View style={styles.trustBarItem}>
          <View style={styles.beaconDot} />
          <Text style={styles.trustBarText}>Encrypted Institutional Gateway</Text>
        </View>
        <View style={styles.trustBarItem}>
          <Lock size={12} color={colors.navy.primary} style={styles.trustIcon} />
          <Text style={styles.trustBarText}>SRA Compliant</Text>
        </View>
      </View>

      {/* 2. BRAND IDENTIFIER */}
      <View style={styles.brandContainer}>
        <View style={styles.logoBadge}>
          <Text style={styles.logoText}>LP</Text>
        </View>
        <Text style={styles.platformTitle}>Legal Partner</Text>
        <Text style={styles.platformSubtitle}>
          LATERAL PLACEMENT CLEARINGHOUSE
        </Text>
      </View>

      {/* 3. HERO PROPOSITION CARD */}
      <Card style={styles.heroCard}>
        <View style={styles.heroBadgeRow}>
          <Badge
            label="Triple-Blind Advisory"
            variant="navy"
            size="sm"
          />
          <Badge
            label="AmLaw & Magic Circle"
            variant="accent"
            size="sm"
          />
        </View>

        <Text style={styles.heroHeadline}>
          Confidential Legal Talent.{'\n'}
          <Text style={styles.heroHeadlineItalic}>Intelligent Placement.</Text>
        </Text>

        <Text style={styles.heroNarrative}>
          An intelligence-led clearinghouse helping corporate law firms identify, evaluate, and recruit exceptional legal partners through confidential discovery, structured assessment, and informed decision-making.
        </Text>
      </Card>

      {/* 4. DISCRETION & IMPACT METRICS */}
      <View style={styles.metricsRow}>
        <View style={styles.metricCard}>
          <Text style={styles.metricNumber}>99.4%</Text>
          <Text style={styles.metricLabel}>NDA Adherence</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricNumber}>£420M+</Text>
          <Text style={styles.metricLabel}>Ported Billings</Text>
        </View>
        <View style={styles.metricCard}>
          <Text style={styles.metricNumber}>0</Text>
          <Text style={styles.metricLabel}>Identity Spills</Text>
        </View>
      </View>

      {/* 5. CORE INSTITUTIONAL PILLARS */}
      <View style={styles.pillarsSection}>
        <Text style={styles.sectionHeading}>Platform Capabilities</Text>

        {/* Pillar 1 */}
        <Card style={styles.pillarCard}>
          <View style={styles.pillarHeader}>
            <View style={styles.pillarIconContainer}>
              <Briefcase size={18} color={colors.navy.primary} />
            </View>
            <View style={styles.pillarTitleBlock}>
              <Text style={styles.pillarTitle}>Portable Book Audits</Text>
              <Text style={styles.pillarSubtitle}>Forensic realization analysis</Text>
            </View>
          </View>
          <Text style={styles.pillarDescription}>
            Certified partner accounting, origination splits, and verified realizations evaluated with institutional diligence.
          </Text>
        </Card>

        {/* Pillar 2 */}
        <Card style={styles.pillarCard}>
          <View style={styles.pillarHeader}>
            <View style={styles.pillarIconContainer}>
              <ShieldCheck size={18} color={colors.navy.primary} />
            </View>
            <View style={styles.pillarTitleBlock}>
              <Text style={styles.pillarTitle}>SRA &amp; Bar Governance</Text>
              <Text style={styles.pillarSubtitle}>Cryptographic privacy enclave</Text>
            </View>
          </View>
          <Text style={styles.pillarDescription}>
            Two-stage bilateral consent gates, ethical walls, and complete pseudonymity across initial reviews.
          </Text>
        </Card>

        {/* Pillar 3 */}
        <Card style={styles.pillarCard}>
          <View style={styles.pillarHeader}>
            <View style={styles.pillarIconContainer}>
              <Scale size={18} color={colors.navy.primary} />
            </View>
            <View style={styles.pillarTitleBlock}>
              <Text style={styles.pillarTitle}>Conflict Clearance</Text>
              <Text style={styles.pillarSubtitle}>Adverse party intelligence</Text>
            </View>
          </View>
          <Text style={styles.pillarDescription}>
            Automated screening against active mandates and firm client directories prior to candidate disclosure.
          </Text>
        </Card>
      </View>

      {/* 6. ACTION CONTROLS */}
      <View style={styles.actionsContainer}>
        <Button
          label="Sign In to Platform"
          variant="primary"
          size="lg"
          icon={<ArrowRight size={18} color={colors.white} />}
          iconPosition="right"
          onPress={() => router.push('/(auth)/login')}
          style={styles.signInButton}
        />

        <Button
          label="Request Platform Access"
          variant="outline"
          size="lg"
          onPress={() => router.push('/(auth)/signup')}
          style={styles.signUpButton}
        />

        <Text style={styles.accessNotice}>
          Authorised institutional access for Managing Partners, Lateral Hiring Committees, and SRA Compliance Officers.
        </Text>
      </View>

      {/* 7. REGULATORY COMPLIANCE FOOTER */}
      <View style={styles.footerContainer}>
        <View style={styles.footerTrustRow}>
          <Shield size={14} color={colors.slate.muted} />
          <Text style={styles.footerTrustText}>
            ISO/IEC 27001 Certified &bull; SOC 2 Type II Audited
          </Text>
        </View>
        <Text style={styles.footerLegalText}>
          Strict legal privilege &amp; SRA ethics protocols enforced across all mobile and workstation sessions.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.base,
    flexGrow: 1,
  },
  trustBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.canvas.cool,
    borderRadius: radii.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.base,
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  trustBarItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  beaconDot: {
    width: 6,
    height: 6,
    borderRadius: radii.full,
    backgroundColor: colors.semantic.success,
    marginRight: spacing.xs,
  },
  trustIcon: {
    marginRight: spacing.xs,
  },
  trustBarText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.slate.body,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  brandContainer: {
    alignItems: 'center',
    marginVertical: spacing.sm,
  },
  logoBadge: {
    width: 48,
    height: 48,
    borderRadius: radii.md,
    backgroundColor: colors.navy.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    shadowColor: colors.navy.dark,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  logoText: {
    fontFamily: typography.h1.fontFamily,
    fontSize: 22,
    fontWeight: '700',
    color: colors.white,
  },
  platformTitle: {
    ...typography.h1,
    fontSize: 24,
    lineHeight: 30,
    color: colors.navy.primary,
    textAlign: 'center',
  },
  platformSubtitle: {
    fontFamily: typography.caption.fontFamily,
    fontSize: 10,
    color: colors.slate.muted,
    fontWeight: '700',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginTop: spacing.xxs,
  },
  heroCard: {
    marginTop: spacing.md,
    padding: spacing.lg,
    borderColor: colors.slate.border,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.sm,
    flexWrap: 'wrap',
  },
  heroHeadline: {
    ...typography.h2,
    fontSize: 22,
    lineHeight: 28,
    color: colors.navy.primary,
    marginBottom: spacing.sm,
  },
  heroHeadlineItalic: {
    fontStyle: 'italic',
    fontWeight: '400',
  },
  heroNarrative: {
    ...typography.bodyMedium,
    color: colors.slate.body,
    lineHeight: 21,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginVertical: spacing.base,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.white,
    borderRadius: radii.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.slate.border,
  },
  metricNumber: {
    fontFamily: typography.h3.fontFamily,
    fontSize: 18,
    fontWeight: '700',
    color: colors.navy.primary,
  },
  metricLabel: {
    ...typography.caption,
    fontSize: 10,
    color: colors.slate.muted,
    marginTop: spacing.xxs,
    textAlign: 'center',
  },
  pillarsSection: {
    marginBottom: spacing.base,
  },
  sectionHeading: {
    ...typography.caption,
    fontSize: 11,
    color: colors.slate.muted,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: spacing.sm,
    marginLeft: spacing.xxs,
  },
  pillarCard: {
    marginBottom: spacing.sm,
    padding: spacing.md,
  },
  pillarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  pillarIconContainer: {
    width: 34,
    height: 34,
    borderRadius: radii.sm,
    backgroundColor: colors.canvas.cool,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  pillarTitleBlock: {
    flex: 1,
  },
  pillarTitle: {
    ...typography.bodyMedium,
    fontWeight: '700',
    color: colors.navy.primary,
  },
  pillarSubtitle: {
    ...typography.caption,
    fontSize: 11,
    color: colors.slate.muted,
  },
  pillarDescription: {
    ...typography.bodySmall,
    color: colors.slate.body,
    lineHeight: 18,
  },
  actionsContainer: {
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  signInButton: {
    width: '100%',
  },
  signUpButton: {
    width: '100%',
    backgroundColor: colors.white,
  },
  accessNotice: {
    ...typography.caption,
    fontSize: 11,
    color: colors.slate.muted,
    textAlign: 'center',
    lineHeight: 16,
    paddingHorizontal: spacing.sm,
    marginTop: spacing.xs,
  },
  footerContainer: {
    paddingTop: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.slate.border,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  footerTrustRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  footerTrustText: {
    ...typography.caption,
    fontSize: 10,
    fontWeight: '600',
    color: colors.slate.muted,
  },
  footerLegalText: {
    ...typography.caption,
    fontSize: 10,
    color: colors.slate.muted,
    textAlign: 'center',
    lineHeight: 14,
  },
});
