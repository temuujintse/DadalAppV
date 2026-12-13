import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { setAppearancePreference } from '@/store/appearance.store';
import { AppearancePreference, useTheme } from '@/theme';
import { useAppearanceStore } from '@/theme/appearance';

const OPTIONS: { value: AppearancePreference; label: string }[] = [
  { value: 'system', label: 'Систем' },
  { value: 'light', label: 'Цайвар' },
  { value: 'dark', label: 'Бараан' },
];

/** Appearance option: follow the device, or always light / dark. Stored on the device. */
export function AppearanceCard() {
  const { colors } = useTheme();
  const preference = useAppearanceStore((s) => s.preference);
  return (
    <Card>
      <AppText variant="label">Харагдах байдал</AppText>
      <Segmented
        options={OPTIONS}
        value={preference}
        onChange={(v) => void setAppearancePreference(v)}
        accessibilityLabel="Харагдах байдал"
      />
      <AppText variant="caption" color={colors.secondary}>
        «Систем» нь утасны цайвар/бараан тохиргоог дагана.
      </AppText>
    </Card>
  );
}
