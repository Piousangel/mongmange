import { createRequire } from 'node:module';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server') as {
  renderToStaticMarkup: (element: React.ReactElement) => string;
};

interface CapturedPathProps {
  readonly path: string;
  readonly color: string;
  readonly style?: string;
  readonly strokeWidth?: number;
  readonly strokeCap?: string;
}

const capturedPaths: CapturedPathProps[] = [];
let capturedCanvasCount = 0;
let capturedGradientCount = 0;

vi.mock('../src/ui/v4/skiaRuntimeSafe', () => ({
  getSkiaRuntime: () => ({
    Canvas: ({ children, pointerEvents }: Record<string, unknown>) => {
      capturedCanvasCount += 1;
      return React.createElement(
        'div',
        { 'data-skia': 'canvas', 'data-pointer-events': String(pointerEvents ?? '') },
        children as React.ReactNode,
      );
    },
    Group: ({ children, clip }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'group', 'data-clipped': clip ? 'true' : 'false' },
        children as React.ReactNode,
      ),
    Rect: ({ x, y, width, height, children }: Record<string, unknown>) =>
      React.createElement(
        'div',
        { 'data-skia': 'rect', 'data-x': String(x), 'data-y': String(y), 'data-w': String(width), 'data-h': String(height) },
        children as React.ReactNode,
      ),
    LinearGradient: () => {
      capturedGradientCount += 1;
      return React.createElement('div', { 'data-skia': 'gradient' });
    },
    Path: ({ path, color, style, strokeWidth, strokeCap }: Record<string, unknown>) => {
      capturedPaths.push({
        path: String(path),
        color: String(color),
        style: style as string | undefined,
        strokeWidth: strokeWidth as number | undefined,
        strokeCap: strokeCap as string | undefined,
      });
      return React.createElement('div', {
        'data-skia': 'path',
        'data-style': String(style ?? ''),
        'data-stroke-width': String(strokeWidth ?? ''),
      });
    },
    vec: (x: number, y: number) => ({ x, y }),
    rect: (x: number, y: number, width: number, height: number) => ({ x, y, width, height }),
  }),
}));

vi.mock('react-native', () => ({
  View: ({ children, testID, style, ...rest }: Record<string, unknown>) =>
    React.createElement(
      'div',
      {
        'data-testid': testID as string | undefined,
        'data-pointer-events': String(rest.pointerEvents ?? ''),
        style: Array.isArray(style) ? Object.assign({}, ...style.filter(Boolean)) : (style as React.CSSProperties),
      },
      children as React.ReactNode,
    ),
  StyleSheet: { create: <T,>(s: T) => s },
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

describe('v5.0 Task 5 + R2 — Keyless Open-Meteo (AbortController), Anti-Cheese & Physically Clipped Skia Weather', () => {
  beforeEach(() => {
    capturedPaths.length = 0;
    capturedCanvasCount = 0;
    capturedGradientCount = 0;
  });

  it('maps all 5 weather kinds cleanly from Open-Meteo WMO codes & wind speed', () => {
    expect(mapOpenMeteoToWeatherKind(0, 8)).toBe('clear');
    expect(mapOpenMeteoToWeatherKind(61, 10)).toBe('rain');
    expect(mapOpenMeteoToWeatherKind(73, 6)).toBe('snow');
    expect(mapOpenMeteoToWeatherKind(45, 4)).toBe('fog');
    expect(mapOpenMeteoToWeatherKind(1, 32)).toBe('wind');
  });

  it('fetches Open-Meteo cleanly, aborts timed-out requests via AbortController (M-07), and never crashes on fallback', async () => {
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

    // M-07: Timeout triggers AbortController.abort() on the in-flight request
    let receivedSignal: AbortSignal | undefined;
    const slowFetch = vi.fn(
      (_url: string, init?: { readonly signal?: AbortSignal }) => {
        receivedSignal = init?.signal;
        return new Promise<{ ok: boolean; json: () => Promise<unknown> }>(() => undefined);
      },
    );
    const timeoutRes = await fetchRealWeather({ lat: 37.5665, lon: 126.978 }, slowFetch, {
      timeoutMs: 15,
    });
    expect(timeoutRes).toEqual({ kind: 'clear', source: 'fallback' });
    expect(receivedSignal).toBeDefined();
    expect(receivedSignal?.aborted).toBe(true);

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

    expect(getPersimmonDryMultiplier('clear', 'rain')).toBe(2);
    expect(getPersimmonDryMultiplier('wind', 'clear')).toBe(1.5);
    expect(canSpawnRareBobusang('fog', 'clear', null, '2027-01-02')).toBe(true);
    expect(canSpawnRareBobusang('fog', 'fog', '2027-01-02', '2027-01-02')).toBe(false);
  });

  it('enforces C-02: 0x0 Canvas guard, physical windowRect clipping (start AND end points 0px leak), stroked <Path>, and lowTierGpu mist removal', () => {
    // 1) 0x0 viewport guard: ZERO <skia.Canvas> mounted
    const zeroHtml = renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'rain',
        isIndoor: false,
        viewportWidth: 0,
        viewportHeight: 0,
      }),
    );
    expect(zeroHtml).toContain('data-testid="skia-weather-layer"');
    expect(capturedCanvasCount).toBe(0);

    // 2) Indoor rain: EVERY particle start AND end point (x+slantX, y+length) strictly inside windowRect
    const indoorRain = computeSkiaWeatherRenderPlan({
      weather: 'rain',
      isIndoor: true,
      lowTierGpu: false,
      viewportWidth: 360,
      viewportHeight: 640,
    });
    expect(indoorRain.clipToWindowMask).toBe(true);
    expect(indoorRain.indoorStraightRainPx).toBe(0);
    expect(indoorRain.indoorStraightRainStreakCount).toBe(0);
    const wr = indoorRain.windowRect!;
    for (const p of indoorRain.particles) {
      expect(p.x).toBeGreaterThanOrEqual(wr.x);
      expect(p.x).toBeLessThanOrEqual(wr.x + wr.width);
      expect(p.x + p.slantX).toBeGreaterThanOrEqual(wr.x);
      expect(p.x + p.slantX).toBeLessThanOrEqual(wr.x + wr.width);
      expect(p.y).toBeGreaterThanOrEqual(wr.y);
      expect(p.y).toBeLessThanOrEqual(wr.y + wr.height);
      expect(p.y + p.length).toBeGreaterThanOrEqual(wr.y);
      expect(p.y + p.length).toBeLessThanOrEqual(wr.y + wr.height);
    }

    // 3) Rendered indoor Skia layer uses physical clip container (overflow: hidden) + <Path style="stroke">
    const indoorHtml = renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'rain',
        isIndoor: true,
        lowTierGpu: false,
        viewportWidth: 360,
        viewportHeight: 800,
      }),
    );
    expect(indoorHtml).toContain('data-testid="skia-weather-window-clip"');
    expect(indoorHtml).toContain('overflow:hidden');
    expect(indoorHtml).toContain('data-clipped="true"');
    expect(capturedCanvasCount).toBe(1);
    expect(capturedPaths.length).toBeGreaterThan(0);
    for (const pathCall of capturedPaths) {
      expect(pathCall.style).toBe('stroke');
      expect(pathCall.strokeWidth).toBeGreaterThanOrEqual(1.5);
      expect(pathCall.strokeCap).toBe('round');
    }

    // 4) lowTierGpu drops mist gradient & halves particles
    capturedPaths.length = 0;
    capturedGradientCount = 0;
    renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'fog',
        isIndoor: false,
        lowTierGpu: false,
        viewportWidth: 360,
        viewportHeight: 800,
      }),
    );
    const normalPaths = capturedPaths.length;
    const normalGradients = capturedGradientCount;
    expect(normalGradients).toBeGreaterThan(0);

    capturedPaths.length = 0;
    capturedGradientCount = 0;
    renderToStaticMarkup(
      React.createElement(SkiaWeatherLayer, {
        weather: 'fog',
        isIndoor: false,
        lowTierGpu: true,
        viewportWidth: 360,
        viewportHeight: 800,
      }),
    );
    expect(capturedGradientCount).toBe(0);
    expect(capturedPaths.length).toBeLessThanOrEqual(Math.ceil(normalPaths / 2));
  });
});
