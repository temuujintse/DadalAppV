/**
 * Motion tokens — Direction B "Crisp & Warm" (docs/research/MOTION_RESEARCH.md §4,
 * docs/DESIGN_SYSTEM.md §4). Shared by FH-Mobile and FH-AI-Game.
 *
 * Rules: every spring sets `mass: 1` explicitly (Reanimated 4's default mass makes long
 * wobbles); no screen entering/stagger animations; no infinite loops except the pet idle
 * breathing; under Reduce Motion (system or in-app) spatial motion is 0 and opacity ≤ 120ms.
 */
export const motion = {
  spring: {
    effects: { damping: 80, stiffness: 1600, mass: 1 }, // ~145ms, no overshoot
    snappy: { damping: 67, stiffness: 1400, mass: 1 }, // ~150ms
    check: { damping: 45, stiffness: 900, mass: 1 }, // ~200ms, ~3% overshoot — check-off only
    pet: { damping: 27, stiffness: 500, mass: 1 }, // ~300ms, ~10% overshoot — pet only
  },
  duration: { press: 100, fade: 120, listItemNew: 180, progress: 350, counter: 400, toastOut: 150 },
  easing: {
    emphasizedDecelerate: [0.05, 0.7, 0.1, 1] as const,
    standard: [0.2, 0, 0, 1] as const,
  },
} as const;

export type Motion = typeof motion;
