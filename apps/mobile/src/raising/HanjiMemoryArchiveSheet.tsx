// Phase 6 Non-Form Hanji Memory Archive Sheet (Retrospective Timeline + 100% Offline JSON Backup/Restore).
// - Unified visual craft with Phase 4 InkSealAlbumSheet: double-ink-rule hanji ribbons, vermilion accents,
//   zero 1px stacked form boxes, zero streaks/guilt, 44pt+ touch targets, reduceMotion & quietMode respected.
// - Round 2 QA fixes: M-3 strict activeLocale via tIn(), L-1 Share.share try/catch + selectable fallback,
//   L-2 horizontal ScrollView filter bar for 360dp / large fontScale, Phase 5 audioEnabled/hapticsEnabled parity.
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_COLORS,
  MIDS_DURATIONS,
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsMotionSpec,
  type MidsThemeBundle,
  type MidsThemeMode,
} from '../design-system';
import { getLocale, tIn, type Locale } from '../i18n';
import { getHanjiDepthStyles } from '../screens/phase2/AmbientCraftLayers';
import { phase2Sensory } from '../screens/phase2/phase2Sensory';
import { trackKeyboardLift } from '../ui/BottomSheet/keyboardLift';
import { getSafeKeyboard, getSafeWindowDimensions } from '../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../ui/type';
import {
  exportHanjiArchiveBackup,
  getHanjiBackupErrorMessage,
  parseAndValidateHanjiArchiveBackup,
  type ExportHanjiBackupResult,
  type HanjiBackupErrorCode,
  type HanjiBackupRestoreMode,
  type ParseHanjiBackupResult,
  type RestoreHanjiBackupResult,
} from './hanjiArchiveBackup';
import {
  HANJI_ARCHIVE_CATEGORIES,
  HANJI_ARCHIVE_DEFAULT_PAGE_SIZE,
  buildHanjiMemoryArchive,
  type HanjiArchiveCategory,
  type HanjiArchiveItem,
} from './hanjiMemoryArchive';
import { INK_SEALS_LIST, type InkSealPaletteToken } from './inkSeals';

const SEAL_PALETTE_BY_GLYPH: Readonly<Record<string, InkSealPaletteToken>> = Object.fromEntries(
  INK_SEALS_LIST.map((seal) => [seal.glyph, seal.paletteToken]),
);

function resolveArchiveSealBadgeBgHex(glyph: string, theme: MidsThemeBundle): string {
  const token = SEAL_PALETTE_BY_GLYPH[glyph];
  switch (token) {
    case 'celadon':
      return theme.stones.celadon.hex;
    case 'sumi':
      return theme.colors.ink.primary.hex;
    case 'indigo':
      return theme.stones.indigo.hex;
    case 'amber':
      return theme.stones.ochre.hex;
    case 'vermilion':
    default:
      return theme.colors.accent.vermilion.hex;
  }
}

function resolveArchiveItemAccentHex(
  subKind: HanjiArchiveItem['subKind'],
  theme: MidsThemeBundle,
): string {
  switch (subKind) {
    case 'night_ritual':
    case 'weather_mood':
      return theme.stones.indigo.hex;
    case 'solar_term':
      return theme.stones.celadon.hex;
    case 'mungsil_visit':
      return theme.stones.ochre.hex;
    case 'outing_postcard':
      return theme.colors.accent.ember.hex;
    case 'ink_seal':
      return theme.colors.accent.vermilion.hex;
  }
}
import { computeSealStampPhysics } from './livingMotion';
import { HanjiPageUnfoldStage, HanjiStaggerItem } from './LivingStagingOverlay';
import type { NightRitualEntry } from './nightRitualBridge';
import type { Phase1RaisingState } from './raisingStore';
import { resolveSolarTerm } from './seasonalMoments';

export interface HanjiMemoryArchiveSheetProps {
  readonly embedded?: boolean;
  readonly initialBackupOpen?: boolean;
  readonly raisingState: Phase1RaisingState;
  readonly nightEntries: readonly NightRitualEntry[];
  readonly nowMs?: number;
  readonly tzOffsetMin?: number;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly onExportBackup?: (result: ExportHanjiBackupResult) => boolean | Promise<boolean> | void;
  readonly onRestoreBackup?: (
    rawJson: string,
    mode: HanjiBackupRestoreMode,
  ) => RestoreHanjiBackupResult;
  readonly onCrisisTriggered?: () => void;
  readonly onOpenDreamPostcard?: () => void;
  readonly onOpenNightRitual?: () => void;
  readonly onOpenBojagi?: () => void;
  readonly onReplayFirstMeeting?: () => void;
  readonly onBackToMaru: () => void;
}

const FILTER_LABEL_KEY: Readonly<
  Record<HanjiArchiveCategory, `phase6.archive.filter.${HanjiArchiveCategory}`>
> = {
  all: 'phase6.archive.filter.all',
  dream: 'phase6.archive.filter.dream',
  season: 'phase6.archive.filter.season',
  postcard: 'phase6.archive.filter.postcard',
  seal: 'phase6.archive.filter.seal',
};

const HOTLINE_109 = '109';
const HOTLINE_1577 = '1577-0199';

export function HanjiMemoryArchiveSheet({
  embedded = false,
  initialBackupOpen = false,
  raisingState,
  nightEntries,
  nowMs,
  tzOffsetMin = 540,
  locale,
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  onExportBackup,
  onRestoreBackup,
  onCrisisTriggered,
  onOpenDreamPostcard,
  onOpenNightRitual,
  onOpenBojagi,
  onReplayFirstMeeting,
  onBackToMaru,
}: HanjiMemoryArchiveSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale: Locale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = ARCHIVE_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const pressedSpec = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedSpec.opacity,
          transform: reduceMotion ? undefined : [{ scale: pressedSpec.scale }],
        }
      : undefined;
  const archiveMotionSpec = resolveMidsMotionSpec('scrollUnfold', {
    reduceMotion,
    quietMode: quiet,
  });
  const effectiveHaptics = hapticsEnabled && archiveMotionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, MIDS_SPACING.ribbonTopMin);
  const bottomOffset = Math.max(insets.bottom + 14, MIDS_SPACING.ribbonBottomMin);
  const sensoryOpts = {
    quiet: quiet || reduceMotion,
    audioEnabled,
    hapticsEnabled: effectiveHaptics,
  };

  const [category, setCategory] = useState<HanjiArchiveCategory>('all');
  const [visibleLimit, setVisibleLimit] = useState<number>(HANJI_ARCHIVE_DEFAULT_PAGE_SIZE);
  const [restoreOpen, setRestoreOpen] = useState<boolean>(false);
  const [backupExpanded, setBackupExpanded] = useState<boolean>(initialBackupOpen);
  const [restoreInput, setRestoreInput] = useState<string>('');
  const [restoreMode, setRestoreMode] = useState<HanjiBackupRestoreMode>('merge');
  const [previewResult, setPreviewResult] = useState<ParseHanjiBackupResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [exportedFallbackJson, setExportedFallbackJson] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<HanjiBackupErrorCode | null>(null);
  const [crisisBlocked, setCrisisBlocked] = useState<boolean>(false);
  const [keyboardLiftPx, setKeyboardLiftPx] = useState<number>(0);
  const kbdTrackerRef = useRef<ReturnType<typeof trackKeyboardLift> | null>(null);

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
    const win = getSafeWindowDimensions();
    if (win) {
      tracker.setContainer(win.width, win.height);
    }
    return () => {
      tracker.dispose();
      kbdTrackerRef.current = null;
      setKeyboardLiftPx(0);
    };
  }, []);

  const archive = useMemo(
    () =>
      buildHanjiMemoryArchive({
        raisingState,
        nightEntries,
        nowMs,
        tzOffsetMin,
        locale: activeLocale,
        category,
        offset: 0,
        pageSize: visibleLimit,
        quietMode: quiet,
      }),
    [raisingState, nightEntries, nowMs, tzOffsetMin, activeLocale, category, visibleLimit, quiet],
  );

  const pageUnfoldSpecs = useMemo(
    () => computeSealStampPhysics('archive_page', reduceMotion || quiet, archive.items.length).hanjiPage.itemSpecs,
    [reduceMotion, quiet, archive.items.length],
  );

  const todayTerm = useMemo(
    () => resolveSolarTerm(nowMs ?? Date.now(), tzOffsetMin),
    [nowMs, tzOffsetMin],
  );
  const todayTermName = activeLocale === 'en' ? todayTerm.enName : todayTerm.koName;
  const todayTermLine = activeLocale === 'en' ? todayTerm.enLine : todayTerm.koLine;

  const handleSelectCategory = (nextCat: HanjiArchiveCategory) => {
    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
    setCategory(nextCat);
    setVisibleLimit(HANJI_ARCHIVE_DEFAULT_PAGE_SIZE);
  };

  const handleExport = () => {
    phase2Sensory.triggerSensory('seal_stamp', sensoryOpts);
    setErrorCode(null);
    setCrisisBlocked(false);
    setExportedFallbackJson(null);
    const res = exportHanjiArchiveBackup({
      raisingState,
      nightEntries,
      nowMs,
      locale: activeLocale,
    });
    if (!res.ok) {
      void Promise.resolve(onExportBackup?.(res)).catch(() => undefined);
      setStatusMessage(tIn(activeLocale, 'phase6.backup.exportTooLarge'));
      return;
    }
    const kb = Math.max(0.1, Number((res.byteLength / 1024).toFixed(1)));
    if (onExportBackup) {
      try {
        const outcome = onExportBackup(res);
        if (outcome === false) {
          setExportedFallbackJson(res.json);
          setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
          return;
        }
        setStatusMessage(tIn(activeLocale, 'phase6.backup.exportDone', { kb }));
        if (outcome && typeof (outcome as Promise<boolean>).then === 'function') {
          void (outcome as Promise<boolean>)
            .then((shared) => {
              if (shared === false) {
                setExportedFallbackJson(res.json);
                setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
              }
            })
            .catch(() => {
              setExportedFallbackJson(res.json);
              setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
            });
        }
      } catch {
        setExportedFallbackJson(res.json);
        setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
      }
      return;
    }
    if (typeof Share?.share === 'function') {
      try {
        const sharePromise = Share.share({
          title: res.shareTitle,
          message: res.shareMessage,
        });
        setStatusMessage(tIn(activeLocale, 'phase6.backup.exportDone', { kb }));
        void Promise.resolve(sharePromise).catch(() => {
          setExportedFallbackJson(res.json);
          setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
        });
      } catch {
        setExportedFallbackJson(res.json);
        setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
      }
      return;
    }
    setExportedFallbackJson(res.json);
    setStatusMessage(tIn(activeLocale, 'phase6.backup.exportFallback'));
  };

  const handleValidateBackup = () => {
    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
    setStatusMessage(null);
    const checked = parseAndValidateHanjiArchiveBackup(restoreInput);
    setPreviewResult(checked);
    if (!checked.ok) {
      setErrorCode(checked.errorCode);
      if (checked.crisisTriggered) {
        setCrisisBlocked(true);
        setRestoreInput('');
        onCrisisTriggered?.();
      } else {
        setCrisisBlocked(false);
      }
      return;
    }
    setErrorCode(null);
    setCrisisBlocked(false);
  };

  const handleConfirmRestore = () => {
    phase2Sensory.triggerSensory('seal_stamp', sensoryOpts);
    if (!onRestoreBackup) return;
    const res = onRestoreBackup(restoreInput, restoreMode);
    if (!res.ok) {
      setErrorCode(res.errorCode);
      setPreviewResult(null);
      if (res.crisisTriggered) {
        setCrisisBlocked(true);
        setRestoreInput('');
        onCrisisTriggered?.();
      }
      return;
    }
    setErrorCode(null);
    setCrisisBlocked(false);
    setPreviewResult(null);
    setExportedFallbackJson(null);
    setRestoreInput('');
    setRestoreOpen(false);
    setStatusMessage(tIn(activeLocale, 'phase6.backup.restoreDone'));
  };

  return (
    <View
      style={[styles.root, { paddingBottom: Math.max(insets.bottom, 16) }]}
      onLayout={(e) => {
        kbdTrackerRef.current?.setContainer(
          e.nativeEvent.layout.width,
          e.nativeEvent.layout.height,
        );
      }}
      testID="phase6-hanji-archive-sheet"
    >
      {/* Top header (hidden when embedded inside unified Seosil 4-segment drawer) */}
      <View
        style={[styles.topHeaderWrap, !embedded && { paddingTop: topOffset }]}
        testID="phase6-archive-top-hud"
      >
        {!embedded && (
          <View style={[styles.headerOuter, depthStyles.ribbonOuter]}>
            <View style={[styles.headerInner, depthStyles.innerHighlight]}>
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                  onBackToMaru();
                }}
                style={({ pressed }) => [styles.backBtn, pressedStyle(pressed)]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase1.common.backMaru')}
                testID="phase6-archive-back-btn"
              >
                <KText style={styles.backText}>{tIn(activeLocale, 'phase1.common.backMaru')}</KText>
              </Pressable>

              <View style={styles.headerTitleCol}>
                <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                  {tIn(activeLocale, 'phase6.archive.title')}
                </KText>
                <KText style={styles.headerSummary} numberOfLines={1} testID="phase6-archive-summary">
                  {archive.summaryText}
                </KText>
              </View>

              {!quiet && onOpenDreamPostcard && (
                <Pressable
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                    onOpenDreamPostcard();
                  }}
                  style={({ pressed }) => [styles.postcardBtn, pressedStyle(pressed)]}
                  hitSlop={4}
                  accessibilityRole="button"
                  accessibilityLabel={tIn(activeLocale, 'phase9.postcard.openBtnA11y')}
                  testID="phase9-archive-open-postcard-btn"
                >
                  <KText style={styles.backText} numberOfLines={1}>
                    {tIn(activeLocale, 'phase9.postcard.openBtn')}
                  </KText>
                </Pressable>
              )}
            </View>
          </View>
        )}

        {/* [L-2] Horizontal scrollable category filter bar (44pt+ touch targets, safe at 360dp / large fontScale) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.filterScroll}
          contentContainerStyle={styles.filterRow}
          testID="phase6-archive-filter-row"
        >
          {HANJI_ARCHIVE_CATEGORIES.map((cat) => {
            const active = category === cat;
            const label = tIn(activeLocale, FILTER_LABEL_KEY[cat]);
            const count = archive.summary.countsByCategory[cat];
            return (
              <Pressable
                key={cat}
                onPress={() => handleSelectCategory(cat)}
                style={[styles.filterChip, active && styles.filterChipActive]}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                accessibilityLabel={tIn(activeLocale, 'phase6.archive.filterA11y', {
                  label,
                  count,
                })}
                testID={`phase6-filter-${cat}`}
              >
                <KText
                  style={[styles.filterChipText, active && styles.filterChipTextActive]}
                  numberOfLines={1}
                >
                  {label}
                </KText>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Retrospective timeline + 100% offline backup/restore section (Phase 7 Hanji page unfold + IME-safe scroll) */}
      <View
        style={styles.scroll}
        testID="phase6-archive-kbd-avoid"
      >
      <HanjiPageUnfoldStage
        unfoldKey={`archive-${category}`}
        reduceMotion={reduceMotion}
        quiet={quiet}
      >
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(bottomOffset, 38) + 24 + keyboardLiftPx },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {!quiet && (
          <View style={styles.todaySeasonMat} testID="phase6-archive-today-season">
            <View style={styles.itemBodyCol}>
              <KText style={styles.itemCatTag} numberOfLines={1}>
                {tIn(activeLocale, 'phase6.archive.todaySeasonTag', { term: todayTermName })}
              </KText>
              <KText style={styles.todaySeasonQuote} serif="title">
                {archive.items.some((item) => item.body === todayTermLine)
                  ? tIn(activeLocale, 'phase6.archive.todaySeasonDesc')
                  : todayTermLine}
              </KText>
              <KText style={styles.todaySeasonMeta} numberOfLines={1}>
                {archive.summaryText}
              </KText>
            </View>
          </View>
        )}

        {archive.items.length === 0 ? (
          <View style={styles.emptyShelf} testID="phase6-archive-empty">
            <KText style={styles.emptyTitle} serif="title">
              {archive.emptyState.title}
            </KText>
            <KText style={styles.emptyBody}>{archive.emptyState.body}</KText>
            {!quiet && (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                  if (category === 'dream' && onOpenNightRitual) {
                    onOpenNightRitual();
                  } else if (category === 'postcard' && onOpenBojagi) {
                    onOpenBojagi();
                  } else {
                    onBackToMaru();
                  }
                }}
                style={({ pressed }) => [styles.emptyActionBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={
                  category === 'dream' && onOpenNightRitual
                    ? tIn(activeLocale, 'phase6.archive.goNightRitual')
                    : category === 'postcard' && onOpenBojagi
                      ? tIn(activeLocale, 'phase6.archive.goBojagi')
                      : tIn(activeLocale, 'phase6.archive.goMaru')
                }
                testID="phase6-archive-empty-cta"
              >
                <KText style={styles.emptyActionText}>
                  {category === 'dream' && onOpenNightRitual
                    ? tIn(activeLocale, 'phase6.archive.goNightRitual')
                    : category === 'postcard' && onOpenBojagi
                      ? tIn(activeLocale, 'phase6.archive.goBojagi')
                      : tIn(activeLocale, 'phase6.archive.goMaru')}
                </KText>
              </Pressable>
            )}
          </View>
        ) : (
          <View style={styles.timelineList} testID="phase6-archive-timeline">
            {archive.items.map((item, idx) => {
              const staggerSpec = pageUnfoldSpecs[idx];
              return (
                <HanjiStaggerItem
                  key={item.id}
                  itemIndex={idx}
                  staggerKey={`archive-${category}`}
                  delayMs={staggerSpec?.delayMs ?? 0}
                  translateY={staggerSpec?.translateY ?? 0}
                  durationMs={staggerSpec?.durationMs ?? MIDS_DURATIONS.staggerReducedCap}
                  initialOpacity={staggerSpec?.initialOpacity ?? 0.72}
                  reduceMotion={reduceMotion}
                  quiet={quiet}
                >
                  <View
                    style={styles.timelineMat}
                    testID={`phase6-archive-item-${item.id}`}
                  >
                    <View style={styles.itemMetaRow}>
                      <KText
                        style={[
                          styles.itemCatTag,
                          { color: resolveArchiveItemAccentHex(item.subKind, midsTheme) },
                        ]}
                        numberOfLines={1}
                      >
                        {tIn(activeLocale, FILTER_LABEL_KEY[item.category])}
                      </KText>
                      <KText style={styles.itemDate} numberOfLines={1}>
                        {item.dateLabel}
                      </KText>
                    </View>
                    <View style={styles.itemContentRow}>
                      <View style={styles.itemBodyCol}>
                        <KText style={styles.itemTitle} serif="title" numberOfLines={1}>
                          {item.title}
                        </KText>
                        <KText style={styles.itemBody}>{item.body}</KText>
                      </View>
                      {item.glyph && (
                        <View
                          style={[
                            styles.itemSealBadge,
                            { backgroundColor: resolveArchiveSealBadgeBgHex(item.glyph, midsTheme) },
                          ]}
                          testID={`v41-archive-seal-badge-${item.id}`}
                        >
                          <KText style={styles.itemSealGlyph} serif="title">
                            {item.glyph}
                          </KText>
                        </View>
                      )}
                    </View>
                  </View>
                </HanjiStaggerItem>
              );
            })}

            {archive.hasMore && (
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                  setVisibleLimit((prev) => prev + HANJI_ARCHIVE_DEFAULT_PAGE_SIZE);
                }}
                style={styles.loadMoreBtn}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase6.archive.loadMore')}
                testID="phase6-archive-load-more"
              >
                <KText style={styles.loadMoreText}>
                  {tIn(activeLocale, 'phase6.archive.loadMore')}
                </KText>
              </Pressable>
            )}
          </View>
        )}

        {/* Quiet bottom utility row (M3-04): standalone archive only (Seosil drawer already has bottom backup entry) */}
        {!embedded && (
        <View style={styles.quietUtilRow} testID="v3-archive-quiet-footer">
          <Pressable
            onPress={() => {
              phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
              setBackupExpanded((prev) => !prev);
            }}
            style={({ pressed }) => [styles.quietUtilBtn, pressedStyle(pressed)]}
            accessibilityRole="button"
            accessibilityState={{ expanded: backupExpanded }}
            accessibilityLabel={tIn(activeLocale, 'phase1.seosil.backupRowA11y')}
            testID="v3-archive-backup-toggle-btn"
          >
            <KText style={styles.quietUtilText}>
              {tIn(activeLocale, 'phase1.seosil.backupRow')}
            </KText>
          </Pressable>

          {!quiet && onReplayFirstMeeting && (
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                onReplayFirstMeeting();
              }}
              style={({ pressed }) => [styles.quietUtilBtn, pressedStyle(pressed)]}
              accessibilityRole="button"
              accessibilityLabel={tIn(activeLocale, 'phase6.archive.replayFirstMeetingA11y')}
              testID="phase6-archive-replay-scroll-btn"
            >
              <KText style={styles.quietUtilText}>
                {tIn(activeLocale, 'phase1.seosil.replayScrollShort')}
              </KText>
            </Pressable>
          )}
        </View>
        )}

        {/* Expandable 100% Offline Local JSON Backup & Restore panel */}
        {backupExpanded && (
        <View style={styles.backupOuter} testID="phase6-backup-section">
          <View style={styles.backupInner}>
            <KText style={styles.backupTitle} serif="title">
              {tIn(activeLocale, 'phase6.backup.sectionTitle')}
            </KText>
            <KText style={styles.backupBadge}>
              {tIn(activeLocale, 'phase6.backup.offlineBadge')}
            </KText>

            <View style={styles.backupBtnRow}>
              <Pressable
                onPress={handleExport}
                style={({ pressed }) => [styles.backupPrimaryBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={tIn(activeLocale, 'phase6.backup.exportBtnA11y')}
                testID="phase6-backup-export-btn"
              >
                <KText style={styles.backupPrimaryText}>
                  {tIn(activeLocale, 'phase6.backup.exportBtn')}
                </KText>
              </Pressable>

              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', sensoryOpts);
                  setRestoreOpen((prev) => !prev);
                  setErrorCode(null);
                  setPreviewResult(null);
                }}
                style={({ pressed }) => [styles.backupSecondaryBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={
                  restoreOpen
                    ? tIn(activeLocale, 'phase6.backup.restoreClose')
                    : tIn(activeLocale, 'phase6.backup.restoreToggle')
                }
                testID="phase6-backup-restore-toggle-btn"
              >
                <KText style={styles.backupSecondaryText}>
                  {restoreOpen
                    ? tIn(activeLocale, 'phase6.backup.restoreClose')
                    : tIn(activeLocale, 'phase6.backup.restoreToggle')}
                </KText>
              </Pressable>
            </View>

            {statusMessage && (
              <KText style={styles.statusNote} testID="phase6-backup-status">
                {statusMessage}
              </KText>
            )}

            {exportedFallbackJson && (
              <TextInput
                value={exportedFallbackJson}
                editable={false}
                multiline
                selectTextOnFocus
                accessibilityLabel={tIn(activeLocale, 'phase6.backup.exportBtnA11y')}
                style={styles.restoreInput}
                testID="phase6-backup-export-fallback"
              />
            )}

            {errorCode && (
              <KText style={styles.errorNote} testID="phase6-backup-error">
                {getHanjiBackupErrorMessage(errorCode, activeLocale)}
              </KText>
            )}

            {crisisBlocked && (
              <View style={styles.k3Box} testID="phase6-backup-k3-notice">
                <KText style={styles.k3Title} serif="title">
                  {tIn(activeLocale, 'phase2.k3.title')}
                </KText>
                <KText style={styles.k3Body}>{tIn(activeLocale, 'phase2.k3.body')}</KText>
                <View style={styles.k3Actions}>
                  <Pressable
                    onPress={() => {
                      void Linking.openURL(`tel:${HOTLINE_109}`).catch(() => undefined);
                    }}
                    style={styles.k3Btn}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'phase2.k3.call109', { num: HOTLINE_109 })}
                    testID="phase6-backup-k3-109"
                  >
                    <KText style={styles.k3BtnText}>
                      {tIn(activeLocale, 'phase2.k3.call109', { num: HOTLINE_109 })}
                    </KText>
                  </Pressable>
                  <Pressable
                    onPress={() => {
                      void Linking.openURL(`tel:${HOTLINE_1577}`).catch(() => undefined);
                    }}
                    style={styles.k3Btn}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'phase2.k3.call1577', {
                      num: HOTLINE_1577,
                    })}
                    testID="phase6-backup-k3-1577"
                  >
                    <KText style={styles.k3BtnText}>
                      {tIn(activeLocale, 'phase2.k3.call1577', { num: HOTLINE_1577 })}
                    </KText>
                  </Pressable>
                </View>
              </View>
            )}

            {restoreOpen && (
              <View style={styles.restorePanel} testID="phase6-backup-restore-panel">
                <View style={styles.modeRow}>
                  <Pressable
                    onPress={() => setRestoreMode('merge')}
                    style={[styles.modeChip, restoreMode === 'merge' && styles.modeChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: restoreMode === 'merge' }}
                    accessibilityLabel={tIn(activeLocale, 'phase6.backup.modeMerge')}
                    testID="phase6-backup-mode-merge"
                  >
                    <KText
                      style={[
                        styles.modeChipText,
                        restoreMode === 'merge' && styles.modeChipTextActive,
                      ]}
                    >
                      {tIn(activeLocale, 'phase6.backup.modeMerge')}
                    </KText>
                  </Pressable>

                  <Pressable
                    onPress={() => setRestoreMode('replace')}
                    style={[styles.modeChip, restoreMode === 'replace' && styles.modeChipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: restoreMode === 'replace' }}
                    accessibilityLabel={tIn(activeLocale, 'phase6.backup.modeReplace')}
                    testID="phase6-backup-mode-replace"
                  >
                    <KText
                      style={[
                        styles.modeChipText,
                        restoreMode === 'replace' && styles.modeChipTextActive,
                      ]}
                    >
                      {tIn(activeLocale, 'phase6.backup.modeReplace')}
                    </KText>
                  </Pressable>
                </View>

                <TextInput
                  value={restoreInput}
                  onChangeText={(txt) => {
                    setRestoreInput(txt);
                    setPreviewResult(null);
                    setErrorCode(null);
                  }}
                  multiline
                  placeholder={tIn(activeLocale, 'phase6.backup.inputPlaceholder')}
                  placeholderTextColor={midsTheme.colors.ink.muted.hex}
                  accessibilityLabel={tIn(activeLocale, 'phase6.backup.inputA11y')}
                  style={styles.restoreInput}
                  testID="phase6-backup-input"
                />

                {previewResult?.ok && (
                  <KText style={styles.previewNote} testID="phase6-backup-preview">
                    {tIn(activeLocale, 'phase6.backup.previewValid', {
                      nights: previewResult.summary.nightCount,
                      postcards: previewResult.summary.postcardCount,
                      seals: previewResult.summary.sealCount,
                    })}
                  </KText>
                )}

                <View style={styles.backupBtnRow}>
                  <Pressable
                    onPress={handleValidateBackup}
                    style={styles.backupSecondaryBtn}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'phase6.backup.validateBtn')}
                    testID="phase6-backup-validate-btn"
                  >
                    <KText style={styles.backupSecondaryText}>
                      {tIn(activeLocale, 'phase6.backup.validateBtn')}
                    </KText>
                  </Pressable>

                  {previewResult?.ok && onRestoreBackup && (
                    <Pressable
                      onPress={handleConfirmRestore}
                      style={styles.backupPrimaryBtn}
                      accessibilityRole="button"
                      accessibilityLabel={tIn(activeLocale, 'phase6.backup.confirmBtn')}
                      testID="phase6-backup-confirm-btn"
                    >
                      <KText style={styles.backupPrimaryText}>
                        {tIn(activeLocale, 'phase6.backup.confirmBtn')}
                      </KText>
                    </Pressable>
                  )}
                </View>
              </View>
            )}
          </View>
        </View>
        )}
      </ScrollView>
      </HanjiPageUnfoldStage>
      </View>
    </View>
  );
}

function buildArchiveStyles(mode: MidsThemeMode) {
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
      gap: MIDS_SPACING.xs,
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
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderRightColor: c.border.rule.hex,
    },
    postcardBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderLeftColor: c.border.rule.hex,
    },
    replayInlineBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderLeftColor: c.border.rule.hex,
      alignSelf: 'center',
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
    headerSummary: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    filterScroll: {
      flexGrow: 0,
    },
    filterRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xxs,
      gap: MIDS_SPACING.xs,
    },
    filterChip: {
      minWidth: 52,
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 14,
      borderRadius: MIDS_RADIUS.pill,
    },
    filterChipActive: {
      backgroundColor: c.surface.hanjiCard.hex,
      borderWidth: 1,
      borderColor: c.border.strong.hex,
      elevation: 0,
    },
    filterChipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    filterChipTextActive: {
      color: c.ink.primary.hex,
      fontWeight: '700',
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: MIDS_SPACING.lg,
      paddingTop: MIDS_SPACING.xs,
      gap: MIDS_SPACING.sm,
    },
    todaySeasonMat: {
      borderRadius: MIDS_RADIUS.card,
      backgroundColor: c.surface.hanjiCard.hex,
      paddingHorizontal: MIDS_SPACING.lg,
      paddingVertical: MIDS_SPACING.md,
      gap: MIDS_SPACING.xs,
    },
    todaySeasonQuote: {
      fontFamily: SERIF,
      fontSize: 17,
      lineHeight: 26,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(17),
    },
    todaySeasonMeta: {
      fontFamily: SANS,
      fontSize: 12,
      color: c.ink.muted.hex,
    },
    emptyShelf: {
      paddingVertical: 24,
      paddingHorizontal: MIDS_SPACING.md,
      borderRadius: MIDS_RADIUS.card,
      backgroundColor: c.surface.hanjiCard.hex,
      gap: MIDS_SPACING.sm,
    },
    emptyActionBtn: {
      alignSelf: 'flex-start',
      minWidth: MIDS_SPACING.touchMin + 4,
      minHeight: MIDS_SPACING.touchMin + 4,
      paddingHorizontal: MIDS_SPACING.md,
      borderRadius: MIDS_RADIUS.pill,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: c.surface.inkwell.hex,
    },
    emptyActionText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.accent.vermilion.hex,
    },
    emptyTitle: {
      fontFamily: SERIF,
      fontSize: 15,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    emptyBody: {
      fontFamily: SANS,
      fontSize: 13,
      lineHeight: 20,
      color: c.ink.secondary.hex,
    },
    timelineList: {
      gap: 0,
    },
    timelineMat: {
      flexDirection: 'column',
      backgroundColor: 'transparent',
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: c.border.hairline.hex,
      paddingVertical: MIDS_SPACING.sm + 2,
      gap: MIDS_SPACING.xxs,
    },
    itemContentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.sm,
    },
    quietUtilRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: MIDS_SPACING.md,
      paddingTop: MIDS_SPACING.sm,
    },
    quietUtilBtn: {
      minHeight: MIDS_SPACING.touchMin,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: MIDS_SPACING.xs,
    },
    quietUtilText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.muted.hex,
    },
    itemBodyCol: {
      flex: 1,
      minWidth: 0,
      gap: MIDS_SPACING.xxs,
    },
    itemMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: MIDS_SPACING.xs,
    },
    itemCatTag: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: c.accent.pine.hex,
    },
    itemDate: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    itemTitle: {
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    itemBody: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.secondary.hex,
    },
    itemSealBadge: {
      width: 36,
      height: 36,
      alignSelf: 'center',
      borderRadius: MIDS_RADIUS.sealInner,
      backgroundColor: c.accent.vermilion.hex,
      alignItems: 'center',
      justifyContent: 'center',
    },
    itemSealGlyph: {
      fontFamily: SERIF,
      fontSize: 12,
      color: c.ink.onAccent.hex,
    },
    loadMoreBtn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.rule.hex,
      backgroundColor: c.surface.ribbon.hex,
    },
    loadMoreText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    backupOuter: {
      marginTop: 6,
      backgroundColor: c.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.rule.hex,
      paddingVertical: MIDS_SPACING.hair,
    },
    backupInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: c.border.hairline.hex,
      paddingHorizontal: MIDS_SPACING.sm,
      paddingVertical: MIDS_SPACING.sm,
      gap: MIDS_SPACING.xs,
    },
    backupTitle: {
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    backupBadge: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.secondary.hex,
    },
    backupBtnRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: MIDS_SPACING.xs,
    },
    backupPrimaryBtn: {
      flex: 1,
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      backgroundColor: c.accent.vermilion.hex,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
    },
    backupPrimaryText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
    backupSecondaryBtn: {
      flex: 1,
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.border.default.hex,
      backgroundColor: c.surface.paper.hex,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: MIDS_SPACING.sm,
    },
    backupSecondaryText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.primary.hex,
    },
    statusNote: {
      fontFamily: SANS,
      fontSize: 12,
      color: c.state.success.hex,
      fontWeight: '600',
    },
    errorNote: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.state.error.hex,
      fontWeight: '600',
    },
    k3Box: {
      padding: MIDS_SPACING.sm,
      backgroundColor: c.surface.paper.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: c.state.crisis109.hex,
      gap: MIDS_SPACING.xs,
    },
    k3Title: {
      fontFamily: SERIF,
      fontSize: 14,
      color: c.ink.primary.hex,
    },
    k3Body: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: c.ink.primary.hex,
    },
    k3Actions: {
      gap: 6,
    },
    k3Btn: {
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      backgroundColor: c.state.crisis109.hex,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: 10,
    },
    k3BtnText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: c.ink.onAccent.hex,
    },
    restorePanel: {
      marginTop: MIDS_SPACING.xxs,
      gap: MIDS_SPACING.xs,
    },
    modeRow: {
      flexDirection: 'row',
      gap: MIDS_SPACING.xs,
    },
    modeChip: {
      flex: 1,
      minWidth: MIDS_SPACING.touchMin,
      minHeight: MIDS_SPACING.touchMin,
      alignItems: 'center',
      justifyContent: 'center',
      borderBottomWidth: 1,
      borderBottomColor: c.border.hairline.hex,
      paddingHorizontal: MIDS_SPACING.xs,
    },
    modeChipActive: {
      borderBottomColor: c.accent.vermilion.hex,
    },
    modeChipText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.ink.secondary.hex,
    },
    modeChipTextActive: {
      color: c.ink.primary.hex,
      fontWeight: '700',
    },
    restoreInput: {
      minHeight: 84,
      maxHeight: 160,
      padding: 10,
      backgroundColor: c.surface.paper.hex,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: 1,
      borderColor: c.border.default.hex,
      fontFamily: SANS,
      fontSize: 12,
      color: c.ink.primary.hex,
      textAlignVertical: 'top',
    },
    previewNote: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: c.accent.pine.hex,
    },
  });
}

const ARCHIVE_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof buildArchiveStyles>>
> = {
  light: buildArchiveStyles('light'),
  dark: buildArchiveStyles('dark'),
};
