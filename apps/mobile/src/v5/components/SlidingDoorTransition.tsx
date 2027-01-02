// v5.0 Reanimated Shoji/Wooden Sliding-Door Transition (M-04: 2-phase close->open 320–420ms + dynamic viewportWidth/2 offset)
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';

export const SLIDING_DOOR_MIN_MS = 320 as const;
export const SLIDING_DOOR_MAX_MS = 420 as const;
export const SLIDING_DOOR_DEFAULT_MS = 360 as const;

export function clampDoorTransitionMs(ms: number | undefined): number {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return SLIDING_DOOR_DEFAULT_MS;
  return Math.max(SLIDING_DOOR_MIN_MS, Math.min(SLIDING_DOOR_MAX_MS, Math.round(ms)));
}

export function computeDoorHalfWidth(viewportWidth: number | undefined): number {
  const safe =
    typeof viewportWidth === 'number' && Number.isFinite(viewportWidth) && viewportWidth > 0
      ? viewportWidth
      : 360;
  return Math.ceil(safe / 2);
}

export interface SlidingDoorTransitionProps {
  readonly active: boolean;
  readonly durationMs?: number;
  readonly viewportWidth?: number;
  readonly zoneLabelKo: string;
  readonly onTransitionComplete?: () => void;
}

export function SlidingDoorTransition({
  active,
  durationMs = SLIDING_DOOR_DEFAULT_MS,
  viewportWidth,
  zoneLabelKo,
  onTransitionComplete,
}: SlidingDoorTransitionProps) {
  const dims = useWindowDimensions();
  const halfWidth = computeDoorHalfWidth(viewportWidth ?? dims.width);

  const safeDuration = clampDoorTransitionMs(durationMs);
  const halfDuration = Math.round(safeDuration / 2);
  const progress = useSafeSharedValue(active ? 1 : 0);
  const halfWidthSv = useSafeSharedValue(halfWidth);

  useEffect(() => {
    halfWidthSv.value = halfWidth;
  }, [halfWidth, halfWidthSv]);

  useEffect(() => {
    if (!active) {
      progress.value = safeWithTiming(0, { duration: halfDuration });
      return;
    }
    void playFoley('wood_door_slide', { loop: false });
    // Phase 1: Close leaves toward center (0 -> 1)
    progress.value = safeWithTiming(1, { duration: halfDuration });
    // Phase 2: Slide leaves back open (1 -> 0) to reveal the destination room cleanly
    const openTimer = setTimeout(() => {
      progress.value = safeWithTiming(0, { duration: safeDuration - halfDuration });
    }, halfDuration);
    const doneTimer = setTimeout(() => {
      onTransitionComplete?.();
    }, safeDuration);
    return () => {
      clearTimeout(openTimer);
      clearTimeout(doneTimer);
    };
  }, [active, halfDuration, safeDuration, onTransitionComplete, progress]);

  const leftLeafStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: progress.value,
      transform: [{ translateX: (1 - progress.value) * -halfWidthSv.value }],
    };
  });

  const rightLeafStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: progress.value,
      transform: [{ translateX: (1 - progress.value) * halfWidthSv.value }],
    };
  });

  if (!active) return null;

  return (
    <View
      testID="sliding-door-transition"
      pointerEvents="none"
      style={styles.overlay}
      accessibilityElementsHidden
    >
      <ReanimatedView style={[styles.leaf, styles.leftLeaf, leftLeafStyle]} />
      <ReanimatedView style={[styles.leaf, styles.rightLeaf, rightLeafStyle]} />
      <View style={styles.labelPill}>
        <Text style={styles.labelText}>{zoneLabelKo}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 30,
  },
  leaf: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: '50%',
    backgroundColor: '#EFE4D0',
    borderColor: '#8B6847',
    borderWidth: 2,
  },
  leftLeaf: {
    left: 0,
  },
  rightLeaf: {
    right: 0,
  },
  labelPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(54, 41, 29, 0.82)',
  },
  labelText: {
    color: '#FBF6EC',
    fontSize: 13,
    fontWeight: '600',
  },
});
