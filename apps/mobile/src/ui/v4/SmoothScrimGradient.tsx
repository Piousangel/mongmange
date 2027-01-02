// Mongmangi v4 Phase A — Continuous GPU SmoothScrimGradient (Zero Horizontal Banding).
// - Replaces stepped semi-transparent View bands with a true continuous @shopify/react-native-skia
//   <Canvas><Rect><LinearGradient> using >=16 cosine ease-in-out stops (max opacity delta <= 0.06).
// - Web renders a single-node CSS linear-gradient with the exact same easing stops.
// - Non-Skia Node Vitest gracefully degrades to a single View without child bands (0 stepped bands).
// - 100% MIDS SSOT color compliant (uses formatMidsRgba, zero raw hex/rgba literals).
import { useState } from 'react';
import {
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { formatMidsRgba } from '../../design-system';
import { getSafePlatformOS } from '../rnRuntimeSafe';
import { getSkiaRuntime } from './skiaRuntimeSafe';

export const SMOOTH_SCRIM_MIN_STOPS = 16 as const;
export const SMOOTH_SCRIM_MAX_DELTA = 0.058 as const;

export type SmoothScrimDirection = 'top-to-bottom' | 'bottom-to-top' | 'right-to-left';

export interface SmoothScrimStop {
  readonly position: number;
  readonly alpha: number;
  readonly color: string;
}

export interface BuildSmoothScrimStopsInput {
  readonly color: string;
  readonly fromOpacity: number;
  readonly toOpacity: number;
  readonly stopCount?: number;
}

const HEX_6_RE = /^#([0-9a-fA-F]{6})$/;
const HEX_3_RE = /^#([0-9a-fA-F]{3})$/;
const RGBA_RE = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/;

function parseColorRgb(color: string): readonly [number, number, number] {
  const trimmed = color.trim();
  const hex6 = HEX_6_RE.exec(trimmed);
  if (hex6 && hex6[1]) {
    const h = hex6[1];
    return [
      parseInt(h.slice(0, 2), 16),
      parseInt(h.slice(2, 4), 16),
      parseInt(h.slice(4, 6), 16),
    ];
  }
  const hex3 = HEX_3_RE.exec(trimmed);
  if (hex3 && hex3[1]) {
    const h = hex3[1];
    return [
      parseInt(h[0]! + h[0]!, 16),
      parseInt(h[1]! + h[1]!, 16),
      parseInt(h[2]! + h[2]!, 16),
    ];
  }
  const rgba = RGBA_RE.exec(trimmed);
  if (rgba) {
    return [
      Math.max(0, Math.min(255, Math.round(Number(rgba[1])))),
      Math.max(0, Math.min(255, Math.round(Number(rgba[2])))),
      Math.max(0, Math.min(255, Math.round(Number(rgba[3])))),
    ];
  }
  return [24, 19, 16];
}

function clampUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

/** Smooth cosine ease-in-out curve: zero slope at both boundaries (0px hard edge seam). */
function cosineEaseInOut(t: number): number {
  return 0.5 - 0.5 * Math.cos(Math.PI * t);
}

/**
 * Generates >=16 monotonically positioned cosine-eased stops whose adjacent opacity delta
 * is mathematically guaranteed to stay <= 0.06 even across full 0.94 -> 0 dark transitions.
 */
export function buildSmoothScrimStops(input: BuildSmoothScrimStopsInput): readonly SmoothScrimStop[] {
  const rgb = parseColorRgb(input.color);
  const from = clampUnit(input.fromOpacity);
  const to = clampUnit(input.toOpacity);
  const span = Math.abs(from - to);
  const requested =
    typeof input.stopCount === 'number' && Number.isFinite(input.stopCount)
      ? Math.round(input.stopCount)
      : SMOOTH_SCRIM_MIN_STOPS;
  const minForDelta = Math.ceil((span * Math.PI) / (2 * SMOOTH_SCRIM_MAX_DELTA)) + 1;
  const count = Math.max(SMOOTH_SCRIM_MIN_STOPS, requested, minForDelta);

  const stops: SmoothScrimStop[] = [];
  for (let i = 0; i < count; i += 1) {
    const position = Number((i / (count - 1)).toFixed(4));
    const eased = cosineEaseInOut(position);
    const alpha = Number((from + (to - from) * eased).toFixed(4));
    stops.push({
      position,
      alpha,
      color: formatMidsRgba(rgb, alpha),
    });
  }
  return stops;
}

export function buildCssSmoothScrimGradient(
  direction: SmoothScrimDirection,
  stops: readonly SmoothScrimStop[],
): string {
  const dir =
    direction === 'bottom-to-top'
      ? 'to top'
      : direction === 'right-to-left'
        ? 'to left'
        : 'to bottom';
  const stopList = stops
    .map((s) => `${s.color} ${(s.position * 100).toFixed(1)}%`)
    .join(', ');
  return `linear-gradient(${dir}, ${stopList})`;
}

export interface SmoothScrimGradientProps {
  readonly color: string;
  readonly fromOpacity: number;
  readonly toOpacity: number;
  readonly direction?: SmoothScrimDirection;
  readonly stopCount?: number;
  readonly width?: number;
  readonly height?: number;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export function SmoothScrimGradient({
  color,
  fromOpacity,
  toOpacity,
  direction = 'top-to-bottom',
  stopCount = SMOOTH_SCRIM_MIN_STOPS,
  width,
  height,
  style,
  testID,
}: SmoothScrimGradientProps) {
  const [measured, setMeasured] = useState<{ readonly w: number; readonly h: number }>({
    w: width !== undefined && width > 0 ? width : 0,
    h: height !== undefined && height > 0 ? height : 0,
  });

  const stops = buildSmoothScrimStops({ color, fromOpacity, toOpacity, stopCount });
  const platformOS = getSafePlatformOS();

  const handleLayout = (evt: LayoutChangeEvent) => {
    const lw = Math.round(evt.nativeEvent.layout.width);
    const lh = Math.round(evt.nativeEvent.layout.height);
    if (lw > 0 && lh > 0 && (lw !== measured.w || lh !== measured.h)) {
      setMeasured({ w: lw, h: lh });
    }
  };

  const sizeStyle: ViewStyle | undefined =
    width !== undefined || height !== undefined
      ? {
          ...(width !== undefined ? { width } : {}),
          ...(height !== undefined ? { height } : {}),
        }
      : undefined;

  if (platformOS === 'web') {
    const cssGrad = buildCssSmoothScrimGradient(direction, stops);
    return (
      <View
        pointerEvents="none"
        style={[
          styles.host,
          sizeStyle,
          style,
          { backgroundImage: cssGrad } as ViewStyle,
        ]}
        testID={testID}
      />
    );
  }

  const renderW = width !== undefined && width > 0 ? width : measured.w;
  const renderH = height !== undefined && height > 0 ? height : measured.h;

  const skiaRuntime = getSkiaRuntime();
  if (skiaRuntime && renderW > 0 && renderH > 0) {
    const { Canvas, Rect, LinearGradient, vec } = skiaRuntime;
    const startPt =
      direction === 'bottom-to-top'
        ? vec(0, renderH)
        : direction === 'right-to-left'
          ? vec(renderW, 0)
          : vec(0, 0);
    const endPt =
      direction === 'bottom-to-top'
        ? vec(0, 0)
        : direction === 'right-to-left'
          ? vec(0, 0)
          : vec(0, renderH);
    const colors = stops.map((s) => s.color);
    const positions = stops.map((s) => s.position);

    return (
      <View
        pointerEvents="none"
        onLayout={handleLayout}
        style={[styles.host, sizeStyle, style]}
        testID={testID}
      >
        <Canvas pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Rect x={0} y={0} width={renderW} height={renderH}>
            <LinearGradient start={startPt} end={endPt} colors={colors} positions={positions} />
          </Rect>
        </Canvas>
      </View>
    );
  }

  // Non-Skia Node test environment fallback: single flat container (0 stepped child Views)
  return (
    <View
      pointerEvents="none"
      onLayout={handleLayout}
      style={[styles.host, sizeStyle, style]}
      testID={testID}
    />
  );
}

const styles = StyleSheet.create({
  host: {
    overflow: 'hidden',
  },
});
