// Phase 3 Guilt-Free Onboarding (3-step quiet entry) & Zero-Penalty Absence Return Policy.
// - Zero forced permissions, zero forced push prompts, zero login wall, immediate maru entry from any step.
// - Zero penalty on heartWarmth, totalTeaAroma, totalHeartWarmth, affinity, growthStage, or friend intimacy
//   across any absence duration (1d / 3d / 7d / 30d+).
import type { Locale } from '../i18n';
import { MUNGSIL_VISITOR_IDS, type MungsilCastId } from './mungsilCast';
import rawPhase3 from './phase3Content.data.json';
import type { KeyValueStore, Phase1RaisingState } from './raisingStore';
import { isValidEpochMs } from './refreshments';

export const ONBOARDING_STORAGE_KEY = 'mongmang.phase3.onboarding.v1';

export const ONBOARDING_STEP_IDS = [
  'step_1_eaves',
  'step_2_tea_veranda',
  'step_3_enter_maru',
] as const;
export type OnboardingStepId = (typeof ONBOARDING_STEP_IDS)[number];

export interface OnboardingStepSpec {
  readonly id: OnboardingStepId;
  readonly koTitle: string;
  readonly enTitle: string;
  readonly koBody: string;
  readonly enBody: string;
  readonly koAction: string;
  readonly enAction: string;
}

export const ONBOARDING_STEPS: readonly OnboardingStepSpec[] =
  rawPhase3.onboarding.steps as readonly OnboardingStepSpec[];

export interface GuiltFreeOnboardingState {
  readonly v: 1;
  readonly stepIndex: number;
  readonly completed: boolean;
  readonly skipped: boolean;
  readonly completedAtMs: number | null;
  readonly requiresPermissions: false;
  readonly requiresPushConsent: false;
  readonly requiresLogin: false;
  readonly canEnterMaruImmediately: true;
}

export type OnboardingAction =
  | { readonly type: 'next'; readonly nowMs: number }
  | { readonly type: 'prev' }
  | { readonly type: 'skipToMaru'; readonly nowMs: number }
  | { readonly type: 'reset' };

export function createInitialOnboardingState(): GuiltFreeOnboardingState {
  return {
    v: 1,
    stepIndex: 0,
    completed: false,
    skipped: false,
    completedAtMs: null,
    requiresPermissions: false,
    requiresPushConsent: false,
    requiresLogin: false,
    canEnterMaruImmediately: true,
  };
}

export function reduceOnboardingState(
  state: GuiltFreeOnboardingState,
  action: OnboardingAction,
): GuiltFreeOnboardingState {
  switch (action.type) {
    case 'reset':
      return createInitialOnboardingState();
    case 'prev':
      if (state.completed) return state;
      return {
        ...state,
        stepIndex: Math.max(0, state.stepIndex - 1),
      };
    case 'next': {
      if (state.completed) return state;
      const nextIdx = state.stepIndex + 1;
      if (nextIdx >= ONBOARDING_STEPS.length) {
        return {
          ...state,
          stepIndex: ONBOARDING_STEPS.length - 1,
          completed: true,
          skipped: false,
          completedAtMs: isValidEpochMs(action.nowMs) ? Math.floor(action.nowMs) : null,
        };
      }
      return {
        ...state,
        stepIndex: nextIdx,
      };
    }
    case 'skipToMaru':
      return {
        ...state,
        completed: true,
        skipped: true,
        completedAtMs: isValidEpochMs(action.nowMs) ? Math.floor(action.nowMs) : null,
      };
  }
}

export interface OnboardingPresentation {
  readonly step: OnboardingStepSpec;
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly title: string;
  readonly body: string;
  readonly primaryLabel: string;
  readonly skipLabel: string;
  readonly transitionStyle: 'instant' | 'hanji_fade';
  readonly ambientMotion: 'none' | 'gentle';
}

export function getOnboardingPresentation(input: {
  readonly state: GuiltFreeOnboardingState;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
}): OnboardingPresentation {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const rawIdx =
    input.state && typeof input.state.stepIndex === 'number' && Number.isFinite(input.state.stepIndex)
      ? Math.floor(input.state.stepIndex)
      : 0;
  const clamped = Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, rawIdx));
  const step = ONBOARDING_STEPS[clamped]!;
  const calm = input.reduceMotion === true || input.quietMode === true;

  return {
    step,
    stepNumber: clamped + 1,
    totalSteps: ONBOARDING_STEPS.length,
    title: locale === 'en' ? step.enTitle : step.koTitle,
    body: locale === 'en' ? step.enBody : step.koBody,
    primaryLabel: locale === 'en' ? step.enAction : step.koAction,
    skipLabel: locale === 'en' ? rawPhase3.onboarding.skipLabel.en : rawPhase3.onboarding.skipLabel.ko,
    transitionStyle: calm ? 'instant' : 'hanji_fade',
    ambientMotion: calm ? 'none' : 'gentle',
  };
}

export function sanitizeOnboardingState(raw: unknown): GuiltFreeOnboardingState {
  const base = createInitialOnboardingState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const o = raw as Record<string, unknown>;
  if (o.v !== 1) return base;
  const stepIndex =
    typeof o.stepIndex === 'number' && Number.isFinite(o.stepIndex)
      ? Math.max(0, Math.min(ONBOARDING_STEPS.length - 1, Math.floor(o.stepIndex)))
      : 0;
  return {
    ...base,
    stepIndex,
    completed: o.completed === true,
    skipped: o.skipped === true,
    completedAtMs: isValidEpochMs(o.completedAtMs) ? Math.floor(o.completedAtMs) : null,
  };
}

export function loadOnboardingStateSync(
  storage: KeyValueStore,
  key = ONBOARDING_STORAGE_KEY,
): GuiltFreeOnboardingState {
  try {
    const raw = storage.getString(key);
    if (!raw) return createInitialOnboardingState();
    return sanitizeOnboardingState(JSON.parse(raw));
  } catch {
    return createInitialOnboardingState();
  }
}

export function saveOnboardingStateSync(
  storage: KeyValueStore,
  state: GuiltFreeOnboardingState,
  key = ONBOARDING_STORAGE_KEY,
): void {
  try {
    storage.set(key, JSON.stringify(state));
  } catch {
    /* keep in-memory state safe if storage write fails */
  }
}

export type AbsenceReturnTier =
  | 'same_day'
  | 'short_1d'
  | 'few_days_3d'
  | 'week_7d'
  | 'long_30d_plus';

export interface ReturnWelcomeInput {
  readonly absenceDays: number;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
  readonly seed?: number;
}

export interface ReturnWelcomeMessage {
  readonly tier: AbsenceReturnTier;
  readonly absenceDays: number;
  readonly speaker: MungsilCastId;
  readonly locale: Locale;
  readonly title: string;
  readonly message: string;
  readonly motionIntensity: 'none' | 'gentle';
  readonly penaltyApplied: false;
  readonly teaAromaPenalty: 0;
  readonly heartWarmthPenalty: 0;
  readonly intimacyPenalty: 0;
}

export function resolveAbsenceReturnTier(absenceDays: number): AbsenceReturnTier {
  const safe = Number.isFinite(absenceDays) ? Math.max(0, Math.floor(absenceDays)) : 0;
  if (safe >= 30) return 'long_30d_plus';
  if (safe >= 7) return 'week_7d';
  if (safe >= 3) return 'few_days_3d';
  if (safe >= 1) return 'short_1d';
  return 'same_day';
}

interface RawWelcomeItem {
  readonly speaker: MungsilCastId;
  readonly koTitle: string;
  readonly enTitle: string;
  readonly koMessage: string;
  readonly enMessage: string;
}

/** Selects a zero-guilt welcome message after any absence period (1d / 3d / 7d / 30d+). */
export function selectReturnWelcome(input: ReturnWelcomeInput): ReturnWelcomeMessage {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const safeDays = Number.isFinite(input.absenceDays) ? Math.max(0, Math.floor(input.absenceDays)) : 0;
  const tier = resolveAbsenceReturnTier(safeDays);
  const calm = input.reduceMotion === true || input.quietMode === true;

  if (input.quietMode === true) {
    const q = rawPhase3.returnWelcome.quiet as RawWelcomeItem;
    return {
      tier,
      absenceDays: safeDays,
      speaker: q.speaker,
      locale,
      title: locale === 'en' ? q.enTitle : q.koTitle,
      message: locale === 'en' ? q.enMessage : q.koMessage,
      motionIntensity: 'none',
      penaltyApplied: false,
      teaAromaPenalty: 0,
      heartWarmthPenalty: 0,
      intimacyPenalty: 0,
    };
  }

  const bucket = rawPhase3.returnWelcome[tier] as readonly RawWelcomeItem[];
  const seed = typeof input.seed === 'number' && Number.isFinite(input.seed) ? Math.abs(Math.floor(input.seed)) : 0;
  const picked = bucket[seed % bucket.length]!;

  return {
    tier,
    absenceDays: safeDays,
    speaker: picked.speaker,
    locale,
    title: locale === 'en' ? picked.enTitle : picked.koTitle,
    message: locale === 'en' ? picked.enMessage : picked.koMessage,
    motionIntensity: calm ? 'none' : 'gentle',
    penaltyApplied: false,
    teaAromaPenalty: 0,
    heartWarmthPenalty: 0,
    intimacyPenalty: 0,
  };
}

const STAGE_ORDER: Readonly<Record<Phase1RaisingState['growthStage'], number>> = {
  stage_1_dew: 1,
  stage_2_branch: 2,
  stage_3_master: 3,
};

export interface AbsencePenaltyVerification {
  readonly absenceDays: number;
  readonly zeroPenaltyVerified: boolean;
  readonly violations: readonly string[];
}

/**
 * Verifies the guilt-free zero-penalty invariant across any absence duration:
 * heartWarmth, totalHeartWarmth, totalTeaAroma, affinity, growthStage, lockedBranch,
 * and every friend intimacy score must never decrease.
 */
export function verifyZeroAbsencePenalty(
  before: Phase1RaisingState,
  after: Phase1RaisingState,
  absenceDays: number,
): AbsencePenaltyVerification {
  const violations: string[] = [];

  if (after.care.heartWarmth < before.care.heartWarmth) violations.push('heartWarmth_decreased');
  if (after.care.totalHeartWarmth < before.care.totalHeartWarmth) violations.push('totalHeartWarmth_decreased');
  if (after.care.totalTeaAroma < before.care.totalTeaAroma) violations.push('totalTeaAroma_decreased');
  if (after.care.activeDayKeys.length < before.care.activeDayKeys.length) violations.push('activeDays_decreased');

  for (const key of ['amber', 'celadon', 'plum', 'indigo'] as const) {
    if (after.care.affinity[key] < before.care.affinity[key]) {
      violations.push(`affinity_${key}_decreased`);
    }
  }

  if (STAGE_ORDER[after.growthStage] < STAGE_ORDER[before.growthStage]) {
    violations.push('growthStage_regressed');
  }
  if (before.lockedBranch !== null && after.lockedBranch !== before.lockedBranch) {
    violations.push('lockedBranch_lost');
  }

  for (const fid of MUNGSIL_VISITOR_IDS) {
    const prev = before.friendVisits.intimacyByFriend[fid] ?? 0;
    const next = after.friendVisits.intimacyByFriend[fid] ?? 0;
    if (next < prev) {
      violations.push(`intimacy_${fid}_decreased`);
    }
  }

  return {
    absenceDays: Math.max(0, Math.floor(Number.isFinite(absenceDays) ? absenceDays : 0)),
    zeroPenaltyVerified: violations.length === 0,
    violations,
  };
}
