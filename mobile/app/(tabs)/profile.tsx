import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChevronRight, Gift, Pencil, Settings, ShieldCheck, TrendingUp } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { GradientFill } from '@/components/ui/GradientFill';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { openPrivacyPolicy } from '@/config/links';
import { useMe } from '@/features/auth/api';
import { ROLE_LABELS } from '@/features/family/roles';
import { useMyGamification } from '@/features/gamification/api';
import { FamilyPodium } from '@/features/gamification/components/FamilyPodium';
import { useHabits } from '@/features/habits/api';
import { ProfilePhoto } from '@/features/profile/components/ProfilePhoto';
import { usePhotoActions } from '@/features/profile/photo-actions';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { queryClient, queryKeys } from '@/services/query-client';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

/** Floating streak pill: height and gap above the tab bar. */
const PILL_HEIGHT = 44;
const PILL_BOTTOM = spacing.md;
/** Bottom content inset (pill shown only) so the last row scrolls fully above the pill. */
const PILL_CLEARANCE = PILL_HEIGHT + PILL_BOTTOM + spacing.md;

/**
 * Профайл tab (owner request 2026-12-22, ref docs/research/refs/profile-ref-podium.png):
 * gradient header with scalloped avatar (tap → photo change, same flow as /profile-edit), quiet stat tiles, the family's weekly podium, a grouped
 * list of entries and a floating streak pill. Editing lives in /profile-edit, device and account
 * settings in /settings.
 */
export default function ProfileScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const xp = useMyGamification();
  const allHabits = useHabits('all');
  const todayHabits = useHabits('today');
  const photo = usePhotoActions(Boolean(me.data?.profile.photoUrl));
  const hasFamily = Boolean(me.data?.family);
  // The weekly podium owns its leaderboard query (family only); refresh it while it is mounted.
  const refetchBoard = () =>
    hasFamily
      ? queryClient.refetchQueries({ queryKey: queryKeys.leaderboard('week'), type: 'active' })
      : undefined;
  useRefreshOnFocus([
    me.refetch,
    xp.refetch,
    allHabits.refetch,
    todayHabits.refetch,
    refetchBoard,
  ]);

  if (!me.data) return null; // root navigator guarantees `me` before showing tabs
  const { profile, family } = me.data;
  const level = xp.data?.level ?? me.data.gamification.level;
  const balanceXP = xp.data?.balanceXP ?? me.data.gamification.balanceXP;
  const bestStreak = xp.data?.bestStreak ?? 0;

  const habits = allHabits.data ?? [];
  const currentStreak = habits.reduce((max, h) => Math.max(max, h.streak.current), 0);
  const due = todayHabits.data ?? [];
  const done = due.filter((h) => h.today.isCompleted).length;
  const showPill = habits.length > 0;

  const refreshing = me.isRefetching || xp.isRefetching || allHabits.isRefetching;
  const onRefresh = () => {
    void me.refetch();
    void xp.refetch();
    void allHabits.refetch();
    void todayHabits.refetch();
    void refetchBoard();
  };

  // Personal mode (ROADMAP D22) reads "Хувь хүн" instead of the family name.
  const subtitle = family ? `${family.name} · ${ROLE_LABELS[family.role]}` : 'Хувь хүн';
  const pillText = `🔥 ${currentStreak} хоногийн streak${due.length > 0 ? ` · Өнөөдөр ${done}/${due.length}` : ''}`;

  return (
    <View style={styles.flex}>
      <Screen edges={['left', 'right']} refreshing={refreshing} onRefresh={onRefresh}>
        <View style={[styles.header, { paddingTop: insets.top + spacing.xs }]}>
          <GradientFill from={colors.primarySoft} to={colors.background} />
          <View style={styles.topRow}>
            <Pressable
              onPress={() => router.push('/settings')}
              style={styles.iconButton}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Тохиргоо"
            >
              <Settings size={22} color={colors.text} />
            </Pressable>
          </View>

          <ProfilePhoto
            avatarKey={profile.avatarKey}
            photoUrl={profile.photoUrl}
            size={116}
            ringWidth={4}
            busy={photo.busy}
            onPress={() => photo.choose({ withRemove: true })}
            accessibilityLabel={
              profile.photoUrl ? 'Профайлын зураг солих' : 'Профайлын зураг нэмэх'
            }
            accessibilityHint="Камер эсвэл зургийн сангаас сонгоно"
            badge={
              <View style={styles.levelBadge} accessibilityLabel={`${level}-р түвшин`}>
                <AppText variant="caption" color={colors.onPrimary} allowFontScaling={false}>
                  Lv {level}
                </AppText>
              </View>
            }
          />
          <View style={styles.identity}>
            <AppText variant="title" align="center" numberOfLines={2}>
              {profile.displayName}
            </AppText>
            {subtitle ? (
              <AppText color={colors.secondary} align="center" numberOfLines={1}>
                {subtitle}
              </AppText>
            ) : null}
          </View>
          <PressableScale
            onPress={() => router.push('/profile-edit')}
            accessibilityRole="button"
            accessibilityLabel="Профайл засах"
            accessibilityHint="Нэр, аватар, зураг солих"
            style={styles.editChip}
          >
            <Pencil size={14} color={colors.primaryText} />
            <AppText variant="label" color={colors.primaryText}>
              Засах
            </AppText>
          </PressableScale>
        </View>

        <View style={styles.stats}>
          <StatTile value={String(level)} label="Түвшин" />
          <StatTile value={String(balanceXP)} label="XP" a11y={`Зарцуулах XP ${balanceXP}`} />
          <StatTile
            value={`🔥 ${currentStreak}`}
            label={`Дээд ${bestStreak}`}
            a11y={`Одоогийн streak ${currentStreak} хоног, хамгийн урт ${bestStreak} хоног`}
          />
        </View>

        {family ? <FamilyPodium /> : null}

        <View style={styles.group}>
          <GroupRow
            icon={<TrendingUp size={20} color={colors.rewardIcon} />}
            title="Ахиц ба амжилт"
            hint="Түвшин, XP, амжилтын тэмдэг"
            onPress={() => router.push('/progress')}
          />
          {/* The rewards catalog belongs to a family. */}
          {family ? (
            <GroupRow
              divider
              icon={<Gift size={20} color={colors.rewardIcon} />}
              title="Шагнал"
              hint="XP-ээ гэр бүлийн шагналд зарцуулах"
              value={`${balanceXP} XP`}
              onPress={() => router.push('/rewards')}
            />
          ) : null}
          <GroupRow
            divider
            icon={<Settings size={20} color={colors.rewardIcon} />}
            title="Тохиргоо"
            hint="Мэдэгдэл, харагдах байдал, бүртгэл"
            onPress={() => router.push('/settings')}
          />
          <GroupRow
            divider
            icon={<ShieldCheck size={20} color={colors.rewardIcon} />}
            title="Нууцлалын бодлого"
            hint="Хөтөч дээр нээгдэнэ"
            onPress={() => void openPrivacyPolicy()}
          />
        </View>

        {showPill ? <View style={styles.pillInset} /> : null}
      </Screen>

      {showPill ? (
        <View style={styles.pillWrap} pointerEvents="box-none">
          <PressableScale
            onPress={() => router.navigate('/home')}
            accessibilityRole="button"
            accessibilityLabel={`${currentStreak} хоногийн streak${due.length > 0 ? `, өнөөдөр ${done} / ${due.length} хийсэн` : ''}. Өнөөдөр рүү очих`}
            style={styles.pill}
          >
            <AppText variant="label" numberOfLines={1}>
              {pillText}
            </AppText>
            <ChevronRight size={16} color={colors.secondary} />
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

function StatTile({ value, label, a11y }: { value: string; label: string; a11y?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <View style={styles.tile} accessible accessibilityLabel={a11y ?? `${label} ${value}`}>
      <AppText variant="heading" numberOfLines={1}>
        {value}
      </AppText>
      <AppText variant="caption" color={colors.secondary} numberOfLines={1}>
        {label}
      </AppText>
    </View>
  );
}

function GroupRow({
  icon,
  title,
  hint,
  value,
  divider,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  hint: string;
  value?: string;
  divider?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${hint}`}
      style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
    >
      <View style={styles.rowIcon}>{icon}</View>
      <View style={[styles.rowBody, divider && styles.divider]}>
        <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
          {title}
        </AppText>
        {value ? <AppText color={colors.secondary}>{value}</AppText> : null}
        <ChevronRight size={18} color={colors.secondary} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles((c, theme) =>
  StyleSheet.create({
    flex: { flex: 1 },
    header: {
      marginHorizontal: -spacing.lg,
      marginTop: -spacing.lg,
      paddingHorizontal: spacing.lg,
      paddingBottom: spacing.xs,
      alignItems: 'center',
      gap: spacing.sm,
    },
    topRow: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'flex-end' },
    iconButton: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: c.chrome,
      alignItems: 'center',
      justifyContent: 'center',
    },
    levelBadge: {
      paddingHorizontal: spacing.sm,
      paddingVertical: 2,
      borderRadius: radius.pill,
      backgroundColor: c.primaryAction,
      borderWidth: 2,
      borderColor: c.background,
    },
    identity: { marginTop: spacing.sm, gap: 2, alignItems: 'center' },
    editChip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xxs,
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
      backgroundColor: c.primarySoft,
    },
    stats: { flexDirection: 'row', gap: spacing.sm },
    tile: {
      flex: 1,
      alignItems: 'center',
      gap: 2,
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.xs,
      borderRadius: radius.lg,
      backgroundColor: c.surface,
    },
    group: { backgroundColor: c.surface, borderRadius: radius.lg, overflow: 'hidden' },
    row: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.md, minHeight: 56 },
    rowPressed: { backgroundColor: c.surfaceMuted },
    rowIcon: {
      width: 36,
      height: 36,
      borderRadius: radius.sm,
      backgroundColor: c.rewardSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowBody: {
      flex: 1,
      alignSelf: 'stretch',
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      marginLeft: spacing.sm,
      paddingRight: spacing.md,
    },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    pillInset: { height: PILL_CLEARANCE },
    pillWrap: {
      position: 'absolute',
      left: spacing.lg,
      right: spacing.lg,
      bottom: PILL_BOTTOM,
      alignItems: 'center',
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xxs,
      minHeight: PILL_HEIGHT,
      paddingHorizontal: spacing.lg,
      borderRadius: radius.pill,
      // Opaque so rows scrolling under it never show through (light and dark).
      backgroundColor: c.surface,
      ...theme.shadow.card,
    },
  }),
);
