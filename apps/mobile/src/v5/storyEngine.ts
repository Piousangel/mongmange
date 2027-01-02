// v5.0 Deterministic Offline 30-Day Memory-Tag Story Engine (Zero LLM cost)
import type { EntitlementState } from './entitlements';
import {
  ACT1_WARM_SIDE_LOOPS,
  DAY_26_DOTOLRYEONG_FALLBACK,
  STORY_BEATS_30D,
} from './storyContent30d';
import type { StoryBeat, V5SaveState } from './types';

export interface AdvanceStoryResult {
  readonly nextState: V5SaveState;
  readonly beat: StoryBeat | null;
}

function clampDay(day: number): number {
  if (!Number.isFinite(day) || day < 1) return 1;
  return Math.min(30, Math.floor(day));
}

/**
 * Deterministically resolves the story beat for the current day and advances story state.
 * - Act I (Day 1–7) is always free.
 * - Acts II–IV (Day 8–30) require `entitlements.canPlayAllActs`; otherwise serves warm Act I side-loops with zero hard lock.
 * - Day 26 automatically falls back to 도톨령's letter route when `seenBobusangVisit === false`.
 * - Enforces monotonic wall-clock guard on `nowMs`.
 */
export function advanceStory(
  state: V5SaveState,
  nowMs: number,
  entitlements: EntitlementState,
): AdvanceStoryResult {
  const safeNowMs =
    typeof nowMs === 'number' && Number.isFinite(nowMs) && nowMs > 0
      ? Math.max(nowMs, state.storyProgress.lastAdvanceMs)
      : state.storyProgress.lastAdvanceMs;

  const targetDay = clampDay(state.storyProgress.currentDay);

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
      bodyKo: loopTemplate.buildBodyKo(state.storyTags),
      isSideLoop: true,
      isFallbackRoute: false,
      gatedAct,
    };
    const nextCompleted = state.storyProgress.completedBeatIds.includes(beat.id)
      ? state.storyProgress.completedBeatIds
      : [...state.storyProgress.completedBeatIds, beat.id];
    return {
      beat,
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

  // Day 26 Act IV fallback if 보부상 fog visit has not happened yet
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
    bodyKo: template.buildBodyKo(state.storyTags),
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
