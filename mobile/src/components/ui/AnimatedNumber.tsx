import { useEffect, useRef, useState } from 'react';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { motion } from '@/theme';
import { AppText, AppTextProps } from './AppText';

/** Changes this small are shown at once: counting 2 → 3 only looks slow. */
const INSTANT_DELTA = 3;

/**
 * Counts from the previous value to the new one (XP counter), 400ms ease-out, no digit roll.
 * Jumps straight to the value when the change is ≤ 3 or Reduce Motion is on (system or the
 * in-app option). Screen readers always get the final number.
 */
export function AnimatedNumber({
  value,
  duration = motion.duration.counter,
  suffix = '',
  ...textProps
}: AppTextProps & { value: number; duration?: number; suffix?: string }) {
  const reduceMotion = useReduceMotion();
  const [shown, setShown] = useState(value);
  const from = useRef(value);

  useEffect(() => {
    const start = from.current;
    from.current = value;
    if (start === value) return;
    if (reduceMotion || Math.abs(value - start) <= INSTANT_DELTA) {
      setShown(value);
      return;
    }
    let frame = 0;
    const t0 = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(start + (value - start) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration, reduceMotion]);

  return (
    <AppText {...textProps} accessibilityLabel={`${value}${suffix}`}>
      {shown}
      {suffix}
    </AppText>
  );
}
