// Phase 1 보자기 3시간 한국 명소 외출 준비 · 외출 중 · 19.5:9 통일 수채 엽서 귀환 뷰.
// - 외출 준비: maru-bojagi-outing.jpg(19.5:9) 무볼터치 뽀귄 + 홍매화, 비-폼 행선지 띠(주홍 점 표식) + 주홍 출발 낙관.
// - [H-2] 외출 중(traveling) 조기 엽서 스포일러 차단 + 현재 선택 명소의 실제 방문 여부(visitedDestinations)만 판정.
// - 귀환 엽서(OutingReturnPostcardView): Gate 0 통일 수채 엽서 3종 + 동행 친구 + 기념품 + 2줄 시구 + 주홍 간직 낙관.
import { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_DURATIONS,
  MIDS_RADIUS,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, t, tIn, type Locale } from '../../i18n';
import {
  BOJAGI_PROP_IDS,
  OUTING_DESTINATIONS,
  OUTING_DESTINATION_IDS,
  REFRESHMENT_IDS,
  SEAL_CORNER_POSITIONS,
  V42_OUTING_COMPANION_IDS,
  V42_OUTING_DESTINATIONS,
  V42_OUTING_DESTINATION_IDS,
  getInkSealTitle,
  getSealCornerLabel,
  getV42DestinationName,
  getV42DestinationPreview,
  getV42DestinationRegion,
  getV42DestinationUnlockHint,
  getV42PostcardStory,
  resolveCompanionPostcardComment,
  resolveUnlockedV42Destinations,
  ritualChoreographer,
  type AppliedPostcardSeal,
  type BojagiPropId,
  type InkSealId,
  type InkSealSpec,
  type OutingArchive,
  type OutingDestinationId,
  type OutingPostcardSpec,
  type OutingReturnReceipt,
  type OutingSouvenirSpec,
  type OutingStatusView,
  type RefreshmentId,
  type RitualChoreographer,
  type SealCornerPosition,
  type V42OutingCompanionId,
  type V42OutingDestinationId,
} from '../../raising';
import {
  BojagiFoldLivingLayer,
  DiurnalAtmosphereBreathLayer,
  SealStampLivingOverlay,
} from '../../raising/LivingStagingOverlay';
import { useLivingMotion } from '../../raising/useLivingMotion';
import { DioramaStageHost } from '../../ui/motion/DioramaStageHost';
import {
  PHASE_B_PORTRAIT_DIMENSIONS,
  getR4DioramaStageLayers,
} from '../../ui/motion/dioramaR4Assets';
import {
  resolvePhaseCSealMiniSourceByGlyph,
  resolveV42PostcardSource,
} from '../../ui/motion/phaseCLivingAssets';
import { getSafeStatusBar } from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon } from '../../ui/v4/MongmangOssIcons';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';
import { VermilionSealButton, getHanjiDepthStyles } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { getPhase1SceneSource } from './phase1Assets';
import {
  localizeCastName,
  localizeDestinationMeta,
  localizeOutingQuietMessage,
  localizePostcard,
  localizePropName,
  localizeRefreshmentName,
  localizeSouvenir,
} from './phase1LocaleText';

/** [H-2] 외출 상태별 우측 주홍 낙관 동작 순수 판정(traveling 중 엽서 스포일러 0% 차단) */
export function resolveOutingSealAction(input: {
  readonly isReady: boolean;
  readonly isTraveling: boolean;
}): 'claim' | 'back_maru' | 'depart' {
  if (input.isReady) return 'claim';
  if (input.isTraveling) return 'back_maru';
  return 'depart';
}

/** [H-2] 선택한 명소의 귀환 엽서 보기 버튼 노출 여부(미방문 명소·외출 중·고요 모드 스포일러 차단) */
export function canViewSelectedDestinationPostcard(input: {
  readonly outingArchive: OutingArchive;
  readonly selectedDest: OutingDestinationId;
  readonly isReady: boolean;
  readonly isTraveling: boolean;
  readonly quiet?: boolean;
}): boolean {
  if (input.quiet) return false;
  if (input.isReady) return true;
  if (input.isTraveling) return false;
  return input.outingArchive.visitedDestinations.includes(input.selectedDest);
}

const DEST_LABEL_KEYS: Readonly<
  Record<
    OutingDestinationId,
    'phase1.outing.dest.gyeongju' | 'phase1.outing.dest.andong' | 'phase1.outing.dest.jeju'
  >
> = {
  gyeongju: 'phase1.outing.dest.gyeongju',
  andong: 'phase1.outing.dest.andong',
  jeju: 'phase1.outing.dest.jeju',
};

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

const DEFAULT_PAIR_BY_DEST: Readonly<
  Record<OutingDestinationId, { readonly snack: RefreshmentId; readonly prop: BojagiPropId }>
> = {
  gyeongju: { snack: 'gotgam', prop: 'hanji_lantern' },
  andong: { snack: 'yakgwa', prop: 'river_compass' },
  jeju: { snack: 'yuja_tea', prop: 'camellia_ribbon' },
};

export interface BojagiOutingViewProps {
  readonly outingStatus: OutingStatusView;
  readonly outingArchive: OutingArchive;
  readonly initialDestination?: OutingDestinationId;
  readonly cumulativeDays?: number;
  readonly jolguVisited?: boolean;
  readonly selectedCompanion?: V42OutingCompanionId;
  readonly onSelectCompanion?: (companionId: V42OutingCompanionId) => void;
  readonly onSelectV42Destination?: (destId: V42OutingDestinationId) => void;
  readonly quiet?: boolean;
  readonly quietRestMode?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly choreographer?: RitualChoreographer;
  readonly diurnalHourOrPhase?: number | string;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onDepartOuting: (
    snackId: RefreshmentId,
    propId: BojagiPropId,
    destinationId: OutingDestinationId,
  ) => void;
  readonly onClaimOuting: () => void;
  readonly onWelcomeOutingNow?: () => void;
  readonly onOpenPostcard: (destinationId: OutingDestinationId) => void;
  readonly onBackToMaru: () => void;
}

export function BojagiOutingView({
  outingStatus,
  outingArchive,
  initialDestination = 'gyeongju',
  cumulativeDays = 1,
  jolguVisited = false,
  selectedCompanion = 'solo',
  onSelectCompanion,
  onSelectV42Destination,
  quiet = false,
  quietRestMode = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  choreographer,
  diurnalHourOrPhase = 'day',
  themeMode = 'light',
  locale,
  onDepartOuting,
  onClaimOuting,
  onWelcomeOutingNow,
  onOpenPostcard,
  onBackToMaru,
}: BojagiOutingViewProps) {
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = BOJAGI_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const motionSpec = resolveMidsMotionSpec('sealStamp', { reduceMotion, quietMode: quiet });
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const activeTripDest =
    outingStatus.phase === 'traveling' || outingStatus.phase === 'ready_to_claim'
      ? outingStatus.destinationId
      : null;
  const [selectedDest, setSelectedDest] = useState<OutingDestinationId>(
    activeTripDest ?? initialDestination,
  );
  const [selectedV42Dest, setSelectedV42Dest] = useState<V42OutingDestinationId>(
    activeTripDest ?? initialDestination,
  );
  const [localCompanion, setLocalCompanion] = useState<V42OutingCompanionId>(selectedCompanion);
  const [knotTyingActive, setKnotTyingActive] = useState<boolean>(false);
  const activeCompanion = onSelectCompanion ? selectedCompanion : localCompanion;
  const unlockedV42Dests = resolveUnlockedV42Destinations({ cumulativeDays, jolguVisited });
  const knotTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (knotTimerRef.current) clearTimeout(knotTimerRef.current);
  }, []);
  const [snackId, setSnackId] = useState<RefreshmentId>(DEFAULT_PAIR_BY_DEST[selectedDest].snack);
  const [propId, setPropId] = useState<BojagiPropId>(DEFAULT_PAIR_BY_DEST[selectedDest].prop);
  const previewOpacity = useRef<Animated.Value | null>(makeAnimVal(1));
  const previewLift = useRef<Animated.Value | null>(makeAnimVal(0));
  const prevDestRef = useRef<OutingDestinationId>(selectedDest);
  const previewAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const oVal = previewOpacity.current;
    const lVal = previewLift.current;
    previewAnimRef.current?.stop();
    previewAnimRef.current = null;
    if (quiet || !oVal || !lVal || typeof Animated?.timing !== 'function') {
      prevDestRef.current = selectedDest;
      oVal?.setValue(1);
      lVal?.setValue(0);
      return () => undefined;
    }
    if (prevDestRef.current === selectedDest) {
      if (reduceMotion) {
        oVal.setValue(1);
        lVal.setValue(0);
      }
      return () => undefined;
    }
    prevDestRef.current = selectedDest;
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    if (reduceMotion || typeof Animated?.parallel !== 'function') {
      lVal.setValue(0);
      oVal.setValue(0.72);
      const fade = Animated.timing(oVal, {
        toValue: 1,
        duration: MIDS_DURATIONS.reducedFade,
        easing: easeOut,
        useNativeDriver: true,
      });
      previewAnimRef.current = fade;
      fade.start();
      return () => {
        fade.stop();
        if (previewAnimRef.current === fade) previewAnimRef.current = null;
      };
    }
    oVal.setValue(0.62);
    lVal.setValue(4);
    const anim = Animated.parallel([
      Animated.timing(oVal, {
        toValue: 1,
        duration: MIDS_DURATIONS.impactScroll,
        easing: easeOut,
        useNativeDriver: true,
      }),
      Animated.timing(lVal, {
        toValue: 0,
        duration: MIDS_DURATIONS.impactScroll,
        easing: easeOut,
        useNativeDriver: true,
      }),
    ]);
    previewAnimRef.current = anim;
    anim.start();
    return () => {
      anim.stop();
      if (previewAnimRef.current === anim) previewAnimRef.current = null;
    };
  }, [selectedDest, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const previewAnimStyle =
    previewOpacity.current && previewLift.current
      ? reduceMotion
        ? { opacity: previewOpacity.current }
        : {
            opacity: previewOpacity.current,
            transform: [{ translateY: previewLift.current }],
          }
      : undefined;
  const livingMotion = useLivingMotion({
    reduceMotion,
    quiet,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
    choreographer: choreographer ?? ritualChoreographer,
  });

  const handleSelectDest = (dest: OutingDestinationId) => {
    phase2Sensory.triggerSensory('stone_select', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
    livingMotion.triggerBojagiPhase('packing', 2, false);
    setSelectedDest(dest);
    setSnackId(DEFAULT_PAIR_BY_DEST[dest].snack);
    setPropId(DEFAULT_PAIR_BY_DEST[dest].prop);
  };

  const handleCycleSnack = () => {
    phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
    livingMotion.triggerBojagiPhase('packing', 2, false);
    const idx = REFRESHMENT_IDS.indexOf(snackId);
    setSnackId(REFRESHMENT_IDS[(idx + 1) % REFRESHMENT_IDS.length]!);
  };

  const handleCycleProp = () => {
    phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
    livingMotion.triggerBojagiPhase('packing', 2, false);
    const idx = BOJAGI_PROP_IDS.indexOf(propId);
    setPropId(BOJAGI_PROP_IDS[(idx + 1) % BOJAGI_PROP_IDS.length]!);
  };

  const isTraveling = outingStatus.phase === 'traveling';
  const isReady = outingStatus.phase === 'ready_to_claim';
  const showPostcardLink = canViewSelectedDestinationPostcard({
    outingArchive,
    selectedDest,
    isReady,
    isTraveling,
    quiet,
  });

  const remHours = Math.floor(outingStatus.remainingMs / 3_600_000);
  const remMins = Math.max(0, Math.floor((outingStatus.remainingMs % 3_600_000) / 60_000));

  const headerTitle = quiet
    ? t('phase1.outing.headerQuiet')
    : isReady
      ? t('phase1.outing.headerReady')
      : isTraveling && outingStatus.destinationId
        ? t('phase1.outing.headerTravel', { dest: t(DEST_LABEL_KEYS[outingStatus.destinationId]) })
        : t('phase1.outing.headerTitle');

  const headerRight = isTraveling
    ? t('phase1.outing.remaining', { hours: remHours, mins: remMins })
    : t('phase1.outing.durationLabel');

  const sealAction = resolveOutingSealAction({ isReady, isTraveling });
  const sealLabel =
    sealAction === 'claim'
      ? t('phase1.outing.sealClaim')
      : sealAction === 'back_maru'
        ? t('phase1.common.backMaru')
        : t('phase1.outing.sealDepart');

  const handleSelectV42Dest = (dest: V42OutingDestinationId) => {
    if (!unlockedV42Dests.includes(dest)) return;
    const base = V42_OUTING_DESTINATIONS[dest].baseDestinationId;
    setSelectedV42Dest(dest);
    onSelectV42Destination?.(dest);
    handleSelectDest(base);
  };

  const handlePressSeal = () => {
    if (sealAction === 'claim') {
      onClaimOuting();
      return;
    }
    if (sealAction === 'back_maru') {
      onBackToMaru();
      return;
    }
    livingMotion.triggerBojagiPhase('departing', 2, false);
    (choreographer ?? ritualChoreographer).triggerRitual('bojagi_tie', {
      quietMode: quiet,
      reduceMotion,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    if (reduceMotion) {
      onDepartOuting(snackId, propId, selectedDest);
      return;
    }
    setKnotTyingActive(true);
    if (knotTimerRef.current) clearTimeout(knotTimerRef.current);
    knotTimerRef.current = setTimeout(() => {
      setKnotTyingActive(false);
      onDepartOuting(snackId, propId, selectedDest);
    }, MIDS_DURATIONS.bojagiKnotTransition);
  };

  const localizedQuietMsg = localizeOutingQuietMessage(
    outingStatus.phase,
    outingStatus.quietMessage,
    activeLocale,
  );
  const dialogueText = quiet
    ? t('phase1.maru.quietLine')
    : isTraveling || isReady
      ? localizedQuietMsg
      : t('phase1.outing.ppogwinGuide');

  const snackName = localizeRefreshmentName(snackId, activeLocale);
  const propName = localizePropName(propId, activeLocale);
  const selectedDestMeta = localizeDestinationMeta(selectedDest, activeLocale);
  const outingSubjectName = localizeCastName('mongmang', activeLocale);
  const selectedDestVisited = outingArchive.visitedDestinations.includes(selectedDest);

  const SafeStatusBar = getSafeStatusBar();

  return (
    <View style={styles.root} testID="phase1-bojagi-outing-view">
      {SafeStatusBar && (
        <SafeStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      )}
      <DioramaStageHost
        stageId="bojagi-outing"
        staticSource={getPhase1SceneSource('maru_bojagi')}
        layeredSources={getR4DioramaStageLayers('bojagi-outing')}
        sourceDimensions={PHASE_B_PORTRAIT_DIMENSIONS}
        reduceMotion={reduceMotion}
        quietRestMode={quietRestMode || quiet}
        crisisHalted={quiet}
        testID="v4-stage-bojagi-outing"
      />

      {/* P0-4: Top 24% warm dark scrim over attic rafters for light status bar readability (CR >= 7:1) */}
      <SmoothScrimGradient
        direction="top-to-bottom"
        color={MIDS_COLORS.dark.surface.nightStatusBarScrim.hex}
        fromOpacity={0.48}
        toOpacity={0}
        stopCount={16}
        width={viewportW}
        height={Math.round(viewportH * 0.24)}
        style={styles.topScrimHost}
        testID="v41-bojagi-top-scrim"
      />

      {/* Phase 7 낮->황혼->밤 유기적 빛 전환 (배경 위 · HUD 아래 zIndex: 1 단일 배치) */}
      <DiurnalAtmosphereBreathLayer
        hourOrPhase={diurnalHourOrPhase}
        quiet={quiet}
        reduceMotion={reduceMotion}
      />

      {/* Phase 7 보자기 4모서리 스태거 접힘 이징 & 출발 상승 여운 레이어 */}
      <BojagiFoldLivingLayer
        response={livingMotion.bojagiResponse}
        pulseKey={livingMotion.bojagiPulseKey}
        quiet={quiet}
        reduceMotion={reduceMotion}
        themeMode={midsTheme.mode}
      />

      {/* 상단 비-폼 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase1-outing-top-hud">
        <View style={[styles.ribbonOuter, depthStyles.ribbonOuter]}>
          <View style={[styles.topRibbonInner, depthStyles.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                onBackToMaru();
              }}
              style={({ pressed }) => [styles.backBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.backMaru')}
              testID="phase1-outing-back-btn"
            >
              <View style={styles.backBtnRow}>
                <MongmangOssIcon
                  name="caret-left"
                  size={16}
                  color={midsTheme.colors.ink.primary.hex}
                  testID="v4-bojagi-back-icon"
                />
                <KText style={styles.backBtnText}>{t('phase1.common.backMaru')}</KText>
              </View>
            </Pressable>

            <View style={styles.headerCenter}>
              <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                {headerTitle}
              </KText>
              <KText style={styles.headerSub} numberOfLines={1}>
                {headerRight}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* 하단 비-폼 행선지 선택 띠 + 보자기 꾸림 요약 + 대사 띠 + 주홍 출발 낙관 (bottom >= 38px) */}
      <View style={[styles.bottomArea, { bottom: bottomOffset }]} testID="phase1-outing-bottom">
        {/* v4.2 8-Destination horizontal strip (3 base + 5 Day 2~6 progressive unlocks + P2-2 8곳 scroll hint) */}
        <View style={[styles.ribbonOuter, depthStyles.dockOuter, styles.destStripOuter]}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.destRow, depthStyles.innerHighlight]}
            testID="phase1-outing-dest-strip"
          >
            {V42_OUTING_DESTINATION_IDS.map((destId, idx) => {
              const unlocked = unlockedV42Dests.includes(destId);
              const active = selectedV42Dest === destId;
              const isBase = (OUTING_DESTINATION_IDS as readonly string[]).includes(destId);
              const label = getV42DestinationName(destId, activeLocale);
              const hint = getV42DestinationUnlockHint(destId, activeLocale);
              return (
                <View key={destId} style={styles.destSlotWrap}>
                  {idx > 0 && <View style={styles.destVertRule} />}
                  <Pressable
                    disabled={!unlocked}
                    onPress={() => handleSelectV42Dest(destId)}
                    style={({ pressed }) => [
                      styles.destBtn,
                      active && styles.destBtnActive,
                      !unlocked && styles.destBtnLocked,
                      unlocked && pressedStyle(pressed),
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active, disabled: !unlocked }}
                    accessibilityLabel={unlocked ? label : `${label} · ${hint}`}
                    testID={isBase ? `phase1-dest-${destId}` : `v42-dest-${destId}`}
                  >
                    <View style={styles.destLabelRow}>
                      {active && <View style={styles.vermilionDot} />}
                      <KText
                        style={[styles.destText, active && styles.destTextActive]}
                        numberOfLines={1}
                      >
                        {label}
                      </KText>
                    </View>
                    {!unlocked && (
                      <KText style={styles.destLockHint} numberOfLines={1}>
                        {hint}
                      </KText>
                    )}
                    <View style={[styles.destActiveRule, active && styles.destActiveRuleOn]} />
                  </Pressable>
                </View>
              );
            })}
          </ScrollView>
          <SmoothScrimGradient
            direction="right-to-left"
            color={midsTheme.colors.surface.floatingScrim.hex}
            fromOpacity={0.96}
            toOpacity={0}
            stopCount={16}
            width={88}
            height={48}
            style={styles.destScrollFade}
            testID="v42-outing-dest-scroll-fade"
          />
          <View pointerEvents="none" style={styles.destScrollHintPill} testID="v42-outing-dest-scroll-hint">
            <KText style={styles.destScrollHintText} numberOfLines={1}>
              {tIn(activeLocale, 'v42.outing.destCountHint')}
            </KText>
            <MongmangOssIcon
              name="caret-right"
              size={12}
              color={midsTheme.colors.ink.secondary.hex}
            />
          </View>
        </View>

        {/* v4.2 Companion choice row (Solo / Poksom / Jolgu / Ppogwin / Dotolryeong + P1-6 WCAG AA pill contrast) */}
        {!quiet && !isTraveling && !isReady && (
          <View style={styles.companionPickerRow} testID="v42-companion-picker">
            <View style={styles.companionHeadingPill} testID="v42-companion-heading-pill">
              <KText style={styles.companionHeadingText}>
                {tIn(activeLocale, 'v42.outing.companionHeading')}
              </KText>
            </View>
            {V42_OUTING_COMPANION_IDS.map((cid) => {
              const selected = activeCompanion === cid;
              const label =
                cid === 'solo'
                  ? tIn(activeLocale, 'v42.outing.companionSolo')
                  : localizeCastName(cid, activeLocale);
              return (
                <Pressable
                  key={cid}
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', {
                      quiet,
                      audioEnabled,
                      hapticsEnabled: effectiveHaptics,
                    });
                    setLocalCompanion(cid);
                    onSelectCompanion?.(cid);
                  }}
                  style={[styles.companionChip, selected && styles.companionChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={label}
                  testID={`v42-companion-${cid}`}
                >
                  <KText
                    style={[
                      styles.companionChipText,
                      selected && styles.companionChipTextActive,
                    ]}
                    numberOfLines={1}
                  >
                    {label}
                  </KText>
                </Pressable>
              );
            })}
          </View>
        )}

        {knotTyingActive && (
          <View style={styles.knotBanner} testID="v42-bojagi-knot-transition">
            <KText style={styles.destMetaText}>{tIn(activeLocale, 'v42.outing.knotTying')}</KText>
          </View>
        )}

        {/* 선택한 명소 감성 프리뷰 띠 (경주·안동·제주 고유 전각 + 1줄 시구 프리뷰) */}
        {!quiet && !isTraveling && !isReady && (
          <AnimView
            style={[styles.destMetaBar, previewAnimStyle]}
            testID="phase1-outing-dest-meta"
          >
            <View
              style={styles.destMiniSealBadge}
              accessible
              accessibilityLabel={V42_OUTING_DESTINATIONS[selectedV42Dest].glyph}
              testID={`phase1-outing-dest-glyph-${selectedDest}`}
            >
              <Image
                source={resolvePhaseCSealMiniSourceByGlyph(V42_OUTING_DESTINATIONS[selectedV42Dest].glyph)}
                style={styles.destMiniSealImg}
                resizeMode="cover"
                accessibilityIgnoresInvertColors
              />
            </View>
            <View style={styles.destMetaTextCol}>
              <View style={styles.destMetaTopRow}>
                <KText style={styles.destMetaText} numberOfLines={1}>
                  {tIn(activeLocale, 'phase1.outing.destMetaLine', {
                    region:
                      selectedV42Dest === selectedDest
                        ? selectedDestMeta.region
                        : getV42DestinationRegion(selectedV42Dest, activeLocale),
                    companions:
                      activeCompanion === 'solo'
                        ? outingSubjectName
                        : `${outingSubjectName} · ${localizeCastName(activeCompanion, activeLocale)}`,
                  })}
                </KText>
                {selectedDestVisited && (
                  <KText style={styles.destVisitedTag} numberOfLines={1}>
                    {tIn(activeLocale, 'phase1.outing.destVisitedTag')}
                  </KText>
                )}
              </View>
              <KText
                style={styles.destPreviewLine}
                serif="title"
                numberOfLines={2}
                testID="phase1-outing-dest-preview"
              >
                {getV42DestinationPreview(selectedV42Dest, activeLocale)}
              </KText>
              <KText style={styles.destVisitedTag} numberOfLines={1}>
                {resolveCompanionPostcardComment(activeCompanion, activeLocale)}
              </KText>
            </View>
          </AnimView>
        )}

        <View style={styles.packRow}>
          <Pressable
            onPress={handleCycleSnack}
            style={({ pressed }) => [styles.packItem, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={t('phase1.a11y.packItem', {
              label: t('phase1.outing.snackLabel'),
              name: snackName,
            })}
            testID="phase1-pack-snack-btn"
          >
            <KText style={styles.packKey}>{t('phase1.outing.snackLabel')}</KText>
            <KText style={styles.packVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {snackName}
            </KText>
          </Pressable>
          <View style={styles.packDivider} />
          <Pressable
            onPress={handleCycleProp}
            style={({ pressed }) => [styles.packItem, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={t('phase1.a11y.packItem', {
              label: t('phase1.outing.propLabel'),
              name: propName,
            })}
            testID="phase1-pack-prop-btn"
          >
            <KText style={styles.packKey}>{t('phase1.outing.propLabel')}</KText>
            <KText style={styles.packVal} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {propName}
            </KText>
          </Pressable>
        </View>

        {/* 대사 띠 + 우측 48x48 주홍 출발/수령 낙관 (Round 2 B-H4: 0 left accent stripe) */}
        <View style={styles.actionRow}>
          <View style={[styles.dialogueBox, depthStyles.speechElevation]}>
            <View style={styles.dialogueCol}>
              <KText style={styles.dialogueText} numberOfLines={1} testID="phase1-outing-dialogue">
                {dialogueText}
              </KText>
              {isTraveling && !quiet && onWelcomeOutingNow && (
                <Pressable
                  onPress={() => {
                    phase2Sensory.triggerSensory('seal_stamp', {
                      quiet,
                      audioEnabled,
                      hapticsEnabled: effectiveHaptics,
                    });
                    onWelcomeOutingNow();
                  }}
                  style={({ pressed }) => [styles.postcardLinkBtn, pressedStyle(pressed)]}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={tIn(activeLocale, 'phase1.outing.welcomeNowA11y')}
                  testID="phase1-outing-welcome-now-btn"
                >
                  <KText style={styles.postcardLinkText}>
                    {tIn(activeLocale, 'phase1.outing.welcomeNow')}
                  </KText>
                </Pressable>
              )}
              {showPostcardLink && (
                <Pressable
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                    if (isReady) onClaimOuting();
                    else onOpenPostcard(selectedDest);
                  }}
                  style={styles.postcardLinkBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase1.outing.viewPostcard')}
                  testID="phase1-outing-view-postcard-btn"
                >
                  <View style={styles.postcardLinkRow}>
                    <KText style={styles.postcardLinkText}>{t('phase1.outing.viewPostcard')}</KText>
                    <MongmangOssIcon
                      name="caret-right"
                      size={14}
                      color={midsTheme.colors.accent.vermilion.hex}
                      testID="v4-bojagi-postcard-caret"
                    />
                  </View>
                </Pressable>
              )}
            </View>
          </View>

          <VermilionSealButton
            label={sealLabel}
            accessibilityLabel={sealLabel}
            onPress={handlePressSeal}
            size={48}
            fontSize={13}
            quiet={quiet}
            audioEnabled={audioEnabled}
            hapticsEnabled={effectiveHaptics}
            reduceMotionOverride={reduceMotion}
            themeMode={midsTheme.mode}
            skipSensory={sealAction === 'depart'}
            testID="phase1-outing-depart-seal"
          />
        </View>
      </View>
    </View>
  );
}

export interface OutingReturnPostcardViewProps {
  readonly receipt: OutingReturnReceipt | null;
  readonly fallbackDestinationId?: OutingDestinationId;
  readonly v42DestinationId?: V42OutingDestinationId;
  readonly selectedCompanion?: V42OutingCompanionId;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly initialStampPickerOpen?: boolean;
  readonly appliedSeal?: AppliedPostcardSeal | null;
  readonly unlockedSeals?: readonly InkSealSpec[];
  readonly onStampPostcard?: (sealId: InkSealId, corner: SealCornerPosition) => void;
  readonly onClearPostcardStamp?: () => void;
  readonly onSharePostcard?: () => void;
  readonly onOpenDreamPostcard?: () => void;
  readonly onBackToMaru?: () => void;
  readonly onKeepPostcard: () => void;
}

const DESTINATION_SEAL_ID: Readonly<Record<OutingDestinationId, InkSealId>> = {
  gyeongju: 'seal_outing_gyeongju',
  andong: 'seal_outing_andong',
  jeju: 'seal_outing_jeju',
};

/** [H-1] 해금된 낙관 최대 12종 전체를 절단 없이 반환하며 현재 엽서 명소 낙관을 맨 앞에 우선 정렬한다 */
export function orderPostcardStampSeals(
  unlockedSeals: readonly InkSealSpec[],
  destinationId: OutingDestinationId,
): readonly InkSealSpec[] {
  const priorityId = DESTINATION_SEAL_ID[destinationId];
  const preferred = unlockedSeals.find((s) => s.id === priorityId);
  if (!preferred) return unlockedSeals;
  return [preferred, ...unlockedSeals.filter((s) => s.id !== priorityId)];
}

/** [M-3] bottomArea 실측 높이(및 선택기 펼침 폴백) 기반으로 엽서 모서리 낙관의 0px 무가림 위치를 계산한다 */
export function computeCornerStampPlacement(input: {
  readonly corner: SealCornerPosition;
  readonly topOffset: number;
  readonly bottomOffset: number;
  readonly bottomAreaHeight: number;
  readonly stampPickerOpen: boolean;
}): { readonly top?: number; readonly bottom?: number; readonly left?: number; readonly right?: number } {
  if (input.corner === 'top-right') {
    return { top: input.topOffset + 74, right: 18 };
  }
  const resolvedBottomHeight =
    input.bottomAreaHeight > 0 ? input.bottomAreaHeight : input.stampPickerOpen ? 316 : 206;
  const bottom = input.bottomOffset + resolvedBottomHeight + 12;
  if (input.corner === 'bottom-left') {
    return { bottom, left: 18 };
  }
  return { bottom, right: 18 };
}

/** 19.5:9 수채 엽서 귀환 뷰 (경주/안동/제주 + 동행 친구 + 기념품 + 2줄 시구 + 모서리 낙관 + 주홍 간직 낙관) */
export function OutingReturnPostcardView({
  receipt,
  fallbackDestinationId = 'gyeongju',
  v42DestinationId,
  selectedCompanion = 'solo',
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  locale,
  initialStampPickerOpen = false,
  appliedSeal = null,
  unlockedSeals = [],
  onStampPostcard,
  onClearPostcardStamp,
  onSharePostcard,
  onOpenDreamPostcard,
  onBackToMaru,
  onKeepPostcard,
}: OutingReturnPostcardViewProps) {
  const [stampPickerOpen, setStampPickerOpen] = useState(initialStampPickerOpen);
  const [bottomAreaHeight, setBottomAreaHeight] = useState(0);
  const [selectedCorner, setSelectedCorner] = useState<SealCornerPosition>(
    appliedSeal?.corner ?? 'bottom-right',
  );
  const [stampPulseKey, setStampPulseKey] = useState<number>(appliedSeal ? 1 : 0);
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = BOJAGI_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const motionSpec = resolveMidsMotionSpec('sealStamp', { reduceMotion, quietMode: quiet });
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const destId: OutingDestinationId = receipt?.destinationId ?? fallbackDestinationId;
  const effectiveV42Dest: V42OutingDestinationId = v42DestinationId ?? destId;
  const v42Story = getV42PostcardStory(effectiveV42Dest, activeLocale);
  const destSpec = OUTING_DESTINATIONS[destId];
  const destMeta = localizeDestinationMeta(destId, activeLocale);
  const soloSubjectName = localizeCastName('mongmang', activeLocale);
  const postcardSpec: OutingPostcardSpec = receipt?.postcard ?? destSpec.postcards[0];
  const souvenirSpec: OutingSouvenirSpec = receipt?.souvenir ?? destSpec.souvenir;
  const basePostcard = localizePostcard(postcardSpec, activeLocale);
  const baseSouvenir = localizeSouvenir(souvenirSpec, activeLocale);
  const postcard = v42Story
    ? { title: v42Story.title, lines: v42Story.lines }
    : basePostcard;
  const souvenir = v42Story
    ? { name: v42Story.souvenirName, loreLine: v42Story.souvenirLore }
    : baseSouvenir;
  const headerRegionText = v42Story
    ? `${v42Story.region} · ${v42Story.title}`
    : `${destMeta.region} · ${destMeta.name}`;
  const headerDestLabel = v42Story ? v42Story.title : t(DEST_LABEL_KEYS[destId]);
  const companionDisplayName =
    selectedCompanion !== 'solo'
      ? localizeCastName(selectedCompanion, activeLocale)
      : null;
  const companionCommentLine =
    selectedCompanion !== 'solo'
      ? resolveCompanionPostcardComment(selectedCompanion, activeLocale)
      : null;

  const orderedSeals = orderPostcardStampSeals(unlockedSeals, destId);
  const canStamp = !quiet && Boolean(onStampPostcard) && orderedSeals.length > 0;
  const cornerStampPlacementStyle = appliedSeal
    ? computeCornerStampPlacement({
        corner: appliedSeal.corner,
        topOffset,
        bottomOffset,
        bottomAreaHeight,
        stampPickerOpen,
      })
    : undefined;

  const SafeStatusBar = getSafeStatusBar();

  return (
    <View style={styles.postcardRoot} testID="phase1-outing-postcard-view">
      {SafeStatusBar && (
        <SafeStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      )}
      <View
        style={[styles.postcardArtFrame, v42Story !== null && styles.postcardArtFrameV42]}
        testID="v41-postcard-art-frame"
      >
        <Image
          source={resolveV42PostcardSource(effectiveV42Dest)}
          style={styles.sceneBg}
          resizeMode="cover"
          accessibilityIgnoresInvertColors
        />
        <SmoothScrimGradient
          direction="bottom-to-top"
          color={MIDS_COLORS.dark.surface.paper.hex}
          fromOpacity={0.92}
          toOpacity={0}
          stopCount={16}
          width={viewportW}
          height={56}
          style={styles.postcardArtBottomBridge}
          testID="v41-postcard-bottom-bridge"
        />
      </View>

      <SmoothScrimGradient
        direction="top-to-bottom"
        color={MIDS_COLORS.dark.surface.postcardTopScrim.hex}
        fromOpacity={0.52}
        toOpacity={0}
        stopCount={16}
        width={viewportW}
        height={Math.round(viewportH * 0.22)}
        style={styles.topScrimHost}
        testID="v41-postcard-top-scrim"
      />

      {/* 엽서 모서리 주홍 전각 낙관 + Phase 7 인주 번짐 링 확산 연출 (아트 중앙 무침범 · 워터마크 0%) */}
      {!quiet && appliedSeal && (
        <View
          style={[styles.cornerStampHost, cornerStampPlacementStyle]}
          accessible
          accessibilityLabel={t('phase4.postcard.stampedA11y', {
            glyph: appliedSeal.glyph,
            title: appliedSeal.title,
          })}
          testID="phase4-postcard-corner-stamp"
        >
          <SealStampLivingOverlay
            sealId={appliedSeal.sealId}
            pulseKey={stampPulseKey}
            quiet={quiet}
            reduceMotion={reduceMotion}
            themeMode={midsTheme.mode}
          >
            <View style={styles.cornerStampWrap}>
              <KText style={styles.cornerStampGlyph} serif="title">
                {appliedSeal.glyph}
              </KText>
            </View>
          </SealStampLivingOverlay>
        </View>
      )}

      {/* Borderless top floating header with Maru back action (Round 2 B-H4 & A-M3: 0 double border) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase1-postcard-top-hud">
        <View style={styles.postcardTopFloating}>
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
              (onBackToMaru ?? onKeepPostcard)();
            }}
            style={({ pressed }) => [styles.postcardBackBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={t('phase1.common.backMaru')}
            testID="v3-postcard-back-maru-btn"
          >
            <View style={styles.backBtnRow}>
              <MongmangOssIcon
                name="caret-left"
                size={16}
                color={midsTheme.colors.ink.primary.hex}
                testID="v4-postcard-back-icon"
              />
              <KText style={styles.backBtnText}>{t('phase1.common.backMaru')}</KText>
            </View>
          </Pressable>
          <View style={styles.postcardTopMetaCol}>
            <KText style={styles.postcardRegionText} numberOfLines={1}>
              {headerRegionText}
            </KText>
            <KText
              style={styles.postcardCompanionText}
              serif="title"
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              testID="phase1-postcard-companion"
            >
              {companionDisplayName
                ? tIn(activeLocale, 'v42.outing.postcardHeaderWithCompanion', {
                    dest: headerDestLabel,
                    mong: soloSubjectName,
                    friend: companionDisplayName,
                  })
                : t('phase1.postcard.companionLine', {
                    friend: soloSubjectName,
                    dest: headerDestLabel,
                  })}
            </KText>
          </View>
          {companionDisplayName && (
            <View style={styles.companionMiniStamp} testID="v42-postcard-companion-stamp">
              <KText style={styles.companionMiniStampText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.outing.companionStamp', { name: companionDisplayName })}
              </KText>
            </View>
          )}
        </View>
      </View>

      {/* Borderless bottom postcard caption + souvenir + stamp + share + single keep pill (M3-03) */}
      <View
        style={[styles.bottomArea, { bottom: bottomOffset }]}
        onLayout={(event) => {
          const measured = Math.ceil(event.nativeEvent.layout.height);
          if (measured > 0 && measured !== bottomAreaHeight) {
            setBottomAreaHeight(measured);
          }
        }}
        testID="phase1-postcard-bottom"
      >
        <View style={styles.postcardPanelFloating}>
            <KText style={styles.postcardTitle} serif="title" numberOfLines={1} testID="phase1-postcard-title">
              {postcard.title}
            </KText>

            <View style={styles.poemBlock}>
              <KText style={styles.poemLine} numberOfLines={1}>{postcard.lines[0]}</KText>
              <KText style={styles.poemLine} numberOfLines={1}>{companionCommentLine ?? postcard.lines[1]}</KText>
            </View>

            {canStamp && stampPickerOpen && (
              <View style={styles.stampPickerBlock} testID="phase4-postcard-stamp-picker">
                <View style={styles.stampCornerRow}>
                  <KText style={styles.stampCornerLabel}>
                    {t('phase4.postcard.stampCornerLabel')}
                  </KText>
                  {SEAL_CORNER_POSITIONS.map((corner) => {
                    const active = selectedCorner === corner;
                    const cornerLabel = getSealCornerLabel(corner, activeLocale);
                    return (
                      <Pressable
                        key={corner}
                        onPress={() => {
                          phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                          setSelectedCorner(corner);
                          if (appliedSeal && onStampPostcard) {
                            setStampPulseKey((k) => k + 1);
                            onStampPostcard(appliedSeal.sealId, corner);
                          }
                        }}
                        style={[styles.stampCornerChip, active && styles.stampCornerChipActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={t('phase4.postcard.stampCornerA11y', {
                          corner: cornerLabel,
                        })}
                        testID={`phase4-stamp-corner-${corner}`}
                      >
                        <KText
                          style={[
                            styles.stampCornerChipText,
                            active && styles.stampCornerChipTextActive,
                          ]}
                          numberOfLines={1}
                        >
                          {cornerLabel}
                        </KText>
                      </Pressable>
                    );
                  })}
                </View>

                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.stampSealRow}
                  testID="phase4-stamp-seal-scroll"
                >
                  {orderedSeals.map((seal) => {
                    const active = appliedSeal?.sealId === seal.id;
                    const sealTitle = getInkSealTitle(seal, activeLocale);
                    return (
                      <Pressable
                        key={seal.id}
                        onPress={() => {
                          phase2Sensory.triggerSensory('seal_stamp', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                          setStampPulseKey((k) => k + 1);
                          onStampPostcard?.(seal.id, selectedCorner);
                        }}
                        style={[styles.stampSealBtn, active && styles.stampSealBtnActive]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={t('phase4.postcard.stampSealA11y', {
                          title: sealTitle,
                        })}
                        testID={`phase4-stamp-seal-${seal.id}`}
                      >
                        <KText
                          style={[styles.stampSealGlyph, active && styles.stampSealGlyphActive]}
                          serif="title"
                        >
                          {seal.glyph}
                        </KText>
                      </Pressable>
                    );
                  })}
                  {appliedSeal && onClearPostcardStamp && (
                    <Pressable
                      onPress={() => {
                        phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                        onClearPostcardStamp();
                      }}
                      style={styles.stampClearBtn}
                      accessibilityRole="button"
                      accessibilityLabel={t('phase4.postcard.stampClearA11y')}
                      testID="phase4-postcard-stamp-clear-btn"
                    >
                      <KText style={styles.stampClearText}>{t('phase4.postcard.stampClear')}</KText>
                    </Pressable>
                  )}
                </ScrollView>
              </View>
            )}

            <View style={styles.postcardRule} />

            <View style={styles.souvenirRow}>
              <View style={styles.souvenirTextCol}>
                <KText style={styles.souvenirName} numberOfLines={1} testID="phase1-postcard-souvenir">
                  {t('phase1.postcard.souvenirPrefix', { name: souvenir.name })}
                </KText>
                <KText style={styles.souvenirLore} numberOfLines={1}>
                  {souvenir.loreLine}
                </KText>
                {(!quiet && (onSharePostcard || canStamp)) && (
                  <View style={styles.postcardActionRow}>
                    {canStamp && (
                      <Pressable
                        onPress={() => {
                          phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                          setStampPickerOpen((prev) => !prev);
                        }}
                        style={({ pressed }) => [
                          styles.postcardLinkBtn,
                          stampPickerOpen && styles.postcardLinkBtnActive,
                          Boolean(appliedSeal) && !stampPickerOpen && styles.postcardLinkBtnStamped,
                          pressedStyle(pressed),
                        ]}
                        hitSlop={4}
                        accessibilityRole="button"
                        accessibilityState={{ selected: Boolean(appliedSeal) }}
                        accessibilityLabel={
                          appliedSeal && !stampPickerOpen
                            ? tIn(activeLocale, 'phase4.postcard.stampDoneA11y')
                            : t('phase4.postcard.stampBtnA11y')
                        }
                        testID="phase4-postcard-stamp-toggle-btn"
                      >
                        <View style={styles.stampStatusRow}>
                          {Boolean(appliedSeal) && !stampPickerOpen && (
                            <View style={styles.stampedCheckDot} testID="v3-postcard-stamped-dot" />
                          )}
                          <KText
                            style={[
                              styles.postcardLinkText,
                              Boolean(appliedSeal) && !stampPickerOpen && styles.postcardLinkTextStamped,
                            ]}
                          >
                            {stampPickerOpen
                              ? t('phase4.postcard.stampClose')
                              : appliedSeal
                                ? tIn(activeLocale, 'phase4.postcard.stampDone')
                                : t('phase4.postcard.stampBtn')}
                          </KText>
                        </View>
                      </Pressable>
                    )}
                    {!quiet && (onSharePostcard || onOpenDreamPostcard) && (
                      <Pressable
                        onPress={() => {
                          phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                          if (onSharePostcard) {
                            onSharePostcard();
                          } else {
                            onOpenDreamPostcard?.();
                          }
                        }}
                        style={({ pressed }) => [styles.postcardLinkBtn, pressedStyle(pressed)]}
                        accessibilityRole="button"
                        accessibilityLabel={t('phase3.postcard.shareA11y')}
                        testID="phase3-postcard-share-btn"
                      >
                        <KText style={styles.postcardLinkText}>
                          {tIn(activeLocale, 'v42.outing.share9x16')}
                        </KText>
                      </Pressable>
                    )}
                  </View>
                )}
              </View>

              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('seal_stamp', {
                    quiet,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onKeepPostcard();
                }}
                style={({ pressed }) => [styles.keepPillBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.postcard.keepA11y')}
                testID="phase1-postcard-keep-seal"
              >
                <KText style={styles.keepPillText} numberOfLines={1}>
                  {t('phase1.postcard.sealKeep')}
                </KText>
              </Pressable>
            </View>
        </View>
      </View>
    </View>
  );
}

function createBojagiStyles(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.surface.paper.hex,
      position: 'relative',
      overflow: 'hidden',
    },
    postcardRoot: {
      flex: 1,
      backgroundColor: MIDS_COLORS.dark.surface.paper.hex,
      position: 'relative',
      overflow: 'hidden',
    },
    postcardArtFrame: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: '80%',
      overflow: 'hidden',
    },
    postcardArtFrameV42: {
      height: '84%',
    },
    postcardArtBottomBridge: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 56,
    },
    topScrimHost: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 3,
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
    topRibbonWrap: {
      position: 'absolute',
      left: 16,
      right: 16,
      zIndex: 5,
    },
    ribbonOuter: {
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      overflow: 'hidden',
    },
    topRibbonInner: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    backBtn: {
      minWidth: 48,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: colors.border.rule.hex,
    },
    backBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    postcardLinkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 3,
    },
    backBtnText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    headerCenter: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    headerTitle: {
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    headerSub: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    bottomArea: {
      position: 'absolute',
      left: 16,
      right: 16,
      zIndex: 6,
      gap: 8,
    },
    destRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingRight: 72,
    },
    destSlotWrap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      minWidth: 0,
    },
    destVertRule: {
      width: 1,
      height: 18,
      backgroundColor: colors.border.rule.hex,
    },
    destBtn: {
      flex: 1,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 4,
      gap: 4,
    },
    destBtnActive: {
      backgroundColor: colors.surface.hanjiCard.hex,
    },
    destMetaBar: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 9,
    },
    destGlyphBadge: {
      width: 34,
      height: 34,
      borderRadius: MIDS_RADIUS.action,
      borderWidth: 1,
      padding: 2,
      backgroundColor: colors.surface.hanjiCard.hex,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    destGlyphBadgeInner: {
      flex: 1,
      width: '100%',
      borderWidth: StyleSheet.hairlineWidth,
      borderRadius: MIDS_RADIUS.hair,
      alignItems: 'center',
      justifyContent: 'center',
    },
    destGlyphText: {
      fontFamily: SERIF,
      fontSize: 11,
      letterSpacing: 0.6,
    },
    destMetaTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    destMetaTopRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 6,
    },
    destMetaText: {
      flex: 1,
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    destVisitedTag: {
      fontFamily: SANS,
      fontSize: 10,
      fontWeight: '700',
      color: colors.accent.pine.hex,
    },
    destPreviewLine: {
      fontFamily: SERIF,
      fontSize: 12,
      lineHeight: 17,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(12),
    },
    destActiveRule: {
      width: 36,
      height: 2,
      backgroundColor: 'transparent',
    },
    destActiveRuleOn: {
      backgroundColor: colors.accent.vermilion.hex,
    },
    destLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    vermilionDot: {
      width: 6,
      height: 6,
      borderRadius: 1,
      backgroundColor: colors.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    destText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    destTextActive: {
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    packRow: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      overflow: 'hidden',
    },
    packItem: {
      flex: 1,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 8,
    },
    packDivider: {
      width: 1,
      height: 16,
      backgroundColor: colors.border.rule.hex,
    },
    packKey: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.accent.pine.hex,
    },
    packVal: {
      fontFamily: SERIF,
      fontSize: 12,
      color: colors.ink.primary.hex,
      flexShrink: 1,
    },
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    dialogueBox: {
      flex: 1,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      paddingHorizontal: 14,
      gap: 9,
    },
    dialogueCol: {
      flex: 1,
      minWidth: 0,
      paddingVertical: 6,
      gap: 2,
    },
    dialogueText: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    postcardLinkBtn: {
      minWidth: 44,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'center',
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      backgroundColor: 'transparent',
      borderRadius: MIDS_RADIUS.pill,
    },
    postcardLinkBtnActive: {
      backgroundColor: colors.surface.hanjiCard.hex,
    },
    postcardLinkBtnStamped: {
      opacity: 0.68,
    },
    postcardLinkText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    postcardLinkTextStamped: {
      color: colors.accent.vermilion.hex,
    },
    stampStatusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    stampedCheckDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.accent.vermilion.hex,
    },
    keepPillBtn: {
      minWidth: 96,
      minHeight: 48,
      paddingHorizontal: 18,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: mode === 'dark' ? colors.accent.apricot.hex : colors.accent.sealWax.hex,
      justifyContent: 'center',
      alignItems: 'center',
    },
    keepPillText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: colors.ink.onAccent.hex,
    },
    postcardActionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      marginTop: 8,
    },
    cornerStampHost: {
      position: 'absolute',
      zIndex: 7,
    },
    cornerStampWrap: {
      width: 46,
      height: 46,
      borderRadius: MIDS_RADIUS.seal,
      backgroundColor: colors.surface.sealStamp.hex,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cornerStampGlyph: {
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.onSealStamp.hex,
      letterSpacing: 1,
    },
    stampPickerBlock: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline.hex,
      paddingTop: 6,
      gap: 6,
    },
    stampCornerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    stampCornerLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
    },
    stampCornerChip: {
      flex: 1,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'center',
      borderBottomWidth: 1,
      borderBottomColor: 'transparent',
      paddingHorizontal: 4,
    },
    stampCornerChipActive: {
      borderBottomColor: colors.accent.vermilion.hex,
    },
    stampCornerChipText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    stampCornerChipTextActive: {
      color: colors.ink.primary.hex,
      fontWeight: '700',
    },
    stampSealRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingVertical: 2,
    },
    stampClearBtn: {
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: colors.border.default.hex,
      borderRadius: MIDS_RADIUS.seal,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface.ribbonSolid.hex,
    },
    stampClearText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
    },
    stampSealBtn: {
      minWidth: 44,
      minHeight: 44,
      paddingHorizontal: 8,
      borderWidth: 1,
      borderColor: colors.border.default.hex,
      borderRadius: MIDS_RADIUS.seal,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.surface.paper.hex,
    },
    stampSealBtnActive: {
      backgroundColor: colors.accent.vermilion.hex,
      borderColor: colors.accent.vermilion.hex,
    },
    stampSealGlyph: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
    },
    stampSealGlyphActive: {
      color: colors.ink.onAccent.hex,
    },
    postcardTopFloating: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 10,
    },
    postcardBackBtn: {
      minWidth: 44,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'flex-start',
      paddingRight: 4,
    },
    postcardTopMetaCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    postcardRegionText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.accent.pine.hex,
    },
    postcardCompanionText: {
      fontFamily: SERIF,
      fontSize: 16,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(16),
    },
    postcardPanelFloating: {
      backgroundColor: colors.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.card,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      elevation: 0,
      paddingHorizontal: 12,
      paddingVertical: 8,
      gap: 3,
    },
    destStripOuter: {
      position: 'relative',
      overflow: 'hidden',
    },
    destScrollFade: {
      position: 'absolute',
      right: 0,
      top: 0,
      bottom: 0,
      width: 88,
      zIndex: 2,
    },
    destScrollHintPill: {
      position: 'absolute',
      right: 6,
      top: 10,
      zIndex: 3,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 2,
      paddingHorizontal: 7,
      paddingVertical: 3,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.surface.overlay.hex,
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
    },
    destScrollHintText: {
      fontFamily: SANS,
      fontSize: 10,
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    destMiniSealBadge: {
      width: 36,
      height: 36,
      borderRadius: MIDS_RADIUS.pill,
      overflow: 'hidden',
      alignItems: 'center',
      justifyContent: 'center',
    },
    destMiniSealImg: {
      width: '100%',
      height: '100%',
    },
    companionHeadingPill: {
      paddingHorizontal: 10,
      paddingVertical: 5,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.surface.floatingScrim.hex,
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
    },
    companionHeadingText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    companionMiniStamp: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.accent.vermilion.hex,
      backgroundColor: colors.surface.hanjiCard.hex,
    },
    companionMiniStampText: {
      fontFamily: SANS,
      fontSize: 10,
      fontWeight: '700',
      color: colors.accent.vermilion.hex,
    },
    postcardTitle: {
      fontFamily: SERIF,
      fontSize: 16,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(16),
    },
    poemBlock: {
      gap: 2,
    },
    poemLine: {
      fontFamily: SERIF,
      fontSize: 13,
      lineHeight: 19,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    postcardRule: {
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border.rule.hex,
    },
    souvenirRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 10,
    },
    souvenirTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    souvenirName: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent.pine.hex,
    },
    souvenirLore: {
      fontFamily: SANS,
      fontSize: 12,
      color: colors.ink.secondary.hex,
    },
    destBtnLocked: {
      opacity: 0.52,
    },
    destLockHint: {
      fontFamily: SANS,
      fontSize: 10,
      color: colors.ink.muted.hex,
    },
    companionPickerRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    companionChip: {
      minHeight: 36,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      backgroundColor: colors.surface.floatingScrim.hex,
      justifyContent: 'center',
      alignItems: 'center',
    },
    companionChipActive: {
      backgroundColor: colors.accent.apricot.hex,
      borderColor: colors.accent.apricot.hex,
    },
    companionChipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: colors.ink.primary.hex,
    },
    companionChipTextActive: {
      color: colors.ink.onAccent.hex,
      fontWeight: '700',
    },
    knotBanner: {
      alignSelf: 'center',
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.surface.overlay.hex,
    },
  });
}

const BOJAGI_STYLES_BY_THEME: Readonly<Record<MidsThemeMode, ReturnType<typeof createBojagiStyles>>> = {
  light: createBojagiStyles('light'),
  dark: createBojagiStyles('dark'),
};
