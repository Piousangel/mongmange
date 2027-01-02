// Track v3-A Daytime Hanok Maru Home Screen (M3-01 & M3-02 — MIDS v2.0 Simple Surface · 77%+ Breathing Canvas).
// - Zero border boxes on Maru surface (7 -> 0), <= 5 persistent controls (13 -> 5):
//   Top floating row: Season/Weather capsule (left) + unified Seosil button (right).
//   Bottom borderless whisper + 3-dot warmth breath + 3-action floating dock (Care · Bojagi · Night Ink).
// - L1 progressive weather ribbon opens on capsule tap; tapping open courtyard sky cycles 5 weathers directly.
// - First-visit 0-modal 1-gesture greeting: subtle teacup warmth ring + calm 1-line whisper.
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_ELEVATION_BY_THEME,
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
import {
  DIORAMA_PARALLAX_SPRING_CONFIG,
  DioramaStageHost,
  clampParallaxOffset,
} from '../../ui/motion/DioramaStageHost';
import type { DioramaStageId } from '../../ui/motion/MotionAssetManifest';
import {
  PHASE_B_MARU_TEACUP_RING_POINT,
  PHASE_B_PORTRAIT_DIMENSIONS,
  getR4DioramaStageLayers,
  mapPhaseBPointToCoverViewport,
} from '../../ui/motion/dioramaR4Assets';
import {
  getPhaseCLivingDioramaLayers,
  sharedPhaseCAssetCache,
} from '../../ui/motion/phaseCLivingAssets';
import {
  resolveMaruActiveSceneSlot,
  type AtticStageNumber,
  type MaruReactionPose,
  type MaruSeatedVisitor,
} from '../../raising/v42Journey';
import {
  safeCancelAnimation,
  safeWithSpring,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { MongmangOssIcon, type MongmangOssIconName } from '../../ui/v4/MongmangOssIcons';
import { PlushPressable } from '../../ui/v4/PlushPressable';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';
import { MaruAmbientCraftLayer } from '../phase2/AmbientCraftLayers';
import { getPhase1SceneSource } from './phase1Assets';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { localizeCastName, localizeVisitorGreeting } from './phase1LocaleText';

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
  readonly lastNightStoneId?: 'ochre' | 'celadon' | 'vermilion' | 'indigo' | 'silver' | null;
  readonly weatherMood?: ManualWeatherMood;
  readonly isFirstVisit?: boolean;
  readonly reactionPose?: MaruReactionPose;
  readonly activeSeatedVisitor?: MaruSeatedVisitor;
  readonly atticStage?: AtticStageNumber;
  readonly ownerNickname?: string;
  readonly longAbsenceLine?: string | null;
  readonly visitorGiftToast?: string | null;
  readonly showWeatherTooltip?: boolean;
  readonly showCareTooltip?: boolean;
  readonly showBojagiTooltip?: boolean;
  readonly showNightTooltip?: boolean;
  readonly day6Teaser?: boolean;
  readonly day7RecapReady?: boolean;
  readonly onOpenWeeklyRecap?: () => void;
  readonly onDismissTooltip?: (key: 'weather' | 'care' | 'bojagi' | 'night') => void;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly quietRestMode?: boolean;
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
  readonly onOpenSeosil?: () => void;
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
  readonly onFirstVisitTeaGreet?: () => void;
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

const NIGHT_STONE_ECHO_KEY: Readonly<
  Record<
    'ochre' | 'celadon' | 'vermilion' | 'indigo' | 'silver',
    | 'phase1.maru.nightStoneEcho.ochre'
    | 'phase1.maru.nightStoneEcho.celadon'
    | 'phase1.maru.nightStoneEcho.vermilion'
    | 'phase1.maru.nightStoneEcho.indigo'
    | 'phase1.maru.nightStoneEcho.silver'
  >
> = {
  ochre: 'phase1.maru.nightStoneEcho.ochre',
  celadon: 'phase1.maru.nightStoneEcho.celadon',
  vermilion: 'phase1.maru.nightStoneEcho.vermilion',
  indigo: 'phase1.maru.nightStoneEcho.indigo',
  silver: 'phase1.maru.nightStoneEcho.silver',
};

const WEATHER_ICON_NAME: Readonly<Record<ManualWeatherMood, MongmangOssIconName>> = {
  clear: 'sun',
  rain: 'cloud-rain',
  snow: 'snowflake',
  mist: 'cloud-fog',
  breeze: 'wind',
};

const WEATHER_BADGE_KEY: Readonly<
  Record<
    ManualWeatherMood,
    | 'v42.maru.weatherBadge.clear'
    | 'v42.maru.weatherBadge.rain'
    | 'v42.maru.weatherBadge.snow'
    | 'v42.maru.weatherBadge.mist'
    | 'v42.maru.weatherBadge.breeze'
  >
> = {
  clear: 'v42.maru.weatherBadge.clear',
  rain: 'v42.maru.weatherBadge.rain',
  snow: 'v42.maru.weatherBadge.snow',
  mist: 'v42.maru.weatherBadge.mist',
  breeze: 'v42.maru.weatherBadge.breeze',
};

const WARMTH_SLOTS = Array.from({ length: HEART_WARMTH_MAX }, (_, idx) => idx);

/** Resolves 3-TOD Maru stage ID: morning (06-16) / sunset (17-20) / night (21-05 or dark) / rain. */
export function resolveMaruStageId(input: {
  readonly weatherMood?: ManualWeatherMood;
  readonly themeMode?: MidsThemeMode;
  readonly diurnalHourOrPhase?: number | string;
}): DioramaStageId {
  if (input.themeMode === 'dark') return 'maru-night';
  const phase = input.diurnalHourOrPhase;
  if (typeof phase === 'number' && Number.isFinite(phase)) {
    const h = ((Math.floor(phase) % 24) + 24) % 24;
    if (h >= 21 || h < 6) return 'maru-night';
    if (h >= 17) return 'maru-sunset';
  } else if (typeof phase === 'string') {
    const normalized = phase.toLowerCase();
    if (
      normalized === 'night' ||
      normalized === 'night_ritual' ||
      normalized === 'night_slumber' ||
      normalized === 'midnight' ||
      normalized === 'dawn'
    ) {
      return 'maru-night';
    }
    if (
      normalized === 'sunset' ||
      normalized === 'dusk' ||
      normalized === 'twilight' ||
      normalized === 'evening'
    ) {
      return 'maru-sunset';
    }
  }
  if (input.weatherMood === 'rain') return 'maru-rain';
  return 'maru-day';
}

/** returnWelcome identification key for synchronizing tap-dismiss across visitor/non-visitor states */
export function getReturnWelcomeKey(welcome: ReturnWelcomeMessage | null | undefined): string | null {
  if (!welcome) return null;
  return `${welcome.absenceDays}:${welcome.speaker}:${welcome.message}`;
}

export function MaruHomeView({
  heartWarmth,
  dayVisits,
  outingStatus,
  activeReactionLine,
  seasonalMoment,
  featuredDialogue,
  returnWelcome = null,
  lastNightStoneId = null,
  weatherMood = 'clear',
  isFirstVisit = false,
  reactionPose = null,
  activeSeatedVisitor,
  atticStage = 1,
  ownerNickname,
  longAbsenceLine = null,
  visitorGiftToast = null,
  showWeatherTooltip = false,
  showCareTooltip = false,
  showBojagiTooltip = false,
  showNightTooltip = false,
  day6Teaser = false,
  day7RecapReady = false,
  onOpenWeeklyRecap,
  onDismissTooltip,
  reduceMotion = false,
  quiet = false,
  quietRestMode = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  choreographer,
  diurnalHourOrPhase = 'day',
  refreshmentPulseKey = 0,
  carePulseKey = 0,
  overlayOpen = false,
  locale,
  onOpenCare,
  onOpenOuting,
  onOpenNightRitual,
  onOpenSeosil,
  unlockedSealCount = 0,
  latestUnlockedSeal = null,
  onDismissSealNotice,
  onGreetVisitor,
  onPetMongmangi,
  onFirstVisitTeaGreet,
  onCycleDialogue,
  onDismissReturnWelcome,
  onSelectWeatherMood,
}: MaruHomeViewProps) {
  const [dismissedWelcomeKey, setDismissedWelcomeKey] = useState<string | null>(null);
  const [weatherRibbonOpen, setWeatherRibbonOpen] = useState<boolean>(false);
  const parallaxXShared = useSafeSharedValue<number>(0);
  const parallaxYShared = useSafeSharedValue<number>(0);
  const [petThrottleBox] = useState<{ lastAt: number }>(() => ({ lastAt: 0 }));
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = MARU_STYLES_BY_THEME[midsTheme.mode];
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

  useEffect(() => {
    if (quiet || overlayOpen) {
      setWeatherRibbonOpen(false);
    }
    if (quiet || quietRestMode || reduceMotion) {
      safeCancelAnimation(parallaxXShared);
      safeCancelAnimation(parallaxYShared);
      parallaxXShared.value = 0;
      parallaxYShared.value = 0;
    }
  }, [quiet, quietRestMode, overlayOpen, reduceMotion, parallaxXShared, parallaxYShared]);

  const activeChoreographer = choreographer ?? ritualChoreographer;
  const livingMotion = useLivingMotion({
    reduceMotion,
    quiet,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
    choreographer: activeChoreographer,
  });
  const petZoneBounds = {
    x: Math.round(viewportW * 0.14),
    y: Math.round(viewportH * 0.36),
    width: Math.max(180, Math.round(viewportW * 0.72)),
    height: Math.max(180, Math.round(viewportH * 0.32)),
  };
  const petAnchorX = Math.round(petZoneBounds.x + petZoneBounds.width * 0.5);
  const petAnchorY = Math.round(petZoneBounds.y + petZoneBounds.height * 0.52);

  // PIL-measured soban teacup/tangerine anchor on Phase B 1080x1920 maru (clamped safely inside viewport)
  const rawTeaCupPt = mapPhaseBPointToCoverViewport(
    PHASE_B_MARU_TEACUP_RING_POINT,
    viewportW,
    viewportH,
  );
  const teaCupPt = {
    x: Math.max(28, Math.min(viewportW - 28, rawTeaCupPt.x)),
    y: Math.max(120, Math.min(viewportH - 140, rawTeaCupPt.y)),
  };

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

  // C-05 Single source of truth: compute activePhaseCSlot FIRST, then expose visitor text ONLY when that visitor's scene is visibly mounted!
  const maruStageId = resolveMaruStageId({
    weatherMood,
    themeMode: midsTheme.mode,
    diurnalHourOrPhase,
  });
  const activeTod: 'morning' | 'sunset' | 'night' =
    maruStageId === 'maru-night' ? 'night' : maruStageId === 'maru-sunset' ? 'sunset' : 'morning';
  const candidateVisitor: MaruSeatedVisitor =
    quiet || isFirstVisit || activeSeatedVisitor === null
      ? null
      : activeSeatedVisitor !== undefined
        ? activeSeatedVisitor
        : dayVisits.visitors[0] &&
            (dayVisits.visitors[0].friendId === 'poksom' || dayVisits.visitors[0].friendId === 'jolgu')
          ? dayVisits.visitors[0].friendId
          : null;
  const activePhaseCSlot = quiet
    ? null
    : resolveMaruActiveSceneSlot({
        tod: activeTod,
        weatherMood,
        reactionPose,
        activeSeatedVisitor: candidateVisitor,
        atticStage,
      });
  const cachedPhaseCSlot = activePhaseCSlot ? sharedPhaseCAssetCache.get(activePhaseCSlot) : null;
  const isVisitorSceneVisible =
    !quiet &&
    cachedPhaseCSlot !== null &&
    cachedPhaseCSlot.mounted &&
    (activePhaseCSlot === 'maru_visit_poksom_9x16' || activePhaseCSlot === 'maru_visit_jolgu_9x16');
  const visibleVisitorId: MaruSeatedVisitor = !isVisitorSceneVisible
    ? null
    : activePhaseCSlot === 'maru_visit_poksom_9x16'
      ? 'poksom'
      : 'jolgu';

  // M-E13: Keep Phase C asset cache bounded to the currently visible Maru scene slot
  useEffect(() => {
    sharedPhaseCAssetCache.retainOnly(activePhaseCSlot ? [activePhaseCSlot] : []);
  }, [activePhaseCSlot]);

  const primaryVisitor =
    visibleVisitorId !== null
      ? (dayVisits.visitors.find((v) => v.friendId === visibleVisitorId) ?? null)
      : null;
  const safeFeaturedDialogue =
    featuredDialogue &&
    (featuredDialogue.characterId === 'mongmang' ||
      (visibleVisitorId !== null && featuredDialogue.characterId === visibleVisitorId))
      ? featuredDialogue
      : undefined;
  const weatherLabel = tIn(activeLocale, WEATHER_LABEL_KEY[weatherMood]);

  const welcomeKey = getReturnWelcomeKey(returnWelcome);
  const activeReturnWelcome = returnWelcome && dismissedWelcomeKey !== welcomeKey ? returnWelcome : null;
  const showingReturnWelcome = !quiet && !activeReactionLine && activeReturnWelcome !== null;
  const speakerTag = quiet
    ? tIn(activeLocale, 'phase1.maru.quietTag')
    : showingReturnWelcome
      ? activeReturnWelcome.speaker === 'mongmang'
        ? localizeCastName('mongmang', activeLocale)
        : tIn(activeLocale, 'phase1.maru.visitorTag', {
            name: localizeCastName(activeReturnWelcome.speaker, activeLocale),
          })
      : primaryVisitor
        ? tIn(activeLocale, 'phase1.maru.visitorTag', {
            name: localizeCastName(primaryVisitor.friendId, activeLocale),
          })
        : safeFeaturedDialogue
          ? safeFeaturedDialogue.characterId === 'mongmang'
            ? localizeCastName('mongmang', activeLocale)
            : tIn(activeLocale, 'phase1.maru.visitorTag', {
                name: localizeCastName(safeFeaturedDialogue.characterId, activeLocale),
              })
          : localizeCastName('mongmang', activeLocale);

  const nightStoneEchoLine =
    !quiet && !isFirstVisit && !activeReactionLine && !activeReturnWelcome && lastNightStoneId
      ? tIn(activeLocale, NIGHT_STONE_ECHO_KEY[lastNightStoneId])
      : null;

  const defaultNickname = tIn(activeLocale, 'v42.onboarding.defaultNickname');
  const trimmedOwnerNick = ownerNickname?.trim() ?? '';
  const namedGreetingLine =
    !quiet && trimmedOwnerNick.length > 0 && trimmedOwnerNick !== defaultNickname
      ? tIn(activeLocale, 'v42.maru.welcomeNamed', { name: trimmedOwnerNick })
      : null;

  // P1-1 Contextual priority binding: Care Pose > Seated Neighbor > Weather (Rain/Snow/Mist/Breeze) > Sunset/Stage 3 > Default
  const poseContextualLine =
    !quiet && reactionPose === 'tea'
      ? tIn(activeLocale, 'v42.maru.poseLine.tea')
      : !quiet && reactionPose === 'pet'
        ? tIn(activeLocale, 'v42.maru.poseLine.pet')
        : !quiet && reactionPose === 'brush'
          ? tIn(activeLocale, 'v42.maru.poseLine.brush')
          : null;
  const neighborContextualLine =
    !quiet && visibleVisitorId === 'jolgu'
      ? tIn(activeLocale, 'v42.maru.visitorLine.jolgu')
      : !quiet && visibleVisitorId === 'poksom'
        ? primaryVisitor
          ? localizeVisitorGreeting(primaryVisitor.friendId, primaryVisitor.greetingLine, activeLocale)
          : tIn(activeLocale, 'v42.maru.visitorLine.poksom')
        : null;
  const weatherContextualLine =
    !quiet && weatherMood === 'rain'
      ? tIn(activeLocale, 'v42.maru.weatherLine.rain')
      : !quiet && weatherMood === 'snow'
        ? tIn(activeLocale, 'v42.maru.weatherLine.snow')
        : !quiet && weatherMood === 'mist'
          ? tIn(activeLocale, 'v42.maru.weatherLine.mist')
          : !quiet && weatherMood === 'breeze'
            ? tIn(activeLocale, 'v42.maru.weatherLine.breeze')
            : null;
  const todContextualLine =
    !quiet && maruStageId === 'maru-sunset'
      ? tIn(activeLocale, 'v42.maru.todLine.sunset')
      : !quiet && atticStage >= 3 && !activeReturnWelcome && !nightStoneEchoLine
        ? tIn(activeLocale, 'v42.maru.stage3Line')
        : null;

  const dialogueLine = quiet
    ? tIn(activeLocale, 'phase1.maru.quietLine')
    : isFirstVisit && !activeReactionLine
      ? tIn(activeLocale, 'phase1.maru.firstVisitWhisper')
      : activeReactionLine ??
        visitorGiftToast ??
        longAbsenceLine ??
        poseContextualLine ??
        neighborContextualLine ??
        weatherContextualLine ??
        todContextualLine ??
        activeReturnWelcome?.message ??
        nightStoneEchoLine ??
        safeFeaturedDialogue?.text ??
        namedGreetingLine ??
        tIn(activeLocale, 'phase1.maru.quietLine');

  // Resolve concise Season · Weather / Sunset capsule copy (P2-3: sync sunset TOD badge & icon)
  const isSunsetClear = !quiet && maruStageId === 'maru-sunset' && weatherMood === 'clear';
  const termName = seasonalMoment
    ? activeLocale === 'en'
      ? seasonalMoment.solarTerm.enName
      : seasonalMoment.solarTerm.koName
    : null;
  const sunsetLabel = tIn(activeLocale, 'v42.maru.todBadge.sunset');
  const capsuleLabel = quiet
    ? tIn(activeLocale, 'phase1.maru.quietTag')
    : weatherMood !== 'clear'
      ? tIn(activeLocale, WEATHER_BADGE_KEY[weatherMood])
      : isSunsetClear
        ? termName
          ? `${termName} · ${sunsetLabel}`
          : sunsetLabel
        : isFirstVisit
          ? tIn(activeLocale, 'phase1.maru.firstMorningCapsule')
          : termName
            ? `${termName} · ${weatherLabel}`
            : weatherLabel;

  // P1-2: Auto-suppress 1-time coach tooltips once the corresponding weather/care state is already active
  const effectiveShowWeatherTooltip = showWeatherTooltip && weatherMood === 'clear';
  const effectiveShowCareTooltip = showCareTooltip && reactionPose === null;

  const seosilLabel =
    !quiet && unlockedSealCount > 0
      ? tIn(activeLocale, 'phase1.maru.seosilBtnCount', { count: unlockedSealCount })
      : tIn(activeLocale, 'phase1.maru.seosilBtn');

  const ambientTintHex = seasonalMoment?.ambient.tintHex ?? midsTheme.colors.surface.paper.hex;
  const rawLight = seasonalMoment?.ambient.lightLevel ?? 0.85;
  const ambientTintOpacity =
    quiet || reduceMotion
      ? 0.05
      : Number(Math.max(0.05, Math.min(0.2, (1 - rawLight) * 0.3 + 0.05)).toFixed(2));

  const hasReadyOuting = !quiet && outingStatus.phase === 'ready_to_claim';
  const hasUnreadSeosil = !quiet && latestUnlockedSeal !== null;

  const handleDirectMaruPet = (lx: number, ly: number) => {
    livingMotion.triggerPet(petZoneBounds.x + lx, petZoneBounds.y + ly, petZoneBounds, true);
    if (!quiet && !quietRestMode && !reduceMotion) {
      const normX = (lx / Math.max(1, petZoneBounds.width) - 0.5) * 2;
      const normY = (ly / Math.max(1, petZoneBounds.height) - 0.5) * 2;
      parallaxXShared.value = safeWithSpring(
        clampParallaxOffset(normX * 4),
        DIORAMA_PARALLAX_SPRING_CONFIG,
      );
      parallaxYShared.value = safeWithSpring(
        clampParallaxOffset(normY * 4),
        DIORAMA_PARALLAX_SPRING_CONFIG,
      );
    }
    if (!onPetMongmangi) return;
    const nowTs = Date.now();
    if (nowTs - petThrottleBox.lastAt < 420) return;
    petThrottleBox.lastAt = nowTs;
    onPetMongmangi();
  };

  const handleReleaseMaruParallax = () => {
    if (quiet || quietRestMode || reduceMotion) {
      safeCancelAnimation(parallaxXShared);
      safeCancelAnimation(parallaxYShared);
      parallaxXShared.value = 0;
      parallaxYShared.value = 0;
      return;
    }
    parallaxXShared.value = safeWithSpring(0, DIORAMA_PARALLAX_SPRING_CONFIG);
    parallaxYShared.value = safeWithSpring(0, DIORAMA_PARALLAX_SPRING_CONFIG);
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

  const handleToggleWeatherCapsule = () => {
    if (quiet || !onSelectWeatherMood) return;
    phase2Sensory.triggerSensory('gentle_touch', {
      quiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    setWeatherRibbonOpen((prev) => !prev);
  };

  const handleSelectRibbonWeather = (mood: ManualWeatherMood) => {
    if (quiet || !onSelectWeatherMood) return;
    phase2Sensory.triggerSensory('gentle_touch', {
      quiet,
      audioEnabled,
      hapticsEnabled: effectiveHaptics,
    });
    onSelectWeatherMood(mood);
    setWeatherRibbonOpen(false);
  };

  const handleFirstVisitTeaTap = () => {
    if (quiet) return;
    livingMotion.triggerPet(teaCupPt.x, teaCupPt.y, petZoneBounds, true);
    if (onFirstVisitTeaGreet) {
      onFirstVisitTeaGreet();
    } else {
      onPetMongmangi?.();
    }
  };

  const resolvedStageLayers =
    activePhaseCSlot && cachedPhaseCSlot?.mounted
      ? getPhaseCLivingDioramaLayers(activePhaseCSlot)
      : getR4DioramaStageLayers(maruStageId);

  return (
    <View style={styles.root} testID="phase1-maru-home">
      <DioramaStageHost
        stageId={maruStageId}
        staticSource={getPhase1SceneSource('maru_friends')}
        layeredSources={resolvedStageLayers}
        sourceDimensions={PHASE_B_PORTRAIT_DIMENSIONS}
        parallaxXShared={parallaxXShared}
        parallaxYShared={parallaxYShared}
        reduceMotion={reduceMotion}
        quietRestMode={quietRestMode || quiet}
        crisisHalted={quiet}
        testID="v4-stage-maru-home"
      />

      {/* Seasonal/manual weather visual tint layer */}
      <View
        pointerEvents="none"
        style={[styles.ambientTintVeil, { backgroundColor: ambientTintHex, opacity: ambientTintOpacity }]}
        testID="phase3-ambient-tint-layer"
      />

      {/* Diurnal light atmosphere layer (strictly below HUD) */}
      <DiurnalAtmosphereBreathLayer
        hourOrPhase={diurnalHourOrPhase}
        quiet={quiet}
        reduceMotion={reduceMotion}
      />

      {/* Living hearth steam & 5-weather courtyard craft layer */}
      <MaruAmbientCraftLayer
        viewportW={viewportW}
        viewportH={viewportH}
        weatherMood={weatherMood}
        quiet={quiet}
        reduceMotionOverride={reduceMotion}
        themeMode={midsTheme.mode}
      />

      {/* v4.1 Phase B Cold-Eye tip: subtle top 24% warm dark scrim over bright morning sunlit shoji for HUD readability */}
      {maruStageId === 'maru-day' && (
        <SmoothScrimGradient
          direction="top-to-bottom"
          color={MIDS_COLORS.dark.surface.nightStatusBarScrim.hex}
          fromOpacity={0.38}
          toOpacity={0}
          stopCount={16}
          width={viewportW}
          height={Math.round(viewportH * 0.24)}
          style={styles.topFeatherHost}
          testID="v41-maru-morning-top-scrim"
        />
      )}

      {/* v4.2 Sunset TOD contrast scrims (top + bottom): guarantee >= 4.5:1 HUD & dock readability over orange backlit shoji */}
      {maruStageId === 'maru-sunset' && (
        <>
          <SmoothScrimGradient
            direction="top-to-bottom"
            color={MIDS_COLORS.dark.surface.nightStatusBarScrim.hex}
            fromOpacity={0.46}
            toOpacity={0}
            stopCount={16}
            width={viewportW}
            height={Math.round(viewportH * 0.26)}
            style={styles.topFeatherHost}
            testID="v42-maru-sunset-scrim"
          />
          <SmoothScrimGradient
            direction="bottom-to-top"
            color={MIDS_COLORS.dark.surface.nightStatusBarScrim.hex}
            fromOpacity={0.44}
            toOpacity={0}
            stopCount={16}
            width={viewportW}
            height={Math.round(viewportH * 0.28)}
            style={styles.bottomFeatherHost}
            testID="v42-maru-sunset-bottom-scrim"
          />
        </>
      )}

      {/* v4 Phase A: Continuous >=16-stop GPU SmoothScrimGradient edge scrims (0 stepped-View bands, 0px horizontal seam) */}
      <SmoothScrimGradient
        direction="top-to-bottom"
        color={midsTheme.colors.surface.paper.hex}
        fromOpacity={0.28}
        toOpacity={0}
        width={viewportW}
        height={96}
        style={styles.topFeatherHost}
        testID="v3-maru-top-feather"
      />
      <SmoothScrimGradient
        direction="bottom-to-top"
        color={midsTheme.colors.surface.paper.hex}
        fromOpacity={0.52}
        toOpacity={0}
        width={viewportW}
        height={132}
        style={styles.bottomFeatherHost}
        testID="v3-maru-bottom-feather"
      />

      {/* Direct courtyard sky tap zone: cycles 5 weathers without permanent chip clutter */}
      {!overlayOpen && !quiet && onSelectWeatherMood && (
        <Pressable
          onPress={handleCycleCourtyardWeather}
          style={[
            styles.courtyardSkyZone,
            {
              left: Math.round(viewportW * 0.36),
              top: Math.round(viewportH * 0.13),
              width: Math.round(viewportW * 0.56),
              height: Math.round(viewportH * 0.22),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={tIn(activeLocale, 'phase1.maru.skyWeatherA11y', {
            weather: weatherLabel,
          })}
          testID="v3-maru-sky-weather-zone"
        />
      )}

      {/* Direct Mongmangi pet / stroke interaction zone (zIndex: 2, brush_pet single-sync, below HUD) */}
      {!overlayOpen && !quiet && (
        <View
          onMoveShouldSetResponder={() => !overlayOpen && !quiet}
          onResponderMove={(evt) => {
            const lx = evt?.nativeEvent?.locationX ?? petZoneBounds.width * 0.5;
            const ly = evt?.nativeEvent?.locationY ?? petZoneBounds.height * 0.5;
            handleDirectMaruPet(lx, ly);
          }}
          onResponderRelease={handleReleaseMaruParallax}
          onResponderTerminate={handleReleaseMaruParallax}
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
            onPressOut={handleReleaseMaruParallax}
            style={styles.maruPetTouchFill}
            accessibilityRole="button"
            accessibilityLabel={t('home.mong.pet')}
            testID="phase7-maru-pet-pressable"
          />
        </View>
      )}

      {/* First-visit invisible 48x48 teacup touch hotspot (0 yellow blob artifact over real 3D tangerines) */}
      {!overlayOpen && !quiet && isFirstVisit && (
        <Pressable
          onPress={handleFirstVisitTeaTap}
          style={[
            styles.firstVisitTeaRing,
            {
              left: Math.round(teaCupPt.x - 24),
              top: Math.round(teaCupPt.y - 24),
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={tIn(activeLocale, 'phase1.maru.firstVisitA11y')}
          testID="v3-first-visit-tea-ring"
        />
      )}

      {/* Living Mongmangi pet squash/stretch & warmth particles overlay */}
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

      {/* Top single-line borderless floating row (M3-01): Season/Weather capsule (left) + Seosil drawer (right) */}
      {!overlayOpen && (
        <View style={[styles.topFloatingWrap, { top: topOffset }]} testID="phase1-top-hud">
          <View style={styles.topFloatingRow}>
            {!quiet && onSelectWeatherMood ? (
              <PlushPressable
                onPress={handleToggleWeatherCapsule}
                themeMode={midsTheme.mode}
                radius="pill"
                withWarmRim
                reduceMotion={reduceMotion}
                quietRestMode={quiet}
                expanded={weatherRibbonOpen}
                style={styles.topCapsule}
                contentStyle={styles.topCapsuleContent}
                accessibilityLabel={tIn(activeLocale, 'phase1.maru.seasonalCycleA11y', {
                  meta: capsuleLabel,
                })}
                testID="phase3-seasonal-meta-btn"
              >
                <MongmangOssIcon
                  name={isSunsetClear ? 'sun' : WEATHER_ICON_NAME[weatherMood]}
                  weight="fill"
                  size={16}
                  color={
                    isSunsetClear
                      ? midsTheme.colors.accent.ember.hex
                      : midsTheme.colors.accent.pine.hex
                  }
                  testID="v4-maru-weather-icon"
                />
                <KText style={styles.capsuleText} numberOfLines={1} testID="phase3-seasonal-meta">
                  {capsuleLabel}
                </KText>
                <MongmangOssIcon
                  name="caret-down"
                  size={13}
                  color={midsTheme.colors.ink.secondary.hex}
                  testID="v4-maru-weather-caret"
                />
              </PlushPressable>
            ) : (
              <View style={styles.topCapsule}>
                <MongmangOssIcon
                  name={WEATHER_ICON_NAME[weatherMood]}
                  weight="regular"
                  size={16}
                  color={midsTheme.colors.ink.secondary.hex}
                  testID="v4-maru-weather-icon"
                />
                <KText style={styles.capsuleText} numberOfLines={1} testID="phase3-seasonal-meta">
                  {capsuleLabel}
                </KText>
              </View>
            )}

            {onOpenSeosil && (
              <PlushPressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet: quiet || reduceMotion,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  onOpenSeosil();
                }}
                themeMode={midsTheme.mode}
                radius="pill"
                withWarmRim
                reduceMotion={reduceMotion}
                quietRestMode={quiet}
                style={styles.topCapsule}
                contentStyle={styles.topCapsuleContent}
                hitSlop={4}
                accessibilityLabel={tIn(
                  activeLocale,
                  hasUnreadSeosil
                    ? 'phase1.maru.seosilBtnUnreadA11y'
                    : 'phase1.maru.seosilBtnA11y',
                )}
                testID="v3-maru-seosil-btn"
              >
                <MongmangOssIcon
                  name="book-open"
                  weight={hasUnreadSeosil ? 'fill' : 'regular'}
                  size={16}
                  color={midsTheme.colors.ink.primary.hex}
                  testID="v4-maru-seosil-icon"
                />
                {hasUnreadSeosil && <View style={styles.seosilUnreadDot} testID="v3-seosil-unread-dot" />}
                <KText style={styles.seosilCapsuleText} numberOfLines={1}>
                  {seosilLabel}
                </KText>
              </PlushPressable>
            )}
          </View>

          {/* L1 Progressive Weather Ribbon (M3-02): appears only when user opens Season/Weather capsule */}
          {!quiet && weatherRibbonOpen && onSelectWeatherMood && (
            <View style={styles.l1WeatherRibbon} testID="v3-maru-weather-ribbon">
              {MANUAL_WEATHER_MOODS.map((mood) => {
                const active = weatherMood === mood;
                const label = tIn(activeLocale, WEATHER_LABEL_KEY[mood]);
                return (
                  <Pressable
                    key={mood}
                    onPress={() => handleSelectRibbonWeather(mood)}
                    style={({ pressed }) => [styles.l1WeatherItem, pressedMotionStyle(pressed)]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={tIn(activeLocale, 'phase3.weather.a11y', { mood: label })}
                    testID={`v3-weather-option-${mood}`}
                  >
                    <KText
                      style={[styles.l1WeatherText, active && styles.l1WeatherTextActive]}
                      numberOfLines={1}
                    >
                      {label}
                    </KText>
                    <View style={[styles.l1WeatherDot, active && styles.l1WeatherDotActive]} />
                  </Pressable>
                );
              })}
            </View>
          )}

          {/* Day 0 first-arrival 1-time weather coach tooltip */}
          {!quiet && !weatherRibbonOpen && effectiveShowWeatherTooltip && (
            <Pressable
              onPress={() => {
                onDismissTooltip?.('weather');
                handleToggleWeatherCapsule();
              }}
              style={styles.v42TooltipPill}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.maru.tooltipWeather')}
              testID="v42-tooltip-weather"
            >
              <KText style={styles.v42TooltipText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.tooltipWeather')}
              </KText>
            </Pressable>
          )}

          {/* Day 6 weekly recap teaser or Day 7 recap trigger badge */}
          {!quiet && !weatherRibbonOpen && day6Teaser && (
            <View style={styles.v42TeaserPill} testID="v42-day6-teaser-badge">
              <KText style={styles.v42TooltipText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.day6Teaser')}
              </KText>
            </View>
          )}
          {!quiet && !weatherRibbonOpen && day7RecapReady && onOpenWeeklyRecap && (
            <Pressable
              onPress={onOpenWeeklyRecap}
              style={styles.v42TeaserPill}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.maru.day7RecapBtn')}
              testID="v42-day7-recap-btn"
            >
              <KText style={styles.v42RecapCtaText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.day7RecapBtn')}
              </KText>
            </Pressable>
          )}

          {/* Transient 4.6s borderless seal unlock toast */}
          {!quiet && !weatherRibbonOpen && latestUnlockedSeal && (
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
              accessibilityLabel={tIn(activeLocale, 'phase4.seals.unlockNoticeA11y', {
                title: getInkSealTitle(latestUnlockedSeal, activeLocale),
              })}
              testID="phase4-seal-unlock-ribbon"
            >
              <View style={styles.sealUnlockDot} />
              <KText style={styles.sealUnlockText} numberOfLines={1}>
                {tIn(activeLocale, 'phase4.seals.unlockNotice', {
                  glyph: latestUnlockedSeal.glyph,
                  title: getInkSealTitle(latestUnlockedSeal, activeLocale),
                })}
              </KText>
            </Pressable>
          )}
        </View>
      )}

      {/* Bottom borderless whisper + 3-dot warmth breath + 3-action floating dock (M3-01) */}
      {!overlayOpen && (
        <View style={[styles.bottomBand, { bottom: bottomOffset }]} testID="phase1-maru-bottom">
          {/* Borderless editorial whisper (no card frame) */}
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', {
                quiet,
                audioEnabled,
                hapticsEnabled: effectiveHaptics,
              });
              if (isFirstVisit && !quiet) {
                handleFirstVisitTeaTap();
                return;
              }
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
            style={({ pressed }) => [styles.whisperZone, pressedMotionStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'phase1.a11y.speech', {
              speaker: speakerTag,
              line: dialogueLine,
            })}
            testID="phase1-maru-speech-ribbon"
          >
            <View style={styles.whisperPill} testID="v41-maru-whisper-pill">
              <KText
                style={styles.whisperLine}
                serif="title"
                numberOfLines={2}
                testID={isFirstVisit && !quiet && !activeReactionLine ? 'v3-first-visit-whisper' : 'phase1-maru-dialogue'}
              >
                {dialogueLine}
              </KText>
            </View>
            {!quiet && (
              <View
                style={styles.warmthBreathRow}
                accessible
                accessibilityLabel={tIn(activeLocale, 'phase1.maru.warmthBreathA11y', {
                  count: heartWarmth,
                })}
                testID="v3-warmth-breath-dots"
              >
                {WARMTH_SLOTS.map((slot) => {
                  const filled = slot < heartWarmth;
                  return (
                    <View
                      key={slot}
                      style={[styles.warmthDot, filled ? styles.warmthDotOn : styles.warmthDotOff]}
                    />
                  );
                })}
              </View>
            )}
          </Pressable>

          {/* Day 0~5 sequential 1-time coach tooltips for Care, Bojagi, and Night tabs */}
          {!quiet && effectiveShowCareTooltip && (
            <Pressable
              onPress={() => {
                onDismissTooltip?.('care');
                onOpenCare();
              }}
              style={styles.v42TooltipPillCenter}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.maru.tooltipCare')}
              testID="v42-tooltip-care"
            >
              <KText style={styles.v42TooltipText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.tooltipCare')}
              </KText>
            </Pressable>
          )}
          {!quiet && !effectiveShowCareTooltip && showBojagiTooltip && (
            <Pressable
              onPress={() => {
                onDismissTooltip?.('bojagi');
                onOpenOuting();
              }}
              style={styles.v42TooltipPillCenter}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.maru.tooltipBojagi')}
              testID="v42-tooltip-bojagi"
            >
              <KText style={styles.v42TooltipText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.tooltipBojagi')}
              </KText>
            </Pressable>
          )}
          {!quiet && !effectiveShowCareTooltip && showNightTooltip && onOpenNightRitual && (
            <Pressable
              onPress={() => {
                onDismissTooltip?.('night');
                onOpenNightRitual();
              }}
              style={styles.v42TooltipPillCenter}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.maru.tooltipNight')}
              testID="v42-tooltip-night"
            >
              <KText style={styles.v42TooltipText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.maru.tooltipNight')}
              </KText>
            </Pressable>
          )}

          {/* Outing return arrival badge ("엽서 도착") when postcard is ready */}
          {hasReadyOuting && (
            <Pressable
              onPress={onOpenOuting}
              style={styles.v42TeaserPill}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'v42.outing.returnBadge')}
              testID="v42-maru-return-badge"
            >
              <KText style={styles.v42RecapCtaText} numberOfLines={1}>
                {tIn(activeLocale, 'v42.outing.returnBadge')}
              </KText>
            </Pressable>
          )}

          {/* Borderless floating 3-action dock (Care · Bojagi · Night Ink, zero dividers, Reanimated PlushPressable) */}
          <View style={styles.dockFloating} testID="phase1-maru-dock">
            <PlushPressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet,
                  audioEnabled,
                  hapticsEnabled: effectiveHaptics,
                });
                if (showCareTooltip) onDismissTooltip?.('care');
                onOpenCare();
              }}
              themeMode={midsTheme.mode}
              reduceMotion={reduceMotion}
              quietRestMode={quiet}
              style={styles.dockItem}
              accessibilityLabel={tIn(activeLocale, 'phase1.maru.dock.care')}
              testID="phase1-dock-care"
            >
              <View style={styles.dockLabelWrap}>
                <MongmangOssIcon
                  name="coffee"
                  size={17}
                  color={midsTheme.colors.ink.primary.hex}
                  testID="v4-maru-dock-care-icon"
                />
                <KText
                  style={styles.dockItemText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {tIn(activeLocale, 'phase1.maru.dock.care')}
                </KText>
              </View>
            </PlushPressable>

            <PlushPressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet,
                  audioEnabled,
                  hapticsEnabled: effectiveHaptics,
                });
                if (showBojagiTooltip) onDismissTooltip?.('bojagi');
                onOpenOuting();
              }}
              themeMode={midsTheme.mode}
              reduceMotion={reduceMotion}
              quietRestMode={quiet}
              style={styles.dockItem}
              accessibilityLabel={tIn(activeLocale, 'phase1.maru.dock.bojagi')}
              testID="phase1-dock-bojagi"
            >
              <View style={styles.dockLabelWrap}>
                <MongmangOssIcon
                  name="bag-simple"
                  weight={hasReadyOuting ? 'fill' : 'regular'}
                  size={17}
                  color={midsTheme.colors.ink.primary.hex}
                  testID="v4-maru-dock-bojagi-icon"
                />
                <KText
                  style={styles.dockItemText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.85}
                >
                  {tIn(activeLocale, 'phase1.maru.dock.bojagi')}
                </KText>
                {hasReadyOuting && <View style={styles.readySealDot} />}
              </View>
            </PlushPressable>

            {onOpenNightRitual && (
              <PlushPressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', {
                    quiet,
                    audioEnabled,
                    hapticsEnabled: effectiveHaptics,
                  });
                  if (showNightTooltip) onDismissTooltip?.('night');
                  onOpenNightRitual();
                }}
                themeMode={midsTheme.mode}
                reduceMotion={reduceMotion}
                quietRestMode={quiet}
                style={styles.dockItem}
                accessibilityLabel={tIn(activeLocale, 'phase1.maru.dock.nightRitual')}
                testID="phase1-dock-night-ritual"
              >
                <View style={styles.dockLabelWrap}>
                  <MongmangOssIcon
                    name="moon-stars"
                    size={17}
                    color={midsTheme.stones.indigo.hex}
                    testID="v4-maru-dock-night-icon"
                  />
                  <KText
                    style={[styles.dockItemText, styles.dockNightText]}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                  >
                    {tIn(activeLocale, 'phase1.maru.dock.nightRitual')}
                  </KText>
                </View>
              </PlushPressable>
            )}
          </View>
        </View>
      )}
    </View>
  );
}

function buildMaruStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  const stones = MIDS_STONE_INKS[mode];
  const elev = MIDS_ELEVATION_BY_THEME[mode];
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
    topFeatherHost: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      height: 96,
      zIndex: 2,
    },
    bottomFeatherHost: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 132,
      zIndex: 2,
    },
    courtyardSkyZone: {
      position: 'absolute',
      zIndex: 2,
    },
    maruPetZone: {
      position: 'absolute',
      zIndex: 2,
    },
    maruPetTouchFill: {
      flex: 1,
    },
    firstVisitTeaRing: {
      position: 'absolute',
      width: 48,
      height: 48,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: 'transparent',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 4,
    },
    topFloatingWrap: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      gap: MIDS_SPACING.xs,
    },
    topFloatingRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
    },
    topCapsule: {
      minHeight: MIDS_SPACING.touchMin,
      minWidth: MIDS_SPACING.touchMin,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: 14,
      borderRadius: MIDS_RADIUS.pill,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      elevation: 0,
      backgroundColor: c.surface.floatingScrim.hex,
    },
    topCapsuleContent: {
      gap: 6,
    },
    capsuleText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    seosilUnreadDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.vermilion.hex,
    },
    seosilCapsuleText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    l1WeatherRibbon: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      borderRadius: MIDS_RADIUS.sheet,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.overlay.hex,
      paddingHorizontal: MIDS_SPACING.xs,
      ...elev.paper,
    },
    l1WeatherItem: {
      flex: 1,
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
    },
    l1WeatherText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    l1WeatherTextActive: {
      color: c.ink.primary.hex,
      fontWeight: '700',
    },
    l1WeatherDot: {
      width: 4,
      height: 4,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: 'transparent',
    },
    l1WeatherDotActive: {
      backgroundColor: c.accent.vermilion.hex,
    },
    sealUnlockRibbon: {
      alignSelf: 'center',
      minHeight: MIDS_SPACING.touchMin,
      minWidth: 160,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingHorizontal: MIDS_SPACING.md,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.surface.overlay.hex,
    },
    sealUnlockDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.hair,
      backgroundColor: c.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    sealUnlockText: {
      fontFamily: SERIF,
      fontSize: 12,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(12),
    },
    bottomBand: {
      position: 'absolute',
      left: MIDS_SPACING.lg,
      right: MIDS_SPACING.lg,
      zIndex: 6,
      gap: 10,
    },
    whisperZone: {
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 4,
      gap: 6,
    },
    whisperPill: {
      backgroundColor: c.surface.floatingScrim.hex,
      borderRadius: MIDS_RADIUS.pill,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      paddingHorizontal: MIDS_SPACING.md,
      paddingVertical: 6,
      elevation: 0,
    },
    whisperLine: {
      fontFamily: SERIF,
      fontSize: 16,
      lineHeight: 24,
      color: c.ink.primary.hex,
      textAlign: 'center',
      letterSpacing: track.serif(16),
    },
    warmthBreathRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
    },
    warmthDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.pill,
    },
    warmthDotOn: {
      backgroundColor: c.accent.vermilion.hex,
    },
    warmthDotOff: {
      backgroundColor: c.border.rule.hex,
    },
    dockFloating: {
      flexDirection: 'row',
      alignItems: 'center',
      height: 56,
      borderRadius: MIDS_RADIUS.inkwell,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.floatingScrim.hex,
      paddingHorizontal: MIDS_SPACING.xs,
      ...elev.dock,
    },
    dockItem: {
      flex: 1,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
    },
    dockLabelWrap: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    dockItemText: {
      fontFamily: SANS,
      fontSize: 13,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    dockNightText: {
      color: stones.indigo.hex,
    },
    readySealDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.hair,
      backgroundColor: c.accent.vermilion.hex,
      transform: [{ rotate: '45deg' }],
    },
    v42TooltipPill: {
      alignSelf: 'flex-start',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.overlay.hex,
    },
    v42TooltipPillCenter: {
      alignSelf: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.overlay.hex,
    },
    v42TeaserPill: {
      alignSelf: 'center',
      paddingHorizontal: MIDS_SPACING.md,
      paddingVertical: 6,
      borderRadius: MIDS_RADIUS.pill,
      borderWidth: 1,
      borderColor: c.border.rim.hex,
      backgroundColor: c.surface.overlay.hex,
    },
    v42TooltipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    v42RecapCtaText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.accent.vermilion.hex,
    },
  });
}

const MARU_STYLES_BY_THEME: Readonly<Record<MidsThemeMode, ReturnType<typeof buildMaruStyles>>> = {
  light: buildMaruStyles('light'),
  dark: buildMaruStyles('dark'),
};
