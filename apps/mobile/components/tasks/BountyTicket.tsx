import { StyleSheet, View } from 'react-native';
import type { Bounty } from '@hub/shared';
import { Body, Button, IconTile, Stars } from '@/components/ui';
import type { HubMember } from '@/lib/mappers';
import { bountyDue } from '@/lib/tasks';
import { colors, memberTheme, radii, shadow, space } from '@/lib/theme/tokens';
import type { TaskTemplate } from '@/lib/types';

interface BountyTicketProps {
  bounty: Bounty;
  template: TaskTemplate;
  claimer: HubMember | null;
  tilt: number;
  busy?: boolean;
  onClaim: () => void;
}

/** A pinned paper ticket on the bounty board. */
export function BountyTicket({ bounty, template, claimer, tilt, busy, onClaim }: BountyTicketProps) {
  const pin = memberTheme(claimer?.color ?? 'slate').deep;
  return (
    <View style={[styles.ticket, { transform: [{ rotate: `${tilt}deg` }] }]}>
      <View style={[styles.pin, { backgroundColor: pin }]} />
      <View style={styles.top}>
        <IconTile icon={template.icon} color="slate" size={44} />
        <View style={{ flex: 1 }}>
          <Body weight="heavy" numberOfLines={2}>
            {template.title}
          </Body>
          <Body size="sm" color={colors.ink3}>
            {bountyDue(bounty.dueDay, new Date().getDay())}
          </Body>
        </View>
        <Stars value={bounty.points} size="md" color={colors.brassInk} />
      </View>
      {claimer ? (
        <Button
          label={`Claim for ${claimer.name}`}
          variant="member"
          tone={memberTheme(claimer.color).deep}
          block
          busy={busy}
          onPress={onClaim}
        />
      ) : (
        <Body size="sm" color={colors.ink3}>
          Pick a person above to claim it.
        </Body>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    backgroundColor: colors.paper,
    borderRadius: radii.paper,
    padding: space[4],
    paddingTop: space[5],
    gap: space[3],
    ...shadow.card,
  },
  pin: {
    position: 'absolute',
    top: 8,
    left: '50%',
    marginLeft: -5,
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  top: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
});
