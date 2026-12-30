// Phase 9 Non-Form Hanji Dream Postcard Preview & Offline Share Sheet.
// - Museum-grade hanji envelope unfold preview (Anticipation -> Unfold -> Settle) powered by
//   computePostcardEnvelopeStaging (100% useNativeDriver: true, reduceMotion & quietMode safe).
// - Zero raw worry text, zero PII, zero unowned seal spoilers, 0 Hangul in locale='en' (strict tIn),
//   WCAG AAA text & SC 1.4.11 non-text contrast in light/dark paper modes, SafeArea + ScrollView
//   for 360dp / 2.0x fontScale, >= 44x44pt touch targets, React 19 StrictMode safe,
//   single Phase 5 sensory sync (seal_stamp), and 0ms K3 109 halt & sheet close.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, tIn, type Locale } from '../i18n';
import { PHASE1_PALETTE } from '../screens/phase1/phase1Assets';
import { HANJI_DEPTH_STYLES } from '../screens/phase2/AmbientCraftLayers';
import { phase2Sensory } from '../screens/phase2/phase2Sensory';
import { KText, SANS, SERIF, track } from '../ui/type';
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
  readonly raisingState: Phase1RaisingState;
  readonly nowMs?: number;
  readonly tzOffsetMin?: number;
  readonly weatherMood?: ManualWeatherMood;
  readonly featuredDialogue?: SelectedMungsilDialogue | null;
  readonly locale?: Locale;
  readonly surfaceMode?: HanjiPostcardSurfaceMode;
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

function getEaseOut(): ((v: number) => number) | undefined {
  if (typeof Easing?.out === 'function' && typeof Easing?.cubic === 'function') {
    return Easing.out(Easing.cubic);
  }
  return undefined;
}

export function HanjiDreamPostcardSheet({
  raisingState,
  nowMs,
  tzOffsetMin = 540,
  weatherMood = 'clear',
  featuredDialogue = null,
  locale,
  surfaceMode: initialSurfaceMode = 'light',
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
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);
  const sensoryOpts = {
    quiet: quiet || reduceMotion,
    audioEnabled,
    hapticsEnabled,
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
  const sealRingProg = useRef<Animated.Value | null>(makeAnimVal(0));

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
    sealRingProg.current?.setValue(0);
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
    const sVal = sealRingProg.current;

    if (quiet || staging.halted) {
      activeAnimRef.current?.stop();
      activeAnimRef.current = null;
      fVal?.setValue(0);
      cVal?.setValue(0);
      sVal?.setValue(0);
      return () => undefined;
    }

    if (!fVal || !cVal || !sVal || typeof Animated?.sequence !== 'function') {
      fVal?.setValue(1);
      cVal?.setValue(1);
      sVal?.setValue(1);
      return () => undefined;
    }

    activeAnimRef.current?.stop();
    fVal.setValue(0);
    cVal.setValue(0);
    sVal.setValue(0);

    const easeOut = getEaseOut();
    const anim = staging.isReducedMotionFallback
      ? Animated.parallel([
          Animated.timing(cVal, {
            toValue: 1,
            duration: staging.opacityDurationMs,
            useNativeDriver: true,
          }),
          Animated.timing(sVal, {
            toValue: 1,
            duration: staging.opacityDurationMs,
            useNativeDriver: true,
          }),
        ])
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
          // Seal landing ring delayed impact -> settle
          Animated.sequence([
            Animated.delay(staging.sealDelayMs),
            Animated.timing(sVal, {
              toValue: 1,
              duration: staging.unfold.durationMs,
              easing: easeOut,
              useNativeDriver: true,
            }),
            Animated.timing(sVal, {
              toValue: 0.72,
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
        sVal.setValue(staging.isReducedMotionFallback ? 1 : 0.72);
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

  const sealRingStyle = sealRingProg.current
    ? staging.isReducedMotionFallback
      ? {
          opacity: sealRingProg.current.interpolate({
            inputRange: [0, 1],
            outputRange: [palette.sealRingAlpha, palette.sealRingAlpha],
            extrapolate: 'clamp',
          }),
        }
      : {
          opacity: sealRingProg.current.interpolate({
            inputRange: [0, 0.72, 1],
            outputRange: [0.35, palette.sealRingAlpha, palette.sealRingAlpha],
            extrapolate: 'clamp',
          }),
          transform: [
            {
              scale: sealRingProg.current.interpolate({
                inputRange: [0, 0.72, 1],
                outputRange: [staging.anticipation.sealRingScale, staging.settle.sealRingScale, staging.unfold.sealRingScale],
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
      {/* Top double-ink-rule hanji header */}
      <View style={[styles.topHeaderWrap, { paddingTop: topOffset }]} testID="phase9-postcard-header">
        <View style={[styles.headerOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.headerInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                onBackToMaru();
              }}
              style={styles.backBtn}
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
              <KText style={styles.headerPrivacy} numberOfLines={2} testID="phase9-postcard-privacy">
                {tIn(activeLocale, 'phase9.postcard.privacyBadge')}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* SafeArea + ScrollView content (360dp & 2.0x fontScale overflow-free) */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomOffset }]}
        showsVerticalScrollIndicator={false}
        bounces={false}
        testID="phase9-postcard-scroll"
      >
        {/* Hanji Envelope Unfold Preview Stage */}
        <View
          style={[
            styles.envelopeOuter,
            {
              backgroundColor: palette.envelopeBg,
              borderColor: palette.borderRule,
            },
          ]}
          accessible
          accessibilityLabel={card.altText}
          testID="phase9-envelope-stage"
        >
          {/* Envelope top flap */}
          <AnimView
            style={[
              styles.envelopeFlap,
              {
                backgroundColor: palette.envelopeFlapBg,
                borderColor: palette.borderRule,
              },
              flapStyle,
            ]}
            testID="phase9-envelope-flap"
          >
            <View style={[styles.envelopeFlapNotch, { borderColor: palette.borderRule }]} />
          </AnimView>

          {/* Unfolding Hanji Dream Postcard */}
          <AnimView
            style={[
              styles.postcardCard,
              {
                backgroundColor: palette.paperBg,
                borderColor: palette.borderRule,
              },
              cardAnimStyle,
            ]}
            testID="phase9-postcard-card"
          >
            <View style={[styles.postcardInnerRule, { borderColor: palette.borderRule }]}>
              {/* Seasonal 24-solar-term header */}
              <View style={styles.cardTopMeta}>
                <KText
                  style={[styles.seasonBadgeText, { color: palette.accentInk }]}
                  testID="phase9-season-badge"
                >
                  {card.seasonTheme.badgeText}
                </KText>
                <View style={[styles.cardAccentLine, { backgroundColor: palette.borderRule }]} />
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

              {/* Footer: Static mongmang.ink imprint + Vermilion Seal Emblem & landing ring */}
              <View style={[styles.cardFooter, { borderTopColor: palette.borderRule }]}>
                <View style={styles.imprintCol}>
                  <KText style={[styles.imprintText, { color: palette.inkSecondary }]}>
                    {card.imprintDomain}
                  </KText>
                  <KText style={[styles.footerCaption, { color: palette.inkSecondary }]}>
                    {card.footerCaption}
                  </KText>
                </View>

                <View style={styles.sealWrap} testID="phase9-seal-emblem">
                  <View style={styles.sealBoxWrap}>
                    <AnimView
                      pointerEvents="none"
                      style={[
                        styles.sealLandingRing,
                        {
                          borderColor: palette.sealRingHex,
                        },
                        sealRingStyle,
                      ]}
                      testID="phase9-seal-ring"
                    />
                    <View
                      style={[
                        styles.sealStampBox,
                        {
                          backgroundColor: palette.sealBg,
                          borderColor: palette.sealBorder,
                        },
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
                  </View>
                  <KText
                    style={[styles.sealTitleText, { color: palette.inkSecondary }]}
                    numberOfLines={2}
                  >
                    {card.sealEmblem.title}
                  </KText>
                </View>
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
              style={[styles.optionChip, surfaceMode === 'light' && styles.optionChipActive]}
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
              style={[styles.optionChip, surfaceMode === 'dark' && styles.optionChipActive]}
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
              style={styles.optionChip}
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
              style={[styles.optionChip, useDefaultMark && styles.optionChipActive]}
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

            {unlockedSeals.map((spec) => {
              const selected = !useDefaultMark && effectiveSelectedSealId === spec.id;
              const label = `${spec.glyph} ${getInkSealTitle(spec, activeLocale)}`;
              return (
                <Pressable
                  key={spec.id}
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                    clearShareFeedback();
                    setUseDefaultMark(false);
                    setSelectedSealId(spec.id);
                  }}
                  style={[styles.optionChip, selected && styles.optionChipActive]}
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
            contentContainerStyle={styles.horizontalChipRow}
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
                  style={[styles.whisperChip, active && styles.optionChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={line}
                  testID={`phase9-whisper-chip-${preset.id}`}
                >
                  <KText
                    style={[styles.optionChipText, active && styles.optionChipTextActive]}
                    numberOfLines={1}
                  >
                    {line}
                  </KText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* 1-Tap Offline OS Share CTA + Safe Copy Fallback */}
        <View style={styles.actionSection}>
          <Pressable
            onPress={handleShare}
            style={styles.sharePrimaryBtn}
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

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  topHeaderWrap: {
    paddingHorizontal: 14,
    paddingBottom: 6,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  headerOuter: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 2,
  },
  headerInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingRight: 10,
    gap: 8,
  },
  backBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: PHASE1_PALETTE.inkRule,
  },
  backText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
  },
  headerTitleCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headerTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  headerPrivacy: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    gap: 14,
  },
  envelopeOuter: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingTop: 22,
    paddingBottom: 14,
    position: 'relative',
  },
  envelopeFlap: {
    height: 18,
    marginHorizontal: 12,
    marginBottom: -8,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  envelopeFlapNotch: {
    width: 36,
    height: 1,
    borderTopWidth: 1,
  },
  postcardCard: {
    borderWidth: 1,
    padding: 5,
  },
  postcardInnerRule: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 18,
    gap: 18,
  },
  cardTopMeta: {
    gap: 8,
  },
  seasonBadgeText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
  },
  cardAccentLine: {
    width: 32,
    height: 1,
  },
  whisperBlock: {
    gap: 10,
    paddingVertical: 6,
  },
  whisperMainText: {
    fontFamily: SERIF,
    fontSize: 17,
    lineHeight: 27,
    letterSpacing: track.serif(17),
  },
  whisperSubText: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 19,
  },
  cardFooter: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  imprintCol: {
    flex: 1,
    minWidth: 140,
    gap: 4,
  },
  imprintText: {
    fontFamily: SERIF,
    fontSize: 12,
    letterSpacing: track.serif(12),
  },
  footerCaption: {
    fontFamily: SANS,
    fontSize: 11,
    lineHeight: 16,
  },
  sealWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    gap: 5,
    minWidth: 64,
    maxWidth: 120,
  },
  sealBoxWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealLandingRing: {
    position: 'absolute',
    top: -4,
    right: -4,
    bottom: -4,
    left: -4,
    borderWidth: 2,
    borderRadius: 4,
  },
  sealStampBox: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderWidth: 1,
    borderRadius: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealGlyphText: {
    fontFamily: SERIF,
    fontSize: 14,
  },
  sealTitleText: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '600',
    maxWidth: 112,
    textAlign: 'center',
  },
  controlSection: {
    gap: 6,
  },
  sectionLabel: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: PHASE1_PALETTE.inkSub,
  },
  toneRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  horizontalChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  optionChip: {
    minWidth: 44,
    minHeight: 44,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#6B5B4B',
  },
  whisperChip: {
    minWidth: 44,
    minHeight: 44,
    maxWidth: 240,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#6B5B4B',
  },
  optionChipActive: {
    borderTopColor: '#8E2A1C',
    borderBottomColor: '#8E2A1C',
  },
  optionChipText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  optionChipTextActive: {
    color: PHASE1_PALETTE.ink,
    fontWeight: '700',
  },
  actionSection: {
    gap: 10,
    paddingTop: 4,
  },
  sharePrimaryBtn: {
    minWidth: 44,
    minHeight: 48,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#8E2A1C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sharePrimaryText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '700',
    color: '#FAF6EE',
  },
  statusText: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: PHASE1_PALETTE.inkSub,
  },
  fallbackInput: {
    minHeight: 88,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: '#6B5B4B',
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: PHASE1_PALETTE.ink,
  },
});
