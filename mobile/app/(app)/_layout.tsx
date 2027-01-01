import React from 'react';
import { Redirect, Tabs } from 'expo-router';
import {
  Home,
  Users,
  Briefcase,
  MessageSquare,
  MoreHorizontal,
} from 'lucide-react-native';
import { ActiveRoleBanner } from '../../src/components/navigation/ActiveRoleBanner';
import { useAuth } from '../../src/auth/authContext';
import { canAccessRouteGroup, getHomeRouteForRole } from '../../src/auth/roleRouting';
import { colors } from '../../src/theme/tokens';
import { View, StyleSheet } from 'react-native';

export default function AppLayout() {
  const { user, actualRole, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect href={'/(auth)/login' as never} />;

  const verifiedRole = user?.role || actualRole;
  if (!canAccessRouteGroup(verifiedRole, '(app)')) {
    return <Redirect href={getHomeRouteForRole(verifiedRole) as never} />;
  }

  return (
    <View style={styles.container}>
      <ActiveRoleBanner />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.coral.primary,
          tabBarInactiveTintColor: colors.slate.muted,
          tabBarStyle: styles.tabBar,
          tabBarLabelStyle: styles.tabBarLabel,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Home',
            tabBarIcon: ({ color, size }) => <Home size={size || 20} color={color} />,
          }}
        />

        <Tabs.Screen
          name="candidates"
          options={{
            title: 'Candidates',
            tabBarIcon: ({ color, size }) => <Users size={size || 20} color={color} />,
          }}
        />

        <Tabs.Screen
          name="mandates"
          options={{
            title: 'Mandates',
            tabBarIcon: ({ color, size }) => <Briefcase size={size || 20} color={color} />,
          }}
        />

        <Tabs.Screen
          name="messages"
          options={{
            title: 'Messages',
            tabBarIcon: ({ color, size }) => <MessageSquare size={size || 20} color={color} />,
          }}
        />

        <Tabs.Screen
          name="more"
          options={{
            title: 'More',
            tabBarIcon: ({ color, size }) => <MoreHorizontal size={size || 20} color={color} />,
          }}
        />

        {/* Hidden sub-screens (accessible via navigation/more) */}
        <Tabs.Screen
          name="interviews"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="consent-nda"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="conflicts"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="portability"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="audit-logs"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="settings"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="admin/access-requests"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="admin/users"
          options={{
            tabBarItemStyle: { display: 'none' },
            tabBarButton: () => null,
          }}
        />
      </Tabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.canvas.background,
  },
  tabBar: {
    backgroundColor: colors.white,
    borderTopColor: colors.slate.border,
    borderTopWidth: 1,
    height: 60,
    paddingBottom: 8,
    paddingTop: 6,
  },
  tabBarLabel: {
    fontSize: 11,
    fontFamily: 'Inter_600SemiBold',
  },
});
