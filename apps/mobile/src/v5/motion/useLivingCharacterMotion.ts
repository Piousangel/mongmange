// v5.0 Deepcraft Axis 1 — Autonomous 60fps Living Character Motion Engine
// Features:
// 1. 60fps breathing squash-stretch (inhale scaleY 1.032 / scaleX 0.978, exhale scaleY 0.985 / scaleX 1.016) with bottom-pivot grounding.
// 2. Multi-pose state machine (`idle | blink | happy | eat | nap | walk`) with micro blink squish + soft wink glow + ear-perk/head-tilt (±3.5deg).
// 3. Autonomous safe-floor hops within [-34dp..+34dp] every 6–11s (parabolic -14dp arc) + real-time inverse ground shadow scaling (zero horizontal flip!).
// 4. 18s idle nap mode (curl scaleY 0.92, scaleX 1.05, translateY +6dp, slow 4.2s deep breath, floating hanji sleep-breath mark) + 1-tap ear-perk wake!
// 5. Coordinate-aware jelly tap squash (scaleX 1.12, scaleY 0.88 -> spring restore), velocity-coupled brush rhythm, and rhythmic eat munch bounce.
// Bridgeless Worklet Guard: EVERY useSafeAnimatedStyle callback starts with `'worklet';` and uses pure inline math only.
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ViewStyle } from 'react-native';
import {
  safeCancelAnimation,
  safeWithRepeat,
  safeWithSpring,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import type { CharacterPoseId } from './characterPoseSlots';
import {
  safeEasingInOutSine,
  safeEasingInQuad,
  safeEasingOutCubic,
  safeEasingOutQuad,
  safeWithDelay,
  safeWithSequence,
  safeWithTimingEased,
} from './reanimatedExtras';

// --- Locked Living Motion Physics Constants ---
export const BREATH_INHALE_SCALE_Y = 1.032 as const;
export const BREATH_INHALE_SCALE_X = 0.978 as const;
export const BREATH_EXHALE_SCALE_Y = 0.985 as const;
export const BREATH_EXHALE_SCALE_X = 1.016 as const;
export const BREATH_CYCLE_MS = 2800 as const;

export const NAP_IDLE_TIMEOUT_MS = 18_000 as const;
export const NAP_BREATH_CYCLE_MS = 4200 as const;
export const NAP_POSE_SCALE_Y = 0.92 as const;
export const NAP_POSE_SCALE_X = 1.05 as const;
export const NAP_POSE_TRANSLATE_Y = 6 as const;

export const HOP_BOUNDS_MIN_X = -34 as const;
export const HOP_BOUNDS_MAX_X = 34 as const;
export const HOP_MIN_INTERVAL_MS = 6000 as const;
export const HOP_MAX_INTERVAL_MS = 11000 as const;
export const HOP_PEAK_HEIGHT_DP = -14 as const;

export const EAR_TILT_MAX_DEG = 3.5 as const;

export const TAP_SQUASH_SCALE_X = 1.12 as const;
export const TAP_SQUASH_SCALE_Y = 0.88 as const;

export const BLINK_MIN_INTERVAL_MS = 3400 as const;
export const BLINK_MAX_INTERVAL_MS = 5600 as const;
export const BLINK_DURATION_MS = 170 as const;

// --- Deterministic Pure Helpers (100% unit-testable) ---

export function clampHopTargetX(x: number): number {
  if (!Number.isFinite(x)) return 0;
  return Math.max(HOP_BOUNDS_MIN_X, Math.min(HOP_BOUNDS_MAX_X, Math.round(x * 10) / 10));
}

export function computeNextHopIntervalMs(stepIndex: number): number {
  const span = HOP_MAX_INTERVAL_MS - HOP_MIN_INTERVAL_MS;
  const phase = ((Math.abs(stepIndex) * 37 + 19) % 100) / 99;
  return Math.round(HOP_MIN_INTERVAL_MS + phase * span);
}

export function pickNextHopTargetX(currentX: number, stepIndex: number): number {
  const span = HOP_BOUNDS_MAX_X - HOP_BOUNDS_MIN_X;
  const rawPhase = ((Math.abs(stepIndex) * 53 + 29) % 97) / 96;
  let candidate = HOP_BOUNDS_MIN_X + rawPhase * span;
  // Ensure noticeable but gentle stroll step (>= 12dp away from current position)
  if (Math.abs(candidate - currentX) < 12) {
    candidate = currentX >= 0 ? currentX - 22 : currentX + 22;
  }
  return clampHopTargetX(candidate);
}

/**
 * Expresses left/right walking direction purely through gentle head/body tilt within [-3.5deg..+3.5deg].
 * Art Lock: NEVER uses negative horizontal mirroring.
 */
export function computeDirectionTiltDeg(deltaX: number): number {
  if (!Number.isFinite(deltaX) || Math.abs(deltaX) < 0.5) return 0;
  const normalized = Math.max(-1, Math.min(1, deltaX / 28));
  return Math.round(normalized * EAR_TILT_MAX_DEG * 100) / 100;
}

/**
 * Compensates center-origin React Native transforms so squash/stretch keeps character feet grounded on the floor.
 */
export function computeBottomPivotOffsetY(scaleY: number, spriteHeight: number): number {
  if (!Number.isFinite(scaleY) || !Number.isFinite(spriteHeight) || spriteHeight <= 0) return 0;
  return Math.round((((1 - scaleY) * spriteHeight) * 0.48) * 100) / 100;
}

export interface ContactShadowState {
  readonly scaleX: number;
  readonly scaleY: number;
  readonly opacity: number;
}

/**
 * Computes live ground contact shadow inversely proportional to parabolic jump height (`jumpOffsetY <= 0`).
 */
export function computeContactShadowTransform(
  jumpOffsetY: number,
  isNapping = false,
): ContactShadowState {
  const liftDp = Number.isFinite(jumpOffsetY) ? Math.max(0, -jumpOffsetY) : 0;
  const peak = Math.abs(HOP_PEAK_HEIGHT_DP);
  const ratio = Math.min(1, liftDp / peak);
  const napWidthBonus = isNapping ? 0.08 : 0;
  return {
    scaleX: Math.round((1 + napWidthBonus - ratio * 0.32) * 1000) / 1000,
    scaleY: Math.round((1 - ratio * 0.28) * 1000) / 1000,
    opacity: Math.round((1 - ratio * 0.56) * 1000) / 1000,
  };
}

export interface BrushRhythmParams {
  readonly speedPxPerSec: number;
  readonly intensity: number; // 0..1
  readonly scaleX: number;
  readonly scaleY: number;
  readonly tiltDeg: number;
  readonly foleyIntervalMs: number;
}

/**
 * Maps Gesture.Pan velocity (vx, vy) + drag offset to tactile brush squish, tilt, and rhythmic foley cadence.
 */
export function computeBrushRhythmParams(
  translationX: number,
  velocityX = 0,
  velocityY = 0,
): BrushRhythmParams {
  const vx = Number.isFinite(velocityX) ? velocityX : 0;
  const vy = Number.isFinite(velocityY) ? velocityY : 0;
  const tx = Number.isFinite(translationX) ? translationX : 0;
  const speedPxPerSec = Math.hypot(vx, vy);
  const speedIntensity = Math.min(1, speedPxPerSec / 900);
  const dragIntensity = Math.min(1, Math.abs(tx) / 120);
  const intensity = Math.max(speedIntensity, dragIntensity * 0.75);

  const squashMag = Math.min(0.095, 0.025 + intensity * 0.07);
  const tiltSource = Math.abs(vx) > 25 ? vx / 320 : tx / 40;
  const tiltDeg = Math.max(-EAR_TILT_MAX_DEG, Math.min(EAR_TILT_MAX_DEG, tiltSource * EAR_TILT_MAX_DEG));
  // Faster brushing tightens foley cadence from 520ms down to 280ms
  const foleyIntervalMs = Math.round(520 - intensity * 240);

  return {
    speedPxPerSec: Math.round(speedPxPerSec),
    intensity: Math.round(intensity * 1000) / 1000,
    scaleX: Math.round((1 + squashMag) * 1000) / 1000,
    scaleY: Math.round((1 - squashMag * 0.92) * 1000) / 1000,
    tiltDeg: Math.round(tiltDeg * 100) / 100,
    foleyIntervalMs,
  };
}

export interface UseLivingCharacterMotionOptions {
  readonly spriteHeight: number;
  readonly isEating?: boolean;
  readonly eatTriggerSeq?: number;
  readonly disabledAutonomous?: boolean;
  readonly napTimeoutMs?: number;
  readonly onNapStateChange?: (isNapping: boolean) => void;
}

export interface LivingCharacterMotionController {
  readonly pose: CharacterPoseId;
  readonly isNapping: boolean;
  readonly bodyAnimStyle: ViewStyle;
  readonly shadowAnimStyle: ViewStyle;
  readonly winkHighlightStyle: ViewStyle;
  readonly napBubbleStyle: ViewStyle;
  readonly triggerTapSquish: (localX?: number, spriteWidth?: number) => { readonly wokeFromNap: boolean };
  readonly updateBrushDrag: (
    translationX: number,
    translationY: number,
    velocityX?: number,
    velocityY?: number,
  ) => BrushRhythmParams & { readonly wokeFromNap: boolean };
  readonly endBrushDrag: (wasLongBrush: boolean) => void;
  readonly triggerEatMunch: () => void;
  readonly triggerWakeUp: () => boolean;
  readonly resetIdleTimer: () => void;
}

export function useLivingCharacterMotion({
  spriteHeight,
  isEating = false,
  eatTriggerSeq = 0,
  disabledAutonomous = false,
  napTimeoutMs = NAP_IDLE_TIMEOUT_MS,
  onNapStateChange,
}: UseLivingCharacterMotionOptions): LivingCharacterMotionController {
  const [pose, setPose] = useState<CharacterPoseId>('idle');
  const [isNapping, setIsNapping] = useState(false);

  const isNappingRef = useRef(false);
  const isBrushingRef = useRef(false);
  const isEatingRef = useRef(isEating);
  const hopXRef = useRef(0);
  const hopStepRef = useRef(0);
  const blinkStepRef = useRef(0);
  const tiltSignRef = useRef(1);
  const napTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const poseResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onNapStateChangeRef = useRef(onNapStateChange);

  useEffect(() => {
    onNapStateChangeRef.current = onNapStateChange;
  }, [onNapStateChange]);

  useEffect(() => {
    isEatingRef.current = isEating;
  }, [isEating]);

  // --- Shared Values (60fps UI Thread) ---
  const spriteHeightSv = useSafeSharedValue(spriteHeight);
  const breathScaleY = useSafeSharedValue<number>(1);
  const breathScaleX = useSafeSharedValue<number>(1);

  const napScaleY = useSafeSharedValue<number>(1);
  const napScaleX = useSafeSharedValue<number>(1);
  const napTranslateY = useSafeSharedValue<number>(0);
  const napBreathPhase = useSafeSharedValue<number>(0);

  const hopX = useSafeSharedValue<number>(0);
  const hopY = useSafeSharedValue<number>(0);
  const tiltDeg = useSafeSharedValue<number>(0);

  const blinkScaleY = useSafeSharedValue<number>(1);
  const blinkScaleX = useSafeSharedValue<number>(1);
  const winkOpacity = useSafeSharedValue<number>(0);

  const tapScaleX = useSafeSharedValue<number>(1);
  const tapScaleY = useSafeSharedValue<number>(1);

  const eatBounceY = useSafeSharedValue<number>(0);
  const eatScaleX = useSafeSharedValue<number>(1);
  const eatScaleY = useSafeSharedValue<number>(1);

  useEffect(() => {
    spriteHeightSv.value = spriteHeight;
  }, [spriteHeight, spriteHeightSv]);

  const schedulePoseReturn = useCallback((durationMs: number) => {
    if (poseResetTimerRef.current) clearTimeout(poseResetTimerRef.current);
    poseResetTimerRef.current = setTimeout(() => {
      if (!isNappingRef.current) {
        setPose('idle');
      }
    }, durationMs);
  }, []);

  // --- Breathing Loop (Awake 2.8s vs Nap Deep 4.2s) ---
  useEffect(() => {
    const halfCycle = isNapping ? Math.round(NAP_BREATH_CYCLE_MS / 2) : Math.round(BREATH_CYCLE_MS / 2);
    const inhaleY = isNapping ? 1.028 : BREATH_INHALE_SCALE_Y;
    const inhaleX = isNapping ? 0.982 : BREATH_INHALE_SCALE_X;
    const exhaleY = isNapping ? 0.982 : BREATH_EXHALE_SCALE_Y;
    const exhaleX = isNapping ? 1.018 : BREATH_EXHALE_SCALE_X;

    breathScaleY.value = safeWithRepeat(
      safeWithSequence(
        safeWithTimingEased(inhaleY, { duration: halfCycle, easing: safeEasingInOutSine }),
        safeWithTimingEased(exhaleY, { duration: halfCycle, easing: safeEasingInOutSine }),
      ),
      -1,
      false,
    );
    breathScaleX.value = safeWithRepeat(
      safeWithSequence(
        safeWithTimingEased(inhaleX, { duration: halfCycle, easing: safeEasingInOutSine }),
        safeWithTimingEased(exhaleX, { duration: halfCycle, easing: safeEasingInOutSine }),
      ),
      -1,
      false,
    );

    if (isNapping) {
      napBreathPhase.value = 0;
      napBreathPhase.value = safeWithRepeat(
        safeWithTimingEased(1, { duration: 3400, easing: safeEasingInOutSine }),
        -1,
        false,
      );
    } else {
      safeCancelAnimation(napBreathPhase);
      napBreathPhase.value = 0;
    }

    return () => {
      safeCancelAnimation(breathScaleY);
      safeCancelAnimation(breathScaleX);
      safeCancelAnimation(napBreathPhase);
    };
  }, [breathScaleX, breathScaleY, isNapping, napBreathPhase]);

  // --- 18s Idle Nap Timer ---
  const enterNapMode = useCallback(() => {
    if (isNappingRef.current || isBrushingRef.current || isEatingRef.current) return;
    isNappingRef.current = true;
    setIsNapping(true);
    setPose('nap');
    onNapStateChangeRef.current?.(true);

    napScaleY.value = safeWithTimingEased(NAP_POSE_SCALE_Y, { duration: 920, easing: safeEasingInOutSine });
    napScaleX.value = safeWithTimingEased(NAP_POSE_SCALE_X, { duration: 920, easing: safeEasingInOutSine });
    napTranslateY.value = safeWithTimingEased(NAP_POSE_TRANSLATE_Y, {
      duration: 920,
      easing: safeEasingInOutSine,
    });
    tiltDeg.value = safeWithTimingEased(-1.8, { duration: 920, easing: safeEasingInOutSine });
    winkOpacity.value = safeWithTiming(0, { duration: 300 });
  }, [napScaleX, napScaleY, napTranslateY, tiltDeg, winkOpacity]);

  const resetIdleTimer = useCallback(() => {
    if (napTimerRef.current) clearTimeout(napTimerRef.current);
    if (disabledAutonomous) return;
    napTimerRef.current = setTimeout(() => {
      enterNapMode();
    }, napTimeoutMs);
  }, [disabledAutonomous, enterNapMode, napTimeoutMs]);

  useEffect(() => {
    resetIdleTimer();
    return () => {
      if (napTimerRef.current) clearTimeout(napTimerRef.current);
      if (poseResetTimerRef.current) clearTimeout(poseResetTimerRef.current);
    };
  }, [resetIdleTimer]);

  // --- Wake From Nap (Ear-Perk Spring!) ---
  const triggerWakeUp = useCallback((): boolean => {
    resetIdleTimer();
    if (!isNappingRef.current) return false;
    isNappingRef.current = false;
    setIsNapping(false);
    setPose('happy');
    onNapStateChangeRef.current?.(false);

    // Gentle upward ear-perk spring
    napScaleY.value = safeWithSequence(
      safeWithSpring(1.055, { damping: 10, stiffness: 280 }),
      safeWithSpring(1, { damping: 12, stiffness: 220 }),
    );
    napScaleX.value = safeWithSequence(
      safeWithSpring(0.96, { damping: 10, stiffness: 280 }),
      safeWithSpring(1, { damping: 12, stiffness: 220 }),
    );
    napTranslateY.value = safeWithSequence(
      safeWithSpring(-4, { damping: 11, stiffness: 260 }),
      safeWithSpring(0, { damping: 13, stiffness: 220 }),
    );
    tiltDeg.value = safeWithSequence(
      safeWithSpring(EAR_TILT_MAX_DEG, { damping: 10, stiffness: 250 }),
      safeWithSpring(-1.4, { damping: 11, stiffness: 220 }),
      safeWithSpring(0, { damping: 14, stiffness: 200 }),
    );
    schedulePoseReturn(680);
    return true;
  }, [napScaleX, napScaleY, napTranslateY, resetIdleTimer, schedulePoseReturn, tiltDeg]);

  // --- Autonomous Blink & Ear-Tilt Loop ---
  useEffect(() => {
    if (disabledAutonomous) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNextBlink = () => {
      if (!alive) return;
      blinkStepRef.current += 1;
      const span = BLINK_MAX_INTERVAL_MS - BLINK_MIN_INTERVAL_MS;
      const waitMs = BLINK_MIN_INTERVAL_MS + (((blinkStepRef.current * 43) % 100) / 99) * span;
      timer = setTimeout(() => {
        if (!alive) return;
        if (!isNappingRef.current && !isBrushingRef.current && !isEatingRef.current) {
          setPose('blink');
          blinkScaleY.value = safeWithSequence(
            safeWithTimingEased(0.974, { duration: 75, easing: safeEasingOutQuad }),
            safeWithTimingEased(1, { duration: 95, easing: safeEasingOutCubic }),
          );
          blinkScaleX.value = safeWithSequence(
            safeWithTimingEased(1.018, { duration: 75, easing: safeEasingOutQuad }),
            safeWithTimingEased(1, { duration: 95, easing: safeEasingOutCubic }),
          );
          winkOpacity.value = safeWithSequence(
            safeWithTiming(0.5, { duration: 70 }),
            safeWithTiming(0, { duration: 110 }),
          );
          // Every 2nd blink, pair with a subtle curious ear-perk / head-tilt (±3.5deg)
          if (blinkStepRef.current % 2 === 0) {
            tiltSignRef.current *= -1;
            const targetTilt = tiltSignRef.current * EAR_TILT_MAX_DEG;
            tiltDeg.value = safeWithSequence(
              safeWithTimingEased(targetTilt, { duration: 240, easing: safeEasingOutCubic }),
              safeWithDelay(360, safeWithSpring(0, { damping: 14, stiffness: 180 })),
            );
          }
          schedulePoseReturn(BLINK_DURATION_MS + 30);
        }
        scheduleNextBlink();
      }, waitMs);
    };

    scheduleNextBlink();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [blinkScaleX, blinkScaleY, disabledAutonomous, schedulePoseReturn, tiltDeg, winkOpacity]);

  // --- Autonomous Safe-Floor Hop / Stroll Loop ([-34dp..+34dp], every 6–11s, zero horizontal flip) ---
  useEffect(() => {
    if (disabledAutonomous) return;
    let alive = true;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const scheduleNextHop = () => {
      if (!alive) return;
      hopStepRef.current += 1;
      const waitMs = computeNextHopIntervalMs(hopStepRef.current);
      timer = setTimeout(() => {
        if (!alive) return;
        if (!isNappingRef.current && !isBrushingRef.current && !isEatingRef.current) {
          const nextX = pickNextHopTargetX(hopXRef.current, hopStepRef.current);
          const deltaX = nextX - hopXRef.current;
          hopXRef.current = nextX;
          const dirTilt = computeDirectionTiltDeg(deltaX);

          setPose('walk');
          // Parabolic jump arc (-14dp -> 0) + smooth horizontal stroll (strictly NO horizontal flip!)
          hopX.value = safeWithTimingEased(nextX, { duration: 480, easing: safeEasingInOutSine });
          hopY.value = safeWithSequence(
            safeWithTimingEased(HOP_PEAK_HEIGHT_DP, { duration: 230, easing: safeEasingOutQuad }),
            safeWithTimingEased(0, { duration: 250, easing: safeEasingInQuad }),
          );
          tiltDeg.value = safeWithSequence(
            safeWithTimingEased(dirTilt, { duration: 210, easing: safeEasingOutCubic }),
            safeWithDelay(180, safeWithSpring(0, { damping: 13, stiffness: 190 })),
          );
          // Soft landing squash cushion
          tapScaleX.value = safeWithSequence(
            safeWithTimingEased(0.97, { duration: 220, easing: safeEasingOutQuad }),
            safeWithDelay(240, safeWithSpring(1.045, { damping: 11, stiffness: 260 })),
            safeWithSpring(1, { damping: 13, stiffness: 210 }),
          );
          tapScaleY.value = safeWithSequence(
            safeWithTimingEased(1.03, { duration: 220, easing: safeEasingOutQuad }),
            safeWithDelay(240, safeWithSpring(0.955, { damping: 11, stiffness: 260 })),
            safeWithSpring(1, { damping: 13, stiffness: 210 }),
          );
          schedulePoseReturn(540);
        }
        scheduleNextHop();
      }, waitMs);
    };

    scheduleNextHop();
    return () => {
      alive = false;
      if (timer) clearTimeout(timer);
    };
  }, [disabledAutonomous, hopX, hopY, schedulePoseReturn, tapScaleX, tapScaleY, tiltDeg]);

  // --- Tap Coordinate Jelly Squash (scaleX 1.12, scaleY 0.88 -> spring restore) ---
  const triggerTapSquish = useCallback(
    (localX?: number, spriteWidth?: number): { readonly wokeFromNap: boolean } => {
      const wokeFromNap = triggerWakeUp();
      setPose('happy');

      const width = typeof spriteWidth === 'number' && spriteWidth > 0 ? spriteWidth : spriteHeight;
      const offsetRatio =
        typeof localX === 'number' && Number.isFinite(localX) && width > 0
          ? Math.max(-1, Math.min(1, (localX - width / 2) / (width / 2)))
          : 0;
      const tapTilt = offsetRatio * 3.2;

      tapScaleX.value = safeWithSequence(
        safeWithTimingEased(TAP_SQUASH_SCALE_X, { duration: 80, easing: safeEasingOutQuad }),
        safeWithSpring(1, { damping: 9, stiffness: 260, mass: 0.75 }),
      );
      tapScaleY.value = safeWithSequence(
        safeWithTimingEased(TAP_SQUASH_SCALE_Y, { duration: 80, easing: safeEasingOutQuad }),
        safeWithSpring(1, { damping: 9, stiffness: 260, mass: 0.75 }),
      );
      tiltDeg.value = safeWithSequence(
        safeWithTimingEased(tapTilt, { duration: 90, easing: safeEasingOutQuad }),
        safeWithSpring(0, { damping: 12, stiffness: 210 }),
      );
      winkOpacity.value = safeWithSequence(
        safeWithTiming(0.85, { duration: 90 }),
        safeWithDelay(260, safeWithTiming(0, { duration: 320 })),
      );

      schedulePoseReturn(620);
      return { wokeFromNap };
    },
    [schedulePoseReturn, spriteHeight, tapScaleX, tapScaleY, tiltDeg, triggerWakeUp, winkOpacity],
  );

  // --- Velocity-Coupled Brush Drag ---
  const updateBrushDrag = useCallback(
    (
      translationX: number,
      _translationY: number,
      velocityX?: number,
      velocityY?: number,
    ): BrushRhythmParams & { readonly wokeFromNap: boolean } => {
      const wokeFromNap = triggerWakeUp();
      isBrushingRef.current = true;
      setPose('happy');

      const rhythm = computeBrushRhythmParams(translationX, velocityX, velocityY);
      tapScaleX.value = safeWithTiming(rhythm.scaleX, { duration: 60 });
      tapScaleY.value = safeWithTiming(rhythm.scaleY, { duration: 60 });
      tiltDeg.value = safeWithTiming(rhythm.tiltDeg, { duration: 70 });
      winkOpacity.value = safeWithTiming(Math.min(0.85, 0.35 + rhythm.intensity * 0.5), {
        duration: 90,
      });

      return { ...rhythm, wokeFromNap };
    },
    [tapScaleX, tapScaleY, tiltDeg, triggerWakeUp, winkOpacity],
  );

  const endBrushDrag = useCallback(
    (wasLongBrush: boolean) => {
      isBrushingRef.current = false;
      resetIdleTimer();
      tapScaleX.value = safeWithSpring(1, { damping: 10, stiffness: 240, mass: 0.78 });
      tapScaleY.value = safeWithSpring(1, { damping: 10, stiffness: 240, mass: 0.78 });
      tiltDeg.value = safeWithSpring(0, { damping: 12, stiffness: 200 });
      winkOpacity.value = safeWithDelay(wasLongBrush ? 240 : 120, safeWithTiming(0, { duration: 280 }));
      schedulePoseReturn(wasLongBrush ? 540 : 320);
    },
    [resetIdleTimer, schedulePoseReturn, tapScaleX, tapScaleY, tiltDeg, winkOpacity],
  );

  // --- Rhythmic Honey Sirutteok Munch Bounce ("오물오물") ---
  const triggerEatMunch = useCallback(() => {
    triggerWakeUp();
    setPose('eat');

    eatScaleX.value = safeWithSequence(
      safeWithTimingEased(1.07, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(0.97, { duration: 120, easing: safeEasingInOutSine }),
      safeWithTimingEased(1.06, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(0.98, { duration: 120, easing: safeEasingInOutSine }),
      safeWithTimingEased(1.05, { duration: 120, easing: safeEasingOutQuad }),
      safeWithSpring(1, { damping: 11, stiffness: 220 }),
    );
    eatScaleY.value = safeWithSequence(
      safeWithTimingEased(0.93, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(1.03, { duration: 120, easing: safeEasingInOutSine }),
      safeWithTimingEased(0.94, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(1.02, { duration: 120, easing: safeEasingInOutSine }),
      safeWithTimingEased(0.95, { duration: 120, easing: safeEasingOutQuad }),
      safeWithSpring(1, { damping: 11, stiffness: 220 }),
    );
    eatBounceY.value = safeWithSequence(
      safeWithTimingEased(-4.5, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(0, { duration: 120, easing: safeEasingInQuad }),
      safeWithTimingEased(-3.5, { duration: 120, easing: safeEasingOutQuad }),
      safeWithTimingEased(0, { duration: 120, easing: safeEasingInQuad }),
      safeWithTimingEased(-2.5, { duration: 120, easing: safeEasingOutQuad }),
      safeWithSpring(0, { damping: 12, stiffness: 220 }),
    );
    winkOpacity.value = safeWithSequence(
      safeWithTiming(0.6, { duration: 120 }),
      safeWithDelay(460, safeWithTiming(0, { duration: 280 })),
    );
    schedulePoseReturn(780);
  }, [eatBounceY, eatScaleX, eatScaleY, schedulePoseReturn, triggerWakeUp, winkOpacity]);

  useEffect(() => {
    if (eatTriggerSeq > 0) {
      triggerEatMunch();
    }
  }, [eatTriggerSeq, triggerEatMunch]);

  // --- C1 Bridgeless Worklet Animated Styles (ALL with explicit 'worklet'; directive, ZERO scaleX < 0!) ---
  const bodyAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const rawScaleX =
      breathScaleX.value * napScaleX.value * blinkScaleX.value * tapScaleX.value * eatScaleX.value;
    const rawScaleY =
      breathScaleY.value * napScaleY.value * blinkScaleY.value * tapScaleY.value * eatScaleY.value;
    // Art Lock: strictly positive scaleX (never flipped horizontally!)
    const safeScaleX = rawScaleX > 0.72 ? rawScaleX : 0.72;
    const safeScaleY = rawScaleY > 0.72 ? rawScaleY : 0.72;
    const pivotCompY = (1 - safeScaleY) * spriteHeightSv.value * 0.48;
    const totalTranslateY = pivotCompY + hopY.value + napTranslateY.value + eatBounceY.value;

    return {
      transform: [
        { translateX: hopX.value },
        { translateY: totalTranslateY },
        { rotate: `${tiltDeg.value}deg` },
        { scaleX: safeScaleX },
        { scaleY: safeScaleY },
      ],
    };
  });

  const shadowAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const liftDp = hopY.value < 0 ? -hopY.value : 0;
    const ratio = liftDp / 14 > 1 ? 1 : liftDp / 14;
    const napBonus = napScaleX.value > 1.02 ? 0.08 : 0;
    const shadowScaleX = 1 + napBonus - ratio * 0.32;
    const shadowScaleY = 1 - ratio * 0.28;
    const shadowOpacity = 1 - ratio * 0.56;

    return {
      opacity: shadowOpacity > 0.25 ? shadowOpacity : 0.25,
      transform: [
        { translateX: hopX.value },
        { scaleX: shadowScaleX > 0.5 ? shadowScaleX : 0.5 },
        { scaleY: shadowScaleY > 0.5 ? shadowScaleY : 0.5 },
      ],
    };
  });

  const winkHighlightStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: winkOpacity.value,
    };
  });

  const napBubbleStyle = useSafeAnimatedStyle(() => {
    'worklet';
    const p = napBreathPhase.value;
    const fadeIn = p < 0.25 ? p / 0.25 : 1;
    const fadeOut = p > 0.7 ? (1 - p) / 0.3 : 1;
    const opacity = (fadeIn < fadeOut ? fadeIn : fadeOut) * 0.78;
    return {
      opacity: opacity > 0 ? opacity : 0,
      transform: [
        { translateX: hopX.value + p * 10 },
        { translateY: -p * 24 },
        { scale: 0.78 + p * 0.34 },
      ],
    };
  });

  return {
    pose,
    isNapping,
    bodyAnimStyle,
    shadowAnimStyle,
    winkHighlightStyle,
    napBubbleStyle,
    triggerTapSquish,
    updateBrushDrag,
    endBrushDrag,
    triggerEatMunch,
    triggerWakeUp,
    resetIdleTimer,
  };
}
