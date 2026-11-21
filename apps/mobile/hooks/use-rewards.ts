import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';
import type { Redemption, RewardDeal } from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { useBalances, useLedger } from '@/hooks/use-tasks';
import { invalidate, optimistic } from '@/hooks/optimistic';
import { localDate } from '@/lib/format';
import { toRedemption, toReward, toRewardDeal } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';
import type { Reward } from '@/lib/types';

export function useRewardsCatalog() {
  return useQuery({
    queryKey: queryKeys.rewards(),
    enabled: Boolean(useProfile().data),
    queryFn: async () =>
      (await run(() => supabase.from('rewards').select('*').eq('active', true).order('sort_order'))).map(toReward),
  });
}

export function usePendingRedemptions() {
  return useQuery({
    queryKey: queryKeys.redemptions(),
    enabled: Boolean(useProfile().data),
    queryFn: async () =>
      (await run(() => supabase.from('reward_redemptions').select('*').eq('status', 'requested').order('requested_at'))).map(
        toRedemption,
      ),
  });
}

function useRewardDeal() {
  return useQuery({
    queryKey: queryKeys.rewardDeal(),
    enabled: Boolean(useProfile().data),
    queryFn: async (): Promise<RewardDeal | null> => {
      const today = localDate();
      const rows = await run(() =>
        supabase
          .from('reward_deals')
          .select('*')
          .lte('starts_on', today)
          .gte('ends_on', today)
          .order('starts_on', { ascending: false })
          .limit(1),
      );
      return rows[0] ? toRewardDeal(rows[0]) : null;
    },
  });
}

function useWishlist() {
  return useQuery({
    queryKey: queryKeys.wishlist(),
    enabled: Boolean(useProfile().data),
    queryFn: async () => {
      const rows = await run(() => supabase.from('wishlist').select('*'));
      const out: Record<string, string | null> = {};
      for (const row of rows) out[row.member_id] = row.reward_id;
      return out;
    },
  });
}

/** Buy: insert a redemption; a database trigger holds the stars in the ledger right away. */
function useRedeem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, rewardId, cost }: { memberId: string; rewardId: string; cost: number }) =>
      run(() => supabase.from('reward_redemptions').insert({ member_id: memberId, reward_id: rewardId, cost })),
    onMutate: ({ memberId, rewardId, cost }) =>
      optimistic<Redemption[]>(queryClient, queryKeys.redemptions(), (list) => [
        ...list,
        { id: `pending-${Date.now()}`, memberId, rewardId, cost },
      ]),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'redemptions', 'ledger'),
  });
}

/** Approve = status only. Decline = status + refund (database trigger). */
function useDecideRedemption() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'approved' | 'denied' }) =>
      run(() => supabase.from('reward_redemptions').update({ status }).eq('id', id)),
    onMutate: ({ id }) =>
      optimistic<Redemption[]>(queryClient, queryKeys.redemptions(), (list) => list.filter((r) => r.id !== id)),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'redemptions', 'ledger'),
  });
}

/** One wishlist goal per person. Tapping the same reward again clears it. */
function useToggleWishlist() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ memberId, rewardId }: { memberId: string; rewardId: string }) => {
      const current = queryClient.getQueryData<Record<string, string | null>>(queryKeys.wishlist()) ?? {};
      if (current[memberId] === rewardId) {
        await run(() => supabase.from('wishlist').delete().eq('member_id', memberId));
        return;
      }
      await run(() => supabase.from('wishlist').upsert({ member_id: memberId, reward_id: rewardId }, { onConflict: 'member_id' }));
    },
    onMutate: ({ memberId, rewardId }) =>
      optimistic<Record<string, string | null>>(queryClient, queryKeys.wishlist(), (w) => ({
        ...w,
        [memberId]: w[memberId] === rewardId ? null : rewardId,
      })),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'wishlist'),
  });
}

/** Star Shop state. Balance is always the sum of the ledger. */
export function useStarShop() {
  const rewardsQ = useRewardsCatalog();
  const ledgerQ = useLedger();
  const pendingQ = usePendingRedemptions();
  const dealQ = useRewardDeal();
  const wishlistQ = useWishlist();
  const balances = useBalances();
  useLive('points_ledger', 'ledger');
  useLive('reward_redemptions', 'redemptions', 'ledger');
  useLive('reward_deals', 'rewardDeal');
  useLive('rewards', 'rewards');
  useLive('wishlist', 'wishlist');

  const redeem = useRedeem();
  const decide = useDecideRedemption();
  const wish = useToggleWishlist();

  const rewards = useMemo(() => rewardsQ.data ?? [], [rewardsQ.data]);
  const ledger = useMemo(() => ledgerQ.data ?? [], [ledgerQ.data]);
  const dealRow = dealQ.data ?? null;

  const price = useCallback((r: Reward) => (dealRow && r.id === dealRow.rewardId ? dealRow.cost : r.cost), [dealRow]);

  const deal = useMemo(() => {
    if (!dealRow) return null;
    const reward = rewards.find((r) => r.id === dealRow.rewardId);
    return reward ? { ...dealRow, reward } : null;
  }, [dealRow, rewards]);

  const earnedThisWeek = useCallback(
    (memberId: string) =>
      ledger.filter((l) => l.memberId === memberId && l.delta > 0 && l.when !== 'Last week').reduce((n, l) => n + l.delta, 0),
    [ledger],
  );

  return {
    ready: Boolean(rewardsQ.data && ledgerQ.data && pendingQ.data),
    error: rewardsQ.error ?? ledgerQ.error ?? null,
    rewards,
    ledger,
    pending: pendingQ.data ?? [],
    wishlist: wishlistQ.data ?? {},
    deal,
    balance: (memberId: string) => balances[memberId] ?? 0,
    earnedThisWeek,
    price,
    buy: (memberId: string, reward: Reward) => redeem.mutateAsync({ memberId, rewardId: reward.id, cost: price(reward) }),
    approve: (id: string) => decide.mutate({ id, status: 'approved' }),
    decline: (id: string) => decide.mutate({ id, status: 'denied' }),
    toggleWish: (memberId: string, rewardId: string) => wish.mutate({ memberId, rewardId }),
    refresh: () => Promise.all([rewardsQ.refetch(), ledgerQ.refetch(), pendingQ.refetch(), dealQ.refetch(), wishlistQ.refetch()]),
  };
}
