import { useId, useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

/**
 * Vertical gradient that fills its parent (absolutely positioned, behind content).
 * SVG instead of expo-linear-gradient (not a dependency). The SVG is sized from the measured
 * layout: percentage sizes do not follow a parent with negative margins.
 */
export function GradientFill({
  from,
  to,
  style,
  radius = 0,
}: {
  from: string;
  to: string;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}) {
  const id = `g${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  return (
    <View
      style={[StyleSheet.absoluteFill, style]}
      pointerEvents="none"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
    >
      {size ? (
        <Svg width={size.w} height={size.h}>
          <Defs>
            <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={from} stopOpacity={1} />
              <Stop offset="1" stopColor={to} stopOpacity={1} />
            </LinearGradient>
          </Defs>
          <Rect width={size.w} height={size.h} rx={radius} ry={radius} fill={`url(#${id})`} />
        </Svg>
      ) : null}
    </View>
  );
}
