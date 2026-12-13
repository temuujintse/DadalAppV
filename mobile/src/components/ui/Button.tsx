import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { ColorTokens, makeStyles, radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'quest';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  accessibilityHint?: string;
  testID?: string;
}

const variants = (
  c: ColorTokens,
): Record<Variant, { bg: string; fg: string; border?: string }> => ({
  primary: { bg: c.primaryAction, fg: c.onPrimary },
  secondary: { bg: c.surface, fg: c.text, border: c.borderStrong },
  ghost: { bg: 'transparent', fg: c.primaryText },
  danger: { bg: c.errorSoft, fg: c.errorText },
  /** Quest & special-reward accent (warm accent with dark text for contrast). */
  quest: { bg: c.accent, fg: c.onAccent },
});

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  icon,
  accessibilityHint,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const v = variants(colors)[variant];
  const inactive = disabled || loading;

  return (
    <PressableScale
      testID={testID}
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={[
        styles.base,
        { backgroundColor: v.bg, borderColor: v.border ?? v.bg, opacity: inactive ? 0.55 : 1 },
        variant === 'ghost' && styles.ghost,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={v.fg} />
      ) : (
        <View style={styles.row}>
          {icon}
          <AppText variant="label" color={v.fg} style={styles.label}>
            {title}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    base: {
      minHeight: 52,
      borderRadius: radius.md,
      borderWidth: 1,
      paddingHorizontal: spacing.lg,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ghost: { minHeight: 44, borderWidth: 0 },
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    label: { fontSize: 16 },
  }),
);
