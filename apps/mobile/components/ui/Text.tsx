import { Text as RNText, type TextProps, type TextStyle } from 'react-native';
import { colors, display, fonts, text } from '@/lib/theme/tokens';

type Weight = 'regular' | 'bold' | 'heavy';
const BODY_FONT: Record<Weight, string> = { regular: fonts.body, bold: fonts.bold, heavy: fonts.heavy };

interface BodyProps extends TextProps {
  size?: keyof typeof text;
  weight?: Weight;
  color?: string;
  align?: TextStyle['textAlign'];
}

/** Manrope body copy. Custom families carry the weight — never set fontWeight. */
export function Body({ size = 'md', weight = 'regular', color = colors.ink, align, style, ...rest }: BodyProps) {
  return (
    <RNText
      {...rest}
      style={[{ fontFamily: BODY_FONT[weight], fontSize: text[size], lineHeight: text[size] * 1.35, color, textAlign: align }, style]}
    />
  );
}

interface DisplayProps extends TextProps {
  size?: keyof typeof display;
  italic?: boolean;
  color?: string;
  align?: TextStyle['textAlign'];
}

/** Newsreader 400 for titles, names, numbers. */
export function Display({ size = 'md', italic, color = colors.ink, align, style, ...rest }: DisplayProps) {
  return (
    <RNText
      {...rest}
      style={[
        {
          fontFamily: italic ? fonts.displayItalic : fonts.display,
          fontSize: display[size],
          lineHeight: display[size] * 1.12,
          color,
          textAlign: align,
        },
        style,
      ]}
    />
  );
}

/** Sentence-case section kicker ("Today", "Bounty board"). Never ALL-CAPS. */
export function Label({ color = colors.ink3, style, ...rest }: TextProps & { color?: string }) {
  return (
    <RNText
      accessibilityRole="header"
      {...rest}
      style={[{ fontFamily: fonts.bold, fontSize: text.sm, letterSpacing: 0.2, color }, style]}
    />
  );
}
