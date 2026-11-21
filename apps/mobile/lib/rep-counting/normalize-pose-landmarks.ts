import type { Landmark } from '@/lib/rep-counting/types';

/**
 * expo-mediapipe-pose already delivers landmarks in the mirrored, orientation-
 * corrected capture space that matches its preview. Do not swap axes here —
 * an x/y swap turns shoulders into a vertical line on portrait phones.
 */
export function normalizePoseLandmarks(landmarks: Landmark[]): Landmark[] {
  return landmarks;
}
