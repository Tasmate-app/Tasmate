import { useState, type ReactNode, type Ref } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputInstance,
  type TextInputProps,
} from 'react-native';
import { colors, typography, radius, spacing } from '../theme/tokens';

export function FormField({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {error !== undefined && (
        <Text
          style={styles.error}
          accessibilityRole="alert"
          accessibilityLiveRegion="assertive"
        >
          {error}
        </Text>
      )}
      {hint !== undefined && <Text style={styles.hint}>{hint}</Text>}
    </View>
  );
}

export function GameTextInput({
  style,
  onFocus,
  onBlur,
  multiline,
  invalid = false,
  inputRef,
  ...props
}: TextInputProps & {
  invalid?: boolean;
  inputRef?: Ref<TextInputInstance>;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <TextInput
      ref={inputRef}
      placeholderTextColor={colors.textSubtle}
      multiline={multiline}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        styles.input,
        multiline === true ? styles.inputMultiline : null,
        focused ? styles.inputFocused : null,
        invalid ? styles.inputInvalid : null,
        style,
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  label: {
    color: colors.text,
    fontSize: typography.caption.fontSize,
    fontWeight: '900',
    letterSpacing: 0.2,
  },
  hint: {
    color: colors.textMuted,
    fontSize: typography.caption.fontSize,
    lineHeight: 17,
  },
  error: {
    color: colors.dangerInk,
    fontSize: typography.caption.fontSize,
    fontWeight: '700',
    lineHeight: 17,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontSize: typography.bodySmall.fontSize,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  inputFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surface,
  },
  inputInvalid: {
    borderColor: colors.danger,
  },
  inputMultiline: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
});
