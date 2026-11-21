import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ListItem, MemberColor } from '@hub/shared';
import { useLive } from '@/hooks/use-live';
import { useProfile } from '@/hooks/use-household';
import { invalidate, optimistic } from '@/hooks/optimistic';
import { toList } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';
import type { ShoppingList } from '@/lib/types';

const KEY = queryKeys.lists();

const patchItems = (listId: string, fn: (items: ListItem[]) => ListItem[]) => (lists: ShoppingList[]) =>
  lists.map((l) => (l.id === listId ? { ...l, items: fn(l.items) } : l));

/** All lists with their items, live with the kiosk. */
export function useLists() {
  const { data: profile } = useProfile();
  useLive('list_items', 'lists');
  useLive('lists', 'lists');
  return useQuery({
    queryKey: KEY,
    enabled: Boolean(profile),
    queryFn: async () =>
      (
        await run(() =>
          supabase
            .from('lists')
            .select('*, list_items(*)')
            .order('sort_order')
            .order('sort_order', { referencedTable: 'list_items' }),
        )
      ).map(toList),
  });
}

export function useAddListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ listId, text, category, qty }: { listId: string; text: string; category: string; qty?: string }) =>
      run(() => supabase.from('list_items').insert({ list_id: listId, text, category, quantity: qty ?? null })),
    onMutate: ({ listId, text, category, qty }) =>
      optimistic<ShoppingList[]>(
        queryClient,
        KEY,
        patchItems(listId, (items) => [...items, { id: `pending-${Date.now()}`, text, category, qty, checked: false }]),
      ),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

export function useToggleListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, checked }: { listId: string; id: string; checked: boolean }) =>
      run(() => supabase.from('list_items').update({ checked_at: checked ? new Date().toISOString() : null }).eq('id', id)),
    onMutate: ({ listId, id, checked }) =>
      optimistic<ShoppingList[]>(queryClient, KEY, patchItems(listId, (items) => items.map((i) => (i.id === id ? { ...i, checked } : i)))),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

export function useDeleteListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id }: { listId: string; id: string }) => run(() => supabase.from('list_items').delete().eq('id', id)),
    onMutate: ({ listId, id }) =>
      optimistic<ShoppingList[]>(queryClient, KEY, patchItems(listId, (items) => items.filter((i) => i.id !== id))),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

export function useClearChecked() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (listId: string) =>
      run(() => supabase.from('list_items').delete().eq('list_id', listId).not('checked_at', 'is', null)),
    onMutate: (listId) => optimistic<ShoppingList[]>(queryClient, KEY, patchItems(listId, (items) => items.filter((i) => !i.checked))),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

export function useCreateList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ name, icon, color }: { name: string; icon: string; color: MemberColor }) => {
      const existing = queryClient.getQueryData<ShoppingList[]>(KEY) ?? [];
      const row = await run(() =>
        supabase.from('lists').insert({ name, icon, color, sort_order: existing.length + 1 }).select('id').single(),
      );
      return row.id;
    },
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

export function useDeleteList() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (listId: string) => run(() => supabase.from('lists').delete().eq('id', listId)),
    onMutate: (listId) => optimistic<ShoppingList[]>(queryClient, KEY, (lists) => lists.filter((l) => l.id !== listId)),
    onError: (_err, _vars, rollback) => rollback?.(),
    onSettled: () => invalidate(queryClient, 'lists'),
  });
}

/** Reuse a live share token or mint one; the list-shop page reads it (same as the kiosk QR). */
export function useListShareToken() {
  return useMutation({
    mutationFn: async (listId: string) => {
      const existing = await run(() =>
        supabase
          .from('list_share_tokens')
          .select('token')
          .eq('list_id', listId)
          .is('revoked_at', null)
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
      );
      if (existing?.token) return existing.token;
      const created = await run(() => supabase.from('list_share_tokens').insert({ list_id: listId }).select('token').single());
      return created.token;
    },
  });
}
