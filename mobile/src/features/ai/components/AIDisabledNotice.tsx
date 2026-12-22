import { StyleSheet, View } from 'react-native';
import { Sparkles } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { useIsOnline } from '@/services/offline/connectivity';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { AI_PREF_MESSAGES, useSetAIEnabled } from '../preferences';

/**
 * Short "AI унтраалттай" state for AI entry points when the user opted out
 * (`/ai/status` reason USER_DISABLED), with a one-tap way to turn AI back on.
 */
export function AIDisabledNotice({ message }: { message?: string }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const online = useIsOnline();
  const toggle = useSetAIEnabled();

  return (
    <View style={styles.box} accessible={false}>
      <View style={styles.head}>
        <Sparkles size={18} color={colors.purple} />
        <AppText variant="bodyStrong" accessibilityRole="header">
          {AI_PREF_MESSAGES.off}
        </AppText>
      </View>
      <AppText variant="caption" color={colors.secondary}>
        {message ?? 'Та AI туслахыг унтраасан байна. Профайл хэсгээс эсвэл энд дахин асааж болно.'}
      </AppText>
      <Button
        title="AI-г асаах"
        variant="secondary"
        onPress={() => toggle.mutate(true)}
        loading={toggle.isPending}
        disabled={!online}
        accessibilityHint="AI туслахыг дахин идэвхжүүлнэ"
      />
      <FormError
        message={toggle.isError ? toggle.error.message : !online ? AI_PREF_MESSAGES.offline : null}
      />
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    box: {
      gap: spacing.sm,
      padding: spacing.lg,
      borderRadius: radius.lg,
      backgroundColor: c.purpleSoft,
    },
    head: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  }),
);
