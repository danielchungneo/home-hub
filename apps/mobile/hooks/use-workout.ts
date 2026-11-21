import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import type { Feel } from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { invalidate } from '@/hooks/optimistic';
import { addDays, localDate } from '@/lib/format';
import { toActivity, toAthleteProfile, toCoachPlan } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';

export function useAthleteProfiles() {
  const { data: profile } = useProfile();
  useLive('athlete_profiles', 'athleteProfiles');
  return useQuery({
    queryKey: queryKeys.athleteProfiles(),
    enabled: Boolean(profile),
    queryFn: async () => (await run(() => supabase.from('athlete_profiles').select('*'))).map(toAthleteProfile),
  });
}

export function useCoachPlans(date = localDate()) {
  const { data: profile } = useProfile();
  useLive('coach_plans', 'coachPlans');
  return useQuery({
    queryKey: queryKeys.coachPlans(date),
    enabled: Boolean(profile),
    queryFn: async () => {
      const rows = await run(() => supabase.from('coach_plans').select('*').eq('date', date));
      return rows.map((r) => toCoachPlan(r.member_id, r.date, r.plan, r.direction));
    },
  });
}

export function useRecentActivities(days = 14) {
  const { data: profile } = useProfile();
  const since = localDate(addDays(new Date(), -days));
  useLive('activities', 'activities');
  return useQuery({
    queryKey: queryKeys.activities(since),
    enabled: Boolean(profile),
    queryFn: async () =>
      (await run(() => supabase.from('activities').select('*').gte('date', since).order('date', { ascending: false }))).map(toActivity),
  });
}

export function useCompletePlanPart() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ memberId, part, feel }: { memberId: string; part: 'cardio' | 'strength'; feel?: Feel }) => {
      const row = await run(() =>
        supabase.rpc('complete_plan_part', { p_member: memberId, p_part: part, ...(feel ? { p_feel: feel } : {}) }),
      );
      return toActivity(row);
    },
    onSettled: () => invalidate(queryClient, 'activities', 'ledger', 'coachPlans'),
  });
}

/** Today’s plan + completion state for one member (or all athletes). */
export function useWorkout(memberId?: string) {
  const today = localDate();
  const plans = useCoachPlans(today);
  const activities = useRecentActivities(7);
  const profiles = useAthleteProfiles();
  const complete = useCompletePlanPart();

  const plan = useMemo(() => (plans.data ?? []).find((p) => p.memberId === memberId) ?? null, [plans.data, memberId]);
  const todayActs = useMemo(
    () => (activities.data ?? []).filter((a) => a.date === today && a.memberId === memberId),
    [activities.data, memberId, today],
  );
  const cardioDone = todayActs.some((a) => a.planPart === 'cardio');
  const strengthDone = todayActs.some((a) => a.planPart === 'strength');

  const coachEnabled = useMemo(
    () => (profiles.data ?? []).some((p) => p.memberId === memberId && p.coachEnabled),
    [profiles.data, memberId],
  );

  const remaining = useMemo(() => {
    if (!plan) return [] as Array<'cardio' | 'strength'>;
    const left: Array<'cardio' | 'strength'> = [];
    if (!cardioDone) left.push('cardio');
    if (!strengthDone) left.push('strength');
    return left;
  }, [plan, cardioDone, strengthDone]);

  return {
    ready: Boolean(plans.data && activities.data && profiles.data),
    profiles: profiles.data ?? [],
    plan,
    coachEnabled,
    cardioDone,
    strengthDone,
    /** Plan parts still open today (empty when done or no plan). */
    remaining,
    /** True when today’s plan still has cardio and/or strength left. */
    incomplete: remaining.length > 0,
    complete: (part: 'cardio' | 'strength', feel?: Feel) => {
      if (!memberId) return Promise.reject(new Error('Pick someone first'));
      return complete.mutateAsync({ memberId, part, feel });
    },
    completing: complete.isPending,
    refresh: () => Promise.all([plans.refetch(), activities.refetch(), profiles.refetch()]),
    error: plans.error ?? activities.error ?? null,
  };
}
