import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { CalendarEvent } from '@hub/shared';
import { Avatar, Body, Chip, Display, Empty, Label, Panel, Screen, Sheet } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useCalendarSources, useEvents } from '@/hooks/use-calendar';
import { FAMILY_WHO, eventTimeLabel, leaveBy } from '@/lib/calendar';
import { DAY_SHORT, addDays, endOfWeek, localDate, longDate, startOfWeek } from '@/lib/format';
import { colors, memberTheme, radii, space } from '@/lib/theme/tokens';

export default function CalendarScreen() {
  const { members, who } = useMember();
  const [weekOffset, setWeekOffset] = useState(0);
  const [day, setDay] = useState(() => new Date().getDay());
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<CalendarEvent | null>(null);

  const rangeStart = useMemo(() => addDays(startOfWeek(new Date()), weekOffset * 7), [weekOffset]);
  const rangeEnd = useMemo(() => endOfWeek(addDays(new Date(), weekOffset * 7)), [weekOffset]);
  const eventsQ = useEvents(rangeStart, rangeEnd);
  const sourcesQ = useCalendarSources();

  const people = useMemo(() => {
    const ids = new Set((sourcesQ.data ?? []).filter((s) => s.enabled).map((s) => s.memberId ?? FAMILY_WHO));
    const list = members.filter((m) => ids.has(m.id));
    if (ids.has(FAMILY_WHO) || list.length === 0) {
      return [{ id: FAMILY_WHO, name: 'Family', initial: 'F', color: 'slate' as const }, ...list];
    }
    return list;
  }, [sourcesQ.data, members]);

  const visible = useMemo(
    () => (eventsQ.data ?? []).filter((e) => e.day === day && !hidden.has(e.who)),
    [eventsQ.data, day, hidden],
  );
  const sorted = useMemo(
    () => [...visible].sort((a, b) => Number(Boolean(b.allDay)) - Number(Boolean(a.allDay)) || a.start - b.start),
    [visible],
  );

  const focusDate = addDays(rangeStart, day);
  const todayKey = localDate();
  const focusKey = localDate(focusDate);

  const toggleWho = (id: string) =>
    setHidden((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const person = (id: string) => {
    if (id === FAMILY_WHO) return { name: 'Family', color: 'slate', initial: 'F' };
    const m = who(id);
    return m ? { name: m.name, color: m.color, initial: m.initial } : { name: 'Someone', color: 'slate', initial: '?' };
  };

  return (
    <Screen
      title="Calendar"
      eyebrow={weekOffset === 0 ? 'This week' : weekOffset === 1 ? 'Next week' : weekOffset === -1 ? 'Last week' : longDate(rangeStart)}
      tab="fjord"
      back
      onRefresh={() => Promise.all([eventsQ.refetch(), sourcesQ.refetch()])}
      right={
        <View style={{ flexDirection: 'row', gap: space[2] }}>
          <Chip label="Prev" onPress={() => setWeekOffset((w) => w - 1)} />
          <Chip label="Today" selected={weekOffset === 0 && focusKey === todayKey} onPress={() => { setWeekOffset(0); setDay(new Date().getDay()); }} />
          <Chip label="Next" onPress={() => setWeekOffset((w) => w + 1)} />
        </View>
      }
    >
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {DAY_SHORT.map((label, i) => {
          const d = addDays(rangeStart, i);
          const count = (eventsQ.data ?? []).filter((e) => e.day === i && !hidden.has(e.who)).length;
          const isToday = localDate(d) === todayKey;
          return (
            <Pressable
              key={label}
              accessibilityRole="button"
              accessibilityState={{ selected: day === i }}
              onPress={() => setDay(i)}
              style={[styles.dayChip, day === i && styles.dayOn, isToday && day !== i && styles.dayToday]}
            >
              <Body size="xs" weight="bold" color={day === i ? colors.onInk : colors.ink3}>
                {label}
              </Body>
              <Display size="sm" color={day === i ? colors.onInk : colors.ink}>
                {d.getDate()}
              </Display>
              {count ? (
                <Body size="xs" weight="bold" color={day === i ? colors.onInk : memberTheme('fjord').deep}>
                  {count}
                </Body>
              ) : (
                <Body size="xs" color={day === i ? colors.onInk : colors.ink3}>
                  ·
                </Body>
              )}
            </Pressable>
          );
        })}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.rail}>
        {people.map((p) => (
          <Chip
            key={p.id}
            label={p.name}
            selected={!hidden.has(p.id)}
            tone={memberTheme(p.color).deep}
            onPress={() => toggleWho(p.id)}
          />
        ))}
      </ScrollView>

      <Label>{longDate(focusDate)}</Label>

      {!eventsQ.data ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : sorted.length === 0 ? (
        <Empty icon="calendar" color="fjord" title="Nothing on this day" detail="Events from Google calendars show up here." />
      ) : (
        <View style={{ gap: space[3] }}>
          {sorted.map((e) => {
            const p = person(e.who);
            return (
              <Panel key={e.id} pad="sm">
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${e.title}, ${eventTimeLabel(e)}`}
                  onPress={() => setOpen(e)}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
                >
                  <Avatar initial={p.initial} color={p.color} size={44} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Body weight="heavy">{e.title}</Body>
                    <Body size="sm" color={colors.ink3}>
                      {eventTimeLabel(e)}
                      {e.where ? ` · ${e.where}` : ''}
                    </Body>
                    {leaveBy(e) ? (
                      <Body size="xs" weight="bold" color={memberTheme('clay').deep}>
                        {leaveBy(e)}
                      </Body>
                    ) : null}
                  </View>
                </Pressable>
              </Panel>
            );
          })}
        </View>
      )}

      <Sheet visible={Boolean(open)} onClose={() => setOpen(null)} title={open?.title ?? ''} eyebrow={open ? eventTimeLabel(open) : undefined}>
        {open ? (
          <View style={{ gap: space[4] }}>
            <Body color={colors.ink2}>{person(open.who).name}</Body>
            {open.where ? (
              <View>
                <Label>Where</Label>
                <Body>{open.where}</Body>
              </View>
            ) : null}
            {open.note ? (
              <View>
                <Label>Note</Label>
                <Body>{open.note}</Body>
              </View>
            ) : null}
            {leaveBy(open) ? <Body weight="bold">{leaveBy(open)}</Body> : null}
          </View>
        ) : null}
      </Sheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rail: { gap: space[2], paddingRight: space[4] },
  dayChip: {
    width: 56,
    minHeight: 72,
    borderRadius: radii.lg,
    backgroundColor: colors.rail,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: space[2],
  },
  dayOn: { backgroundColor: colors.ink },
  dayToday: { borderWidth: 2, borderColor: memberTheme('fjord').deep },
  row: { flexDirection: 'row', alignItems: 'center', gap: space[3], padding: space[2] },
});
