import { router } from 'expo-router';
import { ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight, Home, KeyRound, User, Users } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { FormError } from '@/components/ui/FormError';
import { useLogout, useMe } from '@/features/auth/api';
import { useCompleteOnboarding } from '@/features/profile/api';
import { errorMessage } from '@/services/api/errors';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { isPersonalMode } from '@/utils/route-access';

type Step = 'mode' | 'family';

/**
 * First step after sign-in for a user without a family (ROADMAP D22):
 *   "Ганцаараа эхлэх" → personal mode, straight to the tabs (server: onboardingCompletedAt)
 *   "Гэр бүлээрээ"    → create a family or join one with an invite code
 */
export default function FamilySetupScreen() {
  const me = useMe();
  const logout = useLogout();
  const complete = useCompleteOnboarding();
  const personal = isPersonalMode(me.data);
  const { colors } = useTheme();
  const styles = useStyles();
  const [step, setStep] = useState<Step>('mode');
  const name = me.data?.profile.displayName ?? '';

  // The app routes open once the choice is committed; then leave onboarding.
  useEffect(() => {
    if (personal) router.replace('/home');
  }, [personal]);

  return (
    <Screen
      edges={['top', 'bottom', 'left', 'right']}
      footer={
        <Button
          title="Өөр бүртгэлээр нэвтрэх"
          variant="ghost"
          loading={logout.isPending}
          onPress={() => logout.mutate()}
        />
      }
    >
      {step === 'mode' ? (
        <>
          <View style={styles.header}>
            <AppText variant="title">Сайн байна уу, {name}!</AppText>
            <AppText color={colors.secondary}>
              Family Habit-ийг хэрхэн ашиглах вэ? Дараа нь хүссэн үедээ гэр бүлээ нэмж болно.
            </AppText>
          </View>

          <FormError message={complete.isError ? errorMessage(complete.error) : null} />

          <ModeCard
            icon={<User size={30} color={colors.primary} />}
            title="Ганцаараа эхлэх"
            description="Өөрийн дадал, streak, XP болон тэжээвэр амьтантайгаа шууд эхэлнэ."
            busy={complete.isPending}
            onPress={() => {
              if (!complete.isPending) complete.mutate();
            }}
          />
          <ModeCard
            icon={<Users size={30} color={colors.primary} />}
            title="Гэр бүлээрээ"
            description="Гэр бүл үүсгэх эсвэл урилгын кодоор нэгдэж, хамтдаа дадал хэвшүүлнэ."
            onPress={() => setStep('family')}
          />
        </>
      ) : (
        <>
          <Pressable
            onPress={() => setStep('mode')}
            style={styles.back}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Буцах"
          >
            <ChevronLeft size={24} color={colors.text} />
          </Pressable>
          <View style={styles.header}>
            <AppText variant="title">Гэр бүлээрээ</AppText>
            <AppText color={colors.secondary}>
              Шинэ гэр бүл үүсгэх эсвэл гишүүнээсээ авсан кодоор нэгдээрэй.
            </AppText>
          </View>

          <Choice
            icon={<Home size={26} color={colors.primary} />}
            title="Шинэ гэр бүл үүсгэх"
            description="Та эзэмшигч болж, гишүүдээ урилгын кодоор урина."
            onPress={() => router.push('/create-family')}
          />
          <Choice
            icon={<KeyRound size={26} color={colors.primary} />}
            title="Урилгын кодоор нэгдэх"
            description="Гэр бүлийн гишүүнээсээ авсан 10 оронтой кодоо оруулна."
            onPress={() => router.push('/join-family')}
          />
        </>
      )}
    </Screen>
  );
}

/** Large mode card: icon on top, title and a one-line promise. */
function ModeCard({
  icon,
  title,
  description,
  busy = false,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  busy?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <PressableScale
      onPress={onPress}
      style={styles.modeCard}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
      accessibilityState={{ busy }}
    >
      <View style={styles.modeTop}>
        <View style={styles.modeBubble}>{icon}</View>
        {busy ? (
          <ActivityIndicator color={colors.primary} />
        ) : (
          <ChevronRight size={22} color={colors.secondary} />
        )}
      </View>
      <AppText variant="heading">{title}</AppText>
      <AppText color={colors.secondary}>{description}</AppText>
    </PressableScale>
  );
}

function Choice({
  icon,
  title,
  description,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <PressableScale
      onPress={onPress}
      style={styles.choice}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={description}
    >
      <View style={styles.iconBubble}>{icon}</View>
      <View style={styles.choiceText}>
        <AppText variant="heading">{title}</AppText>
        <AppText variant="caption" color={colors.secondary}>
          {description}
        </AppText>
      </View>
      <ChevronRight size={22} color={colors.secondary} />
    </PressableScale>
  );
}

const useStyles = makeStyles((c, theme) =>
  StyleSheet.create({
    header: { gap: spacing.xs, marginTop: spacing.xl },
    back: {
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      marginLeft: -spacing.sm,
    },
    modeCard: {
      gap: spacing.xs,
      minHeight: 168,
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      ...theme.shadow.card,
    },
    modeTop: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: spacing.xs,
    },
    modeBubble: {
      width: 60,
      height: 60,
      borderRadius: 30,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      padding: spacing.lg,
      ...theme.shadow.card,
    },
    iconBubble: {
      width: 52,
      height: 52,
      borderRadius: 26,
      backgroundColor: c.primarySoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    choiceText: { flex: 1, gap: 2 },
  }),
);
