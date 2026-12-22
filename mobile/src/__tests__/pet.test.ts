import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { expressionFor, PALETTES, poseFor } from '@/features/pets/animation/art';
import {
  baseState,
  emitPetEvent,
  isSleepTime,
  moodText,
  TRANSIENT_MS,
  usePetAnimationStore,
} from '@/features/pets/animation/pet-animation';

describe('pet animation state machine', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    usePetAnimationStore.getState().reset();
  });
  afterEach(() => {
    usePetAnimationStore.getState().reset();
    jest.useRealTimers();
  });

  it('maps business events to animation states and falls back after the duration', () => {
    emitPetEvent('CARE_FEED');
    expect(usePetAnimationStore.getState().transient?.state).toBe('EATING');
    jest.advanceTimersByTime(TRANSIENT_MS.EATING + 10);
    expect(usePetAnimationStore.getState().transient).toBeNull();
  });

  it('keeps one-shot states short (Direction B: HAPPY ≤ 900ms, UNLOCK ≤ 1.2s, rest ≤ 1.8s)', () => {
    expect(TRANSIENT_MS.HAPPY).toBeLessThanOrEqual(900);
    expect(TRANSIENT_MS.UNLOCK).toBeLessThanOrEqual(1200);
    for (const ms of Object.values(TRANSIENT_MS)) expect(ms).toBeLessThanOrEqual(1800);
    // resting states have no end; they are the only ones that loop
    expect(TRANSIENT_MS.IDLE).toBe(0);
    expect(TRANSIENT_MS.SLEEPING).toBe(0);
  });

  it('does not let a tap interrupt a level-up celebration', () => {
    emitPetEvent('PET_LEVEL_UP');
    emitPetEvent('TAPPED');
    expect(usePetAnimationStore.getState().transient?.state).toBe('LEVEL_UP');
  });

  it('lets a bigger event replace a smaller one', () => {
    emitPetEvent('TAPPED');
    emitPetEvent('ACCESSORY_UNLOCKED');
    expect(usePetAnimationStore.getState().transient?.state).toBe('UNLOCK');
  });

  it('sleeps at night and idles during the day', () => {
    expect(isSleepTime(new Date(2026, 0, 1, 23))).toBe(true);
    expect(isSleepTime(new Date(2026, 0, 1, 6))).toBe(true);
    expect(isSleepTime(new Date(2026, 0, 1, 12))).toBe(false);
    expect(baseState(new Date(2026, 0, 1, 12))).toBe('IDLE');
    expect(baseState(new Date(2026, 0, 1, 22))).toBe('SLEEPING');
  });
});

describe('pet expression & copy', () => {
  it('gives every state an expression', () => {
    expect(expressionFor('SLEEPING')).toMatchObject({ eyes: 'closed' });
    expect(expressionFor('HAPPY')).toMatchObject({ eyes: 'happy', mouth: 'open', blush: true });
    expect(expressionFor('EATING').mouth).toBe('chew');
    expect(expressionFor('SAD').mouth).toBe('frown');
  });

  it('gives every state a still pose (used under Reduce Motion)', () => {
    expect(poseFor('IDLE')).toMatchObject({ ears: 0, headY: 0, slump: 1, glow: 0 });
    // sad / tired: ears droop, head drops, body slumps — no glow
    expect(poseFor('SAD').ears).toBeGreaterThan(20);
    expect(poseFor('SAD').headY).toBeGreaterThan(0);
    expect(poseFor('SAD').slump).toBeLessThan(1);
    expect(poseFor('SLEEPING').ears).toBeGreaterThan(0);
    // level-up and rewards glow
    expect(poseFor('LEVEL_UP').glow).toBe(1);
    expect(poseFor('CELEBRATE').glow).toBeGreaterThan(0);
    expect(poseFor('UNLOCK').glow).toBeGreaterThan(0);
    expect(poseFor('HAPPY').glow).toBe(0);
  });

  it('shades every species the same way (light, base, shade)', () => {
    for (const p of Object.values(PALETTES)) {
      expect(p.furLight).toMatch(/^#[0-9A-F]{6}$/i);
      expect(p.furShade).toMatch(/^#[0-9A-F]{6}$/i);
      expect(p.bellyShade).toMatch(/^#[0-9A-F]{6}$/i);
      expect(p.rim).toMatch(/^#[0-9A-F]{6}$/i);
    }
  });

  it('uses kind, non-blaming mood copy', () => {
    const lonely = moodText('Бамбаа', 'LONELY', false);
    expect(lonely).toContain('санасан');
    expect(lonely).not.toMatch(/буруу|муу|өлсөж|үхэ/);
    expect(moodText('Бамбаа', 'HAPPY', true)).toContain('унтаж');
  });
});
