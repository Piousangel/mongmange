// M-S3 Motion Pod — Attic 18 Memory Seals Wax-Stamp Pressing Physics Spring + Reduce Motion Fallback
// - Models tactile wax-seal press (`pressScale`), elastic rebound (`bounceOvershoot`),
//   vermilion ink/wax bloom (`inkBloomRadius`), and clean settle time (`settleMs`).
// - Provides Reanimated spring/timing configs + pure 60fps worklet-safe frame evaluator.
// - Art Lock: `allowHorizontalFlip: false` across all 18 attic memory seals.

import { HANOK_MOTION_TOKENS } from './poseInterpolator';

export const ATTIC_MEMORY_SEAL_COUNT = 18 as const;

export type WaxStampPhase = 'idle' | 'pressing' | 'impact' | 'rebound' | 'settled';

export interface ReanimatedSpringParams {
  readonly damping: number;
  readonly stiffness: number;
  readonly mass: number;
  readonly overshootClamping: boolean;
  readonly restDisplacementThreshold: number;
  readonly restSpeedThreshold: number;
}

export interface WaxStampSpringConfig {
  readonly pressScale: number;
  readonly bounceOvershoot: number;
  readonly inkBloomRadius: number;
  readonly settleMs: number;
  readonly pressDurationMs: number;
  readonly impactAtMs: number;
  readonly reanimatedSpring: ReanimatedSpringParams;
  readonly reduceMotion: boolean;
  readonly useTimingFallback: boolean;
  readonly waxColorHex: string;
  readonly waxRimHighlightHex: string;
  readonly allowHorizontalFlip: false;
}

export interface AtticSealSlotPreset {
  readonly slot: number; // 1..18
  readonly restingRotationDeg: number;
  readonly inkBloomRadiusPx: number;
  readonly waxColorHex: string;
  readonly allowHorizontalFlip: false;
}

export const WAX_STAMP_DEFAULT_SPRING: WaxStampSpringConfig = {
  pressScale: 0.86,
  bounceOvershoot: 1.07,
  inkBloomRadius: 44,
  settleMs: 520,
  pressDurationMs: 110,
  impactAtMs: 110,
  reanimatedSpring: {
    damping: 13,
    stiffness: 240,
    mass: 1.15,
    overshootClamping: false,
    restDisplacementThreshold: 0.001,
    restSpeedThreshold: 0.001,
  },
  reduceMotion: false,
  useTimingFallback: false,
  waxColorHex: HANOK_MOTION_TOKENS.persimmonWarm,
  waxRimHighlightHex: HANOK_MOTION_TOKENS.lanternGold,
  allowHorizontalFlip: false,
} as const;

export const WAX_STAMP_REDUCE_MOTION_CONFIG: WaxStampSpringConfig = {
  pressScale: 0.96,
  bounceOvershoot: 1.0,
  inkBloomRadius: 28,
  settleMs: 180,
  pressDurationMs: 60,
  impactAtMs: 60,
  reanimatedSpring: {
    damping: 32,
    stiffness: 320,
    mass: 1.0,
    overshootClamping: true,
    restDisplacementThreshold: 0.002,
    restSpeedThreshold: 0.002,
  },
  reduceMotion: true,
  useTimingFallback: true,
  waxColorHex: HANOK_MOTION_TOKENS.persimmonWarm,
  waxRimHighlightHex: HANOK_MOTION_TOKENS.lanternGold,
  allowHorizontalFlip: false,
} as const;

/**
 * 18 Attic Memory Seal physical stamp presets (slot #1 ~ #18).
 * Subtle organic hand-stamped tilt within [-4.2deg, +4.2deg] and strict `allowHorizontalFlip: false`.
 */
export const ATTIC_18_SEAL_PRESETS: readonly AtticSealSlotPreset[] = Array.from(
  { length: ATTIC_MEMORY_SEAL_COUNT },
  (_, index) => {
    const slot = index + 1;
    const rawTilt = (((slot * 37 + 11) % 17) - 8) * 0.52;
    const restingRotationDeg = Math.round(rawTilt * 100) / 100;
    const inkBloomRadiusPx = 40 + (slot % 5) * 2; // 40..48px
    return {
      slot,
      restingRotationDeg,
      inkBloomRadiusPx,
      waxColorHex: slot % 6 === 0 ? '#B8543B' : HANOK_MOTION_TOKENS.persimmonWarm,
      allowHorizontalFlip: false as const,
    };
  },
);

export function getAtticSealSlotPreset(slot: number): AtticSealSlotPreset {
  const clamped = Number.isFinite(slot)
    ? Math.max(1, Math.min(ATTIC_MEMORY_SEAL_COUNT, Math.round(slot)))
    : 1;
  return ATTIC_18_SEAL_PRESETS[clamped - 1]!;
}

export interface WaxStampConfigOptions {
  readonly reduceMotion?: boolean;
  readonly sealSlot?: number;
}

/**
 * Returns the Reanimated spring configuration + physical targets for pressing a wax memory seal.
 */
export function getWaxStampSpringConfig(options: WaxStampConfigOptions = {}): WaxStampSpringConfig {
  const reduceMotion = Boolean(options.reduceMotion);
  const base = reduceMotion ? WAX_STAMP_REDUCE_MOTION_CONFIG : WAX_STAMP_DEFAULT_SPRING;
  if (typeof options.sealSlot !== 'number' || !Number.isFinite(options.sealSlot)) {
    return base;
  }
  const preset = getAtticSealSlotPreset(options.sealSlot);
  return {
    ...base,
    inkBloomRadius: reduceMotion ? Math.round(preset.inkBloomRadiusPx * 0.65) : preset.inkBloomRadiusPx,
    waxColorHex: preset.waxColorHex,
    allowHorizontalFlip: false,
  };
}

export interface WaxStampFrameSample {
  readonly phase: WaxStampPhase;
  readonly elapsedMs: number;
  readonly scale: number;
  readonly inkBloomRadius: number;
  readonly inkBloomOpacity: number;
  readonly waxGlossOpacity: number;
  readonly elevationShadowScale: number;
  readonly rotationDeg: number;
  readonly settled: boolean;
  readonly allowHorizontalFlip: false;
}

/**
 * Pure 60fps worklet-safe evaluator for the wax stamp press, impact bloom, damped spring rebound, and settle.
 * - Normal mode: dips cleanly to `pressScale` (0.86), rebounds with elastic overshoot (`bounceOvershoot` ~1.07),
 *   expands wax ink bloom to `inkBloomRadius`, and settles cleanly to `1.0` at `settleMs`.
 * - Reduce Motion mode: gentle press (`0.96`) -> direct monotonic settle to `1.0` with ZERO overshoot (`scale <= 1.0`).
 */
export function evaluateWaxStampFrame(
  elapsedMs: number,
  options: WaxStampConfigOptions = {},
): WaxStampFrameSample {
  'worklet';
  const cfg = getWaxStampSpringConfig(options);
  const preset =
    typeof options.sealSlot === 'number' && Number.isFinite(options.sealSlot)
      ? getAtticSealSlotPreset(options.sealSlot)
      : ATTIC_18_SEAL_PRESETS[0]!;
  const restingRotation = cfg.reduceMotion ? 0 : preset.restingRotationDeg;

  if (!Number.isFinite(elapsedMs) || elapsedMs <= 0) {
    return {
      phase: 'idle',
      elapsedMs: 0,
      scale: 1,
      inkBloomRadius: 0,
      inkBloomOpacity: 0,
      waxGlossOpacity: 0,
      elevationShadowScale: 1,
      rotationDeg: 0,
      settled: false,
      allowHorizontalFlip: false,
    };
  }

  if (elapsedMs >= cfg.settleMs) {
    return {
      phase: 'settled',
      elapsedMs: cfg.settleMs,
      scale: 1,
      inkBloomRadius: cfg.inkBloomRadius,
      inkBloomOpacity: 0.24,
      waxGlossOpacity: 0.42,
      elevationShadowScale: 0.92,
      rotationDeg: restingRotation,
      settled: true,
      allowHorizontalFlip: false,
    };
  }

  // Stage 1: Pressing down onto warm hanji paper (0 -> pressDurationMs)
  if (elapsedMs < cfg.pressDurationMs) {
    const t = elapsedMs / cfg.pressDurationMs;
    const easeInOut = t * t * (3 - 2 * t);
    const scale = 1 - (1 - cfg.pressScale) * easeInOut;
    const shadowScale = 1 - 0.18 * easeInOut;
    return {
      phase: 'pressing',
      elapsedMs,
      scale: Math.round(scale * 10000) / 10000,
      inkBloomRadius: 0,
      inkBloomOpacity: 0,
      waxGlossOpacity: Math.round(easeInOut * 0.2 * 1000) / 1000,
      elevationShadowScale: Math.round(shadowScale * 1000) / 1000,
      rotationDeg: Math.round(restingRotation * easeInOut * 100) / 100,
      settled: false,
      allowHorizontalFlip: false,
    };
  }

  // Stage 2: Impact + Ink Bloom + Spring Rebound (pressDurationMs -> settleMs)
  const postMs = elapsedMs - cfg.pressDurationMs;
  const postSpan = Math.max(1, cfg.settleMs - cfg.pressDurationMs);
  const u = Math.min(1, postMs / postSpan); // 0..1

  // Monotonic ease-out cubic for wax/ink radial bloom
  const bloomEase = 1 - Math.pow(1 - u, 3);
  const inkBloomRadius = Math.round(cfg.inkBloomRadius * bloomEase * 100) / 100;
  // Crisp pulse on impact that softens into an organic hanji ink halo
  const inkBloomOpacity = Math.round((0.68 - 0.44 * bloomEase) * 1000) / 1000;
  const waxGlossOpacity = Math.round((0.2 + 0.22 * bloomEase) * 1000) / 1000;

  let scale: number;
  if (cfg.reduceMotion) {
    // Strictly monotonic ease-out to 1.0 (ZERO overshoot!)
    const easeOut = 1 - Math.pow(1 - u, 2);
    scale = cfg.pressScale + (1 - cfg.pressScale) * easeOut;
  } else {
    // Underdamped spring curve matching pressScale -> peak bounceOvershoot -> settle to 1.0
    const decay = Math.exp(-4.4 * u);
    const omega = Math.PI * 1.95;
    const dip = 1 - cfg.pressScale; // 0.14
    const overshootBoost = (cfg.bounceOvershoot - 1) * 1.48;
    const rawOffset =
      -dip * decay * Math.cos(omega * u) + overshootBoost * Math.exp(-3.1 * u) * Math.sin(Math.PI * u);
    scale = 1 + rawOffset * (1 - Math.pow(u, 4));
  }

  const phase: WaxStampPhase = u < 0.12 ? 'impact' : 'rebound';
  const elevationShadowScale = 0.82 + 0.1 * bloomEase;

  return {
    phase,
    elapsedMs,
    scale: Math.max(0.7, Math.round(scale * 10000) / 10000),
    inkBloomRadius,
    inkBloomOpacity,
    waxGlossOpacity,
    elevationShadowScale: Math.round(elevationShadowScale * 1000) / 1000,
    rotationDeg: restingRotation,
    settled: false,
    allowHorizontalFlip: false,
  };
}

export interface WaxStampReanimatedSequence {
  readonly pressTiming: { readonly toValue: number; readonly duration: number };
  readonly reboundSpring: { readonly toValue: number; readonly config: ReanimatedSpringParams };
  readonly bloomTiming: { readonly toValue: number; readonly duration: number; readonly delay: number };
  readonly reduceMotion: boolean;
  readonly allowHorizontalFlip: false;
}

/**
 * Builds serializable keyframe descriptors ready for `withSequence` / `withSpring` / `withTiming`.
 */
export function buildWaxStampReanimatedSequence(
  options: WaxStampConfigOptions = {},
): WaxStampReanimatedSequence {
  const cfg = getWaxStampSpringConfig(options);
  return {
    pressTiming: {
      toValue: cfg.pressScale,
      duration: cfg.pressDurationMs,
    },
    reboundSpring: {
      toValue: 1,
      config: cfg.reanimatedSpring,
    },
    bloomTiming: {
      toValue: cfg.inkBloomRadius,
      duration: cfg.settleMs - cfg.pressDurationMs,
      delay: cfg.pressDurationMs,
    },
    reduceMotion: cfg.reduceMotion,
    allowHorizontalFlip: false,
  };
}
