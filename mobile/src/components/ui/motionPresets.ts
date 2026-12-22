import { Easing, Keyframe, LinearTransition } from 'react-native-reanimated';
import { motion } from '@/theme';

/** Reanimated easing from a `motion.easing` cubic-bezier token. */
export const bezier = (curve: readonly [number, number, number, number]) =>
  Easing.bezier(curve[0], curve[1], curve[2], curve[3]);

/**
 * `enter.listItemNew` (DESIGN_SYSTEM §4): a row that was just added fades in and rises 8px,
 * 180ms EmphasizedDecelerate. Wrap the list in `<LayoutAnimationConfig skipEntering>` so rows
 * that are there on first render do not animate (no screen entering / stagger).
 * Reanimated skips layout animations under Reduce Motion (system or the in-app option).
 */
export const listItemEntering = new Keyframe({
  0: { opacity: 0, transform: [{ translateY: 8 }] },
  100: {
    opacity: 1,
    transform: [{ translateY: 0 }],
    easing: bezier(motion.easing.emphasizedDecelerate),
  },
}).duration(motion.duration.listItemNew);

/** `layout`: rows that move (reorder, removal above) glide with `spring.effects` (~145ms). */
export const listLayout = LinearTransition.springify()
  .damping(motion.spring.effects.damping)
  .stiffness(motion.spring.effects.stiffness)
  .mass(motion.spring.effects.mass);
