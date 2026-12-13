import { Ref, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  TextInput,
  TextInputInstance,
  TextInputProps,
  View,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { fontWeights, makeStyles, radius, spacing, useTheme } from '@/theme';
import { AppText } from './AppText';

export interface TextFieldProps extends TextInputProps {
  label: string;
  error?: string;
  hint?: string;
  secure?: boolean;
  ref?: Ref<TextInputInstance>;
}

export function TextField({
  label,
  error,
  hint,
  secure = false,
  style,
  onFocus,
  onBlur,
  ref,
  accessibilityLabel,
  ...rest
}: TextFieldProps) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(secure);

  const borderColor = error ? colors.error : focused ? colors.primary : colors.borderStrong;

  return (
    <View style={styles.container}>
      {label ? (
        <AppText variant="label" color={colors.text}>
          {label}
        </AppText>
      ) : null}
      <View style={[styles.inputWrap, { borderColor }]}>
        <TextInput
          ref={ref}
          {...rest}
          accessibilityLabel={accessibilityLabel || label}
          secureTextEntry={hidden}
          placeholderTextColor={colors.placeholder}
          maxFontSizeMultiplier={1.6}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, style]}
        />
        {secure ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            hitSlop={12}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Нууц үгийг харуулах' : 'Нууц үгийг нуух'}
          >
            {hidden ? (
              <Eye size={20} color={colors.secondary} />
            ) : (
              <EyeOff size={20} color={colors.secondary} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <AppText variant="caption" color={colors.errorText} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.secondary}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles((c) =>
  StyleSheet.create({
    container: { gap: spacing.xs },
    inputWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface,
      borderRadius: radius.md,
      borderWidth: 1.5,
      paddingHorizontal: spacing.md,
      minHeight: 52,
      gap: spacing.xs,
    },
    input: {
      flex: 1,
      fontWeight: fontWeights.semibold,
      fontSize: 16,
      color: c.text,
      paddingVertical: spacing.sm,
    },
  }),
);
