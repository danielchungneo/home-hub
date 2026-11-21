import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { Frequency, Schedule } from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { invalidate, optimistic } from '@/hooks/optimistic';
import { localDate, startOfWeek } from '@/lib/format';
import { toBounty, toLedgerEntry, toTask, toTaskTemplate } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';
import type { TaskTemplate } from '@/lib/types';

function useEnabled() {
  return Boolean(useProfile().data);
}

export function useTaskRows() {
  return useQuery({
    queryKey: queryKeys.tasks(),
    enabled: useEnabled(),
    queryFn: async () =>
      (
        await run(() =>
          supabase.from('tasks').select('*').is('archived_at', null).not('template_id', 'is', null).order('created_at'),
        )
      ).map(toTask),
  });
}

export function useTaskTemplates() {
  return useQuery({
    queryKey: queryKeys.taskTemplates(),
    enabled: useEnabled(),
    queryFn: async () =>
      (await run(() => supabase.from('task_templates').select('*').order('uses', { ascending: false }))).map(toTaskTemplate),
  });
}

export function useBounties() {
  return useQuery({
    queryKey: queryKeys.bounties(),
    enabled: useEnabled(),
    queryFn: async () =>
      (await run(() => supabase.from('bounties').select('*').is('claimed_by', null).order('created_at', { ascending: false }))).map(
        toBounty,
      ),
  });
}

/** Ids of tasks completed for `period` (the day for daily tasks; see docs/TASKS.md). */
export function useCompleted(period: string) {
  return useQuery({
    queryKey: queryKeys.completions(period),
    enabled: useEnabled(),
    queryFn: async () =>
      (await run(() => supabase.from('task_completions').select('task_id').eq('period', period))).map((r) => r.task_id),
  });
}

export function useLedger() {
  return useQuery({
    queryKey: queryKeys.ledger(),
    enabled: useEnabled(),
    queryFn: async () => {
      const now = new Date();
      const rows = await run(() => supabase.from('points_ledger').select('*').order('created_at', { ascending: false }));
      return rows.map((r) => toLedgerEntry(r, now));
    },
  });
}

/** Star balance per member, summed from the ledger (the only source of truth). */
export function useBalances() {
  const ledger = useLedger();
  return useMemo(() => {
    const out: Record<string, number> = {};
    for (const l of ledger.data ?? []) out[l.memberId] = (out[l.memberId] ?? 0) + l.delta;
    return out;
  }, [ledger.data]);
}

export function useToggleTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, done, period, by }: { taskId: string; done: boolean; period: string; by?: string }) =>
      done
        ? run(() =>
            supabase.from('task_completions').insert({ task_id: taskId, period, for_date: period, completed_by: by ?? null }),
          )
        : run(() => supabase.from('task_completions').delete().eq('task_id', taskId).eq('period', period)),
    onMutate: ({ taskId, done, period }) =>
      optimistic<string[]>(queryClient, queryKeys.completions(period), (ids) =>
        done ? [...ids, taskId] : ids.filter((id) => id !== taskId),
      ),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'completions', 'ledger'),
  });
}

/** Race-safe claim: only succeeds if nobody else claimed first, then adds a this-week task. */
export function useClaimBounty() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ bountyId, memberId }: { bountyId: string; memberId: string }) => {
      const claimed = await run(() =>
        supabase
          .from('bounties')
          .update({ claimed_by: memberId, claimed_at: new Date().toISOString() })
          .eq('id', bountyId)
          .is('claimed_by', null)
          .select('*')
          .maybeSingle(),
      );
      if (!claimed) return null;
      const task = await run(() =>
        supabase
          .from('tasks')
          .insert({
            template_id: claimed.template_id,
            member_id: memberId,
            frequency: 'weekly',
            points: claimed.points,
            week_of: claimed.week_of,
            due_day: claimed.due_day ?? 6,
            bounty_id: claimed.id,
          })
          .select('*')
          .single(),
      );
      return toTask(task);
    },
    onMutate: ({ bountyId }) =>
      optimistic<ReturnType<typeof toBounty>[]>(queryClient, queryKeys.bounties(), (list) => list.filter((b) => b.id !== bountyId)),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'tasks', 'bounties'),
  });
}

export type AddTaskInput = {
  templateId?: string;
  newTemplate?: { title: string; icon: string; points: number; frequency: Frequency };
  /** A member id, or 'bounty' for the bounty board. */
  assignee: string;
  frequency: Frequency;
  schedule: Schedule;
  points: number;
};

function scheduleColumns(frequency: Frequency, schedule: Schedule) {
  const none = { days: null as number[] | null, once_on: null as string | null, every_weeks: null as number | null, week_of: null as string | null, due_day: null as number | null };
  if (frequency === 'daily') {
    if (schedule.kind === 'once') return { ...none, once_on: schedule.date };
    return { ...none, days: schedule.kind === 'days' ? schedule.days : [0, 1, 2, 3, 4, 5, 6] };
  }
  if (schedule.kind === 'thisWeek') return { ...none, week_of: localDate(startOfWeek(new Date())), due_day: schedule.dueDay };
  return {
    ...none,
    every_weeks: schedule.kind === 'weekly' ? schedule.every : 1,
    due_day: schedule.kind === 'weekly' ? schedule.dueDay : 6,
  };
}

/** Same write path as the kiosk Add sheet: optional new template, then a task or an open bounty. */
export function useAddTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: AddTaskInput) => {
      let templateId = input.templateId;
      let title = '';
      if (input.newTemplate) {
        const created = await run(() =>
          supabase
            .from('task_templates')
            .insert({
              title: input.newTemplate!.title.slice(0, 32),
              icon: input.newTemplate!.icon,
              points: input.newTemplate!.points,
              frequency: input.newTemplate!.frequency,
              uses: 1,
            })
            .select('id, title')
            .single(),
        );
        templateId = created.id;
        title = created.title;
      } else if (templateId) {
        const existing = await run(() => supabase.from('task_templates').select('title, uses').eq('id', templateId!).maybeSingle());
        if (!existing) throw new Error('Task library entry not found');
        title = existing.title;
        await run(() => supabase.from('task_templates').update({ uses: (existing.uses ?? 0) + 1 }).eq('id', templateId!));
      } else {
        throw new Error('Pick a task from the library or create one');
      }

      if (input.assignee === 'bounty') {
        const dueDay = input.schedule.kind === 'weekly' || input.schedule.kind === 'thisWeek' ? input.schedule.dueDay : 6;
        await run(() =>
          supabase.from('bounties').insert({
            template_id: templateId!,
            points: Math.max(5, input.points),
            due_day: dueDay,
            week_of: localDate(startOfWeek(new Date())),
          }),
        );
        return { title };
      }

      const cols = scheduleColumns(input.frequency, input.schedule);
      await run(() =>
        supabase.from('tasks').insert({
          template_id: templateId!,
          member_id: input.assignee,
          frequency: input.frequency,
          points: input.points,
          ...cols,
        }),
      );
      return { title };
    },
    onSettled: () => invalidate(queryClient, 'tasks', 'taskTemplates', 'bounties'),
  });
}

/** Everything the Tasks screen needs, live. `by` = the linked member, recorded as completed_by. */
export function useTasksScreen(by?: string) {
  const period = localDate();
  const tasksQ = useTaskRows();
  const templatesQ = useTaskTemplates();
  const bountiesQ = useBounties();
  const completedQ = useCompleted(period);
  const balances = useBalances();
  const toggleMut = useToggleTask();
  useLive('tasks', 'tasks');
  useLive('task_templates', 'taskTemplates');
  useLive('bounties', 'bounties');
  useLive('task_completions', 'completions');
  useLive('points_ledger', 'ledger');

  const templates = useMemo(() => templatesQ.data ?? [], [templatesQ.data]);
  const done = useMemo(() => new Set(completedQ.data ?? []), [completedQ.data]);

  const template = useCallback(
    (id: string): TaskTemplate =>
      templates.find((t) => t.id === id) ?? { id, title: 'Task', icon: 'check', points: 0, frequency: 'daily', uses: 0 },
    [templates],
  );

  const toggle = useCallback(
    (taskId: string) => toggleMut.mutate({ taskId, done: !done.has(taskId), period, by }),
    [done, period, toggleMut, by],
  );

  const refresh = useCallback(
    () => Promise.all([tasksQ.refetch(), templatesQ.refetch(), bountiesQ.refetch(), completedQ.refetch()]),
    [tasksQ, templatesQ, bountiesQ, completedQ],
  );

  return {
    tasks: tasksQ.data ?? [],
    templates,
    bounties: bountiesQ.data ?? [],
    done,
    balances,
    template,
    toggle,
    refresh,
    ready: Boolean(tasksQ.data && templatesQ.data && bountiesQ.data && completedQ.data),
    error: tasksQ.error ?? completedQ.error ?? null,
  };
}
