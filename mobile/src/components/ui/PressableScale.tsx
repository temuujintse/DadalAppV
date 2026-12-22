import { ReactNode } from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { motion } from '@/theme';
import { bezier } from './motionPresets';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** `press` token: 100ms Standard easing, both directions (DESIGN_SYSTEM §4). */
const timing = {
  duration: motion.duration.press,
  easing: bezier(motion.easing.standard),
  reduceMotion: ReduceMotion.System,
};

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed. Respects the system Reduced Motion setting. */
  pressedScale?: number;
}

/** Card/button wrapper with the subtle press-scale micro-interaction from the UX spec. */
export function PressableScale({
  children,
  style,
  pressedScale = 0.97,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        scale.set(withTiming(pressedScale, timing));
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withTiming(1, timing));
        onPressOut?.(e);
      }}
      style={[style, animatedStyle]}
    >
      {children}
    </AnimatedPressable>
  );
}
