import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Square, SquareCheck } from 'lucide-react-native';
import { AppText } from '@/components/ui/AppText';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { TextField } from '@/components/ui/TextField';
import { useIsOnline } from '@/services/offline/connectivity';
import { makeStyles, radius, spacing, useTheme } from '@/theme';
import { DELETE_ACCOUNT_MESSAGES, useDeleteAccount } from '../delete-account';

const DELETED = [
  'Нэр, имэйл, профайлын зураг',
  'Бүх төхөөрөмж дээрх нэвтрэлт, push мэдэгдэл',
  'AI дасгалжуулагчтай хийсэн яриа',
  'Таны хувийн дадлууд (түүхтэй нь «Устгагдсан дадал» болж үлдэнэ)',
  'Биелэлт, шагналын хүсэлтэд бичсэн тэмдэглэл',
  'Pet-ийн нэр (анхны нэр рүүгээ буцна)',
  'Энэ төхөөрөмж дээрх офлайн өгөгдөл, сануулга',
];

/**
 * Profile → "Бүртгэл устгах": explains what is removed, asks for the password and an explicit
 * confirmation. Success signs out (route guards land on welcome) and shows a notice.
 */
export function DeleteAccountSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const online = useIsOnline();
  const remove = useDeleteAccount();
  const [password, setPassword] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const close = () => {
    if (remove.isPending) return;
    setPassword('');
    setConfirmed(false);
    remove.reset();
    onClose();
  };

  const submit = () =>
    remove.mutate(password, {
      // Direction B haptics: destructive actions use `notification.warning`.
      onSuccess: () =>
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning),
      onError: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
    });

  const goToFamily = () => {
    close();
    router.navigate('/family');
  };

  const reason = remove.error?.reason;
  const message = !online ? DELETE_ACCOUNT_MESSAGES.offline : remove.error?.message;

  return (
    <BottomSheet visible={visible} onClose={close} title="Бүртгэл устгах">
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <AppText color={colors.secondary}>
          Бүртгэл устгах үйлдлийг буцаах боломжгүй. Дараах мэдээлэл устгагдана:
        </AppText>
        <View style={styles.list}>
          {DELETED.map((item) => (
            <AppText key={item}>• {item}</AppText>
          ))}
        </View>
        <AppText variant="caption" color={colors.secondary}>
          Та гэр бүлээсээ гарна. Гэр бүлийн дадал, биелэлтийн түүх, XP нэргүйгээр гэр бүлд үлдэнэ.
        </AppText>

        <FormError message={message} />
        {reason === 'ownerMustTransfer' ? (
          <Button title="Гэр бүл рүү очих" variant="secondary" onPress={goToFamily} />
        ) : null}

        <TextField
          label="Нууц үг"
          secure
          value={password}
          onChangeText={setPassword}
          error={reason === 'invalidPassword' ? DELETE_ACCOUNT_MESSAGES.invalidPassword : undefined}
          hint="Баталгаажуулахын тулд нууц үгээ оруулна уу."
          autoComplete="current-password"
          textContentType="password"
          editable={!remove.isPending}
        />

        <Pressable
          onPress={() => setConfirmed((v) => !v)}
          disabled={remove.isPending}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: confirmed, disabled: remove.isPending }}
          accessibilityLabel="Бүртгэл болон өгөгдөл бүрмөсөн устгагдахыг ойлгож байна"
          style={styles.confirm}
        >
          {confirmed ? (
            <SquareCheck size={24} color={colors.error} />
          ) : (
            <Square size={24} color={colors.secondary} />
          )}
          <AppText style={styles.confirmText}>
            Бүртгэл болон өгөгдөл бүрмөсөн устгагдахыг ойлгож байна.
          </AppText>
        </Pressable>

        <Button
          title="Бүртгэлээ бүрмөсөн устгах"
          variant="danger"
          onPress={submit}
          loading={remove.isPending}
          disabled={!online || !confirmed || password.length === 0}
          accessibilityHint="Буцаах боломжгүй"
        />
        <Button title="Болих" variant="ghost" onPress={close} disabled={remove.isPending} />
      </ScrollView>
    </BottomSheet>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    content: { gap: spacing.md },
    list: {
      gap: spacing.xs,
      padding: spacing.md,
      borderRadius: radius.md,
      backgroundColor: c.surface,
    },
    confirm: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 44,
    },
    confirmText: { flex: 1 },
  }),
);
