import type { Exercise } from '@hub/shared';
import { getCameraExerciseType, getCameraTrackingMode, supportsCameraRepCounting } from '@/lib/rep-counting/exercise-registry';

export type HubVerifyMove = {
  /** Stable key for progress (name + index). */
  id: string;
  name: string;
  unit: 'reps' | 'seconds';
  target: number;
  sets: number;
  cameraType: NonNullable<ReturnType<typeof getCameraExerciseType>>;
};

/** Coach strength moves that the phone camera can verify. */
export function cameraMovesFromPlan(exercises: Exercise[]): HubVerifyMove[] {
  const out: HubVerifyMove[] = [];
  exercises.forEach((ex, index) => {
    if (!supportsCameraRepCounting(ex.name)) return;
    const cameraType = getCameraExerciseType(ex.name)!;
    const mode = getCameraTrackingMode(cameraType);
    const perSet = mode === 'hold' ? (ex.seconds ?? 30) : (ex.reps ?? 10);
    out.push({
      id: `${ex.name}-${index}`,
      name: ex.name,
      unit: mode === 'hold' ? 'seconds' : 'reps',
      target: perSet * Math.max(1, ex.sets),
      sets: ex.sets,
      cameraType,
    });
  });
  return out;
}

export function exerciseUnitForCamera(name: string): 'reps' | 'seconds' | null {
  const type = getCameraExerciseType(name);
  if (!type) return null;
  return getCameraTrackingMode(type) === 'hold' ? 'seconds' : 'reps';
}
