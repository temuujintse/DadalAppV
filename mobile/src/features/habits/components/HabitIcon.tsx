import { StyleSheet, View } from 'react-native';
import { radius, useTheme } from '@/theme';
import { HABIT_ICONS } from '../icons';

/** Habit icon (`ink`) on the habit colour's `tint` (stored hex → display colours). */
export function HabitIcon({
  icon,
  color,
  size = 44,
}: {
  icon: string;
  color: string;
  size?: number;
}) {
  const { habit } = useTheme();
  const h = habit(color);
  const Icon = HABIT_ICONS[icon] ?? HABIT_ICONS.sparkles;
  return (
    <View
      style={[styles.box, { width: size, height: size, backgroundColor: h.tint }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <Icon size={size * 0.5} color={h.ink} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
});
