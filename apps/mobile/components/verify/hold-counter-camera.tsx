// @ts-nocheck — Reanimated 4.7 + RN 0.88 Animated.View typings omit children.
import { Icon } from '@/components/Icon';
import { Body, Button } from '@/components/ui';
import { useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { PoseCameraView, type PoseFrame } from 'expo-mediapipe-pose';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { createHoldCounter } from '@/lib/rep-counting/hold-counter';
import {
  nextCameraUiRotation,
  remapLandmarksForUiRotation,
  type CameraUiRotation,
} from '@/lib/rep-counting/landmark-orientation';
import { mapPoseFrame } from '@/lib/rep-counting/map-expo-pose';
import { normalizePoseLandmarks } from '@/lib/rep-counting/normalize-pose-landmarks';
import type { CameraExerciseType, HoldPhase, Landmark } from '@/lib/rep-counting/types';
import { colors, space } from '@/lib/theme/tokens';

const BRIDGE_INTERVAL_MS = 66;

export interface HoldCounterCameraProps {
  exerciseType: CameraExerciseType;
  target: number;
  onComplete: (amount: number) => void;
  onCancel: () => void;
  initialUiRotation?: CameraUiRotation;
  progressLabel?: string;
}

function formatHoldTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function HoldCounterCamera({
  exerciseType,
  target,
  onComplete,
  onCancel,
  initialUiRotation = 0,
  progressLabel,
}: HoldCounterCameraProps) {
  const insets = useSafeAreaInsets();
  const [permission, requestPermission] = useCameraPermissions();
  const hasPermission = Boolean(permission?.granted);
  const [landmarks, setLandmarks] = useState<Landmark[] | null>(null);
  const [imageSize, setImageSize] = useState({ width: 0, height: 0 });
  const [trackingOk, setTrackingOk] = useState(false);
  const [fullyInFrame, setFullyInFrame] = useState(false);
  const [frameMessage, setFrameMessage] = useState('Get into plank position');
  const [phase, setPhase] = useState<HoldPhase>('waiting');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [countdownRemaining, setCountdownRemaining] = useState(0);
  const [isCameraActive, setIsCameraActive] = useState(true);
  const [uiRotation, setUiRotation] = useState<CameraUiRotation>(initialUiRotation);
  const [poseError, setPoseError] = useState<string | null>(null);

  const holdCounterRef = useRef(createHoldCounter(exerciseType, { endOnBreak: false }));
  const lastElapsedRef = useRef(0);
  const lastCountdownRef = useRef(0);
  const lastPhaseRef = useRef<HoldPhase>('waiting');
  const completeFiredRef = useRef(false);
  const lastBridgeAtRef = useRef(0);
  const uiRotationRef = useRef<CameraUiRotation>(uiRotation);
  uiRotationRef.current = uiRotation;
  const tickFlash = useSharedValue(0);

  const timeBadgeAnimatedStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      tickFlash.value,
      [0, 1],
      [cameraHud.surface, cameraHud.flashBg],
    ),
    borderColor: interpolateColor(
      tickFlash.value,
      [0, 1],
      [cameraHud.border, cameraHud.flashBorder],
    ),
    transform: [{ scale: 1 + tickFlash.value * 0.06 }],
  }));

  useEffect(() => {
    setIsCameraActive(false);
    const timer = setTimeout(() => setIsCameraActive(true), 50);
    return () => clearTimeout(timer);
  }, [uiRotation]);

  useEffect(() => {
    holdCounterRef.current = createHoldCounter(exerciseType, { endOnBreak: false });
    completeFiredRef.current = false;
    lastElapsedRef.current = 0;
    lastCountdownRef.current = 0;
    lastPhaseRef.current = 'waiting';
    setElapsedSeconds(0);
    setCountdownRemaining(0);
    setPhase('waiting');
    setLandmarks(null);
    setImageSize({ width: 0, height: 0 });
    setTrackingOk(false);
    setFullyInFrame(false);
    setFrameMessage('Get into plank position');
    setPoseError(null);
  }, [exerciseType]);

  useEffect(() => {
    if (target <= 0 || elapsedSeconds < target || completeFiredRef.current) return;
    completeFiredRef.current = true;
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onComplete(elapsedSeconds);
  }, [elapsedSeconds, onComplete, target]);

  useEffect(() => {
    if (!hasPermission) {
      void requestPermission();
    }
  }, [hasPermission, requestPermission]);

  const handlePoseResult = useCallback(
    (pose: Landmark[], nextImageSize: { width: number; height: number }) => {
      const normalized = normalizePoseLandmarks(pose);
      const forCounting = remapLandmarksForUiRotation(normalized, uiRotationRef.current);
      const snapshot = holdCounterRef.current.processFrame(forCounting);
      setLandmarks(normalized);
      setImageSize(nextImageSize);
      setTrackingOk(snapshot.trackingOk);
      setFullyInFrame(snapshot.fullyInFrame);
      setFrameMessage(snapshot.frameMessage);
      setPhase(snapshot.phase);
      setElapsedSeconds(snapshot.elapsedSeconds);
      setCountdownRemaining(snapshot.countdownRemaining);

      if (snapshot.countdownRemaining !== lastCountdownRef.current) {
        if (snapshot.phase === 'countdown' && snapshot.countdownRemaining > 0) {
          void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        lastCountdownRef.current = snapshot.countdownRemaining;
      }

      if (snapshot.phase === 'holding' && lastPhaseRef.current !== 'holding') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      lastPhaseRef.current = snapshot.phase;

      if (snapshot.elapsedSeconds > lastElapsedRef.current) {
        lastElapsedRef.current = snapshot.elapsedSeconds;
        tickFlash.value = 0;
        tickFlash.value = withSequence(
          withTiming(1, { duration: 90 }),
          withTiming(0, { duration: 280 }),
        );
        if (snapshot.elapsedSeconds === target) {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        } else {
          void Haptics.selectionAsync();
        }
      }
    },
    [target, tickFlash],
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
        setFrameMessage('Get into plank position');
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
          Camera permission is required to time your hold.
        </Body>
        <Button label="Allow camera" variant="surface" onPress={() => void requestPermission()} />
        <Button label="Cancel" variant="ghost" onPress={onCancel} />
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

  const holdFinished = phase === 'finished';
  const showWarning =
    !holdFinished && (phase === 'waiting' || phase === 'paused' || !fullyInFrame || !trackingOk);
  const targetMet = elapsedSeconds >= target;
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

              <Animated.View
                style={[
                  hud.metricBadge,
                  compact ? hud.metricBadgeCompact : undefined,
                  timeBadgeAnimatedStyle,
                ] as any}
              >
                <Text style={[hud.metricLabel, compact ? hud.metricLabelCompact : undefined]}>Hold</Text>
                <Text
                  style={[
                    hud.metricValue,
                    compact ? hud.metricValueCompact : undefined,
                    targetMet ? { color: cameraHud.success } : undefined,
                  ]}
                >
                  {formatHoldTime(elapsedSeconds)}
                </Text>
                <Text style={[hud.metricSub, compact ? hud.metricSubCompact : undefined]}>
                  / {formatHoldTime(target)}
                </Text>
              </Animated.View>
            </View>

            <View
              style={[
                hud.hudBottom,
                compact ? hud.hudBottomCompact : undefined,
                { bottom: bottomInset },
              ]}
            >
              {holdFinished ? (
                <View style={[hud.statusCard, compact ? hud.statusCardCompact : undefined]}>
                  <Text style={[hud.statusText, compact ? hud.statusTextCompact : undefined]}>
                    {frameMessage || 'Hold complete'}
                  </Text>
                </View>
              ) : phase === 'countdown' ? (
                <View style={[hud.countdownBadge, compact ? hud.countdownBadgeCompact : undefined]}>
                  <Text
                    style={[hud.countdownValue, compact ? hud.countdownValueCompact : undefined]}
                  >
                    {countdownRemaining}
                  </Text>
                  <Text
                    style={[hud.countdownLabel, compact ? hud.countdownLabelCompact : undefined]}
                  >
                    Get ready
                  </Text>
                </View>
              ) : phase === 'resuming' ? (
                <View style={[hud.statusCard, compact ? hud.statusCardCompact : undefined]}>
                  <Text style={[hud.statusText, compact ? hud.statusTextCompact : undefined]}>
                    {frameMessage || `Hold steady — restarting in ${countdownRemaining}s`}
                  </Text>
                </View>
              ) : showWarning ? (
                <View style={[hud.warningCard, compact ? hud.warningCardCompact : undefined]}>
                  <Text
                    style={[hud.warningText, compact ? hud.warningTextCompact : undefined]}
                    numberOfLines={2}
                  >
                    {frameMessage || (phase === 'paused' ? 'Resume your plank' : 'Get into plank')}
                  </Text>
                </View>
              ) : (
                <View style={[hud.statusCard, compact ? hud.statusCardCompact : undefined]}>
                  <Text style={[hud.statusText, compact ? hud.statusTextCompact : undefined]}>
                    {targetMet ? 'Target reached — finishing…' : 'Holding — stay steady'}
                  </Text>
                </View>
              )}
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
});
