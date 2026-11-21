import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon, type IconName } from '@/components/Icon';
import { colors, memberTheme, radii, space, touch } from '@/lib/theme/tokens';
import { Body, Display } from './Text';

/** White surface, radius 28. */
export function Panel({ children, pad = 'md', style }: { children: ReactNode; pad?: 'none' | 'sm' | 'md'; style?: StyleProp<ViewStyle> }) {
  const padding = pad === 'none' ? 0 : pad === 'sm' ? space[3] : space[5];
  return <View style={[styles.panel, { padding }, style]}>{children}</View>;
}

/** Circle in the member's deep color with a serif initial. */
export function Avatar({ initial, color, size = 36, muted }: { initial: string; color: string; size?: number; muted?: boolean }) {
  const { deep } = memberTheme(color);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: muted ? colors.rail : deep,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Display size="sm" color={muted ? colors.ink3 : colors.onInk} style={{ fontSize: size * 0.5, lineHeight: size * 0.62 }}>
        {initial}
      </Display>
    </View>
  );
}

/** Completion visual. Always inside a larger pressable — the whole row is the target. */
export function CheckMark({ checked, color, size = 40, round }: { checked: boolean; color: string; size?: number; round?: boolean }) {
  const { deep } = memberTheme(color);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: round ? size / 2 : size * 0.3,
        borderWidth: checked ? 0 : 2.5,
        borderColor: colors.borderStrong,
        backgroundColor: checked ? deep : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {checked ? <Icon name="tick" size={size * 0.6} color={colors.onInk} stroke={3} /> : null}
    </View>
  );
}

/** Tinted rounded square holding an illustration icon at 62%. */
export function IconTile({ icon, color, size = 48, tint }: { icon: IconName; color: string; size?: number; tint?: string }) {
  const theme = memberTheme(color);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.28,
        backgroundColor: tint ?? theme.tint,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size * 0.62} color={theme.deep} />
    </View>
  );
}

/** Thin 8px track with a member or ink fill. */
export function Progress({ value, color = colors.ink, height = 8, track = colors.track }: { value: number; color?: string; height?: number; track?: string }) {
  const pct = Math.max(0, Math.min(1, value));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pct * 100) }}
      style={{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }}
    >
      <View style={{ width: `${pct * 100}%`, height, borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

/** Filter pill. Rail fill; ink (or `tone`) when selected. */
export function Chip({
  label,
  selected,
  onPress,
  count,
  tone,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  count?: number;
  tone?: string;
  icon?: IconName;
}) {
  const fill = selected ? (tone ?? colors.ink) : colors.rail;
  const fg = selected ? colors.onInk : colors.ink;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={count != null ? `${label}, ${count}` : label}
      onPress={() => {
        void Haptics.selectionAsync();
        onPress?.();
      }}
      style={({ pressed }) => [styles.chip, { backgroundColor: fill, transform: [{ scale: pressed ? 0.96 : 1 }] }]}
    >
      {icon ? <Icon name={icon} size={18} color={fg} /> : null}
      <Body size="sm" weight="bold" color={fg}>
        {label}
      </Body>
      {count != null ? (
        <Body size="xs" weight="bold" color={selected ? colors.onInk : colors.ink3}>
          {count}
        </Body>
      ) : null}
    </Pressable>
  );
}

/** Stars are money: gold glyph + serif number. */
export function Stars({ value, size = 'sm', color = colors.ink, sign }: { value: number; size?: 'sm' | 'md' | 'lg' | 'xl'; color?: string; sign?: boolean }) {
  const glyph = { sm: 18, md: 22, lg: 28, xl: 36 }[size];
  const text = sign && value > 0 ? `+${value}` : String(value);
  return (
    <View style={styles.stars} accessible accessibilityLabel={`${text} stars`}>
      <Display size={size} color={color}>
        {text}
      </Display>
      <Icon name="star-solid" size={glyph} color={colors.starGold} />
    </View>
  );
}

/** Quiet empty state: icon tile, a line and an optional action. */
export function Empty({ icon, title, detail, color = 'slate', children }: { icon: IconName; title: string; detail?: string; color?: string; children?: ReactNode }) {
  return (
    <View style={styles.empty}>
      <IconTile icon={icon} color={color} size={64} />
      <Display size="sm" align="center">
        {title}
      </Display>
      {detail ? (
        <Body size="sm" color={colors.ink3} align="center">
          {detail}
        </Body>
      ) : null}
      {children}
    </View>
  );
}

/** Pressable row with the iOS-friendly minimum target. */
export function Row({ children, onPress, style, accessibilityLabel }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; accessibilityLabel?: string }) {
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.7 : 1 }, style]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.surface,
    borderRadius: radii['2xl'],
  },
  chip: {
    minHeight: touch.min,
    paddingHorizontal: space[4],
    borderRadius: radii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  empty: {
    alignItems: 'center',
    gap: space[3],
    paddingVertical: space[8],
    paddingHorizontal: space[6],
  },
  row: {
    minHeight: touch.row,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
  },
});
