// Phase 3 Hanok seasonal & manual weather micro-moment pure TS engine.
// - 4 seasons x 24 solar terms x 5 time slots x 5 R11-safe manual weather moods.
// - 100% offline deterministic (0 GPS, 0 location permission, 0 network calls).
// - Automatically suppresses particles & motion when reduceMotion=true or quietMode=true.
import type { Locale } from '../i18n';
import rawPhase3 from './phase3Content.data.json';
import { isValidEpochMs } from './refreshments';

const DEFAULT_KST_OFFSET_MIN = 540;
const FALLBACK_EPOCH_MS = Date.UTC(2026, 11, 22, 3, 0, 0); // 2026-12-22 12:00 KST (Dongji)
// JS Date upper bound minus max +/-14h timezone offset (M-3 Invalid Date guard)
const MAX_SAFE_DATE_MS = 8_640_000_000_000_000 - 14 * 3_600_000;

export const SEASONAL_SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
export type SeasonalSeasonId = (typeof SEASONAL_SEASONS)[number];

export const SEASONAL_TIME_SLOTS = ['dawn', 'morning', 'day', 'dusk', 'night'] as const;
export type SeasonalTimeSlot = (typeof SEASONAL_TIME_SLOTS)[number];

export const MANUAL_WEATHER_MOODS = ['clear', 'rain', 'snow', 'mist', 'breeze'] as const;
export type ManualWeatherMood = (typeof MANUAL_WEATHER_MOODS)[number];

export const SOLAR_TERM_IDS = [
  'ipchun',
  'usu',
  'gyeongchip',
  'chunbun',
  'cheongmyeong',
  'gogu',
  'ipha',
  'soman',
  'mangjong',
  'haji',
  'soseo',
  'daeseo',
  'ipchu',
  'cheoseo',
  'baengno',
  'chubun',
  'hallo',
  'sanggang',
  'ipdong',
  'soseol',
  'daeseol',
  'dongji',
  'sohan',
  'daehan',
] as const;
export type SolarTermId = (typeof SOLAR_TERM_IDS)[number];

export type AmbientParticleHint =
  | 'none'
  | 'petals'
  | 'dust_motes'
  | 'rain_drops'
  | 'snow_flakes'
  | 'mist_veil'
  | 'fireflies'
  | 'dry_leaves'
  | 'breeze_reed';

export type AmbientMotionIntensity = 'none' | 'subtle' | 'gentle';

export type SeasonalSoundHint =
  | 'quiet'
  | 'eaves_rain'
  | 'bamboo_wind'
  | 'kettle_steam'
  | 'windchime'
  | 'hearth_embers'
  | 'inkstone_grind';

export interface SolarTermSpec {
  readonly id: SolarTermId;
  readonly season: SeasonalSeasonId;
  readonly month: number;
  readonly day: number;
  readonly koName: string;
  readonly enName: string;
  readonly koLine: string;
  readonly enLine: string;
}

export interface SeasonalAmbientTokens {
  readonly lightLevel: number;
  readonly colorTempK: number;
  readonly tintHex: string;
  readonly shadowAngleDeg: number;
  readonly aoAlpha: number;
  readonly particleHint: AmbientParticleHint;
  readonly motionIntensity: AmbientMotionIntensity;
}

export interface SeasonalMicroMoment {
  readonly season: SeasonalSeasonId;
  readonly solarTerm: SolarTermSpec;
  readonly timeSlot: SeasonalTimeSlot;
  readonly weather: ManualWeatherMood;
  readonly locale: Locale;
  readonly title: string;
  readonly poeticLine: string;
  readonly ambient: SeasonalAmbientTokens;
  readonly soundHint: SeasonalSoundHint;
  readonly reduceMotionApplied: boolean;
  readonly quietApplied: boolean;
  readonly offlineDeterministic: true;
}

export interface ResolveSeasonalMomentInput {
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
  readonly weather?: ManualWeatherMood;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
}

export const SOLAR_TERMS_24: readonly SolarTermSpec[] =
  rawPhase3.seasonal.solarTerms as readonly SolarTermSpec[];

interface BaseAmbientCell {
  readonly lightLevel: number;
  readonly colorTempK: number;
  readonly tintHex: string;
  readonly shadowAngleDeg: number;
  readonly aoAlpha: number;
  readonly particleHint: AmbientParticleHint;
  readonly soundHint: SeasonalSoundHint;
}

const SEASON_SLOT_MATRIX: Readonly<
  Record<SeasonalSeasonId, Readonly<Record<SeasonalTimeSlot, BaseAmbientCell>>>
> = {
  spring: {
    dawn: { lightLevel: 0.56, colorTempK: 5100, tintHex: '#E8EFEA', shadowAngleDeg: 18, aoAlpha: 0.16, particleHint: 'mist_veil', soundHint: 'kettle_steam' },
    morning: { lightLevel: 0.82, colorTempK: 4800, tintHex: '#F6EFE2', shadowAngleDeg: 26, aoAlpha: 0.22, particleHint: 'petals', soundHint: 'windchime' },
    day: { lightLevel: 0.94, colorTempK: 5200, tintHex: '#F8F2E6', shadowAngleDeg: 36, aoAlpha: 0.26, particleHint: 'petals', soundHint: 'bamboo_wind' },
    dusk: { lightLevel: 0.62, colorTempK: 3600, tintHex: '#ECC9A3', shadowAngleDeg: 20, aoAlpha: 0.28, particleHint: 'dust_motes', soundHint: 'inkstone_grind' },
    night: { lightLevel: 0.26, colorTempK: 2900, tintHex: '#1F2937', shadowAngleDeg: -24, aoAlpha: 0.34, particleHint: 'petals', soundHint: 'eaves_rain' },
  },
  summer: {
    dawn: { lightLevel: 0.6, colorTempK: 5600, tintHex: '#E3EFEA', shadowAngleDeg: 22, aoAlpha: 0.18, particleHint: 'mist_veil', soundHint: 'bamboo_wind' },
    morning: { lightLevel: 0.88, colorTempK: 5800, tintHex: '#F5F4EC', shadowAngleDeg: 34, aoAlpha: 0.26, particleHint: 'dust_motes', soundHint: 'windchime' },
    day: { lightLevel: 0.96, colorTempK: 6100, tintHex: '#F7F5EE', shadowAngleDeg: 46, aoAlpha: 0.32, particleHint: 'breeze_reed', soundHint: 'bamboo_wind' },
    dusk: { lightLevel: 0.64, colorTempK: 3800, tintHex: '#EAB88C', shadowAngleDeg: 24, aoAlpha: 0.3, particleHint: 'fireflies', soundHint: 'windchime' },
    night: { lightLevel: 0.24, colorTempK: 3100, tintHex: '#16202C', shadowAngleDeg: -22, aoAlpha: 0.34, particleHint: 'fireflies', soundHint: 'bamboo_wind' },
  },
  autumn: {
    dawn: { lightLevel: 0.54, colorTempK: 4700, tintHex: '#EAE8E1', shadowAngleDeg: 16, aoAlpha: 0.18, particleHint: 'mist_veil', soundHint: 'kettle_steam' },
    morning: { lightLevel: 0.8, colorTempK: 4500, tintHex: '#F4EBDD', shadowAngleDeg: 28, aoAlpha: 0.24, particleHint: 'dust_motes', soundHint: 'inkstone_grind' },
    day: { lightLevel: 0.88, colorTempK: 4400, tintHex: '#F3E7D4', shadowAngleDeg: 34, aoAlpha: 0.28, particleHint: 'dry_leaves', soundHint: 'windchime' },
    dusk: { lightLevel: 0.56, colorTempK: 3200, tintHex: '#DFAD7A', shadowAngleDeg: 18, aoAlpha: 0.32, particleHint: 'dry_leaves', soundHint: 'hearth_embers' },
    night: { lightLevel: 0.22, colorTempK: 2700, tintHex: '#171F2C', shadowAngleDeg: -26, aoAlpha: 0.36, particleHint: 'dry_leaves', soundHint: 'hearth_embers' },
  },
  winter: {
    dawn: { lightLevel: 0.48, colorTempK: 4200, tintHex: '#E7E9EE', shadowAngleDeg: 14, aoAlpha: 0.2, particleHint: 'snow_flakes', soundHint: 'kettle_steam' },
    morning: { lightLevel: 0.74, colorTempK: 4200, tintHex: '#F6F1E7', shadowAngleDeg: 24, aoAlpha: 0.26, particleHint: 'dust_motes', soundHint: 'kettle_steam' },
    day: { lightLevel: 0.82, colorTempK: 4100, tintHex: '#F5EFE4', shadowAngleDeg: 32, aoAlpha: 0.28, particleHint: 'snow_flakes', soundHint: 'hearth_embers' },
    dusk: { lightLevel: 0.48, colorTempK: 2900, tintHex: '#D9A773', shadowAngleDeg: 16, aoAlpha: 0.34, particleHint: 'snow_flakes', soundHint: 'hearth_embers' },
    night: { lightLevel: 0.2, colorTempK: 2500, tintHex: '#111827', shadowAngleDeg: -28, aoAlpha: 0.38, particleHint: 'snow_flakes', soundHint: 'hearth_embers' },
  },
};

export function isManualWeatherMood(value: unknown): value is ManualWeatherMood {
  return typeof value === 'string' && (MANUAL_WEATHER_MOODS as readonly string[]).includes(value);
}

function normalizeTz(tzOffsetMin?: number): number {
  if (typeof tzOffsetMin === 'number' && Number.isFinite(tzOffsetMin) && Math.abs(tzOffsetMin) <= 14 * 60) {
    return Math.round(tzOffsetMin);
  }
  return DEFAULT_KST_OFFSET_MIN;
}

// nowMs <= 0 or > MAX_SAFE_DATE_MS (including NaN/Infinity/1e16/MAX_SAFE_INTEGER) deterministically falls back to FALLBACK_EPOCH_MS (Dongji midday).
function localCalendarParts(nowMs: number, tzOffsetMin?: number): {
  readonly month: number;
  readonly day: number;
  readonly hour: number;
} {
  const tz = normalizeTz(tzOffsetMin);
  const safeMs = isValidEpochMs(nowMs) && nowMs <= MAX_SAFE_DATE_MS ? nowMs : FALLBACK_EPOCH_MS;
  let shifted = new Date(safeMs + tz * 60_000);
  if (!Number.isFinite(shifted.getTime())) {
    shifted = new Date(FALLBACK_EPOCH_MS + tz * 60_000);
  }
  return {
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
  };
}

export function resolveSeasonalTimeSlot(nowMs: number, tzOffsetMin?: number): SeasonalTimeSlot {
  const { hour } = localCalendarParts(nowMs, tzOffsetMin);
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'dusk';
  return 'night';
}

/** Deterministic offline 24-solar-term lookup by local calendar month/day. */
export function resolveSolarTerm(nowMs: number, tzOffsetMin?: number): SolarTermSpec {
  const { month, day } = localCalendarParts(nowMs, tzOffsetMin);
  const md = month * 100 + day;

  // Sort solar terms in calendar order (Jan 5 Sohan -> Dec 21 Dongji)
  const ordered = [...SOLAR_TERMS_24].sort((a, b) => a.month * 100 + a.day - (b.month * 100 + b.day));
  let matched = ordered[ordered.length - 1]!; // Jan 1..4 belongs to previous year's Dongji
  for (const term of ordered) {
    if (term.month * 100 + term.day <= md) {
      matched = term;
    } else {
      break;
    }
  }
  return matched;
}

function applyWeatherAmbient(
  base: BaseAmbientCell,
  weather: ManualWeatherMood,
  suppressMotion: boolean,
): { readonly ambient: SeasonalAmbientTokens; readonly soundHint: SeasonalSoundHint } {
  let lightLevel = base.lightLevel;
  let colorTempK = base.colorTempK;
  let aoAlpha = base.aoAlpha;
  let particleHint: AmbientParticleHint = base.particleHint;
  let soundHint: SeasonalSoundHint = base.soundHint;
  let motionIntensity: AmbientMotionIntensity = 'gentle';

  if (weather === 'rain') {
    lightLevel = Math.max(0.18, Number((base.lightLevel * 0.88).toFixed(2)));
    colorTempK = Math.max(2400, base.colorTempK - 300);
    aoAlpha = Number((base.aoAlpha * 0.72).toFixed(2));
    particleHint = 'rain_drops';
    soundHint = 'eaves_rain';
  } else if (weather === 'snow') {
    lightLevel = Math.min(0.95, Number((base.lightLevel * 1.04).toFixed(2)));
    colorTempK = Math.max(2400, base.colorTempK - 150);
    particleHint = 'snow_flakes';
    soundHint = 'hearth_embers';
  } else if (weather === 'mist') {
    lightLevel = Math.max(0.2, Number((base.lightLevel * 0.92).toFixed(2)));
    colorTempK = Math.max(2500, base.colorTempK - 220);
    aoAlpha = Number((base.aoAlpha * 0.65).toFixed(2));
    particleHint = 'mist_veil';
    motionIntensity = 'subtle';
  } else if (weather === 'breeze') {
    particleHint = base.particleHint === 'snow_flakes' ? 'snow_flakes' : 'breeze_reed';
    soundHint = 'bamboo_wind';
  }

  if (suppressMotion) {
    particleHint = 'none';
    motionIntensity = 'none';
  }

  return {
    ambient: {
      lightLevel,
      colorTempK,
      tintHex: base.tintHex,
      shadowAngleDeg: base.shadowAngleDeg,
      aoAlpha,
      particleHint,
      motionIntensity,
    },
    soundHint,
  };
}

/**
 * Resolves the current hanok seasonal/weather micro-moment offline & deterministically.
 */
export function resolveSeasonalMicroMoment(input: ResolveSeasonalMomentInput): SeasonalMicroMoment {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const weather: ManualWeatherMood = isManualWeatherMood(input.weather) ? input.weather : 'clear';
  const reduceMotion = input.reduceMotion === true;
  const quietMode = input.quietMode === true;

  const solarTerm = resolveSolarTerm(input.nowMs, input.tzOffsetMin);
  const season = solarTerm.season;
  const timeSlot = resolveSeasonalTimeSlot(input.nowMs, input.tzOffsetMin);
  const baseCell = SEASON_SLOT_MATRIX[season][timeSlot];
  const { ambient, soundHint } = applyWeatherAmbient(baseCell, weather, reduceMotion || quietMode);

  if (quietMode) {
    const q = rawPhase3.seasonal.quietMoment;
    return {
      season,
      solarTerm,
      timeSlot,
      weather,
      locale,
      title: locale === 'en' ? q.enTitle : q.koTitle,
      poeticLine: locale === 'en' ? q.enLine : q.koLine,
      ambient,
      soundHint: 'quiet',
      reduceMotionApplied: reduceMotion,
      quietApplied: true,
      offlineDeterministic: true,
    };
  }

  const slotCopy = rawPhase3.seasonal.slotOverrides[season][timeSlot];
  const weatherCopy = rawPhase3.seasonal.weatherMoods[weather];
  const slotLabel = rawPhase3.seasonal.timeSlots[timeSlot][locale];
  const termName = locale === 'en' ? solarTerm.enName : solarTerm.koName;
  const weatherLabel = locale === 'en' ? weatherCopy.enLabel : weatherCopy.koLabel;

  const title =
    weather === 'clear' ? `${termName} · ${slotLabel}` : `${termName} · ${weatherLabel}`;

  let poeticLine: string;
  if (weather !== 'clear') {
    poeticLine = locale === 'en' ? weatherCopy.enLine : weatherCopy.koLine;
  } else if (timeSlot === 'morning' || timeSlot === 'day') {
    poeticLine = locale === 'en' ? solarTerm.enLine : solarTerm.koLine;
  } else {
    poeticLine = locale === 'en' ? slotCopy.en : slotCopy.ko;
  }

  return {
    season,
    solarTerm,
    timeSlot,
    weather,
    locale,
    title,
    poeticLine,
    ambient,
    soundHint,
    reduceMotionApplied: reduceMotion,
    quietApplied: false,
    offlineDeterministic: true,
  };
}
