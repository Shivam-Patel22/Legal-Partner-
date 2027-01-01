import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { LayoutDashboard, Briefcase, ClipboardList, Receipt, Building2 } from 'lucide-react-native';
import { useAuth } from '../../src/auth/authContext';
import { getHomeRouteForRole, isProviderRole } from '../../src/auth/roleRouting';
import { colors } from '../../src/theme/tokens';

export default function ProviderLayout() {
  const { user, actualRole, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href={'/(auth)/login' as never} />;

  const verifiedRole = user?.role || actualRole;
  if (!isProviderRole(verifiedRole)) {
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
      <Tabs.Screen name="services" options={{ title: 'Services', tabBarIcon: ({ color, size }) => <Briefcase size={size} color={color} /> }} />
      <Tabs.Screen name="bookings" options={{ title: 'Bookings', tabBarIcon: ({ color, size }) => <ClipboardList size={size} color={color} /> }} />
      <Tabs.Screen name="invoices" options={{ title: 'Invoices', tabBarIcon: ({ color, size }) => <Receipt size={size} color={color} /> }} />
      <Tabs.Screen name="profile" options={{ title: 'Company', tabBarIcon: ({ color, size }) => <Building2 size={size} color={color} /> }} />
      <Tabs.Screen name="company" options={{ href: null }} />
      <Tabs.Screen name="reviews" options={{ href: null }} />
      <Tabs.Screen name="messages" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="jobs" options={{ href: null }} />
      <Tabs.Screen name="subscription" options={{ href: null }} />
      <Tabs.Screen name="pricing" options={{ href: null }} />
      <Tabs.Screen name="practice" options={{ href: null }} />
      <Tabs.Screen name="clinics" options={{ href: null }} />
      <Tabs.Screen name="team" options={{ href: null }} />
      <Tabs.Screen name="engagements" options={{ href: null }} />
    </Tabs>
  );
}
