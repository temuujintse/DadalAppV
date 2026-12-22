import { Stack } from 'expo-router';
import { useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

export const unstable_settings = { anchor: 'welcome' };

export default function AuthLayout() {
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
        // Platform-native push (iOS slide + swipe-back, Android default); none under Reduce Motion.
        animation: reduceMotion ? 'none' : 'default',
      }}
    >
      <Stack.Screen name="welcome" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
      <Stack.Screen name="forgot-password" />
      <Stack.Screen name="reset-password" />
    </Stack>
  );
}
