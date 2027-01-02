// v5.0 30-Day Offline Main Story Content (copy sourced from centralized src/i18n/v5Copy.ts)
import {
  V5_ACT1_SIDE_LOOPS_COPY,
  V5_COMPANION_NAMES_KO,
  V5_DAY_26_FALLBACK_COPY,
  V5_SNACK_NAMES_KO,
  V5_STORY_BEATS_COPY,
  V5_WEATHER_MOODS_KO,
} from '../i18n/v5Copy';
import type { HanokZoneId, StoryTags, V5CharacterId } from './types';
import {
  getOutingPostcardSlotByDay,
  getPhase2SealByDay,
  type V5OutingPostcardSlotId,
  type V5Phase2SealId,
} from './v5Phase2Assets';

export interface StoryBeatTemplate {
  readonly id: string;
  readonly day: number;
  readonly act: 1 | 2 | 3 | 4;
  readonly zone: HanokZoneId;
  readonly speaker: V5CharacterId;
  readonly titleKo: string;
  readonly buildBodyKo: (tags: StoryTags) => string;
  readonly memorySealId?: V5Phase2SealId;
  readonly outingPostcardId?: V5OutingPostcardSlotId;
}

export const COMPANION_NAME_KO = V5_COMPANION_NAMES_KO;
export const SNACK_NAME_KO = V5_SNACK_NAMES_KO;
export const WEATHER_MOOD_KO = V5_WEATHER_MOODS_KO;

export const STORY_BEATS_30D: readonly StoryBeatTemplate[] = V5_STORY_BEATS_COPY.map((entry) => {
  const seal = getPhase2SealByDay(entry.day);
  const postcard = getOutingPostcardSlotByDay(entry.day);
  return {
    id: `v5_day_${String(entry.day).padStart(2, '0')}`,
    day: entry.day,
    act: entry.act,
    zone: entry.zone,
    speaker: entry.speaker,
    titleKo: entry.titleKo,
    buildBodyKo: entry.buildBodyKo,
    ...(seal ? { memorySealId: seal.id } : {}),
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
