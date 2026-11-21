import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { Frequency, Schedule } from '@hub/shared';
import { Icon, type IllustrationName } from '@/components/Icon';
import { Body, Button, Chip, IconButton, IconTile, Label, Sheet, TextField, useToast } from '@/components/ui';
import { useAddTask } from '@/hooks/use-tasks';
import { DAY_LONG, DAY_SHORT, localDate } from '@/lib/format';
import type { HubMember } from '@/lib/mappers';
import { daysLabel } from '@/lib/tasks';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';
import type { TaskTemplate } from '@/lib/types';

const ICONS: IllustrationName[] = [
  'check', 'bed', 'dish', 'broom', 'trash', 'shirt', 'bath', 'book', 'plant', 'mail', 'car', 'pot', 'leaf', 'sofa', 'stroller', 'dumbbell', 'music', 'sparkle',
];

const DAY_PRESETS: { label: string; days: number[] }[] = [
  { label: 'Every day', days: [0, 1, 2, 3, 4, 5, 6] },
  { label: 'Weekdays', days: [1, 2, 3, 4, 5] },
  { label: 'Weekends', days: [0, 6] },
];

interface AddTaskSheetProps {
  visible: boolean;
  onClose: () => void;
  templates: TaskTemplate[];
  people: HubMember[];
  /** Pre-selected person (or 'bounty'). */
  defaultAssignee: string;
  defaultFrequency?: Frequency;
}

/** Library-first Add flow, same writes as the kiosk Add sheet (docs/TASKS.md). */
export function AddTaskSheet({ visible, onClose, templates, people, defaultAssignee, defaultFrequency = 'daily' }: AddTaskSheetProps) {
  const add = useAddTask();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [picked, setPicked] = useState<TaskTemplate | null>(null);
  const [creating, setCreating] = useState(false);
  const [newIcon, setNewIcon] = useState<IllustrationName>('check');
  const [assignee, setAssignee] = useState(defaultAssignee);
  const [frequency, setFrequency] = useState<Frequency>(defaultFrequency);
  const [days, setDays] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [once, setOnce] = useState(false);
  const [dueDay, setDueDay] = useState(6);
  const [everyOther, setEveryOther] = useState(false);
  const [thisWeekOnly, setThisWeekOnly] = useState(false);
  const [points, setPoints] = useState(5);

  const [wasVisible, setWasVisible] = useState(visible);

  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setQuery('');
      setPicked(null);
      setCreating(false);
      setAssignee(defaultAssignee);
      setFrequency(defaultFrequency);
      setDays([0, 1, 2, 3, 4, 5, 6]);
      setOnce(false);
      setDueDay(6);
      setEveryOther(false);
      setThisWeekOnly(false);
      setPoints(5);
    }
  }

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q ? templates.filter((t) => t.title.toLowerCase().includes(q)) : templates;
    return list.slice(0, 8);
  }, [query, templates]);
  const exact = templates.some((t) => t.title.toLowerCase() === query.trim().toLowerCase());

  const pick = (t: TaskTemplate) => {
    setPicked(t);
    setCreating(false);
    setFrequency(t.frequency);
    setPoints(t.points);
  };

  const isBounty = assignee === 'bounty';
  const freq: Frequency = isBounty ? 'weekly' : frequency;
  const schedule: Schedule =
    freq === 'daily'
      ? once
        ? { kind: 'once', date: localDate() }
        : { kind: 'days', days }
      : thisWeekOnly || isBounty
        ? { kind: 'thisWeek', dueDay }
        : { kind: 'weekly', every: everyOther ? 2 : 1, dueDay };

  const title = picked?.title ?? (creating ? query.trim() : '');
  const who = isBounty ? 'Up for grabs' : (people.find((p) => p.id === assignee)?.name ?? 'Home');
  const when =
    freq === 'daily' ? (once ? 'today only' : daysLabel(days).toLowerCase()) : `by ${DAY_LONG[dueDay]}${everyOther && !isBounty ? ', every other week' : ''}`;
  const ready = Boolean(title) && (freq === 'weekly' || once || days.length > 0);

  const submit = async () => {
    try {
      await add.mutateAsync({
        templateId: picked?.id,
        newTemplate: picked ? undefined : { title, icon: newIcon, points, frequency: freq },
        assignee,
        frequency: freq,
        schedule,
        points: isBounty ? Math.max(5, points) : points,
      });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast(isBounty ? `“${title}” is on the bounty board` : `Added “${title}” for ${who}`);
      onClose();
    } catch {
      // add.error renders in the footer
    }
  };

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Add a task"
      eyebrow="Task library"
      footer={
        <>
          {ready ? (
            <Body size="sm" color={colors.ink2}>
              {title} · {who} · {when} · {points} ★
            </Body>
          ) : null}
          {add.error ? (
            <Body size="sm" weight="bold" color={colors.alert}>
              {add.error.message}
            </Body>
          ) : null}
          <Button label={isBounty ? 'Post bounty' : 'Add task'} size="lg" block disabled={!ready} busy={add.isPending} onPress={() => void submit()} />
        </>
      }
    >
      <View style={styles.step}>
        <Label>1 · Task</Label>
        {picked ? (
          <View style={styles.picked}>
            <IconTile icon={picked.icon} color="moss" size={44} />
            <Body weight="heavy" style={{ flex: 1 }}>
              {picked.title}
            </Body>
            <Button label="Change" variant="ghost" onPress={() => setPicked(null)} />
          </View>
        ) : (
          <>
            <TextField
              value={query}
              onChangeText={(v) => {
                setQuery(v);
                setCreating(false);
              }}
              placeholder="Search or name a new task"
              returnKeyType="done"
              maxLength={32}
            />
            {creating ? (
              <View style={{ gap: space[2] }}>
                <Body size="sm" color={colors.ink3}>
                  Pick an icon
                </Body>
                <View style={styles.iconGrid}>
                  {ICONS.map((name) => (
                    <Pressable
                      key={name}
                      accessibilityRole="button"
                      accessibilityLabel={name}
                      accessibilityState={{ selected: newIcon === name }}
                      onPress={() => setNewIcon(name)}
                      style={[styles.iconCell, newIcon === name && styles.iconCellOn]}
                    >
                      <Icon name={name} size={28} color={newIcon === name ? colors.onInk : colors.ink2} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ) : (
              <View style={styles.library}>
                {matches.map((t) => (
                  <Pressable key={t.id} accessibilityRole="button" onPress={() => pick(t)} style={({ pressed }) => [styles.libRow, pressed && { opacity: 0.6 }]}>
                    <IconTile icon={t.icon} color="moss" size={40} />
                    <Body weight="bold" style={{ flex: 1 }}>
                      {t.title}
                    </Body>
                    <Body size="sm" color={colors.ink3}>
                      {t.points} ★
                    </Body>
                  </Pressable>
                ))}
                {query.trim() && !exact ? (
                  <Pressable accessibilityRole="button" onPress={() => setCreating(true)} style={[styles.libRow, styles.createRow]}>
                    <Icon name="plus" size={22} color={memberTheme('fjord').deep} />
                    <Body weight="heavy" color={memberTheme('fjord').deep}>
                      Create “{query.trim()}”
                    </Body>
                  </Pressable>
                ) : null}
              </View>
            )}
          </>
        )}
      </View>

      <View style={styles.step}>
        <Label>2 · Who</Label>
        <View style={styles.wrap}>
          {people.map((p) => (
            <Chip key={p.id} label={p.name} selected={assignee === p.id} tone={memberTheme(p.color).deep} onPress={() => setAssignee(p.id)} />
          ))}
          <Chip label="Up for grabs" selected={isBounty} tone={memberTheme('slate').deep} onPress={() => setAssignee('bounty')} />
        </View>
      </View>

      <View style={styles.step}>
        <Label>3 · How often</Label>
        {!isBounty ? (
          <View style={styles.wrap}>
            <Chip label="Daily" selected={freq === 'daily'} onPress={() => setFrequency('daily')} />
            <Chip label="Weekly" selected={freq === 'weekly'} onPress={() => setFrequency('weekly')} />
          </View>
        ) : null}
        {freq === 'daily' ? (
          <>
            <View style={styles.wrap}>
              {DAY_PRESETS.map((p) => (
                <Chip
                  key={p.label}
                  label={p.label}
                  selected={!once && daysLabel(days) === p.label}
                  onPress={() => {
                    setOnce(false);
                    setDays(p.days);
                  }}
                />
              ))}
              <Chip label="Today only" selected={once} onPress={() => setOnce(true)} />
            </View>
            {!once ? (
              <View style={styles.days}>
                {DAY_SHORT.map((d, i) => {
                  const on = days.includes(i);
                  return (
                    <Pressable
                      key={d}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: on }}
                      accessibilityLabel={DAY_LONG[i]}
                      onPress={() => setDays(on ? days.filter((x) => x !== i) : [...days, i].sort())}
                      style={[styles.day, on && styles.dayOn]}
                    >
                      <Body size="sm" weight="heavy" color={on ? colors.onInk : colors.ink2}>
                        {d.charAt(0)}
                      </Body>
                    </Pressable>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : (
          <>
            <Body size="sm" color={colors.ink3}>
              Due by
            </Body>
            <View style={styles.days}>
              {DAY_SHORT.map((d, i) => (
                <Pressable
                  key={d}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: dueDay === i }}
                  accessibilityLabel={DAY_LONG[i]}
                  onPress={() => setDueDay(i)}
                  style={[styles.dueCell, dueDay === i && styles.dayOn]}
                >
                  <Body size="xs" weight="heavy" color={dueDay === i ? colors.onInk : colors.ink2}>
                    {d}
                  </Body>
                </Pressable>
              ))}
            </View>
            {!isBounty ? (
              <View style={styles.wrap}>
                <Chip label="Every week" selected={!everyOther && !thisWeekOnly} onPress={() => { setEveryOther(false); setThisWeekOnly(false); }} />
                <Chip label="Every other week" selected={everyOther && !thisWeekOnly} onPress={() => { setEveryOther(true); setThisWeekOnly(false); }} />
                <Chip label="This week only" selected={thisWeekOnly} onPress={() => setThisWeekOnly(true)} />
              </View>
            ) : null}
          </>
        )}
      </View>

      <View style={styles.step}>
        <Label>4 · Stars</Label>
        <View style={styles.stepper}>
          <IconButton icon="minus" label="Fewer stars" onPress={() => setPoints((p) => Math.max(isBounty ? 5 : 0, p - 5))} />
          <Body size="xl" weight="heavy" style={{ minWidth: 72, textAlign: 'center' }}>
            {points} ★
          </Body>
          <IconButton icon="plus" label="More stars" onPress={() => setPoints((p) => Math.min(200, p + 5))} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  step: { gap: space[3] },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  picked: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    backgroundColor: memberTheme('moss').tint,
    borderRadius: radii.lg,
    padding: space[3],
  },
  library: { borderWidth: 1, borderColor: colors.border, borderRadius: radii.lg, overflow: 'hidden' },
  libRow: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[3],
    paddingHorizontal: space[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  createRow: { backgroundColor: memberTheme('fjord').tint },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
  iconCell: {
    width: 52,
    height: 52,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCellOn: { backgroundColor: colors.ink },
  days: { flexDirection: 'row', gap: space[2], flexWrap: 'wrap' },
  day: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dueCell: {
    width: 44,
    height: 44,
    borderRadius: radii.sm,
    backgroundColor: colors.surfaceSunken,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayOn: { backgroundColor: colors.ink },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: space[4] },
});
