import { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

/** Tappable row that opens another screen: icon bubble, title, optional subtitle, chevron. */
export function EntryRow({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}. ${subtitle}` : title}
      style={styles.row}
    >
      <View style={styles.icon}>{icon}</View>
      <View style={styles.text}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.secondary} numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      <ChevronRight size={20} color={colors.secondary} />
    </PressableScale>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 64,
      padding: spacing.md,
      borderRadius: radius.lg,
      backgroundColor: c.surface,
    },
    icon: {
      width: 44,
      height: 44,
      borderRadius: radius.md,
      backgroundColor: c.rewardSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    text: { flex: 1, gap: 2 },
  }),
);
