import type { PoseFrame } from 'expo-mediapipe-pose';

import type { Landmark } from '@/lib/rep-counting/types';

export interface MappedPoseFrame {
  landmarks: Landmark[];
  /** Capture buffer size from the native frame (used for aspect-fill overlay). */
  imageWidth: number;
  imageHeight: number;
}

/** Map expo-mediapipe-pose BlazePose landmarks into the hub Landmark[] shape. */
export function mapPoseFrame(frame: PoseFrame): MappedPoseFrame | null {
  const raw = frame.landmarks;
  if (!Array.isArray(raw) || raw.length < 33) return null;

  const imageWidth = frame.additionalData?.width ?? 0;
  const imageHeight = frame.additionalData?.height ?? 0;
  if (!(imageWidth > 0 && imageHeight > 0)) return null;

  return {
    imageWidth,
    imageHeight,
    landmarks: raw.map((point) => ({
      x: point.x,
      y: point.y,
      z: point.z,
      visibility: typeof point.visibility === 'number' ? point.visibility : 1,
    })),
  };
}

/**
 * Project a normalized image-space landmark into the camera preview view.
 * Matches expo-mediapipe-pose's aspect-fill (`resizeAspectFill`) mapping.
 */
export function projectLandmarkToView(
  landmark: Pick<Landmark, 'x' | 'y'>,
  image: { width: number; height: number },
  view: { width: number; height: number },
): { x: number; y: number } {
  const scale = Math.max(view.width / image.width, view.height / image.height);
  return {
    x: landmark.x * image.width * scale + (view.width - image.width * scale) / 2,
    y: landmark.y * image.height * scale + (view.height - image.height * scale) / 2,
  };
}
