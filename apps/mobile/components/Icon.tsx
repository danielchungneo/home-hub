import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '@/lib/theme/tokens';

/*
 * The kiosk's inline-SVG icon set (apps/kiosk/src/components/Icon.tsx), drawn with
 * react-native-svg. Stroke drawings in currentColor; pass `color`.
 *  - "illustration" icons on a 48×48 grid: tasks, rewards, lists, tabs.
 *  - "ui" icons on a 24×24 grid: chevrons, plus, lock and other controls.
 * Add new icons to the matching family, in the same stroke style.
 */

const ILLUSTRATION = {
  mug: <><Path d="M10 18h22v14a8 8 0 0 1-8 8h-6a8 8 0 0 1-8-8z" /><Path d="M32 22h3a5 5 0 0 1 0 10h-3" /><Path d="M16 7c-2 3 2 4 0 7M22 7c-2 3 2 4 0 7M28 7c-2 3 2 4 0 7" /></>,
  dumbbell: <><Path d="M5 20v8M43 20v8M16 24h16" /><Rect x="9" y="14" width="7" height="20" rx="2" /><Rect x="32" y="14" width="7" height="20" rx="2" /></>,
  bed: <><Path d="M6 38V12M6 30h36v8M42 30v-6a4 4 0 0 0-4-4H21v10" /><Rect x="9" y="21" width="9" height="6" rx="3" /></>,
  mail: <><Rect x="6" y="12" width="36" height="24" rx="4" /><Path d="M7 14l17 13 17-13" /></>,
  pot: <><Path d="M8 21h32M10 21v11a6 6 0 0 0 6 6h16a6 6 0 0 0 6-6V21M4 23h4M40 23h4M17 21a7 5 0 0 1 14 0M22 15h4" /><Path d="M17 6c-1 2 1 3 0 5M31 6c-1 2 1 3 0 5" /></>,
  dish: <><Circle cx="22" cy="26" r="15" /><Circle cx="22" cy="26" r="8" /><Path d="M40 6v7M36.5 9.5h7" /></>,
  key: <><Circle cx="15" cy="24" r="7" /><Path d="M22 24h20M36 24v6M41 24v5" /></>,
  trash: <Path d="M9 14h30M18 14v-4h12v4M12 14l2 25a3 3 0 0 0 3 3h14a3 3 0 0 0 3-3l2-25M21 21v14M27 21v14" />,
  leaf: <><Path d="M9 39C9 21 21 9 40 9c0 19-11 30-27 30z" /><Path d="M9 39l17-17" /></>,
  car: <><Path d="M6 34v-4a4 4 0 0 1 4-4h28a4 4 0 0 1 4 4v4a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" /><Path d="M11 26l4-8a3 3 0 0 1 3-2h12a3 3 0 0 1 3 2l4 8" /><Circle cx="14" cy="37" r="3.5" fill={colors.surface} /><Circle cx="34" cy="37" r="3.5" fill={colors.surface} /></>,
  plant: <><Path d="M14 30h20l-2 12H16z" /><Path d="M24 30V17" /><Path d="M24 23c-6 0-10-4-10-10 6 0 10 4 10 10zM24 18c0-6 4-10 10-10 0 6-4 10-10 10z" /></>,
  bag: <><Rect x="8" y="16" width="32" height="25" rx="6" /><Path d="M18 16v-3a6 6 0 0 1 12 0v3M8 27h32M21 27v5h6v-5" /></>,
  cart: <><Path d="M4 8h6l5 22h22l4-15H12" /><Circle cx="18" cy="38" r="3" /><Circle cx="34" cy="38" r="3" /></>,
  shirt: <Path d="M17 8l-9 5-4 9 6 3v17h28V25l6-3-4-9-9-5c0 4-3 6-7 6s-7-2-7-6z" />,
  sparkle: <><Path d="M22 6c1 9 4 12 13 13-9 1-12 4-13 13-1-9-4-12-13-13 9-1 12-4 13-13z" /><Path d="M37 31c.5 3 1.5 4 4.5 4.5-3 .5-4 1.5-4.5 4.5-.5-3-1.5-4-4.5-4.5 3-.5 4-1.5 4.5-4.5z" /></>,
  droplet: <><Path d="M24 6c8 10 13 17 13 23a13 13 0 0 1-26 0c0-6 5-13 13-23z" /><Path d="M18 30a6 6 0 0 0 6 6" /></>,
  glass: <><Path d="M9 8h30c0 9.4-6.7 16-15 16S9 17.4 9 8z" /><Path d="M11.5 14h25M24 24v15M15 41h18" /></>,
  bottle: <><Path d="M21 13v-3a3 3 0 0 1 6 0v3" /><Rect x="17" y="13" width="14" height="5" rx="1.5" /><Path d="M18 18h12v20a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4zM18 26h4M18 32h4" /></>,
  sun: <><Circle cx="24" cy="24" r="8" /><Path d="M24 4v5M24 39v5M4 24h5M39 24h5M10 10l3.5 3.5M34.5 34.5L38 38M38 10l-3.5 3.5M13.5 34.5L10 38" /></>,
  sunrise: <Path d="M6 36h36M13 36a11 11 0 0 1 22 0M24 12v6M11 21l3.5 3M37 21l-3.5 3M17 42h14" />,
  moon: <><Path d="M36 31A15 15 0 1 1 19 9a12 12 0 0 0 17 22z" /><Path d="M37 7v6M34 10h6" /></>,
  stroller: <><Path d="M10 22a14 14 0 0 1 14-14v14z" /><Path d="M7 22h31a12 12 0 0 1-12 12h-7A12 12 0 0 1 7 22zM38 22l3-8h4M19 34l-4 4M27 34l4 4" /><Circle cx="14" cy="40" r="3" /><Circle cx="33" cy="40" r="3" /></>,
  bath: <><Path d="M6 24h36v4a10 10 0 0 1-10 10H16A10 10 0 0 1 6 28zM12 24V12a4 4 0 0 1 8 0M14 38l-2 4M34 38l2 4" /><Circle cx="27" cy="16" r="2.5" /><Circle cx="34" cy="11" r="3" /><Circle cx="35" cy="19" r="2" /></>,
  book: <Path d="M24 12c-4-3-10-4-18-3v26c8-1 14 0 18 3 4-3 10-4 18-3V9c-8-1-14 0-18 3zM24 12v26" />,
  sofa: <><Path d="M8 22v-6a4 4 0 0 1 4-4h24a4 4 0 0 1 4 4v6" /><Path d="M4 26a4 4 0 0 1 8 0v4h24v-4a4 4 0 0 1 8 0v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 36v4M38 36v4" /></>,
  people: <><Circle cx="17" cy="14" r="6" /><Path d="M5 38c0-7 5-12 12-12s12 5 12 12" /><Circle cx="34" cy="15" r="5" /><Path d="M27 38c1.2-5.5 5-10 11-10 3.5 0 6.5 1.5 8.5 4" /></>,
  broom: <><Path d="M36 5L23 25" /><Path d="M17 23l11 7-4 12c-7 0-13-4-16-9z" /><Path d="M14 35l6 3M19 41l3-6" /></>,
  calendar: <><Rect x="6" y="9" width="36" height="33" rx="5" /><Path d="M6 19h36M15 5v8M33 5v8" /><Path d="M16 28h.01M24 28h.01M32 28h.01M16 35h.01M24 35h.01" strokeWidth={3.4} /></>,
  check: <><Rect x="6" y="6" width="36" height="36" rx="10" /><Path d="M15 24l6 6 12-13" /></>,
  star: <Path d="M24 5l5.6 11.6 12.6 1.8-9.1 8.9 2.2 12.6L24 34l-11.3 5.9 2.2-12.6-9.1-8.9 12.6-1.8z" />,
  utensils: <Path d="M14 5v12a5 5 0 0 0 10 0V5M19 5v38M34 43V5c-5 3-7 9-7 15v6h7" />,
  photo: <><Rect x="5" y="9" width="38" height="30" rx="5" /><Circle cx="16" cy="19" r="4" /><Path d="M5 34l11-10 9 8 6-5 12 10" /></>,
  list: <><Path d="M18 12h24M18 24h24M18 36h24" /><Circle cx="8" cy="12" r="2.5" /><Circle cx="8" cy="24" r="2.5" /><Circle cx="8" cy="36" r="2.5" /></>,
  music: <><Path d="M18 36V10l24-5v26" /><Circle cx="12" cy="36" r="6" /><Circle cx="36" cy="31" r="6" /><Path d="M18 17l24-5" /></>,
  shoe: <><Path d="M5 34V22a3 3 0 0 1 3-3h6l4 5h5l3-4h4c4 0 6 3 7 6l2 4h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2z" /><Path d="M5 30h38M20 24l2 3M25 23l2 3" /></>,
  bike: <><Circle cx="11" cy="31" r="7" /><Circle cx="37" cy="31" r="7" /><Path d="M11 31l8-14h11l7 14M19 17l6 14h-3M27 11h5l-2 6M16 13h6" /></>,
  stopwatch: <><Circle cx="24" cy="27" r="15" /><Path d="M24 27v-8M20 6h8M24 6v6M37 13l3-3" /></>,
  gear: <><Circle cx="24" cy="24" r="6" /><Path d="M24 4v6M24 38v6M4 24h6M38 24h6M9.9 9.9l4.2 4.2M33.9 33.9l4.2 4.2M38.1 9.9l-4.2 4.2M14.1 33.9l-4.2 4.2" /><Circle cx="24" cy="24" r="13" /></>,
  /** The Home Hub mark: house + three family dots (Today tab). */
  house: <><Path d="M5 21L24 6l19 15M10 17v24h28V17" /><Circle cx="18" cy="32" r="1.6" /><Circle cx="24" cy="32" r="1.6" /><Circle cx="30" cy="32" r="1.6" /></>,
} satisfies Record<string, ReactNode>;

const UI = {
  'chevron-left': <Path d="M15 5l-7 7 7 7" />,
  'chevron-right': <Path d="M9 5l7 7-7 7" />,
  'chevron-down': <Path d="M5 9l7 7 7-7" />,
  plus: <Path d="M12 5v14M5 12h14" />,
  minus: <Path d="M5 12h14" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  tick: <Path d="M5 12.5l4.5 4.5L19 7.5" />,
  search: <><Circle cx="11" cy="11" r="7" /><Path d="M20 20l-4-4" /></>,
  lock: <><Rect x="5" y="11" width="14" height="10" rx="2" /><Path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  pencil: <Path d="M4 20h4L19 9l-4-4L4 16z" />,
  'star-solid': <Path d="M12 3l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L2.9 9.7l6.3-.9z" fill="currentColor" />,
  'star-outline': <Path d="M12 3l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.4l-5.6 3 1.1-6.3L2.9 9.7l6.3-.9z" />,
  backspace: <><Path d="M9 5h11a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H9l-6-7z" /><Path d="M12 9l6 6M18 9l-6 6" /></>,
  heart: <Path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.2 5.2 3 1.8-1.8 3.2-3 5.2-3 3.4 0 5.2 3.4 3.8 6.4-2 4.2-9 8.6-9 8.6z" />,
  'heart-solid': <Path d="M12 20s-7-4.4-9-8.6C1.6 8.4 3.4 5 6.8 5c2 0 3.4 1.2 5.2 3 1.8-1.8 3.2-3 5.2-3 3.4 0 5.2 3.4 3.8 6.4-2 4.2-9 8.6-9 8.6z" fill="currentColor" />,
  refresh: <Path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5" />,
  'arrow-right': <Path d="M5 12h14M13 6l6 6-6 6" />,
  share: <><Path d="M12 15V4M8 8l4-4 4 4" /><Path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" /></>,
  more: <Path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth={3.4} />,
  logout: <><Path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3" /><Path d="M10 8l-4 4 4 4M6 12h10" /></>,
  /** Front camera orientation controls on verify session HUD. */
  'phone-portrait': <><Rect x="7" y="3" width="10" height="18" rx="2" /><Path d="M12 18v1.5" /></>,
  'phone-landscape': <><Rect x="3" y="7" width="18" height="10" rx="2" /><Path d="M9 17v1.5" /></>,
  gauge: <><Circle cx="12" cy="13" r="8" /><Path d="M12 9v4l3 2M16 4l1-2M8 4L7 2" /></>,
} satisfies Record<string, ReactNode>;

export type IllustrationName = keyof typeof ILLUSTRATION;
export type UiIconName = keyof typeof UI;
export type IconName = IllustrationName | UiIconName;

interface IconProps {
  name: IconName;
  size?: number;
  color?: string;
  /** Stroke width in the icon's own grid units. */
  stroke?: number;
}

export function Icon({ name, size = 24, color = colors.ink, stroke }: IconProps) {
  const isUi = name in UI;
  const body = isUi ? UI[name as UiIconName] : ILLUSTRATION[name as IllustrationName];
  const vb = isUi ? 24 : 48;
  return (
    <Svg
      width={size}
      height={size}
      viewBox={`0 0 ${vb} ${vb}`}
      fill="none"
      color={color}
      stroke="currentColor"
      strokeWidth={stroke ?? 2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      accessible={false}
    >
      {body ?? null}
    </Svg>
  );
}
