// Phase 8 First-Meeting Hanji Scroll 30s Tactile Onboarding Pure State & Physics Engine.
// - 100% pure TypeScript (zero static react-native import, zero Math.random, zero network/AD_ID).
// - Integrates Phase 3 Guilt-Free persistence (unified storage key), Phase 5 RitualChoreographer
//   (single-trigger brush_pet & tea_pour audio/haptics), and Phase 7 livingMotion physics engine.
// - Defends against rapid spam, clock regression, NaN/null/corrupted/throwing storage,
//   reduceMotion warm-opacity fallback (<= 220ms), quietMode silence, and K3 109 0ms immediate halt.
import type { Locale } from '../i18n';
import rawFirstMeeting from './firstMeetingOnboarding.data.json';
import { ONBOARDING_STORAGE_KEY } from './guiltFreeOnboarding';
import {
  MAX_SAFE_LIVING_EPOCH_MS,
  REDUCED_MOTION_MAX_OPACITY_MS,
  computeBojagiFoldPhysics,
  computePetPhysicsResponse,
  resolveLivingSpringPreset,
  type BojagiFoldPhysics,
  type PetBounds,
  type PetPhysicsResponse,
  type ThreeStageMotionArc,
} from './livingMotion';
import type { RefreshmentId } from './mungsilCast';
import type { KeyValueStore } from './raisingStore';
import { REFRESHMENT_IDS } from './refreshments';
import type { RitualChoreographer } from './ritualChoreography';

function isValidRefreshmentId(v: unknown): v is RefreshmentId {
  return typeof v === 'string' && (REFRESHMENT_IDS as readonly string[]).includes(v);
}

export const FIRST_MEETING_STORAGE_KEY = ONBOARDING_STORAGE_KEY;

export const FIRST_MEETING_STEP_IDS = [
  'stretch_greet',
  'first_pet',
  'first_tea_to_maru',
] as const;
export type FirstMeetingStepId = (typeof FIRST_MEETING_STEP_IDS)[number];

export const FIRST_MEETING_DEFAULT_TEA_ID: RefreshmentId = 'yuja_tea';
export const MIN_FIRST_MEETING_COOLDOWN_MS = 220;
export const FIRST_MEETING_PET_SETTLE_MS = 960;
export const REDUCED_FIRST_MEETING_PET_SETTLE_MS = 200;
export const FIRST_MEETING_EXIT_FADE_MS = 520;
export const REDUCED_FIRST_MEETING_EXIT_FADE_MS = 180;

export interface FirstMeetingStepSpec {
  readonly id: FirstMeetingStepId;
  readonly koTitle: string;
  readonly enTitle: string;
  readonly koBody: string;
  readonly enBody: string;
  readonly koPrompt: string;
  readonly enPrompt: string;
  readonly koAction: string;
  readonly enAction: string;
  readonly koReaction: string;
  readonly enReaction: string;
}

export const FIRST_MEETING_STEPS: readonly FirstMeetingStepSpec[] =
  rawFirstMeeting.steps as readonly FirstMeetingStepSpec[];

export type FirstMeetingPhase = 'active' | 'exiting' | 'completed';

export interface FirstMeetingOnboardingState {
  readonly v: 1;
  readonly stepIndex: number;
  readonly stepId: FirstMeetingStepId;
  readonly phase: FirstMeetingPhase;
  readonly completed: boolean;
  readonly skipped: boolean;
  readonly completedAtMs: number | null;
  readonly petCompleted: boolean;
  readonly teaOffered: boolean;
  readonly offeredRefreshmentId: RefreshmentId | null;
  readonly crisisHalted: boolean;
  readonly requiresPermissions: false;
  readonly requiresPushConsent: false;
  readonly requiresLogin: false;
  readonly requiresNetwork: false;
  readonly tracksAdId: false;
  readonly canSkipImmediately: true;
}

function isSafeEpochMs(v: unknown): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 1 && v <= MAX_SAFE_LIVING_EPOCH_MS;
}

function round4(v: number): number {
  return Number(v.toFixed(4));
}

function stepIdForIndex(idx: number): FirstMeetingStepId {
  const clamped = Math.max(0, Math.min(FIRST_MEETING_STEP_IDS.length - 1, Math.floor(idx)));
  return FIRST_MEETING_STEP_IDS[clamped]!;
}

export function createInitialFirstMeetingState(): FirstMeetingOnboardingState {
  return {
    v: 1,
    stepIndex: 0,
    stepId: 'stretch_greet',
    phase: 'active',
    completed: false,
    skipped: false,
    completedAtMs: null,
    petCompleted: false,
    teaOffered: false,
    offeredRefreshmentId: null,
    crisisHalted: false,
    requiresPermissions: false,
    requiresPushConsent: false,
    requiresLogin: false,
    requiresNetwork: false,
    tracksAdId: false,
    canSkipImmediately: true,
  };
}

/** Sanitizes persisted onboarding JSON (backward-compatible with Phase 3 GuiltFreeOnboardingState). */
export function sanitizeFirstMeetingState(raw: unknown): FirstMeetingOnboardingState {
  const base = createInitialFirstMeetingState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return base;
  const o = raw as Record<string, unknown>;
  if (o.v !== 1) return base;

  const rawIdx =
    typeof o.stepIndex === 'number' && Number.isFinite(o.stepIndex) ? Math.floor(o.stepIndex) : 0;
  const stepIndex = Math.max(0, Math.min(FIRST_MEETING_STEP_IDS.length - 1, rawIdx));
  const completed = o.completed === true;
  const skipped = completed && o.skipped === true;
  const completedAtMs = isSafeEpochMs(o.completedAtMs) ? Math.floor(o.completedAtMs) : null;
  const offeredRefreshmentId: RefreshmentId | null =
    isValidRefreshmentId(o.offeredRefreshmentId) ? o.offeredRefreshmentId : null;

  return {
    ...base,
    stepIndex: completed ? FIRST_MEETING_STEP_IDS.length - 1 : stepIndex,
    stepId: completed ? 'first_tea_to_maru' : stepIdForIndex(stepIndex),
    phase: completed ? 'completed' : 'active',
    completed,
    skipped,
    completedAtMs,
    petCompleted: o.petCompleted === true || stepIndex >= 2 || (completed && !skipped),
    teaOffered: o.teaOffered === true || (completed && !skipped),
    offeredRefreshmentId,
  };
}

export function loadFirstMeetingStateSync(
  storage: KeyValueStore,
  key = FIRST_MEETING_STORAGE_KEY,
): FirstMeetingOnboardingState {
  try {
    const raw = storage.getString(key);
    if (!raw) return createInitialFirstMeetingState();
    return sanitizeFirstMeetingState(JSON.parse(raw));
  } catch {
    return createInitialFirstMeetingState();
  }
}

export function saveFirstMeetingStateSync(
  storage: KeyValueStore,
  state: FirstMeetingOnboardingState,
  key = FIRST_MEETING_STORAGE_KEY,
): boolean {
  try {
    const payload = {
      v: 1 as const,
      stepIndex: state.stepIndex,
      completed: state.completed,
      skipped: state.skipped,
      completedAtMs: state.completedAtMs,
      petCompleted: state.petCompleted,
      teaOffered: state.teaOffered,
      offeredRefreshmentId: state.offeredRefreshmentId,
    };
    storage.set(key, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Physics Choreography (built directly on Phase 7 livingMotion.ts)
// ---------------------------------------------------------------------------

export interface HanjiScrollUnfoldPhysics {
  readonly isReducedMotionFallback: boolean;
  readonly opacityDurationMs: number;
  readonly rollerTravelPx: number;
  readonly arc: ThreeStageMotionArc;
}

export function computeHanjiScrollUnfoldPhysics(reduceMotion: boolean): HanjiScrollUnfoldPhysics {
  const preset = resolveLivingSpringPreset('hanjiPageUnfold', reduceMotion);
  if (reduceMotion) {
    return {
      isReducedMotionFallback: true,
      opacityDurationMs: Math.min(REDUCED_MOTION_MAX_OPACITY_MS, preset.opacityDurationMs),
      rollerTravelPx: 0,
      arc: preset.arc,
    };
  }
  return {
    isReducedMotionFallback: false,
    opacityDurationMs: preset.opacityDurationMs,
    rollerTravelPx: 14,
    arc: {
      anticipation: {
        durationMs: 75,
        scaleX: 0.97,
        scaleY: 0.94,
        translateX: 0,
        translateY: 14,
        rotateDeg: 0,
        opacity: 0.35,
      },
      impact: {
        durationMs: 260,
        scaleX: 1.01,
        scaleY: 1.01,
        translateX: 0,
        translateY: -2,
        rotateDeg: 0,
        opacity: 0.98,
      },
      settle: {
        durationMs: 185,
        scaleX: 1,
        scaleY: 1,
        translateX: 0,
        translateY: 0,
        rotateDeg: 0,
        opacity: 1,
      },
    },
  };
}

export interface StretchGreetPhysics {
  readonly isReducedMotionFallback: boolean;
  readonly opacityDurationMs: number;
  readonly stretchScaleX: number;
  readonly stretchScaleY: number;
  readonly earPerkDeg: number;
  readonly earDelayMs: number;
  readonly arc: ThreeStageMotionArc;
}

export function computeStretchGreetPhysics(reduceMotion: boolean): StretchGreetPhysics {
  const earPreset = resolveLivingSpringPreset('earTailRecoil', reduceMotion);
  if (reduceMotion) {
    const safeMs = Math.min(REDUCED_MOTION_MAX_OPACITY_MS, earPreset.opacityDurationMs);
    return {
      isReducedMotionFallback: true,
      opacityDurationMs: safeMs,
      stretchScaleX: 1,
      stretchScaleY: 1,
      earPerkDeg: 0,
      earDelayMs: 0,
      arc: earPreset.arc,
    };
  }

  // Volume-preserving anticipation crouch & upward morning stretch (scaleX * scaleY === 1)
  const crouchX = 1.05;
  const crouchY = round4(1 / crouchX);
  const stretchX = 0.93;
  const stretchY = round4(1 / stretchX);

  return {
    isReducedMotionFallback: false,
    opacityDurationMs: 200,
    stretchScaleX: stretchX,
    stretchScaleY: stretchY,
    earPerkDeg: -10.5,
    earDelayMs: 52,
    arc: {
      anticipation: {
        durationMs: 140,
        scaleX: crouchX,
        scaleY: crouchY,
        translateX: 0,
        translateY: 4,
        rotateDeg: 0,
        opacity: 0.92,
      },
      impact: {
        durationMs: 310,
        scaleX: stretchX,
        scaleY: stretchY,
        translateX: 0,
        translateY: -7,
        rotateDeg: 0,
        opacity: 1,
      },
      settle: {
        durationMs: 250,
        scaleX: 1,
        scaleY: 1,
        translateX: 0,
        translateY: 0,
        rotateDeg: 0,
        opacity: 1,
      },
    },
  };
}

export interface InkWarmthRippleRingSpec {
  readonly startScale: number;
  readonly endScale: number;
  readonly peakOpacity: number;
  readonly durationMs: number;
}

export interface FirstPetTactilePhysics {
  readonly ritualId: 'brush_pet';
  readonly isReducedMotionFallback: boolean;
  readonly petPhysics: PetPhysicsResponse;
  readonly inkRippleRing: InkWarmthRippleRingSpec;
}

export function computeFirstPetPhysics(
  touchX: number,
  touchY: number,
  bounds: PetBounds,
  reduceMotion: boolean,
  seed = 1,
): FirstPetTactilePhysics {
  const petPhysics = computePetPhysicsResponse(touchX, touchY, bounds, reduceMotion, seed);
  const ripplePreset = resolveLivingSpringPreset('inkRipple', reduceMotion);

  if (reduceMotion) {
    return {
      ritualId: 'brush_pet',
      isReducedMotionFallback: true,
      petPhysics,
      inkRippleRing: {
        startScale: 1,
        endScale: 1,
        peakOpacity: 0.7,
        durationMs: Math.min(REDUCED_MOTION_MAX_OPACITY_MS, ripplePreset.opacityDurationMs),
      },
    };
  }

  return {
    ritualId: 'brush_pet',
    isReducedMotionFallback: false,
    petPhysics,
    inkRippleRing: {
      startScale: 0.78,
      endScale: 1.54,
      peakOpacity: 0.76,
      durationMs: ripplePreset.durationMs,
    },
  };
}

export interface FirstTeaToMaruPhysics {
  readonly ritualId: 'tea_pour';
  readonly refreshmentId: RefreshmentId;
  readonly isReducedMotionFallback: boolean;
  readonly bouncePhysics: BojagiFoldPhysics;
  readonly exitFadeDurationMs: number;
}

export function computeFirstTeaPhysics(
  reduceMotion: boolean,
  refreshmentId: RefreshmentId = FIRST_MEETING_DEFAULT_TEA_ID,
): FirstTeaToMaruPhysics {
  const safeId: RefreshmentId = isValidRefreshmentId(refreshmentId)
    ? refreshmentId
    : FIRST_MEETING_DEFAULT_TEA_ID;
  const bouncePhysics = computeBojagiFoldPhysics('refreshment_offer', 1, reduceMotion);
  return {
    ritualId: 'tea_pour',
    refreshmentId: safeId,
    isReducedMotionFallback: reduceMotion,
    bouncePhysics,
    exitFadeDurationMs: reduceMotion
      ? REDUCED_FIRST_MEETING_EXIT_FADE_MS
      : FIRST_MEETING_EXIT_FADE_MS,
  };
}

// ---------------------------------------------------------------------------
// Localized Presentation (KO / EN 100% Symmetric, QA-3 & Anti-Guilt Clean)
// ---------------------------------------------------------------------------

export interface FirstMeetingPresentation {
  readonly stepId: FirstMeetingStepId;
  readonly stepNumber: number;
  readonly totalSteps: number;
  readonly title: string;
  readonly body: string;
  readonly promptLabel: string;
  readonly actionLabel: string;
  readonly reactionLine: string;
  readonly skipLabel: string;
  readonly calmFooterNote: string;
  readonly transitionStyle: 'instant_fade' | 'hanji_scroll';
  readonly ambientMotion: 'none' | 'gentle';
}

export function getFirstMeetingPresentation(input: {
  readonly state: FirstMeetingOnboardingState;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
}): FirstMeetingPresentation {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const rawIdx =
    input.state &&
    typeof input.state.stepIndex === 'number' &&
    Number.isFinite(input.state.stepIndex)
      ? Math.floor(input.state.stepIndex)
      : 0;
  const clamped = Math.max(0, Math.min(FIRST_MEETING_STEPS.length - 1, rawIdx));
  const step = FIRST_MEETING_STEPS[clamped]!;
  const calm = input.reduceMotion === true || input.quietMode === true;

  return {
    stepId: step.id,
    stepNumber: clamped + 1,
    totalSteps: FIRST_MEETING_STEPS.length,
    title: locale === 'en' ? step.enTitle : step.koTitle,
    body: locale === 'en' ? step.enBody : step.koBody,
    promptLabel: locale === 'en' ? step.enPrompt : step.koPrompt,
    actionLabel: locale === 'en' ? step.enAction : step.koAction,
    reactionLine: locale === 'en' ? step.enReaction : step.koReaction,
    skipLabel: locale === 'en' ? rawFirstMeeting.skipLabel.en : rawFirstMeeting.skipLabel.ko,
    calmFooterNote:
      locale === 'en' ? rawFirstMeeting.calmFooterNote.en : rawFirstMeeting.calmFooterNote.ko,
    transitionStyle: calm ? 'instant_fade' : 'hanji_scroll',
    ambientMotion: calm ? 'none' : 'gentle',
  };
}

// ---------------------------------------------------------------------------
// Stateful Interactive Controller (Cooldown, Clock-Regression, Single-Audio Sync, K3 0ms Halt)
// ---------------------------------------------------------------------------

export type FirstMeetingRejectReason =
  | 'disposed'
  | 'crisis_halted'
  | 'invalid_timestamp'
  | 'cooldown'
  | 'wrong_step'
  | 'already_completed';

export interface FirstMeetingActionOptions {
  readonly nowMs?: number;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
}

export interface FirstMeetingActionResult {
  readonly accepted: boolean;
  readonly reason?: FirstMeetingRejectReason;
  readonly state: FirstMeetingOnboardingState;
}

export interface FirstMeetingPetResult extends FirstMeetingActionResult {
  readonly choreographyTriggered: boolean;
  readonly physics: FirstPetTactilePhysics | null;
}

export interface FirstMeetingTeaResult extends FirstMeetingActionResult {
  readonly choreographyTriggered: boolean;
  readonly physics: FirstTeaToMaruPhysics | null;
}

export interface FirstMeetingLifecycleStats {
  readonly disposed: boolean;
  readonly crisisHalted: boolean;
  readonly activeTimerCount: number;
  readonly activeStopHandleCount: number;
}

export interface FirstMeetingControllerDeps {
  readonly storage?: KeyValueStore;
  readonly storageKey?: string;
  readonly choreographer?: RitualChoreographer | null;
  readonly now?: () => number;
  readonly cooldownMs?: number;
  readonly setTimeout?: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimeout?: (id: ReturnType<typeof setTimeout>) => void;
  readonly onApplyFirstPet?: (nowMs: number) => void;
  readonly onApplyFirstTea?: (refreshmentId: RefreshmentId, nowMs: number) => void;
  readonly onStateChange?: (state: FirstMeetingOnboardingState) => void;
}

export interface FirstMeetingController {
  readonly getState: () => FirstMeetingOnboardingState;
  readonly isOverlayVisible: (options?: { readonly quietMode?: boolean }) => boolean;
  readonly setChoreographer: (next: RitualChoreographer | null) => void;
  readonly advanceFromGreet: (options?: FirstMeetingActionOptions) => FirstMeetingActionResult;
  readonly performFirstPet: (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    options?: FirstMeetingActionOptions,
  ) => FirstMeetingPetResult;
  readonly offerFirstTea: (
    options?: FirstMeetingActionOptions & { readonly refreshmentId?: RefreshmentId },
  ) => FirstMeetingTeaResult;
  readonly skipToMaru: (options?: FirstMeetingActionOptions) => FirstMeetingActionResult;
  readonly haltForCrisis: () => void;
  readonly registerStopHandle: (stopFn: () => void) => () => void;
  readonly reactivate: () => void;
  readonly dispose: () => void;
  readonly getLifecycleStats: () => FirstMeetingLifecycleStats;
}

export function createFirstMeetingController(
  deps: FirstMeetingControllerDeps = {},
): FirstMeetingController {
  const storage = deps.storage;
  const storageKey = deps.storageKey ?? FIRST_MEETING_STORAGE_KEY;
  let choreographer = deps.choreographer ?? null;
  const nowFn = deps.now ?? (() => Date.now());
  const cooldownMs =
    typeof deps.cooldownMs === 'number' && Number.isFinite(deps.cooldownMs) && deps.cooldownMs >= 0
      ? deps.cooldownMs
      : MIN_FIRST_MEETING_COOLDOWN_MS;
  const setTimer = deps.setTimeout ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimeout ?? ((id) => clearTimeout(id));

  let state: FirstMeetingOnboardingState = storage
    ? loadFirstMeetingStateSync(storage, storageKey)
    : createInitialFirstMeetingState();
  let disposed = false;
  let lastActionAtMs: number | null = null;
  let petSeed = 1;
  const activeTimers = new Set<ReturnType<typeof setTimeout>>();
  const stopHandles = new Set<() => void>();

  const emitState = (next: FirstMeetingOnboardingState) => {
    state = next;
    try {
      deps.onStateChange?.(state);
    } catch {
      /* keep controller resilient */
    }
  };

  const clearAllTimers = () => {
    for (const id of Array.from(activeTimers)) {
      activeTimers.delete(id);
      try {
        clearTimer(id);
      } catch {
        /* ignore timer cleanup errors */
      }
    }
  };

  const stopAllHandles = () => {
    for (const fn of Array.from(stopHandles)) {
      stopHandles.delete(fn);
      try {
        fn();
      } catch {
        /* ignore handle stop errors */
      }
    }
  };

  const scheduleManaged = (fn: () => void, ms: number) => {
    if (disposed || state.crisisHalted) return;
    const safeMs = Number.isFinite(ms) && ms > 0 ? Math.min(ms, 10_000) : 16;
    const id = setTimer(() => {
      activeTimers.delete(id);
      if (!disposed && !state.crisisHalted) {
        fn();
      }
    }, safeMs);
    activeTimers.add(id);
  };

  const checkGate = (
    options?: FirstMeetingActionOptions,
    bypassCooldown = false,
  ): { readonly ok: true; readonly ts: number } | { readonly ok: false; readonly reason: FirstMeetingRejectReason } => {
    if (disposed) return { ok: false, reason: 'disposed' };
    if (state.crisisHalted) return { ok: false, reason: 'crisis_halted' };
    if (state.phase === 'completed' || state.phase === 'exiting') {
      return { ok: false, reason: 'already_completed' };
    }
    const ts = options?.nowMs !== undefined ? options.nowMs : nowFn();
    if (!isSafeEpochMs(ts)) return { ok: false, reason: 'invalid_timestamp' };
    // Guard against rapid spam; on clock regression (ts < lastActionAtMs), accept & re-baseline immediately
    if (
      !bypassCooldown &&
      lastActionAtMs !== null &&
      ts >= lastActionAtMs &&
      ts - lastActionAtMs < cooldownMs
    ) {
      return { ok: false, reason: 'cooldown' };
    }
    return { ok: true, ts: Math.floor(ts) };
  };

  const advanceFromGreet = (options?: FirstMeetingActionOptions): FirstMeetingActionResult => {
    const gate = checkGate(options);
    if (!gate.ok) return { accepted: false, reason: gate.reason, state };
    if (state.phase !== 'active' || state.stepId !== 'stretch_greet') {
      return { accepted: false, reason: 'wrong_step', state };
    }
    lastActionAtMs = gate.ts;
    const next: FirstMeetingOnboardingState = {
      ...state,
      stepIndex: 1,
      stepId: 'first_pet',
    };
    emitState(next);
    if (storage) saveFirstMeetingStateSync(storage, next, storageKey);
    return { accepted: true, state: next };
  };

  const performFirstPet = (
    touchX: number,
    touchY: number,
    bounds: PetBounds,
    options?: FirstMeetingActionOptions,
  ): FirstMeetingPetResult => {
    const gate = checkGate(options);
    if (!gate.ok) {
      return { accepted: false, reason: gate.reason, state, choreographyTriggered: false, physics: null };
    }
    if (state.phase !== 'active' || state.stepId !== 'first_pet' || state.petCompleted) {
      return { accepted: false, reason: 'wrong_step', state, choreographyTriggered: false, physics: null };
    }

    lastActionAtMs = gate.ts;
    const reduceMotion = options?.reduceMotion === true;
    const quietMode = options?.quietMode === true;
    petSeed += 1;
    const physics = computeFirstPetPhysics(touchX, touchY, bounds, reduceMotion, petSeed);

    let choreographyTriggered = false;
    if (!quietMode && choreographer) {
      const res = choreographer.triggerRitual('brush_pet', {
        nowMs: gate.ts,
        quietMode: false,
        reduceMotion,
        audioEnabled: options?.audioEnabled !== false,
        hapticsEnabled: options?.hapticsEnabled !== false,
      });
      choreographyTriggered = res.accepted;
    }

    try {
      deps.onApplyFirstPet?.(gate.ts);
    } catch {
      /* keep onboarding resilient */
    }

    const petDoneState: FirstMeetingOnboardingState = {
      ...state,
      petCompleted: true,
    };
    emitState(petDoneState);

    const settleDelay = reduceMotion
      ? REDUCED_FIRST_MEETING_PET_SETTLE_MS
      : FIRST_MEETING_PET_SETTLE_MS;
    scheduleManaged(() => {
      if (state.phase !== 'active' || state.stepId !== 'first_pet') return;
      const step3State: FirstMeetingOnboardingState = {
        ...state,
        stepIndex: 2,
        stepId: 'first_tea_to_maru',
        petCompleted: true,
      };
      emitState(step3State);
      if (storage) saveFirstMeetingStateSync(storage, step3State, storageKey);
    }, settleDelay);

    return {
      accepted: true,
      state: petDoneState,
      choreographyTriggered,
      physics,
    };
  };

  const offerFirstTea = (
    options?: FirstMeetingActionOptions & { readonly refreshmentId?: RefreshmentId },
  ): FirstMeetingTeaResult => {
    const gate = checkGate(options);
    if (!gate.ok) {
      return { accepted: false, reason: gate.reason, state, choreographyTriggered: false, physics: null };
    }
    if (state.phase !== 'active' || state.stepId !== 'first_tea_to_maru' || state.teaOffered) {
      return { accepted: false, reason: 'wrong_step', state, choreographyTriggered: false, physics: null };
    }

    lastActionAtMs = gate.ts;
    const reduceMotion = options?.reduceMotion === true;
    const quietMode = options?.quietMode === true;
    const teaId: RefreshmentId = isValidRefreshmentId(options?.refreshmentId)
      ? options.refreshmentId
      : FIRST_MEETING_DEFAULT_TEA_ID;
    const physics = computeFirstTeaPhysics(reduceMotion, teaId);

    let choreographyTriggered = false;
    if (!quietMode && choreographer) {
      const res = choreographer.triggerRitual('tea_pour', {
        nowMs: gate.ts,
        quietMode: false,
        reduceMotion,
        audioEnabled: options?.audioEnabled !== false,
        hapticsEnabled: options?.hapticsEnabled !== false,
      });
      choreographyTriggered = res.accepted;
    }

    try {
      deps.onApplyFirstTea?.(teaId, gate.ts);
    } catch {
      /* keep onboarding resilient */
    }

    // Persist completed=true immediately so an app kill during exit fade never replays onboarding,
    // while keeping in-memory phase='exiting' for smooth Hanji fade (zero 0ms cut jump).
    const persistedCompleted: FirstMeetingOnboardingState = {
      ...state,
      stepIndex: 2,
      stepId: 'first_tea_to_maru',
      phase: 'completed',
      completed: true,
      skipped: false,
      completedAtMs: gate.ts,
      petCompleted: true,
      teaOffered: true,
      offeredRefreshmentId: teaId,
    };
    if (storage) saveFirstMeetingStateSync(storage, persistedCompleted, storageKey);

    const exitingState: FirstMeetingOnboardingState = {
      ...persistedCompleted,
      phase: 'exiting',
      completed: false,
    };
    emitState(exitingState);

    scheduleManaged(() => {
      if (state.phase !== 'exiting') return;
      emitState(persistedCompleted);
    }, physics.exitFadeDurationMs);

    return {
      accepted: true,
      state: exitingState,
      choreographyTriggered,
      physics,
    };
  };

  const skipToMaru = (options?: FirstMeetingActionOptions): FirstMeetingActionResult => {
    const gate = checkGate(options, true);
    if (!gate.ok) return { accepted: false, reason: gate.reason, state };

    clearAllTimers();
    lastActionAtMs = gate.ts;
    const next: FirstMeetingOnboardingState = {
      ...state,
      phase: 'completed',
      completed: true,
      skipped: true,
      completedAtMs: gate.ts,
    };
    if (storage) saveFirstMeetingStateSync(storage, next, storageKey);
    emitState(next);
    return { accepted: true, state: next };
  };

  const haltForCrisis = () => {
    clearAllTimers();
    stopAllHandles();
    try {
      choreographer?.onCrisisGuardTriggered();
    } catch {
      /* ignore choreographer error */
    }
    if (!state.crisisHalted) {
      emitState({
        ...state,
        crisisHalted: true,
      });
    }
  };

  const isOverlayVisible = (options?: { readonly quietMode?: boolean }): boolean => {
    if (disposed || state.crisisHalted || options?.quietMode === true) return false;
    return state.phase !== 'completed';
  };

  const registerStopHandle = (stopFn: () => void): (() => void) => {
    if (disposed || state.crisisHalted) {
      try {
        stopFn();
      } catch {
        /* ignore */
      }
      return () => undefined;
    }
    stopHandles.add(stopFn);
    return () => {
      stopHandles.delete(stopFn);
    };
  };

  const setChoreographer = (next: RitualChoreographer | null) => {
    choreographer = next;
  };

  const reactivate = () => {
    if (!disposed) return;
    disposed = false;
  };

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    clearAllTimers();
    stopAllHandles();
  };

  const getLifecycleStats = (): FirstMeetingLifecycleStats => ({
    disposed,
    crisisHalted: state.crisisHalted,
    activeTimerCount: activeTimers.size,
    activeStopHandleCount: stopHandles.size,
  });

  return {
    getState: () => state,
    isOverlayVisible,
    setChoreographer,
    advanceFromGreet,
    performFirstPet,
    offerFirstTea,
    skipToMaru,
    haltForCrisis,
    registerStopHandle,
    reactivate,
    dispose,
    getLifecycleStats,
  };
}
