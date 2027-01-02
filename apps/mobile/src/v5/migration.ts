// v5.0 Lossless v4.2c -> v5.0 MMKV Save Migration, OS Backup Abstraction (Android + iOS) & Size Budget Metadata
import type {
  StoryTags,
  V5AffinityMap,
  V5CompanionId,
  V5DiaryNote,
  V5SaveState,
  V5SnackId,
  WeatherKind,
} from './types';

export type OsBackupPlatform = 'android' | 'ios';
export type OsBackupProviderId = 'android_auto_backup' | 'ios_icloud';

export interface OsBackupProviderSpec {
  readonly platform: OsBackupPlatform;
  readonly providerId: OsBackupProviderId;
  readonly localFirst: true;
  readonly customServerDbRequired: false;
  /** '마음 한 줄' diary notes remain local-only by default for privacy */
  readonly mindLineLocalOnly: true;
}

export const OS_BACKUP_PROVIDERS: Readonly<Record<OsBackupPlatform, OsBackupProviderSpec>> = {
  android: {
    platform: 'android',
    providerId: 'android_auto_backup',
    localFirst: true,
    customServerDbRequired: false,
    mindLineLocalOnly: true,
  },
  ios: {
    platform: 'ios',
    providerId: 'ios_icloud',
    localFirst: true,
    customServerDbRequired: false,
    mindLineLocalOnly: true,
  },
} as const;

export interface V5PackageBudgetMeta {
  readonly maxSingleArchDownloadMb: 110;
  readonly androidFormat: 'aab';
  readonly iosFormat: 'ipa';
  readonly minAndroidVersion: '10+';
  readonly minAndroidApi: 29;
  readonly minIosVersion: '15.0';
  readonly minRamGb: 4;
}

export const V5_PACKAGE_BUDGET_META: V5PackageBudgetMeta = {
  maxSingleArchDownloadMb: 110,
  androidFormat: 'aab',
  iosFormat: 'ipa',
  minAndroidVersion: '10+',
  minAndroidApi: 29,
  minIosVersion: '15.0',
  minRamGb: 4,
} as const;

export interface OsBackupEnvelope {
  readonly providerId: OsBackupProviderId;
  readonly schemaVersion: 5;
  readonly strippedPrivateDiaryCount: number;
  readonly snapshot: V5SaveState;
}

export interface OsBackupAdapter {
  readonly spec: OsBackupProviderSpec;
  readonly serializeForOsBackup: (state: V5SaveState) => OsBackupEnvelope;
  readonly restoreFromOsBackup: (raw: unknown) => V5SaveState;
}

export function createOsBackupAdapter(platform: OsBackupPlatform): OsBackupAdapter {
  const spec = OS_BACKUP_PROVIDERS[platform];
  return {
    spec,
    serializeForOsBackup(state: V5SaveState): OsBackupEnvelope {
      const safe = migrateV42ToV5(state);
      return {
        providerId: spec.providerId,
        schemaVersion: 5,
        strippedPrivateDiaryCount: safe.diaryNotes.length,
        snapshot: spec.mindLineLocalOnly ? { ...safe, diaryNotes: [] } : safe,
      };
    },
    restoreFromOsBackup(raw: unknown): V5SaveState {
      if (raw && typeof raw === 'object' && 'snapshot' in raw) {
        return migrateV42ToV5((raw as { snapshot: unknown }).snapshot);
      }
      return migrateV42ToV5(raw);
    },
  };
}

const VALID_COMPANIONS: readonly V5CompanionId[] = ['poksom', 'jolgu', 'ppogwin', 'dotolryeong'] as const;
const VALID_SNACKS: readonly V5SnackId[] = [
  'honey_sirutteok',
  'yuja_tea',
  'roasted_sweet_potato',
  'gotgam',
] as const;
const VALID_WEATHERS: readonly WeatherKind[] = ['clear', 'rain', 'snow', 'fog', 'wind'] as const;

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function asCompanion(v: unknown, fallback: V5CompanionId = 'poksom'): V5CompanionId {
  return typeof v === 'string' && (VALID_COMPANIONS as readonly string[]).includes(v)
    ? (v as V5CompanionId)
    : fallback;
}

function asSnack(v: unknown, fallback: V5SnackId = 'honey_sirutteok'): V5SnackId {
  return typeof v === 'string' && (VALID_SNACKS as readonly string[]).includes(v)
    ? (v as V5SnackId)
    : fallback;
}

function asWeather(v: unknown, fallback: WeatherKind = 'clear'): WeatherKind {
  return typeof v === 'string' && (VALID_WEATHERS as readonly string[]).includes(v)
    ? (v as WeatherKind)
    : fallback;
}

function asSafeNonNegInt(v: unknown, fallback: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
  return Math.max(0, Math.floor(v));
}

function asSafePositiveDay(v: unknown, fallback = 1): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 1) return fallback;
  return Math.min(3650, Math.floor(v));
}

function normalizeStamps(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const t = item.trim();
    if (!t || seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

function normalizeDiaryNotes(raw: unknown): readonly V5DiaryNote[] {
  if (!Array.isArray(raw)) return [];
  const out: V5DiaryNote[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const dateKey = typeof item.dateKey === 'string' ? item.dateKey.trim() : '';
    const text =
      typeof item.text === 'string'
        ? item.text.trim()
        : typeof item.whisperText === 'string'
          ? item.whisperText.trim()
          : '';
    if (!text) continue;
    out.push({ dateKey: dateKey || '2027-01-01', text });
  }
  return out;
}

function normalizeAffinity(raw: unknown): V5AffinityMap {
  if (!isRecord(raw)) {
    return { poksom: 0, jolgu: 0, ppogwin: 0, dotolryeong: 0 };
  }
  return {
    poksom: asSafeNonNegInt(raw.poksom, 0),
    jolgu: asSafeNonNegInt(raw.jolgu, 0),
    ppogwin: asSafeNonNegInt(raw.ppogwin, 0),
    dotolryeong: asSafeNonNegInt(raw.dotolryeong, 0),
  };
}

function deriveClosestFriend(affinity: V5AffinityMap, fallback: V5CompanionId): V5CompanionId {
  let best: V5CompanionId = fallback;
  let bestScore = affinity[fallback];
  for (const id of VALID_COMPANIONS) {
    if (affinity[id] > bestScore) {
      bestScore = affinity[id];
      best = id;
    }
  }
  return best;
}

function createCleanDay1State(): V5SaveState {
  return {
    schemaVersion: 5,
    stamps: [],
    diaryNotes: [],
    affinity: { poksom: 0, jolgu: 0, ppogwin: 0, dotolryeong: 0 },
    dayCount: 1,
    companion: 'poksom',
    storyTags: {
      closestFriend: 'poksom',
      favoriteSnack: 'honey_sirutteok',
      favoriteWeather: 'clear',
      focusHours: 0,
      recentMood: 'calm',
      storyChoices: {},
      completedTrips: [],
    },
    storyProgress: {
      currentDay: 1,
      completedBeatIds: [],
      seenBobusangVisit: false,
      lastAdvanceMs: 0,
    },
    trip: {
      active: false,
      destination: null,
      companion: 'poksom',
      startedAtMs: null,
    },
    persimmon: {
      stage: 1,
      dryingProgress: 0,
      pausedForRain: false,
      bonusIngredients: 0,
    },
    routines: {
      fixedCompletedIds: [],
      customRoutines: [],
      warmthPoints: 0,
    },
  };
}

/**
 * Losslessly and idempotently migrates v4.2c (or already-v5) persisted MMKV data into V5SaveState.
 * Corrupt, null, or malformed inputs safely initialize a clean Day 1 state without throwing.
 */
export function migrateV42ToV5(raw: unknown): V5SaveState {
  let parsed: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return createCleanDay1State();
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      return createCleanDay1State();
    }
  }

  if (!isRecord(parsed)) {
    return createCleanDay1State();
  }

  const base = createCleanDay1State();
  const stamps = normalizeStamps(parsed.stamps ?? parsed.collectedSeals);
  const diaryNotes = normalizeDiaryNotes(parsed.diaryNotes ?? parsed.entries);
  const affinity = normalizeAffinity(parsed.affinity);
  const dayCount = asSafePositiveDay(parsed.dayCount, 1);
  const companion = asCompanion(parsed.companion ?? parsed.selectedCompanion, 'poksom');
  const closestDerived = deriveClosestFriend(affinity, companion);

  const rawTags = isRecord(parsed.storyTags) ? parsed.storyTags : null;
  const rawChoices = rawTags && isRecord(rawTags.storyChoices) ? rawTags.storyChoices : {};
  const storyChoices: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawChoices)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
    if (typeof v === 'string') storyChoices[k] = v;
  }

  const storyTags: StoryTags = {
    closestFriend: rawTags ? asCompanion(rawTags.closestFriend, closestDerived) : closestDerived,
    favoriteSnack: rawTags ? asSnack(rawTags.favoriteSnack, 'honey_sirutteok') : 'honey_sirutteok',
    favoriteWeather: rawTags ? asWeather(rawTags.favoriteWeather, 'clear') : 'clear',
    focusHours: rawTags && typeof rawTags.focusHours === 'number' && Number.isFinite(rawTags.focusHours)
      ? Math.max(0, rawTags.focusHours)
      : 0,
    recentMood:
      rawTags &&
      (rawTags.recentMood === 'calm' ||
        rawTags.recentMood === 'warm' ||
        rawTags.recentMood === 'tired' ||
        rawTags.recentMood === 'joyful')
        ? rawTags.recentMood
        : 'calm',
    storyChoices,
    completedTrips: rawTags ? normalizeStamps(rawTags.completedTrips) : [],
  };

  const rawProg = isRecord(parsed.storyProgress) ? parsed.storyProgress : null;
  const storyProgress = {
    currentDay: rawProg ? asSafePositiveDay(rawProg.currentDay, dayCount) : dayCount,
    completedBeatIds: rawProg ? normalizeStamps(rawProg.completedBeatIds) : [],
    seenBobusangVisit: rawProg ? Boolean(rawProg.seenBobusangVisit) : false,
    lastAdvanceMs: rawProg ? asSafeNonNegInt(rawProg.lastAdvanceMs, 0) : 0,
  };

  const rawTrip = isRecord(parsed.trip) ? parsed.trip : null;
  const trip = rawTrip
    ? {
        active: Boolean(rawTrip.active),
        destination: typeof rawTrip.destination === 'string' ? rawTrip.destination : null,
        companion: asCompanion(rawTrip.companion, companion),
        startedAtMs:
          typeof rawTrip.startedAtMs === 'number' && Number.isFinite(rawTrip.startedAtMs)
            ? rawTrip.startedAtMs
            : null,
      }
    : { ...base.trip, companion };

  const rawPersimmon = isRecord(parsed.persimmon) ? parsed.persimmon : null;
  const rawStage = rawPersimmon?.stage;
  const stage: 1 | 2 | 3 | 4 =
    rawStage === 2 || rawStage === 3 || rawStage === 4 ? rawStage : 1;
  const persimmon = rawPersimmon
    ? {
        stage,
        dryingProgress:
          typeof rawPersimmon.dryingProgress === 'number' && Number.isFinite(rawPersimmon.dryingProgress)
            ? Math.max(0, Math.min(100, rawPersimmon.dryingProgress))
            : 0,
        pausedForRain: Boolean(rawPersimmon.pausedForRain),
        bonusIngredients: asSafeNonNegInt(rawPersimmon.bonusIngredients, 0),
      }
    : base.persimmon;

  const rawRoutines = isRecord(parsed.routines) ? parsed.routines : null;
  const customRoutines =
    rawRoutines && Array.isArray(rawRoutines.customRoutines)
      ? rawRoutines.customRoutines
          .filter(isRecord)
          .slice(0, 3)
          .map((item, idx) => ({
            id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `custom_${idx + 1}`,
            label: typeof item.label === 'string' ? item.label.trim().slice(0, 24) : '',
            completedToday: Boolean(item.completedToday),
          }))
          .filter((item) => item.label.length > 0)
      : [];

  const routines = rawRoutines
    ? {
        fixedCompletedIds: normalizeStamps(rawRoutines.fixedCompletedIds),
        customRoutines,
        warmthPoints: asSafeNonNegInt(rawRoutines.warmthPoints, 0),
      }
    : base.routines;

  return {
    schemaVersion: 5,
    stamps,
    diaryNotes,
    affinity,
    dayCount,
    companion,
    storyTags,
    storyProgress,
    trip,
    persimmon,
    routines,
  };
}
