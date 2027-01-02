// v5.0 Situational Tiki-Taka Dialogue Engine (160 unique sensory Hanok lines, zero LLM cost)
// All Korean copy lives inside src/i18n/v5Copy.ts to satisfy D-17 i18n-static zero-Hangul-in-code guard.
import {
  V5_CHARACTER_NAMES_KO,
  V5_TIKI_TAKA_DIALOGUE_COPY,
  type V5TikiTakaCopyEntry,
  type V5TikiTakaFriendId,
  type V5TikiTakaMemoryTagKind,
  type V5TikiTakaTimeOfDay,
} from '../i18n/v5Copy';
import { getHanokZone } from './hanokZones';
import { V5_HERO_ID, type HanokZoneId, type StoryTags, type WeatherKind } from './types';

export type TikiTakaTimeOfDay = V5TikiTakaTimeOfDay;
export type { V5TikiTakaFriendId, V5TikiTakaMemoryTagKind };
export type TikiTakaEntry = V5TikiTakaCopyEntry;

export const TIKI_TAKA_MAX_LINE_CHARS = 42;
export const TIKI_TAKA_DIALOGUE_POOL: readonly TikiTakaEntry[] = V5_TIKI_TAKA_DIALOGUE_COPY;

export type TikiTakaMatchDimension = 'friend' | 'zone' | 'weather' | 'timeOfDay' | 'memoryTag';

export interface SituationalTikiTakaInput {
  readonly timeOfDay: TikiTakaTimeOfDay;
  readonly weather: WeatherKind;
  readonly zoneId: HanokZoneId;
  readonly friendId?: V5TikiTakaFriendId;
  readonly memoryTags?: Partial<StoryTags> | null;
  readonly recentIds?: readonly string[];
  readonly seed?: number;
}

export interface SituationalTikiTakaResult {
  readonly id: string;
  readonly friendId: V5TikiTakaFriendId;
  readonly speakerNameKo: string;
  readonly textKo: string;
  readonly matchedDimensions: readonly TikiTakaMatchDimension[];
  readonly score: number;
}

export function resolveTimeOfDayFromHour(hour: number): TikiTakaTimeOfDay {
  const safeHour = Number.isFinite(hour) ? ((Math.floor(hour) % 24) + 24) % 24 : 12;
  if (safeHour >= 5 && safeHour <= 10) return 'morning';
  if (safeHour >= 11 && safeHour <= 16) return 'day';
  if (safeHour >= 17 && safeHour <= 20) return 'sunset';
  return 'night';
}

function resolveDefaultFriendForZone(zoneId: HanokZoneId): V5TikiTakaFriendId {
  const owner = getHanokZone(zoneId).owner;
  if (owner === 'bobusang') return V5_HERO_ID;
  return owner;
}

function hashSeed(key: string, seed: number): number {
  let h = (Math.floor(Number.isFinite(seed) ? seed : 0) ^ 0x811c9dc5) >>> 0;
  for (let i = 0; i < key.length; i += 1) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

interface ScoredCandidate {
  readonly entry: TikiTakaEntry;
  readonly score: number;
  readonly matchedDimensions: readonly TikiTakaMatchDimension[];
}

function scoreEntry(
  entry: TikiTakaEntry,
  input: SituationalTikiTakaInput,
  friendId: V5TikiTakaFriendId,
): ScoredCandidate | null {
  if (entry.friendId !== friendId) return null;

  // Reject entries whose explicit context scope contradicts the current situation
  if (entry.zoneId && entry.zoneId !== input.zoneId) return null;
  if (entry.weather && entry.weather !== input.weather) return null;
  if (entry.timeOfDay && entry.timeOfDay !== input.timeOfDay) return null;

  const matched: TikiTakaMatchDimension[] = ['friend'];
  let score = 1;
  let contextHits = 0;

  if (entry.zoneId === input.zoneId) {
    score += 4;
    contextHits += 1;
    matched.push('zone');
  }
  if (entry.weather === input.weather) {
    score += 4;
    contextHits += 1;
    matched.push('weather');
  }
  if (entry.timeOfDay === input.timeOfDay) {
    score += 3;
    contextHits += 1;
    matched.push('timeOfDay');
  }

  if (entry.memoryTagKind) {
    const tags = input.memoryTags;
    if (!tags) return null;
    if (entry.memoryTagKind === 'closestFriend') {
      if (!tags.closestFriend || tags.closestFriend === friendId) return null;
      score += 3;
      contextHits += 1;
      matched.push('memoryTag');
    } else if (entry.memoryTagKind === 'favoriteSnack') {
      if (!tags.favoriteSnack) return null;
      score += 3;
      contextHits += 1;
      matched.push('memoryTag');
    } else if (entry.memoryTagKind === 'favoriteWeather') {
      if (!tags.favoriteWeather) return null;
      score += tags.favoriteWeather === input.weather ? 5 : 2;
      contextHits += 1;
      matched.push('memoryTag');
    }
  }

  if (contextHits >= 2) {
    score += 2;
  }

  return { entry, score, matchedDimensions: matched };
}

/**
 * Pure deterministic situational tiki-taka dialogue resolver:
 * - Matches 4 times of day x 5 weathers x 7 Hanok zones x 5 friends + user memory tags.
 * - Avoids repeating `recentIds` whenever any non-recent eligible line exists.
 * - Ready for 2-line integration inside HanokEstateScreen.tsx.
 */
export function selectSituationalTikiTaka(
  input: SituationalTikiTakaInput,
): SituationalTikiTakaResult {
  const friendId: V5TikiTakaFriendId = input.friendId ?? resolveDefaultFriendForZone(input.zoneId);
  const recentSet = new Set(input.recentIds ?? []);
  const lastId = input.recentIds && input.recentIds.length > 0
    ? input.recentIds[input.recentIds.length - 1]
    : undefined;

  const eligible: ScoredCandidate[] = [];
  for (const entry of TIKI_TAKA_DIALOGUE_POOL) {
    const scored = scoreEntry(entry, input, friendId);
    if (scored) eligible.push(scored);
  }

  const nonRecent = eligible.filter((c) => !recentSet.has(c.entry.id));
  const pool =
    nonRecent.length > 0
      ? nonRecent
      : eligible.length > 1 && lastId
        ? eligible.filter((c) => c.entry.id !== lastId)
        : eligible;

  const maxScore = pool.reduce((m, c) => (c.score > m ? c.score : m), 0);
  // Keep top band (within 1 point of maxScore) for natural rotation across close matches
  const topBand = pool.filter((c) => c.score >= maxScore - 1);
  const finalPool = topBand.length > 0 ? topBand : pool;

  const h = hashSeed(
    `${friendId}|${input.zoneId}|${input.weather}|${input.timeOfDay}`,
    input.seed ?? 0,
  );
  const picked = finalPool[h % finalPool.length] ?? eligible[0]!;
  const tags = input.memoryTags ?? {};
  const textKo = picked.entry.buildTextKo
    ? picked.entry.buildTextKo(tags)
    : (picked.entry.textKo ?? '');

  return {
    id: picked.entry.id,
    friendId,
    speakerNameKo: V5_CHARACTER_NAMES_KO[friendId],
    textKo,
    matchedDimensions: picked.matchedDimensions,
    score: picked.score,
  };
}

/** Convenience alias for direct screen integration (`getSituationalTikiTaka(...)`). */
export const getSituationalTikiTaka = selectSituationalTikiTaka;
