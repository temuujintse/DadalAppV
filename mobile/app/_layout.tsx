import { QueryClientProvider } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider as NavigationThemeProvider,
  type NativeStackNavigationOptions,
  type Theme as NavigationTheme,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ReactNode, useEffect, useState } from 'react';
import { LogBox, Platform, StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { ReducedMotionConfig, ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NoticeHost } from '@/components/NoticeHost';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/StateViews';
import { useLogout, useMe } from '@/features/auth/api';
import { CelebrationHost } from '@/features/gamification/components/CelebrationHost';
import { loadNotificationPrefs } from '@/features/notifications/prefs.store';
import { configureNotificationHandler } from '@/features/notifications/push';
import { clearReminders } from '@/features/notifications/reminders';
import { useAppStateFocus } from '@/hooks/useAppStateFocus';
import { errorMessage } from '@/services/api/errors';
import { startOfflineEngine } from '@/services/offline';
import { probeServer } from '@/services/offline/connectivity';
import { queryClient } from '@/services/query-client';
import { loadMotionPreference, useMotionStore } from '@/store/motion.store';
import { loadAppearancePreference } from '@/store/appearance.store';
import { useSessionStore } from '@/store/session.store';
import { meRouteInput, routeAccess } from '@/utils/route-access';
import {
  ColorTokens,
  darkColors,
  lightColors,
  makeStyles,
  spacing,
  ThemeProvider,
  useTheme,
} from '@/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

/** "/" is the fallback whenever a protected group becomes unavailable. */
export const unstable_settings = { anchor: 'index' };

void SplashScreen.preventAutoHideAsync();
configureNotificationHandler();

// Dev-only notice Reanimated prints whenever the in-app "Reduce motion" option is on (intended).
LogBox.ignoreLogs(['Reduced motion setting is overwritten']);

export default function RootLayout() {
  // The saved appearance is applied before the first screen renders (no light → dark flash).
  const [appearanceReady, setAppearanceReady] = useState(false);
  const status = useSessionStore((s) => s.status);
  useAppStateFocus();

  useEffect(() => {
    const stop = startOfflineEngine();
    void loadMotionPreference();
    void loadAppearancePreference().finally(() => setAppearanceReady(true));
    void loadNotificationPrefs();
    // A signed-out device keeps no habit reminders.
    const stopReminderCleanup = useSessionStore.subscribe((s, prev) => {
      if (prev.status === 'signedIn' && s.status === 'signedOut') void clearReminders();
    });
    void useSessionStore.getState().bootstrap();
    return () => {
      stop();
      stopReminderCleanup();
    };
  }, []);

  // System font stack (SF Pro / Roboto): nothing to load.
  const ready = appearanceReady && status !== 'loading';

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <ThemeProvider>
            <ThemedChrome>
              <MotionConfig />
              {ready ? <RootNavigator /> : null}
            </ThemedChrome>
          </ThemeProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function navigationTheme(dark: boolean, c: ColorTokens): NavigationTheme {
  const base = dark ? DarkTheme : DefaultTheme;
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: c.primary,
      background: c.background,
      card: c.surface,
      text: c.text,
      border: c.border,
      notification: c.error,
    },
  };
}

const NAV_THEMES = {
  light: navigationTheme(false, lightColors),
  dark: navigationTheme(true, darkColors),
};

/** Status bar and React Navigation colours follow the app theme. */
function ThemedChrome({ children }: { children: ReactNode }) {
  const { scheme, isDark } = useTheme();
  return (
    <NavigationThemeProvider value={NAV_THEMES[scheme]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {children}
    </NavigationThemeProvider>
  );
}

/**
 * The in-app "Reduce motion" option applies to every Reanimated animation, including layout
 * animations, exactly like the system setting would.
 */
function MotionConfig() {
  const reduce = useMotionStore((s) => s.preference === 'reduce');
  return reduce ? <ReducedMotionConfig mode={ReduceMotion.Always} /> : null;
}

/**
 * Route access is derived from server state (see `routeAccess`, ROADMAP D22):
 *   signed out                       → (auth)
 *   signed in, no family, no choice  → (onboarding)
 *   signed in with family / personal → (tabs) + modals
 */
function RootNavigator() {
  const signedIn = useSessionStore((s) => s.status === 'signedIn');
  const me = useMe();
  const logout = useLogout();
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  const styles = useStyles();

  // Offline with nothing cached yet: the request is paused, not failed.
  const offlineNoData = me.data === undefined && me.fetchStatus === 'paused';
  const settled = !signedIn || me.data !== undefined || me.isError || offlineNoData;
  useEffect(() => {
    if (settled) void SplashScreen.hideAsync();
  }, [settled]);

  if (signedIn && me.data === undefined) {
    if (offlineNoData) {
      return (
        <View style={styles.fallback}>
          <ErrorState
            message="Интернэт холболт алга. Анх ачааллахад холболт хэрэгтэй, дараа нь офлайн ажиллана."
            onRetry={() => void probeServer()}
          />
        </View>
      );
    }
    if (me.isError) {
      return (
        <View style={styles.fallback}>
          <ErrorState
            message={errorMessage(me.error)}
            onRetry={() => void me.refetch()}
            retrying={me.isFetching}
          />
          <View style={styles.fallbackAction}>
            <Button title="Гарах" variant="ghost" onPress={() => logout.mutate()} />
          </View>
        </View>
      );
    }
    return (
      <View style={styles.fallback}>
        <LoadingState />
      </View>
    );
  }

  const access = routeAccess({ signedIn, ...meRouteInput(me.data) });
  // iOS: native page sheet. Android has no modal presentation, so these rise from the bottom
  // to read as a modal instead of another push.
  const modalOptions: NativeStackNavigationOptions = {
    presentation: 'modal',
    ...(Platform.OS === 'android' && !reduceMotion ? { animation: 'slide_from_bottom' } : {}),
  };

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          // Platform-native push (iOS slide + swipe-back, Android default); none under Reduce Motion.
        animation: reduceMotion ? 'none' : 'default',
        }}
      >
        {/* Always reachable: resolves "/" (and every guard flip) to the right group. */}
        <Stack.Screen name="index" />

        <Stack.Protected guard={access.auth}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>

        {/* Personal mode keeps create / join reachable from the Family tab. */}
        <Stack.Protected guard={access.onboarding}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>

        <Stack.Protected guard={access.app}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="invite" options={modalOptions} />
          <Stack.Screen name="habit/new" options={modalOptions} />
          <Stack.Screen name="habit/[id]/index" />
          <Stack.Screen name="habit/[id]/edit" options={modalOptions} />
          <Stack.Screen name="progress" />
          <Stack.Screen name="quests" />
          <Stack.Screen name="rewards" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="profile-edit" />
          <Stack.Screen name="ai/coach" />
          <Stack.Screen name="ai/insights" />
        </Stack.Protected>
      </Stack>
      {signedIn ? <CelebrationHost /> : null}
      <NoticeHost />
    </>
  );
}

const styles = StyleSheet.create({ flex: { flex: 1 } });

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    fallback: { flex: 1, backgroundColor: c.background },
    fallbackAction: { padding: spacing.lg },
  }),
);
