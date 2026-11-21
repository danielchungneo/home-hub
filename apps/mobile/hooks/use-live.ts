import { useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { QueryRoot } from '@/lib/query-keys';

type LiveTable =
  | 'members'
  | 'tasks'
  | 'task_templates'
  | 'bounties'
  | 'task_completions'
  | 'points_ledger'
  | 'reward_redemptions'
  | 'reward_deals'
  | 'rewards'
  | 'wishlist'
  | 'lists'
  | 'list_items'
  | 'events'
  | 'calendar_sources'
  | 'recipes'
  | 'meal_plan'
  | 'meal_calendars'
  | 'coach_plans'
  | 'activities'
  | 'athlete_profiles';

let channelCount = 0;

/**
 * Invalidate these query roots whenever `table` changes (same pattern as the kiosk's
 * `data/live.ts`). Mount it only on screens showing that data.
 */
export function useLive(table: LiveTable, ...roots: QueryRoot[]) {
  const queryClient = useQueryClient();
  const keys = roots.join(',');

  useEffect(() => {
    let joined = false;
    const refetch = () => {
      for (const key of keys.split(',')) void queryClient.invalidateQueries({ queryKey: [key] });
    };
    const channel = supabase
      .channel(`live:${table}:${++channelCount}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, refetch)
      .subscribe((status) => {
        if (status !== 'SUBSCRIBED') return;
        // A rejoin means the socket dropped (phone slept); catch up on anything missed.
        if (joined) refetch();
        joined = true;
      });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient, table, keys]);
}
