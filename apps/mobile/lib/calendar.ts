import type { CalendarEvent } from '@hub/shared';
import { hourLabel } from './format';

export const FAMILY_WHO = 'family';

/** "Leave by 9:45am · 12 min drive", or empty when there's no travel time. */
export const leaveBy = (e: CalendarEvent) =>
  e.travelMin ? `Leave by ${hourLabel(e.start - e.travelMin / 60)} · ${e.travelMin} min drive` : '';

export function eventTimeLabel(e: CalendarEvent) {
  if (e.allDay) return 'All day';
  return `${hourLabel(e.start)} – ${hourLabel(e.end)}`;
}
