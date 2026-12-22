import { ReactNode, useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { makeStyles, motion, radius, spacing } from '@/theme';
import { AppText } from './AppText';
import { bezier } from './motionPresets';

const OPEN_MS = 220;
const CLOSE_MS = 180;
const decelerate = bezier(motion.easing.emphasizedDecelerate);
const standard = bezier(motion.easing.standard);

/**
 * Lightweight bottom sheet. Opening: backdrop fades in while the sheet rises (220ms,
 * EmphasizedDecelerate). Closing: it slides back down and the backdrop fades out (180ms) before
 * the modal unmounts. Under Reduce Motion (system or in-app) both only fade, 120ms.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const { height: windowHeight } = useWindowDimensions();
  // Stays mounted while the closing animation plays.
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);

  const shown = useSharedValue(0);
  const sheetHeight = useSharedValue(windowHeight);

  useEffect(() => {
    if (visible) {
      shown.set(
        withTiming(1, {
          duration: reduceMotion ? motion.duration.fade : OPEN_MS,
          easing: decelerate,
        }),
      );
      return;
    }
    const duration = reduceMotion ? motion.duration.fade : CLOSE_MS;
    shown.set(withTiming(0, { duration, easing: standard }));
    const timer = setTimeout(() => setMounted(false), duration);
    return () => clearTimeout(timer);
  }, [visible, reduceMotion, shown]);

  const backdropStyle = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const sheetStyle = useAnimatedStyle(() =>
    reduceMotion
      ? { opacity: shown.get() }
      : { transform: [{ translateY: (1 - shown.get()) * sheetHeight.get() }] },
  );

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={[styles.backdrop, backdropStyle]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={visible ? onClose : undefined}
          accessibilityRole="button"
          accessibilityLabel="Хаах"
        />
      </Animated.View>
      {/* Lifts the sheet above the keyboard so its text fields stay visible while typing. iOS pads;
          Android (edge-to-edge, so adjustResize no longer resizes the window) shrinks the height. */}
      <KeyboardAvoidingView
        style={styles.keyboard}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Animated.View
          onLayout={(e: LayoutChangeEvent) => sheetHeight.set(e.nativeEvent.layout.height)}
          style={[styles.sheet, { paddingBottom: spacing.lg + insets.bottom }, sheetStyle]}
          pointerEvents={visible ? 'auto' : 'none'}
          accessibilityViewIsModal
        >
          <View style={styles.handle} />
          {title ? (
            <AppText variant="heading" align="center">
              {title}
            </AppText>
          ) : null}
          {children}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    backdrop: { ...StyleSheet.absoluteFill, backgroundColor: c.overlay },
    keyboard: { flex: 1, justifyContent: 'flex-end', pointerEvents: 'box-none' },
    sheet: {
      maxHeight: '90%',
      backgroundColor: c.background,
      borderTopLeftRadius: radius.xl,
      borderTopRightRadius: radius.xl,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      gap: spacing.md,
    },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 5,
      borderRadius: 3,
      backgroundColor: c.border,
    },
  }),
);
