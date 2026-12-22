import { ActivityIndicator, StyleSheet, Switch, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { FormError } from '@/components/ui/FormError';
import { InlineError } from '@/components/ui/StateViews';
import { useIsOnline } from '@/services/offline/connectivity';
import { makeStyles, spacing, useTheme } from '@/theme';
import { AI_PREF_MESSAGES, useAIPreferences, useSetAIEnabled } from '../preferences';

const LABEL = 'AI туслах';

/** Profile section: the user's AI opt-out switch (`PATCH /ai/preferences { aiEnabled }`). */
export function AIPreferenceCard() {
  const { colors } = useTheme();
  const styles = useStyles();
  const online = useIsOnline();
  const prefs = useAIPreferences();
  const toggle = useSetAIEnabled();

  const enabled = prefs.data?.aiEnabled;
  const ready = enabled !== undefined;

  return (
    <Card>
      <View style={styles.row}>
        <View style={styles.text}>
          <AppText variant="label">{LABEL}</AppText>
          <AppText variant="caption" color={colors.secondary}>
            {!ready
              ? 'AI зөвлөгч, төлөвлөгөө ба ахицын тайлбар.'
              : enabled
                ? AI_PREF_MESSAGES.onHint
                : AI_PREF_MESSAGES.offHint}
          </AppText>
        </View>
        {prefs.isPending ? (
          <ActivityIndicator color={colors.primary} accessibilityLabel="AI тохиргоо ачаалж байна" />
        ) : ready ? (
          <Switch
            value={enabled}
            disabled={!online || toggle.isPending}
            onValueChange={(on) => toggle.mutate(on)}
            trackColor={{ true: colors.primary, false: colors.border }}
            accessibilityLabel={LABEL}
            accessibilityHint={enabled ? 'AI-г унтраана' : 'AI-г асаана'}
            accessibilityState={{
              checked: enabled,
              disabled: !online || toggle.isPending,
              busy: toggle.isPending,
            }}
          />
        ) : null}
      </View>
      {prefs.isError && !ready ? (
        <InlineError message={AI_PREF_MESSAGES.loadFailed} onRetry={() => void prefs.refetch()} />
      ) : null}
      {ready && !online ? (
        <AppText variant="caption" color={colors.warningText}>
          {AI_PREF_MESSAGES.offline}
        </AppText>
      ) : null}
      <FormError message={toggle.isError ? toggle.error.message : null} />
    </Card>
  );
}

const useStyles = makeStyles(() =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
    text: { flex: 1, gap: 2 },
  }),
);
