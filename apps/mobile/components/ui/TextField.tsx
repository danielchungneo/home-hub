import { forwardRef } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';
import { colors, fonts, radii, space, text, touch } from '@/lib/theme/tokens';
import { Body, Label } from './Text';

interface TextFieldProps extends TextInputProps {
  label?: string;
  hint?: string;
  error?: string | null;
}

export const TextField = forwardRef<TextInputInstance, TextFieldProps>(function TextField({ label, hint, error, style, ...rest }, ref) {
  return (
    <View style={styles.wrap}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        ref={ref}
        placeholderTextColor={colors.ink3}
        selectionColor={colors.ink}
        {...rest}
        accessibilityLabel={rest.accessibilityLabel ?? label}
        style={[styles.input, error ? { borderColor: colors.alert } : null, style]}
      />
      {error ? (
        <Body size="sm" color={colors.alert}>
          {error}
        </Body>
      ) : hint ? (
        <Body size="sm" color={colors.ink3}>
          {hint}
        </Body>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  wrap: { gap: space[2] },
  input: {
    minHeight: touch.primary,
    borderRadius: radii.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
    backgroundColor: colors.surfaceSunken,
    paddingHorizontal: space[4],
    fontFamily: fonts.bold,
    fontSize: text.md,
    color: colors.ink,
  },
});
