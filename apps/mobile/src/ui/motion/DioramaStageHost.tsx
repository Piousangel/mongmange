// Mongmangi v4.1 Stage 1B — DioramaStageHost (60fps UI-Thread SharedValue Parallax, +8dp Overbleed, 0ms Halt).
// - Renders Phase B native 9:16 real wool-felt diorama plates with distortion-free cover framing and +8dp overbleed
//   on every depth > 0 layer (zero edge gap during <=0.35Hz breathing & +-4dp touch parallax).
// - Supports direct Reanimated SharedValue parallax injection (0 JS React re-renders during drag, MEDIUM-1 fix).
// - Preserves spring velocity continuity on retarget; calls cancelAnimation strictly on motionHalted or unmount.
import { useEffect, type ReactNode } from 'react';
import {
  Image,
  StyleSheet,
  View,
  useWindowDimensions,
  type ImageSourcePropType,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { MIDS_DURATIONS } from '../../design-system';
import {
  resolveMotionStageSlot,
  type DioramaAssetDimensions,
  type DioramaFocalPoint,
  type DioramaStageId,
  type MotionStageSlotSpec,
} from './MotionAssetManifest';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithRepeat,
  safeWithSpring,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
  type SafeSharedValue,
} from './reanimatedSafe';

/** Maximum calm organic breathing scale delta (1.000 <-> 1.012). */
export const DIORAMA_BREATH_SCALE_DELTA = 0.012 as const;
/** Maximum touch/pet reactive parallax drift in dp (+-4dp). */
export const DIORAMA_MAX_PARALLAX_DP = 4 as const;
/** Minimum overbleed margin (dp) on all 4 edges for depth > 0 layers so motion never exposes edge seams. */
export const DIORAMA_OVERBLEED_DP = 8 as const;

export const DIORAMA_PARALLAX_SPRING_CONFIG = {
  damping: 22,
  stiffness: 180,
  mass: 0.9,
} as const;

export interface LayeredDioramaPlane {
  readonly source: ImageSourcePropType;
  readonly depth: number;
}

export interface DioramaParallaxOffset {
  readonly x: number;
  readonly y: number;
}

export type DioramaSourceDimensions = DioramaAssetDimensions;

export interface FocalCoverFrame {
  readonly width: number;
  readonly height: number;
  readonly left: number;
  readonly top: number;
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
  readonly focalPoint?: DioramaFocalPoint;
  readonly sourceDimensions?: DioramaSourceDimensions;
  readonly parallaxOffset?: DioramaParallaxOffset;
  readonly parallaxXShared?: SafeSharedValue<number>;
  readonly parallaxYShared?: SafeSharedValue<number>;
  readonly lottieRenderer?: (props: FutureMotionSlotRenderProps) => ReactNode;
  readonly riveRenderer?: (props: FutureMotionSlotRenderProps) => ReactNode;
  readonly reduceMotion?: boolean;
  readonly quietRestMode?: boolean;
  readonly crisisHalted?: boolean;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** Clamps interactive parallax drift strictly within [-4dp, +4dp] (fail-safe 0 on NaN/Infinity). */
export function clampParallaxOffset(raw: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 0;
  return Math.max(-DIORAMA_MAX_PARALLAX_DP, Math.min(DIORAMA_MAX_PARALLAX_DP, raw));
}

/**
 * Computes distortion-free uniform-scale cover framing anchored on focalPoint with optional edge overbleed.
 * When overbleedDp >= 8, guarantees the image covers [-overbleedDp, viewport + overbleedDp] on both axes
 * with 0.000% aspect distortion so +-4dp parallax and 1.012x breath never expose any empty edge.
 */
export function computeFocalCoverFrame(
  viewportW: number,
  viewportH: number,
  sourceW: number,
  sourceH: number,
  focalPoint: DioramaFocalPoint,
  overbleedDp = 0,
): FocalCoverFrame {
  const safeVw = Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 390;
  const safeVh = Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 844;
  const safeSw = Number.isFinite(sourceW) && sourceW > 0 ? sourceW : 1080;
  const safeSh = Number.isFinite(sourceH) && sourceH > 0 ? sourceH : 1920;
  const fx = Number.isFinite(focalPoint.x) ? Math.max(0, Math.min(1, focalPoint.x)) : 0.5;
  const fy = Number.isFinite(focalPoint.y) ? Math.max(0, Math.min(1, focalPoint.y)) : 0.5;
  const bleed = Number.isFinite(overbleedDp) && overbleedDp > 0 ? overbleedDp : 0;

  const targetW = safeVw + bleed * 2;
  const targetH = safeVh + bleed * 2;
  const scale = Math.max(targetW / safeSw, targetH / safeSh);
  const width = Math.round(safeSw * scale * 10) / 10;
  const height = Math.round(safeSh * scale * 10) / 10;

  const minLeft = safeVw + bleed - width;
  const maxLeft = -bleed;
  const minTop = safeVh + bleed - height;
  const maxTop = -bleed;

  const rawLeft = safeVw * 0.5 - fx * width;
  const rawTop = safeVh * 0.5 - fy * height;
  const left = Math.round(Math.max(minLeft, Math.min(maxLeft, rawLeft)) * 10) / 10;
  const top = Math.round(Math.max(minTop, Math.min(maxTop, rawTop)) * 10) / 10;
  return { width, height, left, top };
}

interface DioramaPlaneViewProps {
  readonly plane: LayeredDioramaPlane;
  readonly breathProgress: SafeSharedValue<number>;
  readonly parallaxX: SafeSharedValue<number>;
  readonly parallaxY: SafeSharedValue<number>;
  readonly motionHalted: boolean;
  readonly imageStyle: StyleProp<ImageStyle>;
  readonly testID: string;
}

function DioramaPlaneView({
  plane,
  breathProgress,
  parallaxX,
  parallaxY,
  motionHalted,
  imageStyle,
  testID,
}: DioramaPlaneViewProps) {
  const depthFactor = Number.isFinite(plane.depth) ? Math.max(0, Math.min(1, plane.depth)) : 0;

  const animatedPlaneStyle = useSafeAnimatedStyle(() => {
    'worklet';
    if (motionHalted || depthFactor <= 0) {
      return {
        transform: [{ scale: 1 }, { translateX: 0 }, { translateY: 0 }],
      };
    }
    const scale =
      1 + breathProgress.value * DIORAMA_BREATH_SCALE_DELTA * Math.max(0.5, depthFactor);
    const tx = parallaxX.value * depthFactor;
    const ty = parallaxY.value * depthFactor - breathProgress.value * 1.5 * depthFactor;
    return {
      transform: [{ scale }, { translateX: tx }, { translateY: ty }],
    };
  });

  return (
    <ReanimatedView
      style={[styles.fill, depthFactor > 0 ? animatedPlaneStyle : undefined]}
      testID={testID}
    >
      <Image
        source={plane.source}
        style={imageStyle}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />
    </ReanimatedView>
  );
}

export function DioramaStageHost({
  stageId,
  staticSource,
  manifestOverride,
  layeredSources,
  focalPoint,
  sourceDimensions,
  parallaxOffset,
  parallaxXShared,
  parallaxYShared,
  lottieRenderer,
  riveRenderer,
  reduceMotion = false,
  quietRestMode = false,
  crisisHalted = false,
  style,
  testID,
}: DioramaStageHostProps) {
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const { spec, resolvedKind, effectiveBreathHz } = resolveMotionStageSlot(
    stageId,
    manifestOverride,
  );
  const motionHalted = Boolean(reduceMotion || quietRestMode || crisisHalted);

  const breathProgress = useSafeSharedValue<number>(0);
  const internalParallaxX = useSafeSharedValue<number>(0);
  const internalParallaxY = useSafeSharedValue<number>(0);
  const activeParallaxX = parallaxXShared ?? internalParallaxX;
  const activeParallaxY = parallaxYShared ?? internalParallaxY;

  const halfCycleMs = Math.max(
    MIDS_DURATIONS.dioramaBreathHalf,
    Math.round(500 / Math.max(0.1, effectiveBreathHz)),
  );

  // Calm <=0.35Hz breathing loop with immediate 0ms cancelAnimation on halt or unmount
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

  // Halt / unmount safety effect ONLY: never cancels in-flight springs on target retarget
  useEffect(() => {
    if (resolvedKind !== 'layered-diorama' || motionHalted) {
      safeCancelAnimation(activeParallaxX);
      safeCancelAnimation(activeParallaxY);
      activeParallaxX.value = 0;
      activeParallaxY.value = 0;
    }
    return () => {
      safeCancelAnimation(activeParallaxX);
      safeCancelAnimation(activeParallaxY);
    };
  }, [activeParallaxX, activeParallaxY, motionHalted, resolvedKind]);

  // Optional prop-driven parallax retargeting (preserves spring velocity continuity)
  const hasExternalShared = Boolean(parallaxXShared || parallaxYShared);
  const targetParallaxX = motionHalted ? 0 : clampParallaxOffset(parallaxOffset?.x ?? 0);
  const targetParallaxY = motionHalted ? 0 : clampParallaxOffset(parallaxOffset?.y ?? 0);

  useEffect(() => {
    if (hasExternalShared || resolvedKind !== 'layered-diorama' || motionHalted) {
      return;
    }
    internalParallaxX.value = safeWithSpring(targetParallaxX, DIORAMA_PARALLAX_SPRING_CONFIG);
    internalParallaxY.value = safeWithSpring(targetParallaxY, DIORAMA_PARALLAX_SPRING_CONFIG);
  }, [
    hasExternalShared,
    internalParallaxX,
    internalParallaxY,
    motionHalted,
    resolvedKind,
    targetParallaxX,
    targetParallaxY,
  ]);

  const hostTestId = testID ?? `v4-diorama-stage-${stageId}`;
  const effectiveFocal = focalPoint ?? spec.focalPoint;
  const effectiveDims = sourceDimensions ?? spec.sourceDimensions;

  const baseImageStyle: StyleProp<ImageStyle> = [
    styles.focalImage,
    computeFocalCoverFrame(
      viewportW,
      viewportH,
      effectiveDims.width,
      effectiveDims.height,
      effectiveFocal,
      0,
    ),
  ];

  const movingImageStyle: StyleProp<ImageStyle> = [
    styles.focalImage,
    computeFocalCoverFrame(
      viewportW,
      viewportH,
      effectiveDims.width,
      effectiveDims.height,
      effectiveFocal,
      DIORAMA_OVERBLEED_DP,
    ),
  ];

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
          <DioramaPlaneView
            key={idx}
            plane={plane}
            breathProgress={breathProgress}
            parallaxX={activeParallaxX}
            parallaxY={activeParallaxY}
            motionHalted={motionHalted}
            imageStyle={plane.depth > 0 ? movingImageStyle : baseImageStyle}
            testID={`${hostTestId}-layer-${idx}`}
          />
        ))}
      </View>
    );
  }

  // Lossless static-art fallback (used by pixel-calibrated inkstone ritual & pending-approval override)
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
  focalImage: {
    position: 'absolute',
  },
});
