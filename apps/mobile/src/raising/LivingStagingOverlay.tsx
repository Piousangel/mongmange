// Phase 7 Living Staging UI Overlays — 5 Core Living Interactions using built-in RN Animated/Easing.
// - Zero new npm dependencies, zero raw UI text, 100% useNativeDriver: true, 100% reduceMotion & quietMode respectful,
//   and 100% Animated.stop() cleanup on unmount / K3 crisis halt.
// - Round 2 QA fixes: H-1/H-3/H-4 (background-only organic crossfade + glowHex + K3 0ms halt),
//   H-2 (memoized SealStampLivingOverlay spec + pulseKey guard), M-1 (mount unfold + per-card HanjiStaggerItem),
//   M-2 (separate ear 48ms / tail 88ms / 6-particle stagger / 4-corner bojagi stagger + departing lift + flicker-free aura).
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import {
  MIDS_COLORS,
  MIDS_DURATIONS,
  MIDS_PLUSH_FOUR_STAGE_IMPULSE,
  MIDS_RADIUS,
  formatMidsRgba,
  getMidsTheme,
  resolveMidsEasingFn,
  type MidsThemeMode,
} from '../design-system';
import {
  MAX_PET_PARTICLES,
  computeBojagiFoldPhysics,
  computeDiurnalLightAtmosphere,
  computeSealStampPhysics,
  resolveLivingSpringPreset,
  type BojagiFoldPhysics,
  type DiurnalLightAtmosphere,
  type InkGrindStrokePhysics,
  type PetPhysicsResponse,
  type SealStampPhysics,
} from './livingMotion';

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

function resolveEasingFn(name: 'cubicOut' | 'backOut' | 'sinInOut'): ((t: number) => number) | undefined {
  const id = name === 'backOut' ? 'sealPress' : name === 'sinInOut' ? 'breathInOut' : 'hanjiOut';
  return resolveMidsEasingFn(id, Easing);
}

// ---------------------------------------------------------------------------
// 1) Maru Pet Living Overlay: gaze glint, flicker-free squash-stretch warmth halo,
//    staggered ear (48ms) & brush-tail (88ms) recoil ink wisps, and <=6 staggered warmth particles.
// ---------------------------------------------------------------------------
export interface MaruPetLivingOverlayProps {
  readonly response: PetPhysicsResponse | null;
  readonly pulseKey: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly refreshmentPulseKey?: number;
  readonly themeMode?: MidsThemeMode;
}

export function MaruPetLivingOverlay({
  response,
  pulseKey,
  anchorX,
  anchorY,
  quiet = false,
  reduceMotion = false,
  refreshmentPulseKey = 0,
  themeMode = 'light',
}: MaruPetLivingOverlayProps) {
  const styles = LIVING_STYLES_BY_THEME[getMidsTheme(themeMode).mode];
  const squashProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const auraOpacityProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const earProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const tailProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const particleProgs = useRef<readonly (Animated.Value | null)[]>(
    Array.from({ length: MAX_PET_PARTICLES }, () => makeAnimVal(0)),
  );
  const warmthHaloProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const idleBreathProg = useRef<Animated.Value | null>(makeAnimVal(0));

  // Continuous gentle idle breath around Mongmangi before any touch (100% useNativeDriver: true, halts in quiet/reduceMotion)
  useEffect(() => {
    const ib = idleBreathProg.current;
    if (quiet || reduceMotion || !ib || typeof Animated?.loop !== 'function') {
      ib?.setValue(0.35);
      return () => undefined;
    }
    const easeInOut = resolveEasingFn('sinInOut');
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(ib, {
          toValue: 1,
          duration: MIDS_DURATIONS.inkTideHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(ib, {
          toValue: 0,
          duration: MIDS_DURATIONS.inkTideHalf,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [quiet, reduceMotion]);

  useEffect(() => {
    const sq = squashProg.current;
    const auraOp = auraOpacityProg.current;
    const ear = earProg.current;
    const tail = tailProg.current;
    const pVals = particleProgs.current;
    if (quiet || pulseKey <= 0 || !response || !sq || !auraOp || !ear || !tail || typeof Animated?.sequence !== 'function') {
      sq?.setValue(0);
      auraOp?.setValue(0);
      ear?.setValue(0);
      tail?.setValue(0);
      for (const pv of pVals) pv?.setValue(0);
      return () => undefined;
    }

    sq.setValue(0);
    auraOp.setValue(0);
    ear.setValue(0);
    tail.setValue(0);
    for (const pv of pVals) pv?.setValue(0);

    const preset = resolveLivingSpringPreset('petSquash', reduceMotion);
    if (reduceMotion || preset.isReducedMotionFallback) {
      const fadeAnim = Animated.sequence([
        Animated.timing(auraOp, {
          toValue: 1,
          duration: Math.round(preset.opacityDurationMs * 0.45),
          useNativeDriver: true,
        }),
        Animated.timing(auraOp, {
          toValue: 0,
          duration: Math.round(preset.opacityDurationMs * 0.55),
          useNativeDriver: true,
        }),
      ]);
      fadeAnim.start();
      return () => {
        fadeAnim.stop();
      };
    }

    const easeOut = resolveEasingFn('cubicOut');
    const earTailPreset = resolveLivingSpringPreset('earTailRecoil', false);
    const particleAnims: Animated.CompositeAnimation[] = [];
    response.particles.forEach((p, idx) => {
      const pv = pVals[idx];
      if (!pv) return;
      particleAnims.push(
        Animated.sequence([
          Animated.delay(p.delayMs),
          Animated.timing(pv, {
            toValue: 1,
            duration: p.durationMs,
            easing: easeOut,
            useNativeDriver: true,
          }),
        ]),
      );
    });

    const mainAnim = Animated.parallel([
      // Decoupled flicker-free warmth aura opacity curve (0 -> 1 -> 0, zero mid-squash dip!)
      Animated.sequence([
        Animated.timing(auraOp, {
          toValue: 1,
          duration: response.arc.anticipation.durationMs + Math.round(response.arc.impact.durationMs * 0.65),
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(auraOp, {
          toValue: 0,
          duration: response.arc.settle.durationMs + MIDS_DURATIONS.auraSettleTail,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      // MSDS v1.0 4-stage soft-plush impulse: Squash (-0.6) -> Anticipation (-0.3) -> Stretch/Pop (1) -> Jelly Settle (0)
      Animated.sequence([
        Animated.timing(sq, {
          toValue: -0.6,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(sq, {
          toValue: -0.3,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.spring(sq, {
          toValue: 1,
          tension: preset.tension,
          friction: preset.friction,
          useNativeDriver: true,
        }),
        Animated.timing(sq, {
          toValue: 0,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[3].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      // Ear recoil secondary motion (48ms lag)
      Animated.sequence([
        Animated.delay(response.earDelayMs),
        Animated.spring(ear, {
          toValue: 1,
          tension: earTailPreset.tension,
          friction: earTailPreset.friction,
          useNativeDriver: true,
        }),
        Animated.timing(ear, {
          toValue: 0,
          duration: MIDS_DURATIONS.earRecoilSettle,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      // Brush-tail recoil secondary motion (88ms lag — distinct trailing follow-through)
      Animated.sequence([
        Animated.delay(response.tailDelayMs),
        Animated.spring(tail, {
          toValue: 1,
          tension: earTailPreset.tension - 20,
          friction: earTailPreset.friction,
          useNativeDriver: true,
        }),
        Animated.timing(tail, {
          toValue: 0,
          duration: MIDS_DURATIONS.tailRecoilSettle,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      ...particleAnims,
    ]);
    mainAnim.start();
    return () => {
      mainAnim.stop();
    };
  }, [pulseKey, response, quiet, reduceMotion]);

  // Refreshment sharing warmth halo bounce on Maru stage
  useEffect(() => {
    const wh = warmthHaloProg.current;
    if (quiet || refreshmentPulseKey <= 0 || !wh || typeof Animated?.sequence !== 'function') {
      wh?.setValue(0);
      return () => undefined;
    }
    wh.setValue(0);
    const offerSpec = computeBojagiFoldPhysics('refreshment_offer', 1, reduceMotion);
    const anim = Animated.sequence([
      Animated.timing(wh, {
        toValue: 1,
        duration: offerSpec.isReducedMotionFallback
          ? Math.round(offerSpec.opacityDurationMs * 0.5)
          : MIDS_DURATIONS.refreshmentHaloRise,
        useNativeDriver: true,
      }),
      Animated.timing(wh, {
        toValue: 0,
        duration: offerSpec.isReducedMotionFallback
          ? Math.round(offerSpec.opacityDurationMs * 0.5)
          : MIDS_DURATIONS.refreshmentHaloFade,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [refreshmentPulseKey, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  // Art-Lock Scale Guard: scaleX & scaleY stay strictly positive within [0.85, 1.15] (zero horizontal flip)
  const rawScaleX = response ? response.scaleX : MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[2].scaleX;
  const rawScaleY = response ? response.scaleY : MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[2].scaleY;
  const activeScaleX = Math.max(
    MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMin,
    Math.min(MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMax, rawScaleX),
  );
  const activeScaleY = Math.max(
    MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMin,
    Math.min(MIDS_PLUSH_FOUR_STAGE_IMPULSE.scaleMax, rawScaleY),
  );
  const gazeOffsetX = response && !reduceMotion ? Math.round(response.gazeX * 10) : 0;
  const gazeOffsetY = response && !reduceMotion ? Math.round(response.gazeY * 6) : 0;
  const earDeg = response && !reduceMotion ? response.earRecoilDeg : 0;
  const tailDeg = response && !reduceMotion ? response.tailRecoilDeg : 0;

  const haloStyle =
    squashProg.current && auraOpacityProg.current && !reduceMotion
      ? {
          opacity: auraOpacityProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [0, response?.warmGlowOpacity ?? 0.34],
          }),
          transform: [
            { translateX: gazeOffsetX },
            { translateY: gazeOffsetY },
            {
              scaleX: squashProg.current.interpolate({
                inputRange: [-0.6, -0.3, 0, 1],
                outputRange: [
                  MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].scaleX,
                  MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].scaleX,
                  1,
                  activeScaleX,
                ],
              }),
            },
            {
              scaleY: squashProg.current.interpolate({
                inputRange: [-0.6, -0.3, 0, 1],
                outputRange: [
                  MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].scaleY,
                  MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].scaleY,
                  1,
                  activeScaleY,
                ],
              }),
            },
          ],
        }
      : auraOpacityProg.current
        ? {
            opacity: auraOpacityProg.current.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.26],
            }),
          }
        : { opacity: 0 };

  const earWispStyle =
    earProg.current && !reduceMotion
      ? {
          opacity: earProg.current.interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [0, 0.42, 0.2],
          }),
          transform: [
            {
              rotate: earProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${earDeg}deg`],
              }),
            },
          ],
        }
      : { opacity: 0 };

  const tailWispStyle =
    tailProg.current && !reduceMotion
      ? {
          opacity: tailProg.current.interpolate({
            inputRange: [0, 0.45, 1],
            outputRange: [0, 0.38, 0.14],
          }),
          transform: [
            {
              rotate: tailProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${tailDeg}deg`],
              }),
            },
          ],
        }
      : { opacity: 0 };

  const teaWarmthStyle =
    warmthHaloProg.current
      ? {
          opacity: warmthHaloProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [0, 0.34],
          }),
          transform: reduceMotion
            ? []
            : [
                {
                  scale: warmthHaloProg.current.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.88, 1.22],
                  }),
                },
              ],
        }
      : { opacity: 0 };

  const idleBreathStyle =
    !quiet && idleBreathProg.current
      ? reduceMotion
        ? { opacity: 0.12 }
        : {
            opacity: idleBreathProg.current.interpolate({
              inputRange: [0, 1],
              outputRange: [0.08, 0.2],
            }),
            transform: [
              {
                scale: idleBreathProg.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.96, 1.04],
                }),
              },
            ],
          }
      : { opacity: 0 };

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      testID="phase7-maru-pet-living-overlay"
    >
      {/* Continuous organic idle veranda breath halo (halted on quiet/K3) */}
      {!quiet && (
        <AnimView
          style={[
            styles.idleBreathHalo,
            { left: Math.round(anchorX - 66), top: Math.round(anchorY - 66) },
            idleBreathStyle,
          ]}
          testID="phase7-maru-idle-breath"
        />
      )}

      {/* Flicker-free squash-stretch & gaze-reactive hanji warmth aura */}
      <AnimView
        style={[
          styles.petWarmthAura,
          { left: Math.round(anchorX - 58), top: Math.round(anchorY - 58) },
          haloStyle,
        ]}
        testID="phase7-maru-pet-aura"
      />

      {/* Refreshment offering tea-aroma elastic warmth halo */}
      <AnimView
        style={[
          styles.teaWarmthHalo,
          { left: Math.round(anchorX - 72), top: Math.round(anchorY - 72) },
          teaWarmthStyle,
        ]}
        testID="phase7-maru-refreshment-halo"
      />

      {/* Secondary motion ear (48ms) & brush-tail (88ms) ink recoil wisps */}
      {!reduceMotion && !quiet && pulseKey > 0 && (
        <>
          <AnimView
            style={[
              styles.earRecoilWisp,
              { left: Math.round(anchorX - 42 + gazeOffsetX), top: Math.round(anchorY - 52) },
              earWispStyle,
            ]}
            testID="phase7-maru-ear-recoil"
          />
          <AnimView
            style={[
              styles.tailRecoilWisp,
              { left: Math.round(anchorX + 34 + gazeOffsetX), top: Math.round(anchorY + 14) },
              tailWispStyle,
            ]}
            testID="phase7-maru-tail-recoil"
          />
        </>
      )}

      {/* Up to 6 individually staggered deterministic warm hanji particles (omitted when reduceMotion or quiet) */}
      {!reduceMotion &&
        !quiet &&
        response &&
        response.particles.map((p, idx) => {
          const pv = particleProgs.current[idx];
          const pStyle = pv
            ? {
                opacity: pv.interpolate({
                  inputRange: [0, 0.25, 1],
                  outputRange: [0, p.initialOpacity, 0],
                }),
                transform: [
                  {
                    translateX: pv.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, p.dx],
                    }),
                  },
                  {
                    translateY: pv.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, p.dy],
                    }),
                  },
                  {
                    scale: pv.interpolate({
                      inputRange: [0, 0.5, 1],
                      outputRange: [0.6, 1.05, 0.5],
                    }),
                  },
                ],
              }
            : { opacity: 0 };

          return (
            <AnimView
              key={p.id}
              style={[
                styles.warmParticle,
                {
                  left: Math.round(anchorX - p.size / 2),
                  top: Math.round(anchorY - p.size / 2),
                  width: p.size,
                  height: p.size,
                  borderRadius: p.size / 2,
                  backgroundColor: p.colorHex,
                },
                pStyle,
              ]}
            />
          );
        })}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 2) Night Ink Grind Living Ripple & Ring-Buffered Brush Trail Layer (<=8 trails)
// ---------------------------------------------------------------------------
export interface InkGrindLivingTrailLayerProps {
  readonly response: InkGrindStrokePhysics | null;
  readonly pulseKey: number;
  readonly washRgb: readonly [number, number, number];
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly crisisHalted?: boolean;
}

export function InkGrindLivingTrailLayer({
  response,
  pulseKey,
  washRgb,
  quiet = false,
  reduceMotion = false,
  crisisHalted = false,
}: InkGrindLivingTrailLayerProps) {
  const rippleVal = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const rv = rippleVal.current;
    if (quiet || crisisHalted || pulseKey <= 0 || !response || !rv || typeof Animated?.timing !== 'function') {
      rv?.setValue(0);
      return () => undefined;
    }
    rv.setValue(0);
    const preset = resolveLivingSpringPreset('inkRipple', reduceMotion);
    const easeOut = resolveEasingFn('cubicOut');
    const anim = Animated.timing(rv, {
      toValue: 1,
      duration: preset.isReducedMotionFallback ? preset.opacityDurationMs : preset.durationMs,
      easing: easeOut,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [pulseKey, response, quiet, reduceMotion, crisisHalted]);

  const styles = LIVING_STYLES_BY_THEME.light;
  const AnimView = Animated?.View ?? View;
  const rippleSize = Math.max(48, Math.round((response?.rippleRadiusPx ?? 48) * 1.6));

  const ringStyle =
    !quiet && !crisisHalted && response && rippleVal.current
      ? reduceMotion
        ? {
            opacity: rippleVal.current.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.06, response.inkOpacity * 0.65, 0.08],
            }),
          }
        : {
            opacity: rippleVal.current.interpolate({
              inputRange: [0, 0.3, 1],
              outputRange: [response.inkOpacity, response.inkOpacity * 0.72, 0.04],
            }),
            transform: [
              {
                scale: rippleVal.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.58, 1.32],
                }),
              },
            ],
          }
      : { opacity: 0 };

  return (
    <View
      pointerEvents="none"
      style={styles.inkTrailHost}
      testID="phase7-ink-grind-living-layer"
    >
      {/* Dynamic ink ripple ring */}
      {!crisisHalted && !quiet && pulseKey > 0 && (
        <AnimView
          style={[
            styles.inkLivingRing,
            {
              width: rippleSize,
              height: Math.round(rippleSize * 0.62),
              borderRadius: Math.round(rippleSize * 0.5),
              borderColor: formatMidsRgba(washRgb, 0.52),
              backgroundColor: formatMidsRgba(washRgb, 0.14),
            },
            ringStyle,
          ]}
          testID="phase7-ink-living-ripple"
        />
      )}

      {/* Ring-buffered brush-stroke afterimages (strictly <= 8) */}
      {!crisisHalted &&
        !quiet &&
        !reduceMotion &&
        response &&
        response.brushTrails.map((trail, idx) => (
          <View
            key={trail.id}
            style={[
              styles.inkBrushTrail,
              {
                width: Math.round(trail.lengthPx),
                opacity: Number((trail.opacity * ((idx + 1) / Math.max(1, response.brushTrails.length))).toFixed(3)),
                backgroundColor: formatMidsRgba(washRgb, 0.65),
                transform: [
                  { rotate: `${trail.angleDeg}deg` },
                  { scaleX: trail.spreadScale },
                ],
              },
            ]}
          />
        ))}
    </View>
  );
}

// ---------------------------------------------------------------------------
// 3) Bojagi 4-Corner Staggered Cloth Fold (0/55/110/165ms) & Departing Lift Layer
// ---------------------------------------------------------------------------
export interface BojagiFoldLivingLayerProps {
  readonly response: BojagiFoldPhysics | null;
  readonly pulseKey: number;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly themeMode?: MidsThemeMode;
}

export function BojagiFoldLivingLayer({
  response,
  pulseKey,
  quiet = false,
  reduceMotion = false,
  themeMode = 'light',
}: BojagiFoldLivingLayerProps) {
  const styles = LIVING_STYLES_BY_THEME[getMidsTheme(themeMode).mode];
  const cornerProgs = useRef<readonly (Animated.Value | null)[]>([
    makeAnimVal(0),
    makeAnimVal(0),
    makeAnimVal(0),
    makeAnimVal(0),
  ]);
  const liftProg = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const cVals = cornerProgs.current;
    const lp = liftProg.current;
    if (quiet || pulseKey <= 0 || !response || !lp || typeof Animated?.sequence !== 'function') {
      for (const cv of cVals) cv?.setValue(0);
      lp?.setValue(0);
      return () => undefined;
    }

    for (const cv of cVals) cv?.setValue(0);
    lp.setValue(0);
    const preset = resolveLivingSpringPreset('bojagiFold', reduceMotion);

    if (reduceMotion || preset.isReducedMotionFallback) {
      const half = Math.round(preset.opacityDurationMs * 0.5);
      const fadeAnims = cVals
        .filter((cv): cv is Animated.Value => cv !== null)
        .map((cv) =>
          Animated.sequence([
            Animated.timing(cv, { toValue: 1, duration: half, useNativeDriver: true }),
            Animated.timing(cv, { toValue: 0, duration: half, useNativeDriver: true }),
          ]),
        );
      const fade = Animated.parallel(fadeAnims);
      fade.start();
      return () => {
        fade.stop();
      };
    }

    const cornerAnims: Animated.CompositeAnimation[] = [];
    response.corners.forEach((corner, idx) => {
      const cv = cVals[idx];
      if (!cv) return;
      const easeFn = resolveEasingFn(corner.easingName);
      cornerAnims.push(
        Animated.sequence([
          Animated.delay(corner.delayMs),
          Animated.timing(cv, {
            toValue: 1,
            duration: preset.arc.impact.durationMs,
            easing: easeFn,
            useNativeDriver: true,
          }),
          Animated.timing(cv, {
            toValue: 0,
            duration: preset.arc.settle.durationMs,
            easing: resolveEasingFn('cubicOut'),
            useNativeDriver: true,
          }),
        ]),
      );
    });

    const allAnims: Animated.CompositeAnimation[] = [...cornerAnims];
    if (response.departureLiftY !== 0) {
      allAnims.push(
        Animated.sequence([
          Animated.delay(MIDS_DURATIONS.bojagiDepartDelay),
          Animated.timing(lp, {
            toValue: 1,
            duration: MIDS_DURATIONS.bojagiDepartLift,
            easing: resolveEasingFn('cubicOut'),
            useNativeDriver: true,
          }),
          Animated.timing(lp, {
            toValue: 0,
            duration: MIDS_DURATIONS.bojagiDepartSettle,
            easing: resolveEasingFn('cubicOut'),
            useNativeDriver: true,
          }),
        ]),
      );
    }

    const anim = Animated.parallel(allAnims);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [pulseKey, response, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const spec = response ?? computeBojagiFoldPhysics('idle', 0, reduceMotion);

  const containerLiftStyle =
    !reduceMotion && !quiet && liftProg.current && spec.departureLiftY !== 0
      ? {
          opacity: liftProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [1, spec.departureOpacity],
          }),
          transform: [
            {
              translateY: liftProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: [0, spec.departureLiftY],
              }),
            },
          ],
        }
      : undefined;

  return (
    <AnimView
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, containerLiftStyle]}
      testID="phase7-bojagi-fold-layer"
    >
      {!quiet &&
        pulseKey > 0 &&
        spec.corners.map((corner, idx) => {
          const cv = cornerProgs.current[idx];
          const cornerPos =
            corner.corner === 'topLeft'
              ? styles.bojagiCornerTL
              : corner.corner === 'topRight'
                ? styles.bojagiCornerTR
                : corner.corner === 'bottomLeft'
                  ? styles.bojagiCornerBL
                  : styles.bojagiCornerBR;

          const cornerAnimStyle = cv
            ? reduceMotion
              ? {
                  opacity: cv.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.24],
                  }),
                }
              : {
                  opacity: cv.interpolate({
                    inputRange: [0, 0.4, 1],
                    outputRange: [0, 0.36, 0.16],
                  }),
                  transform: [
                    {
                      translateX: cv.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, corner.translateX],
                      }),
                    },
                    {
                      translateY: cv.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, corner.translateY],
                      }),
                    },
                    {
                      rotate: cv.interpolate({
                        inputRange: [0, 1],
                        outputRange: ['0deg', `${corner.rotateDeg}deg`],
                      }),
                    },
                  ],
                }
            : { opacity: 0 };

          return (
            <AnimView
              key={corner.corner}
              style={[styles.bojagiCornerVeil, cornerPos, cornerAnimStyle]}
              testID={`phase7-bojagi-corner-${corner.corner}`}
            />
          );
        })}
    </AnimView>
  );
}

// ---------------------------------------------------------------------------
// 4) Seal Stamp Anticipation -> Impact -> Vermilion Ink-Bleed Ring Overlay
//    (Memoized spec + lastTriggered guard prevents spontaneous re-trigger on parent re-renders)
// ---------------------------------------------------------------------------
export interface SealStampLivingOverlayProps {
  readonly sealId: string;
  readonly pulseKey: number;
  readonly physics?: SealStampPhysics | null;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly children: ReactNode;
}

export function SealStampLivingOverlay({
  sealId,
  pulseKey,
  physics,
  quiet = false,
  reduceMotion = false,
  themeMode = 'light',
  children,
}: SealStampLivingOverlayProps) {
  const styles = LIVING_STYLES_BY_THEME[getMidsTheme(themeMode).mode];
  const stampProg = useRef<Animated.Value | null>(makeAnimVal(1));
  const ringProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const spec = useMemo(
    () => physics ?? computeSealStampPhysics(sealId, reduceMotion),
    [physics, sealId, reduceMotion],
  );
  const specRef = useRef(spec);
  specRef.current = spec;
  const lastTriggeredRef = useRef<{ pulseKey: number; sealId: string }>({
    pulseKey: 0,
    sealId: '',
  });

  useEffect(() => {
    const sp = stampProg.current;
    const rp = ringProg.current;
    if (quiet || pulseKey <= 0 || !sp || !rp || typeof Animated?.sequence !== 'function') {
      sp?.setValue(1);
      rp?.setValue(0);
      return () => undefined;
    }

    // Only animate when a genuinely new stamp event (pulseKey or sealId change) occurs
    if (
      lastTriggeredRef.current.pulseKey === pulseKey &&
      lastTriggeredRef.current.sealId === sealId
    ) {
      return () => undefined;
    }
    lastTriggeredRef.current = { pulseKey, sealId };

    const activeSpec = specRef.current;
    if (reduceMotion || activeSpec.isReducedMotionFallback) {
      sp.setValue(0.75);
      rp.setValue(0);
      const fade = Animated.timing(sp, {
        toValue: 1,
        duration: activeSpec.opacityDurationMs,
        useNativeDriver: true,
      });
      fade.start();
      return () => {
        fade.stop();
      };
    }

    sp.setValue(0);
    rp.setValue(0);
    const preset = resolveLivingSpringPreset('sealStamp', false);
    const easeOut = resolveEasingFn('cubicOut');
    const anim = Animated.parallel([
      // Anticipation lift -> elastic landing impact -> artisan settle
      Animated.sequence([
        Animated.timing(sp, {
          toValue: 0.35,
          duration: activeSpec.seal.arc.anticipation.durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.spring(sp, {
          toValue: 1,
          tension: preset.tension,
          friction: preset.friction,
          useNativeDriver: true,
        }),
      ]),
      // Vermilion ink-bleed ring expansion after stamp lands
      Animated.sequence([
        Animated.delay(activeSpec.seal.arc.anticipation.durationMs),
        Animated.timing(rp, {
          toValue: 1,
          duration: activeSpec.seal.inkBleedRing.durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [pulseKey, sealId, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;

  const stampAnimStyle =
    !quiet && stampProg.current
      ? reduceMotion
        ? { opacity: stampProg.current }
        : {
            transform: [
              {
                translateY: stampProg.current.interpolate({
                  inputRange: [0, 0.35, 1],
                  outputRange: [0, spec.seal.anticipationLiftY, 0],
                }),
              },
              {
                scaleX: stampProg.current.interpolate({
                  inputRange: [0, 0.35, 0.72, 1],
                  outputRange: [1, 1.04, spec.seal.impactScaleX, 1],
                }),
              },
              {
                scaleY: stampProg.current.interpolate({
                  inputRange: [0, 0.35, 0.72, 1],
                  outputRange: [1, 1.04, spec.seal.impactScaleY, 1],
                }),
              },
              {
                rotate: `${spec.seal.settleRotationDeg}deg`,
              },
            ],
          }
      : undefined;

  const bleedRingStyle =
    !quiet && !reduceMotion && pulseKey > 0 && ringProg.current
      ? {
          opacity: ringProg.current.interpolate({
            inputRange: [0, 0.25, 1],
            outputRange: [0, spec.seal.inkBleedRing.peakOpacity, 0],
          }),
          transform: [
            {
              scale: ringProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: [spec.seal.inkBleedRing.startScale, spec.seal.inkBleedRing.endScale],
              }),
            },
          ],
        }
      : { opacity: 0 };

  return (
    <View style={styles.sealBleedHost} testID="phase7-seal-stamp-bleed-layer">
      <AnimView
        pointerEvents="none"
        style={[styles.sealBleedRing, bleedRingStyle]}
        testID="phase7-seal-ink-bleed-ring"
      />
      <AnimView style={stampAnimStyle}>{children}</AnimView>
    </View>
  );
}

// ---------------------------------------------------------------------------
// 5) Hanji Memory Archive Page Unfold Stage (animates on mount AND key change)
//    + HanjiStaggerItem for per-card staggered unfold (capped at 8 items)
// ---------------------------------------------------------------------------
export interface HanjiPageUnfoldStageProps {
  readonly unfoldKey: string;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly children: ReactNode;
}

export function HanjiPageUnfoldStage({
  unfoldKey,
  reduceMotion = false,
  quiet = false,
  children,
}: HanjiPageUnfoldStageProps) {
  const prog = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const val = prog.current;
    if (!val || typeof Animated?.timing !== 'function') {
      val?.setValue(1);
      return () => undefined;
    }
    const preset = resolveLivingSpringPreset('hanjiPageUnfold', reduceMotion || quiet);
    val.setValue(0);
    const easeOut = resolveEasingFn('cubicOut');
    const anim = Animated.timing(val, {
      toValue: 1,
      duration: preset.isReducedMotionFallback ? preset.opacityDurationMs : preset.durationMs,
      easing: easeOut,
      useNativeDriver: true,
    });
    anim.start();
    return () => {
      anim.stop();
    };
  }, [unfoldKey, reduceMotion, quiet]);

  const styles = LIVING_STYLES_BY_THEME.light;
  const AnimView = Animated?.View ?? View;
  const stageStyle =
    prog.current
      ? reduceMotion || quiet
        ? {
            opacity: prog.current.interpolate({
              inputRange: [0, 1],
              outputRange: [0.76, 1],
            }),
          }
        : {
            opacity: prog.current.interpolate({
              inputRange: [0, 1],
              outputRange: [0.42, 1],
            }),
            transform: [
              {
                translateY: prog.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [10, 0],
                }),
              },
            ],
          }
      : undefined;

  return (
    <AnimView style={[styles.unfoldStage, stageStyle]} testID="phase7-hanji-page-unfold-stage">
      {children}
    </AnimView>
  );
}

export interface HanjiStaggerItemProps {
  readonly itemIndex: number;
  readonly staggerKey: string;
  readonly delayMs: number;
  readonly translateY: number;
  readonly durationMs: number;
  readonly initialOpacity: number;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly children: ReactNode;
}

export function HanjiStaggerItem({
  itemIndex,
  staggerKey,
  delayMs,
  translateY,
  durationMs,
  initialOpacity,
  reduceMotion = false,
  quiet = false,
  children,
}: HanjiStaggerItemProps) {
  const prog = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const val = prog.current;
    if (!val || typeof Animated?.timing !== 'function') {
      val?.setValue(1);
      return () => undefined;
    }
    val.setValue(0);
    const effectiveReduced = reduceMotion || quiet;
    const timingAnim = Animated.timing(val, {
      toValue: 1,
      duration: effectiveReduced ? Math.min(MIDS_DURATIONS.staggerReducedCap, durationMs) : durationMs,
      easing: resolveEasingFn('cubicOut'),
      useNativeDriver: true,
    });
    const anim =
      !effectiveReduced && delayMs > 0 && typeof Animated.sequence === 'function'
        ? Animated.sequence([Animated.delay(delayMs), timingAnim])
        : timingAnim;
    anim.start();
    return () => {
      anim.stop();
    };
  }, [staggerKey, delayMs, durationMs, reduceMotion, quiet]);

  const AnimView = Animated?.View ?? View;
  const effectiveReduced = reduceMotion || quiet;
  const itemStyle =
    prog.current
      ? effectiveReduced
        ? {
            opacity: prog.current.interpolate({
              inputRange: [0, 1],
              outputRange: [Math.max(0.7, initialOpacity), 1],
            }),
          }
        : {
            opacity: prog.current.interpolate({
              inputRange: [0, 1],
              outputRange: [initialOpacity, 1],
            }),
            transform: [
              {
                translateY: prog.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [translateY, 0],
                }),
              },
            ],
          }
      : undefined;

  return (
    <AnimView style={itemStyle} testID={`phase7-hanji-stagger-item-${itemIndex}`}>
      {children}
    </AnimView>
  );
}

// ---------------------------------------------------------------------------
// 6) Diurnal Atmosphere Breath Layer (Day -> Twilight -> Night organic crossfade
//    using atm.transitionDurationMs + glowHex horizon glow + K3 0ms halt)
//    IMPORTANT: Must be mounted strictly BELOW HUD ribbons (zIndex: 1) on artwork scenes only!
// ---------------------------------------------------------------------------
export interface DiurnalAtmosphereBreathLayerProps {
  readonly hourOrPhase: number | string;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly crisisHalted?: boolean;
}

export function DiurnalAtmosphereBreathLayer({
  hourOrPhase,
  quiet = false,
  reduceMotion = false,
  crisisHalted = false,
}: DiurnalAtmosphereBreathLayerProps) {
  const effectiveReduced = reduceMotion || quiet;
  const atm = useMemo(
    () => computeDiurnalLightAtmosphere(hourOrPhase, effectiveReduced),
    [hourOrPhase, effectiveReduced],
  );
  const [transitionPair, setTransitionPair] = useState<{
    readonly prev: DiurnalLightAtmosphere | null;
    readonly curr: DiurnalLightAtmosphere;
  }>(() => ({ prev: null, curr: atm }));

  const crossfade = useRef<Animated.Value | null>(makeAnimVal(1));
  const breath = useRef<Animated.Value | null>(makeAnimVal(0));

  // Track phase transitions to crossfade previous tint -> current tint over atm.transitionDurationMs
  useEffect(() => {
    if (crisisHalted) return () => undefined;
    if (transitionPair.curr.phase === atm.phase) return () => undefined;
    setTransitionPair({ prev: transitionPair.curr, curr: atm });
    return () => undefined;
  }, [atm, crisisHalted, transitionPair.curr]);

  useEffect(() => {
    const cf = crossfade.current;
    if (crisisHalted || !transitionPair.prev || !cf || typeof Animated?.timing !== 'function') {
      cf?.setValue(1);
      return () => undefined;
    }
    let cancelled = false;
    cf.setValue(0);
    const anim = Animated.timing(cf, {
      toValue: 1,
      duration: atm.transitionDurationMs,
      easing: resolveEasingFn('sinInOut'),
      useNativeDriver: true,
    });
    anim.start(() => {
      if (!cancelled) {
        setTransitionPair((p) => (p.prev ? { prev: null, curr: p.curr } : p));
      }
    });
    return () => {
      cancelled = true;
      anim.stop();
    };
  }, [transitionPair.prev, transitionPair.curr.phase, atm.transitionDurationMs, crisisHalted]);

  useEffect(() => {
    const b = breath.current;
    if (crisisHalted || effectiveReduced || !b || typeof Animated?.loop !== 'function') {
      b?.setValue(0.35);
      return () => undefined;
    }
    const easeInOut = resolveEasingFn('sinInOut');
    const half = Math.max(MIDS_DURATIONS.diurnalBreathHalfMin, Math.round(atm.breathCycleMs / 2));
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(b, {
          toValue: 1,
          duration: half,
          easing: easeInOut,
          useNativeDriver: true,
        }),
        Animated.timing(b, {
          toValue: 0,
          duration: half,
          easing: easeInOut,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => {
      loop.stop();
    };
  }, [atm.breathCycleMs, effectiveReduced, crisisHalted]);

  if (crisisHalted) {
    return null;
  }

  const styles = LIVING_STYLES_BY_THEME.light;
  const AnimView = Animated?.View ?? View;
  const minOp = Math.max(0.02, atm.tintOpacity - atm.breathAmplitude * 0.5);
  const maxOp = Math.min(0.24, atm.tintOpacity + atm.breathAmplitude);

  const currTintOpacity =
    crossfade.current && transitionPair.prev
      ? crossfade.current.interpolate({
          inputRange: [0, 1],
          outputRange: [0, atm.tintOpacity],
        })
      : !effectiveReduced && breath.current
        ? breath.current.interpolate({
            inputRange: [0, 1],
            outputRange: [minOp, maxOp],
          })
        : atm.tintOpacity;

  const prevTintOpacity =
    crossfade.current && transitionPair.prev
      ? crossfade.current.interpolate({
          inputRange: [0, 1],
          outputRange: [transitionPair.prev.tintOpacity, 0],
        })
      : 0;

  const glowMinOp = Math.max(0.02, atm.glowOpacity * 0.55);
  const glowMaxOp = Math.min(0.24, atm.glowOpacity + atm.breathAmplitude * 0.6);
  const glowContainerOpacityStyle =
    !effectiveReduced && breath.current
      ? {
          opacity: breath.current.interpolate({
            inputRange: [0, 1],
            outputRange: [glowMinOp, glowMaxOp],
          }),
        }
      : {
          opacity: Math.min(0.12, atm.glowOpacity),
        };

  // [Wave 3A R2-M1] 6-tier entire-canvas soft feathered atmospheric glow (zero 38% hard horizontal banding seam)
  const glowFeatherTiers = [
    { height: '14%', opacity: 0.24 },
    { height: '28%', opacity: 0.2 },
    { height: '44%', opacity: 0.17 },
    { height: '62%', opacity: 0.15 },
    { height: '80%', opacity: 0.13 },
    { height: '100%', opacity: 0.11 },
  ] as const;

  return (
    <View
      pointerEvents="none"
      style={styles.diurnalHost}
      testID="phase7-diurnal-atmosphere-layer"
    >
      {/* Outgoing phase veil fading smoothly 1 -> 0 over atm.transitionDurationMs */}
      {transitionPair.prev && (
        <AnimView
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: transitionPair.prev.tintHex, opacity: prevTintOpacity },
          ]}
          testID="phase7-diurnal-outgoing-veil"
        />
      )}

      {/* Active phase tint veil */}
      <AnimView
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: atm.tintHex, opacity: currTintOpacity },
        ]}
        testID="phase7-diurnal-active-veil"
      />

      {/* Seamless 6-tier feathered horizon glow driven by atm.glowHex & atm.glowOpacity (0px horizontal seam) */}
      <AnimView
        style={[styles.diurnalGlowHost, glowContainerOpacityStyle]}
        testID="phase7-diurnal-glow-layer"
      >
        {glowFeatherTiers.map((tier, idx) => (
          <View
            key={idx}
            style={[
              styles.diurnalGlowTier,
              {
                height: tier.height,
                backgroundColor: atm.glowHex,
                opacity: tier.opacity,
              },
            ]}
            testID={`phase7-diurnal-glow-feather-${idx}`}
          />
        ))}
      </AnimView>
    </View>
  );
}

function buildLivingOverlayStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  return StyleSheet.create({
    idleBreathHalo: {
      position: 'absolute',
      width: 132,
      height: 132,
      borderRadius: 66,
      backgroundColor: c.ambient.petWarmthFill.hex,
    },
    petWarmthAura: {
      position: 'absolute',
      width: 116,
      height: 116,
      borderRadius: 58,
      backgroundColor: c.ambient.petWarmthFill.hex,
      borderWidth: 1,
      borderColor: c.ambient.petWarmthBorder.hex,
    },
    teaWarmthHalo: {
      position: 'absolute',
      width: 144,
      height: 144,
      borderRadius: 72,
      backgroundColor: c.ambient.teaWarmthHalo.hex,
    },
    earRecoilWisp: {
      position: 'absolute',
      width: 18,
      height: 9,
      borderRadius: 5,
      backgroundColor: c.ambient.recoilInkWisp.hex,
    },
    tailRecoilWisp: {
      position: 'absolute',
      width: 24,
      height: 8,
      borderRadius: MIDS_RADIUS.inkDrop,
      backgroundColor: c.ambient.recoilInkWispSoft.hex,
    },
    warmParticle: {
      position: 'absolute',
    },
    inkTrailHost: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      justifyContent: 'center',
      alignItems: 'center',
    },
    inkLivingRing: {
      position: 'absolute',
      borderWidth: 1.5,
    },
    inkBrushTrail: {
      position: 'absolute',
      height: 3,
      borderRadius: MIDS_RADIUS.sealInner,
    },
    bojagiCornerVeil: {
      position: 'absolute',
      width: 72,
      height: 72,
      borderRadius: 6,
      backgroundColor: c.ambient.bojagiClothFill.hex,
      borderWidth: 1,
      borderColor: c.ambient.bojagiClothBorder.hex,
    },
    bojagiCornerTL: {
      top: '28%',
      left: '16%',
    },
    bojagiCornerTR: {
      top: '28%',
      right: '16%',
    },
    bojagiCornerBL: {
      bottom: '34%',
      left: '16%',
    },
    bojagiCornerBR: {
      bottom: '34%',
      right: '16%',
    },
    sealBleedHost: {
      position: 'relative',
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealBleedRing: {
      position: 'absolute',
      width: 56,
      height: 56,
      borderRadius: MIDS_RADIUS.seal,
      borderWidth: 1.5,
      borderColor: c.accent.vermilion.hex,
      backgroundColor: c.ambient.sealBleedWash.hex,
    },
    unfoldStage: {
      flex: 1,
    },
    diurnalHost: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 1,
    },
    diurnalGlowHost: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    },
    diurnalGlowTier: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
    },
  });
}

const LIVING_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildLivingOverlayStyles>>
> = {
  light: buildLivingOverlayStyles('light'),
  dark: buildLivingOverlayStyles('dark'),
};
