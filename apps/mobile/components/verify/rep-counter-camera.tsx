// @ts-nocheck — Reanimated 4.7 + RN 0.88 Animated.View typings omit children.
import { Icon } from '@/components/Icon';
import { Body, Button } from '@/components/ui';
import { useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { PoseCameraView, type PoseFrame } from 'expo-mediapipe-pose';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolateColor,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { cameraHud, cameraHudStyles as hud } from '@/components/verify/camera-hud-styles';
import { CameraSidewaysStage } from '@/components/verify/camera-sideways-stage';
import { PoseSkeletonOverlay } from '@/components/verify/pose-skeleton-overlay';
import {
  nextCameraUiRotation,
  remapLandmarksForUiRotation,
  type CameraUiRotation,
} from '@/lib/rep-counting/landmark-orientation';
import { mapPoseFrame } from '@/lib/rep-counting/map-expo-pose';
import { normalizePoseLandmarks } from '@/lib/rep-counting/normalize-pose-landmarks';
import { createRepCounter } from '@/lib/rep-counting/rep-counter';
import type { CameraExerciseType, Landmark } from '@/lib/rep-counting/types';
import { colors, space } from '@/lib/theme/tokens';

const BRIDGE_INTERVAL_MS = 66;

export interface RepCounterCameraProps {
  exerciseType: CameraExerciseType;
  target: number;
  onComplete: (amount: number) => void;
  onCancel: () => void;
  initialUiRotation?: CameraUiRotation;
  progressLabel?: string;
}

function frameHintFor(type: CameraExerciseType): string {
  switch (type) {
    case 'pullup':
      return 'Keep your shoulders and hips in frame';
    case 'pushup':
      return 'Keep your upper body in frame';
    case 'situp':
    case 'crunch':
      return 'Keep your torso and knees in frame';
    case 'plank':
      return 'Get into plank position';
    case 'squat':
      return 'Keep your torso and legs in frame';
    default:
      return 'Step back — keep your full body in frame';
  }
}

export function RepCounterCamera({
  exerciseType,
  target,
  onComplete,
  onCancel,
  initialUiRotation = 0,
  progressLabel,
}: RepCounterCameraProps) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const hasPermission = Boolean(permission?.granted);
  const [landmarks, setLandmarks] = useState<Landmark[] | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [trackingOk, setTrackingOk] = useState(false);
  const [fullyInFrame, setFullyInFrame] = useState(false);
  const [frameMessage, setFrameMessage] = useState(frameHintFor(exerciseType));
  const [repCount, setRepCount] = useState(0);
  const [phase, setPhase] = useState<string>('—');
  const [angle, setAngle] = useState(0);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [uiRotation, setUiRotation] = useState<CameraUiRotation>(initialUiRotation);
  const [showAngleDebug, setShowAngleDebug] = useState(false);
  const [poseError, setPoseError] = useState<string | null>(null);

  const repCounterRef = useRef(createRepCounter(exerciseType));
  const lastRepRef = useRef(0);
  const lastBridgeAtRef = useRef(0);
  const completeFiredRef = useRef(false);
  const uiRotationRef = useRef<CameraUiRotation>(uiRotation);
  uiRotationRef.current = uiRotation;
  const exerciseTypeRef = useRef(exerciseType);
  exerciseTypeRef.current = exerciseType;
  const repFlash = useSharedValue(0);

  useEffect(() => {
    setIsCameraActive(false);
    const timer = setTimeout(() => setIsCameraActive(true), 50);
    return () => clearTimeout(timer);
  }, [uiRotation]);

  const repBadgeAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      repFlash.value,
      [0, 1],
      [cameraHud.surface, cameraHud.flashBg],
    ),
    borderColor: interpolateColor(
      repFlash.value,
      [0, 1],
      [cameraHud.border, cameraHud.flashBorder],
    ),
    transform: [{ scale: 1 + repFlash.value * 0.08 }],
  }));

  const repValueAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(repFlash.value, [0, 1], [cameraHud.text, colors.paper]),
  }));

  useEffect(() => {
    const counter = createRepCounter(exerciseType);
    repCounterRef.current = counter;
    lastRepRef.current = 0;
    completeFiredRef.current = false;
    setRepCount(0);
    setPhase('—');
    setAngle(0);
    setLandmarks(null);
    setImageSize({ width: 0, height: 0 });
    setTrackingOk(false);
    setFullyInFrame(false);
    setFrameMessage(frameHintFor(exerciseType));
    setPoseError(null);
  }, [exerciseType]);

  useEffect(() => {
    if (target <= 0 || repCount < target || completeFiredRef.current) return;
    completeFiredRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete(repCount);
  }, [onComplete, repCount, target]);

  useEffect(() => {
    if (!hasPermission) {
      void requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const handlePoseResult = useCallback(
    (pose: Landmark[], nextImageSize: { width: number; height: number }) => {
      const normalized = normalizePoseLandmarks(pose);
      const forCounting = remapLandmarksForUiRotation(normalized, uiRotationRef.current);
      const snapshot = repCounterRef.current.processFrame(forCounting);
      setLandmarks(normalized);
      setImageSize(nextImageSize);
      setTrackingOk(snapshot.trackingOk);
      setFullyInFrame(snapshot.fullyInFrame);
      setFrameMessage(snapshot.frameMessage);
      setRepCount(snapshot.repCount);
      setPhase(snapshot.phase);
      setAngle(Math.round(snapshot.angle));

      if (snapshot.repCount > lastRepRef.current) {
        lastRepRef.current = snapshot.repCount;
        repFlash.value = 0;
        repFlash.value = withSequence(
          withTiming(1, { duration: 120 }),
          withTiming(0, { duration: 450 }),
        );
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    },
    [repFlash],
  );

  const onLandmark = useCallback(
    (frame: PoseFrame) => {
      const now = Date.now();
      if (now - lastBridgeAtRef.current < BRIDGE_INTERVAL_MS) return;
      lastBridgeAtRef.current = now;

      const mapped = mapPoseFrame(frame);
      if (!mapped) {
        setLandmarks(null);
        setTrackingOk(false);
        setFullyInFrame(false);
        setFrameMessage(frameHintFor(exerciseTypeRef.current));
        return;
      }
      handlePoseResult(mapped.landmarks, {
        width: mapped.imageWidth,
        height: mapped.imageHeight,
      });
    },
    [handlePoseResult],
  );

  if (!hasPermission) {
    return (
      <View style={styles.centered}>
        <Body color={colors.paper} align="center">
          Camera permission is required to count reps.
        </Body>
        <View style={styles.permissionActions}>
          <Button label="Allow camera" variant="surface" onPress={() => void requestPermission()} block />
          <Button label="Open Settings" variant="ghost" onPress={() => void Linking.openSettings()} block />
          <Button label="Cancel" variant="ghost" onPress={onCancel} block />
        </View>
      </View>
    );
  }

  if (poseError) {
    return (
      <View style={styles.centered}>
        <Body color={colors.paper} align="center">
          {poseError}
        </Body>
        <Button label="Go back" variant="surface" onPress={onCancel} />
      </View>
    );
  }

  const topInset = Math.max(insets.top, 12) + 8;
  const bottomInset = Math.max(insets.bottom, 12) + 12;

  return (
    <CameraSidewaysStage
      rotation={uiRotation}
      camera={({ width, height }) => (
        <>
          <PoseCameraView
            style={StyleSheet.absoluteFill}
            cameraFacing="front"
            isActive={isCameraActive}
            frameLimit={15}
            callbackFps={15}
            skeleton={false}
            onLandmark={onLandmark}
            onInferenceError={(failure) => {
              setPoseError(`Pose camera error (${failure.code}). Try again or rebuild the app.`);
            }}
          />
          <PoseSkeletonOverlay
            landmarks={landmarks}
            width={width}
            height={height}
            imageWidth={imageSize.width}
            imageHeight={imageSize.height}
            active={fullyInFrame && trackingOk}
          />
        </>
      )}
      hud={({ rotation }) => {
        const compact = rotation !== 0;
        return (
          <>
            <Pressable
              style={[hud.cancelBtn, { top: topInset }]}
              onPress={onCancel}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cancel verified session"
            >
              <Icon name="close" size={22} color={cameraHud.text} />
            </Pressable>

            {__DEV__ ? (
              <Pressable
                style={[
                  hud.angleDebugBtn,
                  { top: topInset },
                  showAngleDebug ? hud.orientationBtnActive : null,
                ]}
                onPress={() => {
                  setShowAngleDebug((current) => !current);
                  void Haptics.selectionAsync();
                }}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={showAngleDebug ? 'Hide rep angle debug' : 'Show rep angle debug'}
                accessibilityState={{ selected: showAngleDebug }}
              >
                <Icon
                  name="gauge"
                  size={22}
                  color={showAngleDebug ? cameraHud.primaryGlow : cameraHud.text}
                />
              </Pressable>
            ) : null}

            <Pressable
              style={[hud.orientationBtn, { top: topInset }, compact ? hud.orientationBtnActive : undefined]}
              onPress={() => {
                setUiRotation((current) => nextCameraUiRotation(current));
                void Haptics.selectionAsync();
              }}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                compact ? 'Rotate UI upright' : 'Rotate UI sideways for floor exercises'
              }
              accessibilityState={{ selected: compact }}
            >
              <View style={compact ? { transform: [{ rotate: '180deg' }] } : undefined}>
                <Icon
                  name={compact ? 'phone-portrait' : 'phone-landscape'}
                  size={22}
                  color={compact ? cameraHud.primaryGlow : cameraHud.text}
                />
              </View>
            </Pressable>

            <View
              style={[
                hud.hudTop,
                compact ? hud.hudTopCompact : undefined,
                { top: topInset + 52 },
              ]}
            >
              {progressLabel ? (
                <View style={hud.progressPill}>
                  <Text style={hud.progressText} numberOfLines={1}>
                    {progressLabel}
                  </Text>
                </View>
              ) : null}

              {!fullyInFrame || !trackingOk ? (
                <View style={[hud.warningCard, compact ? hud.warningCardCompact : undefined]}>
                  <Text
                    style={[hud.warningText, compact ? hud.warningTextCompact : undefined]}
                    numberOfLines={2}
                  >
                    {frameMessage || (!fullyInFrame ? 'Keep joints in frame' : 'Get into position')}
                  </Text>
                </View>
              ) : showAngleDebug ? (
                <View style={[hud.secondaryBadge, compact ? hud.secondaryBadgeCompact : undefined]}>
                  <Text style={hud.secondaryLabel}>Angle</Text>
                  <Text style={[hud.secondaryValue, compact ? hud.secondaryValueCompact : undefined]}>
                    {angle}°
                  </Text>
                  <Text
                    style={[hud.secondaryCaption, compact ? hud.secondaryCaptionCompact : undefined]}
                  >
                    {phase}
                  </Text>
                </View>
              ) : null}
            </View>

            <View
              style={[
                hud.hudBottom,
                compact ? hud.hudBottomCompact : undefined,
                { bottom: bottomInset },
              ]}
            >
              <Animated.View
                style={[
                  hud.metricBadge,
                  compact ? hud.metricBadgeCompact : undefined,
                  repBadgeAnimatedStyle,
                ] as any}
              >
                <Text style={[hud.metricLabel, compact ? hud.metricLabelCompact : undefined]}>Goal</Text>
                <Animated.Text
                  style={[
                    hud.metricValue,
                    compact ? hud.metricValueCompact : undefined,
                    repValueAnimatedStyle,
                  ] as any}
                >
                  {`${repCount} / ${target}`}
                </Animated.Text>
              </Animated.View>
            </View>
          </>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space[6],
    backgroundColor: colors.ink,
    gap: space[4],
  },
  permissionActions: { width: '100%', maxWidth: 320, gap: space[2] },
});
