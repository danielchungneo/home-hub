import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { colors, radii, tokenTheme, touch } from '@/lib/theme/tokens';
import { Body } from './Text';

export type ButtonVariant = 'primary' | 'secondary' | 'surface' | 'rail' | 'ghost' | 'member' | 'success';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  /** Fill for `member`; text color for `ghost`. */
  tone?: string;
  icon?: IconName;
  iconRight?: IconName;
  pill?: boolean;
  block?: boolean;
  size?: 'md' | 'lg';
  disabled?: boolean;
  busy?: boolean;
  /** Parent-only: shows the lock so people know a PIN is coming. */
  locked?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
}

function palette(variant: ButtonVariant, tone?: string) {
  switch (variant) {
    case 'primary':
      return { bg: colors.ink, fg: colors.onInk };
    case 'secondary':
      return { bg: colors.surfaceSunken, fg: colors.ink };
    case 'surface':
      return { bg: colors.surface, fg: colors.ink };
    case 'rail':
      return { bg: colors.rail, fg: colors.ink };
    case 'ghost':
      return { bg: 'transparent', fg: tone ?? colors.ink };
    case 'member':
      return { bg: tone ?? colors.ink, fg: colors.onInk };
    case 'success':
      return { bg: tokenTheme('moss').deep, fg: colors.onInk };
  }
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  tone,
  icon,
  iconRight,
  pill,
  block,
  size = 'md',
  disabled,
  busy,
  locked,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { bg, fg } = palette(variant, tone);
  const height = size === 'lg' ? touch.primary : touch.row;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: bg,
          minHeight: height,
          borderRadius: pill ? radii.pill : radii.lg,
          alignSelf: block ? 'stretch' : 'flex-start',
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {locked ? <Icon name="lock" size={18} color={fg} /> : icon ? <Icon name={icon} size={20} color={fg} /> : null}
          <Body weight="heavy" color={fg} numberOfLines={1}>
            {label}
          </Body>
          {iconRight ? <Icon name={iconRight} size={20} color={fg} /> : null}
        </>
      )}
    </Pressable>
  );
}

interface IconButtonProps {
  icon: IconName;
  /** Required: icon-only buttons need a spoken name. */
  label: string;
  onPress?: () => void;
  variant?: ButtonVariant;
  tone?: string;
  size?: number;
  round?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

export function IconButton({ icon, label, onPress, variant = 'rail', tone, size = touch.min, round = true, disabled }: IconButtonProps) {
  const { bg, fg } = palette(variant, tone);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={6}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [
        styles.icon,
        {
          width: size,
          height: size,
          backgroundColor: bg,
          borderRadius: round ? size / 2 : radii.md,
          opacity: disabled ? 0.45 : 1,
          transform: [{ scale: pressed ? 0.94 : 1 }],
        },
      ]}
    >
      <View pointerEvents="none">
        <Icon name={icon} size={Math.round(size * 0.48)} color={fg} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 20,
  },
  icon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
