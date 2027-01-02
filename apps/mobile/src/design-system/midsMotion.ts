// MIDS v1.2 (Mongmange Ink & Hanji Living Design System) — Motion & Staging Grammar SSOT.
// - 100% pure TypeScript (zero react-native static import, zero raw hex/rgba, zero magic duration literals).
// - Integrates seamlessly with Phase 5 RitualChoreographer (ritualChoreography.ts) and Phase 7 LivingMotion
//   (livingMotion.ts) as the authoritative timing, spring physics, 3-stage arc, and sensory sync grammar.
// - Enforces K3 109 0ms immediate halt, reduceMotion <= 220ms warm-opacity fallback (Frame-0 flash 0),
//   quietMode mute, useNativeDriver: true safety, and adversarial NaN/Infinity/null/__proto__ defense.
import type { LivingSpringPresetId } from '../raising/livingMotion';
import type { RitualChoreographyId } from '../raising/ritualChoreography';

export const MIDS_SPRING_IDS = [
  'petSquash',
  'inkRipple',
  'sealStamp',
  'scrollUnfold',
  'emberSettle',
] as const;
export type MidsSpringId = (typeof MIDS_SPRING_IDS)[number];

export const MIDS_STAGING_ARC_IDS = MIDS_SPRING_IDS;
export type MidsStagingArcId = MidsSpringId;

export const MIDS_SENSORY_EVENT_IDS = [
  'brush_pet',
  'ink_grind',
  'hanji_line',
  'tea_pour',
  'seal_stamp',
  'slumber_breath',
] as const;
export type MidsSensoryEventId = (typeof MIDS_SENSORY_EVENT_IDS)[number];

export const MIDS_EASING_IDS = [
  'hanjiOut',
  'inkSpread',
  'sealPress',
  'breathInOut',
  'linear',
] as const;
export type MidsEasingId = (typeof MIDS_EASING_IDS)[number];

/** Standardized duration table (ms). Consumer code must reference these tokens instead of numeric literals. */
export const MIDS_DURATIONS = {
  instant: 0,
  webCopyRetrigger: 20,
  scrollExitDelayReduced: 30,
  anticipationScroll: 55,
  anticipationQuick: 65,
  anticipationSoft: 70,
  plushSquash: 70,
  plushAnticipation: 70,
  plushStretchPop: 120,
  plushJellySettle: 200,
  anticipationSeal: 75,
  auraSettleTail: 80,
  scrollStretchDelay: 80,
  bojagiDepartDelay: 110,
  scrollExitDelayNormal: 120,
  scrollExitFadeMin: 120,
  impactSnap: 135,
  settleQuick: 140,
  impactSquash: 165,
  impactScroll: 175,
  reducedFade: 180,
  settleSoft: 190,
  staggerReducedCap: 200,
  earRecoilSettle: 210,
  refreshmentOfferSettle: 210,
  scrollEarPerkRise: 210,
  scrollTeaBounceRise: 210,
  reducedFadeMax: 220,
  refreshmentHaloRise: 220,
  crossfade: 240,
  settleEmber: 240,
  scrollEarPerkSettle: 240,
  settleSeal: 250,
  tailRecoilSettle: 250,
  impactEmber: 260,
  bojagiDepartSettle: 260,
  scrollTeaBounceSettle: 260,
  bojagiDepartLift: 280,
  impactWave: 290,
  settleWave: 320,
  refreshmentHaloFade: 340,
  webCopyCheckDraw: 340,
  webHeroCooldown: 420,
  webRevealFade: 520,
  inkBloomWave: 640,
  lanternFadeIn: 680,
  diurnalBreathHalfMin: 800,
  bojagiKnotTransition: 960,
  dioramaBreathHalf: 1300,
  slumberBreathHalf: 2000,
  inkTideHalf: 2100,
  lanternHalf: 1900,
  steamHalf: 2200,
  steamDelay: 1400,
  moteHalfA: 2800,
  moteDelayA: 300,
  moteHalfB: 3200,
  moteDelayB: 1900,
  carePoseHold: 3200,
  rainCycleA: 2400,
  rainCycleB: 2900,
  rainDelayB: 700,
  webToastReset: 2800,
  webGreetingHold: 4600,
  windCycleA: 4800,
  windCycleB: 5400,
} as const;

export type MidsDurationKey = keyof typeof MIDS_DURATIONS;

export interface MidsEasingSpec {
  readonly id: MidsEasingId;
  readonly bezier: readonly [number, number, number, number];
  readonly kind: 'cubicOut' | 'quadOut' | 'backOut' | 'sinInOut' | 'linear';
}

export const MIDS_EASINGS: Readonly<Record<MidsEasingId, MidsEasingSpec>> = {
  hanjiOut: {
    id: 'hanjiOut',
    bezier: [0.22, 1, 0.36, 1],
    kind: 'cubicOut',
  },
  inkSpread: {
    id: 'inkSpread',
    bezier: [0.16, 0.84, 0.44, 1],
    kind: 'quadOut',
  },
  sealPress: {
    id: 'sealPress',
    bezier: [0.34, 1.32, 0.64, 1],
    kind: 'backOut',
  },
  breathInOut: {
    id: 'breathInOut',
    bezier: [0.37, 0, 0.63, 1],
    kind: 'sinInOut',
  },
  linear: {
    id: 'linear',
    bezier: [0, 0, 1, 1],
    kind: 'linear',
  },
};

export interface MidsSpringSpec {
  readonly id: MidsSpringId;
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
  readonly overshootClamping: boolean;
  readonly livingPresetId: LivingSpringPresetId;
}

/**
 * Hanji & Sumi ink inertia spring physics (stiffness / damping / mass / overshootClamping).
 * Calibrated beyond standard crisp UI springs so paper, cloth, stone, and ink feel organically weighted.
 */
export const MIDS_SPRINGS: Readonly<Record<MidsSpringId, MidsSpringSpec>> = {
  petSquash: {
    id: 'petSquash',
    stiffness: 240,
    damping: 14,
    mass: 0.85,
    overshootClamping: false,
    livingPresetId: 'petSquash',
  },
  inkRipple: {
    id: 'inkRipple',
    stiffness: 155,
    damping: 19,
    mass: 1.15,
    overshootClamping: false,
    livingPresetId: 'inkRipple',
  },
  sealStamp: {
    id: 'sealStamp',
    stiffness: 290,
    damping: 20,
    mass: 0.9,
    overshootClamping: false,
    livingPresetId: 'sealStamp',
  },
  scrollUnfold: {
    id: 'scrollUnfold',
    stiffness: 165,
    damping: 22,
    mass: 1.1,
    overshootClamping: true,
    livingPresetId: 'hanjiPageUnfold',
  },
  emberSettle: {
    id: 'emberSettle',
    stiffness: 110,
    damping: 24,
    mass: 1.35,
    overshootClamping: true,
    livingPresetId: 'twilightBreath',
  },
};

export interface MidsArcPhaseSpec {
  readonly durationMs: number;
  readonly easing: MidsEasingId;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly translateX: number;
  readonly translateY: number;
  readonly opacity: number;
}

export interface MidsStagingArcSpec {
  readonly id: MidsStagingArcId;
  readonly spring: MidsSpringSpec;
  readonly anticipation: MidsArcPhaseSpec;
  readonly impact: MidsArcPhaseSpec;
  readonly settle: MidsArcPhaseSpec;
  readonly opacityDurationMs: number;
  readonly scaleDelta: number;
  readonly translateDelta: number;
}

/**
 * 3-Stage Staging Grammar: Anticipation -> Impact/Physics -> Follow-through/Settle.
 * Volume-preserving squash & stretch ensures scaleX * scaleY ~= 1 on elastic impacts.
 */
export const MIDS_STAGING_ARCS: Readonly<Record<MidsStagingArcId, MidsStagingArcSpec>> = {
  petSquash: {
    id: 'petSquash',
    spring: MIDS_SPRINGS.petSquash,
    anticipation: {
      durationMs: MIDS_DURATIONS.anticipationQuick,
      easing: 'hanjiOut',
      scaleX: 0.96,
      scaleY: 1.0417,
      translateX: 0,
      translateY: -2,
      opacity: 0.86,
    },
    impact: {
      durationMs: MIDS_DURATIONS.impactSquash,
      easing: 'sealPress',
      scaleX: 1.08,
      scaleY: 0.9259,
      translateX: 0,
      translateY: 3,
      opacity: 1,
    },
    settle: {
      durationMs: MIDS_DURATIONS.settleSoft,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 0.94,
    },
    opacityDurationMs: MIDS_DURATIONS.reducedFade,
    scaleDelta: 0.08,
    translateDelta: 3,
  },
  inkRipple: {
    id: 'inkRipple',
    spring: MIDS_SPRINGS.inkRipple,
    anticipation: {
      durationMs: MIDS_DURATIONS.anticipationSoft,
      easing: 'hanjiOut',
      scaleX: 0.96,
      scaleY: 0.96,
      translateX: 0,
      translateY: 1,
      opacity: 0.88,
    },
    impact: {
      durationMs: MIDS_DURATIONS.impactWave,
      easing: 'inkSpread',
      scaleX: 1.06,
      scaleY: 0.9434,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
    settle: {
      durationMs: MIDS_DURATIONS.settleWave,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 0.96,
    },
    opacityDurationMs: MIDS_DURATIONS.reducedFade,
    scaleDelta: 0.06,
    translateDelta: 1,
  },
  sealStamp: {
    id: 'sealStamp',
    spring: MIDS_SPRINGS.sealStamp,
    anticipation: {
      durationMs: MIDS_DURATIONS.anticipationSeal,
      easing: 'hanjiOut',
      scaleX: 0.94,
      scaleY: 0.94,
      translateX: 0,
      translateY: -4,
      opacity: 0.9,
    },
    impact: {
      durationMs: MIDS_DURATIONS.impactSnap,
      easing: 'sealPress',
      scaleX: 1.05,
      scaleY: 0.9524,
      translateX: 0,
      translateY: 1,
      opacity: 1,
    },
    settle: {
      durationMs: MIDS_DURATIONS.settleSeal,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
    opacityDurationMs: MIDS_DURATIONS.reducedFade,
    scaleDelta: 0.06,
    translateDelta: 4,
  },
  scrollUnfold: {
    id: 'scrollUnfold',
    spring: MIDS_SPRINGS.scrollUnfold,
    anticipation: {
      durationMs: MIDS_DURATIONS.anticipationScroll,
      easing: 'hanjiOut',
      scaleX: 0.99,
      scaleY: 0.99,
      translateX: 0,
      translateY: 10,
      opacity: 0.52,
    },
    impact: {
      durationMs: MIDS_DURATIONS.impactScroll,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 1,
      opacity: 0.96,
    },
    settle: {
      durationMs: MIDS_DURATIONS.settleQuick,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
    opacityDurationMs: MIDS_DURATIONS.reducedFade,
    scaleDelta: 0.01,
    translateDelta: 10,
  },
  emberSettle: {
    id: 'emberSettle',
    spring: MIDS_SPRINGS.emberSettle,
    anticipation: {
      durationMs: MIDS_DURATIONS.anticipationSoft,
      easing: 'breathInOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 0.78,
    },
    impact: {
      durationMs: MIDS_DURATIONS.impactEmber,
      easing: 'breathInOut',
      scaleX: 1.02,
      scaleY: 1.02,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
    settle: {
      durationMs: MIDS_DURATIONS.settleEmber,
      easing: 'breathInOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 0.9,
    },
    opacityDurationMs: MIDS_DURATIONS.reducedFade,
    scaleDelta: 0.02,
    translateDelta: 0,
  },
};

/**
 * MSDS v1.0 4-Stage Soft-Plush Impulse Curve (460ms):
 * Squash (70ms) -> Anticipation (70ms) -> Stretch/Pop (120ms) -> Jelly Settle (200ms).
 * Art-Lock Scale Guard: scaleX & scaleY strictly positive within [0.85, 1.15] (zero horizontal flip).
 */
export interface MidsPlushFourStageImpulseSpec {
  readonly totalMs: 460;
  readonly artLockScaleXPositive: true;
  readonly scaleMin: 0.85;
  readonly scaleMax: 1.15;
  readonly stages: readonly [
    MidsArcPhaseSpec & { readonly name: 'squash' },
    MidsArcPhaseSpec & { readonly name: 'anticipation' },
    MidsArcPhaseSpec & { readonly name: 'stretchPop' },
    MidsArcPhaseSpec & { readonly name: 'jellySettle' },
  ];
}

export const MIDS_PLUSH_FOUR_STAGE_IMPULSE: MidsPlushFourStageImpulseSpec = {
  totalMs: 460,
  artLockScaleXPositive: true,
  scaleMin: 0.85,
  scaleMax: 1.15,
  stages: [
    {
      name: 'squash',
      durationMs: MIDS_DURATIONS.plushSquash,
      easing: 'hanjiOut',
      scaleX: 0.94,
      scaleY: 1.05,
      translateX: 0,
      translateY: 1,
      opacity: 0.96,
    },
    {
      name: 'anticipation',
      durationMs: MIDS_DURATIONS.plushAnticipation,
      easing: 'hanjiOut',
      scaleX: 0.97,
      scaleY: 1.03,
      translateX: 0,
      translateY: -4,
      opacity: 1,
    },
    {
      name: 'stretchPop',
      durationMs: MIDS_DURATIONS.plushStretchPop,
      easing: 'sealPress',
      scaleX: 1.06,
      scaleY: 0.95,
      translateX: 0,
      translateY: -1,
      opacity: 1,
    },
    {
      name: 'jellySettle',
      durationMs: MIDS_DURATIONS.plushJellySettle,
      easing: 'hanjiOut',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    },
  ],
};

export interface MidsSensorySyncSpec {
  readonly id: MidsSensoryEventId;
  readonly arcId: MidsStagingArcId;
  readonly phase5RitualId: RitualChoreographyId;
  readonly hapticPattern: 'single_micro' | 'double_grain' | 'triple_pour' | 'stone_drag' | 'seal_press' | 'breath_shift';
  readonly audioAssetKey: 'kettle_tea' | 'pet_hum' | 'jar_lid_pop' | 'ink_drop' | 'soft_wool_pat' | 'eaves_rain';
  readonly singleTriggerOwner: 'choreographer' | 'phase2Sensory';
  readonly crisisStopMs: 0;
}

/** 1:1 Audio/Haptic Sync Map aligned with Phase 5 ritualChoreography.ts & K3 109 0ms immediate stop */
export const MIDS_SENSORY_SYNC_MAP: Readonly<Record<MidsSensoryEventId, MidsSensorySyncSpec>> = {
  brush_pet: {
    id: 'brush_pet',
    arcId: 'petSquash',
    phase5RitualId: 'brush_pet',
    hapticPattern: 'double_grain',
    audioAssetKey: 'pet_hum',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
  ink_grind: {
    id: 'ink_grind',
    arcId: 'inkRipple',
    phase5RitualId: 'ink_grind',
    hapticPattern: 'stone_drag',
    audioAssetKey: 'ink_drop',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
  hanji_line: {
    id: 'hanji_line',
    arcId: 'scrollUnfold',
    phase5RitualId: 'hanji_line',
    hapticPattern: 'seal_press',
    audioAssetKey: 'soft_wool_pat',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
  tea_pour: {
    id: 'tea_pour',
    arcId: 'petSquash',
    phase5RitualId: 'tea_pour',
    hapticPattern: 'triple_pour',
    audioAssetKey: 'kettle_tea',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
  seal_stamp: {
    id: 'seal_stamp',
    arcId: 'sealStamp',
    phase5RitualId: 'bojagi_tie',
    hapticPattern: 'seal_press',
    audioAssetKey: 'jar_lid_pop',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
  slumber_breath: {
    id: 'slumber_breath',
    arcId: 'emberSettle',
    phase5RitualId: 'night_ambience',
    hapticPattern: 'breath_shift',
    audioAssetKey: 'eaves_rain',
    singleTriggerOwner: 'choreographer',
    crisisStopMs: 0,
  },
};

export interface ResolveMidsMotionOptions {
  readonly reduceMotion?: unknown;
  readonly quietMode?: unknown;
  readonly crisisActive?: unknown;
}

export interface ResolvedMidsMotionSpec {
  readonly arcId: MidsStagingArcId;
  readonly spring: MidsSpringSpec;
  readonly halted: boolean;
  readonly isReducedMotionFallback: boolean;
  readonly quietMode: boolean;
  readonly frame0FlashSafe: boolean;
  readonly useNativeDriver: true;
  readonly scaleDelta: number;
  readonly translateDelta: number;
  readonly opacityDurationMs: number;
  readonly totalDurationMs: number;
  readonly audioAllowed: boolean;
  readonly hapticsAllowed: boolean;
  readonly particlesAllowed: boolean;
  readonly anticipation: MidsArcPhaseSpec;
  readonly impact: MidsArcPhaseSpec;
  readonly settle: MidsArcPhaseSpec;
}

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);

export function isMidsSpringId(v: unknown): v is MidsSpringId {
  return typeof v === 'string' && hasOwn(MIDS_SPRINGS, v);
}

export function isMidsStagingArcId(v: unknown): v is MidsStagingArcId {
  return typeof v === 'string' && hasOwn(MIDS_STAGING_ARCS, v);
}

export function isMidsSensoryEventId(v: unknown): v is MidsSensoryEventId {
  return typeof v === 'string' && hasOwn(MIDS_SENSORY_SYNC_MAP, v);
}

export function isMidsEasingId(v: unknown): v is MidsEasingId {
  return typeof v === 'string' && hasOwn(MIDS_EASINGS, v);
}

function toSafeBool(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) && v !== 0;
  return false;
}

function toSafeOptions(raw: unknown): {
  readonly reduceMotion: boolean;
  readonly quietMode: boolean;
  readonly crisisActive: boolean;
} {
  if (!raw || typeof raw !== 'object') {
    return { reduceMotion: false, quietMode: false, crisisActive: false };
  }
  const rec = raw as ResolveMidsMotionOptions;
  return {
    reduceMotion: toSafeBool(rec.reduceMotion),
    quietMode: toSafeBool(rec.quietMode),
    crisisActive: toSafeBool(rec.crisisActive),
  };
}

/**
 * Resolves a runtime-safe MIDS staging spec with adversarial input defense:
 * - crisisActive=true -> 0ms immediate halt (K3 109 fail-closed).
 * - reduceMotion=true -> zero transform/particle delta, warm opacity fade <= 220ms, zero Frame-0 flash.
 * - quietMode=true -> audio/haptics/particles muted while keeping gentle visual continuity.
 */
export function resolveMidsMotionSpec(
  arcId: unknown,
  options?: ResolveMidsMotionOptions | null,
): ResolvedMidsMotionSpec {
  const safeArcId: MidsStagingArcId = isMidsStagingArcId(arcId) ? arcId : 'inkRipple';
  const base = MIDS_STAGING_ARCS[safeArcId];
  const { reduceMotion, quietMode, crisisActive } = toSafeOptions(options);

  if (crisisActive) {
    const haltedPhase: MidsArcPhaseSpec = {
      durationMs: MIDS_DURATIONS.instant,
      easing: 'linear',
      scaleX: 1,
      scaleY: 1,
      translateX: 0,
      translateY: 0,
      opacity: 1,
    };
    return {
      arcId: safeArcId,
      spring: base.spring,
      halted: true,
      isReducedMotionFallback: true,
      quietMode: true,
      frame0FlashSafe: true,
      useNativeDriver: true,
      scaleDelta: 0,
      translateDelta: 0,
      opacityDurationMs: MIDS_DURATIONS.instant,
      totalDurationMs: MIDS_DURATIONS.instant,
      audioAllowed: false,
      hapticsAllowed: false,
      particlesAllowed: false,
      anticipation: haltedPhase,
      impact: haltedPhase,
      settle: haltedPhase,
    };
  }

  if (reduceMotion) {
    const cappedOpacityMs = Math.min(MIDS_DURATIONS.reducedFadeMax, base.opacityDurationMs);
    const phaseMs = Math.floor(cappedOpacityMs / 3);
    const settleMs = cappedOpacityMs - phaseMs * 2;
    return {
      arcId: safeArcId,
      spring: base.spring,
      halted: false,
      isReducedMotionFallback: true,
      quietMode,
      frame0FlashSafe: true,
      useNativeDriver: true,
      scaleDelta: 0,
      translateDelta: 0,
      opacityDurationMs: cappedOpacityMs,
      totalDurationMs: cappedOpacityMs,
      audioAllowed: !quietMode,
      hapticsAllowed: false,
      particlesAllowed: false,
      anticipation: {
        durationMs: phaseMs,
        easing: 'hanjiOut',
        scaleX: 1,
        scaleY: 1,
        translateX: 0,
        translateY: 0,
        opacity: 0.88,
      },
      impact: {
        durationMs: phaseMs,
        easing: 'hanjiOut',
        scaleX: 1,
        scaleY: 1,
        translateX: 0,
        translateY: 0,
        opacity: 1,
      },
      settle: {
        durationMs: settleMs,
        easing: 'hanjiOut',
        scaleX: 1,
        scaleY: 1,
        translateX: 0,
        translateY: 0,
        opacity: 0.96,
      },
    };
  }

  const totalDurationMs =
    base.anticipation.durationMs + base.impact.durationMs + base.settle.durationMs;

  return {
    arcId: safeArcId,
    spring: base.spring,
    halted: false,
    isReducedMotionFallback: false,
    quietMode,
    frame0FlashSafe: true,
    useNativeDriver: true,
    scaleDelta: base.scaleDelta,
    translateDelta: base.translateDelta,
    opacityDurationMs: base.opacityDurationMs,
    totalDurationMs,
    audioAllowed: !quietMode,
    hapticsAllowed: !quietMode,
    particlesAllowed: !quietMode,
    anticipation: base.anticipation,
    impact: base.impact,
    settle: base.settle,
  };
}

export interface MidsAnimatedSpringConfig {
  readonly toValue: number;
  readonly stiffness: number;
  readonly damping: number;
  readonly mass: number;
  readonly overshootClamping: boolean;
  readonly useNativeDriver: true;
}

/** Builds a React Native Animated.spring() compatible config pinned to useNativeDriver: true. */
export function toMidsAnimatedSpringConfig(
  springId: unknown,
  toValue: number,
): MidsAnimatedSpringConfig {
  const safeId: MidsSpringId = isMidsSpringId(springId) ? springId : 'inkRipple';
  const spec = MIDS_SPRINGS[safeId];
  const safeTarget = Number.isFinite(toValue) ? toValue : 1;
  return {
    toValue: safeTarget,
    stiffness: spec.stiffness,
    damping: spec.damping,
    mass: spec.mass,
    overshootClamping: spec.overshootClamping,
    useNativeDriver: true,
  };
}

export interface RnEasingLike {
  readonly linear?: (t: number) => number;
  readonly sin?: (t: number) => number;
  readonly quad?: (t: number) => number;
  readonly cubic?: (t: number) => number;
  readonly back?: (s?: number) => (t: number) => number;
  readonly out?: (fn: (t: number) => number) => (t: number) => number;
  readonly inOut?: (fn: (t: number) => number) => (t: number) => number;
}

/** Resolves a MIDS easing token to a React Native Easing function safely against adversarial inputs. */
export function resolveMidsEasingFn(
  easingId: unknown,
  easingMod?: RnEasingLike | null,
): ((t: number) => number) | undefined {
  if (!easingMod || typeof easingMod !== 'object') return undefined;
  const safeId: MidsEasingId = isMidsEasingId(easingId) ? easingId : 'hanjiOut';
  const spec = MIDS_EASINGS[safeId];
  if (spec.kind === 'linear') return easingMod.linear;
  if (spec.kind === 'sinInOut' && easingMod.inOut && easingMod.sin) {
    return easingMod.inOut(easingMod.sin);
  }
  if (spec.kind === 'backOut' && easingMod.out && easingMod.back) {
    return easingMod.out(easingMod.back(1.32));
  }
  if (spec.kind === 'quadOut' && easingMod.out && easingMod.quad) {
    return easingMod.out(easingMod.quad);
  }
  if (easingMod.out && easingMod.cubic) {
    return easingMod.out(easingMod.cubic);
  }
  return easingMod.linear;
}
