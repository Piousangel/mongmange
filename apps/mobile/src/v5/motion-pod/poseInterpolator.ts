// M-S3 Motion Pod — 60fps Zero-Flicker Wave A 18-Sprite Pose Interpolator & Autonomous State Machine
// Shared Bus Contract (`mongmang-v5-pod-bus.md`):
// - 5 Friends: 'mongmangi' | 'dotolryeong' | 'poksom' | 'jolgu' | 'ppogwin'
// - 18 Wave A Multi-Pose Slots: 'idle' | 'happy' | 'sleep' | 'blink' | 'react'
// - Locked Art Grounding: canvas=512x512, baseline_y_px=464, anchor={ x: 0.5, y: 0.90625 }, allowHorizontalFlip=false.
// - 100% pure math + Reanimated worklet-safe helpers (0 GPU, 0 React/RN side effects).

export type HanokZoneId =
  | 'daecheongmaru'
  | 'sarangbang'
  | 'kitchen'
  | 'yard'
  | 'jangdok'
  | 'attic'
  | 'gate';

export type HanokFriendId = 'mongmangi' | 'dotolryeong' | 'poksom' | 'jolgu' | 'ppogwin';

export type HanokWeatherId = 'clear' | 'rain' | 'snow' | 'fog' | 'wind';

export type HanokTimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night';

export type WaveAPoseSlot = 'idle' | 'happy' | 'sleep' | 'blink' | 'react';

export const HANOK_MOTION_TOKENS = {
  hanokWoodDeep: '#4D372A',
  hanjiPaper: '#F6F0E4',
  hanjiCard: '#FBF7EE',
  inkPrimary: '#2E221B',
  inkSecondary: '#5F4B3E',
  lanternGold: '#E8B86D',
  persimmonWarm: '#C86D4B',
  pineAccent: '#4A6741',
} as const;

export const HANOK_FRIEND_IDS: readonly HanokFriendId[] = [
  'mongmangi',
  'dotolryeong',
  'poksom',
  'jolgu',
  'ppogwin',
] as const;

export const WAVE_A_POSE_SLOTS: readonly WaveAPoseSlot[] = [
  'idle',
  'happy',
  'sleep',
  'blink',
  'react',
] as const;

export const WAVE_A_CANVAS_PX = 512 as const;
export const WAVE_A_BASELINE_Y_PX = 464 as const;
export const WAVE_A_FOOT_CENTER_X_PX = 256 as const;
export const WAVE_A_ANCHOR = {
  x: 0.5 as const,
  y: 0.90625 as const, // 464 / 512
} as const;
export const WAVE_A_ALLOW_HORIZONTAL_FLIP = false as const;
export const WAVE_A_TOTAL_SPRITES = 18 as const;

export const MOTION_TARGET_FPS = 60 as const;
export const MOTION_FRAME_MS = 1000 / 60;

export const BREATH_CYCLE_IDLE_MS = 2800 as const;
export const BREATH_CYCLE_SLEEP_MS = 4200 as const;
export const BREATH_CYCLE_HAPPY_MS = 1900 as const;
export const BREATH_CYCLE_REACT_MS = 2200 as const;

export const AUTONOMOUS_NAP_TIMEOUT_MS = 18_000 as const;
export const AUTONOMOUS_BLINK_MIN_MS = 3400 as const;
export const AUTONOMOUS_BLINK_MAX_MS = 5600 as const;
export const AUTONOMOUS_BLINK_DURATION_MS = 170 as const;
export const AUTONOMOUS_EAR_TILT_MAX_DEG = 3.5 as const;
export const AUTONOMOUS_EAR_TILT_INTERVAL_MS = 5200 as const;
export const DEFAULT_POSE_TRANSITION_MS = 160 as const;
export const BLINK_POSE_TRANSITION_MS = 64 as const;

export interface WaveASpriteSlotSpec {
  readonly spriteId: string;
  readonly friendId: HanokFriendId;
  readonly slot: WaveAPoseSlot;
  readonly variantKey: string;
  readonly canvasPx: 512;
  readonly baselineYPx: 464;
  readonly anchor: { readonly x: 0.5; readonly y: 0.90625 };
  readonly allowHorizontalFlip: false;
}

/**
 * Canonical 18-sprite Wave A multi-pose registry:
 * - mongmangi (6): idle, blink, happy, react(munch), sleep, react(curious)
 * - dotolryeong (3): idle, happy, blink/sleep
 * - poksom (3): idle, happy, blink/sleep
 * - jolgu (3): idle, happy, sleep/blink
 * - ppogwin (3): idle, happy, blink/sleep
 */
export const WAVE_A_18_SPRITE_REGISTRY: readonly WaveASpriteSlotSpec[] = [
  // mongmangi (6)
  {
    spriteId: 'mongmangi_idle_calm',
    friendId: 'mongmangi',
    slot: 'idle',
    variantKey: 'idle_calm',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'mongmangi_idle_blink',
    friendId: 'mongmangi',
    slot: 'blink',
    variantKey: 'idle_blink',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'mongmangi_happy_squint',
    friendId: 'mongmangi',
    slot: 'happy',
    variantKey: 'happy_squint',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'mongmangi_munch_eat',
    friendId: 'mongmangi',
    slot: 'react',
    variantKey: 'munch_eat',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'mongmangi_sleepy_curled',
    friendId: 'mongmangi',
    slot: 'sleep',
    variantKey: 'sleepy_curled',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'mongmangi_curious_tilt',
    friendId: 'mongmangi',
    slot: 'react',
    variantKey: 'curious_tilt',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  // dotolryeong (3)
  {
    spriteId: 'dotolryeong_idle',
    friendId: 'dotolryeong',
    slot: 'idle',
    variantKey: 'idle',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'dotolryeong_happy_react',
    friendId: 'dotolryeong',
    slot: 'happy',
    variantKey: 'happy_react',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'dotolryeong_cozy_blink',
    friendId: 'dotolryeong',
    slot: 'blink',
    variantKey: 'cozy_blink',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  // poksom (3)
  {
    spriteId: 'poksom_idle',
    friendId: 'poksom',
    slot: 'idle',
    variantKey: 'idle',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'poksom_happy_react',
    friendId: 'poksom',
    slot: 'happy',
    variantKey: 'happy_react',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'poksom_cozy_blink',
    friendId: 'poksom',
    slot: 'blink',
    variantKey: 'cozy_blink',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  // jolgu (3)
  {
    spriteId: 'jolgu_idle',
    friendId: 'jolgu',
    slot: 'idle',
    variantKey: 'idle',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'jolgu_happy_react',
    friendId: 'jolgu',
    slot: 'happy',
    variantKey: 'happy_react',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'jolgu_cozy_sleep',
    friendId: 'jolgu',
    slot: 'sleep',
    variantKey: 'cozy_sleep',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  // ppogwin (3)
  {
    spriteId: 'ppogwin_idle',
    friendId: 'ppogwin',
    slot: 'idle',
    variantKey: 'idle',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'ppogwin_happy_react',
    friendId: 'ppogwin',
    slot: 'happy',
    variantKey: 'happy_react',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
  {
    spriteId: 'ppogwin_cozy_blink',
    friendId: 'ppogwin',
    slot: 'blink',
    variantKey: 'cozy_blink',
    canvasPx: 512,
    baselineYPx: 464,
    anchor: WAVE_A_ANCHOR,
    allowHorizontalFlip: false,
  },
] as const;

/** Normalizes legacy friend identifiers (e.g. 'mongmang') to Pod Bus canonical HanokFriendId. */
export function normalizeHanokFriendId(id: string): HanokFriendId {
  if (id === 'mongmang' || id === 'mongmangi') return 'mongmangi';
  if (id === 'dotolryeong') return 'dotolryeong';
  if (id === 'poksom') return 'poksom';
  if (id === 'jolgu') return 'jolgu';
  if (id === 'ppogwin') return 'ppogwin';
  return 'mongmangi';
}

/** Resolves the best Wave A sprite entry for a friend + pose slot, never permitting horizontal flip. */
export function resolveWaveASpriteSpec(
  friendId: HanokFriendId,
  slot: WaveAPoseSlot,
): WaveASpriteSlotSpec {
  const direct = WAVE_A_18_SPRITE_REGISTRY.find(
    (item) => item.friendId === friendId && item.slot === slot,
  );
  if (direct) return direct;

  // Semantic cross-slot pairing for 3-sprite companions (sleep <-> blink, react -> happy)
  const fallbackSlot: WaveAPoseSlot =
    slot === 'sleep' ? 'blink' : slot === 'blink' ? 'sleep' : slot === 'react' ? 'happy' : 'idle';
  const paired = WAVE_A_18_SPRITE_REGISTRY.find(
    (item) => item.friendId === friendId && item.slot === fallbackSlot,
  );
  if (paired) return paired;

  return (
    WAVE_A_18_SPRITE_REGISTRY.find((item) => item.friendId === friendId && item.slot === 'idle') ??
    WAVE_A_18_SPRITE_REGISTRY[0]!
  );
}

export interface PoseBaseTransform {
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotateDeg: number;
  readonly translateY: number;
}

export const WAVE_A_POSE_TRANSFORMS: Readonly<Record<WaveAPoseSlot, PoseBaseTransform>> = {
  idle: { scaleX: 1.0, scaleY: 1.0, rotateDeg: 0, translateY: 0 },
  happy: { scaleX: 1.036, scaleY: 0.968, rotateDeg: -1.8, translateY: -2.0 },
  sleep: { scaleX: 1.048, scaleY: 0.922, rotateDeg: -1.4, translateY: 5.5 },
  blink: { scaleX: 1.012, scaleY: 0.986, rotateDeg: 0.4, translateY: 0.8 },
  react: { scaleX: 0.982, scaleY: 1.032, rotateDeg: 2.2, translateY: -2.6 },
} as const;

export interface PoseFrameSample {
  readonly pose: WaveAPoseSlot;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotateDeg: number;
  readonly translateY: number;
  /** Vertical offset that keeps bottom baseline (y = 0.90625) pinned at 0px drift on center-pivot views */
  readonly pivotOffsetY: number;
  readonly anchor: { readonly x: 0.5; readonly y: 0.90625 };
  readonly baselineYPx: 464;
  readonly allowHorizontalFlip: false;
}

export interface BreathingSampleOptions {
  readonly spriteHeightPx?: number;
  readonly reduceMotion?: boolean;
  readonly earTiltDeg?: number;
}

/**
 * Computes exact vertical pivot compensation for center-origin transform matrices so the foot baseline
 * at `anchor.y = 0.90625` (464 / 512) stays anchored to the floor with 0px vertical drift.
 *
 * Derivation:
 * Center of sprite is at `0.5 * H`. Foot baseline is at `0.90625 * H`, offset `d = (0.90625 - 0.5) * H = 0.40625 * H`
 * below the center. Scaling around center moves the foot baseline to `0.5 * H + scaleY * d`, a shift of
 * `(scaleY - 1) * d`. Adding `pivotOffsetY = (1 - scaleY) * 0.40625 * H` restores the foot baseline to `0.90625 * H`.
 */
export function computeAnchoredPivotOffsetY(scaleY: number, spriteHeightPx: number): number {
  'worklet';
  if (!Number.isFinite(scaleY) || !Number.isFinite(spriteHeightPx) || spriteHeightPx <= 0) {
    return 0;
  }
  const footOffsetFromCenter = 0.90625 - 0.5; // 0.40625
  const raw = (1 - scaleY) * spriteHeightPx * footOffsetFromCenter;
  return Math.round(raw * 1000) / 1000;
}

/**
 * Clamps any directional ear/head tilt strictly within [-3.5deg, +3.5deg].
 * Art Lock: NEVER mirrors horizontally.
 */
export function clampEarTiltDeg(deg: number): number {
  'worklet';
  if (!Number.isFinite(deg)) return 0;
  if (deg > AUTONOMOUS_EAR_TILT_MAX_DEG) return AUTONOMOUS_EAR_TILT_MAX_DEG;
  if (deg < -AUTONOMOUS_EAR_TILT_MAX_DEG) return -AUTONOMOUS_EAR_TILT_MAX_DEG;
  return Math.round(deg * 100) / 100;
}

/**
 * Pure 60fps worklet-safe breathing squash-stretch curve anchored at `{ x: 0.5, y: 0.90625 }`.
 * Guarantees `scaleX > 0`, `scaleY > 0`, `allowHorizontalFlip: false`.
 */
export function sampleBreathingCurve(
  timeMs: number,
  pose: WaveAPoseSlot,
  options: BreathingSampleOptions = {},
): PoseFrameSample {
  'worklet';
  const safeTime = Number.isFinite(timeMs) && timeMs >= 0 ? timeMs : 0;
  const spriteHeightPx =
    typeof options.spriteHeightPx === 'number' && Number.isFinite(options.spriteHeightPx) && options.spriteHeightPx > 0
      ? options.spriteHeightPx
      : 160;
  const reduceMotion = Boolean(options.reduceMotion);
  const earTilt = reduceMotion ? 0 : clampEarTiltDeg(options.earTiltDeg ?? 0);

  if (reduceMotion) {
    return {
      pose,
      scaleX: 1,
      scaleY: 1,
      rotateDeg: 0,
      translateY: 0,
      pivotOffsetY: 0,
      anchor: WAVE_A_ANCHOR,
      baselineYPx: WAVE_A_BASELINE_Y_PX,
      allowHorizontalFlip: false,
    };
  }

  const base = WAVE_A_POSE_TRANSFORMS[pose];
  const cycleMs =
    pose === 'sleep'
      ? BREATH_CYCLE_SLEEP_MS
      : pose === 'happy'
        ? BREATH_CYCLE_HAPPY_MS
        : pose === 'react'
          ? BREATH_CYCLE_REACT_MS
          : BREATH_CYCLE_IDLE_MS;

  const phase = ((safeTime % cycleMs) / cycleMs) * Math.PI * 2;
  const breathWave = Math.sin(phase); // -1..+1

  const ampY = pose === 'sleep' ? 0.028 : pose === 'happy' ? 0.032 : pose === 'blink' ? 0.012 : 0.024;
  // Volume-preserving inverse horizontal breath: exhale widens slightly, inhale narrows slightly
  const ampX = ampY * 0.72;

  const rawScaleY = base.scaleY + breathWave * ampY;
  const rawScaleX = base.scaleX - breathWave * ampX;

  // Strictly positive scale bounds — NEVER flip or invert
  const scaleX = Math.max(0.75, Math.min(1.25, Math.round(rawScaleX * 10000) / 10000));
  const scaleY = Math.max(0.75, Math.min(1.25, Math.round(rawScaleY * 10000) / 10000));
  const rotateDeg = Math.round((base.rotateDeg + earTilt + Math.cos(phase) * 0.35) * 100) / 100;
  const translateY = Math.round(base.translateY * 100) / 100;
  const pivotOffsetY = computeAnchoredPivotOffsetY(scaleY, spriteHeightPx);

  return {
    pose,
    scaleX,
    scaleY,
    rotateDeg,
    translateY,
    pivotOffsetY,
    anchor: WAVE_A_ANCHOR,
    baselineYPx: WAVE_A_BASELINE_Y_PX,
    allowHorizontalFlip: false,
  };
}

export interface PoseTransitionState {
  readonly fromPose: WaveAPoseSlot;
  readonly toPose: WaveAPoseSlot;
  readonly startedAtMs: number;
  readonly durationMs: number;
}

export interface PoseTransitionSample {
  readonly fromPose: WaveAPoseSlot;
  readonly toPose: WaveAPoseSlot;
  readonly progress: number;
  readonly fromOpacity: number;
  readonly toOpacity: number;
  readonly combinedCoverage: number;
  readonly settled: boolean;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly rotateDeg: number;
  readonly translateY: number;
  readonly pivotOffsetY: number;
  readonly anchor: { readonly x: 0.5; readonly y: 0.90625 };
  readonly baselineYPx: 464;
  readonly allowHorizontalFlip: false;
}

/**
 * Starts a zero-flicker transition between two Wave A pose slots.
 */
export function createPoseTransition(
  fromPose: WaveAPoseSlot,
  toPose: WaveAPoseSlot,
  startedAtMs: number,
  options?: { readonly durationMs?: number; readonly reduceMotion?: boolean },
): PoseTransitionState {
  const safeStart = Number.isFinite(startedAtMs) ? startedAtMs : 0;
  if (fromPose === toPose || options?.reduceMotion) {
    return { fromPose, toPose, startedAtMs: safeStart, durationMs: 0 };
  }
  const defaultDuration =
    fromPose === 'blink' || toPose === 'blink' ? BLINK_POSE_TRANSITION_MS : DEFAULT_POSE_TRANSITION_MS;
  const durationMs =
    typeof options?.durationMs === 'number' && Number.isFinite(options.durationMs) && options.durationMs >= 0
      ? options.durationMs
      : defaultDuration;
  return { fromPose, toPose, startedAtMs: safeStart, durationMs };
}

/**
 * Samples a 60fps zero-flicker cross-fade between `fromPose` and `toPose`.
 *
 * Zero-flicker opacity law:
 * - While `0 < t < 1`, the incoming sprite fades in fast (`toOpacity = smoothstep(min(1, t / 0.72))`)
 *   while the outgoing sprite stays solid until incoming reaches ~1.0 (`fromOpacity = 1 - smoothstep(max(0, (t - 0.28) / 0.72))`),
 *   guaranteeing `fromOpacity + toOpacity >= 1.0` at every single frame (0% alpha dip / 0-frame flicker!).
 */
export function samplePoseTransition(
  transition: PoseTransitionState,
  nowMs: number,
  options: BreathingSampleOptions = {},
): PoseTransitionSample {
  'worklet';
  const safeNow = Number.isFinite(nowMs) ? nowMs : transition.startedAtMs;
  const reduceMotion = Boolean(options.reduceMotion);
  const elapsed = Math.max(0, safeNow - transition.startedAtMs);
  const rawProgress =
    reduceMotion || transition.durationMs <= 0 ? 1 : Math.min(1, elapsed / transition.durationMs);

  // Smoothstep cubic easing
  const eased = rawProgress * rawProgress * (3 - 2 * rawProgress);

  let toOpacity: number;
  let fromOpacity: number;
  if (transition.fromPose === transition.toPose || rawProgress >= 1) {
    toOpacity = 1;
    fromOpacity = 0;
  } else if (rawProgress <= 0) {
    toOpacity = 0;
    fromOpacity = 1;
  } else {
    const inNorm = Math.min(1, rawProgress / 0.72);
    const outNorm = Math.max(0, (rawProgress - 0.28) / 0.72);
    toOpacity = Math.round(inNorm * inNorm * (3 - 2 * inNorm) * 10000) / 10000;
    fromOpacity = Math.round((1 - outNorm * outNorm * (3 - 2 * outNorm)) * 10000) / 10000;
  }

  const fromFrame = sampleBreathingCurve(safeNow, transition.fromPose, options);
  const toFrame = sampleBreathingCurve(safeNow, transition.toPose, options);

  const scaleX = Math.max(
    0.75,
    Math.round((fromFrame.scaleX + (toFrame.scaleX - fromFrame.scaleX) * eased) * 10000) / 10000,
  );
  const scaleY = Math.max(
    0.75,
    Math.round((fromFrame.scaleY + (toFrame.scaleY - fromFrame.scaleY) * eased) * 10000) / 10000,
  );
  const rotateDeg =
    Math.round((fromFrame.rotateDeg + (toFrame.rotateDeg - fromFrame.rotateDeg) * eased) * 100) / 100;
  const translateY =
    Math.round((fromFrame.translateY + (toFrame.translateY - fromFrame.translateY) * eased) * 100) / 100;
  const spriteHeightPx =
    typeof options.spriteHeightPx === 'number' && Number.isFinite(options.spriteHeightPx) && options.spriteHeightPx > 0
      ? options.spriteHeightPx
      : 160;
  const pivotOffsetY = reduceMotion ? 0 : computeAnchoredPivotOffsetY(scaleY, spriteHeightPx);

  return {
    fromPose: transition.fromPose,
    toPose: transition.toPose,
    progress: Math.round(rawProgress * 10000) / 10000,
    fromOpacity,
    toOpacity,
    combinedCoverage: Math.round((fromOpacity + toOpacity) * 10000) / 10000,
    settled: rawProgress >= 1,
    scaleX,
    scaleY,
    rotateDeg,
    translateY,
    pivotOffsetY,
    anchor: WAVE_A_ANCHOR,
    baselineYPx: WAVE_A_BASELINE_Y_PX,
    allowHorizontalFlip: false,
  };
}

// --- Autonomous Blink / Ear-Tilt / 18s Nap State Machine ---

export interface AutonomousMotionState {
  readonly friendId: HanokFriendId;
  readonly pose: WaveAPoseSlot;
  readonly transition: PoseTransitionState;
  readonly isNapping: boolean;
  readonly wokeFromNap: boolean;
  readonly lastInteractionMs: number;
  readonly nextBlinkAtMs: number;
  readonly blinkEndsAtMs: number | null;
  readonly blinkCount: number;
  readonly earTiltDeg: number;
  readonly nextEarTiltAtMs: number;
  readonly earTiltStep: number;
  readonly poseHoldUntilMs: number | null;
  readonly allowHorizontalFlip: false;
}

export type AutonomousMotionEvent =
  | { readonly type: 'tick'; readonly nowMs: number; readonly reduceMotion?: boolean }
  | {
      readonly type: 'interact';
      readonly nowMs: number;
      readonly kind: 'pet' | 'tap' | 'snack' | 'chime' | 'voice';
      readonly directionHint?: -1 | 0 | 1;
      readonly reduceMotion?: boolean;
    }
  | {
      readonly type: 'set_pose';
      readonly nowMs: number;
      readonly pose: WaveAPoseSlot;
      readonly holdMs?: number;
      readonly reduceMotion?: boolean;
    };

/** Deterministic blink cadence in [3400ms, 5600ms] so tests and UI stay lively without Math.random() flakiness. */
export function computeNextBlinkDelayMs(blinkCount: number): number {
  const safeCount = Number.isFinite(blinkCount) ? Math.abs(Math.floor(blinkCount)) : 0;
  const span = AUTONOMOUS_BLINK_MAX_MS - AUTONOMOUS_BLINK_MIN_MS;
  const phase = ((safeCount * 41 + 17) % 100) / 99;
  return Math.round(AUTONOMOUS_BLINK_MIN_MS + phase * span);
}

/** Deterministic curious ear-tilt angle in [-3.5deg, +3.5deg] (0-flip). */
export function computeAutonomousEarTiltDeg(step: number): number {
  const pattern = [0, 2.4, -2.1, 0, -3.1, 1.8, 0, 3.2, -1.5] as const;
  const idx = Math.abs(Math.floor(step)) % pattern.length;
  return clampEarTiltDeg(pattern[idx]!);
}

export function createInitialAutonomousMotionState(
  friendId: HanokFriendId = 'mongmangi',
  nowMs = 0,
): AutonomousMotionState {
  const safeNow = Number.isFinite(nowMs) ? nowMs : 0;
  return {
    friendId,
    pose: 'idle',
    transition: createPoseTransition('idle', 'idle', safeNow),
    isNapping: false,
    wokeFromNap: false,
    lastInteractionMs: safeNow,
    nextBlinkAtMs: safeNow + computeNextBlinkDelayMs(0),
    blinkEndsAtMs: null,
    blinkCount: 0,
    earTiltDeg: 0,
    nextEarTiltAtMs: safeNow + AUTONOMOUS_EAR_TILT_INTERVAL_MS,
    earTiltStep: 0,
    poseHoldUntilMs: null,
    allowHorizontalFlip: false,
  };
}

/**
 * Pure step function for autonomous blinking, curious ear-tilt, and 18-second idle nap state machine.
 */
export function stepAutonomousMotion(
  state: AutonomousMotionState,
  event: AutonomousMotionEvent,
): AutonomousMotionState {
  const nowMs = Number.isFinite(event.nowMs) ? event.nowMs : state.lastInteractionMs;
  const reduceMotion = Boolean(event.reduceMotion);

  if (event.type === 'set_pose') {
    const nextTransition = createPoseTransition(state.pose, event.pose, nowMs, { reduceMotion });
    const holdUntil =
      typeof event.holdMs === 'number' && Number.isFinite(event.holdMs) && event.holdMs > 0
        ? nowMs + event.holdMs
        : null;
    return {
      ...state,
      pose: event.pose,
      transition: nextTransition,
      isNapping: event.pose === 'sleep',
      wokeFromNap: state.isNapping && event.pose !== 'sleep',
      lastInteractionMs: event.pose === 'sleep' ? state.lastInteractionMs : nowMs,
      blinkEndsAtMs: event.pose === 'blink' ? nowMs + AUTONOMOUS_BLINK_DURATION_MS : null,
      poseHoldUntilMs: holdUntil,
      allowHorizontalFlip: false,
    };
  }

  if (event.type === 'interact') {
    const wokeFromNap = state.isNapping;
    const nextPose: WaveAPoseSlot = wokeFromNap
      ? 'react'
      : event.kind === 'pet' || event.kind === 'snack'
        ? 'happy'
        : 'react';
    const holdMs = wokeFromNap ? 900 : event.kind === 'pet' ? 1400 : event.kind === 'snack' ? 1600 : 850;
    const hint = event.directionHint ?? 0;
    const earTiltDeg = reduceMotion
      ? 0
      : hint !== 0
        ? clampEarTiltDeg(hint * 2.8)
        : clampEarTiltDeg(wokeFromNap ? 2.6 : state.earTiltDeg);

    return {
      ...state,
      pose: nextPose,
      transition: createPoseTransition(state.pose, nextPose, nowMs, { reduceMotion }),
      isNapping: false,
      wokeFromNap,
      lastInteractionMs: nowMs,
      blinkEndsAtMs: null,
      nextBlinkAtMs: nowMs + computeNextBlinkDelayMs(state.blinkCount + 1),
      earTiltDeg,
      nextEarTiltAtMs: nowMs + AUTONOMOUS_EAR_TILT_INTERVAL_MS,
      poseHoldUntilMs: nowMs + holdMs,
      allowHorizontalFlip: false,
    };
  }

  // event.type === 'tick'
  let pose = state.pose;
  let transition = state.transition;
  let isNapping = state.isNapping;
  let blinkEndsAtMs = state.blinkEndsAtMs;
  let nextBlinkAtMs = state.nextBlinkAtMs;
  let blinkCount = state.blinkCount;
  let earTiltDeg = state.earTiltDeg;
  let nextEarTiltAtMs = state.nextEarTiltAtMs;
  let earTiltStep = state.earTiltStep;
  let poseHoldUntilMs = state.poseHoldUntilMs;

  // 1. Release expired temporary pose hold (happy/react -> idle)
  if (poseHoldUntilMs !== null && nowMs >= poseHoldUntilMs) {
    poseHoldUntilMs = null;
    if (pose !== 'idle' && pose !== 'sleep') {
      transition = createPoseTransition(pose, 'idle', nowMs, { reduceMotion });
      pose = 'idle';
    }
  }

  // 2. End active blink cleanly back to idle
  if (blinkEndsAtMs !== null && nowMs >= blinkEndsAtMs) {
    blinkEndsAtMs = null;
    if (pose === 'blink') {
      transition = createPoseTransition('blink', 'idle', nowMs, {
        durationMs: BLINK_POSE_TRANSITION_MS,
        reduceMotion,
      });
      pose = 'idle';
    }
  }

  // 3. 18-second idle nap trigger
  const idleElapsedMs = nowMs - state.lastInteractionMs;
  if (!isNapping && poseHoldUntilMs === null && idleElapsedMs >= AUTONOMOUS_NAP_TIMEOUT_MS) {
    isNapping = true;
    blinkEndsAtMs = null;
    earTiltDeg = 0;
    transition = createPoseTransition(pose, 'sleep', nowMs, {
      durationMs: 280,
      reduceMotion,
    });
    pose = 'sleep';
  }

  // 4. Autonomous blink (only when awake & idle)
  if (!isNapping && pose === 'idle' && poseHoldUntilMs === null && nowMs >= nextBlinkAtMs) {
    blinkCount += 1;
    blinkEndsAtMs = nowMs + AUTONOMOUS_BLINK_DURATION_MS;
    nextBlinkAtMs = nowMs + computeNextBlinkDelayMs(blinkCount);
    transition = createPoseTransition('idle', 'blink', nowMs, {
      durationMs: BLINK_POSE_TRANSITION_MS,
      reduceMotion,
    });
    pose = 'blink';
  }

  // 5. Autonomous gentle ear-perk / head-tilt while awake
  if (!isNapping && !reduceMotion && poseHoldUntilMs === null && nowMs >= nextEarTiltAtMs) {
    earTiltStep += 1;
    earTiltDeg = computeAutonomousEarTiltDeg(earTiltStep);
    nextEarTiltAtMs = nowMs + AUTONOMOUS_EAR_TILT_INTERVAL_MS;
  } else if (reduceMotion) {
    earTiltDeg = 0;
  }

  return {
    ...state,
    pose,
    transition,
    isNapping,
    wokeFromNap: false,
    blinkEndsAtMs,
    nextBlinkAtMs,
    blinkCount,
    earTiltDeg,
    nextEarTiltAtMs,
    earTiltStep,
    poseHoldUntilMs,
    allowHorizontalFlip: false,
  };
}

// --- Reanimated Worklet-Safe Configuration Builder ---

export interface PoseReanimatedWorkletConfig {
  readonly targetFps: 60;
  readonly breathCycleMs: number;
  readonly transitionDurationMs: number;
  readonly spring: {
    readonly damping: number;
    readonly stiffness: number;
    readonly mass: number;
    readonly overshootClamping: boolean;
  };
  readonly anchor: { readonly x: 0.5; readonly y: 0.90625 };
  readonly baselineYPx: 464;
  readonly allowHorizontalFlip: false;
  readonly reduceMotion: boolean;
}

/**
 * Produces a plain serializable Reanimated configuration object safe to capture inside UI-thread worklets.
 */
export function buildPoseReanimatedConfig(
  pose: WaveAPoseSlot,
  options?: { readonly reduceMotion?: boolean },
): PoseReanimatedWorkletConfig {
  const reduceMotion = Boolean(options?.reduceMotion);
  const breathCycleMs =
    pose === 'sleep'
      ? BREATH_CYCLE_SLEEP_MS
      : pose === 'happy'
        ? BREATH_CYCLE_HAPPY_MS
        : pose === 'react'
          ? BREATH_CYCLE_REACT_MS
          : BREATH_CYCLE_IDLE_MS;

  return {
    targetFps: MOTION_TARGET_FPS,
    breathCycleMs,
    transitionDurationMs: reduceMotion
      ? 0
      : pose === 'blink'
        ? BLINK_POSE_TRANSITION_MS
        : DEFAULT_POSE_TRANSITION_MS,
    spring: reduceMotion
      ? { damping: 28, stiffness: 280, mass: 1, overshootClamping: true }
      : { damping: 14, stiffness: 180, mass: 0.95, overshootClamping: false },
    anchor: WAVE_A_ANCHOR,
    baselineYPx: WAVE_A_BASELINE_Y_PX,
    allowHorizontalFlip: false,
    reduceMotion,
  };
}
