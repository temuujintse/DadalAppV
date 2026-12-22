import * as Haptics from 'expo-haptics';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  interpolateColor,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { Check, Moon } from 'lucide-react-native';
import { bezier } from '@/components/ui/motionPresets';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { motion, useTheme } from '@/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

const PARTICLES = 6;
/** Check-off timings (DESIGN_SYSTEM §4, Direction B): whole effect ≤ 300ms. */
const FILL_MS = 120;
const CHECK_DELAY_MS = 40;
const CHECK_MS = 160;
const BURST_MS = 280;
const PRESSED_SCALE = 0.92;
const standard = bezier(motion.easing.standard);
const decelerate = bezier(motion.easing.emphasizedDecelerate);

/**
 * Round completion toggle (spec 6.5: "checkmark + particles").
 * - done: filled with the habit colour + check; turning done fills (120ms), draws the check
 *   (160ms) and bursts 6 dots once (280ms) — all within 300ms
 * - press: 0.92 → 1 with `spring.check`; `impact.light` haptic when completing
 * - rest: not scheduled today (moon, disabled)
 * Only a change to done animates — mounting an already-done card stays still — and Reduce
 * Motion keeps just the quick colour change (no scale, check draw or particles).
 */
export function CompleteButton({
  done,
  color,
  disabled,
  rest,
  busy,
  onPress,
  accessibilityLabel,
  size = 44,
}: {
  done: boolean;
  color: string;
  disabled?: boolean;
  rest?: boolean;
  busy?: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
}) {
  const reduceMotion = useReduceMotion();
  const { colors, habit } = useTheme();
  const h = habit(color);
  const scale = useSharedValue(1);
  const fill = useSharedValue(done ? 1 : 0);
  const check = useSharedValue(done ? 1 : 0);
  const burst = useSharedValue(0);
  const wasDone = useRef(done);

  useEffect(() => {
    const turnedDone = done && !wasDone.current;
    const changed = done !== wasDone.current;
    wasDone.current = done;
    if (!changed) return;
    fill.set(withTiming(done ? 1 : 0, { duration: FILL_MS, easing: standard }));
    if (!turnedDone || reduceMotion) {
      check.set(done ? 1 : 0);
      return;
    }
    check.set(0);
    check.set(withDelay(CHECK_DELAY_MS, withTiming(1, { duration: CHECK_MS, easing: decelerate })));
    burst.set(0);
    burst.set(withTiming(1, { duration: BURST_MS, easing: decelerate }));
  }, [done, reduceMotion, fill, check, burst]);

  const idleBorder = rest ? colors.border : h.fill;
  const animated = useAnimatedStyle(() => ({
    transform: [{ scale: scale.get() }],
    backgroundColor: interpolateColor(fill.get(), [0, 1], [colors.surface, h.fill]),
    borderColor: interpolateColor(fill.get(), [0, 1], [idleBorder, h.fill]),
  }));

  const iconSize = size * 0.5;
  // The check "draws" left to right: a clip that widens over the icon.
  const checkClip = useAnimatedStyle(() => ({ width: iconSize * check.get() }));

  return (
    <View style={{ width: size, height: size }}>
      {reduceMotion ? null : (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {Array.from({ length: PARTICLES }, (_, i) => (
            <Particle
              key={i}
              index={i}
              progress={burst}
              color={i % 2 ? h.fill : colors.warning}
              distance={size * 0.8}
              center={size / 2}
            />
          ))}
        </View>
      )}
      <AnimatedPressable
        onPressIn={() => {
          if (reduceMotion) return;
          scale.set(withTiming(PRESSED_SCALE, { duration: motion.duration.press, easing: standard }));
        }}
        onPressOut={() => {
          if (reduceMotion) return;
          scale.set(withSpring(1, motion.spring.check));
        }}
        onPress={() => {
          if (!done) void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        disabled={disabled || rest || busy}
        hitSlop={8}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done, disabled: disabled || rest, busy }}
        accessibilityLabel={accessibilityLabel}
        style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }, animated]}
      >
        {busy && !done ? (
          <ActivityIndicator color={h.fill} size="small" />
        ) : rest ? (
          <Moon size={size * 0.42} color={colors.secondary} />
        ) : done ? (
          <View style={{ width: iconSize, height: iconSize }}>
            <Animated.View style={[styles.checkClip, { height: iconSize }, checkClip]}>
              <Check size={iconSize} color={h.onFill} strokeWidth={3} />
            </Animated.View>
          </View>
        ) : null}
      </AnimatedPressable>
    </View>
  );
}

const DOT = 6;

function Particle({
  index,
  progress,
  color,
  distance,
  center,
}: {
  index: number;
  progress: SharedValue<number>;
  color: string;
  distance: number;
  center: number;
}) {
  const angle = (index / PARTICLES) * Math.PI * 2 - Math.PI / 2;
  const style = useAnimatedStyle(() => {
    const p = progress.get();
    const travel = distance * p;
    return {
      opacity: p === 0 || p === 1 ? 0 : 1 - p,
      transform: [
        { translateX: center - DOT / 2 + Math.cos(angle) * travel },
        { translateY: center - DOT / 2 + Math.sin(angle) * travel },
        { scale: 1.2 - p * 0.7 },
      ],
    };
  });
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  circle: { borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
  checkClip: { overflow: 'hidden' },
  dot: { position: 'absolute', left: 0, top: 0, width: DOT, height: DOT, borderRadius: DOT / 2 },
});
