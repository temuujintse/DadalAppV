import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { motion, makeStyles, useTheme } from '@/theme';
import { bezier } from './motionPresets';

const decelerate = bezier(motion.easing.emphasizedDecelerate);

/**
 * Horizontal progress (0–1). Mounts already at its value (no "filling up" on every screen
 * open); only a change animates, 350ms EmphasizedDecelerate. Instant under Reduce Motion
 * (system or in-app).
 */
export function ProgressBar({
  progress,
  color,
  height = 10,
  accessibilityLabel,
}: {
  progress: number;
  color?: string;
  height?: number;
  accessibilityLabel?: string;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  // NaN/Infinity (e.g. a 0 / 0 ratio) would break the width style: treat it as empty.
  const clamped = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  const reduceMotion = useReduceMotion();
  const value = useSharedValue(clamped);
  const previous = useRef(clamped);

  useEffect(() => {
    if (previous.current === clamped) return;
    previous.current = clamped;
    value.set(
      reduceMotion
        ? clamped
        : withTiming(clamped, { duration: motion.duration.progress, easing: decelerate }),
    );
  }, [clamped, reduceMotion, value]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${value.get() * 100}%` }));

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2 }]}
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}
    >
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: color ?? colors.primary, borderRadius: height / 2 },
          fillStyle,
        ]}
      />
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    track: { backgroundColor: c.surfaceMuted, overflow: 'hidden', width: '100%' },
    fill: { height: '100%' },
  }),
);
