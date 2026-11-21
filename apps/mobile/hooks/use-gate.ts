import { useAuth } from '@/context/auth-context';
import { useMember } from '@/context/member-context';
import { useMembers, useProfile } from '@/hooks/use-household';
import { supabaseConfigured } from '@/lib/supabase';

export type GatePhase =
  | 'setup' // EXPO_PUBLIC_SUPABASE_* missing
  | 'loading'
  | 'signedOut'
  | 'recovery' // password-reset deep link
  | 'join' // signed in, no household profile yet
  | 'kiosk' // signed in with the wall's device account
  | 'who' // in a household, login not linked to a member
  | 'ready'
  | 'error';

/** Where the app should be, in order: setup → sign in → join → pick who you are → tabs. */
export function useGate(): { phase: GatePhase; error?: Error | null } {
  const { session, isPending, isPasswordRecovery } = useAuth();
  const profileQ = useProfile();
  const membersQ = useMembers();
  const { me } = useMember();

  if (!supabaseConfigured) return { phase: 'setup' };
  if (isPending) return { phase: 'loading' };
  if (!session) return { phase: 'signedOut' };
  if (isPasswordRecovery) return { phase: 'recovery' };
  if (profileQ.isPending) return { phase: 'loading' };
  if (profileQ.error) return { phase: 'error', error: profileQ.error };
  if (!profileQ.data) return { phase: 'join' };
  if (profileQ.data.kind === 'kiosk') return { phase: 'kiosk' };
  if (membersQ.isPending) return { phase: 'loading' };
  if (membersQ.error) return { phase: 'error', error: membersQ.error };
  if (!me) return { phase: 'who' };
  return { phase: 'ready' };
}

export const PHASE_HOME: Record<GatePhase, string | null> = {
  setup: null,
  loading: null,
  error: null,
  signedOut: '/sign-in',
  recovery: '/update-password',
  join: '/join',
  kiosk: '/join',
  who: '/who',
  ready: '/today',
};
