// v5.0 Deterministic Offline 30-Day Memory-Tag Story Engine (Zero LLM cost)
import {
  V5_DEFAULT_WARMTH_HABIT_KO,
  V5_FIXED_ROUTINE_LABELS_KO,
} from '../i18n/v5Copy';
import type { EntitlementState } from './entitlements';
import {
  ACT1_WARM_SIDE_LOOPS,
  DAY_26_DOTOLRYEONG_FALLBACK,
  STORY_BEATS_30D,
  getStoryWeatherBreathKo,
  type StoryRenderContext,
} from './storyContent30d';
import type { StoryBeat, V5SaveState, WeatherKind } from './types';

export interface AdvanceStoryOptions {
  readonly liveWeather?: WeatherKind;
}

export interface AdvanceStoryResult {
  readonly nextState: V5SaveState;
  readonly beat: StoryBeat | null;
  readonly weatherBreathKo: string;
}

function clampDay(day: number): number {
  if (!Number.isFinite(day) || day < 1) return 1;
  return Math.min(30, Math.floor(day));
}

function resolveWarmthHabitLabel(state: V5SaveState): string {
  const completedCustom = state.routines.customRoutines.find(
    (r) => r.completedToday && r.label.trim().length > 0,
  );
  if (completedCustom) return completedCustom.label.trim();

  const anyCustom = state.routines.customRoutines.find((r) => r.label.trim().length > 0);
  if (anyCustom) return anyCustom.label.trim();

  for (const fixedId of state.routines.fixedCompletedIds) {
    const label = (V5_FIXED_ROUTINE_LABELS_KO as Readonly<Record<string, string>>)[fixedId];
    if (label) return label;
  }

  return V5_DEFAULT_WARMTH_HABIT_KO;
}

/**
 * Deterministically resolves the story beat for the current day and advances story state.
 * - Act I (Day 1–7) is always free.
 * - Acts II–IV (Day 8–30) require `entitlements.canPlayAllActs`; otherwise serves warm Act I side-loops with zero hard lock.
 * - Day 26 automatically falls back to Dotolryeong's letter route when `seenBobusangVisit === false`.
 * - Reflects live Open-Meteo weather in `weatherBreathKo` and user warmth habits in Day 30 finale.
 * - Enforces monotonic wall-clock guard on `nowMs`.
 */
export function advanceStory(
  state: V5SaveState,
  nowMs: number,
  entitlements: EntitlementState,
  options?: AdvanceStoryOptions,
): AdvanceStoryResult {
  const safeNowMs =
    typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs > 0
      ? Math.max(nowMs, state.storyProgress.lastAdvanceMs)
      : state.storyProgress.lastAdvanceMs;

  const targetDay = clampDay(state.storyProgress.currentDay);
  const effectiveWeather: WeatherKind = options?.liveWeather ?? state.storyTags.favoriteWeather ?? 'clear';
  const renderContext: StoryRenderContext = {
    liveWeather: effectiveWeather,
    warmthPoints: state.routines.warmthPoints,
    warmthHabitLabel: resolveWarmthHabitLabel(state),
  };

  // Act II–IV entitlement check: keep free players in warm rotating Act I side loops (never hard-lock, M-05)
  if (targetDay >= 8 && !entitlements.canPlayAllActs) {
    const stepCount = state.storyProgress.completedBeatIds.length;
    const loopIdx = stepCount % ACT1_WARM_SIDE_LOOPS.length;
    const loopTemplate = ACT1_WARM_SIDE_LOOPS[loopIdx] ?? ACT1_WARM_SIDE_LOOPS[0]!;
    const gatedAct: 2 | 3 | 4 = targetDay <= 14 ? 2 : targetDay <= 21 ? 3 : 4;
    const beat: StoryBeat = {
      id: `${loopTemplate.id}_d${targetDay}_n${stepCount}`,
      day: targetDay,
      act: 1,
      zone: loopTemplate.zone,
      speaker: loopTemplate.speaker,
      titleKo: loopTemplate.titleKo,
      bodyKo: loopTemplate.buildBodyKo(state.storyTags, renderContext),
      isSideLoop: true,
      isFallbackRoute: false,
      gatedAct,
    };
    const nextCompleted = state.storyProgress.completedBeatIds.includes(beat.id)
      ? state.storyProgress.completedBeatIds
      : [...state.storyProgress.completedBeatIds, beat.id];
    return {
      beat,
      weatherBreathKo: getStoryWeatherBreathKo(effectiveWeather, beat.zone),
      nextState: {
        ...state,
        storyProgress: {
          ...state.storyProgress,
          completedBeatIds: nextCompleted,
          lastAdvanceMs: safeNowMs,
        },
      },
    };
  }

  // Day 26 Act IV fallback if seasonal peddler fog visit has not happened yet
  const useDotolFallback = targetDay === 26 && !state.storyProgress.seenBobusangVisit;
  const template = useDotolFallback
    ? DAY_26_DOTOLRYEONG_FALLBACK
    : STORY_BEATS_30D[targetDay - 1] ?? STORY_BEATS_30D[STORY_BEATS_30D.length - 1]!;

  const beat: StoryBeat = {
    id: template.id,
    day: targetDay,
    act: template.act,
    zone: template.zone,
    speaker: template.speaker,
    titleKo: template.titleKo,
    bodyKo: template.buildBodyKo(state.storyTags, renderContext),
    isSideLoop: false,
    isFallbackRoute: useDotolFallback,
    ...(template.memorySealId ? { memorySealId: template.memorySealId } : {}),
    ...(template.outingPostcardId ? { outingPostcardId: template.outingPostcardId } : {}),
  };

  const completedBeatIds = state.storyProgress.completedBeatIds.includes(beat.id)
    ? state.storyProgress.completedBeatIds
    : [...state.storyProgress.completedBeatIds, beat.id];

  const nextStamps =
    beat.memorySealId && !state.stamps.includes(beat.memorySealId)
      ? [...state.stamps, beat.memorySealId]
      : state.stamps;

  const nextDay = Math.min(30, targetDay + 1);

  return {
    beat,
    weatherBreathKo: getStoryWeatherBreathKo(effectiveWeather, beat.zone),
    nextState: {
      ...state,
      stamps: nextStamps,
      dayCount: Math.max(state.dayCount, targetDay),
      storyProgress: {
        ...state.storyProgress,
        currentDay: nextDay,
        completedBeatIds,
        lastAdvanceMs: safeNowMs,
      },
    },
  };
}
