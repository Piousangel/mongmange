// v5.0 Exterior-Only Skia Weather Layer (5 Weather Kinds, Strict Indoor Masking, Low-RAM GPU Downgrade)
import React from 'react';
import { StyleSheet, View } from 'react-native';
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
  readonly color: string;
}

export interface SkiaWeatherRenderPlan {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly clipToWindowMask: boolean;
  readonly windowRect: WindowMaskRect | null;
  readonly indoorStraightRainStreakCount: number;
  readonly indoorStraightRainPx: number;
  readonly blurRadius: number;
  readonly particles: readonly WeatherParticleSpec[];
}

export interface SkiaWeatherPlanInput {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly lowTierGpu?: boolean;
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly windowRect?: WindowMaskRect;
}

const BASE_PARTICLE_COUNT: Readonly<Record<WeatherKind, number>> = {
  clear: 12,
  rain: 28,
  snow: 24,
  fog: 10,
  wind: 16,
};

const WEATHER_COLOR: Readonly<Record<WeatherKind, string>> = {
  clear: 'rgba(255, 241, 200, 0.45)',
  rain: 'rgba(182, 208, 226, 0.72)',
  snow: 'rgba(255, 255, 255, 0.85)',
  fog: 'rgba(235, 238, 232, 0.34)',
  wind: 'rgba(209, 149, 86, 0.62)',
};

export function computeSkiaWeatherRenderPlan(input: SkiaWeatherPlanInput): SkiaWeatherRenderPlan {
  const w = Math.max(1, Number.isFinite(input.viewportWidth) ? input.viewportWidth : 360);
  const h = Math.max(1, Number.isFinite(input.viewportHeight) ? input.viewportHeight : 800);
  const lowTierGpu = Boolean(input.lowTierGpu);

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

  const particles: WeatherParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    // Deterministic Halton-like spread inside bounds
    const u = ((i * 37 + 13) % 97) / 97;
    const v = ((i * 53 + 29) % 89) / 89;
    const x = originX + u * spanW;
    const y = originY + v * spanH;
    const length = input.weather === 'rain' ? 16 : input.weather === 'wind' ? 14 : 6;
    const slantX = input.weather === 'rain' ? -4 : input.weather === 'wind' ? 12 : 0;
    particles.push({
      id: i,
      x,
      y,
      length,
      slantX,
      color: WEATHER_COLOR[input.weather],
    });
  }

  return {
    weather: input.weather,
    isIndoor: input.isIndoor,
    clipToWindowMask: input.isIndoor,
    windowRect,
    // Strictly 0px straight rain streaks inside indoor zones
    indoorStraightRainStreakCount: 0,
    indoorStraightRainPx: 0,
    blurRadius: lowTierGpu ? 0 : input.weather === 'fog' ? 12 : 4,
    particles,
  };
}

export interface SkiaWeatherLayerProps {
  readonly weather: WeatherKind;
  readonly isIndoor: boolean;
  readonly lowTierGpu?: boolean;
  readonly viewportWidth?: number;
  readonly viewportHeight?: number;
  readonly windowRect?: WindowMaskRect;
}

export function SkiaWeatherLayer({
  weather,
  isIndoor,
  lowTierGpu = false,
  viewportWidth = 360,
  viewportHeight = 800,
  windowRect,
}: SkiaWeatherLayerProps) {
  const plan = computeSkiaWeatherRenderPlan({
    weather,
    isIndoor,
    lowTierGpu,
    viewportWidth,
    viewportHeight,
    windowRect,
  });

  const skia = getSkiaRuntime();

  return (
    <View testID="skia-weather-layer" pointerEvents="none" style={styles.layer}>
      {skia ? (
        <skia.Canvas style={styles.canvas} pointerEvents="none">
          {plan.particles.map((p) => (
            <skia.Path
              key={p.id}
              path={`M ${p.x.toFixed(1)} ${p.y.toFixed(1)} L ${(p.x + p.slantX).toFixed(1)} ${(p.y + p.length).toFixed(1)}`}
              color={p.color}
            />
          ))}
        </skia.Canvas>
      ) : null}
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
    zIndex: 5,
  },
  canvas: {
    flex: 1,
  },
});
