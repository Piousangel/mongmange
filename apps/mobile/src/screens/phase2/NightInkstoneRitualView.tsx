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
  Image,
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
  NIGHT_WHISPER_MAX_CHARS,
  buildEveningPromptFromPhase1,
  evaluateNightWhisperSafety,
  ritualChoreographer,
  type InkStoneId,
  type Phase1RaisingState,
  type RitualChoreographer,
} from '../../raising';
import {
  DiurnalAtmosphereBreathLayer,
  InkGrindLivingTrailLayer,
} from '../../raising/LivingStagingOverlay';
import { useLivingMotion } from '../../raising/useLivingMotion';
import { trackKeyboardLift } from '../../ui/BottomSheet/keyboardLift';
import { getSafeKeyboard } from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import {
  InkstoneWatercolorBloomLayer,
  NightLanternBreathLayer,
  VermilionSealButton,
  getHanjiDepthStyles,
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
  readonly quiet?: boolean;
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

const STONE_HIT_W = 50;
const STONE_HIT_H = 48;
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
  quiet = false,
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
  const [showK3Overlay, setShowK3Overlay] = useState<boolean>(initialShowK3);
  const [inkwellPressed, setInkwellPressed] = useState<boolean>(false);
  const [keyboardLiftPx, setKeyboardLiftPx] = useState<number>(0);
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
  const eveningPrompt = buildEveningPromptFromPhase1(raisingState, activeLocale, effectiveQuiet);
  const activeStoneSpec = INK_STONE_CATALOG[selectedStone];
  const activeStoneInkHex = getMidsStoneInk(selectedStone, theme.mode).hex;
  const activeStoneMoodLabel = tIn(activeLocale, STONE_MOOD_KEY[selectedStone]);
  const depthStyles = getHanjiDepthStyles(theme.mode);

  const inkwellPos = mapArtPointToCoverViewport(NIGHT_INKWELL_ART_RECT, viewportW, viewportH);
  const inkwellW = Math.max(108, Math.round(NIGHT_INKWELL_ART_RECT.widthPx * inkwellPos.scale));
  const inkwellH = Math.max(58, Math.round(NIGHT_INKWELL_ART_RECT.heightPx * inkwellPos.scale));
  const lowestStonePos = mapArtPointToCoverViewport(NIGHT_STONE_ART_POINTS.silver, viewportW, viewportH);
  const diegeticCueTop = Math.min(
    Math.round(viewportH - bottomOffset - 88),
    Math.round(lowestStonePos.y + 114),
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
    // 0ms 동기 K3 위기안전 fail-closed 검사(저장 0건)
    const crisis = evaluateNightWhisperSafety(nextText);
    if (crisis.triggered) {
      triggerK3Guard();
      return;
    }
    setWhisperDraft(nextText.slice(0, NIGHT_WHISPER_MAX_CHARS));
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

  const showFirstTouchHint = !effectiveQuiet && !showK3Overlay && !hasTouchedRitual && grindStrokes === 0;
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
      <Image
        source={getPhase2SceneSource('night_ritual')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* Night Ink 다크모드 야간 감광 베일 & 상단 흰색 상태바 아이콘 대비 보호 4단 소프트 페더 스크림 (AAA >= 15:1 · 0px 경계선) */}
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
          <View
            pointerEvents="none"
            style={styles.nightStatusBarScrim}
            testID="phase2-night-status-scrim"
          >
            <View
              style={{
                height: topOffset,
                backgroundColor: theme.colors.surface.nightStatusBarScrim.hex,
              }}
            />
            <View
              style={{
                height: 12,
                backgroundColor: theme.colors.surface.nightStatusBarScrim.hex,
                opacity: 0.56,
              }}
              testID="phase2-night-status-feather-1"
            />
            <View
              style={{
                height: 14,
                backgroundColor: theme.colors.surface.nightStatusBarScrim.hex,
                opacity: 0.28,
              }}
              testID="phase2-night-status-feather-2"
            />
            <View
              style={{
                height: 16,
                backgroundColor: theme.colors.surface.nightStatusBarScrim.hex,
                opacity: 0.11,
              }}
              testID="phase2-night-status-feather-3"
            />
          </View>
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

      {/* 상단 최소 이중 먹선 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-ritual-top-hud">
        <View
          style={[
            styles.topRibbonOuter,
            depthStyles.ribbonOuter,
            {
              backgroundColor: theme.colors.surface.ribbon.hex,
              borderColor: theme.colors.border.rule.hex,
            },
          ]}
        >
          <View
            style={[
              styles.topRibbonInner,
              depthStyles.innerHighlight,
              { borderColor: theme.colors.border.hairline.hex },
            ]}
          >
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
                    borderRightColor: theme.colors.border.rule.hex,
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
              <KText style={[styles.backBtnText, { color: theme.colors.ink.primary.hex }]}>
                {tIn(activeLocale, 'phase1.common.backMaru')}
              </KText>
            </Pressable>

            <View style={styles.topCenterCol}>
              <KText
                style={[styles.eveningContextText, { color: theme.colors.ink.primary.hex }]}
                numberOfLines={1}
                testID="phase2-evening-context"
              >
                {eveningPrompt}
              </KText>
              <View style={styles.stoneStatusRow}>
                <KText
                  style={[styles.stoneMoodText, { color: activeStoneInkHex }]}
                  numberOfLines={1}
                  testID="phase2-selected-stone-label"
                >
                  {activeStoneMoodLabel}
                </KText>
                {/* 3단계 먹번짐 유기적 먹방울 표식 (선형 진척 바 0건) */}
                <View style={styles.inkDropRow} testID="phase2-grind-drops">
                  {[1, 2, 3].map((step) => {
                    const filled = grindStrokes >= step;
                    return (
                      <View
                        key={step}
                        style={[
                          styles.inkDropGlyph,
                          filled
                            ? { backgroundColor: activeStoneInkHex, borderColor: activeStoneInkHex }
                            : [styles.inkDropEmpty, { borderColor: theme.colors.border.rule.hex }],
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>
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
          disabled={isCrisisHalted || isSubmitting}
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
          accessibilityState={{ disabled: isCrisisHalted || isSubmitting, busy: isSubmitting }}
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

      {/* 5개 천연 안료 원석 직접 투명 히트박스(>=44×44px, 실측 중심 1:1 정합) + 하단 1줄 작은 먹글씨 라벨 */}
      {INK_STONE_IDS.map((stoneId) => {
        const pt = mapArtPointToCoverViewport(NIGHT_STONE_ART_POINTS[stoneId], viewportW, viewportH);
        const isSelected = stoneId === selectedStone;
        const stoneName = tIn(activeLocale, STONE_NAME_KEY[stoneId]);
        return (
          <View key={stoneId} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <Pressable
              disabled={isCrisisHalted || isSubmitting}
              onPress={() => handleSelectStone(stoneId)}
              style={({ pressed }) => {
                const st: MidsComponentState =
                  isCrisisHalted || isSubmitting ? 'disabled' : pressed ? 'pressed' : 'default';
                const spec = getMidsStateStyle(st, theme.mode);
                return [
                  styles.stoneHitbox,
                  {
                    left: Math.round(pt.x - STONE_HIT_W / 2),
                    top: Math.round(pt.y - STONE_HIT_H / 2),
                    width: STONE_HIT_W,
                    height: STONE_HIT_H,
                    opacity: spec.opacity,
                    transform: !reduceMotion && pressed ? [{ scale: spec.scale }] : undefined,
                  },
                ];
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected, disabled: isCrisisHalted || isSubmitting }}
              accessibilityLabel={tIn(activeLocale, 'phase2.ritual.stoneA11y', { stone: stoneName })}
              testID={`phase2-stone-${stoneId}`}
            />
            <View
              pointerEvents="none"
              style={[
                styles.stoneLabelAnchor,
                {
                  left: Math.round(pt.x - 29),
                  top: Math.round(pt.y + 24),
                },
              ]}
            >
              <View
                style={[
                  styles.stoneLabelPlate,
                  { backgroundColor: theme.colors.surface.nightLabelPlate.hex },
                ]}
                testID={`phase2-stone-label-plate-${stoneId}`}
              >
                <KText
                  style={[
                    styles.stoneLabelText,
                    { color: theme.colors.ink.secondary.hex },
                    isSelected && [styles.stoneLabelTextActive, { color: theme.colors.ink.primary.hex }],
                  ]}
                  numberOfLines={1}
                >
                  {stoneName}
                </KText>
                {isSelected && (
                  <View
                    style={[styles.stoneUnderline, { backgroundColor: theme.colors.accent.vermilion.hex }]}
                    testID={`phase2-stone-underline-${stoneId}`}
                  />
                )}
              </View>
            </View>
          </View>
        );
      })}

      {/* 첫 60초 Diegetic 몰입 큐(모달·화살표·카드 0건 · 0회 진입 시 담백한 1줄 → 첫 터치 후 먹빛 문구 치환 · quiet 시 비표시) */}
      {(showFirstTouchHint || showInkBloomLine) && (
        <View
          pointerEvents="none"
          style={[styles.diegeticCueWrap, { top: diegeticCueTop }]}
          testID="phase2-diegetic-cue-wrap"
        >
          <View
            style={[
              styles.diegeticCuePlate,
              { backgroundColor: theme.colors.surface.nightLabelPlate.hex },
            ]}
            testID="phase2-diegetic-cue-plate"
          >
            {showFirstTouchHint ? (
              <KText
                style={[styles.diegeticHintText, { color: theme.colors.ink.secondary.hex }]}
                numberOfLines={1}
                testID="phase2-diegetic-hint"
              >
                {tIn(activeLocale, 'phase2.ritual.firstTouchHint')}
              </KText>
            ) : (
              <KText
                style={[styles.diegeticInkText, { color: activeStoneInkHex }]}
                numberOfLines={1}
                testID="phase2-diegetic-ink-line"
              >
                {grindStrokes >= NIGHT_GRIND_MAX_STROKES
                  ? tIn(activeLocale, 'phase2.ritual.inkReadyLine', { mood: activeStoneMoodLabel })
                  : tIn(activeLocale, 'phase2.ritual.inkBloomLine', { mood: activeStoneMoodLabel })}
              </KText>
            )}
          </View>
        </View>
      )}

      {/* 하단 0-폼 한지 한 줄 기록 띠 + 우측 주홍 낙관 '남기기' (bottom >= 38px · Android IME 키보드 여유 회피) */}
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
          <View style={styles.bottomStripRow}>
            <View
              style={[
                styles.inputRibbonOuter,
                depthStyles.dockOuter,
                {
                  backgroundColor: inputStateSpec.surfaceHex,
                  borderColor: inputStateSpec.borderHex,
                  opacity: inputStateSpec.opacity,
                },
              ]}
              testID="mids-input-ribbon-state"
            >
              <View
                style={[
                  styles.inputRibbonInner,
                  depthStyles.innerHighlight,
                  { borderColor: theme.colors.border.hairline.hex },
                ]}
              >
                <TextInput
                  editable={!isSubmitting && !showK3Overlay}
                  value={whisperDraft}
                  onChangeText={handleChangeWhisper}
                  placeholder={tIn(activeLocale, 'phase2.ritual.whisperPlaceholder')}
                  placeholderTextColor={theme.colors.ink.muted.hex}
                  maxLength={NIGHT_WHISPER_MAX_CHARS}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmitSeal}
                  style={[styles.whisperInput, { color: inputStateSpec.inkHex }]}
                  accessibilityLabel={tIn(activeLocale, 'phase2.ritual.whisperA11y')}
                  testID="phase2-whisper-input"
                />
              </View>
            </View>

            <VermilionSealButton
              label={tIn(activeLocale, 'phase2.ritual.sealSubmit')}
              accessibilityLabel={tIn(activeLocale, 'phase2.ritual.sealSubmitA11y')}
              onPress={handleSubmitSeal}
              disabled={isSubmitting || showK3Overlay}
              size={52}
              fontSize={MIDS_TYPOGRAPHY.microStrong.fontSize}
              quiet={effectiveQuiet}
              audioEnabled={audioEnabled}
              hapticsEnabled={effectiveHaptics}
              reduceMotionOverride={reduceMotion}
              themeMode={theme.mode}
              skipSensory
              testID="phase2-seal-submit"
            />
          </View>
        </View>
      )}

      {/* K3 109 위기안전 fail-closed 한지 오버레이 (저장 0건 · 감탄부호/설교/밝은 캐릭터 대사 0건) */}
      {showK3Overlay && (
        <View
          style={[styles.k3Backdrop, { backgroundColor: theme.colors.surface.k3Backdrop.hex }]}
          testID="phase2-k3-safety-card"
          accessibilityViewIsModal
        >
          <View
            style={[
              styles.k3CardOuter,
              depthStyles.dockOuter,
              theme.elevation.overlay,
              {
                backgroundColor: theme.colors.surface.overlay.hex,
                borderColor: theme.colors.border.rule.hex,
              },
            ]}
          >
            <View
              style={[
                styles.k3CardInner,
                depthStyles.innerHighlight,
                { borderColor: theme.colors.border.hairline.hex },
              ]}
            >
              <KText style={[styles.k3Title, { color: theme.colors.ink.primary.hex }]} serif="title">
                {tIn(activeLocale, 'phase2.k3.title')}
              </KText>
              <KText style={[styles.k3Body, { color: theme.colors.ink.secondary.hex }]}>
                {tIn(activeLocale, 'phase2.k3.body')}
              </KText>

              <View style={styles.k3Actions}>
                <Pressable
                  onPress={() => void Linking.openURL('tel:109')}
                  style={({ pressed }) => [
                    styles.k3PrimaryBtn,
                    {
                      backgroundColor: theme.colors.state.crisis109.hex,
                      opacity: pressed ? theme.states.pressed.opacity : theme.states.default.opacity,
                    },
                  ]}
                  accessibilityRole="button"
                  accessibilityLabel={tIn(activeLocale, 'phase2.k3.call109', { num: '109' })}
                  testID="phase2-k3-call-109"
                >
                  <KText style={[styles.k3PrimaryText, { color: theme.colors.ink.onAccent.hex }]}>
                    {tIn(activeLocale, 'phase2.k3.call109', { num: '109' })}
                  </KText>
                </Pressable>

                <Pressable
                  onPress={() => void Linking.openURL('tel:15770199')}
                  style={({ pressed }) => [
                    styles.k3SecondaryBtn,
                    {
                      backgroundColor: theme.colors.surface.k3Secondary.hex,
                      borderColor: theme.colors.border.k3Secondary.hex,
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
    zIndex: 5,
  },
  topRibbonWrap: {
    position: 'absolute',
    left: MIDS_SPACING.ribbonInsetX,
    right: MIDS_SPACING.ribbonInsetX,
    zIndex: 6,
  },
  topRibbonOuter: {
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.ribbon.hex,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: DEFAULT_LIGHT_COLORS.border.rule.hex,
    paddingVertical: MIDS_SPACING.hair + 1,
  },
  topRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: DEFAULT_LIGHT_COLORS.border.hairline.hex,
    paddingHorizontal: MIDS_SPACING.xs + 2,
    paddingVertical: MIDS_SPACING.xxs + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: MIDS_SPACING.xs + 2,
  },
  backBtn: {
    minWidth: MIDS_TOUCH_MIN + 4,
    minHeight: MIDS_TOUCH_MIN + 4,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.xxs + 2,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: DEFAULT_LIGHT_COLORS.border.rule.hex,
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.microStrong.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.microStrong.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
  },
  topCenterCol: {
    flex: 1,
    minWidth: 0,
    gap: MIDS_SPACING.hair + 1,
  },
  eveningContextText: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.whisper.fontSize,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
    letterSpacing: track.serif(MIDS_TYPOGRAPHY.whisper.fontSize),
  },
  stoneStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: MIDS_SPACING.xs,
  },
  stoneMoodText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.micro.fontSize,
    fontWeight: '700',
  },
  inkDropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: MIDS_SPACING.xxs + 1,
  },
  inkDropGlyph: {
    width: 7,
    height: 7,
    borderRadius: MIDS_RADIUS.inkDrop,
    borderWidth: 1,
  },
  inkDropEmpty: {
    backgroundColor: 'transparent',
    borderColor: DEFAULT_LIGHT_COLORS.border.rule.hex,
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
    borderRadius: MIDS_RADIUS.hair,
  },
  diegeticHintText: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.microStrong.fontSize,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
    letterSpacing: track.serif(MIDS_TYPOGRAPHY.microStrong.fontSize),
    textAlign: 'center',
  },
  diegeticInkText: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.microStrong.fontSize,
    letterSpacing: track.serif(MIDS_TYPOGRAPHY.microStrong.fontSize),
    textAlign: 'center',
  },
  stoneHitbox: {
    position: 'absolute',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  stoneLabelAnchor: {
    position: 'absolute',
    width: 58,
    alignItems: 'center',
    zIndex: 5,
  },
  stoneLabelPlate: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: MIDS_RADIUS.hair,
    alignItems: 'center',
    gap: MIDS_SPACING.hair,
  },
  stoneLabelText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.micro.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.micro.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
    textAlign: 'center',
  },
  stoneLabelTextActive: {
    fontWeight: '700',
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
  },
  stoneUnderline: {
    width: MIDS_SPACING.xl,
    height: MIDS_SPACING.hair,
    backgroundColor: DEFAULT_LIGHT_COLORS.accent.vermilion.hex,
    borderRadius: MIDS_RADIUS.hair,
  },
  bottomStripWrap: {
    position: 'absolute',
    left: MIDS_SPACING.ribbonInsetX,
    right: MIDS_SPACING.ribbonInsetX,
    zIndex: 6,
  },
  bottomStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: MIDS_SPACING.xs + 2,
  },
  inputRibbonOuter: {
    flex: 1,
    minHeight: 52,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.ribbonSolid.hex,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: DEFAULT_LIGHT_COLORS.border.rule.hex,
    paddingVertical: MIDS_SPACING.hair,
    justifyContent: 'center',
  },
  inputRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: DEFAULT_LIGHT_COLORS.border.hairline.hex,
    paddingHorizontal: MIDS_SPACING.sm,
    minHeight: 46,
    justifyContent: 'center',
  },
  whisperInput: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.ritualBody.fontSize,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
    paddingVertical: MIDS_SPACING.xs,
    minHeight: MIDS_TOUCH_MIN,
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
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.overlay.hex,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: DEFAULT_LIGHT_COLORS.border.rule.hex,
    paddingVertical: MIDS_SPACING.xxs,
    ...MIDS_ELEVATION.overlay,
  },
  k3CardInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: DEFAULT_LIGHT_COLORS.border.hairline.hex,
    paddingHorizontal: MIDS_SPACING.md + 2,
    paddingVertical: MIDS_SPACING.lg,
    gap: MIDS_SPACING.sm,
  },
  k3Title: {
    fontFamily: SERIF,
    fontSize: MIDS_TYPOGRAPHY.title.fontSize,
    color: DEFAULT_LIGHT_COLORS.ink.primary.hex,
    letterSpacing: track.serif(MIDS_TYPOGRAPHY.title.fontSize),
  },
  k3Body: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.bodySans.fontSize,
    lineHeight: MIDS_TYPOGRAPHY.bodySans.lineHeight,
    color: DEFAULT_LIGHT_COLORS.ink.secondary.hex,
  },
  k3Actions: {
    gap: MIDS_SPACING.xs,
    marginTop: MIDS_SPACING.xxs,
  },
  k3PrimaryBtn: {
    minHeight: 46,
    backgroundColor: DEFAULT_LIGHT_COLORS.state.crisis109.hex,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.ribbonInsetX,
    borderRadius: MIDS_RADIUS.action,
  },
  k3PrimaryText: {
    fontFamily: SANS,
    fontSize: MIDS_TYPOGRAPHY.actionLabel.fontSize,
    fontWeight: MIDS_TYPOGRAPHY.actionLabel.fontWeight,
    color: DEFAULT_LIGHT_COLORS.ink.onAccent.hex,
  },
  k3SecondaryBtn: {
    minHeight: 46,
    backgroundColor: DEFAULT_LIGHT_COLORS.surface.k3Secondary.hex,
    borderWidth: 1,
    borderColor: DEFAULT_LIGHT_COLORS.border.k3Secondary.hex,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MIDS_SPACING.ribbonInsetX,
    borderRadius: MIDS_RADIUS.action,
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
    textDecorationLine: 'underline',
  },
});
