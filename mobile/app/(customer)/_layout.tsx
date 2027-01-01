import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import { LayoutDashboard, Briefcase, Receipt, Star, User } from 'lucide-react-native';
import { useAuth } from '../../src/auth/authContext';
import { getHomeRouteForRole, isCustomerRole } from '../../src/auth/roleRouting';
import { colors } from '../../src/theme/tokens';

export default function CustomerLayout() {
  const { user, actualRole, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href={'/(auth)/login' as never} />;

  const verifiedRole = user?.role || actualRole;
  if (!isCustomerRole(verifiedRole)) {
    return <Redirect href={getHomeRouteForRole(verifiedRole) as never} />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.brand.cyanDark,
        tabBarInactiveTintColor: colors.slate.muted,
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.brand.cardBorder,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Overview',
          tabBarIcon: ({ color, size }) => <LayoutDashboard size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="bookings"
        options={{
          title: 'Bookings',
          tabBarIcon: ({ color, size }) => <Briefcase size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="invoices"
        options={{
          title: 'Invoices',
          tabBarIcon: ({ color, size }) => <Receipt size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="reviews"
        options={{
          title: 'Reviews',
          tabBarIcon: ({ color, size }) => <Star size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Account',
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
      <Tabs.Screen name="messages" options={{ href: null }} />
      <Tabs.Screen name="notifications" options={{ href: null }} />
      <Tabs.Screen name="documents" options={{ href: null }} />
      <Tabs.Screen name="applications" options={{ href: null }} />
      <Tabs.Screen name="consultations" options={{ href: null }} />
      <Tabs.Screen name="clinics" options={{ href: null }} />
      <Tabs.Screen name="team" options={{ href: null }} />
      <Tabs.Screen name="engagements" options={{ href: null }} />
      <Tabs.Screen name="compliance" options={{ href: null }} />
    </Tabs>
  );
}
