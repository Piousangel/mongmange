// Phase 8 First-Meeting Hanji Scroll 30s Tactile Onboarding Overlay.
// - Non-form Hanji scroll presentation (zero stacked form boxes, zero login/permission popups).
// - 3 tactile steps: (1) Stretch & Ear Perk Greet -> (2) First Pet & Ink Warmth Ripple (brush_pet)
//   -> (3) First Warm Yuja Tea & Smooth Scroll Exit Fade onto Maru (tea_pour).
// - 100% useNativeDriver: true, >= 48dp touch targets, AAA WCAG contrast, reduceMotion & quietMode
//   compliant, 0ms K3 109 crisis halt, and complete Animated/timer cleanup on unmount.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_DURATIONS,
  MIDS_RADIUS,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../design-system';
import { getLocale, tIn, type Locale } from '../i18n';
import {
  getPhaseBMaruSource,
  resolvePhaseBFriendPortraitSource,
} from '../ui/motion/dioramaR4Assets';
import {
  resolvePhaseCLivingAsset,
  resolvePhaseCSealMiniSourceBySealId,
} from '../ui/motion/phaseCLivingAssets';
import {
  getSafeExpoStatusBar,
  getSafeStatusBar,
  setSafeStatusBarStyle,
} from '../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../ui/type';
import {
  V42_NICKNAME_MAX_CHARS,
  createActionTapLock,
  sanitizeOwnerNickname,
} from './v42Journey';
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

function buildFirstMeetingPalette(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  return {
    scrim: colors.surface.inkwell.hex,
    hanjiPaper: colors.surface.ribbonSolid.hex,
    hanjiStage: colors.surface.paper.hex,
    stageBorder: colors.border.default.hex,
    rollerWood: colors.ambient.scrollRollerWood.hex,
    rollerCap: colors.ambient.scrollRollerCap.hex,
    rollerHighlight: colors.border.sealInner.hex,
    ink: colors.ink.primary.hex,
    inkSub: colors.ink.secondary.hex,
    inkDotInactive: colors.border.default.hex,
    inkRule: colors.border.rule.hex,
    sealCta: colors.accent.vermilion.hex,
    teaCta: colors.accent.pine.hex,
    ctaText: colors.ink.onAccent.hex,
    inkRipple: colors.accent.ember.hex,
    inkRippleWash: colors.ambient.scrollRippleWash.hex,
    stageWarmGlow: colors.ambient.scrollStageAura.hex,
    tailWisp: colors.ambient.recoilInkWisp.hex,
  } as const;
}

const FIRST_MEETING_PALETTES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildFirstMeetingPalette>>
> = {
  light: buildFirstMeetingPalette('light'),
  dark: buildFirstMeetingPalette('dark'),
};

export const FIRST_MEETING_PALETTE = FIRST_MEETING_PALETTES_BY_THEME.light;

export interface FirstMeetingScrollOverlayProps {
  readonly storage: KeyValueStore;
  readonly choreographer?: RitualChoreographer | null;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly now?: () => number;
  readonly initialNickname?: string;
  readonly onLanternLit?: () => void;
  readonly onSaveNickname?: (nickname: string) => void;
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

export function FirstMeetingScrollOverlay({
  storage,
  choreographer = null,
  locale,
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  now,
  initialNickname = '',
  onLanternLit,
  onSaveNickname,
  onApplyFirstPet,
  onApplyFirstTea,
  onComplete,
}: FirstMeetingScrollOverlayProps) {
  const insets = useSafeAreaInsets();
  const midsTheme = getMidsTheme(themeMode);
  const motionSpec = resolveMidsMotionSpec('scrollUnfold', { reduceMotion, quietMode: quiet });
  const pressedStyle = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedMotionStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedStyle.opacity,
          transform: !reduceMotion ? [{ scale: pressedStyle.scale }] : undefined,
        }
      : undefined;
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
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
  const [lanternLit, setLanternLit] = useState(false);
  const [nicknameDraft, setNicknameDraft] = useState(initialNickname);
  const tapLockRef = useRef(createActionTapLock(350));
  const lanternTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lanternGlowProg = useRef<Animated.Value | null>(makeAnimVal(0));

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
  // P1-3: Step 1 starts in a genuinely dark 2300K attic theme until the hanji lantern is lit
  const isDarkLanternStep = currentState.stepId === 'stretch_greet' && !lanternLit;
  const effectiveThemeMode: MidsThemeMode = isDarkLanternStep ? 'dark' : midsTheme.mode;
  const activePalette = FIRST_MEETING_PALETTES_BY_THEME[effectiveThemeMode];
  const styles = FIRST_MEETING_STYLES_BY_THEME[effectiveThemeMode];
  const wasActiveSessionRef = useRef<boolean>(!quiet && !currentState.completed);
  const SafeStatusBar = getSafeStatusBar();
  const SafeExpoStatusBar = getSafeExpoStatusBar();

  // R2-P1-1: Ensure pure-white status bar icons over Step 1 dark 2300K attic and restore dark icons afterward
  useEffect(() => {
    if (isDarkLanternStep && !quiet) {
      setSafeStatusBarStyle('light-content', true);
      return () => {
        setSafeStatusBarStyle('dark-content', true);
      };
    }
    setSafeStatusBarStyle('dark-content', true);
    return () => undefined;
  }, [isDarkLanternStep, quiet]);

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
  const tailSwayProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const sealSettleProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const particleProgs = useRef<readonly (Animated.Value | null)[]>(
    Array.from({ length: MAX_PET_PARTICLES }, () => makeAnimVal(0)),
  );

  // StrictMode-safe mount reactivation & complete lifecycle cleanup on unmount
  useEffect(() => {
    const ctrl = ctrlBox.controller;
    ctrl.reactivate();
    return () => {
      if (lanternTimerRef.current) {
        clearTimeout(lanternTimerRef.current);
        lanternTimerRef.current = null;
      }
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
    const tailVal = tailSwayProg.current;
    if (quiet) {
      return () => undefined;
    }
    if (currentState.stepId !== 'stretch_greet') {
      // Ensure settled scroll (opacity=1, translateY=0, scaleY=1) on Step 2/3 resume or fast Step 1 tap (< 520ms)
      unfoldVal?.setValue(1);
      stretchVal?.setValue(0);
      return () => undefined;
    }
    if (!unfoldVal || !stretchVal || !earVal || !tailVal || typeof Animated?.sequence !== 'function') {
      unfoldVal?.setValue(1);
      return () => undefined;
    }

    const unfoldPhys = computeHanjiScrollUnfoldPhysics(reduceMotion);
    const stretchPhys = computeStretchGreetPhysics(reduceMotion);
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);

    unfoldVal.setValue(0);
    stretchVal.setValue(0);
    earVal.setValue(0);
    tailVal.setValue(0);

    const stretchStartDelayMs = unfoldPhys.arc.anticipation.durationMs + MIDS_DURATIONS.scrollStretchDelay;
    const earStartDelayMs = stretchStartDelayMs + stretchPhys.earDelayMs;
    const tailStartDelayMs = earStartDelayMs + MIDS_DURATIONS.anticipationSoft;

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
            Animated.delay(stretchStartDelayMs),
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
            Animated.delay(earStartDelayMs),
            Animated.timing(earVal, {
              toValue: 1,
              duration: MIDS_DURATIONS.scrollEarPerkRise,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(earVal, {
              toValue: 0.35,
              duration: MIDS_DURATIONS.scrollEarPerkSettle,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
          Animated.sequence([
            Animated.delay(tailStartDelayMs),
            Animated.timing(tailVal, {
              toValue: 1,
              duration: MIDS_DURATIONS.tailRecoilSettle,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(tailVal, {
              toValue: 0.25,
              duration: MIDS_DURATIONS.settleSoft,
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

    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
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

  // Step 3 seal settle animation when arriving at first_tea_to_maru
  useEffect(() => {
    const sv = sealSettleProg.current;
    if (quiet || currentState.stepId !== 'first_tea_to_maru' || !sv || typeof Animated?.timing !== 'function') {
      sv?.setValue(0);
      return () => undefined;
    }
    sv.setValue(0);
    const easeOut = resolveMidsEasingFn('sealPress', Easing);
    const anim = Animated.timing(sv, {
      toValue: 1,
      duration: reduceMotion ? MIDS_DURATIONS.reducedFade : MIDS_DURATIONS.settleSeal,
      easing: easeOut,
      useNativeDriver: true,
    });
    const unregister = ctrlBox.controller.registerStopHandle(() => anim.stop());
    anim.start();
    return () => {
      unregister();
      anim.stop();
    };
  }, [ctrlBox, currentState.stepId, quiet, reduceMotion]);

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
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    const teaRiseMs = reduceMotion
      ? Math.round(teaPhys.exitFadeDurationMs * 0.45)
      : MIDS_DURATIONS.scrollTeaBounceRise;
    const teaSettleMs = reduceMotion
      ? Math.round(teaPhys.exitFadeDurationMs * 0.55)
      : MIDS_DURATIONS.scrollTeaBounceSettle;
    const exitDelayMs = reduceMotion
      ? MIDS_DURATIONS.scrollExitDelayReduced
      : MIDS_DURATIONS.scrollExitDelayNormal;
    const exitFadeDurationMs = Math.max(
      MIDS_DURATIONS.scrollExitFadeMin,
      teaPhys.exitFadeDurationMs - exitDelayMs,
    );
    teaVal.setValue(0);

    const anim = Animated.parallel([
      Animated.sequence([
        Animated.timing(teaVal, {
          toValue: 1,
          duration: teaRiseMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(teaVal, {
          toValue: 0,
          duration: teaSettleMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.delay(exitDelayMs),
        Animated.timing(ovVal, {
          toValue: 0,
          duration: exitFadeDurationMs,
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
    onSaveNickname?.(sanitizeOwnerNickname(nicknameDraft, activeLocale));
    ctrlBox.controller.skipToMaru({
      reduceMotion,
      quietMode: quiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
  };

  const handlePetTouch = (touchX = PET_STAGE_BOUNDS.width * 0.5, touchY = PET_STAGE_BOUNDS.height * 0.5) => {
    onSaveNickname?.(sanitizeOwnerNickname(nicknameDraft, activeLocale));
    const res = ctrlBox.controller.performFirstPet(touchX, touchY, PET_STAGE_BOUNDS, {
      reduceMotion,
      quietMode: quiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    if (res.accepted && res.physics) {
      setPetPhysics(res.physics);
      setPetPulseKey((k) => k + 1);
    }
  };

  const handlePrimaryAction = () => {
    if (!tapLockRef.current.tryAcquire(`onboarding:${currentState.stepId}`)) return;
    if (currentState.stepId === 'stretch_greet') {
      setLanternLit(true);
      onLanternLit?.();
      const lVal = lanternGlowProg.current;
      if (lVal && typeof Animated?.timing === 'function') {
        const lanternAnim = Animated.timing(lVal, {
          toValue: 1,
          duration: reduceMotion ? MIDS_DURATIONS.reducedFade : MIDS_DURATIONS.lanternFadeIn,
          easing: resolveMidsEasingFn('hanjiOut', Easing),
          useNativeDriver: true,
        });
        ctrlBox.controller.registerStopHandle(() => lanternAnim.stop());
        lanternAnim.start();
      }
      const greetRes = ctrlBox.controller.advanceFromGreet({
        reduceMotion,
        quietMode: quiet,
        audioEnabled,
        hapticsEnabled: effectiveHaptics,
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
      hapticsEnabled: effectiveHaptics,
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

  const tailAnimStyle =
    !reduceMotion && tailSwayProg.current
      ? {
          transform: [
            {
              rotate: tailSwayProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['-10deg', '16deg'],
              }),
            },
          ],
        }
      : undefined;

  const earTiltAnimStyle =
    !reduceMotion && earPerkProg.current
      ? {
          transform: [
            {
              rotate: earPerkProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${Math.round(stretchSpec.earPerkDeg * 0.25)}deg`],
              }),
            },
          ],
        }
      : undefined;

  const colophonSealAnimStyle = sealSettleProg.current
    ? reduceMotion
      ? {
          opacity: sealSettleProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [0.4, 0.92],
          }),
        }
      : {
          opacity: sealSettleProg.current.interpolate({
            inputRange: [0, 0.4, 1],
            outputRange: [0, 0.9, 0.94],
          }),
          transform: [
            {
              scale: sealSettleProg.current.interpolate({
                inputRange: [0, 0.7, 1],
                outputRange: [1.22, 0.94, 1],
              }),
            },
            { rotate: '-5deg' },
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
      ? activePalette.teaCta
      : activePalette.sealCta;

  const showReaction =
    (currentState.stepId === 'first_pet' && currentState.petCompleted) ||
    (currentState.stepId === 'first_tea_to_maru' && currentState.teaOffered);

  const primaryA11yLabel =
    currentState.stepId === 'first_pet'
      ? tIn(activeLocale, 'phase8.onboarding.petZoneA11y')
      : currentState.stepId === 'first_tea_to_maru'
        ? tIn(activeLocale, 'phase8.onboarding.teaOfferA11y')
        : tIn(activeLocale, 'v42.onboarding.step1Action');

  const v42StepTitle =
    currentState.stepId === 'stretch_greet'
      ? tIn(activeLocale, 'v42.onboarding.step1Title')
      : currentState.stepId === 'first_pet'
        ? tIn(activeLocale, 'v42.onboarding.step2Title')
        : tIn(activeLocale, 'v42.onboarding.step3Title');

  const v42StepBody =
    currentState.stepId === 'stretch_greet'
      ? lanternLit
        ? tIn(activeLocale, 'v42.onboarding.step1Lit')
        : tIn(activeLocale, 'v42.onboarding.step1Prompt')
      : currentState.stepId === 'first_pet'
        ? showReaction
          ? presentation.reactionLine
          : tIn(activeLocale, 'v42.onboarding.step2Body')
        : showReaction
          ? presentation.reactionLine
          : presentation.body;

  const v42StepAction =
    currentState.stepId === 'stretch_greet'
      ? tIn(activeLocale, 'v42.onboarding.step1Action')
      : currentState.stepId === 'first_pet'
        ? tIn(activeLocale, 'v42.onboarding.step2Action')
        : tIn(activeLocale, 'v42.onboarding.step3Action');

  const lanternGlowStyle = lanternGlowProg.current
    ? {
        opacity: lanternGlowProg.current.interpolate({
          inputRange: [0, 1],
          outputRange: [0.35, 1],
        }),
      }
    : undefined;

  return (
    <AnimView
      style={[styles.scrim, scrimAnimStyle]}
      accessibilityLabel={tIn(activeLocale, 'phase8.onboarding.scrollA11y')}
      testID="phase3-onboarding-overlay"
    >
      {isDarkLanternStep && !quiet && SafeExpoStatusBar && (
        <SafeExpoStatusBar style="light" />
      )}
      {isDarkLanternStep && !quiet && SafeStatusBar && (
        <SafeStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      )}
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
            <View style={styles.rollerBar}>
              <View style={styles.rollerHighlight} />
            </View>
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
                style={({ pressed }) => [styles.skipBtn, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase8.onboarding.skipA11y')}
                testID="phase3-onboarding-skip-btn"
              >
                <KText style={styles.skipBtnText}>{tIn(activeLocale, 'v42.onboarding.skipShort')}</KText>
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

            {/* Step 3 3D mini wax seal colophon emblem (P2-1: zero flat CSS circle/box) */}
            {currentState.stepId === 'first_tea_to_maru' && (
              <AnimView
                style={[styles.colophonSealWrap, colophonSealAnimStyle]}
                pointerEvents="none"
                testID="phase8-colophon-seal"
              >
                <Image
                  source={resolvePhaseCSealMiniSourceBySealId('seal_season_first_breeze')}
                  style={styles.miniSealImg}
                  resizeMode="cover"
                  accessibilityIgnoresInvertColors
                />
                <KText style={styles.colophonSealText} serif="title">
                  {tIn(activeLocale, 'phase8.onboarding.sealColophon')}
                </KText>
              </AnimView>
            )}

            {/* Step 3 3D mini tea seal medallion (P2-1: unified 3D wax craft, preserves teaGlyph a11y) */}
            {currentState.stepId === 'first_tea_to_maru' && (
              <View style={styles.teaCupCluster} pointerEvents="none" testID="phase8-tea-cup-visual">
                <View style={styles.teaSealMedallion}>
                  <Image
                    source={resolvePhaseCSealMiniSourceBySealId('seal_tea_first_cup')}
                    style={styles.miniSealImg}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                  <KText style={styles.teaSealGlyph} serif="title">
                    {tIn(activeLocale, 'phase8.onboarding.teaGlyph')}
                  </KText>
                </View>
              </View>
            )}

            {/* P1-3: Warm 2300K hanji lantern orb on Step 1 dark attic */}
            {currentState.stepId === 'stretch_greet' && (
              <AnimView
                style={[styles.lanternOrbWrap, lanternGlowStyle]}
                pointerEvents="none"
                testID="v42-onboarding-lantern-orb"
              >
                <View style={styles.lanternOrbHalo} />
                <View style={styles.lanternOrbCore} />
              </AnimView>
            )}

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
              style={({ pressed }) => [styles.petTouchCircle, pressedMotionStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={
                currentState.stepId === 'first_pet'
                  ? tIn(activeLocale, 'phase8.onboarding.petZoneA11y')
                  : tIn(activeLocale, 'phase8.onboarding.mongVisualA11y')
              }
              testID="phase8-pet-touch-zone"
            >
              {/* Soft Hanji sunlit aura (brightens warmly on Step 1 lantern lighting) */}
              <AnimView style={[styles.stageWarmGlow, lanternGlowStyle]} pointerEvents="none" />

              {/* P1-3: Unified 3D wool-felt portraits across all 3 steps (zero 2D -> 3D discontinuity) */}
              <AnimView
                style={[styles.mongPortraitWrap, { transform: mongBodyTransform }]}
                pointerEvents="none"
                testID="phase8-mong-figure"
              >
                <AnimView style={[styles.mongPortraitCrop, earTiltAnimStyle]}>
                  <Image
                    source={
                      currentState.stepId === 'first_tea_to_maru'
                        ? resolvePhaseCLivingAsset('maru_pose_happy_tea_9x16').source
                        : currentState.stepId === 'first_pet'
                          ? resolvePhaseBFriendPortraitSource('mongmang')
                          : getPhaseBMaruSource('night')
                    }
                    style={styles.mongTeaPortraitImage}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                    testID="phase8-mong-portrait-img"
                  />
                </AnimView>
                <AnimView
                  style={[styles.mongTailFlourish, tailAnimStyle]}
                  testID="phase8-mong-tail"
                />
                {showReaction && (
                  <View style={styles.reactionWarmRing} testID="phase8-mong-smile-eyes" />
                )}
              </AnimView>
            </Pressable>
          </View>

          {/* Poetic serif title + calm body + live tactile reaction + v4.2 Day 0 3-step extensions */}
          <View
            style={styles.copyBlock}
            testID={
              currentState.stepId === 'stretch_greet'
                ? 'v42-onboarding-step-lantern'
                : currentState.stepId === 'first_pet'
                  ? 'v42-onboarding-step-nickname'
                  : 'v42-onboarding-step-tea-rule'
            }
          >
            <KText style={styles.titleText} serif="title" testID="phase8-step-title">
              {v42StepTitle}
            </KText>
            <KText style={styles.bodyText} testID="phase8-step-body">
              {v42StepBody}
            </KText>
            {currentState.stepId === 'first_pet' && (
              <TextInput
                value={nicknameDraft}
                onChangeText={(txt) => setNicknameDraft(Array.from(txt).slice(0, V42_NICKNAME_MAX_CHARS).join(''))}
                maxLength={V42_NICKNAME_MAX_CHARS}
                placeholder={tIn(activeLocale, 'v42.onboarding.nicknamePlaceholder')}
                placeholderTextColor={activePalette.inkSub}
                accessibilityLabel={tIn(activeLocale, 'v42.onboarding.nicknameA11y')}
                style={styles.nicknameInput}
                testID="v42-onboarding-nickname-input"
              />
            )}
            {currentState.stepId === 'first_tea_to_maru' && (
              <View style={styles.v42RuleBox}>
                <KText style={styles.v42RuleText} serif="title">
                  {tIn(activeLocale, 'v42.onboarding.step3Rule')}
                </KText>
                <KText style={styles.v42SealAwardText}>
                  {tIn(activeLocale, 'v42.onboarding.step3SealAward')}
                </KText>
              </View>
            )}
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
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: primaryBtnBg },
                pressedMotionStyle(pressed),
              ]}
              accessibilityRole="button"
              accessibilityLabel={primaryA11yLabel}
              testID="phase8-step-primary-btn"
            >
              <KText style={styles.primaryBtnText}>{v42StepAction}</KText>
            </Pressable>
          </View>
        </View>

        {/* Bottom wooden scroll roller */}
        <View style={styles.rollerRow} pointerEvents="none">
          <View style={styles.rollerCap} />
          <View style={styles.rollerBar}>
            <View style={styles.rollerHighlight} />
          </View>
          <View style={styles.rollerCap} />
        </View>
      </AnimView>
      </ScrollView>
    </AnimView>
  );
}

function createFirstMeetingStyles(mode: MidsThemeMode) {
  const palette = FIRST_MEETING_PALETTES_BY_THEME[mode];
  return StyleSheet.create({
    scrim: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 24,
      backgroundColor: palette.scrim,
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
      backgroundColor: palette.rollerCap,
    },
    rollerBar: {
      flex: 1,
      height: 12,
      backgroundColor: palette.rollerWood,
      justifyContent: 'center',
      paddingHorizontal: 6,
    },
    rollerHighlight: {
      height: 2,
      backgroundColor: palette.rollerHighlight,
      opacity: 0.45,
    },
    paperBody: {
      backgroundColor: palette.hanjiPaper,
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
      backgroundColor: palette.inkDotInactive,
    },
    inkDotPassed: {
      backgroundColor: palette.inkSub,
    },
    nicknameInput: {
      width: '100%',
      minHeight: 44,
      borderRadius: MIDS_RADIUS.chip,
      borderWidth: 1,
      borderColor: palette.stageBorder,
      backgroundColor: palette.hanjiStage,
      paddingHorizontal: 14,
      paddingVertical: 8,
      fontFamily: SANS,
      fontSize: 14,
      color: palette.ink,
      textAlign: 'center',
    },
    v42RuleBox: {
      alignItems: 'center',
      gap: 4,
      paddingVertical: 4,
    },
    v42RuleText: {
      fontFamily: SERIF,
      fontSize: 14,
      color: palette.ink,
      textAlign: 'center',
    },
    v42SealAwardText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: palette.sealCta,
      textAlign: 'center',
    },
    inkDotActive: {
      width: 18,
      backgroundColor: palette.sealCta,
    },
    stepMetaText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: palette.inkSub,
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
      color: palette.inkSub,
    },
    inkRule: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: palette.inkRule,
    },
    stageContainer: {
      height: 204,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    inkRippleRing: {
      position: 'absolute',
      width: 146,
      height: 146,
      borderRadius: 73,
      borderWidth: 2,
      borderColor: palette.inkRipple,
      backgroundColor: palette.inkRippleWash,
    },
    warmParticle: {
      position: 'absolute',
    },
    petTouchCircle: {
      width: 168,
      height: 168,
      minWidth: 164,
      minHeight: 164,
      borderRadius: 84,
      backgroundColor: palette.hanjiStage,
      borderWidth: 1.5,
      borderColor: palette.stageBorder,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    stageWarmGlow: {
      position: 'absolute',
      width: 152,
      height: 152,
      borderRadius: 76,
      backgroundColor: palette.stageWarmGlow,
    },
    mongPortraitWrap: {
      width: 164,
      height: 164,
      alignItems: 'center',
      justifyContent: 'center',
      position: 'relative',
    },
    mongPortraitCrop: {
      width: 164,
      height: 164,
      borderRadius: 82,
      overflow: 'hidden',
      position: 'relative',
    },
    mongPortraitImage: {
      position: 'absolute',
      left: -32,
      top: -54,
      width: 820,
      height: 230,
    },
    mongTeaPortraitImage: {
      position: 'absolute',
      left: 0,
      top: 0,
      width: '100%',
      height: '100%',
    },
    mongTailFlourish: {
      position: 'absolute',
      right: 12,
      bottom: 24,
      width: 10,
      height: 10,
      borderRadius: 5,
      backgroundColor: palette.tailWisp,
      opacity: 0.45,
    },
    reactionWarmRing: {
      position: 'absolute',
      top: 4,
      right: 4,
      bottom: 4,
      left: 4,
      borderRadius: 78,
      borderWidth: 2,
      borderColor: palette.inkRipple,
      opacity: 0.65,
    },
    colophonSealWrap: {
      position: 'absolute',
      top: 4,
      left: 10,
      width: 40,
      height: 40,
      borderRadius: MIDS_RADIUS.pill,
      overflow: 'hidden',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 4,
    },
    miniSealImg: {
      width: '100%',
      height: '100%',
      borderRadius: MIDS_RADIUS.pill,
    },
    colophonSealText: {
      position: 'absolute',
      bottom: 2,
      fontFamily: SERIF,
      fontSize: 9,
      fontWeight: '700',
      color: palette.ctaText,
      opacity: 0,
    },
    teaCupCluster: {
      position: 'absolute',
      bottom: 4,
      right: 10,
      alignItems: 'center',
      zIndex: 4,
    },
    teaSealMedallion: {
      width: 42,
      height: 42,
      borderRadius: MIDS_RADIUS.pill,
      overflow: 'hidden',
      justifyContent: 'center',
      alignItems: 'center',
    },
    teaSealGlyph: {
      position: 'absolute',
      fontFamily: SERIF,
      fontSize: 11,
      fontWeight: '700',
      color: palette.ctaText,
      opacity: 0,
    },
    lanternOrbWrap: {
      position: 'absolute',
      top: 6,
      right: 14,
      width: 44,
      height: 44,
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 5,
    },
    lanternOrbHalo: {
      position: 'absolute',
      width: 44,
      height: 44,
      borderRadius: 22,
      backgroundColor: palette.stageWarmGlow,
    },
    lanternOrbCore: {
      width: 20,
      height: 24,
      borderRadius: 10,
      backgroundColor: palette.inkRipple,
    },
    copyBlock: {
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 4,
    },
    titleText: {
      fontFamily: SERIF,
      fontSize: 20,
      color: palette.ink,
      textAlign: 'center',
      letterSpacing: track.serif(20),
    },
    bodyText: {
      fontFamily: SANS,
      fontSize: 14,
      lineHeight: 22,
      color: palette.ink,
      textAlign: 'center',
    },
    promptSubText: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: palette.inkSub,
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
      borderRadius: MIDS_RADIUS.action,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 22,
    },
    primaryBtnText: {
      fontFamily: SANS,
      fontSize: 15,
      fontWeight: '700',
      color: palette.ctaText,
    },
  });
}

const FIRST_MEETING_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof createFirstMeetingStyles>>
> = {
  light: createFirstMeetingStyles('light'),
  dark: createFirstMeetingStyles('dark'),
};
