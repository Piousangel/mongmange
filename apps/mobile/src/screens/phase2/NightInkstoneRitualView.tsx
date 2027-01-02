// Phase 2 밤 비-폼 벼루/한지 리추얼 화면(NightInkstoneRitualView) — MIDS v1.0 SSOT 실배선.
// - 100% MIDS v1.0 토큰(MIDS_COLORS · MIDS_SPACING · MIDS_RADIUS · MIDS_TYPOGRAPHY · MIDS_COMPONENT_STATES)
//   및 3단계 연출 아크(Anticipation 0.96 -> Impact 부피보존 스쿼시&스트레치 + 동심 파동 + 붓잔상 -> Settle 온기 안착).
// - 0-폼 불변식: 벼루 위 카드 스택 0건 · 선형 진척 바 0건 · 동그라미 라디오 0건 · 밤 결제 배너 0건.
// - PIL 실측 좌표 기반 5원석 · 중앙 벼루 1:1 직접 터치(중심 편차 <= 1px, 전 터치 타깃 >= 44×44px).
// - K3 109 위기안전 0ms 동기 fail-closed 가드: 입력/제출 즉시 감지 · 저장 0건 · 모든 애니메이션/파동 즉시 정지.
// - React 19 StrictMode 이중 마운트 안전 · reduceMotion Frame-0 플래시 0 · quietMode 무음 · 이중 햅틱 0.
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Linking,
  Platform,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_ELEVATION,
  MIDS_RADIUS,
  MIDS_SPACING,
  MIDS_TOUCH_MIN,
  MIDS_TYPOGRAPHY,
  getMidsStateStyle,
  getMidsStoneInk,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  toMidsAnimatedSpringConfig,
  type MidsComponentState,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  INK_STONE_CATALOG,
  INK_STONE_IDS,
  NIGHT_GRIND_MAX_STROKES,
  V42_WHISPER_MAX_CHARS,
  buildEveningPromptFromPhase1,
  buildNightContinuityPrompt,
  computeNightKeyboardPanDp,
  evaluateNightWhisperDraftV42,
  evaluateNightWhisperSafety,
  ritualChoreographer,
  type InkStoneId,
  type NightRitualEntry,
  type Phase1RaisingState,
  type RitualChoreographer,
} from '../../raising';
import {
  DiurnalAtmosphereBreathLayer,
  InkGrindLivingTrailLayer,
} from '../../raising/LivingStagingOverlay';
import { useLivingMotion } from '../../raising/useLivingMotion';
import { trackKeyboardLift } from '../../ui/BottomSheet/keyboardLift';
import { DioramaStageHost } from '../../ui/motion/DioramaStageHost';
import {
  PHASE_B_PORTRAIT_DIMENSIONS,
  getR4DioramaStageLayers,
} from '../../ui/motion/dioramaR4Assets';
import {
  ReanimatedView,
  safeWithTiming,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { MIDS_DURATIONS } from '../../design-system';
import { getSafeKeyboard, getSafeStatusBar } from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon } from '../../ui/v4/MongmangOssIcons';
import { PlushPressable } from '../../ui/v4/PlushPressable';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';
import {
  InkstoneWatercolorBloomLayer,
  NightLanternBreathLayer,
} from './AmbientCraftLayers';
import {
  NIGHT_INKWELL_ART_RECT,
  NIGHT_STONE_ART_POINTS,
  getPhase2SceneSource,
  mapArtPointToCoverViewport,
} from './phase2Assets';
import { phase2Sensory } from './phase2Sensory';

export interface NightInkstoneRitualViewProps {
  readonly raisingState: Phase1RaisingState;
  readonly selectedStone: InkStoneId;
  readonly initialGrindStrokes?: number;
  readonly initialWhisperText?: string;
  readonly initialShowK3?: boolean;
  readonly initialKeyboardLiftPx?: number;
  readonly ownerNickname?: string;
  readonly nightEntries?: readonly NightRitualEntry[];
  readonly nowMs?: number;
  readonly tzOffsetMin?: number;
  readonly quiet?: boolean;
  readonly quietRestMode?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly isSubmitting?: boolean;
  readonly ritualError?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly choreographer?: RitualChoreographer;
  readonly locale?: Locale;
  readonly onSelectStone: (stoneId: InkStoneId) => void;
  readonly onCompleteRitual: (payload: {
    readonly stoneId: InkStoneId;
    readonly grindStrokes: number;
    readonly whisperText: string;
  }) => void;
  readonly onCrisisTriggered?: () => void;
  readonly onBackToMaru: () => void;
}

const STONE_NAME_KEY: Readonly<Record<InkStoneId, `phase2.stone.${InkStoneId}`>> = {
  ochre: 'phase2.stone.ochre',
  celadon: 'phase2.stone.celadon',
  vermilion: 'phase2.stone.vermilion',
  indigo: 'phase2.stone.indigo',
  silver: 'phase2.stone.silver',
};

const STONE_MOOD_KEY: Readonly<Record<InkStoneId, `phase2.stoneMood.${InkStoneId}`>> = {
  ochre: 'phase2.stoneMood.ochre',
  celadon: 'phase2.stoneMood.celadon',
  vermilion: 'phase2.stoneMood.vermilion',
  indigo: 'phase2.stoneMood.indigo',
  silver: 'phase2.stoneMood.silver',
};

const DEFAULT_LIGHT_COLORS = MIDS_COLORS.light;

function makeAnimValue(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

export function NightInkstoneRitualView({
  raisingState,
  selectedStone,
  initialGrindStrokes = 0,
  initialWhisperText = '',
  initialShowK3 = false,
  initialKeyboardLiftPx = 0,
  ownerNickname,
  nightEntries = [],
  nowMs,
  tzOffsetMin = 540,
  quiet = false,
  quietRestMode = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  isSubmitting = false,
  ritualError = false,
  themeMode = 'light',
  choreographer,
  locale,
  onSelectStone,
  onCompleteRitual,
  onCrisisTriggered,
  onBackToMaru,
}: NightInkstoneRitualViewProps) {
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale: Locale = locale ?? getLocale();
  const theme = getMidsTheme(themeMode);

  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);

  const [grindStrokes, setGrindStrokes] = useState<number>(() =>
    Math.max(0, Math.min(NIGHT_GRIND_MAX_STROKES, Math.floor(initialGrindStrokes))),
  );
  const [hasTouchedRitual, setHasTouchedRitual] = useState<boolean>(() => initialGrindStrokes > 0);
  const [bloomPulseKey, setBloomPulseKey] = useState<number>(() => (initialGrindStrokes > 0 ? 1 : 0));
  const [whisperDraft, setWhisperDraft] = useState<string>(initialShowK3 ? '' : initialWhisperText);
  const [whisperLimitReached, setWhisperLimitReached] = useState<boolean>(
    () => !initialShowK3 && Array.from(initialWhisperText).length >= V42_WHISPER_MAX_CHARS,
  );
  const [showK3Overlay, setShowK3Overlay] = useState<boolean>(initialShowK3);
  const [inkwellPressed, setInkwellPressed] = useState<boolean>(false);
  const [keyboardLiftPx, setKeyboardLiftPx] = useState<number>(initialKeyboardLiftPx);
  const panOffsetDp = computeNightKeyboardPanDp(keyboardLiftPx, reduceMotion, viewportH);
  const panYShared = useSafeSharedValue<number>(panOffsetDp);

  useEffect(() => {
    const targetPan = computeNightKeyboardPanDp(keyboardLiftPx, reduceMotion, viewportH);
    if (reduceMotion) {
      panYShared.value = targetPan;
    } else {
      panYShared.value = safeWithTiming(targetPan, { duration: MIDS_DURATIONS.crossfade });
    }
  }, [keyboardLiftPx, panYShared, reduceMotion, viewportH]);

  const nightStagePanStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateY: panYShared.value }],
    };
  });
  const kbdTrackerRef = useRef<ReturnType<typeof trackKeyboardLift> | null>(null);
  const viewportDimsRef = useRef<{ readonly w: number; readonly h: number }>({
    w: viewportW,
    h: viewportH,
  });
  viewportDimsRef.current = { w: viewportW, h: viewportH };
  const lastRubAtRef = useRef<number>(0);

  // Android 15+/edge-to-edge & iOS IME keyboard lift so whisper input + vermilion seal stay unobstructed.
  // Keep [] deps so Android window resize never recreates the tracker or strands keyboardLiftPx > 0.
  useEffect(() => {
    const kb = getSafeKeyboard();
    if (!kb) {
      return () => undefined;
    }
    const tracker = trackKeyboardLift({
      os: Platform.OS,
      keyboard: kb,
      onLift: setKeyboardLiftPx,
    });
    kbdTrackerRef.current = tracker;
    tracker.setContainer(viewportDimsRef.current.w, viewportDimsRef.current.h);
    return () => {
      tracker.dispose();
      kbdTrackerRef.current = null;
      setKeyboardLiftPx(0);
    };
  }, []);

  useEffect(() => {
    kbdTrackerRef.current?.setContainer(viewportW, viewportH);
  }, [viewportW, viewportH]);

  // MIDS v1.0 3-Stage Inkstone Staging Animated Values (useNativeDriver: true only: scaleX, scaleY, opacity)
  const inkwellScaleX = useRef<Animated.Value | null>(makeAnimValue(1));
  const inkwellScaleY = useRef<Animated.Value | null>(makeAnimValue(1));
  const inkwellOpacity = useRef<Animated.Value | null>(makeAnimValue(1));
  const activeInkAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const effectiveQuiet = quiet || showK3Overlay;
  const continuityPrompt = buildNightContinuityPrompt(
    nightEntries,
    nowMs ?? Date.now(),
    activeLocale,
    effectiveQuiet,
    tzOffsetMin,
  );
  const defaultNickname = tIn(activeLocale, 'v42.onboarding.defaultNickname');
  const trimmedNickname = ownerNickname?.trim() ?? '';
  const hasCustomNickname = trimmedNickname.length > 0 && trimmedNickname !== defaultNickname;
  const eveningPrompt =
    continuityPrompt?.text ??
    (!effectiveQuiet && hasCustomNickname
      ? tIn(activeLocale, 'v42.night.welcomeNamed', { name: trimmedNickname })
      : buildEveningPromptFromPhase1(raisingState, activeLocale, effectiveQuiet));
  const activeStoneSpec = INK_STONE_CATALOG[selectedStone];
  const activeStoneInkHex = getMidsStoneInk(selectedStone, theme.mode).hex;
  const activeStoneMoodLabel = tIn(activeLocale, STONE_MOOD_KEY[selectedStone]);

  const inkwellPos = mapArtPointToCoverViewport(NIGHT_INKWELL_ART_RECT, viewportW, viewportH);
  const inkwellW = Math.max(108, Math.round(NIGHT_INKWELL_ART_RECT.widthPx * inkwellPos.scale));
  const inkwellH = Math.max(58, Math.round(NIGHT_INKWELL_ART_RECT.heightPx * inkwellPos.scale));
  const lowestStonePos = mapArtPointToCoverViewport(NIGHT_STONE_ART_POINTS.silver, viewportW, viewportH);
  const diegeticCueTop = Math.min(
    Math.round(viewportH - bottomOffset - 156),
    Math.round(lowestStonePos.y + 84),
  );

  const activeChoreographer = choreographer ?? ritualChoreographer;
  const preMotionSpec = resolveMidsMotionSpec('inkRipple', {
    reduceMotion,
    quietMode: effectiveQuiet,
    crisisActive: showK3Overlay,
  });
  const livingMotion = useLivingMotion({
    reduceMotion,
    quiet: effectiveQuiet,
    audioEnabled,
    hapticsEnabled: hapticsEnabled && preMotionSpec.hapticsAllowed,
    choreographer: activeChoreographer,
  });

  const isCrisisHalted = livingMotion.crisisHalted || showK3Overlay;
  const inkMotionSpec = resolveMidsMotionSpec('inkRipple', {
    reduceMotion,
    quietMode: effectiveQuiet,
    crisisActive: isCrisisHalted,
  });
  // [M-2] MIDS-v1.md §2.5 · midsMotion.ts · 실배선 3자 1:1 정합(reduceMotion/quiet/K3 시 햅틱 일관 차단)
  const effectiveHaptics = hapticsEnabled && inkMotionSpec.hapticsAllowed;

  // Resolve 5-state MIDS matrix for input ribbon & inkwell surface
  const inputControlState: MidsComponentState = isCrisisHalted
    ? 'disabled'
    : ritualError
      ? 'error'
      : isSubmitting
        ? 'loading'
        : 'default';
  const inputStateSpec = getMidsStateStyle(inputControlState, theme.mode);

  const inkwellControlState: MidsComponentState = isCrisisHalted
    ? 'disabled'
    : ritualError
      ? 'error'
      : isSubmitting
        ? 'loading'
        : inkwellPressed
          ? 'pressed'
          : 'default';
  const inkwellStateSpec = getMidsStateStyle(inkwellControlState, theme.mode);

  const stopInkwellAnimation = () => {
    activeInkAnimRef.current?.stop();
    activeInkAnimRef.current = null;
    inkwellScaleX.current?.setValue(1);
    inkwellScaleY.current?.setValue(1);
    inkwellOpacity.current?.setValue(1);
  };

  // React 19 StrictMode double-mount & K3 0ms immediate halt cleanup
  useEffect(() => {
    if (isCrisisHalted) {
      activeInkAnimRef.current?.stop();
      activeInkAnimRef.current = null;
      inkwellScaleX.current?.setValue(1);
      inkwellScaleY.current?.setValue(1);
      inkwellOpacity.current?.setValue(1);
    }
    return () => {
      activeInkAnimRef.current?.stop();
      activeInkAnimRef.current = null;
    };
  }, [isCrisisHalted]);

  const runInkwellAnticipation = () => {
    if (isCrisisHalted || isSubmitting) return;
    setInkwellPressed(true);
    const sx = inkwellScaleX.current;
    const sy = inkwellScaleY.current;
    const op = inkwellOpacity.current;
    if (!sx || !sy || !op || typeof Animated?.timing !== 'function') return;

    activeInkAnimRef.current?.stop();
    if (inkMotionSpec.halted) {
      stopInkwellAnimation();
      return;
    }

    const easeFn = resolveMidsEasingFn(inkMotionSpec.anticipation.easing, Easing);
    if (inkMotionSpec.isReducedMotionFallback) {
      // Frame-0 flash 0: warm opacity settle only, zero scale/translate delta
      const anim = Animated.timing(op, {
        toValue: inkMotionSpec.anticipation.opacity,
        duration: inkMotionSpec.anticipation.durationMs,
        easing: easeFn,
        useNativeDriver: true,
      });
      activeInkAnimRef.current = anim;
      anim.start();
      return;
    }

    if (typeof Animated?.parallel === 'function') {
      const anim = Animated.parallel([
        Animated.timing(sx, {
          toValue: inkMotionSpec.anticipation.scaleX,
          duration: inkMotionSpec.anticipation.durationMs,
          easing: easeFn,
          useNativeDriver: true,
        }),
        Animated.timing(sy, {
          toValue: inkMotionSpec.anticipation.scaleY,
          duration: inkMotionSpec.anticipation.durationMs,
          easing: easeFn,
          useNativeDriver: true,
        }),
      ]);
      activeInkAnimRef.current = anim;
      anim.start();
    }
  };

  const runInkwellImpactAndSettle = () => {
    const sx = inkwellScaleX.current;
    const sy = inkwellScaleY.current;
    const op = inkwellOpacity.current;
    if (!sx || !sy || !op || typeof Animated?.sequence !== 'function' || typeof Animated?.timing !== 'function') {
      return;
    }

    activeInkAnimRef.current?.stop();
    if (inkMotionSpec.halted) {
      stopInkwellAnimation();
      return;
    }

    const impactEase = resolveMidsEasingFn(inkMotionSpec.impact.easing, Easing);
    const settleEase = resolveMidsEasingFn(inkMotionSpec.settle.easing, Easing);

    if (inkMotionSpec.isReducedMotionFallback) {
      const fadeAnim = Animated.sequence([
        Animated.timing(op, {
          toValue: inkMotionSpec.impact.opacity,
          duration: inkMotionSpec.impact.durationMs,
          easing: impactEase,
          useNativeDriver: true,
        }),
        Animated.timing(op, {
          toValue: 1,
          duration: inkMotionSpec.settle.durationMs,
          easing: settleEase,
          useNativeDriver: true,
        }),
      ]);
      activeInkAnimRef.current = fadeAnim;
      fadeAnim.start();
      return;
    }

    if (typeof Animated?.parallel === 'function' && typeof Animated?.spring === 'function') {
      const impactSpringX = toMidsAnimatedSpringConfig('inkRipple', inkMotionSpec.impact.scaleX);
      const impactSpringY = toMidsAnimatedSpringConfig('inkRipple', inkMotionSpec.impact.scaleY);
      const settleSpringX = toMidsAnimatedSpringConfig('inkRipple', inkMotionSpec.settle.scaleX);
      const settleSpringY = toMidsAnimatedSpringConfig('inkRipple', inkMotionSpec.settle.scaleY);

      const arcAnim = Animated.sequence([
        Animated.parallel([
          Animated.spring(sx, impactSpringX),
          Animated.spring(sy, impactSpringY),
        ]),
        Animated.parallel([
          Animated.spring(sx, settleSpringX),
          Animated.spring(sy, settleSpringY),
        ]),
      ]);
      activeInkAnimRef.current = arcAnim;
      arcAnim.start();
    }
  };

  const releaseInkwellPress = () => {
    setInkwellPressed(false);
    if (isCrisisHalted) return;
    const sx = inkwellScaleX.current;
    const sy = inkwellScaleY.current;
    const op = inkwellOpacity.current;
    if (!sx || !sy || !op) return;

    activeInkAnimRef.current?.stop();
    activeInkAnimRef.current = null;

    if (inkMotionSpec.isReducedMotionFallback && typeof Animated?.timing === 'function') {
      const anim = Animated.timing(op, {
        toValue: 1,
        duration: inkMotionSpec.settle.durationMs,
        easing: resolveMidsEasingFn(inkMotionSpec.settle.easing, Easing),
        useNativeDriver: true,
      });
      activeInkAnimRef.current = anim;
      anim.start();
      return;
    }

    // [M-1] 일반 모션에서 press-cancel(드래그 이탈 / responder terminate) 시 scale 0.96 고착 방지 -> 1.0 스프링 복원
    if (typeof Animated?.parallel === 'function' && typeof Animated?.spring === 'function') {
      const restoreAnim = Animated.parallel([
        Animated.spring(sx, toMidsAnimatedSpringConfig('inkRipple', 1)),
        Animated.spring(sy, toMidsAnimatedSpringConfig('inkRipple', 1)),
      ]);
      activeInkAnimRef.current = restoreAnim;
      restoreAnim.start();
    } else {
      sx.setValue(1);
      sy.setValue(1);
    }
  };

  const triggerK3Guard = () => {
    stopInkwellAnimation();
    setInkwellPressed(false);
    livingMotion.haltForCrisis();
    activeChoreographer.onCrisisGuardTriggered();
    setWhisperDraft('');
    setShowK3Overlay(true);
    onCrisisTriggered?.();
  };

  const handleGrindInk = (velocityPxPerSec = 420) => {
    if (showK3Overlay || isSubmitting) return;
    const nextStrokes = Math.min(NIGHT_GRIND_MAX_STROKES, grindStrokes + 1);
    activeChoreographer.triggerRitual('ink_grind', {
      quietMode: effectiveQuiet,
      reduceMotion,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    livingMotion.triggerInkGrind(velocityPxPerSec, nextStrokes, false);
    runInkwellImpactAndSettle();
    setHasTouchedRitual(true);
    setBloomPulseKey((k) => k + 1);
    setGrindStrokes(nextStrokes);
  };

  const handleInkwellRub = () => {
    if (showK3Overlay || isSubmitting) return;
    const nowMs = Date.now();
    const dt = nowMs - lastRubAtRef.current;
    if (dt < 320) return;
    lastRubAtRef.current = nowMs;
    const velocity = dt > 0 && dt < 2000 ? Math.min(1800, Math.round(320_000 / dt)) : 540;
    handleGrindInk(velocity);
  };

  const handleSelectStone = (stoneId: InkStoneId) => {
    if (showK3Overlay || isSubmitting) return;
    phase2Sensory.triggerSensory('stone_select', {
      quiet: effectiveQuiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    livingMotion.triggerInkGrind(280, Math.max(1, grindStrokes), false);
    runInkwellImpactAndSettle();
    setHasTouchedRitual(true);
    setBloomPulseKey((k) => k + 1);
    onSelectStone(stoneId);
  };

  const handleChangeWhisper = (nextText: string) => {
    if (isSubmitting) return;
    // 0ms 동기 K3 위기안전 fail-closed 검사(저장 0건) + M-E05 200자 안전 절단
    const evalRes = evaluateNightWhisperDraftV42(nextText);
    if (evalRes.crisisTriggered) {
      triggerK3Guard();
      return;
    }
    setWhisperLimitReached(
      evalRes.truncated || Array.from(evalRes.sanitizedText).length >= V42_WHISPER_MAX_CHARS,
    );
    setWhisperDraft(evalRes.sanitizedText);
  };

  const handleSubmitSeal = () => {
    if (isSubmitting || showK3Overlay) return;
    const volatileText = whisperDraft.trim();
    const crisis = evaluateNightWhisperSafety(volatileText);
    if (crisis.triggered) {
      triggerK3Guard();
      return;
    }
    activeChoreographer.triggerRitual('hanji_line', {
      quietMode: effectiveQuiet,
      reduceMotion,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    onCompleteRitual({
      stoneId: selectedStone,
      grindStrokes: Math.max(1, grindStrokes),
      whisperText: volatileText,
    });
  };

  const handleK3Return = () => {
    stopInkwellAnimation();
    setWhisperDraft('');
    setShowK3Overlay(false);
    onBackToMaru();
  };

  const showInkBloomLine = !effectiveQuiet && !showK3Overlay && (hasTouchedRitual || grindStrokes > 0);
  const AnimView = Animated?.View ?? View;

  const inkwellStageAnimStyle =
    !isCrisisHalted && inkwellScaleX.current && inkwellScaleY.current && inkwellOpacity.current
      ? inkMotionSpec.isReducedMotionFallback
        ? { opacity: inkwellOpacity.current }
        : {
            opacity: inkwellOpacity.current,
            transform: [
              { scaleX: inkwellScaleX.current },
              { scaleY: inkwellScaleY.current },
            ],
          }
      : { opacity: inkwellStateSpec.opacity };

  const SafeStatusBar = getSafeStatusBar();

  return (
    <View
      style={[styles.root, { backgroundColor: theme.colors.surface.paper.hex }]}
      onLayout={(e) => {
        kbdTrackerRef.current?.setContainer(
          e.nativeEvent.layout.width,
          e.nativeEvent.layout.height,
        );
      }}
      testID="phase2-night-ritual-view"
    >
      {SafeStatusBar && (
        <SafeStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      )}
      <ReanimatedView
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, nightStagePanStyle]}
        testID="v42-night-pan-stage"
      >
        <DioramaStageHost
          stageId="maru-night"
          staticSource={getPhase2SceneSource('night_ritual')}
          layeredSources={getR4DioramaStageLayers('maru-night')}
          sourceDimensions={PHASE_B_PORTRAIT_DIMENSIONS}
          reduceMotion={reduceMotion}
          quietRestMode={quietRestMode || effectiveQuiet}
          crisisHalted={livingMotion.crisisHalted || showK3Overlay}
          testID="v4-stage-inkstone-ritual"
        />
      </ReanimatedView>

      {/* v4 Phase A: Deep Cozy Attic Night veil (0.68) + continuous >=16-stop SmoothScrimGradient (0 stepped-View bands, 0px banding) */}
      {theme.mode === 'dark' && (
        <>
          <View
            pointerEvents="none"
            style={[
              styles.nightAtmosphereVeil,
              { backgroundColor: theme.colors.surface.nightScrim.hex },
            ]}
            testID="phase2-night-atmosphere-veil"
          />
          <SmoothScrimGradient
            direction="top-to-bottom"
            color={theme.colors.surface.nightStatusBarScrim.hex}
            fromOpacity={0.94}
            toOpacity={0}
            width={viewportW}
            height={topOffset + 132}
            style={styles.nightStatusBarScrim}
            testID="phase2-night-status-scrim"
          />
          <SmoothScrimGradient
            direction="bottom-to-top"
            color={theme.colors.surface.nightStatusBarScrim.hex}
            fromOpacity={0.86}
            toOpacity={0}
            width={viewportW}
            height={Math.max(16, bottomOffset) + 160}
            style={styles.nightBottomFeatherScrim}
            testID="phase2-night-bottom-feather"
          />
        </>
      )}

      {/* Phase 7 밤 벼루 유기적 달빛 호흡 레이어 (배경 위 · HUD 아래 zIndex: 1 · K3 시 0ms 정지) */}
      <DiurnalAtmosphereBreathLayer
        hourOrPhase="night_ritual"
        quiet={effectiveQuiet}
        reduceMotion={reduceMotion}
        crisisHalted={livingMotion.crisisHalted || showK3Overlay}
      />

      {/* 좌측 한지 호롱불 촛불 숨결 글로우(화로 효과 · 0-누끼 · 0px 가림 · K3 시 0ms 정지) */}
      <NightLanternBreathLayer
        variant="ritual"
        viewportW={viewportW}
        viewportH={viewportH}
        quiet={effectiveQuiet}
        crisisHalted={livingMotion.crisisHalted || showK3Overlay}
        reduceMotionOverride={reduceMotion}
        themeMode={theme.mode}
      />

      {/* Transparent floating top header (M3-08: 0 bright slate card, left Back + right 3 subtle amber grind dots) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-ritual-top-hud">
        <View style={styles.topFloatingRow}>
          <Pressable
            disabled={isSubmitting}
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', {
                quiet: effectiveQuiet,
                audioEnabled,
                hapticsEnabled: effectiveHaptics,
              });
              onBackToMaru();
            }}
            style={({ pressed }) => {
              const st: MidsComponentState = isSubmitting
                ? 'disabled'
                : pressed
                  ? 'pressed'
                  : 'default';
              const spec = getMidsStateStyle(st, theme.mode);
              return [
                styles.backBtn,
                {
                  opacity: spec.opacity,
                  transform: !reduceMotion && pressed ? [{ scale: spec.scale }] : undefined,
                },
              ];
            }}
            accessibilityRole="button"
            accessibilityState={{ disabled: isSubmitting }}
            accessibilityLabel={tIn(activeLocale, 'phase1.common.backMaru')}
            testID="phase2-ritual-back-maru"
          >
            <View style={styles.backBtnRow}>
              <MongmangOssIcon
                name="caret-left"
                size={18}
                color={theme.colors.ink.primary.hex}
                testID="v4-night-ritual-back-icon"
              />
              <KText style={[styles.backBtnText, { color: theme.colors.ink.primary.hex }]}>
                {tIn(activeLocale, 'phase1.common.backMaru')}
              </KText>
            </View>
          </Pressable>

          {/* 3 subtle amber grind progress dots (replaces unexplained red dots) */}
          <View style={styles.inkDropRow} testID="phase2-grind-drops">
            {[1, 2, 3].map((step) => {
              const filled = grindStrokes >= step;
              return (
                <View
                  key={step}
                  style={[
                    styles.inkDropGlyph,
                    filled
                      ? { backgroundColor: theme.colors.accent.ember.hex }
                      : { backgroundColor: theme.colors.border.rule.hex },
                  ]}
                />
              );
            })}
          </View>
        </View>

        <KText
          style={[styles.eveningContextText, { color: theme.colors.ink.secondary.hex }]}
          numberOfLines={2}
          testID="phase2-evening-context"
        >
          {eveningPrompt}
        </KText>
      </View>

      {/* 중앙 벼루 먹물 직접 탭/문지르기 히트박스 + MIDS 3단계 아크(Anticipation->Impact->Settle) + Gris 수채 먹번짐 + Phase 7 파동·붓잔상 */}
      <AnimView
        style={[
          styles.inkwellStageAnchor,
          {
            left: Math.round(inkwellPos.x - inkwellW / 2),
            top: Math.round(inkwellPos.y - inkwellH / 2),
            width: inkwellW,
            height: inkwellH,
          },
          inkwellStageAnimStyle,
        ]}
        testID="mids-inkwell-staging-arc"
      >
        <Pressable
          disabled={isCrisisHalted || isSubmitting || keyboardLiftPx > 0}
          onPressIn={runInkwellAnticipation}
          onPressOut={releaseInkwellPress}
          onResponderTerminate={releaseInkwellPress}
          onPress={() => handleGrindInk(420)}
          onResponderMove={handleInkwellRub}
          style={[
            styles.inkwellHitbox,
            {
              width: inkwellW,
              height: inkwellH,
              opacity: inkwellStateSpec.opacity,
            },
          ]}
          accessibilityRole="button"
          accessibilityState={{
            disabled: isCrisisHalted || isSubmitting || keyboardLiftPx > 0,
            busy: isSubmitting,
          }}
          accessibilityLabel={tIn(activeLocale, 'phase2.ritual.inkwellA11y', { count: grindStrokes })}
          testID="phase2-inkwell-hitbox"
        >
          <InkstoneWatercolorBloomLayer
            washRgb={activeStoneSpec.washRgb}
            grindStrokes={grindStrokes}
            bloomPulseKey={bloomPulseKey}
            quiet={effectiveQuiet}
            crisisHalted={livingMotion.crisisHalted || showK3Overlay}
            reduceMotionOverride={reduceMotion}
          />
          <InkGrindLivingTrailLayer
            response={livingMotion.inkResponse}
            pulseKey={livingMotion.inkPulseKey}
            washRgb={activeStoneSpec.washRgb}
            quiet={effectiveQuiet}
            reduceMotion={reduceMotion}
            crisisHalted={livingMotion.crisisHalted || showK3Overlay}
          />
        </Pressable>
      </AnimView>

      {/* Borderless ink bloom line (only shown after user touches/grinds inkstone; 0 central instruction box) */}
      {showInkBloomLine && keyboardLiftPx === 0 && (
        <View
          pointerEvents="none"
          style={[styles.diegeticCueWrap, { top: diegeticCueTop }]}
          testID="phase2-diegetic-cue-wrap"
        >
          <View style={styles.diegeticCuePlate} testID="phase2-diegetic-cue-plate">
            <KText
              style={[styles.diegeticInkText, { color: activeStoneInkHex }]}
              numberOfLines={1}
              testID="phase2-diegetic-ink-line"
            >
              {grindStrokes >= NIGHT_GRIND_MAX_STROKES
                ? tIn(activeLocale, 'phase2.ritual.inkReadyLine', { mood: activeStoneMoodLabel })
                : tIn(activeLocale, 'phase2.ritual.inkBloomLine', { mood: activeStoneMoodLabel })}
            </KText>
          </View>
        </View>
      )}

      {/* Bottom 5-stone matte pebble tray (hidden cleanly when Gboard IME opens) + whisper pill */}
      {!showK3Overlay && (
        <View
          style={[
            styles.bottomStripWrap,
            {
              bottom:
                keyboardLiftPx > 0
                  ? Math.max(
                      bottomOffset,
                      keyboardLiftPx + Math.max(MIDS_SPACING.lg, insets.bottom + MIDS_SPACING.sm),
                    )
                  : bottomOffset,
            },
          ]}
          testID="phase2-ritual-bottom"
        >
          {keyboardLiftPx === 0 && (
            <View
              style={[
                styles.stoneMatteTray,
                {
                  backgroundColor: theme.colors.surface.nightStoneTray.hex,
                  borderColor: theme.colors.border.rim.hex,
                },
              ]}
              testID="v41-night-stone-matte-tray"
            >
              {INK_STONE_IDS.map((stoneId) => {
                const isSelected = stoneId === selectedStone;
                const stoneName = tIn(activeLocale, STONE_NAME_KEY[stoneId]);
                const stoneHex = getMidsStoneInk(stoneId, theme.mode).hex;
                return (
                  <Pressable
                    key={stoneId}
                    disabled={isCrisisHalted || isSubmitting}
                    onPress={() => handleSelectStone(stoneId)}
                    style={({ pressed }) => {
                      const st: MidsComponentState =
                        isCrisisHalted || isSubmitting
                          ? 'disabled'
                          : pressed
                            ? 'pressed'
                            : 'default';
                      const spec = getMidsStateStyle(st, theme.mode);
                      return [
                        styles.stoneTrayItem,
                        {
                          opacity: spec.opacity,
                          transform: !reduceMotion && pressed ? [{ scale: spec.scale }] : undefined,
                        },
                      ];
                    }}
                    accessibilityRole="button"
                    accessibilityState={{
                      selected: isSelected,
                      disabled: isCrisisHalted || isSubmitting,
                    }}
                    accessibilityLabel={tIn(activeLocale, 'phase2.ritual.stoneA11y', {
                      stone: stoneName,
                    })}
                    testID={`phase2-stone-${stoneId}`}
                  >
                    <View
                      style={[
                        styles.stonePebbleSwatch,
                        {
                          backgroundColor: stoneHex,
                          borderColor: isSelected
                            ? theme.colors.accent.ember.hex
                            : theme.colors.border.rim.hex,
                        },
                      ]}
                    />
                    <View
                      style={styles.stoneLabelPlate}
                      testID={`phase2-stone-label-plate-${stoneId}`}
                    >
                      <KText
                        style={[
                          styles.stoneLabelText,
                          {
                            color: isSelected
                              ? theme.colors.ink.primary.hex
                              : theme.colors.ink.secondary.hex,
                            textShadowColor: theme.colors.surface.paper.hex,
                          },
                          isSelected && styles.stoneLabelTextActive,
                        ]}
                        numberOfLines={1}
                      >
                        {stoneName}
                      </KText>
                      {isSelected && (
                        <View
                          style={[
                            styles.stoneUnderline,
                            { backgroundColor: theme.colors.accent.ember.hex },
                          ]}
                          testID={`phase2-stone-underline-${stoneId}`}
                        />
                      )}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
          <View
            style={[
              styles.bottomPillHost,
              {
                backgroundColor: theme.colors.surface.floatingScrim.hex,
                borderColor:
                  inputControlState === 'error' || inputControlState === 'loading'
                    ? inputStateSpec.borderHex
                    : theme.colors.border.rim.hex,
                borderWidth: 1,
                opacity: inputStateSpec.opacity,
              },
            ]}
            testID="mids-input-ribbon-state"
          >
            <TextInput
              editable={!isSubmitting && !showK3Overlay}
              value={whisperDraft}
              onChangeText={handleChangeWhisper}
              placeholder={tIn(activeLocale, 'phase2.ritual.whisperPlaceholder')}
              placeholderTextColor={theme.colors.ink.muted.hex}
              maxLength={V42_WHISPER_MAX_CHARS}
              returnKeyType="done"
              onSubmitEditing={handleSubmitSeal}
              style={[styles.whisperInput, { color: inputStateSpec.inkHex }]}
              accessibilityLabel={tIn(activeLocale, 'phase2.ritual.whisperA11y')}
              testID="phase2-whisper-input"
            />

            <PlushPressable
              disabled={isSubmitting || showK3Overlay || (whisperDraft.length > 0 && !whisperDraft.trim())}
              onPress={handleSubmitSeal}
              themeMode={theme.mode}
              radius="squircle"
              reduceMotion={reduceMotion}
              quietRestMode={effectiveQuiet}
              style={[
                styles.inlineSubmitPill,
                {
                  backgroundColor:
                    theme.mode === 'dark'
                      ? theme.colors.accent.apricot.hex
                      : theme.colors.accent.sealWax.hex,
                },
              ]}
              accessibilityLabel={tIn(activeLocale, 'phase2.ritual.sealSubmitA11y')}
              testID="phase2-seal-submit"
            >
              <KText style={[styles.inlineSubmitText, { color: theme.colors.ink.onAccent.hex }]}>
                {tIn(activeLocale, 'phase2.ritual.sealSubmit')}
              </KText>
            </PlushPressable>
          </View>
          {(whisperLimitReached || Array.from(whisperDraft).length >= V42_WHISPER_MAX_CHARS) && !showK3Overlay && (
            <KText
              style={[styles.eveningContextText, { color: theme.colors.accent.ember.hex }]}
              testID="v42-whisper-limit-notice"
            >
              {tIn(activeLocale, 'v42.night.limitNotice')}
            </KText>
          )}
        </View>
      )}

      {/* K3 109 Safety Sheet (M3-S3 + MSDS Cozy Attic Night #221B17 rounded sheet radius 24, 0ms halt, 0 storage) */}
      {showK3Overlay && (
        <View
          style={[styles.k3Backdrop, { backgroundColor: theme.colors.surface.k3Backdrop.hex }]}
          testID="phase2-k3-safety-card"
          accessibilityViewIsModal
        >
          <View
            style={[
              styles.k3CardOuter,
              theme.elevation.overlay,
              {
                backgroundColor: theme.colors.surface.nightSheet.hex,
                borderColor: theme.colors.border.rim.hex,
              },
            ]}
          >
            <KText style={[styles.k3Title, { color: theme.colors.ink.primary.hex }]} serif="title">
              {tIn(activeLocale, 'phase2.k3.title')}
            </KText>
            <KText style={[styles.k3Body, { color: theme.colors.ink.secondary.hex }]}>
              {tIn(activeLocale, 'phase2.k3.body')}
            </KText>

            <View style={styles.k3Actions}>
              <PlushPressable
                onPress={() => void Linking.openURL('tel:109')}
                themeMode={theme.mode}
                radius="chip"
                reduceMotion={reduceMotion}
                quietRestMode={effectiveQuiet}
                style={[
                  styles.k3PrimaryBtn,
                  { backgroundColor: theme.colors.state.crisis109.hex },
                ]}
                accessibilityLabel={tIn(activeLocale, 'phase2.k3.call109', { num: '109' })}
                testID="phase2-k3-call-109"
              >
                <View style={styles.k3BtnRow}>
                  <MongmangOssIcon
                    name="phone"
                    weight="fill"
                    size={18}
                    color={theme.colors.ink.onAccent.hex}
                    testID="v4-k3-call-109-icon"
                  />
                  <KText style={[styles.k3PrimaryText, { color: theme.colors.ink.onAccent.hex }]}>
                    {tIn(activeLocale, 'phase2.k3.call109', { num: '109' })}
                  </KText>
                </View>
              </PlushPressable>

              <Pressable
                onPress={() => void Linking.openURL('tel:15770199')}
                style={({ pressed }) => [
                  styles.k3SecondaryBtn,
                  {
                    backgroundColor: theme.colors.surface.k3Secondary.hex,
                    opacity: pressed ? theme.states.pressed.opacity : theme.states.default.opacity,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase2.k3.call1577', { num: '1577-0199' })}
                testID="phase2-k3-call-1577"
              >
                <KText style={[styles.k3SecondaryText, { color: theme.colors.ink.primary.hex }]}>
                  {tIn(activeLocale, 'phase2.k3.call1577', { num: '1577-0199' })}
                </KText>
              </Pressable>

              <Pressable
                onPress={handleK3Return}
                style={({ pressed }) => [
                  styles.k3ReturnBtn,
                  { opacity: pressed ? theme.states.pressed.opacity : theme.states.default.opacity },
                ]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase2.k3.returnMaru')}
                testID="phase2-k3-return-maru"
              >
                <KText style={[styles.k3ReturnText, { color: theme.colors.ink.secondary.hex }]}>
                  {tIn(activeLocale, 'phase2.k3.returnMaru')}
                </KText>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.paper.hex,
    position: 'relative',
    overflow: 'hidden',
  },
  sceneBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  nightAtmosphereVeil: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
  },
  nightStatusBarScrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 4,
  },
  nightBottomFeatherScrim: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 4,
  },
  topRibbonWrap: {
    position: 'absolute',
    left: MIDS_SPACING.lg,
    right: MIDS_SPACING.lg,
    zIndex: 6,
    gap: MIDS_SPACING.xxs,
  },
  topFloatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: MIDS_SPACING.xs,
  },
  backBtn: {
    minWidth: MIDS_TOUCH_MIN + 4,
    minHeight: MIDS_TOUCH_MIN,
    justifyContent: 'center',
    alignItems: 'flex-start',
    paddingRight: MIDS_SPACING.xs,
  },
  backBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '600',
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
  },
  eveningContextText: {
    fontFamily: SERIF,
    fontSize: 14,
    lineHeight: 22,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
    letterSpacing: track.serif(14),
  },
  inkDropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  inkDropGlyph: {
    width: 6,
    height: 6,
    borderRadius: MIDS_RADIUS.pill,
  },
  inkwellStageAnchor: {
    position: 'absolute',
    zIndex: 4,
  },
  inkwellHitbox: {
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: MIDS_RADIUS.inkwell,
  },
  diegeticCueWrap: {
    position: 'absolute',
    left: MIDS_SPACING.xl,
    right: MIDS_SPACING.xl,
    alignItems: 'center',
    zIndex: 5,
  },
  diegeticCuePlate: {
    paddingHorizontal: MIDS_SPACING.sm,
    paddingVertical: MIDS_SPACING.xxs,
  },
  diegeticInkText: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.microStrong.fontSize,
    letterSpacing: track.serif(MIDS_TYPOGRAPHY.microStrong.fontSize),
    textAlign: 'center',
  },
  stoneMatteTray: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 18,
    borderCurve: 'continuous',
    borderWidth: 1,
    paddingHorizontal: MIDS_SPACING.xs,
    paddingVertical: 6,
    marginBottom: MIDS_SPACING.xs,
    elevation: 0,
  },
  stoneTrayItem: {
    flex: 1,
    minWidth: MIDS_TOUCH_MIN,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  stonePebbleSwatch: {
    width: 18,
    height: 18,
    borderRadius: MIDS_RADIUS.pill,
    borderWidth: 1.5,
  },
  stoneLabelPlate: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    alignItems: 'center',
    gap: 3,
  },
  stoneLabelText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.micro.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.micro.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
    textAlign: 'center',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  stoneLabelTextActive: {
    fontWeight: '700',
  },
  stoneUnderline: {
    width: 14,
    height: MIDS_SPACING.hair,
    borderRadius: MIDS_RADIUS.hair,
  },
  bottomStripWrap: {
    position: 'absolute',
    left: MIDS_SPACING.lg,
    right: MIDS_SPACING.lg,
    zIndex: 6,
  },
  bottomPillHost: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderRadius: 26,
    borderCurve: 'continuous',
    elevation: 0,
    paddingLeft: MIDS_SPACING.md,
    paddingRight: 6,
    paddingVertical: 4,
    gap: MIDS_SPACING.xs,
  },
  whisperInput: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 15,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
    paddingVertical: MIDS_SPACING.xs,
    minHeight: MIDS_TOUCH_MIN,
  },
  inlineSubmitPill: {
    minWidth: 72,
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: MIDS_RADIUS.squircle,
    borderCurve: 'continuous',
    elevation: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  inlineSubmitText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '700',
  },
  k3Backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.k3Backdrop.hex,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.lg,
    zIndex: 20,
  },
  k3CardOuter: {
    width: '100%',
    maxWidth: 348,
    borderRadius: 24,
    borderCurve: 'continuous',
    borderWidth: 1,
    padding: 28,
    gap: MIDS_SPACING.sm,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.nightSheet.hex,
    ...MIDS_ELEVATION.overlay,
  },
  k3BtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  k3Title: {
    fontFamily: SERIF,
    fontSize: 19,
    lineHeight: 28,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
    letterSpacing: track.serif(19),
  },
  k3Body: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.bodySans.fontSize,
    lineHeight: MIDS_TYPOGRAPHY.bodySans.lineHeight,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
  },
  k3Actions: {
    gap: MIDS_SPACING.sm,
    marginTop: MIDS_SPACING.xs,
  },
  k3PrimaryBtn: {
    minHeight: 56,
    backgroundColor: DEFAULT_LIGHT_COLORS.state.crisis109.hex,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.md,
    borderRadius: 16,
  },
  k3PrimaryText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.actionLabel.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.actionLabel.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.onAccent.hex,
  },
  k3SecondaryBtn: {
    minHeight: 52,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.k3Secondary.hex,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.md,
    borderRadius: 16,
  },
  k3SecondaryText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.bodySans.fontSize,
    fontWeight: '700',
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
  },
  k3ReturnBtn: {
    minHeight: MIDS_TOUCH_MIN + 4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.xs + 2,
  },
  k3ReturnText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.bodySans.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.bodySans.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
  },
});
