// Plaster & Paper tokens for React Native. Values must match
// apps/kiosk/src/styles/tokens.css — see docs/DESIGN_SYSTEM.md before changing anything.
import { resolveThemeColor, THEME_COLOR_HEX, type ThemeColorToken } from '@hub/shared';

export const colors = {
  bg: '#E5E3DE',
  rail: '#D8D5CE',
  surface: '#F7F6F3',
  surfaceSunken: '#ECEAE5',
  surfaceMuted: '#F0EEEA',

  border: '#E0DDD7',
  borderStrong: '#C4C0B8',
  divider: '#E8E5DF',
  track: '#CDC9C1',

  ink: '#25231F',
  ink2: '#48443E',
  ink3: '#5C5750',
  onInk: '#F7F6F3',
  inkSoft: '#847E75',

  alert: '#B4533A',
  star: '#F4D58D',
  starGold: '#E0B24F',
  scrim: 'rgba(37, 35, 31, 0.62)',

  wall: '#E9E0D2',
  ledge: '#B98E5E',
  paper: '#FFFDF6',
  brassInk: '#5A4128',
  noteBreakfast: '#F6E6BE',
} as const;

export const fonts = {
  display: 'Newsreader_400Regular',
  displayItalic: 'Newsreader_400Regular_Italic',
  body: 'Manrope_500Medium',
  bold: 'Manrope_700Bold',
  heavy: 'Manrope_800ExtraBold',
} as const;

/** Manrope sizes. Phone keeps the kiosk's 13px floor. */
export const text = { xs: 13, sm: 15, md: 17, lg: 20, xl: 22 } as const;

/** Newsreader sizes, scaled down from the 1080p wall. */
export const display = { sm: 24, md: 30, lg: 38, xl: 48, hero: 64 } as const;

export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 7: 28, 8: 32, 10: 40, 12: 48 } as const;

export const radii = {
  paper: 6,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  '2xl': 28,
  '3xl': 36,
  pill: 999,
} as const;

/** Touch targets: 44pt is the iOS floor; primary actions sit at 52–56. */
export const touch = { min: 44, row: 52, primary: 56 } as const;

export const shadow = {
  card: {
    shadowColor: colors.ink,
    shadowOpacity: 0.14,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
} as const;

export type MemberTheme = { deep: string; tint: string };

/** `--member` / `--member-tint` for a preset token, custom hex, or system slate. */
export function memberTheme(color: string | null | undefined): MemberTheme {
  const { deep, tint } = resolveThemeColor(color);
  return { deep, tint };
}

export const tokenTheme = (token: ThemeColorToken): MemberTheme => THEME_COLOR_HEX[token];
