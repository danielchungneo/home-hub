import { useQuery } from '@tanstack/react-query';
import type { CalendarEvent } from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { toCalendarEvent, toCalendarSource } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';

export function useCalendarSources() {
  const { data: profile } = useProfile();
  useLive('calendar_sources', 'calendarSources');
  return useQuery({
    queryKey: queryKeys.calendarSources(),
    enabled: Boolean(profile),
    queryFn: async () => (await run(() => supabase.from('calendar_sources').select('*').order('name'))).map(toCalendarSource),
  });
}

/** Events that overlap [rangeStart, rangeEnd). Only enabled calendar sources. */
export function useEvents(rangeStart: Date, rangeEnd: Date) {
  const { data: profile } = useProfile();
  const startIso = rangeStart.toISOString();
  const endIso = rangeEnd.toISOString();
  useLive('events', 'events');
  return useQuery({
    queryKey: queryKeys.events(startIso, endIso),
    enabled: Boolean(profile),
    queryFn: async () => {
      const rows = await run(() =>
        supabase
          .from('events')
          .select('*, calendar_sources!inner(enabled)')
          .eq('calendar_sources.enabled', true)
          .lt('starts_at', endIso)
          .gt('ends_at', startIso)
          .order('starts_at'),
      );
      return rows.map((r) => toCalendarEvent(r, rangeStart, rangeEnd)).filter((e): e is CalendarEvent => Boolean(e));
    },
  });
}
