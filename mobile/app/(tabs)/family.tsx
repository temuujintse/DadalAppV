import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated';
import { ChevronRight, KeyRound, Pencil, UserPlus, Users } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { listItemEntering, listLayout } from '@/components/ui/motionPresets';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PressableScale } from '@/components/ui/PressableScale';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Screen } from '@/components/ui/Screen';
import { ListSkeleton } from '@/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { useMe } from '@/features/auth/api';
import { useFamily, useMembers, useRemoveMember } from '@/features/family/api';
import { EditFamilySheet } from '@/features/family/components/EditFamilySheet';
import { MemberActionsSheet } from '@/features/family/components/MemberActionsSheet';
import { RoleBadge } from '@/features/family/components/RoleBadge';
import { familyUi } from '@/features/family/roles';
import { LeaderboardCard } from '@/features/gamification/components/LeaderboardCard';
import { levelProgress } from '@/features/gamification/level';
import { useRefreshOnFocus } from '@/hooks/useRefreshOnFocus';
import { errorMessage } from '@/services/api/errors';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import type { FamilyMember } from '@/types/api';

export default function FamilyScreen() {
  const me = useMe();
  const hasFamily = Boolean(me.data?.family);
  return hasFamily ? <FamilyContent /> : <NoFamily />;
}

/** Personal mode (ROADMAP D22): invite to start a family; joining switches to family mode. */
function NoFamily() {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <Screen>
      <AppText variant="title">Гэр бүл</AppText>
      <EmptyState
        icon={<Users size={28} color={colors.primary} />}
        title="Та одоогоор ганцаараа явж байна"
        message="Гэр бүлээ нэмбэл хамтын дадал, гэр бүлийн даалгавар, шагнал болон долоо хоногийн тэргүүлэгчид нээгдэнэ. Таны хувийн ахиц хэвээр үлдэнэ."
        action={
          <View style={styles.noFamilyActions}>
            <Button
              title="Гэр бүл үүсгэх"
              icon={<UserPlus size={18} color={colors.onPrimary} />}
              onPress={() => router.push('/create-family')}
            />
            <Button
              title="Урилгын кодоор нэгдэх"
              variant="secondary"
              icon={<KeyRound size={18} color={colors.text} />}
              onPress={() => router.push('/join-family')}
            />
          </View>
        }
      />
    </Screen>
  );
}

function FamilyContent() {
  const { colors } = useTheme();
  const styles = useStyles();
  const family = useFamily();
  const members = useMembers();
  const leave = useRemoveMember();
  useRefreshOnFocus([family.refetch, members.refetch]);
  const [selected, setSelected] = useState<FamilyMember | null>(null);
  const [editing, setEditing] = useState(false);

  // A failed background refetch keeps the cached family on screen.
  if (!family.data) {
    return (
      <Screen>
        <AppText variant="title">Гэр бүл</AppText>
        {family.isPending ? (
          <ListSkeleton rows={3} trailing={false} />
        ) : (
          <ErrorState
            message={errorMessage(family.error)}
            onRetry={() => void family.refetch()}
            retrying={family.isFetching}
          />
        )}
      </Screen>
    );
  }

  const f = family.data;
  const myRole = f.myRole;
  const progress = levelProgress(f.gamification.level, f.gamification.lifetimeXP);
  // The member list is the freshest source; fall back to the family summary while it loads.
  const memberCount = members.data?.length ?? f.memberCount;
  const isLastMember = memberCount === 1;

  const confirmLeave = () =>
    Alert.alert(
      'Гэр бүлээс гарах уу?',
      isLastMember
        ? 'Та сүүлийн гишүүн тул гэр бүл хаагдана. Таны хувийн ахиц хадгалагдана.'
        : 'Дахин нэгдэхийн тулд шинэ урилгын код шаардлагатай. Таны хувийн ахиц хадгалагдана.',
      [
        { text: 'Болих', style: 'cancel' },
        {
          text: 'Гарах',
          style: 'destructive',
          onPress: () =>
            leave.mutate(f.myMemberId, {
              onError: (err) => Alert.alert('Гарах боломжгүй', errorMessage(err)),
            }),
        },
      ],
    );

  const refreshing = family.isRefetching || members.isRefetching;
  const onRefresh = () => {
    void family.refetch();
    void members.refetch();
  };

  return (
    <Screen refreshing={refreshing} onRefresh={onRefresh}>
      <Card style={styles.hero}>
          <Avatar avatarKey={f.avatarKey} kind="family" size={72} />
          <View style={styles.heroTitle}>
            <AppText variant="title" align="center" numberOfLines={2}>
              {f.name}
            </AppText>
            {familyUi.canEditFamily(myRole) ? (
              <Pressable
                onPress={() => setEditing(true)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Гэр бүлийн тохиргоо засах"
              >
                <Pencil size={18} color={colors.secondary} />
              </Pressable>
            ) : null}
          </View>
          <AppText variant="caption" color={colors.secondary}>
            Гэр бүлийн {f.gamification.level}-р түвшин · {f.gamification.lifetimeXP} XP
          </AppText>
          <ProgressBar
            progress={progress.ratio}
            accessibilityLabel={`Гэр бүлийн дараагийн түвшин хүртэл ${progress.current} / ${progress.needed} XP`}
          />
        </Card>

      <View style={styles.sectionHeader}>
        <AppText variant="heading">Гишүүд ({memberCount})</AppText>
        {familyUi.canInvite(myRole) ? (
          <Button
            title="Урих"
            variant="ghost"
            icon={<UserPlus size={18} color={colors.primary} />}
            onPress={() => router.push('/invite')}
          />
        ) : null}
      </View>

      {members.isPending ? (
        <ListSkeleton rows={3} trailing={false} />
      ) : !members.data ? (
        <ErrorState
          message={errorMessage(members.error)}
          onRetry={() => void members.refetch()}
          retrying={members.isFetching}
        />
      ) : members.data.length <= 1 ? (
        <>
          {members.data.map((m) => (
            <MemberRow key={m.id} member={m} onPress={undefined} />
          ))}
          <EmptyState
            icon={<Users size={28} color={colors.primary} />}
            title="Одоохондоо ганцаараа байна"
            message={
              familyUi.canInvite(myRole)
                ? 'Гэр бүлийн гишүүдээ урилгын кодоор урьж, хамтдаа эхлээрэй.'
                : 'Эзэмшигч эсвэл эцэг эх шинэ гишүүдийг урина.'
            }
          />
        </>
      ) : (
        <LayoutAnimationConfig skipEntering>
          <View style={styles.list}>
            {members.data.map((m) => {
              const actionable =
                !m.isMe &&
                (familyUi.canChangeRole(myRole, m.role) || familyUi.canRemove(myRole, m.role));
              return (
                <Animated.View key={m.id} entering={listItemEntering} layout={listLayout}>
                  <MemberRow member={m} onPress={actionable ? () => setSelected(m) : undefined} />
                </Animated.View>
              );
            })}
          </View>
        </LayoutAnimationConfig>
      )}

      {memberCount > 1 ? <LeaderboardCard /> : null}

      <Button
        title="Гэр бүлээс гарах"
        variant="danger"
        loading={leave.isPending}
        onPress={confirmLeave}
      />

      <MemberActionsSheet member={selected} myRole={myRole} onClose={() => setSelected(null)} />
      <EditFamilySheet family={f} visible={editing} onClose={() => setEditing(false)} />
    </Screen>
  );
}

function MemberRow({ member, onPress }: { member: FamilyMember; onPress?: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const content = (
    <>
      <Avatar avatarKey={member.avatarKey} photoUrl={member.photoUrl} size={44} />
      <View style={styles.memberText}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {member.displayName}
          {member.isMe ? (
            <AppText variant="caption" color={colors.secondary}>
              {'  '}(Та)
            </AppText>
          ) : null}
        </AppText>
        <View style={styles.badgeRow}>
          <RoleBadge role={member.role} />
        </View>
      </View>
      {onPress ? <ChevronRight size={20} color={colors.secondary} /> : null}
    </>
  );

  return onPress ? (
    <PressableScale
      onPress={onPress}
      style={styles.memberRow}
      accessibilityRole="button"
      accessibilityLabel={`${member.displayName}, үйлдлүүд`}
    >
      {content}
    </PressableScale>
  ) : (
    <View style={styles.memberRow}>{content}</View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    hero: { alignItems: 'center', gap: spacing.xs },
    noFamilyActions: { alignSelf: 'stretch', gap: spacing.sm },
    heroTitle: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    list: { gap: spacing.xs },
    memberRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: c.surface,
      borderRadius: radius.md,
      padding: spacing.md,
    },
    memberText: { flex: 1, gap: spacing.xxs },
    badgeRow: { flexDirection: 'row' },
  }),
);
