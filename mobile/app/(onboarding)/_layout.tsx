import { Stack } from 'expo-router';
import { useTheme } from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

export const unstable_settings = { anchor: 'family-setup' };

export default function OnboardingLayout() {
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
      <Stack.Screen name="family-setup" />
      <Stack.Screen name="create-family" />
      <Stack.Screen name="join-family" />
    </Stack>
  );
}
