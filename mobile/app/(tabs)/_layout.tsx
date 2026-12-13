import * as Haptics from 'expo-haptics';
import { Tabs } from 'expo-router/js-tabs';
import { CalendarCheck, ListChecks, PawPrint, UserRound, Users } from 'lucide-react-native';
import { useNotificationsRuntime } from '@/features/notifications/hooks';
import { fontWeights, motion, useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

/**
 * Bottom tabs (owner decision C2, 2026-12-10): Өнөөдөр · Дадал · Pet · Гэр бүл · Профайл.
 * Route names keep their URLs (`/home`, `/pet`, `/profile`) so deep links and notification
 * routes keep working. Quests and rewards are stack screens (`/quests`, `/rewards`).
 */
export default function TabsLayout() {
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  useNotificationsRuntime();

  return (
    <Tabs
      screenListeners={{ tabPress: () => void Haptics.selectionAsync() }}
      screenOptions={{
        headerShown: false,
        lazy: true,
        animation: reduceMotion ? 'none' : 'fade',
        transitionSpec: { animation: 'timing', config: { duration: motion.tab } },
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
