import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  StyleSheet,
  Animated,
  Dimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  Bell,
  Briefcase,
  Building2,
  Calendar,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Receipt,
  Scale,
  Search,
  Settings,
  Sparkles,
  Star,
  Users,
  Video,
  X,
} from 'lucide-react-native';
import { BrandLogo } from '../common/BrandLogo';
import { Badge } from '../common/Badge';
import { PortalNavItem } from './portalNavConfig';
import { useAuth } from '../../auth/authContext';
import { colors, radii, spacing } from '../../theme/tokens';
import { typography } from '../../theme/typography';

interface PortalNavDrawerProps {
  visible: boolean;
  onClose: () => void;
  portalLabel: string;
  items: PortalNavItem[];
  activeId?: string;
}

const DRAWER_WIDTH = Math.min(Dimensions.get('window').width * 0.84, 320);

function getIconForItem(id: string, color: string) {
  switch (id) {
    case 'overview':
      return <LayoutDashboard size={18} color={color} />;
    case 'company':
    case 'companies':
      return <Building2 size={18} color={color} />;
    case 'services':
      return <Search size={18} color={color} />;
    case 'bookings':
    case 'jobs':
      return <Briefcase size={18} color={color} />;
    case 'invoices':
      return <Receipt size={18} color={color} />;
    case 'documents':
      return <FolderOpen size={18} color={color} />;
    case 'messages':
      return <MessageSquare size={18} color={color} />;
    case 'notifications':
      return <Bell size={18} color={color} />;
    case 'reviews':
      return <Star size={18} color={color} />;
    case 'applications':
      return <ClipboardList size={18} color={color} />;
    case 'practice':
    case 'engagements':
      return <Scale size={18} color={color} />;
    case 'consultations':
      return <ExternalLink size={18} color={color} />;
    case 'clinics':
      return <Video size={18} color={color} />;
    case 'team':
      return <Users size={18} color={color} />;
    case 'compliance':
      return <Calendar size={18} color={color} />;
    case 'subscription':
      return <CreditCard size={18} color={color} />;
    case 'pricing':
      return <Sparkles size={18} color={color} />;
    case 'account':
      return <Settings size={18} color={color} />;
    case 'help':
      return <HelpCircle size={18} color={color} />;
    default:
      return <FileText size={18} color={color} />;
  }
}

export function PortalNavDrawer({
  visible,
  onClose,
  portalLabel,
  items,
  activeId = 'overview',
}: PortalNavDrawerProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useAuth();
  const slideAnim = useRef(new Animated.Value(-DRAWER_WIDTH)).current;

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: visible ? 0 : -DRAWER_WIDTH,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [visible, slideAnim]);

  const handleNavigate = (href: string) => {
    onClose();
    router.push(href as never);
  };

  const handleLogout = async () => {
    onClose();
    await logout();
  };

  const sections = items.reduce<Array<{ title: string; rows: PortalNavItem[] }>>((acc, item) => {
    const title = item.section || 'Menu';
    const existing = acc.find((g) => g.title === title);
    if (existing) {
      existing.rows.push(item);
    } else {
      acc.push({ title, rows: [item] });
    }
    return acc;
  }, []);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close navigation menu"
          accessibilityRole="button"
        />
        <Animated.View
          style={[
            styles.drawer,
            {
              width: DRAWER_WIDTH,
              paddingTop: Math.max(insets.top, spacing.base),
              paddingBottom: Math.max(insets.bottom, spacing.base),
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          <View style={styles.header}>
            <View style={styles.headerBrand}>
              <BrandLogo height={24} />
              <Text style={styles.portalLabel}>{portalLabel}</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={styles.closeBtn}
              accessibilityLabel="Close menu"
              accessibilityRole="button"
              hitSlop={8}
            >
              <X size={20} color={colors.editorial.inverse} />
            </Pressable>
          </View>

          {user && (
            <View style={styles.userCard}>
              <View style={styles.userMeta}>
                <Text style={styles.userName} numberOfLines={1}>
                  {user.fullName || 'Account'}
                </Text>
                <Text style={styles.userEmail} numberOfLines={1}>
                  {user.email}
                </Text>
              </View>
              <Badge label={user.role.replace(/_/g, ' ')} tone="neutral" size="sm" />
            </View>
          )}

          <ScrollView
            style={styles.menuScroll}
            contentContainerStyle={styles.menuContent}
            showsVerticalScrollIndicator={false}
          >
            {sections.map((section) => (
              <View key={section.title} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.title}</Text>
                {section.rows.map((item) => {
                  const isActive = item.id === activeId;
                  const iconColor = isActive ? colors.editorial.inverse : colors.slate.muted;
                  return (
                    <Pressable
                      key={item.id}
                      onPress={() => handleNavigate(item.href)}
                      style={({ pressed }) => [
                        styles.menuItem,
                        isActive && styles.menuItemActive,
                        pressed && styles.menuItemPressed,
                      ]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                    >
                      {getIconForItem(item.id, iconColor)}
                      <Text
                        style={[styles.menuLabel, isActive && styles.menuLabelActive]}
                        numberOfLines={1}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              onPress={() => void handleLogout()}
              style={({ pressed }) => [styles.logoutBtn, pressed && styles.menuItemPressed]}
              accessibilityRole="button"
              accessibilityLabel="Sign Out"
            >
              <LogOut size={18} color={colors.semantic.error} />
              <Text style={styles.logoutText}>Sign Out</Text>
            </Pressable>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(8, 8, 8, 0.42)',
  },
  drawer: {
    height: '100%',
    backgroundColor: colors.white,
    borderRightWidth: 1,
    borderRightColor: colors.editorial.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingBottom: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.editorial.border,
    backgroundColor: colors.editorial.background,
  },
  headerBrand: {
    flex: 1,
    gap: 2,
  },
  portalLabel: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 1,
    color: colors.editorial.accent,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.editorial.border,
    backgroundColor: colors.white,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.editorial.border,
    backgroundColor: colors.editorial.background,
  },
  userMeta: {
    flex: 1,
  },
  userName: {
    ...typography.bodySmall,
    fontFamily: 'Inter_700Bold',
    color: colors.editorial.inverse,
  },
  userEmail: {
    ...typography.caption,
    color: colors.slate.muted,
    marginTop: 1,
  },
  menuScroll: {
    flex: 1,
  },
  menuContent: {
    padding: spacing.md,
    gap: spacing.md,
  },
  section: {
    gap: 2,
  },
  sectionTitle: {
    fontSize: 10,
    fontFamily: 'Inter_700Bold',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: colors.slate.muted,
    paddingHorizontal: spacing.sm,
    marginBottom: 4,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.lg,
  },
  menuItemActive: {
    backgroundColor: colors.editorial.surface,
  },
  menuItemPressed: {
    backgroundColor: colors.editorial.surface,
    opacity: 0.85,
  },
  menuLabel: {
    ...typography.bodyMedium,
    fontFamily: 'Inter_500Medium',
    color: colors.editorial.text,
    flex: 1,
  },
  menuLabelActive: {
    fontFamily: 'Inter_700Bold',
    color: colors.editorial.inverse,
  },
  footer: {
    paddingHorizontal: spacing.base,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.editorial.border,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.full,
    borderWidth: 1,
    borderColor: colors.semantic.errorBorder,
    backgroundColor: colors.semantic.errorBg,
  },
  logoutText: {
    ...typography.button,
    color: colors.semantic.error,
  },
});
