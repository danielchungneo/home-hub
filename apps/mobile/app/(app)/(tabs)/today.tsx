import { useRouter, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { TaskCard } from '@/components/tasks/TaskCard';
import { Avatar, Body, Display, IconTile, Label, Panel, Progress, Row, Screen, Stars, useLayout } from '@/components/ui';
import { Icon, type IconName } from '@/components/Icon';
import { useMember } from '@/context/member-context';
import { useLists } from '@/hooks/use-lists';
import { usePendingRedemptions } from '@/hooks/use-rewards';
import { useTasksScreen } from '@/hooks/use-tasks';
import { useWorkout } from '@/hooks/use-workout';
import { greeting, longDate } from '@/lib/format';
import { isActive } from '@/lib/tasks';
import { TAB_COLOR } from '@/lib/tabs';
import { colors, memberTheme, radii, space, tokenTheme } from '@/lib/theme/tokens';

function workoutDetail(w: ReturnType<typeof useWorkout>): string {
  if (!w.ready) return 'Checking today’s plan…';
  if (!w.coachEnabled) return 'Coach is off for you';
  if (!w.plan) return 'No plan yet today';
  if (!w.incomplete) return 'Run and strength done';
  const parts: string[] = [];
  if (!w.cardioDone) parts.push('run');
  if (!w.strengthDone) parts.push('strength');
  if (parts.length === 2) return 'Run and strength still open';
  return parts[0] === 'run' ? 'Run still open' : 'Strength still open';
}

export default function TodayScreen() {
  const router = useRouter();
  const { me } = useMember();
  const tasks = useTasksScreen(me?.id);
  const lists = useLists();
  const pending = usePendingRedemptions();
  const workout = useWorkout(me?.id);
  const { wide } = useLayout();
  const now = new Date();

  const mine = me ? tasks.tasks.filter((t) => t.memberId === me.id && isActive(t, now)) : [];
  const open = mine.filter((t) => !tasks.done.has(t.id));
  const doneCount = mine.length - open.length;
  const theme = memberTheme(me?.color);
  const pine = tokenTheme(TAB_COLOR.workout);
  const openItems = (lists.data ?? []).reduce((n, l) => n + l.items.filter((i) => !i.checked).length, 0);
  const firstList = lists.data?.[0];

  const shortcut = (icon: IconName, color: string, title: string, detail: string, href: Href) => (
    <Panel pad="sm" style={{ flex: wide ? 1 : undefined }}>
      <Row onPress={() => router.navigate(href)} accessibilityLabel={`${title}, ${detail}`}>
        <IconTile icon={icon} color={color} size={48} />
        <View style={{ flex: 1 }}>
          <Body weight="heavy">{title}</Body>
          <Body size="sm" color={colors.ink3}>
            {detail}
          </Body>
        </View>
        <Icon name="chevron-right" size={22} color={colors.ink3} />
      </Row>
    </Panel>
  );

  return (
    <Screen
      title={`${greeting(now)}${me ? `, ${me.name}` : ''}`}
      eyebrow={longDate(now)}
      onRefresh={async () => {
        await Promise.all([tasks.refresh(), workout.refresh()]);
      }}
    >
      {me ? (
        <View style={[styles.hero, { backgroundColor: theme.tint }]}>
          <Avatar initial={me.initial} color={me.color} size={64} />
          <View style={{ flex: 1, gap: space[2] }}>
            <Display size="md">
              {!mine.length ? 'A free day' : open.length ? `${open.length} ${open.length === 1 ? 'task' : 'tasks'} left` : 'All wrapped up'}
            </Display>
            {mine.length ? <Progress value={doneCount / mine.length} color={theme.deep} track={colors.surface} /> : null}
          </View>
          {me.earnsPoints ? (
            <View style={{ alignItems: 'flex-end' }}>
              <Stars value={tasks.balances[me.id] ?? 0} size="lg" />
              <Body size="xs" weight="bold" color={colors.ink3}>
                in the jar
              </Body>
            </View>
          ) : null}
        </View>
      ) : null}

      {me && workout.coachEnabled ? (
        <Panel
          pad="sm"
          style={[styles.workoutCard, workout.incomplete ? { borderColor: pine.deep } : null]}
        >
          <Row
            onPress={() => router.navigate('/workout')}
            accessibilityLabel={`Workout, ${workoutDetail(workout)}`}
          >
            <IconTile icon="dumbbell" color="pine" size={48} />
            <View style={{ flex: 1, gap: space[2] }}>
              <View style={styles.workoutTitleRow}>
                <Body weight="heavy">Workout</Body>
                {workout.incomplete ? (
                  <View style={[styles.badge, { backgroundColor: pine.deep }]}>
                    <Body size="xs" weight="heavy" color={colors.onInk}>
                      Still open
                    </Body>
                  </View>
                ) : workout.plan ? (
                  <View style={[styles.badge, { backgroundColor: memberTheme('moss').deep }]}>
                    <Body size="xs" weight="heavy" color={colors.onInk}>
                      Done
                    </Body>
                  </View>
                ) : null}
              </View>
              <Body size="sm" color={colors.ink3}>
                {workoutDetail(workout)}
              </Body>
              {workout.plan ? (
                <View style={styles.partRow}>
                  <View style={[styles.partChip, workout.cardioDone ? styles.partDone : styles.partOpen]}>
                    <Body size="xs" weight="bold" color={workout.cardioDone ? memberTheme('moss').deep : pine.deep}>
                      {workout.cardioDone ? 'Run done' : 'Run'}
                    </Body>
                  </View>
                  <View style={[styles.partChip, workout.strengthDone ? styles.partDone : styles.partOpen]}>
                    <Body size="xs" weight="bold" color={workout.strengthDone ? memberTheme('moss').deep : pine.deep}>
                      {workout.strengthDone ? 'Strength done' : 'Strength'}
                    </Body>
                  </View>
                </View>
              ) : null}
            </View>
            <Icon name="chevron-right" size={22} color={colors.ink3} />
          </Row>
        </Panel>
      ) : null}

      {open.length ? (
        <View style={{ gap: space[3] }}>
          <Label>Up next</Label>
          {open.slice(0, 4).map((t) => (
            <TaskCard
              key={t.id}
              task={t}
              template={tasks.template(t.templateId)}
              done={false}
              color={me?.color ?? 'slate'}
              showPoints={Boolean(me?.earnsPoints)}
              onToggle={() => tasks.toggle(t.id)}
            />
          ))}
        </View>
      ) : null}

      <View style={wide ? styles.shortcuts : { gap: space[3] }}>
        {shortcut('check', 'moss', 'Tasks', `${tasks.tasks.filter((t) => isActive(t, now) && !tasks.done.has(t.id)).length} open around the house`, '/tasks')}
        {shortcut('cart', 'fjord', firstList?.name ?? 'Lists', openItems ? `${openItems} things to pick up` : 'Nothing to pick up', '/lists')}
        {shortcut(
          'star',
          'honey',
          'Star Shop',
          pending.data?.length ? `${pending.data.length} waiting for a parent` : `${tasks.bounties.length} bounties up for grabs`,
          '/rewards',
        )}
      </View>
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
  workoutCard: {
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  workoutTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    flexWrap: 'wrap',
  },
  badge: {
    borderRadius: radii.pill,
    paddingHorizontal: space[2],
    paddingVertical: 2,
  },
  partRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space[2],
  },
  partChip: {
    borderRadius: radii.pill,
    paddingHorizontal: space[3],
    paddingVertical: space[1],
  },
  partOpen: {
    backgroundColor: tokenTheme('pine').tint,
  },
  partDone: {
    backgroundColor: tokenTheme('moss').tint,
  },
  shortcuts: { flexDirection: 'row', gap: space[3] },
});
