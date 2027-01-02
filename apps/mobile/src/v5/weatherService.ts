// v5.0 Keyless Open-Meteo Real Weather Sync (AbortController timeout) & Anti-Cheese Economy Guard
import type { WeatherKind } from './types';

export type { WeatherKind };

export type RealWeatherSource = 'open-meteo' | 'cached' | 'fallback';

export interface RealWeatherResult {
  readonly kind: WeatherKind;
  readonly source: RealWeatherSource;
}

export interface WeatherCoords {
  readonly lat: number;
  readonly lon: number;
}

export interface MinimalFetchResponse {
  readonly ok: boolean;
  readonly json: () => Promise<unknown>;
}

export interface MinimalFetchInit {
  readonly signal?: AbortSignal;
}

export type MinimalFetchImpl = (url: string, init?: MinimalFetchInit) => Promise<MinimalFetchResponse>;

export interface FetchRealWeatherOptions {
  readonly timeoutMs?: number;
  readonly cachedKind?: WeatherKind;
}

export const OPEN_METEO_BASE_URL = 'https://api.open-meteo.com/v1/forecast';
const WIND_THRESHOLD_KMH = 24;

export function mapOpenMeteoToWeatherKind(wmoCode: number, windSpeedKmh = 0): WeatherKind {
  if (!Number.isFinite(wmoCode)) return 'clear';
  const code = Math.round(wmoCode);
  if (code === 45 || code === 48) return 'fog';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82) || (code >= 95 && code <= 99)) {
    return 'rain';
  }
  if (Number.isFinite(windSpeedKmh) && windSpeedKmh >= WIND_THRESHOLD_KMH) {
    return 'wind';
  }
  return 'clear';
}

function buildOpenMeteoUrl(coords: WeatherCoords): string {
  const lat = Number(coords.lat.toFixed(2)); // broad city-level precision only (privacy-safe)
  const lon = Number(coords.lon.toFixed(2));
  return `${OPEN_METEO_BASE_URL}?latitude=${lat}&longitude=${lon}&current=weather_code,wind_speed_10m`;
}

export async function fetchRealWeather(
  coords: WeatherCoords | null | undefined,
  fetchImpl?: MinimalFetchImpl,
  opts?: FetchRealWeatherOptions,
): Promise<RealWeatherResult> {
  const fallbackResult = (): RealWeatherResult =>
    opts?.cachedKind
      ? { kind: opts.cachedKind, source: 'cached' }
      : { kind: 'clear', source: 'fallback' };

  if (!coords || !Number.isFinite(coords.lat) || !Number.isFinite(coords.lon)) {
    return fallbackResult();
  }

  const runtimeHttp = (globalThis as { fetch?: MinimalFetchImpl }).fetch;
  const doFetch: MinimalFetchImpl | null =
    fetchImpl ??
    (typeof runtimeHttp === 'function' ? (url: string, init?: MinimalFetchInit) => runtimeHttp(url, init) : null);

  if (!doFetch) {
    return fallbackResult();
  }

  const timeoutMs =
    typeof opts?.timeoutMs === 'number' && Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0
      ? opts.timeoutMs
      : 4_000;

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  try {
    const response = await Promise.race<MinimalFetchResponse | null>([
      doFetch(buildOpenMeteoUrl(coords), controller ? { signal: controller.signal } : undefined),
      new Promise<null>((resolve) => {
        timer = setTimeout(() => {
          controller?.abort();
          resolve(null);
        }, timeoutMs);
      }),
    ]);

    if (!response || !response.ok) {
      return fallbackResult();
    }

    const payload = (await response.json()) as {
      current?: { weather_code?: unknown; wind_speed_10m?: unknown };
    } | null;

    const rawCode = payload?.current?.weather_code;
    const rawWind = payload?.current?.wind_speed_10m;
    if (typeof rawCode !== 'number' || !Number.isFinite(rawCode)) {
      return fallbackResult();
    }
    const windKmh = typeof rawWind === 'number' && Number.isFinite(rawWind) ? rawWind : 0;
    return {
      kind: mapOpenMeteoToWeatherKind(rawCode, windKmh),
      source: 'open-meteo',
    };
  } catch {
    return fallbackResult();
  } finally {
    if (timer !== null) clearTimeout(timer);
  }
}

/** Visual & ASMR preview obeys manual dial immediately when user toggles it */
export function getDisplayWeather(real: WeatherKind, manualPreview: WeatherKind | null): WeatherKind {
  return manualPreview ?? real;
}

/**
 * Anti-cheese economy guard:
 * Manual weather dial NEVER changes economy multipliers (2x clear drying, 1.5x wind drying, rare fog spawns).
 */
export function getEffectiveEconomyWeather(
  real: WeatherKind,
  _manualPreview: WeatherKind | null,
): WeatherKind {
  return real;
}

export function getPersimmonDryMultiplier(
  real: WeatherKind,
  manualPreview: WeatherKind | null,
): number {
  const effective = getEffectiveEconomyWeather(real, manualPreview);
  switch (effective) {
    case 'clear':
      return 2.0;
    case 'wind':
      return 1.5;
    case 'rain':
      return 0;
    case 'snow':
      return 0.5;
    case 'fog':
      return 1.0;
  }
}

export function canSpawnRareBobusang(
  real: WeatherKind,
  manualPreview: WeatherKind | null,
  lastSpawnDayKey: string | null,
  todayKey: string,
): boolean {
  const effective = getEffectiveEconomyWeather(real, manualPreview);
  if (effective !== 'fog') return false;
  if (!todayKey || lastSpawnDayKey === todayKey) return false;
  return true;
}
