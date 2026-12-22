import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { PressableScale } from '@/components/ui/PressableScale';
import { ScallopedAvatar } from '@/components/ui/ScallopedAvatar';
import { useTheme } from '@/theme';

/**
 * Tappable scalloped profile photo (Profile tab, /profile-edit). While `busy` a spinner sits
 * over the photo circle and taps are ignored. The label says what tapping does.
 */
export function ProfilePhoto({
  avatarKey,
  photoUrl,
  size,
  busy,
  onPress,
  accessibilityLabel,
  accessibilityHint,
  ringWidth,
  badge,
}: {
  avatarKey: string;
  photoUrl?: string | null;
  size: number;
  busy: boolean;
  onPress: () => void;
  accessibilityLabel: string;
  accessibilityHint?: string;
  ringWidth?: number;
  badge?: ReactNode;
}) {
  const { colors } = useTheme();
  const circle = Math.round(size * 0.8); // ScallopedAvatar's inner photo circle

  return (
    <PressableScale
      onPress={onPress}
      disabled={busy}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ busy, disabled: busy }}
      style={{ width: size, height: size }}
    >
      <ScallopedAvatar
        avatarKey={avatarKey}
        photoUrl={photoUrl}
        size={size}
        ringColor={colors.primary}
        ringWidth={ringWidth}
        fill={colors.surface}
        badge={badge}
      />
      {busy ? (
        <View style={styles.center} pointerEvents="none">
          <View
            style={[
              styles.scrim,
              {
                width: circle,
                height: circle,
                borderRadius: circle / 2,
                backgroundColor: colors.overlay,
              },
            ]}
          >
            <ActivityIndicator color={colors.white} />
          </View>
        </View>
      ) : null}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  scrim: { alignItems: 'center', justifyContent: 'center' },
});
