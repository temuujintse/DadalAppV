import { ReactNode, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useTheme } from '@/theme';
import { Avatar } from './Avatar';
import { scallopPath } from './scallop';

/**
 * Avatar inside a scalloped badge frame with a coloured ring (profile header, podium).
 * The photo / emoji stays a circle inside the frame, so private photos still load through
 * `Avatar` with the session token. `badge` is rendered centred on the bottom edge.
 */
export function ScallopedAvatar({
  avatarKey,
  photoUrl,
  size = 72,
  ringColor,
  ringWidth,
  fill,
  badge,
}: {
  avatarKey: string;
  photoUrl?: string | null;
  size?: number;
  ringColor?: string;
  ringWidth?: number;
  /** Colour between the ring and the avatar circle. */
  fill?: string;
  badge?: ReactNode;
}) {
  const { colors } = useTheme();
  const ring = ringWidth ?? Math.max(2, Math.round(size * 0.035));
  const outer = useMemo(() => scallopPath(size), [size]);
  const inner = useMemo(() => scallopPath(size, ring), [size, ring]);
  const avatarSize = Math.round(size * 0.8);

  return (
    <View
      style={{ width: size, height: size }}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Path d={outer} fill={ringColor ?? colors.primary} />
        <Path d={inner} fill={fill ?? colors.surface} />
      </Svg>
      <View style={styles.center}>
        <Avatar avatarKey={avatarKey} photoUrl={photoUrl} size={avatarSize} />
      </View>
      {badge ? <View style={styles.badge}>{badge}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', left: 0, right: 0, bottom: -10, alignItems: 'center' },
});
