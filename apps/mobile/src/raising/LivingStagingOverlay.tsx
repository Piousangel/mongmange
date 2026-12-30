// Phase 7 Living Staging UI Overlays — 5 Core Living Interactions using built-in RN Animated/Easing.
// - Zero new npm dependencies, zero raw UI text, 100% reduceMotion & quietMode respectful,
//   and 100% Animated.stop() cleanup on unmount / K3 crisis halt.
import { useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { STAMP_VERMILION_HEX } from './inkSeals';
import {
  computeBojagiFoldPhysics,
  computeDiurnalLightAtmosphere,
  computeSealStampPhysics,
  resolveLivingSpringPreset,
  type BojagiFoldPhysics,
  type InkGrindStrokePhysics,
  type PetPhysicsResponse,
  type SealStampPhysics,
} from './livingMotion';

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

// ---------------------------------------------------------------------------
// 1) Maru Pet Living Overlay: gaze glint, squash-stretch warmth halo,
//    delayed ear/brush-tail recoil ink wisps, and <=6 deterministic warmth particles.
// ---------------------------------------------------------------------------
export interface MaruPetLivingOverlayProps {
  readonly response: PetPhysicsResponse | null;
  readonly pulseKey: number;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly refreshmentPulseKey?: number;
}

export function MaruPetLivingOverlay({
  response,
  pulseKey,
  anchorX,
  anchorY,
  quiet = false,
  reduceMotion = false,
  refreshmentPulseKey = 0,
}: MaruPetLivingOverlayProps) {
  const squashProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const secondaryProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const particleProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const warmthHaloProg = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const sq = squashProg.current;
    const sec = secondaryProg.current;
    const pt = particleProg.current;
    if (quiet || pulseKey <= 0 || !response || !sq || !sec || !pt || typeof Animated?.sequence !== 'function') {
      sq?.setValue(0);
      sec?.setValue(0);
      pt?.setValue(0);
      return () => undefined;
    }

    sq.setValue(0);
    sec.setValue(0);
    pt.setValue(0);

    const preset = resolveLivingSpringPreset('petSquash', reduceMotion);
    if (reduceMotion || preset.isReducedMotionFallback) {
      const fadeAnim = Animated.sequence([
        Animated.timing(sq, {
          toValue: 1,
          duration: Math.round(preset.opacityDurationMs * 0.45),
          useNativeDriver: true,
        }),
        Animated.timing(sq, {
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

    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
    const mainAnim = Animated.parallel([
      // 3-stage Disney arc: anticipation -> spring impact -> settle
      Animated.sequence([
        Animated.timing(sq, {
          toValue: -0.35,
          duration: response.arc.anticipation.durationMs,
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
          duration: response.arc.settle.durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      // Delayed ear & brush-tail recoil secondary motion
      Animated.sequence([
        Animated.delay(response.earDelayMs),
        Animated.spring(sec, {
          toValue: 1,
          tension: 165,
          friction: 12,
          useNativeDriver: true,
        }),
        Animated.timing(sec, {
          toValue: 0,
          duration: 240,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      // Deterministic <=6 hanji warmth particles
      Animated.timing(pt, {
        toValue: 1,
        duration: 580,
        easing: easeOut,
        useNativeDriver: true,
      }),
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
        duration: offerSpec.isReducedMotionFallback ? Math.round(offerSpec.opacityDurationMs * 0.5) : 220,
        useNativeDriver: true,
      }),
      Animated.timing(wh, {
        toValue: 0,
        duration: offerSpec.isReducedMotionFallback ? Math.round(offerSpec.opacityDurationMs * 0.5) : 340,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [refreshmentPulseKey, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const activeScaleX = response ? response.scaleX : 1.07;
  const activeScaleY = response ? response.scaleY : 0.935;
  const gazeOffsetX = response && !reduceMotion ? Math.round(response.gazeX * 10) : 0;
  const gazeOffsetY = response && !reduceMotion ? Math.round(response.gazeY * 6) : 0;
  const earDeg = response && !reduceMotion ? response.earRecoilDeg : 0;
  const tailDeg = response && !reduceMotion ? response.tailRecoilDeg : 0;

  const haloStyle =
    squashProg.current && !reduceMotion
      ? {
          opacity: squashProg.current.interpolate({
            inputRange: [-0.35, 0, 1],
            outputRange: [0.18, 0, response?.warmGlowOpacity ?? 0.32],
          }),
          transform: [
            { translateX: gazeOffsetX },
            { translateY: gazeOffsetY },
            {
              scaleX: squashProg.current.interpolate({
                inputRange: [-0.35, 0, 1],
                outputRange: [0.96, 1, activeScaleX],
              }),
            },
            {
              scaleY: squashProg.current.interpolate({
                inputRange: [-0.35, 0, 1],
                outputRange: [1.04, 1, activeScaleY],
              }),
            },
          ],
        }
      : squashProg.current
        ? {
            opacity: squashProg.current.interpolate({
              inputRange: [0, 1],
              outputRange: [0, 0.26],
            }),
          }
        : { opacity: 0 };

  const earWispStyle =
    secondaryProg.current && !reduceMotion
      ? {
          opacity: secondaryProg.current.interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [0, 0.42, 0.2],
          }),
          transform: [
            {
              rotate: secondaryProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${earDeg}deg`],
              }),
            },
          ],
        }
      : { opacity: 0 };

  const tailWispStyle =
    secondaryProg.current && !reduceMotion
      ? {
          opacity: secondaryProg.current.interpolate({
            inputRange: [0, 0.45, 1],
            outputRange: [0, 0.38, 0.14],
          }),
          transform: [
            {
              rotate: secondaryProg.current.interpolate({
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

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      testID="phase7-maru-pet-living-overlay"
    >
      {/* Squash-stretch & gaze-reactive hanji warmth aura */}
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

      {/* Secondary motion ear & brush-tail ink recoil wisps */}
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

      {/* Up to 6 deterministic warm hanji particles (omitted when reduceMotion or quiet) */}
      {!reduceMotion &&
        !quiet &&
        response &&
        response.particles.map((p) => {
          const pStyle = particleProg.current
            ? {
                opacity: particleProg.current.interpolate({
                  inputRange: [0, 0.25, 1],
                  outputRange: [0, p.initialOpacity, 0],
                }),
                transform: [
                  {
                    translateX: particleProg.current.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, p.dx],
                    }),
                  },
                  {
                    translateY: particleProg.current.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, p.dy],
                    }),
                  },
                  {
                    scale: particleProg.current.interpolate({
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
    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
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

  const [r, g, b] = washRgb;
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
              borderColor: `rgba(${r}, ${g}, ${b}, 0.52)`,
              backgroundColor: `rgba(${r}, ${g}, ${b}, 0.14)`,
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
                backgroundColor: `rgba(${r}, ${g}, ${b}, 0.65)`,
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
// 3) Bojagi 4-Corner Cloth Fold & Elastic Pack Layer
// ---------------------------------------------------------------------------
export interface BojagiFoldLivingLayerProps {
  readonly response: BojagiFoldPhysics | null;
  readonly pulseKey: number;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
}

export function BojagiFoldLivingLayer({
  response,
  pulseKey,
  quiet = false,
  reduceMotion = false,
}: BojagiFoldLivingLayerProps) {
  const foldProg = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const fp = foldProg.current;
    if (quiet || pulseKey <= 0 || !response || !fp || typeof Animated?.sequence !== 'function') {
      fp?.setValue(0);
      return () => undefined;
    }
    fp.setValue(0);
    const preset = resolveLivingSpringPreset('bojagiFold', reduceMotion);
    if (reduceMotion || preset.isReducedMotionFallback) {
      const fade = Animated.sequence([
        Animated.timing(fp, {
          toValue: 1,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
        Animated.timing(fp, {
          toValue: 0,
          duration: Math.round(preset.opacityDurationMs * 0.5),
          useNativeDriver: true,
        }),
      ]);
      fade.start();
      return () => {
        fade.stop();
      };
    }

    const anim = Animated.sequence([
      Animated.spring(fp, {
        toValue: 1,
        tension: preset.tension,
        friction: preset.friction,
        useNativeDriver: true,
      }),
      Animated.timing(fp, {
        toValue: 0,
        duration: 280,
        easing: Easing?.out ? Easing.out(Easing.cubic) : undefined,
        useNativeDriver: true,
      }),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [pulseKey, response, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const spec = response ?? computeBojagiFoldPhysics('idle', 0, reduceMotion);

  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      testID="phase7-bojagi-fold-layer"
    >
      {!quiet &&
        pulseKey > 0 &&
        spec.corners.map((corner) => {
          const cornerPos =
            corner.corner === 'topLeft'
              ? styles.bojagiCornerTL
              : corner.corner === 'topRight'
                ? styles.bojagiCornerTR
                : corner.corner === 'bottomLeft'
                  ? styles.bojagiCornerBL
                  : styles.bojagiCornerBR;

          const cornerAnimStyle = foldProg.current
            ? reduceMotion
              ? {
                  opacity: foldProg.current.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.24],
                  }),
                }
              : {
                  opacity: foldProg.current.interpolate({
                    inputRange: [0, 0.4, 1],
                    outputRange: [0, 0.36, 0.16],
                  }),
                  transform: [
                    {
                      translateX: foldProg.current.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, corner.translateX],
                      }),
                    },
                    {
                      translateY: foldProg.current.interpolate({
                        inputRange: [0, 1],
                        outputRange: [0, corner.translateY],
                      }),
                    },
                    {
                      rotate: foldProg.current.interpolate({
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
    </View>
  );
}

// ---------------------------------------------------------------------------
// 4) Seal Stamp Anticipation -> Impact -> Vermilion Ink-Bleed Ring Overlay
// ---------------------------------------------------------------------------
export interface SealStampLivingOverlayProps {
  readonly sealId: string;
  readonly pulseKey: number;
  readonly physics?: SealStampPhysics | null;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly children: ReactNode;
}

export function SealStampLivingOverlay({
  sealId,
  pulseKey,
  physics,
  quiet = false,
  reduceMotion = false,
  children,
}: SealStampLivingOverlayProps) {
  const stampProg = useRef<Animated.Value | null>(makeAnimVal(1));
  const ringProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const spec = physics ?? computeSealStampPhysics(sealId, reduceMotion);

  useEffect(() => {
    const sp = stampProg.current;
    const rp = ringProg.current;
    if (quiet || pulseKey <= 0 || !sp || !rp || typeof Animated?.sequence !== 'function') {
      sp?.setValue(1);
      rp?.setValue(0);
      return () => undefined;
    }

    if (reduceMotion || spec.isReducedMotionFallback) {
      sp.setValue(0.75);
      rp.setValue(0);
      const fade = Animated.timing(sp, {
        toValue: 1,
        duration: spec.opacityDurationMs,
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
    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
    const anim = Animated.parallel([
      // Anticipation lift -> elastic landing impact -> artisan settle
      Animated.sequence([
        Animated.timing(sp, {
          toValue: 0.35,
          duration: spec.seal.arc.anticipation.durationMs,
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
        Animated.delay(spec.seal.arc.anticipation.durationMs),
        Animated.timing(rp, {
          toValue: 1,
          duration: spec.seal.inkBleedRing.durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
    ]);
    anim.start();
    return () => {
      anim.stop();
    };
  }, [pulseKey, sealId, quiet, reduceMotion, spec]);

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
// 5) Hanji Memory Archive Page Unfold Stage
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
  const prog = useRef<Animated.Value | null>(makeAnimVal(1));
  const prevKeyRef = useRef<string>(unfoldKey);

  useEffect(() => {
    const val = prog.current;
    if (prevKeyRef.current === unfoldKey) {
      return () => undefined;
    }
    prevKeyRef.current = unfoldKey;
    if (!val || typeof Animated?.timing !== 'function') {
      val?.setValue(1);
      return () => undefined;
    }
    const preset = resolveLivingSpringPreset('hanjiPageUnfold', reduceMotion || quiet);
    val.setValue(0);
    const easeOut = Easing?.out ? Easing.out(Easing.cubic) : undefined;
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

// ---------------------------------------------------------------------------
// 6) Diurnal Atmosphere Breath Layer (Day -> Twilight -> Night light transition)
// ---------------------------------------------------------------------------
export interface DiurnalAtmosphereBreathLayerProps {
  readonly hourOrPhase: number | string;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
}

export function DiurnalAtmosphereBreathLayer({
  hourOrPhase,
  quiet = false,
  reduceMotion = false,
}: DiurnalAtmosphereBreathLayerProps) {
  const effectiveReduced = reduceMotion || quiet;
  const atm = computeDiurnalLightAtmosphere(hourOrPhase, effectiveReduced);
  const breath = useRef<Animated.Value | null>(makeAnimVal(0));

  useEffect(() => {
    const b = breath.current;
    if (effectiveReduced || !b || typeof Animated?.loop !== 'function') {
      b?.setValue(0.35);
      return () => undefined;
    }
    const easeInOut = Easing?.inOut ? Easing.inOut(Easing.sin) : undefined;
    const half = Math.max(800, Math.round(atm.breathCycleMs / 2));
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
  }, [atm.breathCycleMs, effectiveReduced]);

  const AnimView = Animated?.View ?? View;
  const minOp = Math.max(0.02, atm.tintOpacity - atm.breathAmplitude * 0.5);
  const maxOp = Math.min(0.28, atm.tintOpacity + atm.breathAmplitude);

  const veilStyle =
    !effectiveReduced && breath.current
      ? {
          backgroundColor: atm.tintHex,
          opacity: breath.current.interpolate({
            inputRange: [0, 1],
            outputRange: [minOp, maxOp],
          }),
        }
      : {
          backgroundColor: atm.tintHex,
          opacity: atm.tintOpacity,
        };

  return (
    <AnimView
      pointerEvents="none"
      style={[styles.diurnalVeil, veilStyle]}
      testID="phase7-diurnal-atmosphere-layer"
    />
  );
}

const styles = StyleSheet.create({
  petWarmthAura: {
    position: 'absolute',
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: 'rgba(244, 214, 166, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(232, 185, 120, 0.45)',
  },
  teaWarmthHalo: {
    position: 'absolute',
    width: 144,
    height: 144,
    borderRadius: 72,
    backgroundColor: 'rgba(240, 216, 178, 0.44)',
  },
  earRecoilWisp: {
    position: 'absolute',
    width: 18,
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(43, 36, 30, 0.24)',
  },
  tailRecoilWisp: {
    position: 'absolute',
    width: 24,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(43, 36, 30, 0.22)',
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
    borderRadius: 2,
  },
  bojagiCornerVeil: {
    position: 'absolute',
    width: 72,
    height: 72,
    borderRadius: 6,
    backgroundColor: 'rgba(182, 134, 96, 0.34)',
    borderWidth: 1,
    borderColor: 'rgba(166, 52, 36, 0.28)',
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
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: STAMP_VERMILION_HEX,
    backgroundColor: 'rgba(166, 52, 36, 0.14)',
  },
  unfoldStage: {
    flex: 1,
  },
  diurnalVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
  },
});
