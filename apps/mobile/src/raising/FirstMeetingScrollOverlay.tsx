// Phase 8 First-Meeting Hanji Scroll 30s Tactile Onboarding Overlay.
// - Non-form Hanji scroll presentation (zero stacked form boxes, zero login/permission popups).
// - 3 tactile steps: (1) Stretch & Ear Perk Greet -> (2) First Pet & Ink Warmth Ripple (brush_pet)
//   -> (3) First Warm Yuja Tea & Smooth Scroll Exit Fade onto Maru (tea_pour).
// - 100% useNativeDriver: true, >= 48dp touch targets, AAA WCAG contrast, reduceMotion & quietMode
//   compliant, 0ms K3 109 crisis halt, and complete Animated/timer cleanup on unmount.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, tIn, type Locale } from '../i18n';
import { KText, SANS, SERIF, track } from '../ui/type';
import {
  FIRST_MEETING_STEP_IDS,
  computeFirstTeaPhysics,
  computeHanjiScrollUnfoldPhysics,
  computeStretchGreetPhysics,
  createFirstMeetingController,
  getFirstMeetingPresentation,
  type FirstMeetingController,
  type FirstMeetingOnboardingState,
  type FirstPetTactilePhysics,
} from './firstMeetingOnboarding';
import { MAX_PET_PARTICLES, type PetBounds } from './livingMotion';
import type { RefreshmentId } from './mungsilCast';
import type { KeyValueStore } from './raisingStore';
import type { RitualChoreographer } from './ritualChoreography';

export const FIRST_MEETING_PALETTE = {
  scrim: 'rgba(24, 20, 16, 0.46)',
  hanjiPaper: '#F7F2E8',
  hanjiStage: '#F2E9D9',
  stageBorder: '#73604D',
  rollerWood: '#6B4A2E',
  rollerCap: '#9E7340',
  ink: '#1F1B18',
  inkSub: '#4A4036',
  inkDotInactive: '#736659',
  inkRule: 'rgba(43, 36, 30, 0.22)',
  sealCta: '#8E2A1C',
  teaCta: '#2E5248',
  ctaText: '#FAF6EE',
  mongBody: '#2D2723',
  mongBelly: '#F4EDE0',
  mongCheek: '#C96D57',
  inkRipple: '#422A17',
  teaGlow: '#D69A4A',
} as const;

export interface FirstMeetingScrollOverlayProps {
  readonly storage: KeyValueStore;
  readonly choreographer?: RitualChoreographer | null;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly now?: () => number;
  readonly onApplyFirstPet?: (nowMs: number) => void;
  readonly onApplyFirstTea?: (refreshmentId: RefreshmentId, nowMs: number) => void;
  readonly onComplete?: (state: FirstMeetingOnboardingState) => void;
}

const PET_STAGE_BOUNDS: PetBounds = {
  x: 0,
  y: 0,
  width: 184,
  height: 184,
};

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

function getEaseOut(): ((v: number) => number) | undefined {
  if (typeof Easing?.out === 'function' && typeof Easing?.cubic === 'function') {
    return Easing.out(Easing.cubic);
  }
  return undefined;
}

export function FirstMeetingScrollOverlay({
  storage,
  choreographer = null,
  locale,
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  now,
  onApplyFirstPet,
  onApplyFirstTea,
  onComplete,
}: FirstMeetingScrollOverlayProps) {
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(insets.top + 12, 16);
  const safeBottom = Math.max(insets.bottom + 12, 16);
  const activeLocale: Locale = locale ?? getLocale();
  const callbacksRef = useRef({
    onApplyFirstPet,
    onApplyFirstTea,
    onComplete,
  });
  callbacksRef.current = {
    onApplyFirstPet,
    onApplyFirstTea,
    onComplete,
  };

  const [state, setState] = useState<FirstMeetingOnboardingState | null>(null);
  const [petPhysics, setPetPhysics] = useState<FirstPetTactilePhysics | null>(null);
  const [petPulseKey, setPetPulseKey] = useState(0);
  const [teaPulseKey, setTeaPulseKey] = useState(0);

  const [ctrlBox] = useState<{ readonly controller: FirstMeetingController }>(() => {
    const controller = createFirstMeetingController({
      storage,
      choreographer,
      now,
      onApplyFirstPet: (ts) => callbacksRef.current.onApplyFirstPet?.(ts),
      onApplyFirstTea: (id, ts) => callbacksRef.current.onApplyFirstTea?.(id, ts),
      onStateChange: (next) => {
        setState(next);
        if (next.phase === 'completed') {
          callbacksRef.current.onComplete?.(next);
        }
      },
    });
    return { controller };
  });

  const currentState = state ?? ctrlBox.controller.getState();
  const wasActiveSessionRef = useRef<boolean>(!quiet && !currentState.completed);

  // Sync choreographer outside render body (React 19 StrictMode safe)
  useEffect(() => {
    ctrlBox.controller.setChoreographer(choreographer);
  }, [ctrlBox, choreographer]);

  // Animated values (100% useNativeDriver: true)
  const overlayOpacity = useRef<Animated.Value | null>(makeAnimVal(1));
  const scrollUnfold = useRef<Animated.Value | null>(
    makeAnimVal(currentState.stepId === 'stretch_greet' ? 0 : 1),
  );
  const stretchProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const earPerkProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const petSquashProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const inkRippleProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const teaBounceProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const particleProgs = useRef<readonly (Animated.Value | null)[]>(
    Array.from({ length: MAX_PET_PARTICLES }, () => makeAnimVal(0)),
  );

  // StrictMode-safe mount reactivation & complete lifecycle cleanup on unmount
  useEffect(() => {
    const ctrl = ctrlBox.controller;
    ctrl.reactivate();
    return () => {
      ctrl.dispose();
    };
  }, [ctrlBox]);

  // 0ms immediate halt when quiet (K3 109 crisis guard / mourn) interrupts an active session
  useEffect(() => {
    if (!quiet) {
      if (!ctrlBox.controller.getState().completed) {
        wasActiveSessionRef.current = true;
      }
      return () => undefined;
    }
    if (wasActiveSessionRef.current && !ctrlBox.controller.getState().completed) {
      wasActiveSessionRef.current = false;
      ctrlBox.controller.haltForCrisis();
    }
    overlayOpacity.current?.setValue(0);
    return () => undefined;
  }, [ctrlBox, quiet]);

  // Step 1: Hanji scroll Anticipation -> Unfold -> Settle + Mongmangi stretch & ear perk
  useEffect(() => {
    const unfoldVal = scrollUnfold.current;
    const stretchVal = stretchProg.current;
    const earVal = earPerkProg.current;
    if (quiet) {
      return () => undefined;
    }
    if (currentState.stepId !== 'stretch_greet') {
      // Ensure settled scroll (opacity=1, translateY=0, scaleY=1) on Step 2/3 resume or fast Step 1 tap (< 520ms)
      unfoldVal?.setValue(1);
      stretchVal?.setValue(0);
      return () => undefined;
    }
    if (!unfoldVal || !stretchVal || !earVal || typeof Animated?.sequence !== 'function') {
      unfoldVal?.setValue(1);
      return () => undefined;
    }

    const unfoldPhys = computeHanjiScrollUnfoldPhysics(reduceMotion);
    const stretchPhys = computeStretchGreetPhysics(reduceMotion);
    const easeOut = getEaseOut();

    unfoldVal.setValue(0);
    stretchVal.setValue(0);
    earVal.setValue(0);

    const anim = reduceMotion
      ? Animated.timing(unfoldVal, {
          toValue: 1,
          duration: unfoldPhys.opacityDurationMs,
          useNativeDriver: true,
        })
      : Animated.parallel([
          Animated.sequence([
            Animated.timing(unfoldVal, {
              toValue: 0.35,
              duration: unfoldPhys.arc.anticipation.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(unfoldVal, {
              toValue: 1,
              duration: unfoldPhys.arc.impact.durationMs + unfoldPhys.arc.settle.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(unfoldPhys.arc.anticipation.durationMs + 80),
            Animated.timing(stretchVal, {
              toValue: -0.45,
              duration: stretchPhys.arc.anticipation.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(stretchVal, {
              toValue: 1,
              duration: stretchPhys.arc.impact.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(stretchVal, {
              toValue: 0,
              duration: stretchPhys.arc.settle.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(unfoldPhys.arc.anticipation.durationMs + 80 + stretchPhys.earDelayMs),
            Animated.timing(earVal, {
              toValue: 1,
              duration: 210,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(earVal, {
              toValue: 0.35,
              duration: 240,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
        ]);

    const unregister = ctrlBox.controller.registerStopHandle(() => anim.stop());
    anim.start();
    return () => {
      unregister();
      anim.stop();
    };
  }, [ctrlBox, currentState.stepId, quiet, reduceMotion]);

  // Step 2: First pet squash-stretch + ink warmth ripple + <= 6 staggered warm particles
  useEffect(() => {
    const sqVal = petSquashProg.current;
    const rippleVal = inkRippleProg.current;
    const pVals = particleProgs.current;
    if (
      quiet ||
      petPulseKey <= 0 ||
      !petPhysics ||
      !sqVal ||
      !rippleVal ||
      typeof Animated?.sequence !== 'function'
    ) {
      return () => undefined;
    }

    sqVal.setValue(0);
    rippleVal.setValue(0);
    for (const pv of pVals) pv?.setValue(0);

    const easeOut = getEaseOut();
    const anim = reduceMotion
      ? Animated.timing(rippleVal, {
          toValue: 1,
          duration: petPhysics.inkRippleRing.durationMs,
          useNativeDriver: true,
        })
      : Animated.parallel([
          Animated.sequence([
            Animated.timing(sqVal, {
              toValue: -0.35,
              duration: petPhysics.petPhysics.arc.anticipation.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(sqVal, {
              toValue: 1,
              duration: petPhysics.petPhysics.arc.impact.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(sqVal, {
              toValue: 0,
              duration: petPhysics.petPhysics.arc.settle.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
          Animated.timing(rippleVal, {
            toValue: 1,
            duration: petPhysics.inkRippleRing.durationMs,
            easing: easeOut,
            useNativeDriver: true,
          }),
          ...petPhysics.petPhysics.particles.flatMap((p, idx) => {
            const pv = pVals[idx];
            if (!pv) return [];
            return [
              Animated.sequence([
                Animated.delay(p.delayMs),
                Animated.timing(pv, {
                  toValue: 1,
                  duration: p.durationMs,
                  easing: easeOut,
                  useNativeDriver: true,
                }),
              ]),
            ];
          }),
        ]);

    const unregister = ctrlBox.controller.registerStopHandle(() => anim.stop());
    anim.start();
    return () => {
      unregister();
      anim.stop();
    };
  }, [ctrlBox, petPhysics, petPulseKey, quiet, reduceMotion]);

  // Step 3: Warm tea elastic bounce + smooth Hanji scroll exit fade onto Maru (zero 0ms cut jump)
  useEffect(() => {
    const teaVal = teaBounceProg.current;
    const ovVal = overlayOpacity.current;
    if (
      quiet ||
      teaPulseKey <= 0 ||
      currentState.phase !== 'exiting' ||
      !teaVal ||
      !ovVal ||
      typeof Animated?.sequence !== 'function'
    ) {
      return () => undefined;
    }

    const teaPhys = computeFirstTeaPhysics(reduceMotion);
    const easeOut = getEaseOut();
    teaVal.setValue(0);

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.timing(teaVal, {
          toValue: 1,
          duration: reduceMotion ? Math.round(teaPhys.exitFadeDurationMs * 0.45) : 210,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(teaVal, {
          toValue: 0,
          duration: reduceMotion ? Math.round(teaPhys.exitFadeDurationMs * 0.55) : 260,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(reduceMotion ? 30 : 120),
        Animated.timing(ovVal, {
          toValue: 0,
          duration: Math.max(120, teaPhys.exitFadeDurationMs - (reduceMotion ? 30 : 120)),
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
    ]);

    const unregister = ctrlBox.controller.registerStopHandle(() => anim.stop());
    anim.start();
    return () => {
      unregister();
      anim.stop();
    };
  }, [ctrlBox, currentState.phase, quiet, reduceMotion, teaPulseKey]);

  const presentation = useMemo(
    () =>
      getFirstMeetingPresentation({
        state: currentState,
        locale: activeLocale,
        reduceMotion,
        quietMode: quiet,
      }),
    [activeLocale, currentState, quiet, reduceMotion],
  );

  if (quiet || !ctrlBox.controller.isOverlayVisible({ quietMode: quiet })) {
    return null;
  }

  const stretchSpec = computeStretchGreetPhysics(reduceMotion);
  const unfoldSpec = computeHanjiScrollUnfoldPhysics(reduceMotion);
  const teaSpec = computeFirstTeaPhysics(reduceMotion);

  const handleSkip = () => {
    ctrlBox.controller.skipToMaru({
      reduceMotion,
      quietMode: quiet,
      audioEnabled,
      hapticsEnabled,
    });
  };

  const handlePetTouch = (touchX = PET_STAGE_BOUNDS.width * 0.5, touchY = PET_STAGE_BOUNDS.height * 0.5) => {
    const res = ctrlBox.controller.performFirstPet(touchX, touchY, PET_STAGE_BOUNDS, {
      reduceMotion,
      quietMode: quiet,
      audioEnabled,
      hapticsEnabled,
    });
    if (res.accepted && res.physics) {
      setPetPhysics(res.physics);
      setPetPulseKey((k) => k + 1);
    }
  };

  const handlePrimaryAction = () => {
    if (currentState.stepId === 'stretch_greet') {
      const greetRes = ctrlBox.controller.advanceFromGreet({
        reduceMotion,
        quietMode: quiet,
        audioEnabled,
        hapticsEnabled,
      });
      if (greetRes.accepted) {
        scrollUnfold.current?.setValue(1);
        stretchProg.current?.setValue(0);
      }
      return;
    }
    if (currentState.stepId === 'first_pet') {
      handlePetTouch(PET_STAGE_BOUNDS.width * 0.52, PET_STAGE_BOUNDS.height * 0.46);
      return;
    }
    const teaRes = ctrlBox.controller.offerFirstTea({
      reduceMotion,
      quietMode: quiet,
      audioEnabled,
      hapticsEnabled,
    });
    if (teaRes.accepted) {
      setTeaPulseKey((k) => k + 1);
    }
  };

  const AnimView = Animated?.View ?? View;

  const scrimAnimStyle = overlayOpacity.current ? { opacity: overlayOpacity.current } : undefined;
  const scrollAnimStyle = scrollUnfold.current
    ? reduceMotion
      ? {
          opacity: scrollUnfold.current.interpolate({
            inputRange: [0, 1],
            outputRange: [0.7, 1],
          }),
        }
      : {
          opacity: scrollUnfold.current.interpolate({
            inputRange: [0, 0.35, 1],
            outputRange: [0.35, 0.85, 1],
          }),
          transform: [
            {
              translateY: scrollUnfold.current.interpolate({
                inputRange: [0, 1],
                outputRange: [unfoldSpec.rollerTravelPx, 0],
              }),
            },
            {
              scaleY: scrollUnfold.current.interpolate({
                inputRange: [0, 1],
                outputRange: [0.95, 1],
              }),
            },
          ],
        }
    : undefined;

  const mongBodyTransform =
    !reduceMotion && stretchProg.current && petSquashProg.current && teaBounceProg.current
      ? currentState.stepId === 'stretch_greet'
        ? [
            {
              scaleX: stretchProg.current.interpolate({
                inputRange: [-0.45, 0, 1],
                outputRange: [1.05, 1, stretchSpec.stretchScaleX],
              }),
            },
            {
              scaleY: stretchProg.current.interpolate({
                inputRange: [-0.45, 0, 1],
                outputRange: [0.9524, 1, stretchSpec.stretchScaleY],
              }),
            },
          ]
        : currentState.stepId === 'first_pet'
          ? [
              {
                scaleX: petSquashProg.current.interpolate({
                  inputRange: [-0.35, 0, 1],
                  outputRange: [0.96, 1, petPhysics?.petPhysics.scaleX ?? 1.07],
                }),
              },
              {
                scaleY: petSquashProg.current.interpolate({
                  inputRange: [-0.35, 0, 1],
                  outputRange: [1.04, 1, petPhysics?.petPhysics.scaleY ?? 0.935],
                }),
              },
            ]
          : [
              {
                scaleX: teaBounceProg.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, teaSpec.bouncePhysics.bounceScaleX],
                }),
              },
              {
                scaleY: teaBounceProg.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [1, teaSpec.bouncePhysics.bounceScaleY],
                }),
              },
            ]
      : [];

  const leftEarAnimStyle =
    !reduceMotion && earPerkProg.current
      ? {
          transform: [
            {
              rotate: earPerkProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['-6deg', `${stretchSpec.earPerkDeg - 6}deg`],
              }),
            },
          ],
        }
      : undefined;

  const rightEarAnimStyle =
    !reduceMotion && earPerkProg.current
      ? {
          transform: [
            {
              rotate: earPerkProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['6deg', `${-stretchSpec.earPerkDeg + 6}deg`],
              }),
            },
          ],
        }
      : undefined;

  const rippleAnimStyle = inkRippleProg.current
    ? {
        opacity: inkRippleProg.current.interpolate({
          inputRange: [0, 0.25, 1],
          outputRange: [0, petPhysics?.inkRippleRing.peakOpacity ?? 0.72, 0],
        }),
        transform: reduceMotion
          ? []
          : [
              {
                scale: inkRippleProg.current.interpolate({
                  inputRange: [0, 1],
                  outputRange: [
                    petPhysics?.inkRippleRing.startScale ?? 0.78,
                    petPhysics?.inkRippleRing.endScale ?? 1.54,
                  ],
                }),
              },
            ],
      }
    : { opacity: 0 };

  const activeParticles =
    !reduceMotion && petPhysics ? petPhysics.petPhysics.particles : [];

  const primaryBtnBg =
    currentState.stepId === 'first_tea_to_maru'
      ? FIRST_MEETING_PALETTE.teaCta
      : FIRST_MEETING_PALETTE.sealCta;

  const showReaction =
    (currentState.stepId === 'first_pet' && currentState.petCompleted) ||
    (currentState.stepId === 'first_tea_to_maru' && currentState.teaOffered);

  const primaryA11yLabel =
    currentState.stepId === 'first_pet'
      ? tIn(activeLocale, 'phase8.onboarding.petZoneA11y')
      : currentState.stepId === 'first_tea_to_maru'
        ? tIn(activeLocale, 'phase8.onboarding.teaOfferA11y')
        : presentation.actionLabel;

  return (
    <AnimView
      style={[styles.scrim, scrimAnimStyle]}
      accessibilityLabel={tIn(activeLocale, 'phase8.onboarding.scrollA11y')}
      testID="phase3-onboarding-overlay"
    >
      <ScrollView
        style={styles.overlayScroll}
        contentContainerStyle={[
          styles.overlayScrollContent,
          { paddingTop: safeTop, paddingBottom: safeBottom },
        ]}
        bounces={false}
        showsVerticalScrollIndicator={false}
        testID="phase8-scroll-container"
      >
        <AnimView
          style={[styles.scrollWrap, scrollAnimStyle]}
          testID="phase8-first-meeting-scroll"
        >
          {/* Top wooden scroll roller */}
          <View style={styles.rollerRow} pointerEvents="none">
            <View style={styles.rollerCap} />
            <View style={styles.rollerBar} />
            <View style={styles.rollerCap} />
          </View>

          {/* Warm Hanji paper scroll body */}
          <View style={styles.paperBody} testID={`phase8-step-${currentState.stepId}`}>
            {/* Top bar: 3 quiet ink-brush dots + step meta + immediate 1-tap skip */}
            <View style={styles.headerRow}>
              <View style={styles.stepIndicatorRow}>
                <View style={styles.inkDotGroup}>
                  {FIRST_MEETING_STEP_IDS.map((sid, idx) => {
                    const active = idx === currentState.stepIndex;
                    const passed = idx < currentState.stepIndex;
                    return (
                      <View
                        key={sid}
                        style={[
                          styles.inkDot,
                          active && styles.inkDotActive,
                          passed && styles.inkDotPassed,
                        ]}
                      />
                    );
                  })}
                </View>
                <KText style={styles.stepMetaText} testID="phase8-step-meta">
                  {tIn(activeLocale, 'phase8.onboarding.stepMeta', {
                    step: presentation.stepNumber,
                    total: presentation.totalSteps,
                  })}
                </KText>
              </View>

              <Pressable
                onPress={handleSkip}
                disabled={currentState.phase === 'exiting'}
                style={styles.skipBtn}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase8.onboarding.skipA11y')}
                testID="phase3-onboarding-skip-btn"
              >
                <KText style={styles.skipBtnText}>{presentation.skipLabel}</KText>
              </Pressable>
            </View>

          <View style={styles.inkRule} />

          {/* Open living tactile Hanji stage (supports both tap and gentle finger stroke on Step 2) */}
          <View
            style={styles.stageContainer}
            onMoveShouldSetResponder={() =>
              currentState.stepId === 'first_pet' && !currentState.petCompleted && !quiet
            }
            onResponderMove={(evt) => {
              if (currentState.stepId !== 'first_pet') return;
              const lx = evt?.nativeEvent?.locationX ?? PET_STAGE_BOUNDS.width * 0.5;
              const ly = evt?.nativeEvent?.locationY ?? PET_STAGE_BOUNDS.height * 0.5;
              handlePetTouch(lx, ly);
            }}
          >
            {/* Expanding ink warmth ripple ring on Step 2 pet */}
            <AnimView
              pointerEvents="none"
              style={[styles.inkRippleRing, rippleAnimStyle]}
              testID="phase8-ink-ripple-ring"
            />

            {/* Up to 6 deterministic warm hanji particles */}
            {activeParticles.map((p, idx) => {
              const pv = particleProgs.current[idx];
              const pStyle = pv
                ? {
                    opacity: pv.interpolate({
                      inputRange: [0, 0.28, 1],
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
                    ],
                  }
                : { opacity: 0 };
              return (
                <AnimView
                  key={p.id}
                  pointerEvents="none"
                  style={[
                    styles.warmParticle,
                    {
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

            <Pressable
              onPress={(evt) => {
                const lx = evt?.nativeEvent?.locationX ?? PET_STAGE_BOUNDS.width * 0.5;
                const ly = evt?.nativeEvent?.locationY ?? PET_STAGE_BOUNDS.height * 0.5;
                if (currentState.stepId === 'first_pet') {
                  handlePetTouch(lx, ly);
                } else {
                  handlePrimaryAction();
                }
              }}
              style={styles.petTouchCircle}
              accessibilityRole="button"
              accessibilityLabel={
                currentState.stepId === 'first_pet'
                  ? tIn(activeLocale, 'phase8.onboarding.petZoneA11y')
                  : tIn(activeLocale, 'phase8.onboarding.mongVisualA11y')
              }
              testID="phase8-pet-touch-zone"
            >
              {/* Soft Hanji sunlit aura */}
              <View style={styles.stageWarmGlow} pointerEvents="none" />

              {/* Mongmangi ink-wash figure (stretch + ear perk + squash-stretch) */}
              <AnimView
                style={[styles.mongFigure, { transform: mongBodyTransform }]}
                pointerEvents="none"
                testID="phase8-mong-figure"
              >
                <View style={styles.earRow}>
                  <AnimView style={[styles.mongEar, styles.mongEarLeft, leftEarAnimStyle]} />
                  <AnimView style={[styles.mongEar, styles.mongEarRight, rightEarAnimStyle]} />
                </View>
                <View style={styles.mongHeadBody}>
                  <View style={styles.eyeRow}>
                    <View style={styles.mongEye} />
                    <View style={styles.mongEye} />
                  </View>
                  <View style={styles.cheekRow}>
                    <View style={styles.mongCheek} />
                    <View style={styles.mongCheek} />
                  </View>
                  <View style={styles.mongBellyPatch} />
                </View>
              </AnimView>

              {/* Step 3 warm celadon yuja teacup visual */}
              {currentState.stepId === 'first_tea_to_maru' && (
                <View style={styles.teaCupCluster} pointerEvents="none" testID="phase8-tea-cup-visual">
                  <View style={styles.teaSteamRow}>
                    <View style={styles.teaSteamWisp} />
                    <View style={styles.teaSteamWispTall} />
                  </View>
                  <View style={styles.teaCupVessel} />
                  <View style={styles.teaCupSaucer} />
                </View>
              )}
            </Pressable>
          </View>

          {/* Poetic serif title + calm body + live tactile reaction */}
          <View style={styles.copyBlock}>
            <KText style={styles.titleText} serif="title" testID="phase8-step-title">
              {presentation.title}
            </KText>
            <KText style={styles.bodyText} testID="phase8-step-body">
              {showReaction ? presentation.reactionLine : presentation.body}
            </KText>
            <KText style={styles.promptSubText} testID="phase8-step-prompt">
              {presentation.promptLabel}
            </KText>
          </View>

          {/* Generous >= 48dp primary tactile CTA */}
          <View style={styles.actionArea}>
            <Pressable
              onPress={handlePrimaryAction}
              disabled={
                currentState.phase === 'exiting' ||
                (currentState.stepId === 'first_pet' && currentState.petCompleted) ||
                (currentState.stepId === 'first_tea_to_maru' && currentState.teaOffered)
              }
              style={[styles.primaryBtn, { backgroundColor: primaryBtnBg }]}
              accessibilityRole="button"
              accessibilityLabel={primaryA11yLabel}
              testID="phase8-step-primary-btn"
            >
              <KText style={styles.primaryBtnText}>{presentation.actionLabel}</KText>
            </Pressable>

            <KText style={styles.calmFooterText} testID="phase8-calm-footer">
              {presentation.calmFooterNote}
            </KText>
          </View>
        </View>

        {/* Bottom wooden scroll roller */}
        <View style={styles.rollerRow} pointerEvents="none">
          <View style={styles.rollerCap} />
          <View style={styles.rollerBar} />
          <View style={styles.rollerCap} />
        </View>
      </AnimView>
      </ScrollView>
    </AnimView>
  );
}

const styles = StyleSheet.create({
  scrim: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 24,
    backgroundColor: FIRST_MEETING_PALETTE.scrim,
  },
  overlayScroll: {
    flex: 1,
    width: '100%',
  },
  overlayScrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  scrollWrap: {
    width: '100%',
    maxWidth: 380,
  },
  rollerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: -6,
  },
  rollerCap: {
    width: 14,
    height: 16,
    borderRadius: 4,
    backgroundColor: FIRST_MEETING_PALETTE.rollerCap,
  },
  rollerBar: {
    flex: 1,
    height: 12,
    backgroundColor: FIRST_MEETING_PALETTE.rollerWood,
  },
  paperBody: {
    backgroundColor: FIRST_MEETING_PALETTE.hanjiPaper,
    paddingHorizontal: 24,
    paddingTop: 14,
    paddingBottom: 22,
    gap: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  stepIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inkDotGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inkDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: FIRST_MEETING_PALETTE.inkDotInactive,
  },
  inkDotPassed: {
    backgroundColor: FIRST_MEETING_PALETTE.inkSub,
  },
  inkDotActive: {
    width: 18,
    backgroundColor: FIRST_MEETING_PALETTE.sealCta,
  },
  stepMetaText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: FIRST_MEETING_PALETTE.inkSub,
  },
  skipBtn: {
    minWidth: 48,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
  },
  skipBtnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: FIRST_MEETING_PALETTE.inkSub,
  },
  inkRule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: FIRST_MEETING_PALETTE.inkRule,
  },
  stageContainer: {
    height: 190,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  inkRippleRing: {
    position: 'absolute',
    width: 128,
    height: 128,
    borderRadius: 64,
    borderWidth: 2,
    borderColor: FIRST_MEETING_PALETTE.inkRipple,
    backgroundColor: 'rgba(214, 154, 74, 0.14)',
  },
  warmParticle: {
    position: 'absolute',
  },
  petTouchCircle: {
    width: 172,
    height: 172,
    minWidth: 164,
    minHeight: 164,
    borderRadius: 86,
    backgroundColor: FIRST_MEETING_PALETTE.hanjiStage,
    borderWidth: 1.5,
    borderColor: FIRST_MEETING_PALETTE.stageBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageWarmGlow: {
    position: 'absolute',
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: 'rgba(232, 185, 120, 0.18)',
  },
  mongFigure: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  earRow: {
    flexDirection: 'row',
    gap: 28,
    marginBottom: -10,
  },
  mongEar: {
    width: 18,
    height: 28,
    borderRadius: 9,
    backgroundColor: FIRST_MEETING_PALETTE.mongBody,
  },
  mongEarLeft: {
    transform: [{ rotate: '-10deg' }],
  },
  mongEarRight: {
    transform: [{ rotate: '10deg' }],
  },
  mongHeadBody: {
    width: 80,
    height: 76,
    borderRadius: 40,
    backgroundColor: FIRST_MEETING_PALETTE.mongBody,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 8,
  },
  eyeRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 4,
  },
  mongEye: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: FIRST_MEETING_PALETTE.hanjiPaper,
  },
  cheekRow: {
    flexDirection: 'row',
    gap: 32,
    marginBottom: 4,
  },
  mongCheek: {
    width: 9,
    height: 5,
    borderRadius: 3,
    backgroundColor: FIRST_MEETING_PALETTE.mongCheek,
    opacity: 0.72,
  },
  mongBellyPatch: {
    width: 34,
    height: 20,
    borderRadius: 12,
    backgroundColor: FIRST_MEETING_PALETTE.mongBelly,
    opacity: 0.9,
  },
  teaCupCluster: {
    position: 'absolute',
    bottom: 16,
    right: 18,
    alignItems: 'center',
  },
  teaSteamRow: {
    flexDirection: 'row',
    gap: 4,
    marginBottom: 2,
  },
  teaSteamWisp: {
    width: 3,
    height: 8,
    borderRadius: 2,
    backgroundColor: FIRST_MEETING_PALETTE.teaGlow,
    opacity: 0.65,
  },
  teaSteamWispTall: {
    width: 3,
    height: 11,
    borderRadius: 2,
    backgroundColor: FIRST_MEETING_PALETTE.teaGlow,
    opacity: 0.5,
  },
  teaCupVessel: {
    width: 28,
    height: 18,
    borderBottomLeftRadius: 12,
    borderBottomRightRadius: 12,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    backgroundColor: FIRST_MEETING_PALETTE.teaCta,
  },
  teaCupSaucer: {
    width: 36,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
    backgroundColor: FIRST_MEETING_PALETTE.rollerWood,
  },
  copyBlock: {
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 4,
  },
  titleText: {
    fontFamily: SERIF,
    fontSize: 20,
    color: FIRST_MEETING_PALETTE.ink,
    textAlign: 'center',
    letterSpacing: track.serif(20),
  },
  bodyText: {
    fontFamily: SANS,
    fontSize: 14,
    lineHeight: 22,
    color: FIRST_MEETING_PALETTE.ink,
    textAlign: 'center',
  },
  promptSubText: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: FIRST_MEETING_PALETTE.inkSub,
    textAlign: 'center',
  },
  actionArea: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 4,
  },
  primaryBtn: {
    width: '100%',
    minWidth: 180,
    minHeight: 50,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  primaryBtnText: {
    fontFamily: SANS,
    fontSize: 15,
    fontWeight: '700',
    color: FIRST_MEETING_PALETTE.ctaText,
  },
  calmFooterText: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: FIRST_MEETING_PALETTE.inkSub,
    textAlign: 'center',
  },
});
