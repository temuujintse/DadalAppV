import { useState } from 'react';
import { Alert } from 'react-native';
import { ShieldCheck, Trash2 } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { BackHeader } from '@/components/ui/BackHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EntryRow } from '@/components/ui/EntryRow';
import { Screen } from '@/components/ui/Screen';
import { openPrivacyPolicy } from '@/config/links';
import { AIPreferenceCard } from '@/features/ai/components/AIPreferenceCard';
import { useLogout, useMe } from '@/features/auth/api';
import { NotificationsCard } from '@/features/notifications/components/NotificationsCard';
import { useUpdateProfile } from '@/features/profile/api';
import { AppearanceCard } from '@/features/profile/components/AppearanceCard';
import { DeleteAccountSheet } from '@/features/profile/components/DeleteAccountSheet';
import { MotionCard } from '@/features/profile/components/MotionCard';
import { SyncCard } from '@/features/sync/components/SyncCard';
import { selectPendingCount, useOutboxStore } from '@/services/offline/outbox';
import { useTheme } from '@/theme';
import { deviceTimeZone } from '@/utils/device';

/** Settings (moved from the Profile tab): time zone, device preferences, privacy, account. */
export default function SettingsScreen() {
  const { colors } = useTheme();
  const me = useMe();
  const update = useUpdateProfile();
  const logout = useLogout();
  const pendingSync = useOutboxStore(selectPendingCount);
  const [deleteOpen, setDeleteOpen] = useState(false);

  if (!me.data) return null;
  const { profile } = me.data;
  const deviceTz = deviceTimeZone();

  const confirmLogout = () =>
    Alert.alert(
      'Гарах уу?',
      pendingSync
        ? `Синк хийгдээгүй ${pendingSync} үйлдэл байна. Төхөөрөмж дээр хадгалагдаж, дахин нэвтрэхэд синк хийгдэнэ.`
        : 'Энэ төхөөрөмж дээрх нэвтрэлт хаагдана.',
      [
        { text: 'Болих', style: 'cancel' },
        { text: 'Гарах', style: 'destructive', onPress: () => logout.mutate() },
      ],
    );

  return (
    <Screen>
      <BackHeader title="Тохиргоо" />

      <Card>
        <AppText variant="label">Цагийн бүс</AppText>
        <AppText color={colors.secondary}>
          {profile.timezone}. Дадлын өдөр, streak энэ бүсийн огноогоор тооцогдоно.
        </AppText>
        {deviceTz !== profile.timezone ? (
          <Button
            title={`Төхөөрөмжийн бүсээр солих (${deviceTz})`}
            variant="secondary"
            loading={update.isPending && update.variables?.timezone === deviceTz}
            onPress={() => update.mutate({ timezone: deviceTz })}
          />
        ) : null}
      </Card>

      <NotificationsCard />

      <AIPreferenceCard />

      <AppearanceCard />

      <MotionCard />

      <SyncCard />

      <EntryRow
        icon={<ShieldCheck size={22} color={colors.rewardIcon} />}
        title="Нууцлалын бодлого"
        subtitle="Хөтөч дээр нээгдэнэ"
        onPress={() => void openPrivacyPolicy()}
      />

      <Button title="Гарах" variant="danger" loading={logout.isPending} onPress={confirmLogout} />

      <Button
        title="Бүртгэл устгах"
        variant="danger"
        icon={<Trash2 size={18} color={colors.errorText} />}
        accessibilityHint="Бүртгэл устгах цонх нээнэ"
        onPress={() => setDeleteOpen(true)}
      />

      <DeleteAccountSheet visible={deleteOpen} onClose={() => setDeleteOpen(false)} />
    </Screen>
  );
}
