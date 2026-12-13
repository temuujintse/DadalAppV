import { router } from 'expo-router';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ChevronLeft, X } from 'lucide-react-native';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';

/**
 * Compact header for pushed screens and modals. Opened without history (deep link,
 * notification), back goes to the start route instead of doing nothing.
 */
export function BackHeader({
  title,
  variant = 'back',
  right,
}: {
  title?: string;
  variant?: 'back' | 'close';
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const Icon = variant === 'back' ? ChevronLeft : X;
  return (
    <View style={styles.row}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        style={styles.button}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={variant === 'back' ? 'Буцах' : 'Хаах'}
      >
        <Icon size={24} color={colors.text} />
      </Pressable>
      {title ? (
        <AppText variant="heading" style={styles.title} numberOfLines={1}>
          {title}
        </AppText>
      ) : (
        <View style={styles.title} />
      )}
      <View style={styles.right}>{right}</View>
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    button: {
      width: 44,
      height: 44,
      borderRadius: radius.pill,
      backgroundColor: c.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: { flex: 1, textAlign: 'center' },
    right: { width: 44, alignItems: 'flex-end' },
  }),
);
