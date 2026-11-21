import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Body, Button, Chip, Display, Label, Panel } from '@/components/ui';
import { isCameraSetupSkipped, setCameraSetupSkipped } from '@/lib/rep-counting/setup-preference';
import type { CameraExerciseType, ExerciseSetupInfo } from '@/lib/rep-counting/types';
import { colors, space } from '@/lib/theme/tokens';

interface VerifyExerciseSetupProps {
  exerciseType: CameraExerciseType;
  guide: ExerciseSetupInfo;
  targetLabel: string;
  onStart: () => void;
  onSkip?: () => void;
}

export function VerifyExerciseSetup({
  exerciseType,
  guide,
  targetLabel,
  onStart,
  onSkip,
}: VerifyExerciseSetupProps) {
  const [skipNextTime, setSkipNextTime] = useState(false);
  const [checking, setChecking] = useState(true);
  const autoStartedRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void isCameraSetupSkipped(exerciseType).then((skipped) => {
      if (cancelled) return;
      setChecking(false);
      if (skipped && !autoStartedRef.current) {
        autoStartedRef.current = true;
        onStart();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [exerciseType, onStart]);

  async function handleStart() {
    if (skipNextTime) {
      await setCameraSetupSkipped(exerciseType, true);
    }
    onStart();
  }

  if (checking) {
    return null;
  }

  return (
    <View style={styles.wrap}>
      <Panel style={styles.panel}>
        <Display size="md">{guide.title}</Display>
        <Body size="sm" color={colors.ink3}>
          {targetLabel}
        </Body>
        <Label>Tips</Label>
        <View style={{ gap: space[2] }}>
          {guide.tips.map((tip) => (
            <Body key={tip} size="sm" color={colors.ink2}>
              · {tip}
            </Body>
          ))}
        </View>
        {guide.cameraHint === 'side' ? (
          <Body size="sm" color={colors.ink3}>
            Tip the phone sideways when you are on the floor — use the rotate control on camera.
          </Body>
        ) : null}
        <Chip
          label={skipNextTime ? "Won't show setup again" : 'Remember setup for this move'}
          onPress={() => setSkipNextTime((v) => !v)}
        />
        <Button label="Start counting" variant="success" block onPress={() => void handleStart()} />
        {onSkip ? <Button label="Skip this move" variant="ghost" block onPress={onSkip} /> : null}
      </Panel>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: 'center',
    padding: space[5],
    backgroundColor: colors.bg,
  },
  panel: { gap: space[3] },
});