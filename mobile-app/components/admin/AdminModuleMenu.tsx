import React, { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Menu, Search, X } from 'lucide-react-native';
import { colors, radii, spacing, typography } from '@/theme';

export const ADMIN_MODULES = [
  { key: 'dashboard', label: '1. Dashboard Overview', route: '/admin' },
  { key: 'approvals', label: '2. Approvals Queue', route: '/admin/approvals' },
  { key: 'users', label: '3. Users & Clients', route: '/admin/users' },
  { key: 'providers', label: '4. Service Providers', route: '/admin/providers' },
  { key: 'consultants', label: '5. Consultants', route: '/admin/consultants' },
  { key: 'services', label: '6. Service Management', route: '/admin/services' },
  { key: 'pricing', label: '7. Pricing Management', route: '/admin/pricing' },
  { key: 'requests', label: '8. Service Requests', route: '/admin/requests' },
  { key: 'inquiries', label: '9. Contact Inquiries', route: '/admin/inquiries' },
  { key: 'invoices', label: '10. Invoices & Payments', route: '/admin/invoices' },
  { key: 'roles', label: '11. Roles & Permissions', route: '/admin/roles' },
  { key: 'reports', label: '12. Reports & Analytics', route: '/admin/reports' },
  { key: 'logs', label: '13. Activity Logs', route: '/admin/logs' },
  { key: 'cms', label: '14. Content & CMS', route: '/admin/cms' },
  { key: 'compliance', label: '15. Compliance & Rule 36', route: '/admin/compliance' },
  { key: 'notifications', label: '16. Notifications', route: '/admin/notifications' },
  { key: 'settings', label: '17. Settings', route: '/admin/settings' },
] as const;

export function AdminModuleMenuButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? ADMIN_MODULES.filter((m) => m.label.toLowerCase().includes(q)) : ADMIN_MODULES;
  }, [search]);

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel="Open admin modules menu"
        hitSlop={8}
        style={styles.menuBtn}
      >
        <Menu size={22} color={colors.text} />
      </Pressable>

      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={styles.modalRoot}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Platform Admin Modules (17)</Text>
            <Pressable onPress={() => setOpen(false)} hitSlop={8} style={styles.closeBtn}>
              <X size={22} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.searchBox}>
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Filter admin modules..."
              placeholderTextColor={colors.textMuted}
              style={styles.searchInput}
            />
          </View>

          <FlatList
            data={filtered}
            keyExtractor={(item) => item.key}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => {
                  setOpen(false);
                  router.push(item.route as never);
                }}
                style={({ pressed }) => [styles.itemRow, pressed && styles.itemPressed]}
              >
                <Text style={styles.itemText}>{item.label}</Text>
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  menuBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  modalRoot: { flex: 1, backgroundColor: colors.background, paddingTop: spacing.xxl, paddingHorizontal: spacing.lg },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing.md },
  modalTitle: { ...typography.h2, color: colors.text },
  closeBtn: { minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  searchInput: { flex: 1, ...typography.body, color: colors.text },
  itemRow: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.sm,
  },
  itemPressed: { backgroundColor: colors.surface },
  itemText: { ...typography.label, color: colors.text },
});
