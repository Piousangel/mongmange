// Phase 1 낮 한옥 마루 · 뭉실단 친구 방문 메인 화면 (0-누끼 · 0-폼 한지 UI).
// - maru-friends-visit.jpg(19.5:9) 무크롭 풀블리드 배경 위에 상단 한지 리본(top >= 58) + 하단 대사 띠/주홍 낙관/1열 도크(bottom >= 38).
// - 찻향(찻잔 3칸) · 마음 온기(매화 3칸)는 선형 진척 바 없이 전통 기호로만 표기한다.
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_RADIUS,
  MIDS_SPACING,
  MIDS_STONE_INKS,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, t, tIn, type Locale } from '../../i18n';
import {
  HEART_WARMTH_MAX,
  MANUAL_WEATHER_MOODS,
  TEA_AROMA_MAX,
  getInkSealTitle,
  ritualChoreographer,
  type DayVisitSchedule,
  type InkSealSpec,
  type ManualWeatherMood,
  type MungsilVisitorId,
  type OutingStatusView,
  type ResolvedGrowthState,
  type ReturnWelcomeMessage,
  type RitualChoreographer,
  type SeasonalMicroMoment,
  type SelectedMungsilDialogue,
} from '../../raising';
import { DiurnalAtmosphereBreathLayer, MaruPetLivingOverlay } from '../../raising/LivingStagingOverlay';
import { useLivingMotion } from '../../raising/useLivingMotion';
import { KText, SANS, SERIF, track } from '../../ui/type';
import {
  MaruAmbientCraftLayer,
  VermilionSealButton,
  getHanjiDepthStyles,
} from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { getPhase1SceneSource } from './phase1Assets';
import { localizeCastName, localizeGrowthTitle, localizeVisitorGreeting } from './phase1LocaleText';

export interface MaruHomeViewProps {
  readonly growth: ResolvedGrowthState;
  readonly teaAroma: number;
  readonly heartWarmth: number;
  readonly dayVisits: DayVisitSchedule;
  readonly outingStatus: OutingStatusView;
  readonly activeReactionLine: string | null;
  readonly seasonalMoment?: SeasonalMicroMoment;
  readonly featuredDialogue?: SelectedMungsilDialogue;
  readonly returnWelcome?: ReturnWelcomeMessage | null;
  readonly weatherMood?: ManualWeatherMood;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly choreographer?: RitualChoreographer;
  readonly diurnalHourOrPhase?: number | string;
  readonly refreshmentPulseKey?: number;
  readonly carePulseKey?: number;
  readonly overlayOpen?: boolean;
  readonly locale?: Locale;
  readonly onOpenRefreshment: () => void;
  readonly onOpenCare: () => void;
  readonly onOpenOuting: () => void;
  readonly onOpenGrowth: () => void;
  readonly onOpenNightRitual?: () => void;
  readonly unlockedSealCount?: number;
  readonly totalSealCount?: number;
  readonly latestUnlockedSeal?: InkSealSpec | null;
  readonly onOpenSeals?: () => void;
  readonly onDismissSealNotice?: () => void;
  readonly archiveRecordCount?: number;
  readonly onOpenArchive?: () => void;
  readonly onOpenDreamPostcard?: () => void;
  readonly onGreetVisitor: (friendId: MungsilVisitorId) => void;
  readonly onPetMongmangi?: () => void;
  readonly onCycleDialogue?: () => void;
  readonly onDismissReturnWelcome?: () => void;
  readonly onSelectWeatherMood?: (mood: ManualWeatherMood) => void;
  readonly onBackToClassic?: () => void;
}

const WEATHER_LABEL_KEY: Readonly<
  Record<
    ManualWeatherMood,
    | 'phase3.weather.clear'
    | 'phase3.weather.rain'
    | 'phase3.weather.snow'
    | 'phase3.weather.mist'
    | 'phase3.weather.breeze'
  >
> = {
  clear: 'phase3.weather.clear',
  rain: 'phase3.weather.rain',
  snow: 'phase3.weather.snow',
  mist: 'phase3.weather.mist',
  breeze: 'phase3.weather.breeze',
};

const STAGE_KEY = {
  stage_1_dew: 'phase1.maru.stage1',
  stage_2_branch: 'phase1.maru.stage2',
  stage_3_master: 'phase1.maru.stage3',
} as const;

const TEA_SLOTS = Array.from({ length: TEA_AROMA_MAX }, (_, idx) => idx);
const WARMTH_SLOTS = Array.from({ length: HEART_WARMTH_MAX }, (_, idx) => idx);

/** returnWelcome 식별 키(방문객 유무와 무관하게 탭 닫기 상태 동기화용) */
export function getReturnWelcomeKey(welcome: ReturnWelcomeMessage | null | undefined): string | null {
  if (!welcome) return null;
  return `${welcome.absenceDays}:${welcome.speaker}:${welcome.message}`;
}

export function MaruHomeView({
  growth,
  teaAroma,
  heartWarmth,
  dayVisits,
  outingStatus,
  activeReactionLine,
  seasonalMoment,
  featuredDialogue,
  returnWelcome = null,
  weatherMood = 'clear',
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  choreographer,
  diurnalHourOrPhase = 'day',
  refreshmentPulseKey = 0,
  carePulseKey = 0,
  overlayOpen = false,
  locale,
  onOpenRefreshment,
  onOpenCare,
  onOpenOuting,
  onOpenGrowth,
  onOpenNightRitual,
  unlockedSealCount = 0,
  totalSealCount = 12,
  latestUnlockedSeal = null,
  onOpenSeals,
  onDismissSealNotice,
  archiveRecordCount = 0,
  onOpenArchive,
  onOpenDreamPostcard,
  onGreetVisitor,
  onPetMongmangi,
  onCycleDialogue,
  onDismissReturnWelcome,
  onSelectWeatherMood,
  onBackToClassic,
}: MaruHomeViewProps) {
  const [dismissedWelcomeKey, setDismissedWelcomeKey] = useState<string | null>(null);
  const [petThrottleBox] = useState<{ lastAt: number }>(() => ({ lastAt: 0 }));
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = MARU_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedMotionStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const maruMotionSpec = resolveMidsMotionSpec('petSquash', {
    reduceMotion,
    quietMode: quiet,
  });
  const effectiveHaptics = hapticsEnabled && maruMotionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);

  const activeChoreographer = choreographer ?? ritualChoreographer;
  const livingMotion = useLivingMotion({
    reduceMotion,
    quiet,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
    choreographer: activeChoreographer,
  });
  const petZoneBounds = {
    x: Math.round(viewportW * 0.16),
    y: Math.round(viewportH * 0.34),
    width: Math.max(180, Math.round(viewportW * 0.68)),
    height: Math.max(180, Math.round(viewportH * 0.28)),
  };
  const petAnchorX = Math.round(petZoneBounds.x + petZoneBounds.width * 0.5);
  const petAnchorY = Math.round(petZoneBounds.y + petZoneBounds.height * 0.52);

  // Sync visual-only squash/warmth ripple when care is performed from RefreshmentCareSheet (no double brush_pet haptic)
  const [careSyncBox] = useState<{ prev: number; trigger: () => void }>(() => ({
    prev: carePulseKey,
    trigger: () => undefined,
  }));
  careSyncBox.trigger = () => {
    livingMotion.triggerPet(petAnchorX, petAnchorY, petZoneBounds, false);
  };
  useEffect(() => {
    if (carePulseKey > 0 && carePulseKey !== careSyncBox.prev) {
      careSyncBox.prev = carePulseKey;
      careSyncBox.trigger();
    }
    return () => undefined;
  }, [carePulseKey, careSyncBox]);

  const primaryVisitor = quiet ? null : (dayVisits.visitors[0] ?? null);
  const displayDays = Math.max(1, growth.cumulativeDays);
  const stageLabel = t(STAGE_KEY[growth.stage]);
  const roleTitle = localizeGrowthTitle(growth, activeLocale);

  // M-1 & L-2: returnWelcome 표시 시 speakerTag를 returnWelcome.speaker와 100% 일치시키고,
  // 방문객이 없는 상태에서도 탭으로 즉시 닫고 다음 대사로 자연스럽게 전환한다.
  const welcomeKey = getReturnWelcomeKey(returnWelcome);
  const activeReturnWelcome = returnWelcome && dismissedWelcomeKey !== welcomeKey ? returnWelcome : null;
  const showingReturnWelcome = !quiet && !activeReactionLine && activeReturnWelcome !== null;
  const speakerTag = quiet
    ? t('phase1.maru.quietTag')
    : showingReturnWelcome
      ? activeReturnWelcome.speaker === 'mongmang'
        ? localizeCastName('mongmang', activeLocale)
        : t('phase1.maru.visitorTag', { name: localizeCastName(activeReturnWelcome.speaker, activeLocale) })
      : primaryVisitor
        ? t('phase1.maru.visitorTag', { name: localizeCastName(primaryVisitor.friendId, activeLocale) })
        : featuredDialogue
          ? featuredDialogue.characterId === 'mongmang'
            ? localizeCastName('mongmang', activeLocale)
            : t('phase1.maru.visitorTag', { name: localizeCastName(featuredDialogue.characterId, activeLocale) })
          : t('phase1.maru.quietTag');

  const dialogueLine = quiet
    ? t('phase1.maru.quietLine')
    : activeReactionLine ??
      activeReturnWelcome?.message ??
      featuredDialogue?.text ??
      (primaryVisitor
        ? localizeVisitorGreeting(primaryVisitor.friendId, primaryVisitor.greetingLine, activeLocale)
        : t('phase1.maru.quietLine'));

  // LOW-2: On bright daytime Maru with clear weather, avoid paradoxical "동지 · 밤" label at late-night clock hours
  const resolvedMomentTitle =
    seasonalMoment && weatherMood === 'clear' && seasonalMoment.timeSlot === 'night'
      ? `${activeLocale === 'en' ? seasonalMoment.solarTerm.enName : seasonalMoment.solarTerm.koName} · ${tIn(activeLocale, 'phase1.maru.dayClearLabel')}`
      : seasonalMoment?.title;

  const dayMetaLine =
    !quiet && resolvedMomentTitle
      ? `${t('phase1.maru.dayMeta', { stage: stageLabel, days: displayDays })} · ${resolvedMomentTitle}`
      : t('phase1.maru.dayMeta', { stage: stageLabel, days: displayDays });

  const ambientTintHex = seasonalMoment?.ambient.tintHex ?? midsTheme.colors.surface.paper.hex;
  const rawLight = seasonalMoment?.ambient.lightLevel ?? 0.85;
  const ambientTintOpacity =
    quiet || reduceMotion
      ? 0.06
      : Number(Math.max(0.06, Math.min(0.24, (1 - rawLight) * 0.35 + 0.06)).toFixed(2));

  const hasReadyOuting = !quiet && outingStatus.phase === 'ready_to_claim';

  const handleDirectMaruPet = (lx: number, ly: number) => {
    livingMotion.triggerPet(petZoneBounds.x + lx, petZoneBounds.y + ly, petZoneBounds, true);
    if (!onPetMongmangi) return;
    const nowTs = Date.now();
    if (nowTs - petThrottleBox.lastAt < 420) return;
    petThrottleBox.lastAt = nowTs;
    onPetMongmangi();
  };

  const handleCycleCourtyardWeather = () => {
    if (quiet || !onSelectWeatherMood) return;
    phase2Sensory.triggerSensory('gentle_touch', {
      quiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    const idx = MANUAL_WEATHER_MOODS.indexOf(weatherMood);
    const nextMood = MANUAL_WEATHER_MOODS[(idx + 1) % MANUAL_WEATHER_MOODS.length]!;
    onSelectWeatherMood(nextMood);
  };

  return (
    <View style={styles.root} testID="phase1-maru-home">
      <Image
        source={getPhase1SceneSource('maru_friends')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 계절·수동 날씨 시각 앰비언트 틴트 레이어 (reduceMotion/quietMode 시 절제된 고정 농도) */}
      <View
        pointerEvents="none"
        style={[styles.ambientTintVeil, { backgroundColor: ambientTintHex, opacity: ambientTintOpacity }]}
        testID="phase3-ambient-tint-layer"
      />

      {/* Phase 7 낮->황혼->밤 유기적 빛·호흡 전환 레이어 (배경 위 · HUD 아래 zIndex: 1 단일 배치, WCAG 텍스트 0% 가림) */}
      <DiurnalAtmosphereBreathLayer
        hourOrPhase={diurnalHourOrPhase}
        quiet={quiet}
        reduceMotion={reduceMotion}
      />

      {/* 낮 마루 화로 효과: 소반 찻잔 찻김 2가닥(4.4s) + 창호지 마당 5날씨 자연 결(0px 가림 · reduceMotion 정적 보존) */}
      <MaruAmbientCraftLayer
        viewportW={viewportW}
        viewportH={viewportH}
        weatherMood={weatherMood}
        quiet={quiet}
        reduceMotionOverride={reduceMotion}
        themeMode={midsTheme.mode}
      />

      {/* Phase 7 마루 몽망이 직접 쓰다듬기 터치/스트로크 영역 (HUD 아래 zIndex: 2, brush_pet 단일 동기, quiet 시 비노출) */}
      {!overlayOpen && !quiet && (
        <View
          onMoveShouldSetResponder={() => !overlayOpen && !quiet}
          onResponderMove={(evt) => {
            const lx = evt?.nativeEvent?.locationX ?? petZoneBounds.width * 0.5;
            const ly = evt?.nativeEvent?.locationY ?? petZoneBounds.height * 0.5;
            handleDirectMaruPet(lx, ly);
          }}
          style={[
            styles.maruPetZone,
            {
              left: petZoneBounds.x,
              top: petZoneBounds.y,
              width: petZoneBounds.width,
              height: petZoneBounds.height,
            },
          ]}
          testID="phase7-maru-pet-zone"
        >
          <Pressable
            onPress={(evt) => {
              const lx = evt?.nativeEvent?.locationX ?? petZoneBounds.width * 0.5;
              const ly = evt?.nativeEvent?.locationY ?? petZoneBounds.height * 0.5;
              handleDirectMaruPet(lx, ly);
            }}
            style={styles.maruPetTouchFill}
            accessibilityRole="button"
            accessibilityLabel={t('home.mong.pet')}
            testID="phase7-maru-pet-pressable"
          />
        </View>
      )}

      {/* Phase 7 살아 숨쉬는 몽망이 시선·스쿼시&스트레치·귀/붓꼬리 반동·한지 온기 파티클 오버레이 */}
      <MaruPetLivingOverlay
        response={livingMotion.petResponse}
        pulseKey={livingMotion.petPulseKey}
        anchorX={petAnchorX}
        anchorY={petAnchorY}
        quiet={quiet}
        reduceMotion={reduceMotion}
        refreshmentPulseKey={refreshmentPulseKey}
        themeMode={midsTheme.mode}
      />

      {/* 상단 비-폼 한지 리본 + 유틸리티 칩 행 (top >= 58px · overlayOpen 시 비노출 · 하단 폭솜 시야 100% 확보) */}
      {!overlayOpen && (
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase1-top-hud">
        <View style={[styles.topRibbonOuter, depthStyles.ribbonOuter]}>
          <View style={[styles.topRibbonInner, depthStyles.innerHighlight]}>
            <View style={styles.topLeft}>
              {onBackToClassic && (
                <Pressable
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', {
                      quiet,
                      audioEnabled,
                      hapticsEnabled: effectiveHaptics,
                    });
                    onBackToClassic();
                  }}
                  style={({ pressed }) => [styles.backStudyBtn, pressedMotionStyle(pressed)]}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase1.common.backStudy')}
                  testID="phase1-back-classic-btn"
                >
                  <KText style={styles.backStudyText}>{t('phase1.common.backStudy')}</KText>
                </Pressable>
              )}
              {!quiet && onSelectWeatherMood ? (
                <Pressable
                  onPress={handleCycleCourtyardWeather}
                  style={({ pressed }) => [styles.roleBlock, pressedMotionStyle(pressed)]}
                  accessibilityRole="button"
                  accessibilityLabel={tIn(activeLocale, 'phase1.maru.seasonalCycleA11y', {
                    meta: dayMetaLine,
                  })}
                  testID="phase3-seasonal-meta-btn"
                >
                  <KText style={styles.dayMetaText} numberOfLines={1} testID="phase3-seasonal-meta">
                    {dayMetaLine}
                  </KText>
                  <KText style={styles.roleTitleText} serif="title" numberOfLines={1} testID="phase1-role-title">
                    {roleTitle}
                  </KText>
                </Pressable>
              ) : (
                <View style={styles.roleBlock}>
                  <KText style={styles.dayMetaText} numberOfLines={1} testID="phase3-seasonal-meta">
                    {dayMetaLine}
                  </KText>
                  <KText style={styles.roleTitleText} serif="title" numberOfLines={1} testID="phase1-role-title">
                    {roleTitle}
                  </KText>
                </View>
              )}
            </View>

            {/* 우측 찻향(찻잔 3칸) · 마음 온기(매화 3칸) 비-폼 기호 */}
            <View style={styles.meterCol}>
              <View
                style={styles.meterRow}
                accessible
                accessibilityLabel={t('phase1.maru.meterA11y', {
                  label: t('phase1.maru.teaAroma'),
                  count: teaAroma,
                })}
                testID="phase1-tea-aroma-meter"
              >
                <KText style={styles.meterLabel}>{t('phase1.maru.teaAroma')}</KText>
                <View style={styles.glyphGroup}>
                  {TEA_SLOTS.map((slot) => {
                    const filled = slot < teaAroma;
                    return (
                      <View
                        key={slot}
                        style={[styles.teaCupGlyph, filled ? styles.teaCupFilled : styles.teaCupEmpty]}
                      />
                    );
                  })}
                </View>
              </View>

              <View
                style={styles.meterRow}
                accessible
                accessibilityLabel={t('phase1.maru.meterA11y', {
                  label: t('phase1.maru.heartWarmth'),
                  count: heartWarmth,
                })}
                testID="phase1-heart-warmth-meter"
              >
                <KText style={styles.meterLabel}>{t('phase1.maru.heartWarmth')}</KText>
                <View style={styles.glyphGroup}>
                  {WARMTH_SLOTS.map((slot) => {
                    const filled = slot < heartWarmth;
                    return (
                      <View
                        key={slot}
                        style={[styles.plumGlyph, filled ? styles.plumFilled : styles.plumEmpty]}
                      />
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>

        {(onOpenSeals || onOpenArchive || (!quiet && onOpenDreamPostcard) || (!quiet && latestUnlockedSeal)) && (
          <View style={styles.sealBarRow} testID="phase4-seal-bar-row">
            {!quiet && latestUnlockedSeal ? (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet: quiet || reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onDismissSealNotice?.();
                }}
                style={({ pressed }) => [styles.sealUnlockRibbon, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase4.seals.unlockNoticeA11y', {
                  title: getInkSealTitle(latestUnlockedSeal, activeLocale),
                })}
                testID="phase4-seal-unlock-ribbon"
              >
                <View style={styles.sealUnlockDot} />
                <KText style={styles.sealUnlockText} numberOfLines={1}>
                  {t('phase4.seals.unlockNotice', {
                    glyph: latestUnlockedSeal.glyph,
                    title: getInkSealTitle(latestUnlockedSeal, activeLocale),
                  })}
                </KText>
              </Pressable>
            ) : (
              <View style={styles.sealBarSpacer} />
            )}

            {!quiet && !latestUnlockedSeal && onOpenDreamPostcard && (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet: quiet || reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenDreamPostcard();
                }}
                style={({ pressed }) => [styles.sealAlbumBtn, pressedMotionStyle(pressed)]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase9.postcard.openBtnA11y')}
                testID="phase9-maru-open-postcard-btn"
              >
                <KText
                  style={styles.sealAlbumBtnText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {tIn(activeLocale, 'phase9.postcard.openBtn')}
                </KText>
              </Pressable>
            )}

            {(quiet || !latestUnlockedSeal) && onOpenArchive && (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet: quiet || reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenArchive();
                }}
                style={({ pressed }) => [styles.sealAlbumBtn, pressedMotionStyle(pressed)]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t('phase6.archive.openBtnA11y', {
                  count: archiveRecordCount,
                })}
                testID="phase6-open-archive-btn"
              >
                <KText
                  style={styles.sealAlbumBtnText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t('phase6.archive.openBtn', { count: archiveRecordCount })}
                </KText>
              </Pressable>
            )}

            {onOpenSeals && (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('seal_stamp', {
                    quiet: quiet || reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenSeals();
                }}
                style={({ pressed }) => [styles.sealAlbumBtn, pressedMotionStyle(pressed)]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={t('phase4.seals.openBtnA11y', {
                  count: unlockedSealCount,
                  total: totalSealCount,
                })}
                testID="phase4-open-seals-btn"
              >
                <View style={styles.sealAlbumMark} />
                <KText
                  style={styles.sealAlbumBtnText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t('phase4.seals.openBtn', {
                    count: unlockedSealCount,
                    total: totalSealCount,
                  })}
                </KText>
              </Pressable>
            )}
          </View>
        )}
      </View>
      )}

      {/* 하단 슬림 날씨 띠 + 대사 띠 + 우측 48x48 주홍 도감 낙관 + 1열 이중 먹선 한지 도크 (bottom >= 38px) */}
      {!overlayOpen && (
        <View style={[styles.bottomBand, { bottom: bottomOffset }]} testID="phase1-maru-bottom">
          {!quiet && onSelectWeatherMood && (
            <View style={styles.weatherStrip} testID="phase3-weather-strip">
              {MANUAL_WEATHER_MOODS.map((mood) => {
                const active = weatherMood === mood;
                const moodLabel = t(WEATHER_LABEL_KEY[mood]);
                return (
                  <Pressable
                    key={mood}
                    onPress={() => {
                      phase2Sensory.triggerSensory('gentle_touch', {
                        quiet,
                        audioEnabled,
                        hapticsEnabled: effectiveHaptics,
                      });
                      onSelectWeatherMood(mood);
                    }}
                    style={({ pressed }) => [
                      styles.weatherChip,
                      active && styles.weatherChipActive,
                      pressedMotionStyle(pressed),
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={t('phase3.weather.a11y', { mood: moodLabel })}
                    testID={`phase3-weather-${mood}`}
                  >
                    <KText style={[styles.weatherChipText, active && styles.weatherChipTextActive]} numberOfLines={1}>
                      {moodLabel}
                    </KText>
                  </Pressable>
                );
              })}
            </View>
          )}
          <View style={styles.dialogueRow}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet,
                  audioEnabled,
                  hapticsEnabled: effectiveHaptics,
                });
                if (showingReturnWelcome && welcomeKey) {
                  setDismissedWelcomeKey(welcomeKey);
                  onDismissReturnWelcome?.();
                  if (!onDismissReturnWelcome) {
                    onCycleDialogue?.();
                  }
                  return;
                }
                if (primaryVisitor) {
                  onGreetVisitor(primaryVisitor.friendId);
                }
                onCycleDialogue?.();
              }}
              style={({ pressed }) => [
                styles.speechRibbon,
                depthStyles.speechElevation,
                pressedMotionStyle(pressed),
              ]}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.a11y.speech', { speaker: speakerTag, line: dialogueLine })}
              testID="phase1-maru-speech-ribbon"
            >
              <View style={styles.speechAccentBar} />
              <View style={styles.speechTextCol}>
                <KText style={styles.speakerLabel} numberOfLines={1}>
                  {speakerTag}
                </KText>
                <KText style={styles.speechLine} numberOfLines={1} testID="phase1-maru-dialogue">
                  {dialogueLine}
                </KText>
              </View>
            </Pressable>

            <VermilionSealButton
              label={tIn(activeLocale, 'phase1.maru.sealGrowthLabel')}
              accessibilityLabel={t('phase1.maru.sealGrowthA11y')}
              onPress={onOpenGrowth}
              size={48}
              fontSize={13}
              quiet={quiet}
              audioEnabled={audioEnabled}
              hapticsEnabled={effectiveHaptics}
              reduceMotionOverride={reduceMotion}
              themeMode={midsTheme.mode}
              testID="phase1-growth-seal"
            />
          </View>

          <View style={[styles.dockOuter, depthStyles.dockOuter]} testID="phase1-maru-dock">
            <View style={[styles.dockInner, depthStyles.innerHighlight]}>
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenRefreshment();
                }}
                style={({ pressed }) => [styles.dockItem, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.maru.dock.refreshment')}
                testID="phase1-dock-refreshment"
              >
                <KText
                  style={styles.dockItemText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t('phase1.maru.dock.refreshment')}
                </KText>
              </Pressable>

              <View style={styles.dockDivider} />

              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenOuting();
                }}
                style={({ pressed }) => [styles.dockItem, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.maru.dock.bojagi')}
                testID="phase1-dock-bojagi"
              >
                <View style={styles.dockLabelWrap}>
                  <KText
                    style={styles.dockItemText}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {t('phase1.maru.dock.bojagi')}
                  </KText>
                  {hasReadyOuting && <View style={styles.readySealDot} />}
                </View>
              </Pressable>

              <View style={styles.dockDivider} />

              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenCare();
                }}
                style={({ pressed }) => [styles.dockItem, pressedMotionStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.maru.dock.care')}
                testID="phase1-dock-care"
              >
                <KText
                  style={styles.dockItemText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {t('phase1.maru.dock.care')}
                </KText>
              </Pressable>

              {onOpenNightRitual && (
                <>
                  <View style={styles.dockDivider} />

                  <Pressable
                    onPress={() => {
                      phase2Sensory.triggerSensory('gentle_touch', {
                        quiet,
                        audioEnabled,
                        hapticsEnabled: effectiveHaptics,
                      });
                      onOpenNightRitual();
                    }}
                    style={({ pressed }) => [styles.dockItem, pressedMotionStyle(pressed)]}
                    accessibilityRole="button"
                    accessibilityLabel={t('phase1.maru.dock.nightRitual')}
                    testID="phase1-dock-night-ritual"
                  >
                    <KText
                      style={[styles.dockItemText, styles.dockNightText]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                    >
                      {t('phase1.maru.dock.nightRitual')}
                    </KText>
                  </Pressable>
                </>
              )}
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

function buildMaruStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  const stones = MIDS_STONE_INKS[mode];
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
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
    ambientTintVeil: {
      position: 'absolute',
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
      zIndex: 1,
    },
    sealBarRow: {
      flexDirection: 'row',
      flexWrap: 'nowrap',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: MIDS_SPACING.xs,
    },
    sealBarSpacer: {
      flex: 1,
    },
    sealUnlockRibbon: {
      flex: 1,
      minWidth: 160,
      flexShrink: 1,
      minHeight: MIDS_SPACING.touchMin,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: 8,
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
    },
    sealUnlockDot: {
      width: 7,
      height: 7,
      borderRadius: MIDS_RADIUS.hair,
      backgroundColor: c.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    sealUnlockText: {
      flex: 1,
      fontFamily: SERIF,
      fontSize: 12,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(12),
    },
    sealAlbumBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      flexShrink: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      paddingHorizontal: 8,
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
    },
    sealAlbumMark: {
      width: 8,
      height: 8,
      borderRadius: MIDS_RADIUS.hair,
      backgroundColor: c.accent.vermilion.hex,
    },
    sealAlbumBtnText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    weatherStrip: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: c.surface.ribbon.hex,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.hairline.hex,
      paddingHorizontal: 6,
      paddingVertical: 0,
      gap: MIDS_SPACING.xxs,
    },
    weatherChip: {
      flex: 1,
      minWidth: 44,
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.xxs,
      borderBottomWidth: 1,
      borderBottomColor: 'transparent',
    },
    weatherChipActive: {
      borderBottomColor: c.accent.vermilion.hex,
    },
    weatherChipText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    weatherChipTextActive: {
      color: c.ink.primary.hex,
      fontWeight: '700',
    },
    topRibbonWrap: {
      position: 'absolute',
      left: MIDS_SPACING.ribbonInsetX,
      right: MIDS_SPACING.ribbonInsetX,
      zIndex: 5,
      gap: MIDS_SPACING.xs,
    },
    topRibbonOuter: {
      backgroundColor: c.surface.ribbon.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
      paddingVertical: 3,
    },
    topRibbonInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.hairline.hex,
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 7,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
    },
    topLeft: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.xs,
      minWidth: 0,
    },
    backStudyBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 6,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: c.border.rule.hex,
    },
    backStudyText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    roleBlock: {
      flex: 1,
      minWidth: 0,
      gap: MIDS_SPACING.hair,
    },
    dayMetaText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    roleTitleText: {
      fontFamily: SERIF,
      fontSize: 15,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    meterCol: {
      alignItems: 'flex-end',
      gap: 5,
      flexShrink: 0,
    },
    meterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    meterLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    glyphGroup: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.xxs,
    },
    teaCupGlyph: {
      width: 10,
      height: 8,
      borderTopLeftRadius: MIDS_RADIUS.hair,
      borderTopRightRadius: MIDS_RADIUS.hair,
      borderBottomLeftRadius: 5,
      borderBottomRightRadius: 5,
      borderWidth: 1.2,
    },
    teaCupFilled: {
      backgroundColor: c.accent.pine.hex,
      borderColor: c.accent.pine.hex,
    },
    teaCupEmpty: {
      backgroundColor: 'transparent',
      borderColor: c.border.default.hex,
    },
    plumGlyph: {
      width: 8,
      height: 8,
      borderRadius: MIDS_RADIUS.sealInner,
      borderWidth: 1.2,
      transform: [{ rotate: '45deg' }],
    },
    plumFilled: {
      backgroundColor: c.accent.vermilion.hex,
      borderColor: c.accent.vermilion.hex,
    },
    plumEmpty: {
      backgroundColor: 'transparent',
      borderColor: c.border.default.hex,
    },
    bottomBand: {
      position: 'absolute',
      left: MIDS_SPACING.ribbonInsetX,
      right: MIDS_SPACING.ribbonInsetX,
      zIndex: 5,
      gap: MIDS_SPACING.xs,
    },
    dialogueRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    speechRibbon: {
      flex: 1,
      minHeight: 48,
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
      paddingVertical: 7,
      paddingRight: MIDS_SPACING.sm,
      paddingLeft: 0,
      gap: 10,
    },
    speechAccentBar: {
      width: 3,
      alignSelf: 'stretch',
      backgroundColor: c.accent.pine.hex,
    },
    speechTextCol: {
      flex: 1,
      minWidth: 0,
      gap: MIDS_SPACING.hair,
    },
    speakerLabel: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.accent.pine.hex,
    },
    speechLine: {
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    dockOuter: {
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
      paddingVertical: MIDS_SPACING.hair,
    },
    dockInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.hairline.hex,
      flexDirection: 'row',
      alignItems: 'center',
    },
    dockItem: {
      flex: 1,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xxs,
    },
    dockLabelWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.xxs,
    },
    dockItemText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    dockNightText: {
      color: stones.indigo.hex,
    },
    dockDivider: {
      width: 1,
      height: 20,
      backgroundColor: c.border.rule.hex,
    },
    readySealDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.hair,
      backgroundColor: c.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    maruPetZone: {
      position: 'absolute',
      zIndex: 2,
    },
    maruPetTouchFill: {
      flex: 1,
    },
  });
}

const MARU_STYLES_BY_THEME: Readonly<Record<MidsThemeMode, ReturnType<typeof buildMaruStyles>>> = {
  light: buildMaruStyles('light'),
  dark: buildMaruStyles('dark'),
};
