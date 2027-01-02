// v5.0 Lossless v4.2c (3-key MMKV + flat fixture) -> v5.0 Migration, Persistence, OS Backup Abstraction & Size Budget Metadata
import {
  NIGHT_RITUAL_STORAGE_KEY,
  PHASE1_RAISING_STORAGE_KEY,
  V42_JOURNEY_STORAGE_KEY,
  type KeyValueStore,
} from '../raising';
import type {
  StoryTags,
  V5AffinityMap,
  V5CompanionId,
  V5DiaryNote,
  V5SaveState,
  V5SnackId,
  V5TripState,
  WeatherKind,
} from './types';

export const V5_STATE_STORAGE_KEY = 'mongmang.v5.hanok.v1' as const;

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

function tryParseJson(raw: unknown): unknown {
  if (typeof raw !== 'string') return raw;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    return null;
  }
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

function normalizeStringList(raw: unknown): readonly string[] {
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

function mergeUniqueStrings(...lists: ReadonlyArray<readonly string[]>): readonly string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const list of lists) {
    for (const item of list) {
      if (!item || seen.has(item)) continue;
      seen.add(item);
      out.push(item);
    }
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
      lastRainRescueDayKey: null,
    },
    routines: {
      fixedCompletedIds: [],
      customRoutines: [],
      warmthPoints: 0,
      rewardedTodayIds: [],
    },
  };
}

function isPhase1RaisingShape(obj: Record<string, unknown>): boolean {
  return isRecord(obj.care) || isRecord(obj.inkSeals) || isRecord(obj.friendVisits) || isRecord(obj.outingArchive);
}

function extractPhase1RaisingFields(raising: Record<string, unknown>): {
  readonly stamps: readonly string[];
  readonly affinity: V5AffinityMap;
  readonly dayCount: number;
  readonly completedTrips: readonly string[];
  readonly trip: V5TripState | null;
  readonly preferredCompanion: V5CompanionId | null;
} {
  // inkSeals.unlockedAtById -> stamp IDs
  const inkSeals = isRecord(raising.inkSeals) ? raising.inkSeals : null;
  const unlockedMap = inkSeals && isRecord(inkSeals.unlockedAtById) ? inkSeals.unlockedAtById : null;
  const sealIds = unlockedMap
    ? Object.entries(unlockedMap)
        .filter(([k, v]) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && typeof v === 'number' && Number.isFinite(v))
        .map(([k]) => k)
    : [];

  // care.activeDayKeys.length -> dayCount
  const care = isRecord(raising.care) ? raising.care : null;
  const activeDayCount = care && Array.isArray(care.activeDayKeys) ? care.activeDayKeys.length : 0;
  const dayCount = Math.max(1, activeDayCount);

  // friendVisits.intimacyByFriend + outingArchive.companionMeetCounts -> affinity
  const friendVisits = isRecord(raising.friendVisits) ? raising.friendVisits : null;
  const intimacy = friendVisits && isRecord(friendVisits.intimacyByFriend) ? friendVisits.intimacyByFriend : null;
  const outingArchive = isRecord(raising.outingArchive) ? raising.outingArchive : null;
  const meetCounts = outingArchive && isRecord(outingArchive.companionMeetCounts) ? outingArchive.companionMeetCounts : null;

  const affinity: V5AffinityMap = {
    poksom: asSafeNonNegInt(intimacy?.poksom, 0) + asSafeNonNegInt(meetCounts?.poksom, 0),
    jolgu: asSafeNonNegInt(intimacy?.jolgu, 0) + asSafeNonNegInt(meetCounts?.jolgu, 0),
    ppogwin: asSafeNonNegInt(intimacy?.ppogwin, 0) + asSafeNonNegInt(meetCounts?.ppogwin, 0),
    dotolryeong: asSafeNonNegInt(intimacy?.dotolryeong, 0) + asSafeNonNegInt(meetCounts?.dotolryeong, 0),
  };

  const visitedDestinations = outingArchive ? normalizeStringList(outingArchive.visitedDestinations) : [];

  let trip: V5TripState | null = null;
  let preferredCompanion: V5CompanionId | null = null;
  const activeOuting = isRecord(raising.activeOuting) ? raising.activeOuting : null;
  if (activeOuting) {
    const outComp = asCompanion(activeOuting.companionId, 'poksom');
    preferredCompanion = outComp;
    const isClaimed = Boolean(activeOuting.claimed);
    if (!isClaimed) {
      trip = {
        active: true,
        destination: typeof activeOuting.destinationId === 'string' ? activeOuting.destinationId : null,
        companion: outComp,
        startedAtMs:
          typeof activeOuting.departedAtMs === 'number' && Number.isFinite(activeOuting.departedAtMs)
            ? activeOuting.departedAtMs
            : null,
      };
    }
  }

  return {
    stamps: normalizeStringList(sealIds),
    affinity,
    dayCount,
    completedTrips: visitedDestinations,
    trip,
    preferredCompanion,
  };
}

/**
 * Losslessly and idempotently migrates v4.2c persisted MMKV data into V5SaveState.
 * Supports:
 * 1) Real v4.2c 3-key bundle `{ raising, nightEntries, journey }` (from `loadOrMigrateV5State`)
 * 2) Direct `Phase1RaisingState` object (`mongmang.phase1.raising.v1`)
 * 3) Flat v4.2 fixture (`{ stamps, diaryNotes, affinity, dayCount, companion }`)
 * 4) Existing v5 state (`schemaVersion: 5`) — strictly idempotent
 * 5) Null / corrupt / malformed inputs — initializes clean Day 1 state without throwing.
 */
export function migrateV42ToV5(raw: unknown): V5SaveState {
  const parsed = tryParseJson(raw);
  if (!isRecord(parsed)) {
    return createCleanDay1State();
  }

  const base = createCleanDay1State();

  // Case A: Real v4.2c multi-key bundle `{ raising, nightEntries, journey }` or direct Phase1RaisingState
  const isMultiBundle = 'raising' in parsed || 'nightEntries' in parsed || 'journey' in parsed;
  const raisingObj = isMultiBundle
    ? (isRecord(tryParseJson(parsed.raising)) ? (tryParseJson(parsed.raising) as Record<string, unknown>) : null)
    : isPhase1RaisingShape(parsed)
      ? parsed
      : null;
  const journeyObj = isMultiBundle
    ? (isRecord(tryParseJson(parsed.journey)) ? (tryParseJson(parsed.journey) as Record<string, unknown>) : null)
    : null;
  const nightRaw = isMultiBundle ? tryParseJson(parsed.nightEntries) : null;

  if (raisingObj || journeyObj || Array.isArray(nightRaw)) {
    const rFields = raisingObj
      ? extractPhase1RaisingFields(raisingObj)
      : {
          stamps: [],
          affinity: { poksom: 0, jolgu: 0, ppogwin: 0, dotolryeong: 0 },
          dayCount: 1,
          completedTrips: [],
          trip: null,
          preferredCompanion: null,
        };

    const diaryNotes = normalizeDiaryNotes(nightRaw);
    const journeyDestinations = journeyObj ? normalizeStringList(journeyObj.collectedV42Destinations) : [];
    const completedTrips = mergeUniqueStrings(rFields.completedTrips, journeyDestinations);

    const journeyCompanionRaw = journeyObj?.selectedCompanion;
    const companion: V5CompanionId =
      typeof journeyCompanionRaw === 'string' &&
      (VALID_COMPANIONS as readonly string[]).includes(journeyCompanionRaw)
        ? (journeyCompanionRaw as V5CompanionId)
        : (rFields.preferredCompanion ?? deriveClosestFriend(rFields.affinity, 'poksom'));

    const closestFriend = deriveClosestFriend(rFields.affinity, companion);

    return {
      ...base,
      stamps: rFields.stamps,
      diaryNotes,
      affinity: rFields.affinity,
      dayCount: rFields.dayCount,
      companion,
      storyTags: {
        ...base.storyTags,
        closestFriend,
        completedTrips,
      },
      storyProgress: {
        ...base.storyProgress,
        currentDay: rFields.dayCount,
      },
      trip: rFields.trip ?? { ...base.trip, companion },
    };
  }

  // Case B: Existing v5 state or flat v4.2 fixture
  const stamps = normalizeStringList(parsed.stamps ?? parsed.collectedSeals);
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
    focusHours:
      rawTags && typeof rawTags.focusHours === 'number' && Number.isFinite(rawTags.focusHours)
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
    completedTrips: rawTags ? normalizeStringList(rawTags.completedTrips) : [],
  };

  const rawProg = isRecord(parsed.storyProgress) ? parsed.storyProgress : null;
  const storyProgress = {
    currentDay: rawProg ? asSafePositiveDay(rawProg.currentDay, dayCount) : dayCount,
    completedBeatIds: rawProg ? normalizeStringList(rawProg.completedBeatIds) : [],
    seenBobusangVisit: rawProg ? Boolean(rawProg.seenBobusangVisit) : false,
    lastAdvanceMs: rawProg ? asSafeNonNegInt(rawProg.lastAdvanceMs, 0) : 0,
  };

  const rawTrip = isRecord(parsed.trip) ? parsed.trip : null;
  const trip: V5TripState = rawTrip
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
        lastRainRescueDayKey:
          typeof rawPersimmon.lastRainRescueDayKey === 'string' && rawPersimmon.lastRainRescueDayKey.trim()
            ? rawPersimmon.lastRainRescueDayKey.trim()
            : null,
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
        fixedCompletedIds: normalizeStringList(rawRoutines.fixedCompletedIds),
        customRoutines,
        warmthPoints: asSafeNonNegInt(rawRoutines.warmthPoints, 0),
        rewardedTodayIds: normalizeStringList(rawRoutines.rewardedTodayIds),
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

/**
 * Persists V5SaveState safely to MMKV/KeyValueStore under `V5_STATE_STORAGE_KEY`.
 */
export function saveV5State(storage: KeyValueStore | null | undefined, state: V5SaveState): boolean {
  if (!storage) return false;
  try {
    storage.set(V5_STATE_STORAGE_KEY, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

/**
 * Loads existing V5SaveState from MMKV, or losslessly migrates the 3 real v4.2c keys
 * (`mongmang.phase1.raising.v1`, `mongmang.phase2.nightRitual.v1`, `mongmang.v42.journey.v1`)
 * and persists the migrated state cleanly while leaving original v4.2c keys untouched.
 */
export function loadOrMigrateV5State(storage: KeyValueStore | null | undefined): V5SaveState {
  if (!storage) return createCleanDay1State();
  try {
    const existingV5Raw = storage.getString(V5_STATE_STORAGE_KEY);
    if (existingV5Raw) {
      const parsedV5 = tryParseJson(existingV5Raw);
      if (isRecord(parsedV5) && parsedV5.schemaVersion === 5) {
        return migrateV42ToV5(parsedV5);
      }
    }

    const raisingRaw = storage.getString(PHASE1_RAISING_STORAGE_KEY);
    const nightRaw = storage.getString(NIGHT_RITUAL_STORAGE_KEY);
    const journeyRaw = storage.getString(V42_JOURNEY_STORAGE_KEY);

    if (raisingRaw || nightRaw || journeyRaw) {
      const migrated = migrateV42ToV5({
        raising: raisingRaw ?? null,
        nightEntries: nightRaw ?? null,
        journey: journeyRaw ?? null,
      });
      saveV5State(storage, migrated);
      return migrated;
    }
  } catch {
    return createCleanDay1State();
  }
  return createCleanDay1State();
}
