// v5.0 Reanimated Parallax Wooden-Lattice Shoji Sliding-Door Transition
// - 2-phase close -> open (320–420ms clamped) + dynamic viewportWidth/2 offset (M-04).
// - Parallax inner wooden lattice muntin bars (`문살`) slide at 1.14x depth speed for authentic Hanok craftsmanship.
// - Synchronizes real `wood_door_slide` acoustic foley + gentle tactile haptics on close & open.
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback starts with `'worklet';`.
import React, { useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import {
  safeEasingInOutSine,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';

export const SLIDING_DOOR_MIN_MS = 320 as const;
export const SLIDING_DOOR_MAX_MS = 420 as const;
export const SLIDING_DOOR_DEFAULT_MS = 360 as const;
export const DOOR_LATTICE_PARALLAX_FACTOR = 1.14 as const;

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

export function computeDoorParallaxOffset(
  progress: number,
  halfWidth: number,
  factor: number = DOOR_LATTICE_PARALLAX_FACTOR,
): number {
  const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const safeHalf = Number.isFinite(halfWidth) && halfWidth > 0 ? halfWidth : 180;
  const safeFactor = Number.isFinite(factor) && factor > 0 ? factor : DOOR_LATTICE_PARALLAX_FACTOR;
  return Math.round((1 - clamped) * safeHalf * safeFactor * 100) / 100;
}

export interface SlidingDoorTransitionProps {
  readonly active: boolean;
  readonly durationMs?: number;
  readonly viewportWidth?: number;
  readonly direction?: 'west' | 'east';
  readonly zoneLabelKo: string;
  readonly onTransitionComplete?: () => void;
}

const LATTICE_ROWS = [0, 1, 2, 3, 4] as const;

export function SlidingDoorTransition({
  active,
  durationMs = SLIDING_DOOR_DEFAULT_MS,
  viewportWidth,
  direction = 'east',
  zoneLabelKo,
  onTransitionComplete,
}: SlidingDoorTransitionProps) {
  const dims = useWindowDimensions();
  const halfWidth = computeDoorHalfWidth(viewportWidth ?? dims.width);

  const safeDuration = clampDoorTransitionMs(durationMs);
  const halfDuration = Math.round(safeDuration / 2);
  const progress = useSafeSharedValue(active ? 1 : 0);
  const halfWidthSv = useSafeSharedValue(halfWidth);
  const dirBiasSv = useSafeSharedValue(direction === 'west' ? -1 : 1);

  useEffect(() => {
    halfWidthSv.value = halfWidth;
  }, [halfWidth, halfWidthSv]);

  useEffect(() => {
    dirBiasSv.value = direction === 'west' ? -1 : 1;
  }, [dirBiasSv, direction]);

  useEffect(() => {
    if (!active) {
      progress.value = safeWithTiming(0, { duration: halfDuration });
      return;
    }
    void playFoley('wood_door_slide', { loop: false });
    void triggerTactileHaptic('soft');
    // Phase 1: Close wooden shoji leaves toward center (0 -> 1)
    progress.value = safeWithTimingEased(1, { duration: halfDuration, easing: safeEasingInOutSine });
    // Phase 2: Slide leaves back open (1 -> 0) with gentle reveal haptic
    const openTimer = setTimeout(() => {
      void triggerTactileHaptic('light');
      progress.value = safeWithTimingEased(0, {
        duration: safeDuration - halfDuration,
        easing: safeEasingInOutSine,
      });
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

  // Parallax wooden muntin lattice (`문살`) shifts faster than the hanji panel for tactile depth
  const leftLatticeStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const parallaxDrift = (1 - progress.value) * -halfWidthSv.value * 0.14 + dirBiasSv.value * (1 - progress.value) * 6;
    return {
      transform: [{ translateX: parallaxDrift }],
    };
  });

  const rightLatticeStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const parallaxDrift = (1 - progress.value) * halfWidthSv.value * 0.14 + dirBiasSv.value * (1 - progress.value) * 6;
    return {
      transform: [{ translateX: parallaxDrift }],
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
      <ReanimatedView testID="sliding-door-leaf-left" style={[styles.leaf, styles.leftLeaf, leftLeafStyle]}>
        <ReanimatedView testID="sliding-door-lattice-left" style={[styles.latticeWrap, leftLatticeStyle]}>
          <View style={styles.latticeVerticalBarLeft} />
          <View style={styles.latticeVerticalBarCenter} />
          <View style={styles.latticeVerticalBarRight} />
          {LATTICE_ROWS.map((row) => (
            <View key={`l-${row}`} style={[styles.latticeHorizontalBar, { top: `${14 + row * 18}%` }]} />
          ))}
        </ReanimatedView>
        <View style={[styles.doorHandle, styles.doorHandleLeft]} />
      </ReanimatedView>

      <ReanimatedView testID="sliding-door-leaf-right" style={[styles.leaf, styles.rightLeaf, rightLeafStyle]}>
        <ReanimatedView testID="sliding-door-lattice-right" style={[styles.latticeWrap, rightLatticeStyle]}>
          <View style={styles.latticeVerticalBarLeft} />
          <View style={styles.latticeVerticalBarCenter} />
          <View style={styles.latticeVerticalBarRight} />
          {LATTICE_ROWS.map((row) => (
            <View key={`r-${row}`} style={[styles.latticeHorizontalBar, { top: `${14 + row * 18}%` }]} />
          ))}
        </ReanimatedView>
        <View style={[styles.doorHandle, styles.doorHandleRight]} />
      </ReanimatedView>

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
    backgroundColor: '#F2E7D3',
    borderColor: '#7A5636',
    borderWidth: 3,
    overflow: 'hidden',
  },
  leftLeaf: {
    left: 0,
    borderRightWidth: 4,
  },
  rightLeaf: {
    right: 0,
    borderLeftWidth: 4,
  },
  latticeWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  latticeVerticalBarLeft: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '26%',
    width: 3,
    backgroundColor: 'rgba(139, 100, 62, 0.58)',
  },
  latticeVerticalBarCenter: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '52%',
    width: 3,
    backgroundColor: 'rgba(139, 100, 62, 0.58)',
  },
  latticeVerticalBarRight: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: '78%',
    width: 3,
    backgroundColor: 'rgba(139, 100, 62, 0.58)',
  },
  latticeHorizontalBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: 'rgba(139, 100, 62, 0.54)',
  },
  doorHandle: {
    position: 'absolute',
    top: '48%',
    width: 10,
    height: 28,
    borderRadius: 5,
    backgroundColor: '#69472B',
    borderWidth: 1,
    borderColor: '#B59066',
  },
  doorHandleLeft: {
    right: 10,
  },
  doorHandleRight: {
    left: 10,
  },
  labelPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: 'rgba(54, 41, 29, 0.86)',
    borderWidth: 1,
    borderColor: 'rgba(218, 189, 148, 0.45)',
  },
  labelText: {
    color: '#FBF6EC',
    fontSize: 13,
    fontWeight: '600',
  },
});
