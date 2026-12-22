import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg from 'react-native-svg';
import type { PetSpecies } from '@/types/api';
import {
  Background,
  Body,
  BODY_DEFS,
  BodyAccessory,
  Ear,
  EAR_DEFS,
  EAR_PIVOT,
  EYE_DEFS,
  expressionFor,
  Eyes,
  FaceAccessory,
  Glow,
  GLOW_DEFS,
  GROUND_DEFS,
  GroundShadow,
  Head,
  HEAD_DEFS,
  HeadAccessory,
  Mouth,
  NeckAccessory,
  PALETTES,
  PetDefs,
  poseFor,
  SCENE,
  Stage,
  STAGE_DEFS,
  Tail,
  TAIL_DEFS,
} from '../animation/art';
import { type PetAnimationState, TRANSIENT_MS } from '../animation/pet-animation';
import { PetParticles } from './PetParticles';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { motion, useTheme } from '@/theme';

export interface AnimatedPetProps {
  species: PetSpecies;
  state: PetAnimationState;
  /** assetKeys of equipped accessories */
  accessories?: string[];
  size?: number;
  /** soft disc behind the pet, for cards without a background accessory */
  stage?: boolean;
  onPress?: () => void;
  accessibilityLabel?: string;
  /**
   * Off-screen (e.g. its tab lost focus): hold the still pose and run no loops. Tabs stay
   * mounted, so screens pass `!useIsFocused()`.
   */
  paused?: boolean;
}

const VIEWBOX = '0 0 200 200';
/** How much a hop squashes/stretches the body (fraction of its size). */
const SQUASH = 0.09;

/**
 * Code-driven animated pet (react-native-svg + Reanimated, runs in Expo Go) with a soft 3D
 * "clay" look (see art.tsx). Each layer is a static <Svg> inside an Animated.View; motion is
 * transforms/opacity driven by shared values on the UI thread — no per-frame JS, no SVG re-render.
 * Every reaction is a function of `state` only — business logic never touches it.
 * Under Reduce Motion the pet holds a still pose per state (expression + body language).
 */
export function AnimatedPet({
  species,
  state,
  accessories = [],
  size = 200,
  stage = false,
  onPress,
  accessibilityLabel,
  paused = false,
}: AnimatedPetProps) {
  const reduceMotion = useReduceMotion();
  const { isDark } = useTheme();
  const scene = isDark ? SCENE.dark : SCENE.light;
  const p = PALETTES[species] ?? PALETTES.FOX;
  const expr = expressionFor(state);
  const pose = poseFor(state);

  const bodyY = useSharedValue(0);
  const bodyScale = useSharedValue(1);
  const bodyRotate = useSharedValue(0);
  const squash = useSharedValue(0);
  const breathe = useSharedValue(1);
  const headY = useSharedValue(0);
  const headTilt = useSharedValue(0);
  const ears = useSharedValue(0);
  const tail = useSharedValue(0);
  const blink = useSharedValue(1);
  const chew = useSharedValue(1);
  const glow = useSharedValue(0);

  useEffect(() => {
    const all = [bodyY, bodyScale, bodyRotate, squash, breathe, headY, headTilt, ears, tail, blink];
    [...all, chew, glow].forEach((v) => cancelAnimation(v));
    const rest = poseFor(state);
    bodyY.set(0);
    bodyScale.set(1);
    bodyRotate.set(0);
    squash.set(0);
    breathe.set(rest.slump);
    headY.set(rest.headY);
    headTilt.set(rest.headTilt);
    ears.set(rest.ears);
    tail.set(rest.tail);
    blink.set(1);
    chew.set(1);
    glow.set(rest.glow);
    // Reduce Motion (system or in-app) → a still pose per state; off-screen (`paused`) → no loops.
    if (reduceMotion || paused) return;

    const ease = Easing.inOut(Easing.quad);
    const t = (to: number, duration: number) => withTiming(to, { duration, easing: ease });
    /** `motion.spring.pet` (mass 1): ~300ms, ~10% overshoot — the pet's only springs. */
    const spring = (to: number) => withSpring(to, motion.spring.pet);
    /**
     * One-shot states fit their motion into TRANSIENT_MS and then settle, so a pet that keeps a
     * fixed state (e.g. inside a celebration card) never loops. Only the resting states (IDLE,
     * SLEEPING: TRANSIENT_MS 0) breathe forever.
     */
    const window = TRANSIENT_MS[state];
    /** Repeats of a `period`-long step inside the window (-1 = resting state, forever). */
    const times = (period: number) => (window ? Math.max(1, Math.floor(window / period)) : -1);
    /** Even ping-pong count, so a finite swing ends where it started. */
    const cycles = (period: number) =>
      window ? 2 * Math.max(1, Math.floor(window / (2 * period))) : -1;
    /** Ping-pong between the current value and `to`. */
    const swing = (to: number, period: number) => withRepeat(t(to, period), cycles(period), true);
    /** Sway ±delta around `base`, starting from (and, when finite, ending at) base. */
    const around = (base: number, delta: number, duration: number) =>
      window
        ? withSequence(
            t(base + delta, duration / 2),
            withRepeat(t(base - delta, duration), cycles(duration), true),
            t(base, duration / 2),
          )
        : withSequence(t(base + delta, duration / 2), swing(base - delta, duration));
    /** n hops of height h with anticipation, stretch on the way up and squash on landing. */
    const hops = (h: number, n: number) => {
      bodyY.set(
        withRepeat(
          withSequence(
            t(4, 80),
            withTiming(-h, { duration: 200, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 180, easing: Easing.in(Easing.quad) }),
            t(0, 100),
          ),
          n,
          false,
        ),
      );
      squash.set(
        withRepeat(
          withSequence(
            t(1, 80),
            t(-0.9, 200),
            t(0, 120),
            withTiming(0.9, { duration: 60 }),
            t(0, 100),
          ),
          n,
          false,
        ),
      );
      ears.set(
        withRepeat(
          withSequence(
            t(rest.ears, 80),
            t(rest.ears + 14, 200),
            t(rest.ears - 6, 180),
            t(rest.ears, 100),
          ),
          n,
          false,
        ),
      );
    };
    const blinkEvery = (ms: number) =>
      blink.set(withRepeat(withSequence(withDelay(ms, t(0.1, 80)), t(1, 110)), times(ms), false));
    const wag = (deg: number, ms: number) => tail.set(around(rest.tail, deg, ms));

    switch (state) {
      case 'IDLE':
        // The one allowed infinite loop: idle breathing (+ tail, tilt, blink, ear flick).
        breathe.set(swing(1.025, 1500));
        wag(8, 1200);
        headTilt.set(around(0, 2, 3000));
        blinkEvery(3800);
        ears.set(withRepeat(withSequence(withDelay(5200, t(9, 90)), t(0, 180)), -1, false));
        break;
      case 'HAPPY':
        // T1 (habit done): one hop, ~560ms, all within 900ms.
        hops(18, 1);
        wag(18, 240);
        headTilt.set(withSequence(withRepeat(t(5, 160), 4, true), t(0, 160)));
        break;
      case 'CELEBRATE':
        // Two hops and a glow pulse; no body rotation.
        hops(24, 2);
        glow.set(around(0.65, 0.25, 640));
        wag(20, 200);
        break;
      case 'LEVEL_UP': {
        // One big jump + glow + a small scale pop (no twirl).
        const jump = 200;
        glow.set(withSequence(t(1, 300), t(0.6, 700)));
        squash.set(
          withSequence(
            t(1, jump),
            t(-0.9, 240),
            t(0, 220),
            withTiming(0.8, { duration: 60 }),
            t(0, 140),
          ),
        );
        bodyY.set(
          withSequence(
            t(4, jump),
            withTiming(-30, { duration: 240, easing: Easing.out(Easing.quad) }),
            withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
          ),
        );
        bodyScale.set(withDelay(700, withSequence(spring(1.06), spring(1))));
        wag(20, 200);
        break;
      }
      case 'UNLOCK':
        // T2: settles within 1.2s.
        bodyScale.set(withSequence(t(0.92, 140), spring(1.06), spring(1)));
        ears.set(withSequence(t(rest.ears - 8, 140), spring(rest.ears)));
        headTilt.set(around(rest.headTilt, 4, 400));
        glow.set(withSequence(t(0.95, 250), t(0.55, 600)));
        wag(14, 300);
        break;
      case 'EATING':
        chew.set(swing(0.35, 220));
        headY.set(swing(rest.headY + 3, 220));
        headTilt.set(around(0, 3, 880));
        ears.set(swing(5, 440));
        wag(10, 600);
        break;
      case 'CARE':
        headTilt.set(around(rest.headTilt, 3, 900));
        bodyRotate.set(around(0, 3, 1100));
        breathe.set(swing(1.03, 700));
        ears.set(around(rest.ears, 4, 900));
        wag(12, 800);
        break;
      case 'SLEEPING':
        breathe.set(swing(rest.slump + 0.035, 2400));
        headY.set(swing(rest.headY + 2, 2400));
        ears.set(swing(rest.ears + 5, 2400));
        break;
      case 'SAD':
        breathe.set(swing(rest.slump + 0.015, 1800));
        headY.set(swing(rest.headY + 1.5, 1800));
        ears.set(swing(rest.ears - 4, 1800));
        tail.set(swing(rest.tail - 4, 1800));
        blinkEvery(2600);
        break;
    }
  }, [
    state,
    reduceMotion,
    paused,
    bodyY,
    bodyScale,
    bodyRotate,
    squash,
    breathe,
    headY,
    headTilt,
    ears,
    tail,
    blink,
    chew,
    glow,
  ]);

  const k = size / 200;
  const bodyStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: bodyY.get() * k },
      { rotate: `${bodyRotate.get()}deg` },
      { scale: bodyScale.get() },
    ],
  }));
  const squashStyle = useAnimatedStyle(() => ({
    transform: [
      { scaleX: 1 + squash.get() * SQUASH },
      { scaleY: breathe.get() * (1 - squash.get() * SQUASH) },
    ],
  }));
  const headStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headY.get() * k }, { rotate: `${headTilt.get()}deg` }],
  }));
  const earLStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${-ears.get()}deg` }] }));
  const earRStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${ears.get()}deg` }] }));
  const tailStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${tail.get()}deg` }] }));
  const eyesStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: blink.get() }] }));
  const mouthStyle = useAnimatedStyle(() => ({ transform: [{ scaleY: chew.get() }] }));
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.get(),
    transform: [{ scale: 0.8 + glow.get() * 0.2 }],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: 1 + bodyY.get() / 120 + squash.get() * 0.06 }],
    opacity: Math.max(0.4, 1 + bodyY.get() / 80),
  }));

  const bg = accessories.find((a) => a.startsWith('bg_'));
  const hasFace = accessories.some((a) => a.startsWith('face_'));
  const layer = { width: size, height: size };
  const svg = (children: React.ReactNode) => (
    <Svg width={size} height={size} viewBox={VIEWBOX}>
      {children}
    </Svg>
  );

  const content = (
    <View style={layer}>
      {stage && !bg ? (
        <View style={StyleSheet.absoluteFill}>
          {svg(
            <>
              <PetDefs p={p} only={STAGE_DEFS} scene={scene} />
              <Stage p={p} />
            </>,
          )}
        </View>
      ) : null}
      {bg ? <View style={StyleSheet.absoluteFill}>{svg(<Background assetKey={bg} />)}</View> : null}
      {pose.glow > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, glowStyle]} pointerEvents="none">
          {svg(
            <>
              <PetDefs p={p} only={GLOW_DEFS} />
              <Glow p={p} />
            </>,
          )}
        </Animated.View>
      ) : null}
      <Animated.View style={[StyleSheet.absoluteFill, shadowStyle]}>
        {svg(
          <>
            <PetDefs p={p} only={GROUND_DEFS} scene={scene} />
            <GroundShadow p={p} />
          </>,
        )}
      </Animated.View>

      <Animated.View style={[StyleSheet.absoluteFill, bodyStyle]}>
        {/* breathing and squash/stretch pivot at the paws */}
        <Animated.View style={[StyleSheet.absoluteFill, styles.pivotFeet, squashStyle]}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.pivotTail, tailStyle]}>
            {svg(
              <>
                <PetDefs p={p} only={TAIL_DEFS} />
                <Tail p={p} />
              </>,
            )}
          </Animated.View>
          <View style={StyleSheet.absoluteFill}>
            {svg(
              <>
                <PetDefs p={p} only={BODY_DEFS} />
                <Body p={p} />
                {accessories.map((a) => (
                  <BodyAccessory key={`b-${a}`} assetKey={a} p={p} />
                ))}
                {accessories.map((a) => (
                  <NeckAccessory key={`n-${a}`} assetKey={a} p={p} />
                ))}
              </>,
            )}
          </View>
          <Animated.View style={[StyleSheet.absoluteFill, styles.pivotNeck, headStyle]}>
            <Animated.View style={[StyleSheet.absoluteFill, styles.pivotEarL, earLStyle]}>
              {svg(
                <>
                  <PetDefs p={p} only={EAR_DEFS} />
                  <Ear p={p} side="left" />
                </>,
              )}
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, styles.pivotEarR, earRStyle]}>
              {svg(
                <>
                  <PetDefs p={p} only={EAR_DEFS} />
                  <Ear p={p} side="right" />
                </>,
              )}
            </Animated.View>
            <View style={StyleSheet.absoluteFill}>
              {svg(
                <>
                  <PetDefs p={p} only={HEAD_DEFS} />
                  <Head p={p} blush={expr.blush} />
                  {accessories.map((a) => (
                    <HeadAccessory key={`h-${a}`} assetKey={a} p={p} />
                  ))}
                </>,
              )}
            </View>
            <Animated.View style={[StyleSheet.absoluteFill, styles.pivotEyes, eyesStyle]}>
              {svg(
                <>
                  <PetDefs p={p} only={EYE_DEFS} />
                  <Eyes p={p} style={expr.eyes} />
                </>,
              )}
            </Animated.View>
            <Animated.View style={[StyleSheet.absoluteFill, styles.pivotMouth, mouthStyle]}>
              {svg(<Mouth p={p} style={expr.mouth} />)}
            </Animated.View>
            {hasFace ? (
              <View style={StyleSheet.absoluteFill}>
                {svg(accessories.map((a) => <FaceAccessory key={`f-${a}`} assetKey={a} />))}
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      </Animated.View>

      <PetParticles state={state} size={size} reduceMotion={reduceMotion} paused={paused} />
    </View>
  );

  if (!onPress) {
    return (
      <View accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Pet-ээ илбэж баярлуулах"
    >
      {content}
    </Pressable>
  );
}

// Pivot points (in % of the 200×200 art box) for natural-looking rotations.
const styles = StyleSheet.create({
  pivotFeet: { transformOrigin: '50% 90%' },
  pivotTail: { transformOrigin: '63% 75%' },
  pivotNeck: { transformOrigin: '50% 60%' },
  pivotEarL: { transformOrigin: EAR_PIVOT.left },
  pivotEarR: { transformOrigin: EAR_PIVOT.right },
  pivotEyes: { transformOrigin: '50% 44%' },
  pivotMouth: { transformOrigin: '50% 55%' },
});
