// Phase 9 Non-Form Hanji Dream Postcard Preview & Offline Share Sheet.
// - Museum-grade hanji envelope unfold preview (Anticipation -> Unfold -> Settle) powered by
//   computePostcardEnvelopeStaging (100% useNativeDriver: true, reduceMotion & quietMode safe).
// - Zero raw worry text, zero PII, zero unowned seal spoilers, 0 Hangul in locale='en' (strict tIn),
//   WCAG AAA text & SC 1.4.11 non-text contrast in light/dark paper modes, SafeArea + ScrollView
//   for 360dp / 2.0x fontScale, >= 44x44pt touch targets, React 19 StrictMode safe,
//   single Phase 5 sensory sync (seal_stamp), and 0ms K3 109 halt & sheet close.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../design-system';
import { getLocale, tIn, type Locale } from '../i18n';
import { getHanjiDepthStyles } from '../screens/phase2/AmbientCraftLayers';
import { phase2Sensory } from '../screens/phase2/phase2Sensory';
import { KText, SANS, SERIF, track } from '../ui/type';
import { resolveV42PostcardSource } from '../ui/motion/phaseCLivingAssets';
import {
  V42_OUTING_DESTINATION_IDS,
  getV42DestinationName,
  getV42DestinationUnlockHint,
  type V42OutingDestinationId,
} from './v42Journey';
import {
  DREAM_POSTCARD_WHISPERS,
  buildHanjiDreamPostcard,
  computePostcardEnvelopeStaging,
  executeDreamPostcardShare,
  getDreamPostcardDefaultMarkLabel,
  type DreamPostcardShareHandlerReturn,
  type HanjiDreamPostcardResult,
  type HanjiPostcardSurfaceMode,
} from './hanjiDreamPostcard';
import {
  getInkSealTitle,
  getUnlockedInkSealList,
  type InkSealId,
} from './inkSeals';
import type { SelectedMungsilDialogue } from './mungsilDialogue';
import type { Phase1RaisingState } from './raisingStore';
import type { ManualWeatherMood } from './seasonalMoments';

export interface HanjiDreamPostcardSheetProps {
  readonly embedded?: boolean;
  readonly raisingState: Phase1RaisingState;
  readonly collectedV42Destinations?: readonly V42OutingDestinationId[];
  readonly nowMs?: number;
  readonly tzOffsetMin?: number;
  readonly weatherMood?: ManualWeatherMood;
  readonly featuredDialogue?: SelectedMungsilDialogue | null;
  readonly locale?: Locale;
  readonly surfaceMode?: HanjiPostcardSurfaceMode;
  readonly themeMode?: MidsThemeMode;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly onSharePostcard?: (result: HanjiDreamPostcardResult) => DreamPostcardShareHandlerReturn;
  readonly onCrisisTriggered?: () => void;
  readonly onBackToMaru: () => void;
}

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

export function HanjiDreamPostcardSheet({
  embedded = false,
  raisingState,
  collectedV42Destinations = [],
  nowMs,
  tzOffsetMin = 540,
  weatherMood = 'clear',
  featuredDialogue = null,
  locale,
  surfaceMode: initialSurfaceMode = 'light',
  themeMode = 'light',
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  onSharePostcard,
  onCrisisTriggered,
  onBackToMaru,
}: HanjiDreamPostcardSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale: Locale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = POSTCARD_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const postcardMotionSpec = resolveMidsMotionSpec('scrollUnfold', {
    reduceMotion,
    quietMode: quiet,
    crisisActive: quiet,
  });
  const effectiveHaptics = hapticsEnabled && postcardMotionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);
  const sensoryOpts = {
    quiet: quiet || reduceMotion,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
  };

  const unlockedSeals = useMemo(
    () => getUnlockedInkSealList(raisingState.inkSeals),
    [raisingState.inkSeals],
  );
  const defaultMark = useMemo(
    () => getDreamPostcardDefaultMarkLabel(activeLocale),
    [activeLocale],
  );

  // Only unlocked seals can ever be selected; null selects the default hanji colophon mark
  const [selectedSealId, setSelectedSealId] = useState<InkSealId | null>(
    () => unlockedSeals[unlockedSeals.length - 1]?.id ?? null,
  );
  const [useDefaultMark, setUseDefaultMark] = useState<boolean>(() => unlockedSeals.length === 0);
  const [surfaceMode, setSurfaceMode] = useState<HanjiPostcardSurfaceMode>(initialSurfaceMode);
  const [whisperPresetId, setWhisperPresetId] = useState<string | null>(null);
  const [replayKey, setReplayKey] = useState<number>(1);
  const [fallbackNowMs] = useState<number>(() => Date.now());
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [fallbackPayload, setFallbackPayload] = useState<string | null>(null);
  const [zoomedDestId, setZoomedDestId] = useState<V42OutingDestinationId | null>(null);
  const resolvedNowMs = nowMs ?? fallbackNowMs;

  const mountedRef = useRef<boolean>(true);
  const quietRef = useRef<boolean>(quiet);
  quietRef.current = quiet;
  const shareSeqRef = useRef<number>(0);
  const shareInFlightRef = useRef<boolean>(false);
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const wasActiveSessionRef = useRef<boolean>(!quiet);
  const callbacksRef = useRef({ onBackToMaru, onCrisisTriggered });
  callbacksRef.current = { onBackToMaru, onCrisisTriggered };

  // StrictMode-safe mount lifecycle tracking
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      shareSeqRef.current += 1;
      shareInFlightRef.current = false;
      activeAnimRef.current?.stop();
      activeAnimRef.current = null;
    };
  }, []);

  // Reconcile selectedSealId if unlockedSeals changes
  const effectiveSelectedSealId: InkSealId | null = useMemo(() => {
    if (useDefaultMark || unlockedSeals.length === 0) return null;
    if (selectedSealId && unlockedSeals.some((s) => s.id === selectedSealId)) {
      return selectedSealId;
    }
    return unlockedSeals[unlockedSeals.length - 1]?.id ?? null;
  }, [useDefaultMark, unlockedSeals, selectedSealId]);

  // MED-2: Keep active / most recently unlocked seal first so it is immediately visible on 392dp without right-edge clipping
  const orderedUnlockedSeals = useMemo(() => {
    if (unlockedSeals.length <= 1) return unlockedSeals;
    const reversed = [...unlockedSeals].reverse();
    if (!effectiveSelectedSealId) return reversed;
    const activeSpec = reversed.find((s) => s.id === effectiveSelectedSealId);
    if (!activeSpec) return reversed;
    return [activeSpec, ...reversed.filter((s) => s.id !== effectiveSelectedSealId)];
  }, [unlockedSeals, effectiveSelectedSealId]);

  const postcardResult = useMemo<HanjiDreamPostcardResult>(
    () =>
      buildHanjiDreamPostcard({
        nowMs: resolvedNowMs,
        tzOffsetMin,
        weatherMood,
        inkSeals: useDefaultMark ? undefined : raisingState.inkSeals,
        selectedSealId: useDefaultMark ? null : effectiveSelectedSealId,
        whisperPresetId,
        featuredDialogue,
        locale: activeLocale,
        surfaceMode,
        reduceMotion,
        quietMode: quiet,
      }),
    [
      resolvedNowMs,
      tzOffsetMin,
      weatherMood,
      useDefaultMark,
      raisingState.inkSeals,
      effectiveSelectedSealId,
      whisperPresetId,
      featuredDialogue,
      activeLocale,
      surfaceMode,
      reduceMotion,
      quiet,
    ],
  );

  const staging = useMemo(
    () => computePostcardEnvelopeStaging({ reduceMotion, quietMode: quiet }),
    [reduceMotion, quiet],
  );

  // Animated values initialized at 0 to eliminate Frame-0 opacity flash (100% useNativeDriver: true)
  const flapProg = useRef<Animated.Value | null>(makeAnimVal(0));
  const cardProg = useRef<Animated.Value | null>(makeAnimVal(0));

  // Retrigger envelope & seal staging whenever season, seal, paper tone, or replay button changes
  const activeSeasonKey = postcardResult.ok ? postcardResult.card.seasonTheme.season : 'none';
  const activeSealKey = postcardResult.ok ? (postcardResult.card.sealEmblem.sealId ?? 'default') : 'none';
  const envelopeTriggerKey = `${activeSeasonKey}:${activeSealKey}:${surfaceMode}:${replayKey}`;

  // K3 109 / quietMode 0ms immediate halt, invalidate pending share & sheet close
  useEffect(() => {
    if (!quiet) {
      wasActiveSessionRef.current = true;
      return () => undefined;
    }
    shareSeqRef.current += 1;
    shareInFlightRef.current = false;
    setStatusMessage(null);
    setFallbackPayload(null);
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;
    flapProg.current?.setValue(0);
    cardProg.current?.setValue(0);
    if (wasActiveSessionRef.current) {
      wasActiveSessionRef.current = false;
      callbacksRef.current.onBackToMaru();
    }
    return () => undefined;
  }, [quiet]);

  // Crisis guard response if engine fails closed with crisisTriggered
  useEffect(() => {
    if (!postcardResult.ok && postcardResult.crisisTriggered) {
      activeAnimRef.current?.stop();
      activeAnimRef.current = null;
      callbacksRef.current.onCrisisTriggered?.();
      callbacksRef.current.onBackToMaru();
    }
    return () => undefined;
  }, [postcardResult]);

  // 3-stage Hanji Envelope Unfold animation: Anticipation -> Unfold -> Settle (useNativeDriver: true)
  useEffect(() => {
    const fVal = flapProg.current;
    const cVal = cardProg.current;

    if (quiet || staging.halted) {
      activeAnimRef.current?.stop();
      activeAnimRef.current = null;
      fVal?.setValue(0);
      cVal?.setValue(0);
      return () => undefined;
    }

    if (!fVal || !cVal || typeof Animated?.sequence !== 'function') {
      fVal?.setValue(1);
      cVal?.setValue(1);
      return () => undefined;
    }

    activeAnimRef.current?.stop();
    fVal.setValue(0);
    cVal.setValue(0);

    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    const anim = staging.isReducedMotionFallback
      ? Animated.timing(cVal, {
          toValue: 1,
          duration: staging.opacityDurationMs,
          useNativeDriver: true,
        })
      : Animated.parallel([
          // Flap Anticipation -> Unfold -> Settle
          Animated.sequence([
            Animated.timing(fVal, {
              toValue: 0.45,
              duration: staging.anticipation.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(fVal, {
              toValue: 1,
              duration: staging.unfold.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(fVal, {
              toValue: 0.85,
              duration: staging.settle.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
          // Postcard rise Anticipation -> Unfold -> Settle
          Animated.sequence([
            Animated.timing(cVal, {
              toValue: 0.3,
              duration: staging.anticipation.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(cVal, {
              toValue: 1.04,
              duration: staging.unfold.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(cVal, {
              toValue: 1,
              duration: staging.settle.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
          ]),
        ]);

    activeAnimRef.current = anim;
    anim.start((res?: { readonly finished?: boolean }) => {
      const finished = res?.finished ?? true;
      if (!finished && mountedRef.current && !quietRef.current && activeAnimRef.current === anim) {
        fVal.setValue(staging.isReducedMotionFallback ? 1 : 0.85);
        cVal.setValue(1);
      }
    });
    return () => {
      anim.stop();
      if (activeAnimRef.current === anim) {
        activeAnimRef.current = null;
      }
    };
  }, [quiet, staging, envelopeTriggerKey]);

  // 0ms Fail-Closed render guard when quiet (K3 109) or card failed to build
  if (quiet || !postcardResult.ok) {
    return null;
  }

  const { card } = postcardResult;
  const { palette } = card.seasonTheme;
  const AnimView = Animated?.View ?? View;

  const flapStyle =
    flapProg.current && !staging.isReducedMotionFallback
      ? {
          transform: [
            {
              translateY: flapProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: [0, staging.unfold.flapTranslateY],
                extrapolate: 'clamp',
              }),
            },
            {
              rotate: flapProg.current.interpolate({
                inputRange: [0, 1],
                outputRange: ['0deg', `${staging.unfold.flapLiftDeg}deg`],
                extrapolate: 'clamp',
              }),
            },
          ],
        }
      : undefined;

  const cardAnimStyle = cardProg.current
    ? staging.isReducedMotionFallback
      ? {
          opacity: cardProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [staging.anticipation.cardOpacity, 1],
            extrapolate: 'clamp',
          }),
        }
      : {
          opacity: cardProg.current.interpolate({
            inputRange: [0, 0.3, 1],
            outputRange: [staging.anticipation.cardOpacity, 0.9, 1],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              translateY: cardProg.current.interpolate({
                inputRange: [0, 0.3, 1, 1.04],
                outputRange: [staging.anticipation.cardTranslateY, 10, 0, staging.unfold.cardTranslateY],
                extrapolate: 'clamp',
              }),
            },
            {
              scale: cardProg.current.interpolate({
                inputRange: [0, 1, 1.04],
                outputRange: [staging.anticipation.cardScale, 1, staging.unfold.cardScale],
                extrapolate: 'clamp',
              }),
            },
          ],
        }
    : undefined;

  const clearShareFeedback = () => {
    shareSeqRef.current += 1;
    shareInFlightRef.current = false;
    setStatusMessage(null);
    setFallbackPayload(null);
  };

  const pressedStyle = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedMotionStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedStyle.opacity,
          transform: !reduceMotion ? [{ scale: pressedStyle.scale }] : undefined,
        }
      : undefined;

  const handleShare = () => {
    if (shareInFlightRef.current || quietRef.current) return;
    shareInFlightRef.current = true;
    const seq = shareSeqRef.current + 1;
    shareSeqRef.current = seq;
    // Phase 5 single sensory sync (seal_stamp fired once here; GameApp fires zero duplicate haptics)
    phase2Sensory.triggerSensory('seal_stamp', sensoryOpts);
    setStatusMessage(null);
    setFallbackPayload(null);
    void executeDreamPostcardShare(postcardResult, { onSharePostcard }).then((outcome) => {
      if (shareSeqRef.current === seq) {
        shareInFlightRef.current = false;
      }
      if (!mountedRef.current || quietRef.current || shareSeqRef.current !== seq) return;
      if (outcome.status === 'shared') {
        setStatusMessage(tIn(activeLocale, 'phase9.postcard.shareDone'));
        setFallbackPayload(null);
      } else if (outcome.status === 'dismissed') {
        setStatusMessage(tIn(activeLocale, 'phase9.postcard.shareDismissed'));
        setFallbackPayload(outcome.fallbackPayloadText);
      } else {
        setStatusMessage(tIn(activeLocale, 'phase9.postcard.shareFallback'));
        setFallbackPayload(outcome.fallbackPayloadText);
      }
    });
  };

  return (
    <View style={styles.root} testID="phase9-dream-postcard-sheet">
      {/* Standalone header (hidden when embedded inside unified Seosil 4-segment drawer) */}
      {!embedded && (
        <View style={[styles.topHeaderWrap, { paddingTop: topOffset }]} testID="phase9-postcard-header">
          <View style={[styles.headerOuter, depthStyles.ribbonOuter]}>
            <View style={[styles.headerInner, depthStyles.innerHighlight]}>
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                  onBackToMaru();
                }}
                style={({ pressed }) => [styles.backBtn, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase1.common.backMaru')}
                testID="phase9-postcard-back-btn"
              >
                <KText style={styles.backText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
              </Pressable>

              <View style={styles.headerTitleCol}>
                <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                  {tIn(activeLocale, 'phase9.postcard.title')}
                </KText>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* SafeArea + ScrollView content (360dp & 2.0x fontScale overflow-free) */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomOffset }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        testID="phase9-postcard-scroll"
      >
        {/* Single Matte Hanji Postcard Stage (M3-07: 4-nested borders -> 1 matte card, 0 URL watermark) */}
        <View
          style={[
            styles.envelopeOuter,
            { backgroundColor: palette.envelopeBg },
          ]}
          accessible
          accessibilityLabel={card.altText}
          testID="phase9-envelope-stage"
        >
          {/* Subtle animated envelope flap */}
          <AnimView
            style={[
              styles.envelopeFlap,
              { backgroundColor: palette.envelopeFlapBg },
              flapStyle,
            ]}
            testID="phase9-envelope-flap"
          />

          {/* Unfolding Single Matte Hanji Dream Postcard (borderWidth: 0) */}
          <AnimView
            style={[
              styles.postcardCard,
              depthStyles.ribbonOuter,
              { backgroundColor: palette.paperBg },
              cardAnimStyle,
            ]}
            testID="phase9-postcard-card"
          >
            {/* Seasonal 24-solar-term header */}
            <View style={styles.cardTopMeta}>
              <KText
                style={[styles.seasonBadgeText, { color: palette.accentInk }]}
                testID="phase9-season-badge"
              >
                {card.seasonTheme.badgeText}
              </KText>
            </View>

            {/* Curated Mungsil Warm Whisper (Zero raw worry text) */}
            <View style={styles.whisperBlock}>
              <KText
                style={[styles.whisperMainText, { color: palette.inkPrimary }]}
                serif="title"
                testID="phase9-whisper-line"
              >
                {card.whisperLine}
              </KText>
              <KText style={[styles.whisperSubText, { color: palette.inkSecondary }]}>
                {card.seasonTheme.poeticSubLine}
              </KText>
            </View>

            {/* Footer: Warm caption (0 domain URL watermark) + Single solid vermilion seal */}
            <View style={styles.cardFooter}>
              <View style={styles.imprintCol}>
                <KText
                  style={[styles.footerCaption, { color: palette.inkSecondary }]}
                  testID="phase9-footer-caption"
                >
                  {card.footerCaption}
                </KText>
              </View>

              <View style={styles.sealWrap} testID="phase9-seal-emblem">
                <View
                  style={[
                    styles.sealStampBox,
                    { backgroundColor: palette.sealBg },
                  ]}
                >
                  <KText
                    style={[styles.sealGlyphText, { color: palette.sealText }]}
                    serif="title"
                    maxFontSizeMultiplier={1.2}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                  >
                    {card.sealEmblem.glyph}
                  </KText>
                </View>
                <KText
                  style={[styles.sealTitleText, { color: palette.inkSecondary }]}
                  numberOfLines={2}
                >
                  {card.sealEmblem.title}
                </KText>
              </View>
            </View>
          </AnimView>
        </View>

        {/* Paper Tone (Light / Dark) + Replay Envelope Preview Row */}
        <View style={styles.controlSection}>
          <KText style={styles.sectionLabel}>
            {tIn(activeLocale, 'phase9.postcard.surfaceSection')}
          </KText>
          <View style={styles.toneRow}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                clearShareFeedback();
                setSurfaceMode('light');
              }}
              style={({ pressed }) => [
                styles.optionChip,
                surfaceMode === 'light' && styles.optionChipActive,
                pressedMotionStyle(pressed),
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: surfaceMode === 'light' }}
              accessibilityLabel={tIn(activeLocale, 'phase9.postcard.surfaceLight')}
              testID="phase9-surface-light-btn"
            >
              <KText
                style={[
                  styles.optionChipText,
                  surfaceMode === 'light' && styles.optionChipTextActive,
                ]}
              >
                {tIn(activeLocale, 'phase9.postcard.surfaceLight')}
              </KText>
            </Pressable>

            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                clearShareFeedback();
                setSurfaceMode('dark');
              }}
              style={({ pressed }) => [
                styles.optionChip,
                surfaceMode === 'dark' && styles.optionChipActive,
                pressedMotionStyle(pressed),
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: surfaceMode === 'dark' }}
              accessibilityLabel={tIn(activeLocale, 'phase9.postcard.surfaceDark')}
              testID="phase9-surface-dark-btn"
            >
              <KText
                style={[
                  styles.optionChipText,
                  surfaceMode === 'dark' && styles.optionChipTextActive,
                ]}
              >
                {tIn(activeLocale, 'phase9.postcard.surfaceDark')}
              </KText>
            </Pressable>

            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                setReplayKey((k) => k + 1);
              }}
              style={({ pressed }) => [styles.optionChip, pressedMotionStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'phase9.postcard.replayEnvelopeA11y')}
              testID="phase9-replay-envelope-btn"
            >
              <KText style={styles.optionChipText}>
                {tIn(activeLocale, 'phase9.postcard.replayEnvelope')}
              </KText>
            </Pressable>
          </View>
        </View>

        {/* Owned Ink Seal Selector (strictly unlocked seals + default hanji mark; unowned never shown) */}
        <View style={styles.controlSection}>
          <KText style={styles.sectionLabel}>
            {tIn(activeLocale, 'phase9.postcard.sealSection')}
          </KText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalChipRow}
            testID="phase9-seal-selector-row"
          >
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                clearShareFeedback();
                setUseDefaultMark(true);
                setSelectedSealId(null);
              }}
              style={({ pressed }) => [
                styles.optionChip,
                useDefaultMark && styles.optionChipActive,
                pressedMotionStyle(pressed),
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: useDefaultMark }}
              accessibilityLabel={tIn(activeLocale, 'phase9.postcard.defaultMarkChip', {
                glyph: defaultMark.glyph,
              })}
              testID="phase9-seal-chip-default"
            >
              <KText
                style={[styles.optionChipText, useDefaultMark && styles.optionChipTextActive]}
                numberOfLines={1}
              >
                {tIn(activeLocale, 'phase9.postcard.defaultMarkChip', {
                  glyph: defaultMark.glyph,
                })}
              </KText>
            </Pressable>

            {orderedUnlockedSeals.map((spec) => {
              const selected = !useDefaultMark && effectiveSelectedSealId === spec.id;
              const label = `${getInkSealTitle(spec, activeLocale)} (${spec.glyph})`;
              return (
                <Pressable
                  key={spec.id}
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                    clearShareFeedback();
                    setUseDefaultMark(false);
                    setSelectedSealId(spec.id);
                  }}
                  style={({ pressed }) => [
                    styles.optionChip,
                    selected && styles.optionChipActive,
                    pressedMotionStyle(pressed),
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={label}
                  testID={`phase9-seal-chip-${spec.id}`}
                >
                  <KText
                    style={[styles.optionChipText, selected && styles.optionChipTextActive]}
                    numberOfLines={1}
                  >
                    {label}
                  </KText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Curated Safe Mungsil Whisper Selector */}
        <View style={styles.controlSection}>
          <KText style={styles.sectionLabel}>
            {tIn(activeLocale, 'phase9.postcard.whisperSection')}
          </KText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={258}
            snapToAlignment="start"
            contentContainerStyle={styles.whisperChipRow}
            testID="phase9-whisper-selector-row"
          >
            {DREAM_POSTCARD_WHISPERS.map((preset) => {
              const active = card.whisperId === preset.id;
              const line = activeLocale === 'en' ? preset.en : preset.ko;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                    clearShareFeedback();
                    setWhisperPresetId(preset.id);
                  }}
                  style={({ pressed }) => [
                    styles.whisperChip,
                    active && styles.whisperChipActive,
                    pressedMotionStyle(pressed),
                  ]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={line}
                  testID={`phase9-whisper-chip-${preset.id}`}
                >
                  <KText
                    style={[styles.whisperChipText, active && styles.optionChipTextActive]}
                    numberOfLines={2}
                  >
                    {line}
                  </KText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 8-Region Collected Postcard Gallery with tap-to-zoom 9:16 preview modal (thin bottom caption) */}
        <View style={styles.controlSection} testID="v42-postcard-8region-gallery">
          <KText style={styles.sectionLabel}>
            {tIn(activeLocale, 'v42.seosil.postcardGalleryTitle')}
          </KText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.v42GalleryRow}
          >
            {V42_OUTING_DESTINATION_IDS.map((destId: V42OutingDestinationId) => {
              const collected =
                (raisingState.outingArchive.visitedDestinations as readonly string[]).includes(destId) ||
                collectedV42Destinations.includes(destId);
              const name = getV42DestinationName(destId, activeLocale);
              const hint = getV42DestinationUnlockHint(destId, activeLocale);
              return (
                <Pressable
                  key={destId}
                  onPress={() => {
                    if (!collected) return;
                    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                    setZoomedDestId(destId);
                  }}
                  style={[styles.v42GalleryCard, !collected && styles.v42GalleryCardLocked]}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: !collected }}
                  accessibilityLabel={name}
                  testID={`v42-postcard-gallery-${destId}`}
                >
                  <Image
                    source={resolveV42PostcardSource(destId)}
                    style={[styles.v42GalleryImg, !collected && styles.v42GalleryImgLocked]}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                  <KText style={styles.v42GalleryName} numberOfLines={1}>
                    {name}
                  </KText>
                  <KText style={styles.v42GalleryHint} numberOfLines={1}>
                    {collected
                      ? tIn(activeLocale, 'v42.seosil.postcardCollected')
                      : hint || tIn(activeLocale, 'v42.seosil.postcardUncollected')}
                  </KText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {zoomedDestId && (
          <View style={styles.v42ZoomBackdrop} testID="v42-postcard-zoom-modal">
            <View style={styles.v42ZoomCard}>
              <Image
                source={resolveV42PostcardSource(zoomedDestId)}
                style={styles.v42ZoomImg}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
              <View style={styles.v42ZoomThinBar}>
                <KText style={styles.v42ZoomTitle} serif="title" numberOfLines={1}>
                  {getV42DestinationName(zoomedDestId, activeLocale)}
                </KText>
                <View style={styles.v42ZoomActions}>
                  <Pressable
                    onPress={handleShare}
                    style={styles.v42ZoomBtnPrimary}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'v42.outing.share9x16')}
                    testID="v42-postcard-zoom-share-btn"
                  >
                    <KText style={styles.v42ZoomBtnPrimaryText}>
                      {tIn(activeLocale, 'v42.outing.share9x16')}
                    </KText>
                  </Pressable>
                  <Pressable
                    onPress={() => setZoomedDestId(null)}
                    style={styles.v42ZoomBtnClose}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'v42.seosil.postcardZoomClose')}
                    testID="v42-postcard-zoom-close-btn"
                  >
                    <KText style={styles.v42ZoomBtnCloseText}>
                      {tIn(activeLocale, 'v42.seosil.postcardZoomClose')}
                    </KText>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        )}

        <View style={styles.actionSection}>
          <Pressable
            onPress={handleShare}
            style={({ pressed }) => [styles.sharePrimaryBtn, pressedMotionStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'phase9.postcard.shareBtnA11y')}
            testID="phase9-postcard-share-btn"
          >
            <KText style={styles.sharePrimaryText}>
              {tIn(activeLocale, 'phase9.postcard.shareBtn')}
            </KText>
          </Pressable>

          {statusMessage && (
            <KText style={styles.statusText} testID="phase9-postcard-status">
              {statusMessage}
            </KText>
          )}

          {fallbackPayload && (
            <TextInput
              value={fallbackPayload}
              editable={false}
              multiline
              selectTextOnFocus
              autoCorrect={false}
              spellCheck={false}
              accessibilityLabel={tIn(activeLocale, 'phase9.postcard.fallbackInputA11y')}
              style={styles.fallbackInput}
              testID="phase9-postcard-share-fallback"
            />
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function buildPostcardStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
    },
    topHeaderWrap: {
      paddingHorizontal: MIDS_SPACING.ribbonInsetX,
      paddingBottom: 6,
      backgroundColor: c.surface.paper.hex,
    },
    headerOuter: {
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
      paddingVertical: MIDS_SPACING.hair,
    },
    headerInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.hairline.hex,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: MIDS_SPACING.xxs,
      paddingRight: 10,
      gap: MIDS_SPACING.xs,
    },
    backBtn: {
      minWidth: MIDS_SPACING.touchMin + 4,
      minHeight: MIDS_SPACING.touchMin + 4,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: c.border.rule.hex,
    },
    backText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    headerTitleCol: {
      flex: 1,
      minWidth: 0,
      gap: MIDS_SPACING.hair,
    },
    headerTitle: {
      fontFamily: SERIF,
      fontSize: 15,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    headerPrivacy: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: MIDS_SPACING.ribbonInsetX,
      paddingTop: 10,
      gap: MIDS_SPACING.ribbonInsetX,
    },
    envelopeOuter: {
      borderRadius: MIDS_RADIUS.sheet,
      paddingHorizontal: MIDS_SPACING.sm,
      paddingTop: 18,
      paddingBottom: MIDS_SPACING.sm,
      position: 'relative',
      overflow: 'hidden',
    },
    envelopeFlap: {
      height: 14,
      marginHorizontal: MIDS_SPACING.md,
      marginBottom: -6,
      borderTopLeftRadius: MIDS_RADIUS.chip,
      borderTopRightRadius: MIDS_RADIUS.chip,
    },
    postcardCard: {
      borderWidth: 0,
      borderRadius: MIDS_RADIUS.card,
      paddingHorizontal: MIDS_SPACING.lg,
      paddingVertical: MIDS_SPACING.lg,
      gap: 18,
    },
    cardTopMeta: {
      gap: MIDS_SPACING.xs,
    },
    seasonBadgeText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
    },
    whisperBlock: {
      gap: 10,
      paddingVertical: 6,
    },
    whisperMainText: {
      fontFamily: SERIF,
      fontSize: 20,
      lineHeight: 30,
      letterSpacing: track.serif(20),
    },
    whisperSubText: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 19,
    },
    cardFooter: {
      paddingTop: MIDS_SPACING.sm,
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.sm,
    },
    imprintCol: {
      flex: 1,
      minWidth: 140,
      gap: MIDS_SPACING.xxs,
    },
    footerCaption: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
    },
    sealWrap: {
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      gap: 12,
      minWidth: 68,
      maxWidth: 120,
    },
    sealStampBox: {
      width: 48,
      height: 48,
      borderRadius: MIDS_RADIUS.seal,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealGlyphText: {
      fontFamily: SERIF,
      fontSize: 15,
    },
    sealTitleText: {
      fontFamily: SANS,
      fontSize: 10,
      fontWeight: '600',
      maxWidth: 112,
      textAlign: 'center',
    },
    controlSection: {
      gap: 8,
    },
    sectionLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.ink.secondary.hex,
    },
    toneRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: MIDS_SPACING.xs,
    },
    horizontalChipRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.xs,
      paddingVertical: MIDS_SPACING.hair,
      paddingRight: MIDS_SPACING.md,
    },
    whisperChipRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: 10,
      paddingVertical: MIDS_SPACING.hair,
      paddingRight: MIDS_SPACING.md,
    },
    optionChip: {
      minWidth: MIDS_SPACING.touchMin + 4,
      minHeight: MIDS_SPACING.touchMin,
      paddingHorizontal: 14,
      borderRadius: MIDS_RADIUS.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: c.surface.inkwell.hex,
    },
    whisperChip: {
      width: 248,
      minHeight: 58,
      paddingHorizontal: MIDS_SPACING.md,
      paddingVertical: 10,
      borderRadius: MIDS_RADIUS.card,
      alignItems: 'flex-start',
      justifyContent: 'center',
      backgroundColor: c.surface.inkwell.hex,
    },
    whisperChipActive: {
      backgroundColor: c.surface.hanjiCard.hex,
    },
    whisperChipText: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 19,
      fontWeight: '600',
      color: c.ink.secondary.hex,
      textAlign: 'left',
    },
    optionChipActive: {
      backgroundColor: c.surface.hanjiCard.hex,
    },
    optionChipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    optionChipTextActive: {
      color: c.accent.vermilion.hex,
      fontWeight: '700',
    },
    actionSection: {
      gap: 10,
      paddingTop: MIDS_SPACING.xxs,
    },
    sharePrimaryBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: 52,
      borderRadius: MIDS_RADIUS.pill,
      paddingHorizontal: 20,
      paddingVertical: MIDS_SPACING.sm,
      backgroundColor: mode === 'dark' ? c.accent.apricot.hex : c.accent.sealWax.hex,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sharePrimaryText: {
      fontFamily: SANS,
      fontSize: 14,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
    statusText: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.secondary.hex,
    },
    fallbackInput: {
      minHeight: 88,
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 10,
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.default.hex,
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.primary.hex,
    },
    v42GalleryRow: {
      gap: 10,
      paddingVertical: 4,
    },
    v42GalleryCard: {
      width: 92,
      borderRadius: MIDS_RADIUS.card,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.hanjiCard.hex,
      padding: 6,
      alignItems: 'center',
      gap: 4,
    },
    v42GalleryCardLocked: {
      opacity: 0.62,
    },
    v42GalleryImg: {
      width: 78,
      height: 112,
      borderRadius: MIDS_RADIUS.chip,
    },
    v42GalleryImgLocked: {
      opacity: 0.32,
    },
    v42GalleryName: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    v42GalleryHint: {
      fontFamily: SANS,
      fontSize: 10,
      color: c.ink.secondary.hex,
    },
    v42ZoomBackdrop: {
      borderRadius: MIDS_RADIUS.sheet,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.hanjiCard.hex,
      overflow: 'hidden',
    },
    v42ZoomCard: {
      position: 'relative',
      width: '100%',
      aspectRatio: 9 / 16,
    },
    v42ZoomImg: {
      width: '100%',
      height: '100%',
    },
    v42ZoomThinBar: {
      position: 'absolute',
      left: MIDS_SPACING.sm,
      right: MIDS_SPACING.sm,
      bottom: MIDS_SPACING.sm,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.card,
      backgroundColor: c.surface.floatingScrim.hex,
      gap: MIDS_SPACING.xs,
    },
    v42ZoomTitle: {
      flex: 1,
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.primary.hex,
    },
    v42ZoomActions: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    v42ZoomBtnPrimary: {
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.apricot.hex,
      justifyContent: 'center',
      alignItems: 'center',
    },
    v42ZoomBtnPrimaryText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
    v42ZoomBtnClose: {
      minHeight: 36,
      paddingHorizontal: 10,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.inkwell.hex,
      justifyContent: 'center',
      alignItems: 'center',
    },
    v42ZoomBtnCloseText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
  });
}

const POSTCARD_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildPostcardStyles>>
> = {
  light: buildPostcardStyles('light'),
  dark: buildPostcardStyles('dark'),
};
