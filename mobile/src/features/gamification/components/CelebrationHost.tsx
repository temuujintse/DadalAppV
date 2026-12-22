import { router } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  Easing,
  type EntryExitAnimationFunction,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { Sparkles, Star, Target, X } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { AnimatedPet } from '@/features/pets/components/AnimatedPet';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { queryClient, queryKeys } from '@/services/query-client';
import {
  type Celebration,
  type ModalCelebration,
  useCelebrationStore,
} from '@/store/celebration.store';
import type { Pet } from '@/types/api';
import { ColorTokens, makeStyles, motion, radius, spacing, useTheme } from '@/theme';
import { successHaptic } from '../haptics';
import { ACHIEVEMENT_ICONS } from '../icons';

/** +XP toast stays this long (tap closes it sooner). */
const TOAST_MS = 1600;
/** T2 inline card / T3 sheet stay this long unless a screen reader is on (then until closed). */
const INLINE_MS = 4000;
const SHEET_MS = 6000;
/** T3 badge ring: one turn, never a loop. */
const RING_TURN_MS = 700;
/** Drag the T3 sheet down this far (or flick it) to close it. */
const DISMISS_DRAG = 64;
const DISMISS_VELOCITY = 700;

const standard = Easing.bezier(...motion.easing.standard);

/** Toast and T2 card: drop 8px from above + fade, `spring.snappy` (~150ms). */
const dropIn: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: -8 }] },
    animations: {
      opacity: withTiming(1, { duration: motion.duration.fade }),
      transform: [{ translateY: withSpring(0, motion.spring.snappy) }],
    },
  };
};

/** T3 sheet: rise 24px + fade, `spring.effects` (~145ms, no overshoot). */
const riseIn: EntryExitAnimationFunction = () => {
  'worklet';
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 24 }] },
    animations: {
      opacity: withTiming(1, { duration: motion.duration.fade }),
      transform: [{ translateY: withSpring(0, motion.spring.effects) }],
    },
  };
};

/** Reduce Motion: no spatial motion, opacity ≤ 120ms (Reanimated may skip it entirely). */
const fadeIn = FadeIn.duration(motion.duration.fade);
const fadeOutReduced = FadeOut.duration(motion.duration.fade);
const fadeOut = FadeOut.duration(motion.duration.toastOut);

/**
 * Tiered celebrations (docs/GAMIFICATION.md "Celebration"), mounted once at the root:
 * - T1 habit done: +XP toast (pet HAPPY plays on the pet itself).
 * - T2 quest ready / achievement / accessory: inline card at the top, no modal.
 * - T3 level-up: non-blocking bottom sheet, tap or drag down to close.
 * One celebration at a time; whatever arrives meanwhile is merged into the next one
 * (celebration.store). Nothing blocks the screen and nothing loops.
 */
export function CelebrationHost() {
  const insets = useSafeAreaInsets();
  const styles = useStyles();
  return (
    <>
      <View pointerEvents="box-none" style={[styles.topWrap, { top: insets.top + spacing.xs }]}>
        <XpToastView />
        <CelebrationView placement="top" />
      </View>
      <View
        pointerEvents="box-none"
        style={[styles.bottomWrap, { bottom: insets.bottom + spacing.md }]}
      >
        <CelebrationView placement="bottom" />
      </View>
    </>
  );
}

function XpToastView() {
  const { colors } = useTheme();
  const styles = useStyles();
  const toast = useCelebrationStore((s) => s.toast);
  const clear = useCelebrationStore((s) => s.clearToast);
  const reduceMotion = useReduceMotion();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(clear, TOAST_MS);
    return () => clearTimeout(t);
  }, [toast, clear]);

  if (!toast) return null;
  return (
    <Animated.View
      key={toast.id}
      entering={reduceMotion ? fadeIn : dropIn}
      exiting={reduceMotion ? fadeOutReduced : fadeOut}
      accessibilityLiveRegion="polite"
    >
      <Pressable
        onPress={clear}
        style={styles.toast}
        accessibilityRole="button"
        accessibilityLabel={
          toast.personalXP > 0 ? `${toast.personalXP} XP авлаа` : `Pet ${toast.petXP} XP авлаа`
        }
        accessibilityHint="Хаах"
      >
        <Sparkles size={18} color={colors.onXp} />
        {toast.personalXP > 0 ? (
          <AppText variant="label" color={colors.onXp}>
            +{toast.personalXP} XP
          </AppText>
        ) : null}
        {toast.familyXP > 0 ? (
          <AppText variant="caption" color={colors.onXp} style={styles.toastFamily}>
            · Гэр бүл +{toast.familyXP}
          </AppText>
        ) : null}
        {toast.petXP > 0 ? (
          <AppText
            variant={toast.personalXP > 0 ? 'caption' : 'label'}
            color={colors.onXp}
            style={toast.personalXP > 0 ? styles.toastFamily : undefined}
          >
            {toast.personalXP > 0 ? '· ' : '+'}
            {toast.personalXP > 0 ? `Pet +${toast.petXP}` : `${toast.petXP} Pet XP`}
          </AppText>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

/**
 * The current celebration: T2 renders in the top slot, T3 in the bottom slot. Haptic, screen
 * reader announcement and auto-close are owned by the top slot so they happen once.
 */
function CelebrationView({ placement }: { placement: 'top' | 'bottom' }) {
  const { colors } = useTheme();
  const current = useCelebrationStore((s) => s.queue[0] ?? null);
  const dismiss = useCelebrationStore((s) => s.dismiss);
  const owner = placement === 'top';

  useEffect(() => {
    if (!owner || !current) return;
    successHaptic();
    const view = describe(current.primary, colors);
    AccessibilityInfo.announceForAccessibility(`${view.title}. ${fill(view.headline, petName())}`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((reader) => {
      if (alive && !reader) {
        timer = setTimeout(dismiss, current.tier === 3 ? SHEET_MS : INLINE_MS);
      }
    });
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
    // Re-run per celebration only (colors do not change what is announced).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [owner, current, dismiss]);

  if (!current) return null;
  if (current.tier === 3) {
    return placement === 'bottom' ? <LevelUpSheet key={current.id} celebration={current} /> : null;
  }
  return placement === 'top' ? <InlineCard key={current.id} celebration={current} /> : null;
}

const petName = () => queryClient.getQueryData<Pet>(queryKeys.petMe)?.name ?? 'Pet';
const fill = (text: string, name: string) => text.replace('{pet}', name);
const hasQuest = (c: Celebration) =>
  c.primary.kind === 'questReady' || c.extras.some((e) => e.kind === 'questReady');

function openQuests() {
  useCelebrationStore.getState().dismiss();
  router.navigate('/quests');
}

/** Short line for an item merged into another celebration. */
function extraLine(c: ModalCelebration, name: string): string {
  switch (c.kind) {
    case 'levelUp':
      return c.scope === 'family' ? `Гэр бүл ${c.level}-р түвшинд хүрлээ` : `${c.level}-р түвшин`;
    case 'petLevelUp':
      return `${name} ${c.level}-р түвшинд хүрлээ`;
    case 'achievement':
      return `Шинэ амжилт: ${c.achievement.title}`;
    case 'accessory':
      return `Шинэ чимэглэл: ${c.accessory.name}`;
    case 'questReady':
      return `Даалгавар биеллээ: ${c.quest.title}`;
  }
}

function Extras({ items, name }: { items: ModalCelebration[]; name: string }) {
  const { colors } = useTheme();
  if (items.length === 0) return null;
  return (
    <View>
      {items.map((c, i) => (
        <AppText key={i} variant="caption" color={colors.secondary} numberOfLines={1}>
          + {extraLine(c, name)}
        </AppText>
      ))}
    </View>
  );
}

/** Pet wearing what it has (plus a just-unlocked accessory), for the celebration views. */
function CelebrationPet({ item, size }: { item: ModalCelebration; size: number }) {
  const pet = queryClient.getQueryData<Pet>(queryKeys.petMe);
  const unlocked = item.kind === 'accessory' ? item.accessory.assetKey : null;
  return (
    <AnimatedPet
      species={pet?.species ?? 'FOX'}
      state={unlocked ? 'UNLOCK' : 'LEVEL_UP'}
      accessories={[
        ...(pet?.equipped.map((e) => e.assetKey) ?? []).filter(
          (k) => !unlocked || !k.startsWith('bg_'),
        ),
        ...(unlocked ? [unlocked] : []),
      ]}
      size={size}
    />
  );
}

/** T2: a compact card under the toast. Tap opens Quests (quest ready) or closes it. */
function InlineCard({ celebration }: { celebration: Celebration }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const dismiss = useCelebrationStore((s) => s.dismiss);
  const view = describe(celebration.primary, colors);
  const Icon = view.Icon;
  const name = petName();
  const quest = hasQuest(celebration);

  return (
    <Animated.View
      entering={reduceMotion ? fadeIn : dropIn}
      exiting={reduceMotion ? fadeOutReduced : fadeOut}
      style={styles.inline}
      accessibilityLiveRegion="polite"
    >
      <Pressable
        onPress={quest ? openQuests : dismiss}
        style={styles.inlineRow}
        accessibilityRole="button"
        accessibilityLabel={`${view.title}. ${fill(view.headline, name)}`}
        accessibilityHint={quest ? 'Даалгавар руу очиж шагналаа авах' : 'Хаах'}
      >
        {view.showPet ? (
          <CelebrationPet item={celebration.primary} size={52} />
        ) : (
          <View style={[styles.inlineBadge, { backgroundColor: view.accent }]}>
            <Icon
              size={24}
              color={view.onAccent}
              fill={view.fillIcon ? view.onAccent : 'transparent'}
            />
          </View>
        )}
        <View style={styles.flex}>
          <AppText variant="caption" color={view.accentText} numberOfLines={1}>
            {view.title}
          </AppText>
          <AppText variant="label" numberOfLines={2}>
            {fill(view.headline, name)}
          </AppText>
          <AppText variant="caption" color={colors.secondary} numberOfLines={2}>
            {fill(view.body, name)}
          </AppText>
          <Extras items={celebration.extras} name={name} />
        </View>
        {quest ? (
          <AppText variant="label" color={view.accentText}>
            Авах
          </AppText>
        ) : (
          <X size={18} color={colors.secondary} />
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * T3: a sheet at the bottom that does not block the screen. Tap or drag down closes it.
 * Badge pops with `spring.check`; its ring turns once (≤ 800ms) — no loop, cancelled on unmount.
 */
function LevelUpSheet({ celebration }: { celebration: Celebration }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const dismiss = useCelebrationStore((s) => s.dismiss);
  const view = describe(celebration.primary, colors);
  const Icon = view.Icon;
  const name = petName();
  const quest = hasQuest(celebration);

  const turn = useSharedValue(0);
  const pop = useSharedValue(reduceMotion ? 1 : 0.85);
  const drag = useSharedValue(0);

  useEffect(() => {
    if (!reduceMotion) {
      turn.set(withTiming(1, { duration: RING_TURN_MS, easing: standard }));
      pop.set(withSpring(1, motion.spring.check));
    }
    return () => {
      cancelAnimation(turn);
      cancelAnimation(pop);
      cancelAnimation(drag);
    };
  }, [reduceMotion, turn, pop, drag]);

  const pan = usePanGesture({
    activeOffsetY: 8,
    failOffsetX: [-24, 24],
    onUpdate: (e) => {
      drag.set(Math.max(0, e.translationY));
    },
    onDeactivate: (e) => {
      if (e.translationY > DISMISS_DRAG || e.velocityY > DISMISS_VELOCITY) {
        scheduleOnRN(dismiss);
      } else {
        drag.set(withSpring(0, motion.spring.effects));
      }
    },
  });

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${turn.get() * 360}deg` }],
  }));
  const badgeStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.get() }] }));
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: drag.get() }] }));

  return (
    <Animated.View
      entering={reduceMotion ? fadeIn : riseIn}
      exiting={reduceMotion ? fadeOutReduced : fadeOut}
      style={styles.sheetSlot}
    >
      <GestureDetector gesture={pan}>
        <Animated.View style={[styles.sheet, dragStyle]} accessibilityLiveRegion="assertive">
          <Pressable
            onPress={dismiss}
            accessible={false}
            style={styles.sheetBody}
            accessibilityHint="Хаах"
          >
            <View style={styles.handle} />
            <View style={styles.badgeWrap}>
              <Animated.View style={[styles.ring, { borderColor: `${view.accent}55` }, ringStyle]}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <View
                    key={i}
                    style={[
                      styles.sparkle,
                      {
                        backgroundColor: view.accent,
                        transform: [{ rotate: `${i * 60}deg` }, { translateY: -54 }],
                      },
                    ]}
                  />
                ))}
              </Animated.View>
              {view.showPet ? (
                <CelebrationPet item={celebration.primary} size={104} />
              ) : (
                <Animated.View style={[styles.badge, { backgroundColor: view.accent }, badgeStyle]}>
                  <Icon
                    size={38}
                    color={view.onAccent}
                    fill={view.fillIcon ? view.onAccent : 'transparent'}
                  />
                </Animated.View>
              )}
            </View>
            <AppText variant="caption" color={view.accentText} align="center">
              {view.title}
            </AppText>
            <AppText variant="title" align="center">
              {fill(view.headline, name)}
            </AppText>
            <AppText color={colors.secondary} align="center">
              {fill(view.body, name)}
            </AppText>
            <Extras items={celebration.extras} name={name} />
            <View style={styles.action}>
              {quest ? (
                <>
                  <Button title="Шагнал авах" onPress={openQuests} />
                  <Button title="Дараа" variant="ghost" onPress={dismiss} />
                </>
              ) : (
                <Button title="Гайхалтай!" onPress={dismiss} />
              )}
            </View>
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

interface ModalView {
  title: string;
  headline: string;
  body: string;
  /** Badge / sparkle fill. */
  accent: string;
  /** Icon on `accent`. */
  onAccent: string;
  /** Small text in the accent hue (≥ 4.5:1 on the card). */
  accentText: string;
  Icon: typeof Star;
  fillIcon: boolean;
  showPet: boolean;
}

const RARITY_LABEL = { COMMON: 'Энгийн', RARE: 'Ховор', EPIC: 'Онцгой', LEGENDARY: 'Домогт' };

function describe(c: ModalCelebration, colors: ColorTokens): ModalView {
  const xp = { accent: colors.xp, onAccent: colors.onXp, accentText: colors.xpText };
  const reward = {
    accent: colors.reward,
    onAccent: colors.onReward,
    accentText: colors.rewardText,
  };
  switch (c.kind) {
    case 'levelUp':
      return {
        title: c.scope === 'family' ? 'Гэр бүл түвшин ахилаа!' : 'Түвшин ахилаа!',
        headline: `${c.level}-р түвшин`,
        body:
          c.scope === 'family'
            ? 'Хамтдаа хийсэн бүх дадал үр дүнгээ өглөө. Баяр хүргэе!'
            : 'Өдөр бүрийн жижиг алхам чинь энд хүргэлээ. Үргэлжлүүлээрэй!',
        ...xp,
        Icon: Star,
        fillIcon: true,
        showPet: false,
      };
    case 'petLevelUp':
      return {
        title: 'Pet түвшин ахилаа!',
        headline: `{pet} ${c.level}-р түвшинд хүрлээ`,
        body: 'Чиний дадал бүр түүнийг өсгөж байна. Хамтдаа цааш!',
        ...xp,
        Icon: Star,
        fillIcon: true,
        showPet: true,
      };
    case 'achievement':
      return {
        title: 'Шинэ амжилт!',
        headline: c.achievement.title,
        body: `${c.achievement.description} +${c.achievement.xpReward} XP`,
        ...reward,
        Icon: ACHIEVEMENT_ICONS[c.achievement.icon] ?? Star,
        fillIcon: false,
        showPet: false,
      };
    case 'questReady':
      return {
        title: c.quest.scope === 'FAMILY' ? 'Гэр бүлийн даалгавар биеллээ!' : 'Даалгавар биеллээ!',
        headline: c.quest.title,
        body: 'Шагналаа «Даалгавар» хэсгээс аваарай.',
        ...reward,
        Icon: Target,
        fillIcon: false,
        showPet: false,
      };
    case 'accessory':
      return {
        title: `Шинэ чимэглэл нээгдлээ · ${RARITY_LABEL[c.accessory.rarity]}`,
        headline: c.accessory.name,
        body: 'Pet дэлгэцийн «Чимэглэл» хэсгээс өмсгөж үзээрэй!',
        ...reward,
        Icon: Sparkles,
        fillIcon: false,
        showPet: true,
      };
  }
}

const useStyles = makeStyles((colors, theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    topWrap: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      alignItems: 'center',
      gap: spacing.xs,
      zIndex: 100,
    },
    bottomWrap: {
      position: 'absolute',
      left: spacing.md,
      right: spacing.md,
      alignItems: 'center',
      zIndex: 100,
    },
    toast: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      backgroundColor: colors.xp,
      borderRadius: radius.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.xs,
      ...theme.shadow.card,
    },
    toastFamily: { opacity: 0.9 },
    inline: {
      width: '100%',
      maxWidth: 420,
      backgroundColor: theme.isDark ? colors.surface : colors.background,
      borderRadius: radius.lg,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      ...theme.shadow.card,
    },
    inlineRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      padding: spacing.sm,
    },
    inlineBadge: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sheetSlot: { width: '100%', maxWidth: 420 },
    sheet: {
      backgroundColor: theme.isDark ? colors.surface : colors.background,
      borderRadius: radius.xl,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
      ...theme.shadow.card,
    },
    sheetBody: {
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.lg,
      paddingTop: spacing.xs,
      gap: spacing.xs,
      alignItems: 'center',
    },
    handle: {
      width: 36,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      marginBottom: spacing.xs,
    },
    badgeWrap: {
      width: 120,
      height: 120,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.xs,
    },
    ring: {
      position: 'absolute',
      width: 112,
      height: 112,
      borderRadius: 56,
      borderWidth: 2,
      borderStyle: 'dashed',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sparkle: { position: 'absolute', width: 8, height: 8, borderRadius: 4 },
    badge: {
      width: 80,
      height: 80,
      borderRadius: 40,
      alignItems: 'center',
      justifyContent: 'center',
    },
    action: { alignSelf: 'stretch', marginTop: spacing.sm, gap: spacing.xs },
  }),
);
