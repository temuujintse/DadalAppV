import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { ChevronRight, Sparkles } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { PressableScale } from '@/components/ui/PressableScale';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { useAIStatus, usePendingRecommendations } from '../api';
import { AIDisabledNotice } from './AIDisabledNotice';

/**
 * Home entry to the AI coach. Opted out (USER_DISABLED) → short "AI унтраалттай" card with a
 * turn-on button; hidden while AI is unavailable server-side.
 */
export function AICoachEntry() {
  const { colors } = useTheme();
  const styles = useStyles();
  const status = useAIStatus();
  const pending = usePendingRecommendations();
  if (status.data?.reason === 'USER_DISABLED') {
    return <AIDisabledNotice message="AI зөвлөгчийг ашиглахын тулд AI туслахыг асаана уу." />;
  }
  if (!status.data?.enabled) return null;
  const count = pending.data?.length ?? 0;
  return (
    <PressableScale
      onPress={() => router.push('/ai/coach')}
      accessibilityRole="button"
      accessibilityLabel="AI зөвлөгч"
      style={styles.card}
    >
      <View style={styles.icon}>
        <Sparkles size={22} color={colors.onReward} />
      </View>
      <View style={styles.text}>
        <AppText variant="bodyStrong">AI зөвлөгч</AppText>
        <AppText variant="caption" color={colors.secondary}>
          {count > 0
            ? `${count} шинэ дадлын санал хүлээж байна`
            : 'Зорилгоо хэлээд дадлын санал аваарай'}
        </AppText>
      </View>
      <ChevronRight size={20} color={colors.secondary} />
    </PressableScale>
  );
}

const useStyles = makeStyles((colors) =>
  StyleSheet.create({
    card: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: colors.purpleSoft,
      borderRadius: radius.lg,
      padding: spacing.lg,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: colors.reward,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { flex: 1, gap: 2 },
  }),
);
