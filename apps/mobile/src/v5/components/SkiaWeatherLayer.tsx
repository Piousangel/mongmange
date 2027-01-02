// v5.0 Exterior-Only Skia Weather Layer (C-02 + Phase 1c P2: 0px Indoor Leak, Vivid Window Rain, Zero Vertical Fog Capsules + Pond Ripples)
import React, { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { getSkiaRuntime } from '../../ui/v4/skiaRuntimeSafe';
import type { WeatherKind } from '../types';

export interface WindowMaskRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WeatherParticleSpec {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly length: number;
  readonly slantX: number;
  readonly strokeWidth: number;
  readonly color: string;
}

export type WeatherTimeOfDay = 'morning' | 'day' | 'sunset' | 'night';

export interface SkiaWeatherRenderPlan {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly timeOfDay: WeatherTimeOfDay;
  readonly clipToWindowMask: boolean;
  readonly windowRect: WindowMaskRect | null;
  readonly indoorStraightRainStreakCount: number;
  readonly indoorStraightRainPx: number;
  readonly blurRadius: number;
  readonly renderAtmosphericMist: boolean;
  readonly renderSunsetGlow: boolean;
  readonly particles: readonly WeatherParticleSpec[];
}

export interface SkiaWeatherPlanInput {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly timeOfDay?: WeatherTimeOfDay;
  readonly lowTierGpu?: boolean;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly windowRect?: WindowMaskRect;
  /** Optional animation phase in seconds for gentle continuous particle drift (0 = static deterministic seed) */
  readonly driftPhaseSec?: number;
}

const BASE_PARTICLE_COUNT: Readonly<Record<WeatherKind, number>> = {
  clear: 12,
  rain: 42,
  snow: 24,
  fog: 10,
  wind: 16,
};

const WEATHER_COLOR: Readonly<Record<WeatherKind, string>> = {
  clear: 'rgba(255, 241, 200, 0.48)',
  rain: 'rgba(232, 244, 255, 0.88)',
  snow: 'rgba(255, 255, 255, 0.88)',
  fog: 'rgba(238, 244, 240, 0.24)',
  wind: 'rgba(209, 149, 86, 0.62)',
};

const WEATHER_STROKE_WIDTH: Readonly<Record<WeatherKind, number>> = {
  clear: 2.0,
  rain: 2.1,
  snow: 3.0,
  fog: 2.5,
  wind: 2.2,
};

export function computeFogMistBand(canvasH: number): { readonly y: number; readonly height: number } {
  const safeH = Number.isFinite(canvasH) && canvasH > 0 ? canvasH : 0;
  return {
    y: Math.round(safeH * 0.48),
    height: Math.round(safeH * 0.44),
  };
}

export function computeSkiaWeatherRenderPlan(input: SkiaWeatherPlanInput): SkiaWeatherRenderPlan {
  const w = Number.isFinite(input.viewportWidth) ? Math.max(0, input.viewportWidth) : 0;
  const h = Number.isFinite(input.viewportHeight) ? Math.max(0, input.viewportHeight) : 0;
  const lowTierGpu = Boolean(input.lowTierGpu);
  const timeOfDay: WeatherTimeOfDay = input.timeOfDay ?? 'day';

  if (w <= 0 || h <= 0) {
    return {
      weather: input.weather,
      isIndoor: input.isIndoor,
      timeOfDay,
      clipToWindowMask: input.isIndoor,
      windowRect: null,
      indoorStraightRainStreakCount: 0,
      indoorStraightRainPx: 0,
      blurRadius: 0,
      renderAtmosphericMist: false,
      renderSunsetGlow: false,
      particles: [],
    };
  }

  const windowRect: WindowMaskRect | null = input.isIndoor
    ? (input.windowRect ?? {
        x: Math.round(w * 0.18),
        y: Math.round(h * 0.14),
        width: Math.round(w * 0.64),
        height: Math.round(h * 0.34),
      })
    : null;

  const baseCount = BASE_PARTICLE_COUNT[input.weather];
  const count = lowTierGpu ? Math.max(1, Math.floor(baseCount / 2)) : baseCount;

  const originX = windowRect ? windowRect.x : 0;
  const originY = windowRect ? windowRect.y : 0;
  const spanW = windowRect ? windowRect.width : w;
  const spanH = windowRect ? windowRect.height : h;

  // Phase 1c P2: Fog renders strictly HORIZONTAL low water-mist streaks (length=0, slantX>0) — ZERO vertical capsules!
  const length =
    input.weather === 'rain' ? 20 : input.weather === 'wind' ? 14 : input.weather === 'fog' ? 0 : 6;
  const slantX =
    input.weather === 'rain' ? -6 : input.weather === 'wind' ? 12 : input.weather === 'fog' ? 42 : 0;
  const strokeWidth = WEATHER_STROKE_WIDTH[input.weather];

  // Safe inner bounds so BOTH start (x,y) AND end (x+slantX, y+length) stay strictly inside windowRect (0px leak!)
  const minX = originX + Math.max(0, -slantX) + 1;
  const maxX = Math.max(minX, originX + spanW - Math.max(0, slantX) - 1);
  // Keep exterior fog mist gently along the lower pond water band (58%..82% height), never over upper bamboo or deck edges
  const minY = input.weather === 'fog' && !windowRect ? Math.round(h * 0.58) : originY + 1;
  const maxY =
    input.weather === 'fog' && !windowRect
      ? Math.max(minY, Math.round(h * 0.82))
      : Math.max(minY, originY + spanH - length - 1);

  const driftSec =
    typeof input.driftPhaseSec === 'number' && Number.isFinite(input.driftPhaseSec)
      ? input.driftPhaseSec
      : 0;
  const xSpan = Math.max(0, maxX - minX);
  const ySpan = Math.max(0, maxY - minY);

  const particles: WeatherParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    const baseU = ((i * 37 + 13) % 97) / 96;
    const baseV = ((i * 53 + 29) % 89) / 88;
    const speedFactor = 0.85 + (i % 4) * 0.12;
    let u = baseU;
    let v = baseV;
    if (driftSec > 0) {
      if (input.weather === 'rain') {
        u = ((baseU - driftSec * 0.22 * speedFactor) % 1 + 1) % 1;
        v = (baseV + driftSec * 0.85 * speedFactor) % 1;
      } else if (input.weather === 'snow') {
        u = Math.max(0, Math.min(1, baseU + Math.sin(driftSec * 1.4 + i) * 0.04));
        v = (baseV + driftSec * 0.18 * speedFactor) % 1;
      } else if (input.weather === 'wind') {
        u = (baseU + driftSec * 0.42 * speedFactor) % 1;
        v = (baseV + driftSec * 0.14 * speedFactor) % 1;
      } else if (input.weather === 'fog') {
        u = (baseU + driftSec * 0.05 * speedFactor) % 1;
      } else {
        u = Math.max(0, Math.min(1, baseU + Math.sin(driftSec * 0.7 + i) * 0.025));
        v = ((baseV - driftSec * 0.04 * speedFactor) % 1 + 1) % 1;
      }
    }
    const x = Math.round((minX + u * xSpan) * 100) / 100;
    const y = Math.round((minY + v * ySpan) * 100) / 100;
    particles.push({
      id: i,
      x,
      y,
      length,
      slantX,
      strokeWidth,
      color: WEATHER_COLOR[input.weather],
    });
  }

  const blurRadius = lowTierGpu ? 0 : input.weather === 'fog' ? 12 : 4;

  return {
    weather: input.weather,
    isIndoor: input.isIndoor,
    timeOfDay,
    clipToWindowMask: input.isIndoor,
    windowRect,
    indoorStraightRainStreakCount: 0,
    indoorStraightRainPx: 0,
    blurRadius,
    renderAtmosphericMist: !lowTierGpu && (input.weather === 'fog' || input.weather === 'rain' || input.weather === 'clear'),
    renderSunsetGlow: !lowTierGpu && timeOfDay === 'sunset',
    particles,
  };
}

export interface SkiaWeatherLayerProps {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly timeOfDay?: WeatherTimeOfDay;
  readonly lowTierGpu?: boolean;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly windowRect?: WindowMaskRect;
}

export function SkiaWeatherLayer({
  weather,
  isIndoor,
  timeOfDay = 'day',
  lowTierGpu = false,
  viewportWidth = 360,
  viewportHeight = 800,
  windowRect,
}: SkiaWeatherLayerProps) {
  const [measured, setMeasured] = useState<{ width: number; height: number } | null>(null);
  const [driftPhaseSec, setDriftPhaseSec] = useState(0);

  const handleLayout = useCallback((ev: LayoutChangeEvent) => {
    const { width, height } = ev.nativeEvent.layout;
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      setMeasured({ width, height });
    }
  }, []);

  const renderW = measured ? measured.width : viewportWidth;
  const renderH = measured ? measured.height : viewportHeight;
  const canRenderCanvas = Number.isFinite(renderW) && Number.isFinite(renderH) && renderW > 0 && renderH > 0;
  const skia = getSkiaRuntime();

  useEffect(() => {
    if (!skia || !canRenderCanvas) return;
    const stepMs = lowTierGpu ? 64 : 40;
    const timer = setInterval(() => {
      setDriftPhaseSec((prev) => (prev + stepMs / 1000) % 600);
    }, stepMs);
    return () => clearInterval(timer);
  }, [canRenderCanvas, lowTierGpu, skia]);

  const plan = computeSkiaWeatherRenderPlan({
    weather,
    isIndoor,
    timeOfDay,
    lowTierGpu,
    viewportWidth: renderW,
    viewportHeight: renderH,
    windowRect,
    driftPhaseSec,
  });

  const renderSkiaScene = (
    canvasW: number,
    canvasH: number,
    offsetX: number,
    offsetY: number,
    applyGroupClip: boolean,
  ) => {
    if (!skia || !canRenderCanvas || canvasW <= 0 || canvasH <= 0) return null;

    const paths = plan.particles.map((p) => {
      const lx = p.x - offsetX;
      const ly = p.y - offsetY;
      return (
        <skia.Path
          key={p.id}
          path={`M ${lx.toFixed(1)} ${ly.toFixed(1)} L ${(lx + p.slantX).toFixed(1)} ${(ly + p.length).toFixed(1)}`}
          color={p.color}
          style="stroke"
          strokeWidth={p.strokeWidth}
          strokeCap="round"
        />
      );
    });

    // Subtle concentric elliptical pond ripples in exterior fog mode (zero vertical capsules!)
    const pondRipples =
      weather === 'fog' && !isIndoor && !lowTierGpu
        ? [
            { id: 'r1', cx: canvasW * 0.44, cy: canvasH * 0.72, rx: 32, ry: 7 },
            { id: 'r2', cx: canvasW * 0.64, cy: canvasH * 0.76, rx: 24, ry: 5 },
          ].map((rp) => (
            <skia.Path
              key={rp.id}
              path={`M ${(rp.cx - rp.rx).toFixed(1)} ${rp.cy.toFixed(1)} Q ${rp.cx.toFixed(1)} ${(rp.cy - rp.ry).toFixed(1)} ${(rp.cx + rp.rx).toFixed(1)} ${rp.cy.toFixed(1)} Q ${rp.cx.toFixed(1)} ${(rp.cy + rp.ry).toFixed(1)} ${(rp.cx - rp.rx).toFixed(1)} ${rp.cy.toFixed(1)}`}
              color="rgba(225, 240, 236, 0.34)"
              style="stroke"
              strokeWidth={1.6}
              strokeCap="round"
            />
          ))
        : null;

    // R2 P2-1 (M-R4-1): Skia LinearGradient uses canvas-space coordinates!
    // Start at (0, mistY) with alpha=0.0 and end at (0, mistY + mistH) so zero horizontal seam appears at y=1121.
    const fogBand = computeFogMistBand(canvasH);
    const mistY = weather === 'fog' && !isIndoor ? fogBand.y : 0;
    const mistH = weather === 'fog' && !isIndoor ? fogBand.height : canvasH;

    const mistOverlay = plan.renderAtmosphericMist ? (
      <skia.Rect x={0} y={mistY} width={canvasW} height={mistH}>
        <skia.LinearGradient
          start={skia.vec(0, mistY)}
          end={skia.vec(0, mistY + mistH)}
          colors={
            weather === 'fog'
              ? ['rgba(235, 242, 238, 0.0)', 'rgba(235, 242, 238, 0.22)', 'rgba(235, 242, 238, 0.0)']
              : weather === 'rain'
                ? ['rgba(165, 190, 212, 0.10)', 'rgba(165, 190, 212, 0.02)']
                : ['rgba(255, 240, 198, 0.16)', 'rgba(255, 240, 198, 0.0)']
          }
        />
      </skia.Rect>
    ) : null;

    const sunsetOverlay = plan.renderSunsetGlow ? (
      <skia.Rect x={0} y={0} width={canvasW} height={canvasH}>
        <skia.LinearGradient
          start={skia.vec(0, 0)}
          end={skia.vec(0, canvasH)}
          colors={[
            'rgba(244, 154, 92, 0.24)',
            'rgba(255, 196, 124, 0.12)',
            'rgba(255, 220, 168, 0.0)',
          ]}
        />
      </skia.Rect>
    ) : null;

    const content =
      applyGroupClip && skia.Group && skia.rect ? (
        <skia.Group clip={skia.rect(0, 0, canvasW, canvasH)}>
          {sunsetOverlay}
          {mistOverlay}
          {paths}
        </skia.Group>
      ) : (
        <>
          {sunsetOverlay}
          {mistOverlay}
          {pondRipples}
          {paths}
        </>
      );

    return (
      <skia.Canvas style={styles.canvas} pointerEvents="none">
        {content}
      </skia.Canvas>
    );
  };

  return (
    <View
      testID="skia-weather-layer"
      pointerEvents="none"
      onLayout={handleLayout}
      style={styles.layer}
    >
      {canRenderCanvas && plan.clipToWindowMask && plan.windowRect ? (
        <View
          testID="skia-weather-window-clip"
          pointerEvents="none"
          style={[
            styles.windowClip,
            {
              left: plan.windowRect.x,
              top: plan.windowRect.y,
              width: plan.windowRect.width,
              height: plan.windowRect.height,
            },
          ]}
        >
          {renderSkiaScene(
            plan.windowRect.width,
            plan.windowRect.height,
            plan.windowRect.x,
            plan.windowRect.y,
            true,
          )}
        </View>
      ) : (
        renderSkiaScene(renderW, renderH, 0, 0, false)
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 2,
  },
  windowClip: {
    position: 'absolute',
    overflow: 'hidden',
  },
  canvas: {
    flex: 1,
  },
});
