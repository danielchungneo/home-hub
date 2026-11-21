import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { PinSheet } from '@/components/PinSheet';
import { useAuth } from '@/context/auth-context';
import { useMembers, useVerifyParentPin } from '@/hooks/use-household';
import type { HubMember } from '@/lib/mappers';

type PinRequest = { title: string; detail?: string; onSuccess: () => void };

type MemberContextValue = {
  /** The member this login is linked to (members.user_id). */
  me: HubMember | null;
  /** Active people, for rails and pickers. */
  members: HubMember[];
  /** Who Tasks / Rewards are showing. Defaults to `me`. */
  active: HubMember | null;
  setActiveId: (id: string) => void;
  isParent: boolean;
  /** Run `onSuccess` now for a linked parent; otherwise ask for the household PIN first. */
  requirePin: (req: PinRequest) => void;
  who: (id: string | null | undefined) => HubMember | undefined;
};

const MemberContext = createContext<MemberContextValue | null>(null);

export function MemberProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const membersQ = useMembers();
  const verify = useVerifyParentPin();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [pin, setPin] = useState<PinRequest | null>(null);

  const all = useMemo(() => membersQ.data ?? [], [membersQ.data]);
  const members = useMemo(() => all.filter((m) => m.active), [all]);
  const me = useMemo(() => all.find((m) => m.userId === session?.user.id) ?? null, [all, session?.user.id]);
  const active = members.find((m) => m.id === activeId) ?? me ?? members[0] ?? null;
  const isParent = me?.role === 'parent';

  const requirePin = useCallback(
    (req: PinRequest) => {
      if (isParent) req.onSuccess();
      else setPin(req);
    },
    [isParent],
  );

  const who = useCallback((id: string | null | undefined) => all.find((m) => m.id === id), [all]);

  return (
    <MemberContext.Provider value={{ me, members, active, setActiveId, isParent, requirePin, who }}>
      {children}
      <PinSheet
        visible={Boolean(pin)}
        title={pin?.title ?? ''}
        detail={pin?.detail}
        check={(value) => verify.mutateAsync(value)}
        onClose={() => setPin(null)}
        onSuccess={() => {
          const done = pin?.onSuccess;
          setPin(null);
          done?.();
        }}
      />
    </MemberContext.Provider>
  );
}

export function useMember(): MemberContextValue {
  const ctx = useContext(MemberContext);
  if (!ctx) throw new Error('useMember must be used within a MemberProvider');
  return ctx;
}
