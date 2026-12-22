import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Avatar } from '@/components/ui/Avatar';
import { GradientFill } from '@/components/ui/GradientFill';
import { ScallopedAvatar } from '@/components/ui/ScallopedAvatar';
import { makeStyles, radius, spacing, useTheme, type ColorTokens } from '@/theme';
import { useLeaderboard } from '../api';
import { podiumLayout } from '../podium';

const PLACE_LABEL = { 1: '1-р байр', 2: '2-р байр', 3: '3-р байр' } as const;

/** Medal tones: gold only for 1st (accent), quiet neutral for 2nd, warm soft for 3rd. */
const medalTone = (c: ColorTokens, place: 1 | 2 | 3) =>
  place === 1
    ? { ring: c.accent, fill: c.accent, ink: c.onAccent, column: c.accentSoft }
    : place === 2
      ? { ring: c.borderStrong, fill: c.surfaceMuted, ink: c.text, column: c.surface }
      : { ring: c.accentText, fill: c.accentSoft, ink: c.accentText, column: c.surface };

/**
 * "This week in the family": top 3 on a podium (gold centre, higher) and the remaining
 * members as a grouped list. Read-only use of `GET /gamification/leaderboard?period=week`.
 * Renders nothing while loading, on error, when the leaderboard is off or with < 2 members.
 */
export function FamilyPodium() {
  const { colors } = useTheme();
  const styles = useStyles();
  const board = useLeaderboard('week');
  const layout = podiumLayout(board.data);
  if (!layout) return null;

  return (
    <View style={styles.section}>
      <AppText variant="heading" accessibilityRole="header">
        Гэр бүлийн энэ долоо хоног
      </AppText>

      <View style={styles.podium}>
        {layout.podium.map(({ entry, place }) => {
          const tone = medalTone(colors, place);
          const first = place === 1;
          return (
            <View
              key={entry.userId}
              style={styles.column}
              accessible
              accessibilityLabel={`${PLACE_LABEL[place]}: ${entry.displayName}${entry.isMe ? ' (Та)' : ''}, ${entry.xp} XP`}
            >
              <ScallopedAvatar
                avatarKey={entry.avatarKey}
                photoUrl={entry.photoUrl}
                size={first ? 84 : 64}
                ringColor={tone.ring}
                fill={colors.background}
              />
              <AppText variant={first ? 'bodyStrong' : 'label'} numberOfLines={1} align="center">
                {entry.displayName}
                {entry.isMe ? ' (Та)' : ''}
              </AppText>
              <AppText variant="caption" color={colors.secondary} align="center">
                {entry.xp} XP
              </AppText>
              <View style={[styles.block, { height: first ? 96 : 68 }]}>
                <GradientFill from={tone.column} to={colors.background} radius={radius.lg} />
                <View style={[styles.medal, { backgroundColor: tone.fill, borderColor: tone.ring }]}>
                  <AppText variant="label" color={tone.ink} allowFontScaling={false}>
                    {place}
                  </AppText>
                </View>
              </View>
            </View>
          );
        })}
      </View>

      {layout.rest.length > 0 ? (
        <View style={styles.group}>
          {layout.rest.map((e, i) => (
            <View
              key={e.userId}
              style={[styles.row, i > 0 && styles.divider]}
              accessible
              accessibilityLabel={`${e.rank}-р байр: ${e.displayName}${e.isMe ? ' (Та)' : ''}, ${e.xp} XP`}
            >
              <AppText variant="caption" color={colors.secondary} style={styles.rank}>
                {e.rank}
              </AppText>
              <Avatar avatarKey={e.avatarKey} photoUrl={e.photoUrl} size={36} />
              <AppText variant="bodyStrong" numberOfLines={1} style={styles.flex}>
                {e.displayName}
                {e.isMe ? ' (Та)' : ''}
              </AppText>
              <AppText color={colors.secondary}>{e.xp} XP</AppText>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    section: { gap: spacing.md },
    podium: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.xs },
    column: { flex: 1, alignItems: 'center', gap: 2 },
    block: {
      alignSelf: 'stretch',
      marginTop: spacing.xs,
      borderRadius: radius.lg,
      alignItems: 'center',
      paddingTop: spacing.sm,
      overflow: 'hidden',
    },
    medal: {
      width: 32,
      height: 32,
      borderRadius: 16,
      borderWidth: 2,
      alignItems: 'center',
      justifyContent: 'center',
    },
    group: {
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      paddingHorizontal: spacing.md,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 56,
      paddingVertical: spacing.xs,
    },
    divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border },
    rank: { width: 18, textAlign: 'center' },
    flex: { flex: 1 },
  }),
);
