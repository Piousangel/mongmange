// v5.0 30-Day Offline Main Story Content (copy sourced from centralized src/i18n/v5Copy.ts)
import {
  V5_ACT1_SIDE_LOOPS_COPY,
  V5_COMPANION_NAMES_KO,
  V5_DAY_26_FALLBACK_COPY,
  V5_PHASE1_SEALS_COPY_KO,
  V5_SNACK_NAMES_KO,
  V5_STORY_BEATS_COPY,
  V5_STORY_WEATHER_BREATH_KO,
  V5_WEATHER_MOODS_KO,
  type V5StoryRenderContext,
} from '../i18n/v5Copy';
import { getHanokZone } from './hanokZones';
import type { HanokZoneId, StoryTags, V5CharacterId, WeatherKind } from './types';
import {
  V5_PHASE2_MEMORY_SEALS,
  getOutingPostcardSlotByDay,
  getPhase2SealByDay,
  type V5OutingPostcardSlotId,
  type V5Phase2SealId,
} from './v5Phase2Assets';

export type V5Phase1SealId = keyof typeof V5_PHASE1_SEALS_COPY_KO;
export type V5MemorySealId = V5Phase1SealId | V5Phase2SealId;

export interface V5MemorySealSlotSpec {
  readonly slot: number;
  readonly id: V5MemorySealId;
  readonly day: number;
  readonly titleKo: string;
  readonly phase: 1 | 2;
}

export type StoryRenderContext = V5StoryRenderContext;

export interface StoryBeatTemplate {
  readonly id: string;
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly buildBodyKo: (tags: StoryTags, context?: StoryRenderContext) => string;
  readonly memorySealId?: V5MemorySealId;
  readonly outingPostcardId?: V5OutingPostcardSlotId;
}

export const COMPANION_NAME_KO = V5_COMPANION_NAMES_KO;
export const SNACK_NAME_KO = V5_SNACK_NAMES_KO;
export const WEATHER_MOOD_KO = V5_WEATHER_MOODS_KO;

const PHASE1_SEAL_SLOTS: readonly V5MemorySealSlotSpec[] = (
  Object.entries(V5_PHASE1_SEALS_COPY_KO) as ReadonlyArray<
    readonly [V5Phase1SealId, (typeof V5_PHASE1_SEALS_COPY_KO)[V5Phase1SealId]]
  >
).map(([id, spec]) => ({
  slot: spec.slot,
  id,
  day: spec.day,
  titleKo: spec.titleKo,
  phase: 1 as const,
}));

const PHASE2_SEAL_SLOTS: readonly V5MemorySealSlotSpec[] = V5_PHASE2_MEMORY_SEALS.map((seal) => ({
  slot: seal.slot,
  id: seal.id,
  day: seal.day,
  titleKo: seal.titleKo,
  phase: 2 as const,
}));

export const V5_MEMORY_SEAL_SLOTS_18: readonly V5MemorySealSlotSpec[] = [
  ...PHASE1_SEAL_SLOTS,
  ...PHASE2_SEAL_SLOTS,
].sort((a, b) => a.slot - b.slot);

const SEAL_SLOT_BY_DAY = new Map<number, V5MemorySealSlotSpec>(
  V5_MEMORY_SEAL_SLOTS_18.map((s) => [s.day, s]),
);

const SEAL_SLOT_BY_ID = new Map<V5MemorySealId, V5MemorySealSlotSpec>(
  V5_MEMORY_SEAL_SLOTS_18.map((s) => [s.id, s]),
);

export function getMemorySealSlotByDay(day: number): V5MemorySealSlotSpec | null {
  return SEAL_SLOT_BY_DAY.get(day) ?? null;
}

export function getMemorySealSlotById(id: V5MemorySealId): V5MemorySealSlotSpec | null {
  return SEAL_SLOT_BY_ID.get(id) ?? null;
}

export function getStoryWeatherBreathKo(weather: WeatherKind, zone: HanokZoneId): string {
  const isIndoor = getHanokZone(zone).isIndoor;
  const pair = V5_STORY_WEATHER_BREATH_KO[weather] ?? V5_STORY_WEATHER_BREATH_KO.clear;
  return isIndoor ? pair.indoor : pair.outdoor;
}

export const STORY_BEATS_30D: readonly StoryBeatTemplate[] = V5_STORY_BEATS_COPY.map((entry) => {
  const phase2Seal = getPhase2SealByDay(entry.day);
  const sealSlot = phase2Seal ? null : getMemorySealSlotByDay(entry.day);
  const memorySealId: V5MemorySealId | undefined = phase2Seal?.id ?? sealSlot?.id;
  const postcard = getOutingPostcardSlotByDay(entry.day);
  return {
    id: `v5_day_${String(entry.day).padStart(2, '0')}`,
    day: entry.day,
    act: entry.act,
    zone: entry.zone,
    speaker: entry.speaker,
    titleKo: entry.titleKo,
    buildBodyKo: entry.buildBodyKo,
    ...(memorySealId ? { memorySealId } : {}),
    ...(postcard ? { outingPostcardId: postcard.id } : {}),
  };
});

export const DAY_26_DOTOLRYEONG_FALLBACK: StoryBeatTemplate = {
  id: 'v5_day_26_dotol_fallback',
  day: V5_DAY_26_FALLBACK_COPY.day,
  act: V5_DAY_26_FALLBACK_COPY.act,
  zone: V5_DAY_26_FALLBACK_COPY.zone,
  speaker: V5_DAY_26_FALLBACK_COPY.speaker,
  titleKo: V5_DAY_26_FALLBACK_COPY.titleKo,
  buildBodyKo: V5_DAY_26_FALLBACK_COPY.buildBodyKo,
};

export const ACT1_WARM_SIDE_LOOPS: readonly StoryBeatTemplate[] = V5_ACT1_SIDE_LOOPS_COPY.map(
  (entry, idx) => ({
    id: `v5_act1_loop_${idx === 0 ? 'a' : 'b'}`,
    day: entry.day,
    act: entry.act,
    zone: entry.zone,
    speaker: entry.speaker,
    titleKo: entry.titleKo,
    buildBodyKo: entry.buildBodyKo,
  }),
);
