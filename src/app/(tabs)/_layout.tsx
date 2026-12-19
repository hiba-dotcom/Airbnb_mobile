import { Tabs } from 'expo-router/js-tabs';
import { Text } from 'react-native';

import { colors } from '@/theme';

function icon(emoji: string) {
  return function TabIcon() {
    return <Text style={{ fontSize: 20 }}>{emoji}</Text>;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.muted,
        headerTitleAlign: 'center',
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorer', tabBarIcon: icon('🔎') }} />
      <Tabs.Screen name="bookings" options={{ title: 'Mes réservations', tabBarLabel: 'Réservations', tabBarIcon: icon('🧳') }} />
      <Tabs.Screen name="account" options={{ title: 'Mon compte', tabBarLabel: 'Compte', tabBarIcon: icon('👤') }} />
    </Tabs>
  );
}
