import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Frequency } from '@hub/shared';
import { PersonRail } from '@/components/PersonRail';
import { AddTaskSheet } from '@/components/tasks/AddTaskSheet';
import { BountyTicket } from '@/components/tasks/BountyTicket';
import { TaskCard } from '@/components/tasks/TaskCard';
import { Avatar, Body, Display, Empty, IconButton, Label, Panel, Progress, Screen, Stars, useLayout, useToast } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useClaimBounty, useTasksScreen } from '@/hooks/use-tasks';
import { greeting, longDate } from '@/lib/format';
import { HOME_ID, type HubMember } from '@/lib/mappers';
import { isActive } from '@/lib/tasks';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';

const HOME: HubMember = {
  id: HOME_ID,
  name: 'Home',
  initial: 'H',
  role: 'child',
  roleLabel: 'Shared',
  color: 'slate',
  avatar: 'pebble',
  earnsPoints: false,
  active: true,
  userId: null,
};

export default function TasksScreen() {
  const { me, members, active, setActiveId } = useMember();
  const state = useTasksScreen(me?.id);
  const claim = useClaimBounty();
  const toast = useToast();
  const { wide } = useLayout();
  const [personId, setPersonId] = useState<string | null>(null);
  const [adding, setAdding] = useState<Frequency | null>(null);

  const person = personId === HOME_ID ? HOME : (members.find((m) => m.id === personId) ?? active ?? HOME);
  const rail = useMemo(() => [...members, HOME], [members]);
  const now = new Date();

  const mine = state.tasks.filter((t) => t.memberId === person.id && isActive(t, now));
  const daily = mine.filter((t) => t.frequency === 'daily');
  const weekly = mine.filter((t) => t.frequency === 'weekly');
  const doneDaily = daily.filter((t) => state.done.has(t.id)).length;
  const doneWeekly = weekly.filter((t) => state.done.has(t.id)).length;
  const starsToday = mine.filter((t) => state.done.has(t.id)).reduce((n, t) => n + t.points, 0);
  const total = daily.length + weekly.length;
  const theme = memberTheme(person.color);

  const left = (m: HubMember) => {
    const n = state.tasks.filter((t) => t.memberId === m.id && isActive(t, now) && !state.done.has(t.id)).length;
    return n ? `${n} left` : 'All done';
  };

  const select = (id: string) => {
    setPersonId(id);
    if (id !== HOME_ID) setActiveId(id);
  };

  const claimFor = async (bountyId: string, title: string) => {
    if (person.id === HOME_ID) return;
    const task = await claim.mutateAsync({ bountyId, memberId: person.id }).catch(() => null);
    toast(task ? `${person.name} claimed “${title}”` : 'Someone already claimed that one');
  };

  const sorted = (list: typeof mine) =>
    [...list].sort((a, b) => Number(state.done.has(a.id)) - Number(state.done.has(b.id)));

  const section = (label: string, list: typeof mine, done: number, freq: Frequency) => (
    <Panel style={{ gap: space[3], flex: wide ? 1 : undefined }}>
      <View style={styles.sectionHead}>
        <View style={{ flex: 1 }}>
          <Label>{label}</Label>
          <Body size="sm" color={colors.ink3}>
            {list.length ? `${done} of ${list.length} done` : 'Nothing yet'}
          </Body>
        </View>
        {person.id !== HOME_ID ? (
          <IconButton icon="plus" label={`Add a ${freq} task for ${person.name}`} onPress={() => setAdding(freq)} />
        ) : null}
      </View>
      {list.length ? <Progress value={done / list.length} color={theme.deep} /> : null}
      {list.length && done === list.length ? (
        <View style={[styles.wrapped, { backgroundColor: theme.tint }]}>
          <Body weight="heavy" color={theme.deep}>
            All wrapped up{person.id === HOME_ID ? '' : `, ${person.name}`}
          </Body>
        </View>
      ) : null}
      {sorted(list).map((t) => (
        <TaskCard
          key={t.id}
          task={t}
          template={state.template(t.templateId)}
          done={state.done.has(t.id)}
          color={person.color}
          showPoints={person.earnsPoints}
          onToggle={() => state.toggle(t.id)}
        />
      ))}
    </Panel>
  );

  return (
    <Screen title="Tasks" eyebrow={longDate(now)} tab="moss" onRefresh={state.refresh}>
      <PersonRail people={rail} selectedId={person.id} onSelect={select} sub={left} label="Whose tasks" />

      {!state.ready ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : (
        <>
          <View style={[styles.hero, { backgroundColor: theme.tint }]}>
            <Avatar initial={person.initial} color={person.color} size={64} />
            <View style={{ flex: 1, gap: 4 }}>
              <Display size="md">
                {person.id === HOME_ID ? 'Around the house' : `${greeting(now)}, ${person.name}`}
              </Display>
              <Body size="sm" color={colors.ink2}>
                {total ? `${doneDaily} of ${daily.length} today · ${doneWeekly} of ${weekly.length} this week` : 'No tasks today'}
              </Body>
            </View>
            {person.earnsPoints ? (
              <View style={{ alignItems: 'flex-end' }}>
                <Stars value={starsToday} size="lg" sign />
                <Body size="xs" weight="bold" color={colors.ink3}>
                  {state.balances[person.id] ?? 0} in the jar
                </Body>
              </View>
            ) : null}
          </View>

          <View style={wide ? styles.columns : { gap: space[4] }}>
            {section('Today', daily, doneDaily, 'daily')}
            {section('This week', weekly, doneWeekly, 'weekly')}
          </View>

          <View style={styles.board}>
            <View style={styles.sectionHead}>
              <View style={{ flex: 1 }}>
                <Label color={colors.brassInk}>Bounty board</Label>
                <Body size="sm" color={colors.ink2}>
                  Up for grabs this week. Whoever claims it does it.
                </Body>
              </View>
              <IconButton icon="plus" label="Post a bounty" variant="surface" onPress={() => setAdding('weekly')} />
            </View>
            {state.bounties.length ? (
              <View style={wide ? styles.ticketGrid : { gap: space[4] }}>
                {state.bounties.map((b, i) => (
                  <View key={b.id} style={wide ? styles.ticketCell : undefined}>
                    <BountyTicket
                      bounty={b}
                      template={state.template(b.templateId)}
                      claimer={person.id === HOME_ID ? null : person}
                      tilt={i % 2 ? 1 : -1}
                      busy={claim.isPending && claim.variables?.bountyId === b.id}
                      onClaim={() => void claimFor(b.id, state.template(b.templateId).title)}
                    />
                  </View>
                ))}
              </View>
            ) : (
              <Empty icon="star" color="honey" title="No bounties right now" detail="Post one and anyone can claim it for stars." />
            )}
          </View>
        </>
      )}

      <AddTaskSheet
        visible={adding !== null}
        onClose={() => setAdding(null)}
        templates={state.templates}
        people={members}
        defaultAssignee={person.id === HOME_ID ? (me?.id ?? members[0]?.id ?? 'bounty') : person.id}
        defaultFrequency={adding ?? 'daily'}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderRadius: radii['2xl'],
    padding: space[5],
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[4],
  },
  columns: { flexDirection: 'row', gap: space[4], alignItems: 'flex-start' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: space[3] },
  wrapped: { borderRadius: radii.lg, padding: space[3], alignItems: 'center' },
  board: {
    backgroundColor: colors.wall,
    borderRadius: radii['2xl'],
    padding: space[5],
    gap: space[4],
  },
  ticketGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[4] },
  ticketCell: { width: '48%' },
});
