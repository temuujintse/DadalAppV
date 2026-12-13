import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { makeStyles, useTheme } from '@/theme';

/** Animated horizontal progress (0–1). Animation is skipped under Reduced Motion. */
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
  const value = useSharedValue(0);

  useEffect(() => {
    value.set(withTiming(clamped, { duration: 600, reduceMotion: ReduceMotion.System }));
  }, [clamped, value]);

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
