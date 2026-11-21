import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import type { Feel } from '@hub/shared';
import { PersonRail } from '@/components/PersonRail';
import { Body, Button, Chip, Display, Empty, Label, Panel, Screen, Stars, useToast } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useAthleteProfiles, useWorkout } from '@/hooks/use-workout';
import { longDate } from '@/lib/format';
import { cameraMovesFromPlan } from '@/lib/rep-counting/workout-mode';
import { colors, memberTheme, space } from '@/lib/theme/tokens';

const FEELS: { id: Feel; label: string }[] = [
  { id: 'easy', label: 'Easy' },
  { id: 'right', label: 'Just right' },
  { id: 'hard', label: 'Hard' },
];

export default function WorkoutScreen() {
  const { me, members, active, setActiveId } = useMember();
  const profilesQ = useAthleteProfiles();
  const profiles = profilesQ.data ?? [];
  const athletes = useMemo(
    () => members.filter((m) => profiles.some((p) => p.memberId === m.id && p.coachEnabled)),
    [members, profiles],
  );
  const shopper = athletes.find((a) => a.id === active?.id) ?? athletes.find((a) => a.id === me?.id) ?? athletes[0] ?? null;
  const w = useWorkout(shopper?.id);
  const toast = useToast();
  const [feelFor, setFeelFor] = useState<'cardio' | 'strength' | null>(null);
  const theme = memberTheme(shopper?.color);
  const cameraMoves = useMemo(
    () => (w.plan ? cameraMovesFromPlan(w.plan.strength.exercises) : []),
    [w.plan],
  );
  const canVerify = cameraMoves.length > 0 && !w.strengthDone && shopper?.id === me?.id;

  const finish = async (part: 'cardio' | 'strength', feel?: Feel) => {
    try {
      await w.complete(part, feel);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const pts = part === 'cardio' ? (w.plan?.cardio.points ?? 15) : (w.plan?.strength.points ?? 20);
      toast(`${part === 'cardio' ? 'Cardio' : 'Strength'} done · +${pts} ★`);
      setFeelFor(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : "That didn't save");
    }
  };

  return (
    <Screen title="Workout" eyebrow={longDate(new Date())} tab="pine" onRefresh={w.refresh}>
      {athletes.length > 1 ? (
        <PersonRail people={athletes} selectedId={shopper?.id} onSelect={setActiveId} label="Who's training" />
      ) : null}

      {!w.ready ? (
        <ActivityIndicator color={colors.ink3} style={{ marginTop: space[8] }} />
      ) : !shopper ? (
        <Empty
          icon="dumbbell"
          color="pine"
          title="Coach isn’t on for anyone"
          detail="Turn on the workout coach for someone in Settings on the wall."
        />
      ) : !w.plan ? (
        <Empty
          icon="dumbbell"
          color="pine"
          title={`No plan for ${shopper.name} today`}
          detail="The morning coach writes today’s plan. Check back after it runs, or ask it to try again on the wall."
        />
      ) : (
        <>
          {w.plan.note ? (
            <Panel style={{ backgroundColor: theme.tint, gap: space[2] }}>
              <Label color={theme.deep}>Coach note</Label>
              <Body>{w.plan.note}</Body>
              {w.plan.basedOn ? (
                <Body size="sm" color={colors.ink3}>
                  Based on {w.plan.basedOn}
                </Body>
              ) : null}
            </Panel>
          ) : null}

          <Panel style={{ gap: space[3] }}>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>
                <Label>Cardio</Label>
                <Display size="sm">{w.plan.cardio.title}</Display>
                <Body size="sm" color={colors.ink3}>
                  {w.plan.cardio.minutes} min · {w.plan.cardio.effort}
                  {w.plan.cardio.distanceMi ? ` · ${w.plan.cardio.distanceMi} mi` : ''}
                </Body>
              </View>
              <Stars value={w.plan.cardio.points} />
            </View>
            {w.plan.cardio.why ? (
              <Body size="sm" color={colors.ink2}>
                {w.plan.cardio.why}
              </Body>
            ) : null}
            {w.cardioDone ? (
              <Body weight="heavy" color={memberTheme('moss').deep}>
                Done today
              </Body>
            ) : feelFor === 'cardio' ? (
              <View style={styles.feels}>
                {FEELS.map((f) => (
                  <Chip key={f.id} label={f.label} onPress={() => void finish('cardio', f.id)} />
                ))}
              </View>
            ) : (
              <Button label="I did it" variant="success" block busy={w.completing} onPress={() => setFeelFor('cardio')} />
            )}
          </Panel>

          <Panel style={{ gap: space[3] }}>
            <View style={styles.head}>
              <View style={{ flex: 1 }}>
                <Label>Strength · {w.plan.strength.focus}</Label>
                <Display size="sm">{w.plan.strength.title}</Display>
                <Body size="sm" color={colors.ink3}>
                  {w.plan.strength.minutes} min · {w.plan.strength.rounds} rounds
                </Body>
              </View>
              <Stars value={w.plan.strength.points} />
            </View>
            <View style={{ gap: space[2] }}>
              {w.plan.strength.exercises.map((ex, i) => (
                <View key={`${ex.name}-${i}`} style={styles.move}>
                  <Body weight="heavy">{ex.name}</Body>
                  <Body size="sm" color={colors.ink3}>
                    {ex.sets} × {ex.reps != null ? `${ex.reps} reps` : ex.seconds != null ? `${ex.seconds}s` : 'set'}
                    {ex.cue ? ` · ${ex.cue}` : ''}
                  </Body>
                </View>
              ))}
            </View>
            {w.plan.strength.why ? (
              <Body size="sm" color={colors.ink2}>
                {w.plan.strength.why}
              </Body>
            ) : null}
            {w.strengthDone ? (
              <Body weight="heavy" color={memberTheme('moss').deep}>
                Done today
              </Body>
            ) : feelFor === 'strength' ? (
              <View style={styles.feels}>
                {FEELS.map((f) => (
                  <Chip key={f.id} label={f.label} onPress={() => void finish('strength', f.id)} />
                ))}
              </View>
            ) : (
              <>
                {canVerify ? (
                  <Button
                    label="Start verified session"
                    variant="primary"
                    block
                    onPress={() => router.push('/verify-session')}
                  />
                ) : null}
                <Button label="I did it" variant="member" tone={theme.deep} block busy={w.completing} onPress={() => setFeelFor('strength')} />
              </>
            )}
          </Panel>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space[3] },
  move: {
    paddingVertical: space[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.divider,
  },
  feels: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
});
