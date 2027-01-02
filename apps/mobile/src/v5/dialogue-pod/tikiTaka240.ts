// M-S4 Dialogue Pod: 260-Line Situational Tiki-Taka Selector (5 Friends x 7 Zones x 5 Weathers x 4 Times x Streak/Returning)
// Zero Hangul in executable code (all Korean copy resides in tikiTaka240.data.json for D-17 i18n-static).
import {
  FRIEND_DISPLAY_NAMES_KO,
  HANOK_FRIEND_IDS,
  HANOK_TIME_OF_DAY_IDS,
  HANOK_WEATHER_IDS,
  HANOK_ZONE_IDS,
  type HanokFriendId,
  type HanokTimeOfDay,
  type HanokWeatherId,
  type HanokZoneId,
} from '../story-pod/podBusTypes';
import { withKoreanParticle } from '../story-pod/thirtyDayChronicle';
import rawDialogue from './tikiTaka240.data.json';

export type PodTikiTakaCategory =
  | 'zone'
  | 'weather'
  | 'time'
  | 'zone_weather'
  | 'zone_time'
  | 'weather_time'
  | 'streak'
  | 'returning';

export interface PodTikiTakaEntry {
  readonly id: string;
  readonly friendId: HanokFriendId;
  readonly zoneId?: HanokZoneId;
  readonly weather?: HanokWeatherId;
  readonly timeOfDay?: HanokTimeOfDay;
  readonly category: PodTikiTakaCategory;
  readonly minStreakDays?: number;
  readonly maxStreakDays?: number;
  readonly minReturningDays?: number;
  readonly textKo: string;
}

export interface PodTikiTakaQuery {
  readonly friendId: HanokFriendId;
  readonly zoneId: HanokZoneId;
  readonly weather: HanokWeatherId;
  readonly timeOfDay: HanokTimeOfDay;
  readonly streakDays?: number;
  readonly returningAfterDays?: number;
  readonly recentIds?: readonly string[];
  readonly seed?: number;
}

export type PodTikiTakaMatchKind =
  | 'friend'
  | 'zone'
  | 'weather'
  | 'timeOfDay'
  | 'streak'
  | 'returning';

export interface PodTikiTakaSelection {
  readonly id: string;
  readonly friendId: HanokFriendId;
  readonly speakerNameKo: string;
  readonly speakerSubjectKo: string;
  readonly category: PodTikiTakaCategory;
  readonly textKo: string;
  readonly matchedDimensions: readonly PodTikiTakaMatchKind[];
  readonly score: number;
}

const PARTICLE_FIX_MAP: ReadonlyArray<readonly [string, string]> =
  rawDialogue.particleFixMap as unknown as ReadonlyArray<readonly [string, string]>;

/** Ensures known Korean batchim particle typos can never slip through rendered dialogue. */
export function normalizePodKoreanParticles(text: string): string {
  let out = text;
  for (const [wrong, right] of PARTICLE_FIX_MAP) {
    if (out.includes(wrong)) {
      out = out.split(wrong).join(right);
    }
  }
  return out;
}

export const TIKI_TAKA_240_POOL: readonly PodTikiTakaEntry[] = (
  rawDialogue.lines as unknown as readonly PodTikiTakaEntry[]
).map((entry) => ({
  ...entry,
  textKo: normalizePodKoreanParticles(entry.textKo),
}));

interface ScoredEntry {
  readonly entry: PodTikiTakaEntry;
  readonly score: number;
  readonly matchedDimensions: readonly PodTikiTakaMatchKind[];
}

function hashSeed(key: string, seed: number): number {
  let h = (Math.floor(Number.isFinite(seed) ? seed : 0) ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function scoreEntry(entry: PodTikiTakaEntry, query: PodTikiTakaQuery): ScoredEntry | null {
  if (entry.friendId !== query.friendId) return null;

  if (entry.zoneId && entry.zoneId !== query.zoneId) return null;
  if (entry.weather && entry.weather !== query.weather) return null;
  if (entry.timeOfDay && entry.timeOfDay !== query.timeOfDay) return null;

  const returningDays = Math.max(0, Math.floor(query.returningAfterDays ?? 0));
  const streakDays = Math.max(0, Math.floor(query.streakDays ?? 0));

  const matched: PodTikiTakaMatchKind[] = ['friend'];
  let score = 1;

  if (entry.category === 'returning') {
    const minRet = entry.minReturningDays ?? 2;
    if (returningDays < minRet) return null;
    matched.push('returning');
    // Returning-after-absence takes warm priority (0-guilt greeting), scaling cleanly with absence length
    score += 15 + Math.min(minRet, 8);
  }

  if (entry.category === 'streak') {
    const minSt = entry.minStreakDays ?? 1;
    const maxSt = entry.maxStreakDays ?? Number.POSITIVE_INFINITY;
    if (streakDays < minSt || streakDays > maxSt) return null;
    matched.push('streak');
    score += streakDays >= 3 ? 13 : 4;
  }

  let contextHits = 0;
  if (entry.zoneId === query.zoneId) {
    matched.push('zone');
    score += 4;
    contextHits += 1;
  }
  if (entry.weather === query.weather) {
    matched.push('weather');
    score += 4;
    contextHits += 1;
  }
  if (entry.timeOfDay === query.timeOfDay) {
    matched.push('timeOfDay');
    score += 3;
    contextHits += 1;
  }

  if (contextHits >= 2) {
    score += 3;
  }

  return { entry, score, matchedDimensions: matched };
}

/**
 * Deterministic, anti-repeat situational tiki-taka selector for M-S4 Dialogue Pod.
 * - Matches 5 friends x 7 zones x 5 weathers x 4 times of day x care streaks x guilt-free returning greets.
 * - Strictly skips `recentIds` whenever any non-recent eligible line exists.
 * - Guarantees accurate Korean batchim particle forms on speaker labels and rendered copy.
 */
export function selectPodTikiTaka(query: PodTikiTakaQuery): PodTikiTakaSelection {
  const recentSet = new Set(query.recentIds ?? []);
  const lastId =
    query.recentIds && query.recentIds.length > 0
      ? query.recentIds[query.recentIds.length - 1]
      : undefined;

  const eligible: ScoredEntry[] = [];
  for (const entry of TIKI_TAKA_240_POOL) {
    const scored = scoreEntry(entry, query);
    if (scored) eligible.push(scored);
  }

  // Fallback to all lines of the friend if an unexpected empty filter occurs
  const allForFriend: ScoredEntry[] =
    eligible.length > 0
      ? eligible
      : TIKI_TAKA_240_POOL.filter((e) => e.friendId === query.friendId).map((entry) => ({
          entry,
          score: 1,
          matchedDimensions: ['friend'] as const,
        }));

  const nonRecent = allForFriend.filter((c) => !recentSet.has(c.entry.id));

  let candidatePool: ScoredEntry[];
  if (nonRecent.length > 0) {
    candidatePool = nonRecent;
  } else {
    // Expand to any non-recent line of the same friend (excluding returning-only when not returning) before repeating
    const returningDays = Math.max(0, Math.floor(query.returningAfterDays ?? 0));
    const broader = TIKI_TAKA_240_POOL.filter(
      (e) =>
        e.friendId === query.friendId &&
        !recentSet.has(e.id) &&
        (e.category !== 'returning' || returningDays >= (e.minReturningDays ?? 2)),
    ).map((entry) => ({
      entry,
      score: 1,
      matchedDimensions: ['friend'] as const,
    }));

    if (broader.length > 0) {
      candidatePool = broader;
    } else if (allForFriend.length > 1 && lastId) {
      candidatePool = allForFriend.filter((c) => c.entry.id !== lastId);
    } else {
      candidatePool = allForFriend;
    }
  }

  const maxScore = candidatePool.reduce((acc, item) => (item.score > acc ? item.score : acc), 0);
  const topBand = candidatePool.filter((c) => c.score >= maxScore - 1);
  const finalPool = topBand.length > 0 ? topBand : candidatePool;

  const h = hashSeed(
    `${query.friendId}|${query.zoneId}|${query.weather}|${query.timeOfDay}|${query.streakDays ?? 0}|${query.returningAfterDays ?? 0}|${recentSet.size}`,
    query.seed ?? 0,
  );
  const chosen = finalPool[h % finalPool.length] ?? allForFriend[0]!;
  const speakerNameKo = FRIEND_DISPLAY_NAMES_KO[query.friendId];

  return {
    id: chosen.entry.id,
    friendId: query.friendId,
    speakerNameKo,
    speakerSubjectKo: withKoreanParticle(speakerNameKo, 'i_ga'),
    category: chosen.entry.category,
    textKo: normalizePodKoreanParticles(chosen.entry.textKo),
    matchedDimensions: chosen.matchedDimensions,
    score: chosen.score,
  };
}

export interface PodTikiTakaCoverageStats {
  readonly totalLines: number;
  readonly perFriend: Readonly<Record<HanokFriendId, number>>;
  readonly coveredZonesCount: number;
  readonly coveredWeathersCount: number;
  readonly coveredTimesCount: number;
  readonly streakLinesCount: number;
  readonly returningLinesCount: number;
}

export function getPodTikiTakaStats(): PodTikiTakaCoverageStats {
  const perFriend: Record<HanokFriendId, number> = {
    mongmangi: 0,
    dotolryeong: 0,
    poksom: 0,
    jolgu: 0,
    ppogwin: 0,
  };
  const zones = new Set<HanokZoneId>();
  const weathers = new Set<HanokWeatherId>();
  const times = new Set<HanokTimeOfDay>();
  let streakLinesCount = 0;
  let returningLinesCount = 0;

  for (const line of TIKI_TAKA_240_POOL) {
    perFriend[line.friendId] += 1;
    if (line.zoneId) zones.add(line.zoneId);
    if (line.weather) weathers.add(line.weather);
    if (line.timeOfDay) times.add(line.timeOfDay);
    if (line.category === 'streak') streakLinesCount += 1;
    if (line.category === 'returning') returningLinesCount += 1;
  }

  return {
    totalLines: TIKI_TAKA_240_POOL.length,
    perFriend,
    coveredZonesCount: zones.size,
    coveredWeathersCount: weathers.size,
    coveredTimesCount: times.size,
    streakLinesCount,
    returningLinesCount,
  };
}

export {
  HANOK_FRIEND_IDS,
  HANOK_TIME_OF_DAY_IDS,
  HANOK_WEATHER_IDS,
  HANOK_ZONE_IDS,
  withKoreanParticle,
};
