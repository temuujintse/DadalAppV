import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { PetAnimationState } from '../animation/pet-animation';

interface ParticleSpec {
  emoji: string;
  /** position in % of the stage */
  x: number;
  y: number;
  delay: number;
}

const SPECS: Partial<Record<PetAnimationState, ParticleSpec[]>> = {
  CARE: [
    { emoji: '❤️', x: 30, y: 30, delay: 0 },
    { emoji: '💕', x: 66, y: 22, delay: 250 },
    { emoji: '❤️', x: 50, y: 14, delay: 500 },
  ],
  EATING: [
    { emoji: '🍎', x: 60, y: 52, delay: 0 },
    { emoji: '✨', x: 40, y: 40, delay: 350 },
  ],
  HAPPY: [
    { emoji: '✨', x: 24, y: 28, delay: 0 },
    { emoji: '✨', x: 72, y: 30, delay: 150 },
  ],
  CELEBRATE: [
    { emoji: '🎉', x: 18, y: 26, delay: 0 },
    { emoji: '✨', x: 76, y: 20, delay: 150 },
    { emoji: '⭐', x: 48, y: 8, delay: 300 },
    { emoji: '✨', x: 30, y: 12, delay: 450 },
  ],
  LEVEL_UP: [
    { emoji: '⭐', x: 20, y: 22, delay: 0 },
    { emoji: '🌟', x: 74, y: 18, delay: 150 },
    { emoji: '⭐', x: 48, y: 4, delay: 300 },
  ],
  UNLOCK: [
    { emoji: '✨', x: 22, y: 20, delay: 0 },
    { emoji: '🎁', x: 72, y: 24, delay: 120 },
    { emoji: '✨', x: 50, y: 6, delay: 240 },
  ],
  SLEEPING: [
    { emoji: '💤', x: 66, y: 20, delay: 0 },
    { emoji: '💤', x: 74, y: 10, delay: 1200 },
  ],
};

/** One rise of a reaction particle; plays once (delay + this ≤ the state's TRANSIENT_MS). */
const RISE_MS = 700;
/** Sleeping 💤 drift slowly and keep coming — part of the resting state's breathing. */
const SLEEP_RISE_MS = 1400;

/**
 * Floating emoji particles for the current state (decorative, hidden from screen readers).
 * Each one rises, fans out sideways and tilts — all on the UI thread. Reaction particles play
 * once; only SLEEPING repeats. Reduce Motion or `paused` → one still particle.
 */
export function PetParticles({
  state,
  size,
  reduceMotion,
  paused = false,
}: {
  state: PetAnimationState;
  size: number;
  reduceMotion: boolean;
  paused?: boolean;
}) {
  const specs = SPECS[state] ?? [];
  const still = reduceMotion || paused;
  const repeat = state === 'SLEEPING';
  if (specs.length === 0) return null;
  return (
    <View
      style={StyleSheet.absoluteFill}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {(still ? specs.slice(0, 1) : specs).map((s, i) => (
        <Particle
          key={`${state}-${i}`}
          spec={s}
          size={size}
          still={still}
          repeat={repeat}
          drift={i % 2 === 0 ? -1 : 1}
        />
      ))}
    </View>
  );
}

function Particle({
  spec,
  size,
  still,
  repeat,
  drift,
}: {
  spec: ParticleSpec;
  size: number;
  still: boolean;
  repeat: boolean;
  /** sideways drift direction, so neighbouring particles fan out */
  drift: -1 | 1;
}) {
  const progress = useSharedValue(still ? 0.3 : 0);

  useEffect(() => {
    if (still) {
      progress.set(0.3);
      return;
    }
    progress.set(0);
    const rise = (duration: number) => withTiming(1, { duration, easing: Easing.out(Easing.quad) });
    progress.set(
      withDelay(spec.delay, repeat ? withRepeat(rise(SLEEP_RISE_MS), -1, false) : rise(RISE_MS)),
    );
    return () => cancelAnimation(progress);
  }, [progress, spec.delay, still, repeat]);

  const style = useAnimatedStyle(() => ({
    opacity: still ? 1 : progress.get() < 0.15 ? progress.get() / 0.15 : 1 - progress.get(),
    transform: [
      { translateX: drift * Math.sin(progress.get() * Math.PI) * size * 0.04 },
      { translateY: -progress.get() * size * 0.18 },
      { rotate: `${drift * progress.get() * 14}deg` },
      { scale: 0.7 + progress.get() * 0.5 },
    ],
  }));

  return (
    <Animated.View style={[styles.particle, { left: `${spec.x}%`, top: `${spec.y}%` }, style]}>
      <Text style={{ fontSize: Math.max(14, size * 0.1) }} allowFontScaling={false}>
        {spec.emoji}
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  particle: { position: 'absolute' },
});
