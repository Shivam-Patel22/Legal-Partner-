import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { LayoutDashboard, Building2, Users, ClipboardList, Shield } from 'lucide-react-native';
import { useAuth } from '../../src/auth/authContext';
import { getHomeRouteForRole, isAdminRole } from '../../src/auth/roleRouting';
import { colors } from '../../src/theme/tokens';

export default function AdminLayout() {
  const { user, actualRole, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href={'/(auth)/login' as never} />;

  const verifiedRole = user?.role || actualRole;
  if (!isAdminRole(verifiedRole)) {
    return <Redirect href={getHomeRouteForRole(verifiedRole) as never} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.cyanDark,
        tabBarInactiveTintColor: colors.slate.muted,
        tabBarStyle: { backgroundColor: colors.white, borderTopColor: colors.brand.cardBorder },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Overview', tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} /> }} />
      <Tabs.Screen name="providers" options={{ title: 'Providers', tabBarIcon: ({ color, size }) => <Building2 size={size} color={color} /> }} />
      <Tabs.Screen name="users" options={{ title: 'Users', tabBarIcon: ({ color, size }) => <Users size={size} color={color} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Admin', tabBarIcon: ({ color, size }) => <Shield size={size} color={color} /> }} />
      <Tabs.Screen name="services" options={{ href: null }} />
      <Tabs.Screen name="invoices" options={{ href: null }} />
      <Tabs.Screen name="reviews" options={{ href: null }} />
      <Tabs.Screen name="jobs" options={{ href: null }} />
      <Tabs.Screen name="subscriptions" options={{ href: null }} />
      <Tabs.Screen name="payments" options={{ href: null }} />
      <Tabs.Screen name="approvals" options={{ href: null }} />
      <Tabs.Screen name="cms" options={{ href: null }} />
      <Tabs.Screen name="compliance" options={{ href: null }} />
      <Tabs.Screen name="consultants" options={{ href: null }} />
      <Tabs.Screen name="inquiries" options={{ href: null }} />
      <Tabs.Screen name="logs" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="pricing" options={{ href: null }} />
      <Tabs.Screen name="reports" options={{ href: null }} />
      <Tabs.Screen name="requests" options={{ href: null }} />
      <Tabs.Screen name="roles" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}
