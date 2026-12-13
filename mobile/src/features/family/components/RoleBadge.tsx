import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import type { FamilyRole } from '@/types/api';
import { ROLE_LABELS } from '../roles';

/** Neutral badge; only OWNER gets the accent so the list stays calm. */
export function RoleBadge({ role }: { role: FamilyRole }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const owner = role === 'OWNER';
  return (
    <View style={[styles.badge, owner ? styles.owner : styles.neutral]}>
      <AppText variant="caption" color={owner ? colors.primaryText : colors.secondary}>
        {ROLE_LABELS[role]}
      </AppText>
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    badge: { borderRadius: radius.pill, paddingHorizontal: spacing.sm, paddingVertical: 2 },
    owner: { backgroundColor: c.primarySoft },
    neutral: { backgroundColor: c.surfaceMuted },
  }),
);
