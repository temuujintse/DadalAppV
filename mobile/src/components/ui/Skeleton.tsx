import { DimensionValue, StyleSheet, View } from 'react-native';
import { useIsOnline } from '@/services/offline/connectivity';
import { makeStyles, radius, spacing } from '@/theme';
import { LoadingState } from './StateViews';

/**
 * Static placeholder block (Direction B: no pulse loop — a still shape reads as "loading" without
 * the busy, fake feel; screens show cached data instead whenever they have it).
 */
export function Skeleton({
  width = '100%',
  height = 14,
  rounded = radius.sm,
}: {
  width?: DimensionValue;
  height?: number;
  rounded?: number;
}) {
  const styles = useStyles();
  return (
    <View
      style={[styles.block, { width, height, borderRadius: rounded }]}
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/** Shape of a habit / quest / reward row while its list loads. */
export function SkeletonRow({ trailing = true }: { trailing?: boolean }) {
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <Skeleton width={44} height={44} rounded={radius.md} />
      <View style={styles.lines}>
        <Skeleton width="65%" height={16} />
        <Skeleton width="40%" height={12} />
      </View>
      {trailing ? <Skeleton width={44} height={44} rounded={22} /> : null}
    </View>
  );
}

/**
 * Loading placeholder for a list. Offline there is nothing to wait for, so it says so instead
 * of waiting forever (queries pause while offline).
 */
export function ListSkeleton({ rows = 3, trailing }: { rows?: number; trailing?: boolean }) {
  const styles = useStyles();
  const online = useIsOnline();
  if (!online) return <LoadingState />;
  return (
    <View
      style={styles.list}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel="Ачаалж байна…"
    >
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonRow key={i} trailing={trailing} />
      ))}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    block: { backgroundColor: c.surfaceMuted },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      backgroundColor: c.surface,
      borderRadius: radius.lg,
      padding: spacing.md,
    },
    lines: { flex: 1, gap: spacing.xs },
    list: { gap: spacing.sm },
  }),
);
