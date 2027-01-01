import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Menu } from 'lucide-react-native';
import { Screen } from '../common/Screen';
import { BrandLogo } from '../common/BrandLogo';
import { PortalNavDrawer } from './PortalNavDrawer';
import { CUSTOMER_NAV_ITEMS, PROVIDER_NAV_ITEMS } from './portalNavConfig';
import { colors, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface HubScreenShellProps {
  role: 'CUSTOMER' | 'PROVIDER';
  title: string;
  activeNavId: string;
  children: React.ReactNode;
}

export function HubScreenShell({
  role,
  title,
  activeNavId,
  children,
}: HubScreenShellProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const portalLabel = role === 'PROVIDER' ? 'PROVIDER CONSOLE' : 'CUSTOMER PORTAL';
  const navItems = role === 'PROVIDER' ? PROVIDER_NAV_ITEMS : CUSTOMER_NAV_ITEMS;

  return (
    <Screen edges={['top', 'left', 'right']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => setDrawerOpen(true)}
          style={styles.brandTrigger}
          accessibilityRole="button"
          accessibilityLabel={`Open ${portalLabel} menu`}
          hitSlop={6}
        >
          <Menu size={20} color={colors.editorial.inverse} />
          <View>
            <BrandLogo height={22} />
            <Text style={styles.portalLabel}>{portalLabel}</Text>
          </View>
        </Pressable>
      </View>
      <View style={styles.titleBar}>
        <Text style={styles.title}>{title}</Text>
      </View>
      <View style={styles.body}>{children}</View>
      <PortalNavDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        portalLabel={portalLabel}
        items={navItems}
        activeId={activeNavId}
      />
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
    borderBottomColor: colors.editorial.border,
  },
  brandTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  portalLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
    color: colors.editorial.accent,
  },
  titleBar: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
  },
  title: {
    ...typography.h2,
    color: colors.editorial.inverse,
  },
  body: {
    flex: 1,
  },
});
