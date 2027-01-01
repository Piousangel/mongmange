// Mongmangi v4.1 Stage 1A — DioramaStageHost (60fps Reanimated Breath & Parallax Real-Diorama Host).
// - Renders real R4 wool-felt 3D layered depth plates (or lossless static-art fallback) with focal-point cover framing.
// - Smooth UI-thread Reanimated breathing scale (1.000 <-> 1.012, <= 0.35Hz) + touch/pet micro-parallax drift (+-4dp).
// - Enforces 0ms immediate halt (cancelAnimation + snap to 0) under reduceMotion, quietRestMode, or K3 109 crisisHalted.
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

const PARALLAX_SPRING_CONFIG = {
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

export interface DioramaSourceDimensions {
  readonly width: number;
  readonly height: number;
}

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
 * Computes distortion-free uniform-scale cover framing anchored on focalPoint (e.g. Mongmangi on Galaxy S25 1080x2340).
 * Always covers 100% of the viewport with zero letterbox edges and zero aspect distortion.
 */
export function computeFocalCoverFrame(
  viewportW: number,
  viewportH: number,
  sourceW: number,
  sourceH: number,
  focalPoint: DioramaFocalPoint,
): FocalCoverFrame {
  const safeVw = Number.isFinite(viewportW) && viewportW > 0 ? viewportW : 390;
  const safeVh = Number.isFinite(viewportH) && viewportH > 0 ? viewportH : 844;
  const safeSw = Number.isFinite(sourceW) && sourceW > 0 ? sourceW : 1280;
  const safeSh = Number.isFinite(sourceH) && sourceH > 0 ? sourceH : 720;
  const fx = Number.isFinite(focalPoint.x) ? Math.max(0, Math.min(1, focalPoint.x)) : 0.5;
  const fy = Number.isFinite(focalPoint.y) ? Math.max(0, Math.min(1, focalPoint.y)) : 0.5;

  const scale = Math.max(safeVw / safeSw, safeVh / safeSh);
  const width = Math.round(safeSw * scale * 10) / 10;
  const height = Math.round(safeSh * scale * 10) / 10;
  const minLeft = safeVw - width;
  const minTop = safeVh - height;
  const rawLeft = safeVw * 0.5 - fx * width;
  const rawTop = safeVh * 0.5 - fy * height;
  const left = Math.round(Math.max(minLeft, Math.min(0, rawLeft)) * 10) / 10;
  const top = Math.round(Math.max(minTop, Math.min(0, rawTop)) * 10) / 10;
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
    const scale = 1 + breathProgress.value * DIORAMA_BREATH_SCALE_DELTA * Math.max(0.5, depthFactor);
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
  const parallaxX = useSafeSharedValue<number>(0);
  const parallaxY = useSafeSharedValue<number>(0);

  const halfCycleMs = Math.max(
    MIDS_DURATIONS.dioramaBreathHalf,
    Math.round(500 / Math.max(0.1, effectiveBreathHz)),
  );

  // Calm <=0.35Hz breathing loop with immediate 0ms cancelAnimation on halt/unmount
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

  // Interactive touch/pet micro-parallax drift (+-4dp) with 0ms snap-to-zero on halt/unmount
  const targetParallaxX = motionHalted ? 0 : clampParallaxOffset(parallaxOffset?.x ?? 0);
  const targetParallaxY = motionHalted ? 0 : clampParallaxOffset(parallaxOffset?.y ?? 0);

  useEffect(() => {
    if (resolvedKind !== 'layered-diorama' || motionHalted) {
      safeCancelAnimation(parallaxX);
      safeCancelAnimation(parallaxY);
      parallaxX.value = 0;
      parallaxY.value = 0;
      return () => {
        safeCancelAnimation(parallaxX);
        safeCancelAnimation(parallaxY);
      };
    }
    parallaxX.value = safeWithSpring(targetParallaxX, PARALLAX_SPRING_CONFIG);
    parallaxY.value = safeWithSpring(targetParallaxY, PARALLAX_SPRING_CONFIG);
    return () => {
      safeCancelAnimation(parallaxX);
      safeCancelAnimation(parallaxY);
    };
  }, [motionHalted, parallaxX, parallaxY, resolvedKind, targetParallaxX, targetParallaxY]);

  const hostTestId = testID ?? `v4-diorama-stage-${stageId}`;
  const effectiveFocal = focalPoint ?? spec.focalPoint;
  const imageLayoutStyle: StyleProp<ImageStyle> = sourceDimensions
    ? [
        styles.focalImage,
        computeFocalCoverFrame(
          viewportW,
          viewportH,
          sourceDimensions.width,
          sourceDimensions.height,
          effectiveFocal,
        ),
      ]
    : styles.fill;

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
            parallaxX={parallaxX}
            parallaxY={parallaxY}
            motionHalted={motionHalted}
            imageStyle={imageLayoutStyle}
            testID={`${hostTestId}-layer-${idx}`}
          />
        ))}
      </View>
    );
  }

  // Lossless static-art fallback (also used when layeredSources is empty, e.g. pixel-calibrated inkstone ritual)
  return (
    <View pointerEvents="none" style={[styles.host, style]} testID={hostTestId}>
      <Image
        source={staticSource}
        style={imageLayoutStyle}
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
