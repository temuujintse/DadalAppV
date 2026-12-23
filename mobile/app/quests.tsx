import { StyleSheet, View } from 'react-native';
import { Clock, Target } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { BackHeader } from '@/components/ui/BackHeader';
import { Screen } from '@/components/ui/Screen';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { useMe } from '@/features/auth/api';
import { showsFamilyFeatures, visibleQuests } from '@/features/gamification/family-scope';
import { useQuests } from '@/features/quests/api';
import { QuestCard } from '@/features/quests/components/QuestCard';
import { useNow } from '@/hooks/useNow';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { errorMessage } from '@/services/api/errors';
import { spacing, useTheme } from '@/theme';
import type { Quest } from '@/types/api';

function resetsIn(iso: string, now: Date): string {
  const min = Math.max(1, Math.round((new Date(iso).getTime() - now.getTime()) / 60_000));
  if (min < 60) return `${min} мин`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h} цаг`;
  return `${Math.floor(h / 24)} өдөр`;
}

export default function QuestsScreen() {
  const quests = useQuests();
  // Personal mode (D22): /quests works without a family; family quests are hidden defensively.
  const hasFamily = showsFamilyFeatures(useMe().data);
  const now = useNow(60_000);
  const { colors } = useTheme();
  useRefreshOnFocus([quests.refetch]);

  // A failed background refetch keeps the cached list on screen.
  if (!quests.data) {
    return (
      <Screen>
        <BackHeader />
        <AppText variant="title">Даалгавар</AppText>
        {quests.isPending ? (
          <ListSkeleton rows={3} trailing={false} />
        ) : (
          <ErrorState
            message={errorMessage(quests.error)}
            onRetry={() => void quests.refetch()}
            retrying={quests.isFetching}
          />
        )}
      </Screen>
    );
  }

  const list = visibleQuests(quests.data, hasFamily);
  // Each group shares one period, so one reset countdown per group is accurate.
  const groups: { title: string; items: Quest[] }[] = [
    {
      title: 'Өнөөдрийн даалгавар',
      items: list.filter((q) => q.scope === 'USER' && q.period === 'DAILY'),
    },
    {
      title: 'Гэр бүл · өнөөдөр',
      items: list.filter((q) => q.scope === 'FAMILY' && q.period === 'DAILY'),
    },
    {
      title: 'Энэ долоо хоног',
      items: list.filter((q) => q.period === 'WEEKLY'),
    },
  ].filter((g) => g.items.length > 0);

  const ready = list.filter((q) => q.status === 'COMPLETED').length;

  return (
    <Screen refreshing={quests.isRefetching} onRefresh={() => void quests.refetch()}>
      <BackHeader />
      <View style={styles.header}>
        <AppText variant="title">Даалгавар</AppText>
        {ready > 0 ? (
          <AppText variant="label" color={colors.rewardText}>
            {ready} шагнал хүлээж байна
          </AppText>
        ) : null}
      </View>

      {groups.length === 0 ? (
        <EmptyState
          icon={<Target size={28} color={colors.rewardIcon} />}
          title="Одоогоор даалгавар алга"
          message="Шинэ даалгаврууд удахгүй нэмэгдэнэ."
        />
      ) : (
        groups.map((g) => (
          <View key={g.title} style={styles.section}>
            <View style={styles.sectionHeader}>
              <AppText variant="heading">{g.title}</AppText>
              <View style={styles.reset}>
                <Clock size={14} color={colors.secondary} />
                <AppText variant="caption" color={colors.secondary}>
                  {resetsIn(g.items[0].resetsAt, now)}
                </AppText>
              </View>
            </View>
            {g.items.map((q) => (
              <QuestCard key={q.id} quest={q} />
            ))}
          </View>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  reset: { flexDirection: 'row', alignItems: 'center', gap: spacing.xxs },
});
