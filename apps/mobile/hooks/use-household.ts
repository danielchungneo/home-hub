import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/auth-context';
import { toMember } from '@/lib/mappers';
import { queryKeys } from '@/lib/query-keys';
import { run, supabase } from '@/lib/supabase';

/** The signed-in user's household profile, or null when they haven't joined one yet. */
export function useProfile() {
  const { session } = useAuth();
  const userId = session?.user.id;
  return useQuery({
    queryKey: queryKeys.profile(userId),
    enabled: Boolean(userId),
    queryFn: async () => {
      const row = await run(() =>
        supabase.from('profiles').select('household_id, kind').eq('id', userId!).maybeSingle(),
      );
      return row ? { householdId: row.household_id, kind: row.kind } : null;
    },
  });
}

/** Everyone in the household, sorted like the kiosk. Includes inactive people (filter at use). */
export function useMembers() {
  const { data: profile } = useProfile();
  return useQuery({
    queryKey: queryKeys.members(),
    enabled: Boolean(profile),
    queryFn: async () => (await run(() => supabase.from('members').select('*').order('sort_order'))).map(toMember),
  });
}

export function useHousehold() {
  const { data: profile } = useProfile();
  return useQuery({
    queryKey: queryKeys.household(),
    enabled: Boolean(profile),
    queryFn: async () => {
      const row = await run(() => supabase.from('households').select('id, name, invite_code').limit(1).maybeSingle());
      if (!row) throw new Error('No household');
      return row;
    },
  });
}

export function useJoinHousehold() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (code: string) => run(() => supabase.rpc('join_household', { p_code: code })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['profile'] }),
  });
}

export function useClaimMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ memberId, pin }: { memberId: string; pin?: string }) =>
      run(() => supabase.rpc('claim_member', { p_member: memberId, p_pin: pin })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.members() }),
  });
}

export function useVerifyParentPin() {
  return useMutation({
    mutationFn: async (pin: string) => Boolean(await run(() => supabase.rpc('verify_parent_pin', { pin }))),
  });
}
