import React from 'react';
import { Tabs } from 'expo-router';
import { LayoutDashboard, Briefcase, ClipboardList, Receipt, Building2 } from 'lucide-react-native';
import { colors } from '../../src/theme/tokens';

export default function ProviderLayout() {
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
    </Tabs>
  );
}
