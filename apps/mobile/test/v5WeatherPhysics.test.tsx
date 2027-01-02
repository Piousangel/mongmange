import { createRequire } from 'node:module';
import React from 'react';
import { describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, pointerEvents }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'canvas', 'data-pointer-events': String(pointerEvents ?? '') },
        children as React.ReactNode,
      ),
    Rect: ({ x, y, width, height, children }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'rect', 'data-x': String(x), 'data-y': String(y), 'data-w': String(width), 'data-h': String(height) },
        children as React.ReactNode,
      ),
    LinearGradient: () => React.createElement('div', { 'data-skia': 'gradient' }),
    Path: ({ path, color }: Record<string, unknown>) =>
      React.createElement('div', { 'data-skia': 'path', 'data-path': String(path), 'data-color': String(color) }),
    vec: (x: number, y: number) => ({ x, y }),
  }),
}));

vi.mock('react-native', () => ({
  View: ({ children, testID, ...rest }: Record<string, unknown>) =>
    React.createElement(
      'div',
      { 'data-testid': testID as string | undefined, 'data-pointer-events': String(rest.pointerEvents ?? '') },
      children as React.ReactNode,
    ),
  StyleSheet: { create: <T,>(s: T) => s, absoluteFillObject: {} },
}));

import {
  canSpawnRareBobusang,
  fetchRealWeather,
  getDisplayWeather,
  getEffectiveEconomyWeather,
  getPersimmonDryMultiplier,
  mapOpenMeteoToWeatherKind,
} from '../src/v5/weatherService';
import {
  SkiaWeatherLayer,
  computeSkiaWeatherRenderPlan,
} from '../src/v5/components/SkiaWeatherLayer';

describe('v5.0 Task 5 — Keyless Open-Meteo Weather Sync, Anti-Cheese & Exterior-Only Skia Weather', () => {
  it('maps all 5 weather kinds cleanly from Open-Meteo WMO codes & wind speed', () => {
    expect(mapOpenMeteoToWeatherKind(0, 8)).toBe('clear');
    expect(mapOpenMeteoToWeatherKind(61, 10)).toBe('rain');
    expect(mapOpenMeteoToWeatherKind(73, 6)).toBe('snow');
    expect(mapOpenMeteoToWeatherKind(45, 4)).toBe('fog');
    expect(mapOpenMeteoToWeatherKind(1, 32)).toBe('wind');
  });

  it('fetches Open-Meteo without API key and never crashes on offline, timeout, or location-denied fallback', async () => {
    const okFetch = vi.fn(async () => ({
      ok: true,
      json: async () => ({ current: { weather_code: 63, wind_speed_10m: 12 } }),
    }));
    const okRes = await fetchRealWeather({ lat: 37.5665, lon: 126.978 }, okFetch);
    expect(okRes).toEqual({ kind: 'rain', source: 'open-meteo' });
    expect(okFetch).toHaveBeenCalledTimes(1);

    // Offline error -> cached fallback
    const failFetch = vi.fn(async () => {
      throw new Error('Network offline');
    });
    const cachedRes = await fetchRealWeather({ lat: 37.5665, lon: 126.978 }, failFetch, {
      cachedKind: 'snow',
    });
    expect(cachedRes).toEqual({ kind: 'snow', source: 'cached' });

    // Timeout -> safe fallback
    const slowFetch = vi.fn(
      () => new Promise<{ ok: boolean; json: () => Promise<unknown> }>(() => undefined),
    );
    const timeoutRes = await fetchRealWeather({ lat: 37.5665, lon: 126.978 }, slowFetch, {
      timeoutMs: 15,
    });
    expect(timeoutRes).toEqual({ kind: 'clear', source: 'fallback' });

    // Location permission denied (coords=null) -> safe fallback without calling fetch
    const neverCalled = vi.fn();
    const deniedRes = await fetchRealWeather(null, neverCalled);
    expect(deniedRes).toEqual({ kind: 'clear', source: 'fallback' });
    expect(neverCalled).not.toHaveBeenCalled();
  });

  it('enforces anti-cheese guarantee: spamming manual dial 10x grants zero extra 2x drying or rare fog spawns', () => {
    const realWeather = 'rain' as const;
    for (let i = 0; i < 10; i++) {
      const manual = i % 2 === 0 ? ('clear' as const) : ('fog' as const);
      expect(getDisplayWeather(realWeather, manual)).toBe(manual);
      expect(getEffectiveEconomyWeather(realWeather, manual)).toBe('rain');
      expect(getPersimmonDryMultiplier(realWeather, manual)).toBe(0);
      expect(canSpawnRareBobusang(realWeather, manual, null, '2027-01-02')).toBe(false);
    }

    // Genuine real clear weather gets 2x; genuine real fog weather gets 1 spawn per day
    expect(getPersimmonDryMultiplier('clear', 'rain')).toBe(2);
    expect(getPersimmonDryMultiplier('wind', 'clear')).toBe(1.5);
    expect(canSpawnRareBobusang('fog', 'clear', null, '2027-01-02')).toBe(true);
    expect(canSpawnRareBobusang('fog', 'fog', '2027-01-02', '2027-01-02')).toBe(false);
  });

  it('guarantees 0px indoor straight rain streaks outside window mask and halves particles / removes blur on lowTierGpu', () => {
    const indoorRain = computeSkiaWeatherRenderPlan({
      weather: 'rain',
      isIndoor: true,
      lowTierGpu: false,
      viewportWidth: 360,
      viewportHeight: 800,
    });
    expect(indoorRain.clipToWindowMask).toBe(true);
    expect(indoorRain.indoorStraightRainPx).toBe(0);
    expect(indoorRain.indoorStraightRainStreakCount).toBe(0);
    expect(indoorRain.windowRect).not.toBeNull();
    for (const p of indoorRain.particles) {
      expect(p.x).toBeGreaterThanOrEqual(indoorRain.windowRect!.x);
      expect(p.x).toBeLessThanOrEqual(indoorRain.windowRect!.x + indoorRain.windowRect!.width);
      expect(p.y).toBeGreaterThanOrEqual(indoorRain.windowRect!.y);
      expect(p.y).toBeLessThanOrEqual(indoorRain.windowRect!.y + indoorRain.windowRect!.height);
    }

    // Outdoor rain renders freely across exterior viewport
    const outdoorNormal = computeSkiaWeatherRenderPlan({
      weather: 'rain',
      isIndoor: false,
      lowTierGpu: false,
      viewportWidth: 360,
      viewportHeight: 800,
    });
    const outdoorLowTier = computeSkiaWeatherRenderPlan({
      weather: 'rain',
      isIndoor: false,
      lowTierGpu: true,
      viewportWidth: 360,
      viewportHeight: 800,
    });
    expect(outdoorNormal.clipToWindowMask).toBe(false);
    expect(outdoorNormal.particles.length).toBeGreaterThan(0);
    expect(outdoorLowTier.blurRadius).toBe(0);
    expect(outdoorLowTier.particles.length).toBeLessThanOrEqual(
      Math.ceil(outdoorNormal.particles.length / 2),
    );

    const html = renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'rain',
        isIndoor: true,
        lowTierGpu: true,
        viewportWidth: 360,
        viewportHeight: 800,
      }),
    );
    expect(html).toContain('data-testid="skia-weather-layer"');
    expect(html).toContain('data-pointer-events="none"');
  });
});
