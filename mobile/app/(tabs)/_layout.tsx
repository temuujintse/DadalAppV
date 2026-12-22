import { Tabs } from 'expo-router/js-tabs';
import { CalendarCheck, ListChecks, PawPrint, UserRound, Users } from 'lucide-react-native';
import { useNotificationsRuntime } from '@/features/notifications/hooks';
import { fontWeights, useTheme } from '@/theme';

/**
 * Bottom tabs (owner decision C2, 2026-12-10): Өнөөдөр · Дадал · Pet · Гэр бүл · Профайл.
 * Route names keep their URLs (`/home`, `/pet`, `/profile`) so deep links and notification
 * routes keep working. Quests and rewards are stack screens (`/quests`, `/rewards`).
 *
 * Motion (Direction B, DESIGN_SYSTEM §4): tab switches are instant (`animation: 'none'`) and
 * have no haptic, like the native iOS/Android tab bars.
 */
export default function TabsLayout() {
  const { colors } = useTheme();
  useNotificationsRuntime();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        animation: 'none',
        tabBarActiveTintColor: colors.primaryText,
        tabBarInactiveTintColor: colors.secondary,
        tabBarLabelStyle: { fontWeight: fontWeights.bold, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Өнөөдөр',
          tabBarIcon: ({ color, size }) => <CalendarCheck color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="habits"
        options={{
          title: 'Дадал',
          tabBarIcon: ({ color, size }) => <ListChecks color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="pet"
        options={{
          title: 'Pet',
          tabBarIcon: ({ color, size }) => <PawPrint color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="family"
        options={{
          title: 'Гэр бүл',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Профайл',
          tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
