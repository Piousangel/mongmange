// Track v3-A Unified Seosil (Study) 4-Segment Borderless Drawer (M3-04 ~ M3-07).
// - Consolidates Memory Archive, Ink Seal Album, Mungsil Cast & Growth, and Dream Postcard into one serene hub.
// - 100% MIDS tokens, zero box-in-box borders, zero hardcoded colors/durations, >= 44dp touch targets, KO/EN parity.
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsCharTint,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, tIn, type Locale } from '../../i18n';
import {
  resolveAtticGrowthProgress,
  type AtticStageNumber,
  type DreamPostcardShareHandlerReturn,
  type ExportHanjiBackupResult,
  type GrowthBranchId,
  type HanjiBackupRestoreMode,
  type HanjiDreamPostcardResult,
  type InkSealSpec,
  type ManualWeatherMood,
  type MungsilVisitorId,
  type NightRitualEntry,
  type Phase1RaisingState,
  type ResolvedGrowthState,
  type RestoreHanjiBackupResult,
  type SelectedMungsilDialogue,
  type V42OutingDestinationId,
} from '../../raising';
import type { PhaseBFriendPortraitId } from '../../ui/motion/dioramaR4Assets';
import { HanjiDreamPostcardSheet } from '../../raising/HanjiDreamPostcardSheet';
import { HanjiMemoryArchiveSheet } from '../../raising/HanjiMemoryArchiveSheet';
import {
  ReanimatedView,
  safeCancelAnimation,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { useSafeWindowDimensions } from '../../ui/rnRuntimeSafe';
import { KText, SANS } from '../../ui/type';
import { MongmangOssIcon, type MongmangOssIconName } from '../../ui/v4/MongmangOssIcons';
import { PlushPressable } from '../../ui/v4/PlushPressable';
import { SmoothScrimGradient } from '../../ui/v4/SmoothScrimGradient';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { GrowthBranchesView } from './GrowthBranchesView';
import { InkSealAlbumSheet } from './InkSealAlbumSheet';

export type SeosilTabId = 'memory' | 'seals' | 'friends' | 'postcard';

export interface SeosilDrawerSheetProps {
  readonly initialTab?: SeosilTabId;
  readonly initialLockedSealHint?: boolean;
  readonly atticStageOverride?: AtticStageNumber;
  readonly raisingState: Phase1RaisingState;
  readonly growth: ResolvedGrowthState;
  readonly nightEntries: readonly NightRitualEntry[];
  readonly nowMs: number;
  readonly tzOffsetMin: number;
  readonly weatherMood: ManualWeatherMood;
  readonly featuredDialogue?: SelectedMungsilDialogue | null;
  readonly collectedV42Destinations?: readonly V42OutingDestinationId[];
  readonly selectedDetailCastId?: PhaseBFriendPortraitId | null;
  readonly onSelectDetailCastId?: (castId: PhaseBFriendPortraitId | null) => void;
  readonly unlockedSealCount: number;
  readonly totalSealCount: number;
  readonly latestUnlockedSeal?: InkSealSpec | null;
  readonly quiet?: boolean;
  readonly quietRestMode?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onSwitchSeasonalBranch: (branchId: GrowthBranchId) => void;
  readonly onGreetVisitor: (friendId: MungsilVisitorId) => void;
  readonly onExportBackup?: (result: ExportHanjiBackupResult) => boolean | Promise<boolean> | void;
  readonly onRestoreBackup?: (
    rawJson: string,
    mode: HanjiBackupRestoreMode,
  ) => RestoreHanjiBackupResult;
  readonly onShareDreamPostcard?: (
    result: HanjiDreamPostcardResult,
  ) => DreamPostcardShareHandlerReturn;
  readonly onDismissSealNotice?: () => void;
  readonly onOpenNightRitual?: () => void;
  readonly onOpenBojagi?: () => void;
  readonly onReplayFirstMeeting?: () => void;
  readonly onToggleQuietRest?: () => void;
  readonly onBackToClassic?: () => void;
  readonly onCrisisTriggered?: () => void;
  readonly onClose: () => void;
}

const STAGE_KEY = {
  stage_1_dew: 'phase1.maru.stage1',
  stage_2_branch: 'phase1.maru.stage2',
  stage_3_master: 'phase1.maru.stage3',
} as const;

const SEOSIL_TABS: readonly {
  readonly id: SeosilTabId;
  readonly labelKey: `phase1.seosil.tab.${SeosilTabId}`;
  readonly iconName: MongmangOssIconName;
  readonly testID: string;
}[] = [
  { id: 'memory', labelKey: 'phase1.seosil.tab.memory', iconName: 'book-open', testID: 'phase6-open-archive-btn' },
  { id: 'seals', labelKey: 'phase1.seosil.tab.seals', iconName: 'seal', testID: 'phase4-open-seals-btn' },
  { id: 'friends', labelKey: 'phase1.seosil.tab.friends', iconName: 'users', testID: 'v3-seosil-growth-btn' },
  { id: 'postcard', labelKey: 'phase1.seosil.tab.postcard', iconName: 'envelope-simple', testID: 'phase9-maru-open-postcard-btn' },
];

const SEOSIL_INDICATOR_SPRING = {
  damping: 20,
  stiffness: 280,
  mass: 0.85,
} as const;

export function SeosilDrawerSheet({
  initialTab = 'memory',
  initialLockedSealHint = false,
  atticStageOverride,
  raisingState,
  growth,
  nightEntries,
  nowMs,
  tzOffsetMin,
  weatherMood,
  featuredDialogue = null,
  collectedV42Destinations = [],
  selectedDetailCastId,
  onSelectDetailCastId,
  unlockedSealCount,
  totalSealCount,
  latestUnlockedSeal = null,
  quiet = false,
  quietRestMode = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  locale,
  onSwitchSeasonalBranch,
  onGreetVisitor,
  onExportBackup,
  onRestoreBackup,
  onShareDreamPostcard,
  onDismissSealNotice,
  onOpenNightRitual,
  onOpenBojagi,
  onReplayFirstMeeting,
  onToggleQuietRest,
  onBackToClassic,
  onCrisisTriggered,
  onClose,
}: SeosilDrawerSheetProps) {
  const [activeTab, setActiveTab] = useState<SeosilTabId>(() =>
    quiet && initialTab === 'postcard' ? 'memory' : initialTab,
  );
  const [segmentBarWidth, setSegmentBarWidth] = useState<number>(0);
  const insets = useSafeAreaInsets();
  const dims = useSafeWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const isLargeFont = dims.fontScale >= 1.5;
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = SEOSIL_STYLES_BY_THEME[midsTheme.mode];
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const motionSpec = resolveMidsMotionSpec('scrollUnfold', {
    reduceMotion,
    quietMode: quiet,
    crisisActive: quiet,
  });
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const sensoryOpts = {
    quiet: quiet || reduceMotion,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
  };

  useEffect(() => {
    if (quiet && activeTab === 'postcard') {
      setActiveTab('memory');
    }
  }, [quiet, activeTab]);

  const topPadding = Math.max(insets.top + 8, 44);
  const bottomPadding = Math.max(insets.bottom + 10, 24);
  // P0-1 Single Source of Truth: unify Seosil header stage with v4.2 attic growth progression (Day 3 / 4 seals -> Stage 2, Day 7 -> Stage 3)
  const atticStage =
    atticStageOverride ??
    resolveAtticGrowthProgress({
      cumulativeDays: growth.cumulativeDays,
      unlockedSealCount,
    }).stage;
  const stageLabel = tIn(
    activeLocale,
    atticStage === 3
      ? 'phase1.maru.stage3'
      : atticStage === 2
        ? 'phase1.maru.stage2'
        : STAGE_KEY[growth.stage],
  );
  const displayDays = Math.max(1, growth.cumulativeDays);
  const visibleTabs = quiet ? SEOSIL_TABS.filter((tab) => tab.id !== 'postcard') : SEOSIL_TABS;
  const activeTabIndex = Math.max(
    0,
    visibleTabs.findIndex((tab) => tab.id === activeTab),
  );
  const effectiveBarWidth = segmentBarWidth > 0 ? segmentBarWidth : 350;
  const segmentSlotWidth = effectiveBarWidth / Math.max(1, visibleTabs.length);
  const indicatorWidth = Math.max(24, Math.min(48, Math.round(segmentSlotWidth * 0.44)));
  const targetIndicatorX = Math.round(
    activeTabIndex * segmentSlotWidth + (segmentSlotWidth - indicatorWidth) / 2,
  );
  const indicatorX = useSafeSharedValue<number>(targetIndicatorX);
  const prevTabIndexRef = useRef<number>(activeTabIndex);

  useEffect(() => {
    const isTabSwitch = prevTabIndexRef.current !== activeTabIndex;
    prevTabIndexRef.current = activeTabIndex;
    if (!isTabSwitch || segmentBarWidth <= 0 || reduceMotion || quiet || quietRestMode) {
      safeCancelAnimation(indicatorX);
      indicatorX.value = targetIndicatorX;
    } else {
      indicatorX.value = safeWithSpring(targetIndicatorX, SEOSIL_INDICATOR_SPRING);
    }
    return () => {
      safeCancelAnimation(indicatorX);
    };
  }, [activeTabIndex, indicatorX, quiet, quietRestMode, reduceMotion, segmentBarWidth, targetIndicatorX]);

  const slidingIndicatorStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ translateX: indicatorX.value }],
    };
  });

  const handleSegmentLayout = (evt: LayoutChangeEvent) => {
    const w = Math.round(evt.nativeEvent.layout.width);
    if (w > 0 && w !== segmentBarWidth) {
      setSegmentBarWidth(w);
    }
  };

  const handleSelectTab = (tabId: SeosilTabId) => {
    if (quiet && tabId === 'postcard') return;
    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
    setActiveTab(tabId);
    if (tabId === 'seals' && latestUnlockedSeal) {
      onDismissSealNotice?.();
    }
  };

  return (
    <View style={[styles.root, { paddingTop: topPadding }]} testID="v3-seosil-drawer">
      {/* Borderless top editorial header (M3-04 ~ M3-07) */}
      <View style={styles.headerRow}>
        <PlushPressable
          onPress={() => {
            phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
            onClose();
          }}
          themeMode={midsTheme.mode}
          reduceMotion={reduceMotion}
          quietRestMode={quiet || quietRestMode}
          style={styles.backBtn}
          hitSlop={4}
          accessibilityLabel={tIn(activeLocale, 'phase1.seosil.closeA11y')}
          testID="v3-seosil-close-btn"
        >
          <View style={styles.backBtnRow}>
            <MongmangOssIcon
              name="caret-left"
              size={18}
              color={midsTheme.colors.ink.primary.hex}
              testID="v4-seosil-back-icon"
            />
            <KText style={styles.backText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
          </View>
        </PlushPressable>

        <View style={styles.titleCol}>
          <KText style={styles.titleText} numberOfLines={1}>
            {tIn(activeLocale, 'phase1.seosil.title')}
          </KText>
          <View style={styles.summaryPill}>
            <KText
              style={styles.summaryText}
              numberOfLines={isLargeFont ? 2 : 1}
              maxFontSizeMultiplier={1.35}
              testID="v3-seosil-summary"
            >
              {tIn(activeLocale, 'phase1.seosil.summaryLine', {
                stage: stageLabel,
                days: displayDays,
                seals: unlockedSealCount,
                total: totalSealCount,
              })}
            </KText>
          </View>
        </View>

        <View style={styles.headerSpacer} />
      </View>

      {/* 4-Segment borderless navigation bar with 22dp Phosphor fill/regular icons + Reanimated 60fps sliding indicator */}
      <View
        style={styles.segmentRow}
        onLayout={handleSegmentLayout}
        testID="v3-seosil-segment-bar"
      >
        {visibleTabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          const label = tIn(activeLocale, tab.labelKey);
          const showSealDot = tab.id === 'seals' && !quiet && latestUnlockedSeal !== null;
          return (
            <PlushPressable
              key={tab.id}
              onPress={() => handleSelectTab(tab.id)}
              themeMode={midsTheme.mode}
              reduceMotion={reduceMotion}
              quietRestMode={quiet || quietRestMode}
              selected={isSelected}
              style={styles.segmentBtn}
              contentStyle={styles.segmentBtnContent}
              accessibilityLabel={label}
              testID={tab.testID}
            >
              <View
                style={styles.segmentIconWrap}
                collapsable={false}
                testID={`v42-seosil-tab-icon-wrap-${tab.id}`}
              >
                <MongmangOssIcon
                  name={tab.iconName}
                  weight={isSelected ? 'fill' : 'regular'}
                  size={22}
                  color={
                    isSelected
                      ? midsTheme.colors.ink.primary.hex
                      : midsTheme.colors.ink.muted.hex
                  }
                  testID={`v4-seosil-tab-icon-${tab.id}`}
                />
              </View>
              <View style={styles.segmentLabelRow}>
                <KText
                  style={[styles.segmentText, isSelected && styles.segmentTextActive]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1.35}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  testID={`v42-seosil-tab-label-${tab.id}`}
                >
                  {label}
                </KText>
                {showSealDot && <View style={styles.unreadDot} testID="v3-seosil-tab-seal-dot" />}
              </View>
            </PlushPressable>
          );
        })}
        <ReanimatedView
          pointerEvents="none"
          style={[
            styles.slidingIndicator,
            { width: indicatorWidth },
            slidingIndicatorStyle,
          ]}
          testID="v4-seosil-sliding-indicator"
        />
      </View>

      {/* Active embedded deep space (0 back-and-forth depth, 100% live store wiring) */}
      <View style={styles.contentHost} testID={`v3-seosil-panel-${activeTab}`}>
        {activeTab === 'memory' && (
          <HanjiMemoryArchiveSheet
            embedded
            raisingState={raisingState}
            nightEntries={nightEntries}
            nowMs={nowMs}
            tzOffsetMin={tzOffsetMin}
            locale={activeLocale}
            reduceMotion={reduceMotion}
            quiet={quiet}
            audioEnabled={audioEnabled}
            hapticsEnabled={hapticsEnabled}
            themeMode={midsTheme.mode}
            onExportBackup={onExportBackup}
            onRestoreBackup={onRestoreBackup}
            onCrisisTriggered={onCrisisTriggered}
            onOpenDreamPostcard={quiet ? undefined : () => setActiveTab('postcard')}
            onOpenNightRitual={onOpenNightRitual}
            onOpenBojagi={onOpenBojagi}
            onReplayFirstMeeting={quiet ? undefined : onReplayFirstMeeting}
            onBackToMaru={onClose}
          />
        )}

        {activeTab === 'seals' && (
          <InkSealAlbumSheet
            embedded
            initialLockedSealHint={initialLockedSealHint}
            inkSeals={raisingState.inkSeals}
            locale={activeLocale}
            reduceMotion={reduceMotion}
            quiet={quiet}
            audioEnabled={audioEnabled}
            hapticsEnabled={hapticsEnabled}
            themeMode={midsTheme.mode}
            onBackToMaru={onClose}
          />
        )}

        {activeTab === 'friends' && (
          <GrowthBranchesView
            embedded
            growth={growth}
            friendVisits={raisingState.friendVisits}
            outingArchive={raisingState.outingArchive}
            unlockedSealCount={unlockedSealCount}
            atticStageOverride={atticStageOverride}
            selectedDetailCastId={selectedDetailCastId}
            onSelectDetailCastId={onSelectDetailCastId}
            quiet={quiet}
            reduceMotion={reduceMotion}
            audioEnabled={audioEnabled}
            hapticsEnabled={hapticsEnabled}
            themeMode={midsTheme.mode}
            locale={activeLocale}
            onSwitchSeasonalBranch={onSwitchSeasonalBranch}
            onGreetVisitor={onGreetVisitor}
            onBackToMaru={onClose}
          />
        )}

        {activeTab === 'postcard' && !quiet && (
          <HanjiDreamPostcardSheet
            embedded
            raisingState={raisingState}
            collectedV42Destinations={collectedV42Destinations}
            nowMs={nowMs}
            tzOffsetMin={tzOffsetMin}
            weatherMood={weatherMood}
            featuredDialogue={featuredDialogue}
            locale={activeLocale}
            reduceMotion={reduceMotion}
            quiet={quiet}
            audioEnabled={audioEnabled}
            hapticsEnabled={hapticsEnabled}
            themeMode={midsTheme.mode}
            onSharePostcard={onShareDreamPostcard}
            onCrisisTriggered={onCrisisTriggered}
            onBackToMaru={onClose}
          />
        )}
        {/* P1-9 / R2-P2-3: Soft 44dp bottom fade above fixed footer prevents half-sliced text noise */}
        <SmoothScrimGradient
          direction="bottom-to-top"
          color={midsTheme.colors.surface.paper.hex}
          fromOpacity={1}
          toOpacity={0}
          stopCount={16}
          width={viewportW}
          height={44}
          style={styles.contentBottomFade}
          testID="v42-seosil-content-bottom-fade"
        />
      </View>

      {/* Quiet bottom editorial utility strip: Replay First Scroll + Quiet Rest Toggle */}
      <View style={[styles.footerStrip, { paddingBottom: bottomPadding }]} testID="v3-seosil-footer">
        {!quiet && onReplayFirstMeeting && (
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
              onReplayFirstMeeting();
            }}
            style={({ pressed }) => [styles.footerActionBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'phase1.seosil.replayScrollA11y')}
            testID="v3-seosil-replay-btn"
          >
            <KText style={styles.footerActionText} numberOfLines={1}>
              {tIn(activeLocale, 'phase1.seosil.replayScrollShort')}
            </KText>
          </Pressable>
        )}

        {onToggleQuietRest && (
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
              onToggleQuietRest();
            }}
            style={({ pressed }) => [styles.footerActionBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityState={{ selected: quietRestMode }}
            accessibilityLabel={tIn(activeLocale, 'phase1.seosil.quietRestA11y')}
            testID="v3-seosil-quiet-rest-btn"
          >
            <KText
              style={[
                styles.footerActionText,
                quietRestMode && styles.footerActionTextActive,
              ]}
              numberOfLines={1}
            >
              {tIn(
                activeLocale,
                quietRestMode ? 'phase1.seosil.quietRestOn' : 'phase1.seosil.quietRestOff',
              )}
            </KText>
          </Pressable>
        )}

        {onBackToClassic && (
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
              onBackToClassic();
            }}
            style={({ pressed }) => [styles.footerActionBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityLabel={tIn(activeLocale, 'phase1.seosil.classicStudy')}
            testID="phase1-back-classic-btn"
          >
            <KText style={styles.footerActionText} numberOfLines={1}>
              {tIn(activeLocale, 'phase1.seosil.classicStudy')}
            </KText>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function createSeosilStyles(mode: MidsThemeMode) {
  const c = MIDS_COLORS[mode];
  const kongsutTint = getMidsCharTint('kongsut', mode).hex;
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: c.surface.paper.hex,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.lg,
      paddingBottom: MIDS_SPACING.xs,
      gap: MIDS_SPACING.xs,
    },
    backBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'flex-start',
      paddingRight: MIDS_SPACING.xs,
    },
    backBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    backText: {
      fontFamily: SANS,
      fontSize: 14,
      fontWeight: '600',
      color: c.ink.primary.hex,
    },
    titleCol: {
      flex: 1,
      alignItems: 'center',
      minWidth: 0,
      gap: MIDS_SPACING.hair,
    },
    titleText: {
      fontFamily: SANS,
      fontSize: 18,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    summaryPill: {
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: 2,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: kongsutTint,
    },
    summaryText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    headerSpacer: {
      width: MIDS_SPACING.touchMin,
    },
    segmentRow: {
      position: 'relative',
      flexDirection: 'row',
      alignItems: 'stretch',
      marginHorizontal: MIDS_SPACING.lg,
      paddingBottom: 6,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border.hairline.hex,
      overflow: 'visible',
    },
    segmentBtn: {
      flex: 1,
      minWidth: 0,
      minHeight: MIDS_SPACING.touchMin + 6,
      justifyContent: 'center',
      alignItems: 'center',
      paddingTop: MIDS_SPACING.xxs,
      overflow: 'visible',
    },
    segmentBtnContent: {
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 4,
      overflow: 'visible',
    },
    segmentIconWrap: {
      width: 24,
      height: 24,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
      overflow: 'visible',
    },
    segmentLabelRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    segmentText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.muted.hex,
    },
    segmentTextActive: {
      color: c.ink.primary.hex,
      fontWeight: '700',
    },
    unreadDot: {
      width: 5,
      height: 5,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.vermilion.hex,
    },
    slidingIndicator: {
      position: 'absolute',
      bottom: 0,
      left: 0,
      height: 2.5,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: c.accent.vermilion.hex,
    },
    contentHost: {
      flex: 1,
      position: 'relative',
    },
    contentBottomFade: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: 44,
      zIndex: 4,
    },
    footerStrip: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.lg,
      paddingTop: MIDS_SPACING.xs,
      borderTopWidth: 1,
      borderTopColor: c.border.rule.hex,
      gap: MIDS_SPACING.md,
      backgroundColor: c.surface.paper.hex,
    },
    footerActionBtn: {
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
    },
    footerActionText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.muted.hex,
    },
    footerActionTextActive: {
      color: c.accent.pine.hex,
      fontWeight: '700',
    },
  });
}

const SEOSIL_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof createSeosilStyles>>
> = {
  light: createSeosilStyles('light'),
  dark: createSeosilStyles('dark'),
};
