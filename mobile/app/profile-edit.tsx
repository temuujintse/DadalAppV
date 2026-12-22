import { zodResolver } from '@hookform/resolvers/zod';
import * as Haptics from 'expo-haptics';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Camera, Trash2 } from 'lucide-react-native';
import { z } from 'zod';
import { AppText } from '@/components/ui/AppText';
import { AvatarPicker } from '@/components/ui/AvatarPicker';
import { BackHeader } from '@/components/ui/BackHeader';
import { Button } from '@/components/ui/Button';
import { FormError } from '@/components/ui/FormError';
import { PressableScale } from '@/components/ui/PressableScale';
import { Screen } from '@/components/ui/Screen';
import { TextField } from '@/components/ui/TextField';
import { useMe } from '@/features/auth/api';
import { displayNameSchema } from '@/features/auth/schemas';
import { ROLE_LABELS } from '@/features/family/roles';
import { useUpdateProfile } from '@/features/profile/api';
import { ProfilePhoto } from '@/features/profile/components/ProfilePhoto';
import { usePhotoActions } from '@/features/profile/photo-actions';
import { errorMessage } from '@/services/api/errors';
import { makeStyles, radius, spacing, useTheme } from '@/theme';

const PHOTO_SIZE = 120;

const profileSchema = z.object({ displayName: displayNameSchema, avatarKey: z.string() });
type ProfileForm = z.infer<typeof profileSchema>;

/**
 * Profile editing: photo (big avatar + explicit change / delete buttons, owner request
 * 2026-12-22), display name and preset avatar.
 */
export default function ProfileEditScreen() {
  const { colors } = useTheme();
  const styles = useStyles();
  const me = useMe();
  const update = useUpdateProfile();
  const photo = usePhotoActions(Boolean(me.data?.profile.photoUrl));

  const { control, handleSubmit, formState } = useForm<ProfileForm>({
    resolver: zodResolver(profileSchema),
    values: me.data
      ? { displayName: me.data.profile.displayName, avatarKey: me.data.profile.avatarKey }
      : undefined,
  });
  const selectedAvatar = useWatch({ control, name: 'avatarKey' });

  if (!me.data) return null;
  const { profile, family, email } = me.data;
  const hasPhoto = Boolean(profile.photoUrl);

  const onSave = handleSubmit((values) =>
    update.mutate(values, {
      onSuccess: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
    }),
  );

  return (
    <Screen>
      <BackHeader title="Профайл засах" />

      <View style={styles.hero}>
        <ProfilePhoto
          avatarKey={selectedAvatar ?? profile.avatarKey}
          photoUrl={profile.photoUrl}
          size={PHOTO_SIZE}
          ringWidth={4}
          busy={photo.busy}
          onPress={() => photo.choose()}
          accessibilityLabel={hasPhoto ? 'Профайлын зураг солих' : 'Профайлын зураг нэмэх'}
          accessibilityHint="Камер эсвэл зургийн сангаас сонгоно"
        />
        <View style={styles.photoActions}>
          <PressableScale
            onPress={() => photo.choose()}
            disabled={photo.busy}
            accessibilityRole="button"
            accessibilityLabel={hasPhoto ? 'Зураг солих' : 'Зураг нэмэх'}
            accessibilityHint="Камер эсвэл зургийн сангаас сонгоно"
            accessibilityState={{ disabled: photo.busy, busy: photo.uploading }}
            style={[styles.photoButton, styles.photoButtonPrimary, photo.busy && styles.dimmed]}
          >
            <Camera size={18} color={colors.primaryText} />
            <AppText variant="label" color={colors.primaryText}>
              {photo.uploading ? 'Хадгалж байна…' : hasPhoto ? 'Зураг солих' : 'Зураг нэмэх'}
            </AppText>
          </PressableScale>
          {hasPhoto ? (
            <PressableScale
              onPress={photo.confirmRemove}
              disabled={photo.busy}
              accessibilityRole="button"
              accessibilityLabel="Зураг устгах"
              accessibilityHint="Зургийн оронд аватар харагдана"
              accessibilityState={{ disabled: photo.busy, busy: photo.removing }}
              style={[styles.photoButton, styles.photoButtonDanger, photo.busy && styles.dimmed]}
            >
              <Trash2 size={18} color={colors.errorText} />
              <AppText variant="label" color={colors.errorText}>
                {photo.removing ? 'Устгаж байна…' : 'Зураг устгах'}
              </AppText>
            </PressableScale>
          ) : null}
        </View>
        <AppText variant="caption" color={colors.secondary} align="center">
          {email}
          {family ? ` · ${family.name} (${ROLE_LABELS[family.role]})` : ''}
        </AppText>
      </View>

      <FormError message={update.isError ? errorMessage(update.error) : null} />

      <Controller
        control={control}
        name="displayName"
        render={({ field }) => (
          <TextField
            label="Нэр"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={formState.errors.displayName?.message}
            maxLength={50}
          />
        )}
      />

      <View style={styles.section}>
        <AppText variant="label">Аватар</AppText>
        <Controller
          control={control}
          name="avatarKey"
          render={({ field }) => (
            <AvatarPicker kind="user" value={field.value} onChange={field.onChange} />
          )}
        />
      </View>

      <Button
        title="Хадгалах"
        onPress={onSave}
        loading={update.isPending}
        disabled={!formState.isDirty}
      />
    </Screen>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    hero: { alignItems: 'center', gap: spacing.sm },
    photoActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    photoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.xs,
      minHeight: 44,
      paddingHorizontal: spacing.md,
      borderRadius: radius.pill,
    },
    photoButtonPrimary: { backgroundColor: c.primarySoft },
    photoButtonDanger: { backgroundColor: c.errorSoft },
    dimmed: { opacity: 0.55 },
    section: { gap: spacing.sm },
  }),
);
