// Mongmangi v4.2 Stage 1 — Pure Day 0~7 Journey Engine & 14 Edge-Case Guards (M-E01 ~ M-E14).
// - 100% pure TypeScript (zero static react-native import, zero packages/core dependency, zero raw Hangul).
// - Encapsulates Day 0 nickname/lantern/tooltips, 8 Bojagi destinations + companions, Day 3/6/7 attic growth,
//   Night continuity/recall + 96dp keyboard pan + M-E05 draft check, M-E01..M-E14 pure guards.
import { tIn, type Locale } from '../i18n';
import type { PhaseCLivingSlotId } from '../ui/motion/phaseCLivingAssets';
import { OUTING_DURATION_MS, type OutingDestinationId } from './bojagiOuting';
import type { MungsilVisitorId } from './mungsilCast';
import { evaluateNightWhisperSafety, type NightRitualEntry } from './nightRitualBridge';
import type { KeyValueStore, Phase1RaisingState } from './raisingStore';
import { isValidEpochMs, localEpochDay } from './refreshments';
import type { ManualWeatherMood } from './seasonalMoments';

export const V42_JOURNEY_STORAGE_KEY = 'mongmang.v42.journey.v1';
export const V42_WHISPER_MAX_CHARS = 200;
export const V42_NICKNAME_MAX_CHARS = 20;
export const V42_NIGHT_KEYBOARD_PAN_DP = -96;

export const V42_OUTING_DESTINATION_IDS = [
  'gyeongju',
  'andong',
  'jeju',
  'jeonju',
  'gangneung',
  'damyang',
  'tongyeong',
  'seorak',
] as const;
export type V42OutingDestinationId = (typeof V42_OUTING_DESTINATION_IDS)[number];

export const V42_OUTING_COMPANION_IDS = [
  'solo',
  'poksom',
  'jolgu',
  'ppogwin',
  'dotolryeong',
] as const;
export type V42OutingCompanionId = (typeof V42_OUTING_COMPANION_IDS)[number];

export const V42_SLEEP_TIMER_OPTIONS = ['off', '15m', '30m', '60m'] as const;
export type V42SleepTimerOption = (typeof V42_SLEEP_TIMER_OPTIONS)[number];

export const V42_SLEEP_TIMER_DURATION_MS: Readonly<Record<V42SleepTimerOption, number>> = {
  off: 0,
  '15m': 15 * 60 * 1000,
  '30m': 30 * 60 * 1000,
  '60m': 60 * 60 * 1000,
};

export interface V42OutingDestinationSpec {
  readonly id: V42OutingDestinationId;
  readonly baseDestinationId: OutingDestinationId;
  readonly unlockMinDays: number;
  readonly unlockWithJolgu: boolean;
  readonly glyph: string;
  readonly postcardSlotId: PhaseCLivingSlotId | null;
}

export const V42_OUTING_DESTINATIONS: Readonly<
  Record<V42OutingDestinationId, V42OutingDestinationSpec>
> = {
  gyeongju: {
    id: 'gyeongju',
    baseDestinationId: 'gyeongju',
    unlockMinDays: 0,
    unlockWithJolgu: false,
    glyph: '\u6176\u5DDE',
    postcardSlotId: null,
  },
  andong: {
    id: 'andong',
    baseDestinationId: 'andong',
    unlockMinDays: 0,
    unlockWithJolgu: false,
    glyph: '\u5B89\u6771',
    postcardSlotId: null,
  },
  jeju: {
    id: 'jeju',
    baseDestinationId: 'jeju',
    unlockMinDays: 0,
    unlockWithJolgu: false,
    glyph: '\u6FDF\u5DDE',
    postcardSlotId: null,
  },
  jeonju: {
    id: 'jeonju',
    baseDestinationId: 'andong',
    unlockMinDays: 2,
    unlockWithJolgu: true,
    glyph: '\u5168\u5DDE',
    postcardSlotId: 'postcard_jeonju_9x16',
  },
  gangneung: {
    id: 'gangneung',
    baseDestinationId: 'jeju',
    unlockMinDays: 3,
    unlockWithJolgu: true,
    glyph: '\u6C5F\u9675',
    postcardSlotId: 'postcard_gangneung_9x16',
  },
  damyang: {
    id: 'damyang',
    baseDestinationId: 'andong',
    unlockMinDays: 4,
    unlockWithJolgu: false,
    glyph: '\u6F6D\u967D',
    postcardSlotId: 'postcard_damyang_9x16',
  },
  tongyeong: {
    id: 'tongyeong',
    baseDestinationId: 'jeju',
    unlockMinDays: 5,
    unlockWithJolgu: false,
    glyph: '\u7D71\u71DF',
    postcardSlotId: 'postcard_tongyeong_9x16',
  },
  seorak: {
    id: 'seorak',
    baseDestinationId: 'gyeongju',
    unlockMinDays: 6,
    unlockWithJolgu: false,
    glyph: '\u96EA\u5DBD',
    postcardSlotId: 'postcard_seorak_9x16',
  },
};

export function isV42OutingDestinationId(v: unknown): v is V42OutingDestinationId {
  return typeof v === 'string' && (V42_OUTING_DESTINATION_IDS as readonly string[]).includes(v);
}

export function isV42OutingCompanionId(v: unknown): v is V42OutingCompanionId {
  return typeof v === 'string' && (V42_OUTING_COMPANION_IDS as readonly string[]).includes(v);
}

export function resolveUnlockedV42Destinations(input: {
  readonly cumulativeDays: number;
  readonly jolguVisited: boolean;
}): readonly V42OutingDestinationId[] {
  const days = Number.isFinite(input.cumulativeDays) ? Math.max(0, Math.floor(input.cumulativeDays)) : 0;
  return V42_OUTING_DESTINATION_IDS.filter((id) => {
    const spec = V42_OUTING_DESTINATIONS[id];
    if (spec.unlockMinDays === 0) return true;
    if (days >= spec.unlockMinDays) return true;
    if (spec.unlockWithJolgu && input.jolguVisited) return true;
    return false;
  });
}

export function getV42DestinationUnlockHint(
  destId: V42OutingDestinationId,
  locale: Locale,
): string {
  switch (destId) {
    case 'jeonju':
      return tIn(locale, 'v42.outing.unlockHint.day2');
    case 'gangneung':
      return tIn(locale, 'v42.outing.unlockHint.day3');
    case 'damyang':
      return tIn(locale, 'v42.outing.unlockHint.day4');
    case 'tongyeong':
      return tIn(locale, 'v42.outing.unlockHint.day5');
    case 'seorak':
      return tIn(locale, 'v42.outing.unlockHint.day6');
    default:
      return '';
  }
}

export function getV42DestinationName(destId: V42OutingDestinationId, locale: Locale): string {
  switch (destId) {
    case 'gyeongju':
      return tIn(locale, 'phase1.outing.dest.gyeongju');
    case 'andong':
      return tIn(locale, 'phase1.outing.dest.andong');
    case 'jeju':
      return tIn(locale, 'phase1.outing.dest.jeju');
    case 'jeonju':
      return tIn(locale, 'v42.outing.dest.jeonju');
    case 'gangneung':
      return tIn(locale, 'v42.outing.dest.gangneung');
    case 'damyang':
      return tIn(locale, 'v42.outing.dest.damyang');
    case 'tongyeong':
      return tIn(locale, 'v42.outing.dest.tongyeong');
    case 'seorak':
      return tIn(locale, 'v42.outing.dest.seorak');
  }
}

export function getV42DestinationPreview(destId: V42OutingDestinationId, locale: Locale): string {
  switch (destId) {
    case 'gyeongju':
      return tIn(locale, 'phase1.outing.destPreview.gyeongju');
    case 'andong':
      return tIn(locale, 'phase1.outing.destPreview.andong');
    case 'jeju':
      return tIn(locale, 'phase1.outing.destPreview.jeju');
    case 'jeonju':
      return tIn(locale, 'v42.outing.preview.jeonju');
    case 'gangneung':
      return tIn(locale, 'v42.outing.preview.gangneung');
    case 'damyang':
      return tIn(locale, 'v42.outing.preview.damyang');
    case 'tongyeong':
      return tIn(locale, 'v42.outing.preview.tongyeong');
    case 'seorak':
      return tIn(locale, 'v42.outing.preview.seorak');
  }
}

export function getV42DestinationRegion(destId: V42OutingDestinationId, locale: Locale): string {
  switch (destId) {
    case 'gyeongju':
      return tIn(locale, 'phase1.outing.dest.gyeongju');
    case 'andong':
      return tIn(locale, 'phase1.outing.dest.andong');
    case 'jeju':
      return tIn(locale, 'phase1.outing.dest.jeju');
    case 'jeonju':
      return tIn(locale, 'v42.outing.region.jeonju');
    case 'gangneung':
      return tIn(locale, 'v42.outing.region.gangneung');
    case 'damyang':
      return tIn(locale, 'v42.outing.region.damyang');
    case 'tongyeong':
      return tIn(locale, 'v42.outing.region.tongyeong');
    case 'seorak':
      return tIn(locale, 'v42.outing.region.seorak');
  }
}

export function resolveCompanionPostcardComment(
  companionId: V42OutingCompanionId,
  locale: Locale,
): string {
  switch (companionId) {
    case 'poksom':
      return tIn(locale, 'v42.outing.companionComment.poksom');
    case 'jolgu':
      return tIn(locale, 'v42.outing.companionComment.jolgu');
    case 'ppogwin':
      return tIn(locale, 'v42.outing.companionComment.ppogwin');
    case 'dotolryeong':
      return tIn(locale, 'v42.outing.companionComment.dotolryeong');
    case 'solo':
    default:
      return tIn(locale, 'v42.outing.companionComment.solo');
  }
}

export interface V42PostcardStory {
  readonly destinationId: V42OutingDestinationId;
  readonly title: string;
  readonly region: string;
  readonly lines: readonly [string, string];
  readonly souvenirName: string;
  readonly souvenirLore: string;
}

/** C-03: Authentic localized story & souvenir for the 5 new Wave C-2 postcard destinations. */
export function getV42PostcardStory(
  destId: V42OutingDestinationId,
  locale: Locale,
): V42PostcardStory | null {
  if (destId === 'gyeongju' || destId === 'andong' || destId === 'jeju') {
    return null;
  }
  return {
    destinationId: destId,
    title: getV42DestinationName(destId, locale),
    region: getV42DestinationRegion(destId, locale),
    lines: [
      tIn(locale, `v42.outing.postcardLine1.${destId}`),
      tIn(locale, `v42.outing.postcardLine2.${destId}`),
    ],
    souvenirName: tIn(locale, `v42.outing.souvenir.${destId}`),
    souvenirLore: tIn(locale, `v42.outing.souvenirLore.${destId}`),
  };
}

// ---------------------------------------------------------------------------
// Day 0 Nickname Sanitizer & Journey Persisted State (M-E06)
// ---------------------------------------------------------------------------

/** Trims, strips control chars, caps at 20 Unicode codepoints, and falls back to default Friend on empty/whitespace. */
export function sanitizeOwnerNickname(raw: unknown, locale: Locale): string {
  const fallback = tIn(locale, 'v42.onboarding.defaultNickname');
  if (typeof raw !== 'string') return fallback;
  const cleaned = Array.from(raw)
    .filter((ch) => {
      const cp = ch.codePointAt(0) ?? 0;
      return cp >= 0x20 && cp !== 0x7f;
    })
    .join('')
    .trim();
  if (!cleaned) return fallback;
  const codepoints = Array.from(cleaned).slice(0, V42_NICKNAME_MAX_CHARS).join('').trim();
  return codepoints || fallback;
}

export interface MaruFirstTooltipsState {
  readonly weather: boolean;
  readonly care: boolean;
  readonly bojagi: boolean;
  readonly night: boolean;
}

export interface V42JourneyPersistedState {
  readonly v: 1;
  readonly ownerNickname: string;
  readonly lanternLit: boolean;
  readonly maruTooltipsDismissed: MaruFirstTooltipsState;
  readonly celebratedStage2: boolean;
  readonly celebratedStage3: boolean;
  readonly jolguVisited: boolean;
  readonly selectedCompanion: V42OutingCompanionId;
  readonly activeV42DestinationId: V42OutingDestinationId | null;
  readonly collectedV42Destinations: readonly V42OutingDestinationId[];
  readonly sleepVolume: number;
}

export function createInitialV42JourneyState(locale: Locale = 'ko'): V42JourneyPersistedState {
  return {
    v: 1,
    ownerNickname: tIn(locale, 'v42.onboarding.defaultNickname'),
    lanternLit: false,
    maruTooltipsDismissed: {
      weather: false,
      care: false,
      bojagi: false,
      night: false,
    },
    celebratedStage2: false,
    celebratedStage3: false,
    jolguVisited: false,
    selectedCompanion: 'solo',
    activeV42DestinationId: null,
    collectedV42Destinations: [],
    sleepVolume: 0.7,
  };
}

export function sanitizeV42JourneyState(
  raw: unknown,
  locale: Locale = 'ko',
): V42JourneyPersistedState {
  const base = createInitialV42JourneyState(locale);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const o = raw as Record<string, unknown>;
  if (o.v !== 1) return base;
  const tt =
    o.maruTooltipsDismissed && typeof o.maruTooltipsDismissed === 'object'
      ? (o.maruTooltipsDismissed as Record<string, unknown>)
      : {};
  const rawVol = typeof o.sleepVolume === 'number' && Number.isFinite(o.sleepVolume) ? o.sleepVolume : 0.7;
  const collected = Array.isArray(o.collectedV42Destinations)
    ? Array.from(new Set(o.collectedV42Destinations.filter(isV42OutingDestinationId)))
    : [];

  return {
    v: 1,
    ownerNickname: sanitizeOwnerNickname(o.ownerNickname, locale),
    lanternLit: o.lanternLit === true,
    maruTooltipsDismissed: {
      weather: tt.weather === true,
      care: tt.care === true,
      bojagi: tt.bojagi === true,
      night: tt.night === true,
    },
    celebratedStage2: o.celebratedStage2 === true,
    celebratedStage3: o.celebratedStage3 === true,
    jolguVisited: o.jolguVisited === true,
    selectedCompanion: isV42OutingCompanionId(o.selectedCompanion) ? o.selectedCompanion : 'solo',
    activeV42DestinationId: isV42OutingDestinationId(o.activeV42DestinationId)
      ? o.activeV42DestinationId
      : null,
    collectedV42Destinations: collected,
    sleepVolume: Math.max(0, Math.min(1, Number(rawVol.toFixed(2)))),
  };
}

export function loadV42JourneyStateSync(
  storage: KeyValueStore,
  locale: Locale = 'ko',
  key = V42_JOURNEY_STORAGE_KEY,
): V42JourneyPersistedState {
  try {
    const raw = storage.getString(key);
    if (!raw) return createInitialV42JourneyState(locale);
    return sanitizeV42JourneyState(JSON.parse(raw), locale);
  } catch {
    return createInitialV42JourneyState(locale);
  }
}

export function saveV42JourneyStateSync(
  storage: KeyValueStore,
  state: V42JourneyPersistedState,
  key = V42_JOURNEY_STORAGE_KEY,
): boolean {
  try {
    storage.set(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Day 3 (Stage 2) · Day 6 Teaser · Day 7 (Stage 3) Attic Growth Progression
// ---------------------------------------------------------------------------

export const V42_ATTIC_STAGE_RULES = {
  stage2MinDays: 3,
  stage2MinSeals: 4,
  stage3MinDays: 7,
  day6TeaserDay: 6,
} as const;

export type AtticStageNumber = 1 | 2 | 3;

export interface AtticGrowthProgress {
  readonly stage: AtticStageNumber;
  readonly cumulativeDays: number;
  readonly unlockedSealCount: number;
  readonly progressRatio: number;
  readonly remainingDaysToNext: number;
  readonly remainingSealsToStage2: number;
  readonly isDay6Teaser: boolean;
  readonly isDay7RecapReady: boolean;
}

export function resolveAtticGrowthProgress(input: {
  readonly cumulativeDays: number;
  readonly unlockedSealCount: number;
}): AtticGrowthProgress {
  const days = Number.isFinite(input.cumulativeDays) ? Math.max(0, Math.floor(input.cumulativeDays)) : 0;
  const seals = Number.isFinite(input.unlockedSealCount) ? Math.max(0, Math.floor(input.unlockedSealCount)) : 0;

  let stage: AtticStageNumber = 1;
  if (days >= V42_ATTIC_STAGE_RULES.stage3MinDays) {
    stage = 3;
  } else if (
    days >= V42_ATTIC_STAGE_RULES.stage2MinDays ||
    seals >= V42_ATTIC_STAGE_RULES.stage2MinSeals
  ) {
    stage = 2;
  }

  const remainingDaysToNext =
    stage === 1
      ? Math.max(0, V42_ATTIC_STAGE_RULES.stage2MinDays - days)
      : stage === 2
        ? Math.max(0, V42_ATTIC_STAGE_RULES.stage3MinDays - days)
        : 0;
  const remainingSealsToStage2 =
    stage === 1 ? Math.max(0, V42_ATTIC_STAGE_RULES.stage2MinSeals - seals) : 0;

  const progressRatio =
    stage === 3
      ? 1
      : stage === 2
        ? Math.min(1, Math.max(0.5, days / V42_ATTIC_STAGE_RULES.stage3MinDays))
        : Math.min(
            0.49,
            Math.max(
              days / V42_ATTIC_STAGE_RULES.stage2MinDays,
              seals / V42_ATTIC_STAGE_RULES.stage2MinSeals,
            ) * 0.5,
          );

  return {
    stage,
    cumulativeDays: days,
    unlockedSealCount: seals,
    progressRatio: Number(progressRatio.toFixed(3)),
    remainingDaysToNext,
    remainingSealsToStage2,
    isDay6Teaser: days === V42_ATTIC_STAGE_RULES.day6TeaserDay,
    isDay7RecapReady: days >= V42_ATTIC_STAGE_RULES.stage3MinDays,
  };
}

// ---------------------------------------------------------------------------
// Maru Active Phase C Living Scene Slot Router (3 Care Poses + Visits + Weather + Growth)
// ---------------------------------------------------------------------------

export type MaruReactionPose = 'tea' | 'pet' | 'brush' | null;
export type MaruSeatedVisitor = 'poksom' | 'jolgu' | null;

export function resolveMaruActiveSceneSlot(input: {
  readonly tod: 'morning' | 'sunset' | 'night';
  readonly weatherMood: ManualWeatherMood;
  readonly reactionPose: MaruReactionPose;
  readonly activeSeatedVisitor: MaruSeatedVisitor;
  readonly atticStage: AtticStageNumber;
}): PhaseCLivingSlotId | null {
  if (input.reactionPose === 'tea') return 'maru_pose_happy_tea_9x16';
  if (input.reactionPose === 'pet') return 'maru_pose_pet_bliss_9x16';
  if (input.reactionPose === 'brush') return 'maru_pose_brush_fluffy_9x16';

  if (input.tod !== 'night') {
    if (input.weatherMood === 'rain') return 'maru_rain_9x16';
    if (input.weatherMood === 'snow') return 'maru_snow_9x16';
    if (input.activeSeatedVisitor === 'poksom') return 'maru_visit_poksom_9x16';
    if (input.activeSeatedVisitor === 'jolgu') return 'maru_visit_jolgu_9x16';
  }

  if (input.tod === 'morning') {
    if (input.atticStage >= 3) return 'maru_stage3_cozy_attic_9x16';
    if (input.atticStage === 2) return 'maru_stage2_tea_shelf_9x16';
  }

  return null;
}

// ---------------------------------------------------------------------------
// M-E01 Clock-Safe Countdown & M-E07 Notification Permission Fallback
// ---------------------------------------------------------------------------

export function clampOutingRemainingMs(input: {
  readonly departedAtMs: number;
  readonly returnAtMs: number;
  readonly nowMs: number;
  readonly maxDurationMs?: number;
}): number {
  const maxDur =
    typeof input.maxDurationMs === 'number' && Number.isFinite(input.maxDurationMs) && input.maxDurationMs > 0
      ? Math.floor(input.maxDurationMs)
      : OUTING_DURATION_MS;
  if (!isValidEpochMs(input.departedAtMs) || !isValidEpochMs(input.returnAtMs)) {
    return 0;
  }
  const durationMs = Math.min(maxDur, Math.max(0, input.returnAtMs - input.departedAtMs));
  if (!isValidEpochMs(input.nowMs)) {
    return durationMs;
  }
  const rawRemaining = input.returnAtMs - input.nowMs;
  if (rawRemaining <= 0) return 0;
  return Math.min(durationMs, Math.floor(rawRemaining));
}

export function formatCountdownHHMM(remainingMs: number): string {
  const safe = Number.isFinite(remainingMs) && remainingMs > 0 ? Math.floor(remainingMs) : 0;
  const totalMins = Math.ceil(safe / 60_000);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export type NotificationPermissionState = 'granted' | 'denied' | 'never_ask_again' | 'undetermined';

export interface NotificationFallbackBanner {
  readonly showBanner: boolean;
  readonly shouldPromptAgain: false;
  readonly message: string;
}

/** M-E07: Never crashes or spam-prompts when notifications are denied / permanently denied. */
export function resolveNotificationFallbackBanner(
  permission: NotificationPermissionState,
  locale: Locale,
): NotificationFallbackBanner {
  const showBanner = permission !== 'granted';
  return {
    showBanner,
    shouldPromptAgain: false,
    message: showBanner ? tIn(locale, 'v42.outing.notifFallbackBanner') : '',
  };
}

// ---------------------------------------------------------------------------
// Night Inkstone: 96dp Keyboard Pan (M-E10), M-E05 Draft Check, Continuity & Recall
// ---------------------------------------------------------------------------

/** M-E10 & H-08: Dynamically pans background Mongmangi diorama up so mouth clears input pill by >= 16dp even on tall 350dp+ keyboards. */
export function computeNightKeyboardPanDp(
  keyboardLiftPx: number,
  _reduceMotion: boolean,
  viewportH = 800,
): number {
  if (!Number.isFinite(keyboardLiftPx) || keyboardLiftPx <= 0) return 0;
  const safeViewportH = Number.isFinite(viewportH) && viewportH >= 480 ? viewportH : 800;
  const mongMouthY = safeViewportH * 0.59;
  const inputTopY = safeViewportH - keyboardLiftPx - 84;
  const desiredMouthY = inputTopY - 16;
  const dynamicPan = Math.round(desiredMouthY - mongMouthY);
  const effectivePan = Math.min(V42_NIGHT_KEYBOARD_PAN_DP, dynamicPan);
  return Math.max(-148, Math.min(-88, effectivePan));
}

export interface NightWhisperDraftEvaluation {
  readonly sanitizedText: string;
  readonly canSubmitText: boolean;
  readonly truncated: boolean;
  readonly crisisTriggered: boolean;
}

/** M-E05: Empty/whitespace check, >200 char safe truncation, emoji-only support, K3 0-byte fail-closed guard. */
export function evaluateNightWhisperDraftV42(rawText: unknown): NightWhisperDraftEvaluation {
  const str = typeof rawText === 'string' ? rawText : '';
  const crisis = evaluateNightWhisperSafety(str);
  if (crisis.triggered) {
    return {
      sanitizedText: '',
      canSubmitText: false,
      truncated: false,
      crisisTriggered: true,
    };
  }
  const chars = Array.from(str);
  const truncated = chars.length > V42_WHISPER_MAX_CHARS;
  const sliced = truncated ? chars.slice(0, V42_WHISPER_MAX_CHARS).join('') : str;
  const trimmed = sliced.trim();
  return {
    sanitizedText: sliced,
    canSubmitText: trimmed.length > 0,
    truncated,
    crisisTriggered: false,
  };
}

export interface NightContinuityPrompt {
  readonly kind: 'yesterday' | 'past_recall';
  readonly daysAgo: number;
  readonly text: string;
}

/** Connects yesterday's line or surfaces Day 4~5 past recall prompt (zero exaggeration/diagnosis). */
export function buildNightContinuityPrompt(
  entries: readonly NightRitualEntry[],
  nowMs: number,
  locale: Locale,
  quiet: boolean,
  tzOffsetMin = 540,
): NightContinuityPrompt | null {
  if (quiet || !Array.isArray(entries) || entries.length === 0 || !isValidEpochMs(nowMs)) {
    return null;
  }
  const todayDay = localEpochDay(nowMs, tzOffsetMin);

  // Prefer 2~5 days ago entry with non-empty whisper for Day 4~5 gentle recall
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i]!;
    const trimmed = entry.whisperText.trim();
    if (!trimmed) continue;
    const entryDay = localEpochDay(entry.createdAtMs, tzOffsetMin);
    const diff = todayDay - entryDay;
    if (diff >= 2 && diff <= 5) {
      const excerpt = Array.from(trimmed).slice(0, 22).join('');
      return {
        kind: 'past_recall',
        daysAgo: diff,
        text: tIn(locale, 'v42.night.pastRecall', { days: diff, excerpt }),
      };
    }
  }

  // Otherwise connect yesterday's calm entry
  const latest = entries[entries.length - 1]!;
  const latestDiff = todayDay - localEpochDay(latest.createdAtMs, tzOffsetMin);
  if (latestDiff === 1) {
    return {
      kind: 'yesterday',
      daysAgo: 1,
      text: tIn(locale, 'v42.night.yesterdayContinuity'),
    };
  }
  return null;
}

// ---------------------------------------------------------------------------
// Day 7: My First Week Bojagi Recap Model
// ---------------------------------------------------------------------------

export interface WeeklyBojagiRecapData {
  readonly postcardCount: number;
  readonly unlockedSealCount: number;
  readonly nightEntryCount: number;
  readonly featuredDestinations: readonly V42OutingDestinationId[];
  readonly visitedFriends: readonly MungsilVisitorId[];
  readonly nightExcerpt: string | null;
  readonly week2Teaser: string;
}

export function buildWeeklyBojagiRecap(input: {
  readonly raisingState: Phase1RaisingState;
  readonly nightEntries: readonly NightRitualEntry[];
  readonly collectedV42Destinations?: readonly V42OutingDestinationId[];
  readonly locale: Locale;
}): WeeklyBojagiRecapData {
  const { raisingState, nightEntries, locale } = input;
  const baseVisited = raisingState.outingArchive.visitedDestinations;
  const extraVisited = input.collectedV42Destinations ?? [];
  const mergedDests = Array.from(
    new Set<V42OutingDestinationId>([...baseVisited, ...extraVisited]),
  );
  const postcardCount = Math.max(raisingState.outingArchive.postcardIds.length, mergedDests.length);
  const unlockedSealCount = Object.keys(raisingState.inkSeals.unlockedAtById).length;
  const visitedFriends = (
    Object.keys(raisingState.friendVisits.intimacyByFriend) as MungsilVisitorId[]
  ).filter((fid) => (raisingState.friendVisits.intimacyByFriend[fid] ?? 0) > 0);

  let nightExcerpt: string | null = null;
  for (let i = nightEntries.length - 1; i >= 0; i -= 1) {
    const txt = nightEntries[i]?.whisperText.trim();
    if (txt) {
      nightExcerpt = Array.from(txt).slice(0, 64).join('');
      break;
    }
  }

  return {
    postcardCount,
    unlockedSealCount,
    nightEntryCount: nightEntries.length,
    featuredDestinations: mergedDests.slice(0, 4),
    visitedFriends,
    nightExcerpt,
    week2Teaser: tIn(locale, 'v42.recap.week2Teaser'),
  };
}

// ---------------------------------------------------------------------------
// M-E04 Rapid-Tap Action Lock & M-E09 Sequential Hardware Back Stack
// ---------------------------------------------------------------------------

export interface ActionTapLock {
  tryAcquire: (actionKey: string) => boolean;
  reset: (actionKey?: string) => void;
}

/** M-E04: Prevents duplicate domain dispatches on rapid button taps within cooldownMs. */
export function createActionTapLock(
  cooldownMs = 350,
  now: () => number = () => Date.now(),
): ActionTapLock {
  const safeGap = Number.isFinite(cooldownMs) && cooldownMs > 0 ? cooldownMs : 350;
  const lastAtByKey = new Map<string, number>();

  return {
    tryAcquire(actionKey: string): boolean {
      const ts = now();
      const prev = lastAtByKey.get(actionKey);
      if (prev !== undefined && ts >= prev && ts - prev < safeGap) {
        return false;
      }
      lastAtByKey.set(actionKey, ts);
      return true;
    },
    reset(actionKey?: string): void {
      if (actionKey) lastAtByKey.delete(actionKey);
      else lastAtByKey.clear();
    },
  };
}

export type V42HardwareBackAction =
  | 'close_stage_modal'
  | 'close_weekly_recap'
  | 'close_replay_onboarding'
  | 'close_friend_detail'
  | 'close_empty_attic'
  | 'return_to_maru'
  | 'passthrough';

/** M-E09: Closes open modals/sheets in LIFO order before returning to Maru / OS exit passthrough. */
export function resolveV42HardwareBackAction(input: {
  readonly view: string;
  readonly replayOnboardingOpen: boolean;
  readonly stageModalOpen: boolean;
  readonly weeklyRecapOpen: boolean;
  readonly friendDetailOpen: boolean;
  readonly emptyAtticOpen: boolean;
}): V42HardwareBackAction {
  if (input.stageModalOpen) return 'close_stage_modal';
  if (input.weeklyRecapOpen) return 'close_weekly_recap';
  if (input.replayOnboardingOpen) return 'close_replay_onboarding';
  if (input.friendDetailOpen) return 'close_friend_detail';
  if (input.emptyAtticOpen) return 'close_empty_attic';
  if (input.view !== 'maru') return 'return_to_maru';
  return 'passthrough';
}

/** M-E03: Warm, zero-guilt welcome copy for 2+ day absences. */
export function buildLongAbsenceWarmGreeting(
  absenceDays: number,
  locale: Locale,
  quiet: boolean,
): string | null {
  if (quiet || !Number.isFinite(absenceDays) || absenceDays < 2) return null;
  return tIn(locale, 'v42.maru.warmReturnLine');
}

// ---------------------------------------------------------------------------
// H-04: Dedicated Day 7 Weekly Bojagi Recap Share Payload (9:16 Card)
// ---------------------------------------------------------------------------

export interface WeeklyBojagiRecapSharePayload {
  readonly title: string;
  readonly text: string;
  readonly aspect: '9:16';
  readonly featuredDestinations: readonly V42OutingDestinationId[];
  readonly visitedFriends: readonly MungsilVisitorId[];
}

export function buildWeeklyBojagiRecapSharePayload(
  recap: WeeklyBojagiRecapData,
  ownerNickname: string,
  locale: Locale,
): WeeklyBojagiRecapSharePayload {
  const safeName = sanitizeOwnerNickname(ownerNickname, locale);
  const title = tIn(locale, 'v42.recap.shareTitle', { name: safeName });
  const stats = tIn(locale, 'v42.recap.statsLine', {
    postcards: recap.postcardCount,
    seals: recap.unlockedSealCount,
    nights: recap.nightEntryCount,
  });
  const destNames = recap.featuredDestinations
    .map((d) => getV42DestinationName(d, locale))
    .join(' · ');
  const excerpt = recap.nightExcerpt ?? tIn(locale, 'v42.recap.nightExcerptEmpty');
  const lines = [
    title,
    stats,
    destNames ? destNames : null,
    `"${excerpt}"`,
    recap.week2Teaser,
  ].filter((line): line is string => Boolean(line));

  return {
    title,
    text: lines.join('\n'),
    aspect: '9:16',
    featuredDestinations: recap.featuredDestinations,
    visitedFriends: recap.visitedFriends,
  };
}

// ---------------------------------------------------------------------------
// H-07: Headless QA Deep-Link Parser (mongmangi://qa?...) — Zero Dev Chrome
// ---------------------------------------------------------------------------

export interface V42QaDeepLinkParams {
  readonly view:
    | 'maru'
    | 'sheet'
    | 'seosil'
    | 'outing'
    | 'empty_attic'
    | 'postcard'
    | 'weekly_recap'
    | 'night_ritual'
    | 'night_slumber';
  readonly weather: ManualWeatherMood;
  readonly tod: 'morning' | 'sunset' | 'night';
  readonly pose: MaruReactionPose;
  readonly visitor: MaruSeatedVisitor;
  readonly stage: AtticStageNumber;
  readonly stageModal: 2 | 3 | null;
  readonly onboarding: boolean;
  readonly onboardingStep: 0 | 1 | 2;
  readonly seosilTab: 'memory' | 'seals' | 'friends' | 'postcard';
  readonly lockedHint: boolean;
  readonly kbd: number;
  readonly recap: boolean;
  readonly k3: boolean;
  readonly empty: boolean;
  readonly postcard: V42OutingDestinationId;
  readonly companion: V42OutingCompanionId;
  readonly notifDenied: boolean;
  readonly absenceDays: number;
}

const VALID_QA_VIEWS = new Set<V42QaDeepLinkParams['view']>([
  'maru',
  'sheet',
  'seosil',
  'outing',
  'empty_attic',
  'postcard',
  'weekly_recap',
  'night_ritual',
  'night_slumber',
]);

const VALID_WEATHERS = new Set<ManualWeatherMood>(['clear', 'rain', 'snow', 'mist', 'breeze']);
const VALID_SEOSIL_TABS = new Set<V42QaDeepLinkParams['seosilTab']>([
  'memory',
  'seals',
  'friends',
  'postcard',
]);

export function parseV42QaDeepLink(rawUrl: string | null | undefined): V42QaDeepLinkParams | null {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return null;
  const trimmed = rawUrl.trim();
  const isQaScheme =
    trimmed.startsWith('mongmangi://qa') ||
    trimmed.startsWith('mongmang://qa') ||
    trimmed.startsWith('https://mongmang.ink/m/qa') ||
    trimmed.includes('qa_capture=1');
  if (!isQaScheme) return null;

  const queryStart = trimmed.indexOf('?');
  const search = queryStart >= 0 ? trimmed.slice(queryStart + 1) : '';
  const q = new URLSearchParams(search);

  const rawRecap = q.get('recap') === '1';
  const rawEmpty = q.get('empty') === '1';
  const rawK3 = q.get('k3') === '1';
  const rawViewParam = q.get('view');
  const normalizedViewParam =
    rawViewParam === 'night'
      ? 'night_ritual'
      : rawViewParam === 'slumber'
        ? 'night_slumber'
        : rawViewParam;
  const rawView =
    normalizedViewParam ?? (rawRecap ? 'weekly_recap' : rawEmpty ? 'empty_attic' : rawK3 ? 'night_ritual' : 'maru');
  const view: V42QaDeepLinkParams['view'] = VALID_QA_VIEWS.has(rawView as V42QaDeepLinkParams['view'])
    ? (rawView as V42QaDeepLinkParams['view'])
    : 'maru';

  const rawWeather = q.get('weather') ?? 'clear';
  const weather: ManualWeatherMood = VALID_WEATHERS.has(rawWeather as ManualWeatherMood)
    ? (rawWeather as ManualWeatherMood)
    : 'clear';

  const rawTod = q.get('tod');
  const tod: 'morning' | 'sunset' | 'night' =
    rawTod === 'sunset' || rawTod === 'night' ? rawTod : 'morning';

  const rawPose = q.get('pose');
  const pose: MaruReactionPose =
    rawPose === 'tea' || rawPose === 'pet' || rawPose === 'brush' ? rawPose : null;

  const rawVisitor = q.get('visitor');
  const visitor: MaruSeatedVisitor =
    rawVisitor === 'poksom' || rawVisitor === 'jolgu' ? rawVisitor : null;

  const rawStage = Number(q.get('stage') ?? '1');
  const stage: AtticStageNumber = rawStage === 3 ? 3 : rawStage === 2 ? 2 : 1;

  const rawStageModal = Number(q.get('stageModal') ?? '0');
  const stageModal: 2 | 3 | null = rawStageModal === 3 ? 3 : rawStageModal === 2 ? 2 : null;

  const rawOnboarding = q.get('onboarding');
  const rawStep = q.get('step');
  const onboarding = rawOnboarding === '1' || rawOnboarding === '0' || rawOnboarding === '2' || rawOnboarding === 'true';
  const onboardingStep: 0 | 1 | 2 =
    rawStep === '2'
      ? 2
      : rawStep === '1'
        ? 1
        : rawStep === '0'
          ? 0
          : rawOnboarding === '2'
            ? 2
            : rawOnboarding === '1'
              ? 1
              : 0;

  const rawTabParam = q.get('seosilTab') ?? 'memory';
  const rawTab = rawTabParam === 'postcards' ? 'postcard' : rawTabParam;
  const seosilTab: V42QaDeepLinkParams['seosilTab'] = VALID_SEOSIL_TABS.has(
    rawTab as V42QaDeepLinkParams['seosilTab'],
  )
    ? (rawTab as V42QaDeepLinkParams['seosilTab'])
    : 'memory';

  const lockedHint = q.get('lockedHint') === '1';

  const rawKbd = Number(q.get('kbd') ?? '0');
  const kbd = Number.isFinite(rawKbd) && rawKbd > 0 ? Math.min(480, Math.round(rawKbd)) : 0;

  const rawPostcard = q.get('postcard');
  const postcard: V42OutingDestinationId = isV42OutingDestinationId(rawPostcard)
    ? rawPostcard
    : 'gyeongju';

  const rawCompanion = q.get('companion');
  const companion: V42OutingCompanionId = isV42OutingCompanionId(rawCompanion)
    ? rawCompanion
    : 'solo';

  const notifDenied = q.get('notif') === 'denied';
  const rawAbsence = Number(q.get('absence') ?? '0');
  const absenceDays = Number.isFinite(rawAbsence) && rawAbsence > 0 ? Math.floor(rawAbsence) : 0;

  return {
    view,
    weather,
    tod,
    pose,
    visitor,
    stage,
    stageModal,
    onboarding,
    onboardingStep,
    seosilTab,
    lockedHint,
    kbd,
    recap: rawRecap,
    k3: rawK3,
    empty: rawEmpty,
    postcard,
    companion,
    notifDenied,
    absenceDays,
  };
}

/** R2-P1-1: Single source of truth for light/dark Expo StatusBar icons across all QA capture routes. */
export function resolveQaCaptureStatusBarStyle(
  params: V42QaDeepLinkParams,
): 'light' | 'dark' {
  if (
    params.view === 'night_ritual' ||
    params.view === 'night_slumber' ||
    params.view === 'empty_attic' ||
    params.view === 'outing' ||
    params.view === 'postcard' ||
    params.tod === 'night' ||
    (params.onboarding && params.onboardingStep === 0)
  ) {
    return 'light';
  }
  return 'dark';
}
