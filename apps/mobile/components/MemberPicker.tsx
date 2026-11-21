import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { PinSheet } from '@/components/PinSheet';
import { Avatar, Body, Display } from '@/components/ui';
import { useAuth } from '@/context/auth-context';
import { useMember } from '@/context/member-context';
import { useClaimMember } from '@/hooks/use-household';
import type { HubMember } from '@/lib/mappers';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';

/** Link this login to a member. Parents confirm with the household PIN (checked server-side by claim_member). */
export function MemberPicker({ onLinked }: { onLinked?: (m: HubMember) => void }) {
  const { session } = useAuth();
  const { members } = useMember();
  const claim = useClaimMember();
  const [parent, setParent] = useState<HubMember | null>(null);

  const pick = (m: HubMember) => {
    if (m.userId === session?.user.id) return;
    if (m.role === 'parent') setParent(m);
    else claim.mutate({ memberId: m.id }, { onSuccess: () => onLinked?.(m) });
  };

  return (
    <View style={{ gap: space[3] }}>
      {members.map((m) => {
        const mine = m.userId === session?.user.id;
        const taken = Boolean(m.userId && !mine);
        const theme = memberTheme(m.color);
        return (
          <Pressable
            key={m.id}
            accessibilityRole="button"
            accessibilityState={{ selected: mine, disabled: taken }}
            accessibilityLabel={`${m.name}, ${m.roleLabel}${taken ? ', already on another phone' : ''}`}
            disabled={taken || claim.isPending}
            onPress={() => pick(m)}
            style={({ pressed }) => [
              styles.card,
              { backgroundColor: theme.tint, opacity: taken ? 0.5 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] },
              mine && { borderColor: theme.deep },
            ]}
          >
            <Avatar initial={m.initial} color={m.color} size={52} />
            <View style={{ flex: 1 }}>
              <Display size="sm">{m.name}</Display>
              <Body size="sm" color={colors.ink2}>
                {mine ? 'This phone' : taken ? 'Already on another phone' : m.roleLabel}
              </Body>
            </View>
            {mine ? (
              <Icon name="tick" size={22} color={theme.deep} stroke={3} />
            ) : m.role === 'parent' && !taken ? (
              <Icon name="lock" size={20} color={theme.deep} />
            ) : null}
          </Pressable>
        );
      })}
      {claim.error && !parent ? (
        <Body size="sm" weight="bold" color={colors.alert}>
          {claim.error.message}
        </Body>
      ) : null}

      <PinSheet
        visible={Boolean(parent)}
        title={`You’re ${parent?.name ?? ''}?`}
        detail="Parents link with the household PIN, same as the wall."
        check={async (pin) => {
          try {
            await claim.mutateAsync({ memberId: parent!.id, pin });
            return true;
          } catch (err) {
            if (err instanceof Error && /PIN/.test(err.message)) return false;
            throw err;
          }
        }}
        onSuccess={() => {
          if (parent) onLinked?.(parent);
          setParent(null);
        }}
        onClose={() => setParent(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 76,
    borderRadius: radii.xl,
    borderWidth: 2,
    borderColor: 'transparent',
    paddingHorizontal: space[4],
    paddingVertical: space[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
});
