// @ts-nocheck
import { Fragment, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, Line, LinearGradient, Stop } from 'react-native-svg';

import { projectLandmarkToView } from '@/lib/rep-counting/map-expo-pose';
import {
  BODY_LANDMARK_INDICES,
  MIN_LANDMARK_VISIBILITY,
  POSE_CONNECTIONS,
} from '@/lib/rep-counting/pose-landmarks';
import type { Landmark } from '@/lib/rep-counting/types';
import { colors, tokenTheme } from '@/lib/theme/tokens';

const FADE_IN_MS = 320;
const FADE_OUT_MS = 280;
const VIS_SOFT_START = MIN_LANDMARK_VISIBILITY - 0.18;
const VIS_SOFT_END = MIN_LANDMARK_VISIBILITY + 0.22;

const moss = tokenTheme('moss');
const pine = tokenTheme('pine');

interface PoseSkeletonOverlayProps {
  landmarks: Landmark[] | null;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  /** When false, hide the skeleton (e.g. body not fully in frame). */
  active?: boolean;
}

function visibilityOpacity(visibility: number): number {
  if (visibility <= VIS_SOFT_START) return 0;
  if (visibility >= VIS_SOFT_END) return 1;
  return (visibility - VIS_SOFT_START) / (VIS_SOFT_END - VIS_SOFT_START);
}

export function PoseSkeletonOverlay({
  landmarks,
  width,
  height,
  imageWidth,
  imageHeight,
  active = true,
}: PoseSkeletonOverlayProps) {
  const [displayLandmarks, setDisplayLandmarks] = useState<Landmark[] | null>(null);
  const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const opacity = useSharedValue(0);

  const hasLivePose = !!landmarks && landmarks.length > 0;
  const canLayout = width > 0 && height > 0 && imageWidth > 0 && imageHeight > 0;
  const shouldShow = hasLivePose && canLayout && active;

  useEffect(() => {
    if (shouldShow) {
      setDisplayLandmarks(landmarks);
    }
  }, [shouldShow, landmarks]);

  useEffect(() => {
    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
      hideTimeoutRef.current = null;
    }

    if (shouldShow) {
      opacity.value = withTiming(1, {
        duration: FADE_IN_MS,
        easing: Easing.out(Easing.cubic),
      });
      return;
    }

    opacity.value = withTiming(0, {
      duration: FADE_OUT_MS,
      easing: Easing.in(Easing.cubic),
    });
    hideTimeoutRef.current = setTimeout(() => {
      setDisplayLandmarks(null);
      hideTimeoutRef.current = null;
    }, FADE_OUT_MS);

    return () => {
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
        hideTimeoutRef.current = null;
      }
    };
  }, [shouldShow, opacity]);

  const fadeStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  if (!displayLandmarks || !canLayout) {
    return null;
  }

  const image = { width: imageWidth, height: imageHeight };
  const view = { width, height };

  function toPoint(landmark: Landmark) {
    return projectLandmarkToView(landmark, image, view);
  }

  const bodyLandmarks = BODY_LANDMARK_INDICES.map((index) => ({
    index,
    landmark: displayLandmarks[index],
  })).filter(
    (entry): entry is { index: number; landmark: Landmark } =>
      !!entry.landmark && visibilityOpacity(entry.landmark.visibility) > 0,
  );

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, fadeStyle] as any}>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="hubBone" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={moss.deep} stopOpacity="1" />
            <Stop offset="100%" stopColor={pine.deep} stopOpacity="1" />
          </LinearGradient>
          <LinearGradient id="hubJoint" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor={moss.tint} stopOpacity="1" />
            <Stop offset="100%" stopColor={colors.starGold} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {POSE_CONNECTIONS.map(([from, to]) => {
          const a = displayLandmarks[from];
          const b = displayLandmarks[to];
          if (!a || !b) return null;

          const boneOpacity = Math.min(
            visibilityOpacity(a.visibility),
            visibilityOpacity(b.visibility),
          );
          if (boneOpacity <= 0) return null;

          const start = toPoint(a);
          const end = toPoint(b);

          return (
            <Fragment key={`bone-${from}-${to}`}>
              <Line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke={moss.tint}
                strokeWidth={6}
                strokeLinecap="round"
                opacity={0.28 * boneOpacity}
              />
              <Line
                x1={start.x}
                y1={start.y}
                x2={end.x}
                y2={end.y}
                stroke="url(#hubBone)"
                strokeWidth={3}
                strokeLinecap="round"
                opacity={0.92 * boneOpacity}
              />
            </Fragment>
          );
        })}

        {bodyLandmarks.map(({ index, landmark }) => {
          const point = toPoint(landmark);
          const jointOpacity = visibilityOpacity(landmark.visibility);

          return (
            <Fragment key={`joint-${index}`}>
              <Circle cx={point.x} cy={point.y} r={9} fill={pine.deep} opacity={0.22 * jointOpacity} />
              <Circle
                cx={point.x}
                cy={point.y}
                r={6.5}
                stroke={moss.tint}
                strokeWidth={1.5}
                fill="none"
                opacity={0.85 * jointOpacity}
              />
              <Circle cx={point.x} cy={point.y} r={4.5} fill="url(#hubJoint)" opacity={jointOpacity} />
            </Fragment>
          );
        })}
      </Svg>
    </Animated.View>
  );
}
