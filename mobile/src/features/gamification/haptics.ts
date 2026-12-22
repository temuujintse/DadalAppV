import * as Haptics from 'expo-haptics';

/** Two success haptics closer than this feel like one heavy buzz: the second is dropped. */
const SUCCESS_GAP_MS = 1500;
let lastSuccess = 0;

/**
 * `notification.success` for quest claims and T2/T3 celebrations (MOTION_RESEARCH §4-B).
 * A quest claim that also opens a level-up celebration buzzes once, not twice.
 */
export function successHaptic(now: number = Date.now()): void {
  if (now - lastSuccess < SUCCESS_GAP_MS) return;
  lastSuccess = now;
  void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
}
