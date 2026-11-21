import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { lazy, Suspense, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AuthShell } from '@/components/AuthShell';
import { Icon } from '@/components/Icon';
import { VerifyExerciseSetup } from '@/components/verify/verify-exercise-setup';
import { Body, Button, Display, IconButton, Label, useToast } from '@/components/ui';
import { useMember } from '@/context/member-context';
import { useCompletePlanPart, useWorkout } from '@/hooks/use-workout';
import { getCameraTrackingMode, SETUP_GUIDES } from '@/lib/rep-counting/exercise-registry';
import type { CameraUiRotation } from '@/lib/rep-counting/landmark-orientation';
import {
  isRepCounterNativeSupported,
  repCounterUnsupportedMessage,
  repCounterUnsupportedTitle,
} from '@/lib/rep-counting/platform';
import { cameraMovesFromPlan, type HubVerifyMove } from '@/lib/rep-counting/workout-mode';
import { colors, space } from '@/lib/theme/tokens';

const RepCounterCamera = lazy(() =>
  import('@/components/verify/rep-counter-camera').then((mod) => ({ default: mod.RepCounterCamera })),
);

const HoldCounterCamera = lazy(() =>
  import('@/components/verify/hold-counter-camera').then((mod) => ({ default: mod.HoldCounterCamera })),
);

type SessionStep = 'setup' | 'active' | 'finishing';

function targetLabel(move: HubVerifyMove): string {
  if (move.unit === 'seconds') {
    const mins = Math.floor(move.target / 60);
    const secs = move.target % 60;
    if (mins > 0) return `Hold ${mins}:${secs.toString().padStart(2, '0')} total (${move.sets} set${move.sets > 1 ? 's' : ''})`;
    return `Hold ${move.target} seconds total (${move.sets} set${move.sets > 1 ? 's' : ''})`;
  }
  return `${move.target} reps total (${move.sets} set${move.sets > 1 ? 's' : ''})`;
}

export default function VerifySessionScreen() {
  const { me } = useMember();
  const w = useWorkout(me?.id);
  const completePlan = useCompletePlanPart();
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const nativeSupported = isRepCounterNativeSupported();
  const queue = useMemo(
    () => (w.plan ? cameraMovesFromPlan(w.plan.strength.exercises) : []),
    [w.plan],
  );

  const [moveIndex, setMoveIndex] = useState(0);
  const [step, setStep] = useState<SessionStep>('setup');
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [cameraKey, setCameraKey] = useState(0);
  const [uiRotation] = useState<CameraUiRotation>(0);

  const move = queue[moveIndex] ?? null;
  const guide = move ? SETUP_GUIDES[move.cameraType] : null;
  const trackingMode = move ? getCameraTrackingMode(move.cameraType) : null;

  const finishStrength = useCallback(async () => {
    if (!me?.id) return;
    setStep('finishing');
    try {
      await completePlan.mutateAsync({ memberId: me.id, part: 'strength' });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      const pts = w.plan?.strength.points ?? 20;
      toast(`Strength verified · +${pts} ★`);
      router.back();
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save strength");
      setStep('setup');
    }
  }, [completePlan, me?.id, toast, w.plan?.strength.points]);

  const advance = useCallback(
    (amount: number) => {
      if (!move) return;
      setAmounts((prev) => ({ ...prev, [move.id]: amount }));
      const nextIndex = moveIndex + 1;
      if (nextIndex >= queue.length) {
        void finishStrength();
        return;
      }
      setMoveIndex(nextIndex);
      setCameraKey((k) => k + 1);
      setStep('setup');
    },
    [finishStrength, move, moveIndex, queue.length],
  );

  const handleManualComplete = () => {
    void finishStrength();
  };

  const handleCancel = () => {
    router.back();
  };

  if (!me) {
    return (
      <AuthShell title="Who are you?" detail="Link your phone to someone on the wall before verifying a workout.">
        <Button label="Go back" variant="primary" block onPress={() => router.back()} />
      </AuthShell>
    );
  }

  if (!w.ready) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink3} />
      </View>
    );
  }

  if (!w.plan) {
    return (
      <AuthShell title="No plan today" detail="The coach hasn't written a strength plan for you yet.">
        <Button label="Back to workout" variant="primary" block onPress={() => router.back()} />
      </AuthShell>
    );
  }

  if (w.strengthDone) {
    return (
      <AuthShell title="Already done" detail="Strength is marked complete for today.">
        <Button label="Go back" variant="primary" block onPress={() => router.back()} />
      </AuthShell>
    );
  }

  if (queue.length === 0) {
    return (
      <AuthShell
        title="Nothing to verify"
        detail="Today's strength moves don't include any camera-counted exercises."
      >
        <Button label="Go back" variant="primary" block onPress={() => router.back()} />
      </AuthShell>
    );
  }

  if (!nativeSupported) {
    return (
      <AuthShell
        title={repCounterUnsupportedTitle()}
        detail={repCounterUnsupportedMessage()}
      >
        <View style={{ alignItems: 'center', gap: space[2] }}>
          <Icon name="photo" size={48} color={colors.ink3} />
        </View>
        <Button
          label="Mark strength done manually"
          variant="success"
          block
          busy={completePlan.isPending}
          onPress={handleManualComplete}
        />
        <Button label="Cancel" variant="ghost" block onPress={handleCancel} />
      </AuthShell>
    );
  }

  if (!move || !guide || !trackingMode) {
    return (
      <AuthShell title="Unsupported move" detail="This exercise can't be verified with the camera.">
        <Button label="Go back" variant="primary" block onPress={handleCancel} />
      </AuthShell>
    );
  }

  if (step === 'finishing') {
    return (
      <View style={[styles.centered, { backgroundColor: colors.bg, paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink3} />
        <Body color={colors.ink3}>Saving your session…</Body>
      </View>
    );
  }

  const progress = `${moveIndex + 1} of ${queue.length}`;

  return (
    <View style={styles.root}>
      {step === 'setup' ? (
        <SafeAreaView style={styles.setupSafe} edges={['top', 'bottom']}>
          <View style={styles.setupHeader}>
            <IconButton icon="chevron-left" label="Back" onPress={handleCancel} variant="rail" />
            <View style={{ flex: 1, gap: space[1] }}>
              <Label>Verified session · {progress}</Label>
              <Display size="sm">{guide.title}</Display>
            </View>
          </View>
          <VerifyExerciseSetup
            exerciseType={move.cameraType}
            guide={guide}
            targetLabel={targetLabel(move)}
            onStart={() => setStep('active')}
            onSkip={() => advance(0)}
          />
        </SafeAreaView>
      ) : (
        <View style={styles.cameraWrap}>
          <Suspense
            fallback={
              <View style={styles.centered}>
                <ActivityIndicator color={colors.paper} size="large" />
                <Body color={colors.paper}>Loading camera…</Body>
              </View>
            }
          >
            {trackingMode === 'hold' ? (
              <HoldCounterCamera
                key={cameraKey}
                exerciseType={move.cameraType}
                target={move.target}
                initialUiRotation={uiRotation}
                progressLabel={`${progress} · ${move.name}`}
                onCancel={handleCancel}
                onComplete={(amount) => advance(amount)}
              />
            ) : (
              <RepCounterCamera
                key={cameraKey}
                exerciseType={move.cameraType}
                target={move.target}
                initialUiRotation={uiRotation}
                progressLabel={`${progress} · ${move.name}`}
                onCancel={handleCancel}
                onComplete={(amount) => advance(amount)}
              />
            )}
          </Suspense>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000' },
  setupSafe: { flex: 1, backgroundColor: colors.bg },
  setupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[2],
    paddingHorizontal: space[4],
    paddingTop: space[2],
  },
  cameraWrap: { flex: 1 },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space[3],
    backgroundColor: colors.ink,
  },
});