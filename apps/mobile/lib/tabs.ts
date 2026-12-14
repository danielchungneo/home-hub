import type { ScreenId, ThemeColorToken } from '@hub/shared';

/** Same section colors as the kiosk (`apps/kiosk/src/lib/tabs.ts`). Not offered in member pickers. */
export const TAB_COLOR: Record<ScreenId, ThemeColorToken> = {
  calendar: 'fjord',
  tasks: 'moss',
  rewards: 'honey',
  workout: 'pine',
  meals: 'clay',
  recipes: 'plum',
  lists: 'ocean',
  jukebox: 'berry',
  games: 'sand',
  gallery: 'honey',
  more: 'sand',
  profiles: 'rose',
  settings: 'slate',
};
