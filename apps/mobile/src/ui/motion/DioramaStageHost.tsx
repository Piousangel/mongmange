// Mongmangi v4 Phase A — DioramaStageHost (Zero-Coupling Stage-Ready Motion Slot Adapter).
// - Renders existing verified static-art losslessly by default (100% preserved until Hero Proof approval).
// - Supports manifest/feature-flag hot-swap to 'lottie' | 'rive' | 'layered-diorama' (<= 0.45Hz calm breath).
// - Enforces immediate halt under reduceMotion, quietRestMode, or K3 109 crisisHalted (0ms stop).
import { useEffect, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  type ImageSourcePropType,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { MIDS_DURATIONS } from '../../design-system';
import {
  resolveMotionStageSlot,
  type DioramaStageId,
  type MotionStageSlotSpec,
} from './MotionAssetManifest';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithRepeat,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from './reanimatedSafe';

export interface LayeredDioramaPlane {
  readonly source: ImageSourcePropType;
  readonly depth: number;
}

export interface FutureMotionSlotRenderProps {
  readonly stageId: DioramaStageId;
  readonly paused: boolean;
}

export interface DioramaStageHostProps {
  readonly stageId: DioramaStageId;
  readonly staticSource: ImageSourcePropType;
  readonly manifestOverride?: Partial<MotionStageSlotSpec>;
  readonly layeredSources?: readonly LayeredDioramaPlane[];
  readonly lottieRenderer?: (props: FutureMotionSlotRenderProps) => ReactNode;
  readonly riveRenderer?: (props: FutureMotionSlotRenderProps) => ReactNode;
  readonly reduceMotion?: boolean;
  readonly quietRestMode?: boolean;
  readonly crisisHalted?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export function DioramaStageHost({
  stageId,
  staticSource,
  manifestOverride,
  layeredSources,
  lottieRenderer,
  riveRenderer,
  reduceMotion = false,
  quietRestMode = false,
  crisisHalted = false,
  style,
  testID,
}: DioramaStageHostProps) {
  const { resolvedKind, effectiveBreathHz } = resolveMotionStageSlot(stageId, manifestOverride);
  const motionHalted = Boolean(reduceMotion || quietRestMode || crisisHalted);
  const breathProgress = useSafeSharedValue<number>(0);

  const halfCycleMs = Math.max(
    MIDS_DURATIONS.dioramaBreathHalf,
    Math.round(500 / Math.max(0.1, effectiveBreathHz)),
  );

  useEffect(() => {
    if (resolvedKind !== 'layered-diorama' || motionHalted) {
      safeCancelAnimation(breathProgress);
      breathProgress.value = 0;
      return () => {
        safeCancelAnimation(breathProgress);
      };
    }
    breathProgress.value = safeWithRepeat(
      safeWithTiming(1, { duration: halfCycleMs }),
      -1,
      true,
    );
    return () => {
      safeCancelAnimation(breathProgress);
    };
  }, [breathProgress, halfCycleMs, motionHalted, resolvedKind]);

  const breathLayerStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [
        { scale: 1 + breathProgress.value * 0.012 },
        { translateY: -breathProgress.value * 2 },
      ],
    };
  });

  const hostTestId = testID ?? `v4-diorama-stage-${stageId}`;

  if (resolvedKind === 'lottie' && lottieRenderer) {
    return (
      <View pointerEvents="none" style={[styles.host, style]} testID={hostTestId}>
        {lottieRenderer({ stageId, paused: motionHalted })}
      </View>
    );
  }

  if (resolvedKind === 'rive' && riveRenderer) {
    return (
      <View pointerEvents="none" style={[styles.host, style]} testID={hostTestId}>
        {riveRenderer({ stageId, paused: motionHalted })}
      </View>
    );
  }

  if (resolvedKind === 'layered-diorama' && layeredSources && layeredSources.length > 0) {
    return (
      <View pointerEvents="none" style={[styles.host, style]} testID={hostTestId}>
        {layeredSources.map((plane, idx) => (
          <ReanimatedView
            key={idx}
            style={[styles.fill, plane.depth > 0 ? breathLayerStyle : undefined]}
            testID={`${hostTestId}-layer-${idx}`}
          >
            <Image
              source={plane.source}
              style={styles.fill}
              resizeMode="cover"
              accessibilityIgnoresInvertColors
            />
          </ReanimatedView>
        ))}
      </View>
    );
  }

  // Lossless default: exact verified static-art background preserved
  return (
    <View pointerEvents="none" style={[styles.host, style]} testID={hostTestId}>
      <Image
        source={staticSource}
        style={styles.fill}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
        testID={`${hostTestId}-static`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    overflow: 'hidden',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
});
