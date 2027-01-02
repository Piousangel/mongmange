// Phase 1 4분기 장식·역할 성장 도감 & 뭉실단 4친구 친밀도 한지 화면.
// - QA-3 불변식: 체형 변화 0%(bodyScaleDelta === 0), 오직 장식·역할·보자기 매듭만 분기한다.
// - 비-폼 한지 장부 형식: 네모 카드 스택 0건, 선형 진척 바 0건, 검은 풀폭 CTA 0건.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_DURATIONS,
  MIDS_PLUSH_FOUR_STAGE_IMPULSE,
  MIDS_RADIUS,
  getMidsCharTint,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  toMidsAnimatedSpringConfig,
  type MidsThemeBundle,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, t, tIn, type Locale } from '../../i18n';
import {
  GROWTH_BRANCH_LIST,
  MUNGSIL_CAST,
  MUNGSIL_VISITORS,
  resolveAtticGrowthProgress,
  type AtticStageNumber,
  type FriendVisitLedger,
  type GrowthBranchId,
  type MungsilVisitorId,
  type OutingArchive,
  type ResolvedGrowthState,
} from '../../raising';
import {
  resolvePhaseBFriendPortraitSource,
  type PhaseBFriendPortraitId,
} from '../../ui/motion/dioramaR4Assets';
import { useSafeWindowDimensions } from '../../ui/rnRuntimeSafe';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { TraditionalKnotEmblem } from '../../ui/v4/TraditionalKnotEmblem';
import { getHanjiDepthStyles } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import {
  localizeBranchDecorations,
  localizeCastName,
  localizeGrowthTitle,
  localizeRefreshmentName,
  localizeVisitorRole,
  localizeVisitorSignatureLine,
} from './phase1LocaleText';

function resolveGrowthBranchHex(branchId: GrowthBranchId, theme: MidsThemeBundle): string {
  switch (branchId) {
    case 'amber_teahouse':
      return theme.stones.ochre.hex;
    case 'celadon_wanderer':
      return theme.stones.celadon.hex;
    case 'plum_poet':
      return theme.colors.accent.vermilion.hex;
    case 'indigo_stargazer':
      return theme.stones.indigo.hex;
  }
}

function resolveVisitorPigmentHex(friendId: MungsilVisitorId, theme: MidsThemeBundle): string {
  switch (friendId) {
    case 'poksom':
      return theme.stones.ochre.hex;
    case 'jolgu':
      return theme.colors.accent.ember.hex;
    case 'ppogwin':
      return theme.stones.indigo.hex;
    case 'dotolryeong':
      return theme.stones.celadon.hex;
  }
}

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

const FRIEND_GLYPH_KEY: Readonly<
  Record<
    MungsilVisitorId,
    | 'phase1.growth.friendGlyph.poksom'
    | 'phase1.growth.friendGlyph.jolgu'
    | 'phase1.growth.friendGlyph.ppogwin'
    | 'phase1.growth.friendGlyph.dotolryeong'
  >
> = {
  poksom: 'phase1.growth.friendGlyph.poksom',
  jolgu: 'phase1.growth.friendGlyph.jolgu',
  ppogwin: 'phase1.growth.friendGlyph.ppogwin',
  dotolryeong: 'phase1.growth.friendGlyph.dotolryeong',
};

const FRIEND_ESSAY_KEY: Readonly<
  Record<
    MungsilVisitorId,
    | 'phase1.growth.friendEssay.poksom'
    | 'phase1.growth.friendEssay.jolgu'
    | 'phase1.growth.friendEssay.ppogwin'
    | 'phase1.growth.friendEssay.dotolryeong'
  >
> = {
  poksom: 'phase1.growth.friendEssay.poksom',
  jolgu: 'phase1.growth.friendEssay.jolgu',
  ppogwin: 'phase1.growth.friendEssay.ppogwin',
  dotolryeong: 'phase1.growth.friendEssay.dotolryeong',
};

export interface GrowthBranchesViewProps {
  readonly embedded?: boolean;
  readonly growth: ResolvedGrowthState;
  readonly friendVisits: FriendVisitLedger;
  readonly outingArchive: OutingArchive;
  readonly unlockedSealCount?: number;
  readonly atticStageOverride?: AtticStageNumber;
  readonly selectedDetailCastId?: PhaseBFriendPortraitId | null;
  readonly onSelectDetailCastId?: (castId: PhaseBFriendPortraitId | null) => void;
  readonly initialGreetedFriendId?: MungsilVisitorId | null;
  readonly quiet?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly locale?: Locale;
  readonly onSwitchSeasonalBranch: (branchId: GrowthBranchId) => void;
  readonly onGreetVisitor: (friendId: MungsilVisitorId) => void;
  readonly onBackToMaru: () => void;
}

const STAGE_KEY = {
  stage_1_dew: 'phase1.maru.stage1',
  stage_2_branch: 'phase1.maru.stage2',
  stage_3_master: 'phase1.maru.stage3',
} as const;

const BRANCH_SHORT_KEY: Readonly<
  Record<
    GrowthBranchId,
    | 'phase1.growth.branchShort.amber_teahouse'
    | 'phase1.growth.branchShort.celadon_wanderer'
    | 'phase1.growth.branchShort.plum_poet'
    | 'phase1.growth.branchShort.indigo_stargazer'
  >
> = {
  amber_teahouse: 'phase1.growth.branchShort.amber_teahouse',
  celadon_wanderer: 'phase1.growth.branchShort.celadon_wanderer',
  plum_poet: 'phase1.growth.branchShort.plum_poet',
  indigo_stargazer: 'phase1.growth.branchShort.indigo_stargazer',
};

const INTIMACY_DOTS = [0, 1, 2, 3, 4] as const;
const GALLERY_CAST_IDS: readonly PhaseBFriendPortraitId[] = [
  'mongmang',
  'poksom',
  'jolgu',
  'ppogwin',
  'dotolryeong',
];

export function GrowthBranchesView({
  embedded = false,
  growth,
  friendVisits,
  outingArchive,
  unlockedSealCount = 0,
  atticStageOverride,
  selectedDetailCastId: controlledDetailCastId,
  onSelectDetailCastId,
  initialGreetedFriendId = null,
  quiet = false,
  reduceMotion = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  locale,
  onSwitchSeasonalBranch,
  onGreetVisitor,
  onBackToMaru,
}: GrowthBranchesViewProps) {
  const insets = useSafeAreaInsets();
  const [localDetailCastId, setLocalDetailCastId] = useState<PhaseBFriendPortraitId | null>(null);
  const selectedDetailCastId =
    controlledDetailCastId !== undefined ? controlledDetailCastId : localDetailCastId;
  const setSelectedDetailCastId = (
    next: PhaseBFriendPortraitId | null | ((prev: PhaseBFriendPortraitId | null) => PhaseBFriendPortraitId | null),
  ) => {
    const resolved = typeof next === 'function' ? next(selectedDetailCastId) : next;
    if (onSelectDetailCastId) {
      onSelectDetailCastId(resolved);
    } else {
      setLocalDetailCastId(resolved);
    }
  };
  const [greetedEcho, setGreetedEcho] = useState<{
    readonly friendId: MungsilVisitorId;
    readonly count: number;
  } | null>(() =>
    initialGreetedFriendId ? { friendId: initialGreetedFriendId, count: 0 } : null,
  );
  const echoOpacity = useRef<Animated.Value | null>(makeAnimVal(1));
  const echoLift = useRef<Animated.Value | null>(makeAnimVal(0));
  const echoScale = useRef<Animated.Value | null>(makeAnimVal(1));
  const activeEchoAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const oVal = echoOpacity.current;
    const lVal = echoLift.current;
    const sVal = echoScale.current;
    activeEchoAnimRef.current?.stop();
    activeEchoAnimRef.current = null;

    if (!greetedEcho || quiet || !oVal || !lVal || !sVal) {
      oVal?.setValue(1);
      lVal?.setValue(0);
      sVal?.setValue(1);
      return () => undefined;
    }

    if (reduceMotion || typeof Animated?.parallel !== 'function') {
      lVal.setValue(0);
      sVal.setValue(1);
      if (typeof Animated?.timing === 'function') {
        oVal.setValue(0.72);
        const fade = Animated.timing(oVal, {
          toValue: 1,
          duration: MIDS_DURATIONS.reducedFade,
          easing: resolveMidsEasingFn('hanjiOut', Easing),
          useNativeDriver: true,
        });
        activeEchoAnimRef.current = fade;
        fade.start();
        return () => {
          fade.stop();
          if (activeEchoAnimRef.current === fade) activeEchoAnimRef.current = null;
        };
      }
      oVal.setValue(1);
      return () => undefined;
    }

    oVal.setValue(0.62);
    lVal.setValue(0);
    sVal.setValue(1);
    const easeOut = resolveMidsEasingFn('hanjiOut', Easing);
    const anim = Animated.parallel([
      Animated.timing(oVal, {
        toValue: 1,
        duration: MIDS_DURATIONS.impactScroll,
        easing: easeOut,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.timing(lVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].translateY,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(lVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].translateY,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.spring(lVal, toMidsAnimatedSpringConfig('scrollUnfold', 0)),
      ]),
      Animated.sequence([
        Animated.timing(sVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].scaleX,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[0].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(sVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].scaleX,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[1].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
        Animated.timing(sVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[2].scaleX,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[2].durationMs,
          easing: resolveMidsEasingFn('sealPress', Easing),
          useNativeDriver: true,
        }),
        Animated.timing(sVal, {
          toValue: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[3].scaleX,
          duration: MIDS_PLUSH_FOUR_STAGE_IMPULSE.stages[3].durationMs,
          easing: easeOut,
          useNativeDriver: true,
        }),
      ]),
    ]);
    activeEchoAnimRef.current = anim;
    anim.start();
    return () => {
      anim.stop();
      if (activeEchoAnimRef.current === anim) activeEchoAnimRef.current = null;
    };
  }, [greetedEcho, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const echoAnimStyle =
    echoOpacity.current && echoLift.current && echoScale.current
      ? reduceMotion
        ? { opacity: echoOpacity.current }
        : {
            opacity: echoOpacity.current,
            transform: [
              { translateY: echoLift.current },
              { scale: echoScale.current },
            ],
          }
      : undefined;
  const activeLocale = locale ?? getLocale();
  const dims = useSafeWindowDimensions();
  const isLargeFont = dims.fontScale >= 1.5;
  const midsTheme = getMidsTheme(themeMode);
  const styles = GROWTH_STYLES_BY_THEME[midsTheme.mode];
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

  const computedAtticProgress = resolveAtticGrowthProgress({
    cumulativeDays: growth.cumulativeDays,
    unlockedSealCount,
  });
  const atticProgress =
    atticStageOverride !== undefined
      ? {
          ...computedAtticProgress,
          stage: atticStageOverride,
          progressRatio: atticStageOverride === 3 ? 1 : computedAtticProgress.progressRatio,
        }
      : computedAtticProgress;
  const stageLabel = t(
    atticProgress.stage === 3
      ? 'phase1.maru.stage3'
      : atticProgress.stage === 2
        ? 'phase1.maru.stage2'
        : STAGE_KEY[growth.stage],
  );
  const displayDays = Math.max(1, growth.cumulativeDays);
  const roleTitle = localizeGrowthTitle(growth, activeLocale);
  const stageNextLabel =
    atticProgress.stage === 1
      ? tIn(activeLocale, 'v42.seosil.stageNextStage2', {
          days: atticProgress.remainingDaysToNext,
          seals: atticProgress.remainingSealsToStage2,
        })
      : atticProgress.stage === 2
        ? tIn(activeLocale, 'v42.seosil.stageNextStage3', {
            days: atticProgress.remainingDaysToNext,
          })
        : tIn(activeLocale, 'v42.seosil.stageMaxReached');

  return (
    <View style={styles.root} testID="phase1-growth-view">
      {/* Standalone header (hidden when embedded in unified Seosil 4-segment drawer) */}
      {!embedded && (
        <View style={[styles.topHeaderWrap, { paddingTop: topOffset }]} testID="phase1-growth-top-hud">
          <View style={[styles.headerOuter, depthStyles.ribbonOuter]}>
            <View style={[styles.headerInner, depthStyles.innerHighlight]}>
              <Pressable
                onPress={() => {
                  phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                  onBackToMaru();
                }}
                style={({ pressed }) => [styles.backBtn, pressedStyle(pressed)]}
                accessibilityRole="button"
                accessibilityLabel={t('phase1.common.backMaru')}
                testID="phase1-growth-back-btn"
              >
                <KText style={styles.backText}>{t('phase1.common.backMaru')}</KText>
              </Pressable>

              <View style={styles.headerTitleCol}>
                <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                  {t('phase1.growth.title')}
                </KText>
                <KText style={styles.headerSub} numberOfLines={1}>
                  {`${t('phase1.maru.dayMeta', { stage: stageLabel, days: displayDays })} · ${roleTitle}`}
                </KText>
              </View>
            </View>
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: embedded ? bottomOffset + 56 : bottomOffset },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* v4.2 Attic Stage Progress Card (replaces duplicate large Mongmangi portrait) + 5-friend interactive strip */}
        <View style={styles.friezeFrame} testID="phase1-growth-master-frieze">
          <View style={styles.stageProgressCard} testID="v42-attic-stage-progress">
            <KText
              style={styles.stageProgressTitle}
              serif="title"
              numberOfLines={isLargeFont ? 2 : 1}
              maxFontSizeMultiplier={1.45}
              testID="v42-stage-progress-title"
            >
              {tIn(activeLocale, 'v42.seosil.stageProgressTitle', {
                stage: atticProgress.stage,
                role: roleTitle,
              })}
            </KText>
            <View style={styles.stageBarTrack}>
              <View
                style={[
                  styles.stageBarFill,
                  { width: `${Math.max(12, Math.round(atticProgress.progressRatio * 100))}%` },
                ]}
              />
            </View>
            <KText
              style={styles.stageProgressSub}
              numberOfLines={isLargeFont ? 2 : 1}
              maxFontSizeMultiplier={1.45}
            >
              {stageNextLabel}
            </KText>
          </View>

          <View style={styles.galleryStrip} testID="v41-friends-3d-gallery">
            {GALLERY_CAST_IDS.map((castId) => {
              const selected = selectedDetailCastId === castId;
              return (
                <Pressable
                  key={castId}
                  onPress={() => {
                    phase2Sensory.triggerSensory('gentle_touch', {
                      quiet,
                      audioEnabled,
                      hapticsEnabled: effectiveHaptics,
                    });
                    setSelectedDetailCastId((prev) => (prev === castId ? null : castId));
                  }}
                  style={styles.galleryCell}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  accessibilityLabel={localizeCastName(castId, activeLocale)}
                  testID={`v41-gallery-portrait-${castId}`}
                >
                  <View
                    style={[
                      styles.galleryThumbWrap,
                      selected && styles.galleryThumbWrapSelected,
                    ]}
                    testID={castId === 'mongmang' ? 'v41-friend-portrait-mongmang' : undefined}
                  >
                    <Image
                      source={resolvePhaseBFriendPortraitSource(castId)}
                      style={styles.portraitImg}
                      resizeMode="cover"
                      accessibilityIgnoresInvertColors
                    />
                  </View>
                  <KText
                    style={styles.galleryName}
                    numberOfLines={1}
                    maxFontSizeMultiplier={1.35}
                  >
                    {localizeCastName(castId, activeLocale)}
                  </KText>
                </Pressable>
              );
            })}
          </View>

          {!quiet && selectedDetailCastId && (() => {
            const spec = MUNGSIL_CAST[selectedDetailCastId];
            const detailName = localizeCastName(selectedDetailCastId, activeLocale);
            const detailFav = localizeRefreshmentName(spec.favoriteRefreshment, activeLocale);
            const detailQuote =
              selectedDetailCastId === 'mongmang'
                ? spec.signatureLines[0]!
                : localizeVisitorSignatureLine(selectedDetailCastId, 0, activeLocale);
            const detailIntimacy =
              selectedDetailCastId === 'mongmang'
                ? Math.min(5, Math.max(1, atticProgress.stage + 1))
                : (friendVisits.intimacyByFriend[selectedDetailCastId] ?? 0);
            return (
              <View style={styles.friendDetailSheet} testID="v42-friend-detail-sheet">
                <View style={styles.friendDetailHeader}>
                  <KText style={styles.friendName} serif="title">
                    {detailName}
                  </KText>
                  <Pressable
                    onPress={() => setSelectedDetailCastId(null)}
                    accessibilityRole="button"
                    accessibilityLabel={tIn(activeLocale, 'v42.seosil.friendDetailClose')}
                    testID="v42-friend-detail-close"
                  >
                    <KText style={styles.stageHintText}>
                      {tIn(activeLocale, 'v42.seosil.friendDetailClose')}
                    </KText>
                  </Pressable>
                </View>
                <KText style={styles.friendEchoText} serif="title">
                  {detailQuote}
                </KText>
                <KText style={styles.branchDecos}>
                  {tIn(activeLocale, 'v42.seosil.friendDetailFavorite', { treat: detailFav })}
                </KText>
                <View style={styles.intimacyDotRow}>
                  {INTIMACY_DOTS.map((d) => (
                    <View
                      key={d}
                      style={[
                        styles.intimacyDot,
                        d < Math.min(5, detailIntimacy)
                          ? styles.intimacyDotFilled
                          : styles.intimacyDotEmpty,
                      ]}
                    />
                  ))}
                </View>
              </View>
            );
          })()}

          <KText
            style={styles.invariantLine}
            numberOfLines={isLargeFont ? 2 : 1}
            testID="phase1-body-invariant-note"
          >
            {quiet ? t('phase1.maru.quietLine') : t('phase1.growth.bodyInvariant')}
          </KText>
        </View>

        {/* Upcoming 4 ornament knots (M3-06: quiet 2x2 borderless labels + 6pt dots, 0 fake boxed buttons) */}
        <View style={styles.sectionBlock} testID="phase1-growth-branches-list">
          <View style={styles.sectionHeadRow}>
            <KText style={styles.sectionHeading} serif="title">
              {t('phase1.growth.branchesHeading')}
            </KText>
            {growth.allowPenaltyFreeSeasonSwitch && (
              <KText style={styles.switchHint}>{t('phase1.growth.switchNote')}</KText>
            )}
          </View>

          <View style={styles.branchGrid}>
            {GROWTH_BRANCH_LIST.map((branch) => {
              const isActive = growth.branch === branch.id;
              const pigmentHex = resolveGrowthBranchHex(branch.id, midsTheme);
              const decos = localizeBranchDecorations(branch.id, growth.stage, activeLocale);

              return (
                <View
                  key={branch.id}
                  style={[styles.branchGridCell, isLargeFont && styles.branchGridCellStacked]}
                  testID={`phase1-branch-${branch.id}`}
                >
                  <View style={styles.branchDotTitleRow}>
                    <View
                      style={styles.knotMiniThumbWrap}
                      testID={`v42-knot-thumb-${branch.id}`}
                    >
                      <TraditionalKnotEmblem
                        branchId={branch.id}
                        themeMode={midsTheme.mode}
                        size={30}
                      />
                    </View>
                    <View style={[styles.pigmentDot, { backgroundColor: pigmentHex }]} />
                    <KText
                      style={styles.branchName}
                      serif="title"
                      numberOfLines={isLargeFont ? 2 : 1}
                      maxFontSizeMultiplier={1.4}
                    >
                      {t(BRANCH_SHORT_KEY[branch.id])}
                    </KText>
                  </View>
                  <KText style={styles.branchDecos} numberOfLines={2}>
                    {decos.join(' · ')}
                  </KText>
                  {isActive ? (
                    <KText style={styles.currentSealInline} testID={`phase1-branch-active-${branch.id}`}>
                      {t('phase1.growth.currentTag')}
                    </KText>
                  ) : growth.allowPenaltyFreeSeasonSwitch && !quiet ? (
                    <Pressable
                      onPress={() => {
                        phase2Sensory.triggerSensory('seal_stamp', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                        onSwitchSeasonalBranch(branch.id);
                      }}
                      style={({ pressed }) => [styles.switchBtn, pressedStyle(pressed)]}
                      accessibilityRole="button"
                      accessibilityLabel={t('phase1.a11y.switchBranch', {
                        branch: t(BRANCH_SHORT_KEY[branch.id]),
                        action: t('phase1.growth.switchBtn'),
                      })}
                      testID={`phase1-branch-switch-${branch.id}`}
                    >
                      <KText style={styles.switchBtnText}>{t('phase1.growth.switchBtn')}</KText>
                    </Pressable>
                  ) : atticProgress.stage >= 2 ? (
                    <KText
                      style={styles.stageHintText}
                      numberOfLines={isLargeFont ? 2 : 1}
                      testID={`phase1-branch-unlocked-hint-${branch.id}`}
                    >
                      {tIn(activeLocale, 'v42.seosil.knotUnlockedTag')}
                    </KText>
                  ) : (
                    <KText
                      style={styles.stageHintText}
                      numberOfLines={isLargeFont ? 2 : 1}
                      testID={`phase1-branch-stage-hint-${branch.id}`}
                    >
                      {tIn(activeLocale, 'phase1.growth.stage2UnlockHint')}
                    </KText>
                  )}
                </View>
              );
            })}
          </View>
        </View>

        {/* 뭉실단 4친구 친밀도 한지 띠 (선형 진척 바 0건 · quiet 시 인사 버튼 비노출) */}
        <View style={styles.sectionBlock} testID="phase1-friends-affinity-list">
          <KText style={styles.sectionHeading} serif="title">
            {t('phase1.growth.friendsHeading')}
          </KText>

          {!quiet && greetedEcho && (() => {
            const echoPigment = resolveVisitorPigmentHex(greetedEcho.friendId, midsTheme);
            const echoFriendName = localizeCastName(greetedEcho.friendId, activeLocale);
            const echoFriendRole = localizeVisitorRole(greetedEcho.friendId, activeLocale);
            const echoGlyph = tIn(activeLocale, FRIEND_GLYPH_KEY[greetedEcho.friendId]);
            const echoQuote = localizeVisitorSignatureLine(
              greetedEcho.friendId,
              greetedEcho.count,
              activeLocale,
            );
            const echoEssay = tIn(activeLocale, FRIEND_ESSAY_KEY[greetedEcho.friendId]);
            const echoTintHex = getMidsCharTint(greetedEcho.friendId, midsTheme.mode).hex;
            return (
              <AnimView
                style={[styles.friendEchoRibbon, { backgroundColor: echoTintHex }, echoAnimStyle]}
                testID="phase1-growth-friend-echo"
              >
                <View
                  style={[styles.friendEchoSeal, { borderColor: echoPigment }]}
                  testID={`phase1-growth-friend-seal-${greetedEcho.friendId}`}
                >
                  <KText
                    style={[styles.friendEchoSealGlyph, { color: echoPigment }]}
                    serif="title"
                    numberOfLines={1}
                  >
                    {echoGlyph}
                  </KText>
                </View>
                <View style={styles.friendEchoBody}>
                  <KText style={styles.friendEchoMeta} numberOfLines={1}>
                    {tIn(activeLocale, 'phase1.growth.friendEcho', {
                      name: echoFriendName,
                      line: echoFriendRole,
                    })}
                  </KText>
                  <KText style={styles.friendEchoText} serif="title" numberOfLines={1}>
                    {echoQuote}
                  </KText>
                  <KText
                    style={styles.friendEchoEssay}
                    numberOfLines={3}
                    testID="phase1-growth-friend-essay"
                  >
                    {echoEssay}
                  </KText>
                </View>
              </AnimView>
            );
          })()}

          {MUNGSIL_VISITORS.map((friend, idx) => {
            const vid = friend.id as MungsilVisitorId;
            const friendName = localizeCastName(vid, activeLocale);
            const friendRole = localizeVisitorRole(vid, activeLocale);
            const isGreeted = !quiet && greetedEcho?.friendId === vid;
            const intimacy = friendVisits.intimacyByFriend[vid] ?? 0;
            const meetCount = outingArchive.companionMeetCounts[vid] ?? 0;
            const giftPrefix = vid === 'dotolryeong' ? 'gift_dotol_' : `gift_${vid}_`;
            const giftCount = friendVisits.collectedGiftIds.filter((gid) =>
              gid.startsWith(giftPrefix),
            ).length;
            const friendTintHex = getMidsCharTint(vid, midsTheme.mode).hex;
            return (
              <View
                key={friend.id}
                style={[
                  styles.friendRow,
                  idx > 0 && styles.ledgerDivider,
                  isGreeted && [styles.friendRowActive, { backgroundColor: friendTintHex }],
                ]}
                testID={`phase1-friend-row-${friend.id}`}
              >
                <View style={styles.friendPortraitWrap} testID={`v41-friend-portrait-${vid}`}>
                  <Image
                    source={resolvePhaseBFriendPortraitSource(vid)}
                    style={styles.portraitImg}
                    resizeMode="cover"
                    accessibilityIgnoresInvertColors
                  />
                </View>
                <View style={styles.friendTextCol}>
                  <View style={styles.friendTopLine}>
                    <KText style={styles.friendName} serif="title">
                      {friendName}
                    </KText>
                    <KText style={styles.friendRole} numberOfLines={1}>
                      {friendRole}
                    </KText>
                  </View>
                  <View style={styles.friendMetaRow}>
                    <View
                      style={styles.intimacyDotRow}
                      accessible
                      accessibilityLabel={t('phase1.growth.intimacyA11y', {
                        name: friendName,
                        count: intimacy,
                      })}
                    >
                      {INTIMACY_DOTS.map((d) => (
                        <View
                          key={d}
                          style={[
                            styles.intimacyDot,
                            d < Math.min(5, intimacy)
                              ? styles.intimacyDotFilled
                              : styles.intimacyDotEmpty,
                          ]}
                        />
                      ))}
                    </View>
                    <KText style={styles.meetCountText}>
                      {t('phase1.growth.meetCount', { count: meetCount })}
                    </KText>
                    {giftCount > 0 && (
                      <KText style={styles.giftCountText}>
                        {tIn(activeLocale, 'phase1.growth.giftCount', { count: giftCount })}
                      </KText>
                    )}
                  </View>
                </View>

                {!quiet && (
                  <Pressable
                    onPress={() => {
                      phase2Sensory.triggerSensory('gentle_touch', { quiet, audioEnabled, hapticsEnabled: effectiveHaptics });
                      setGreetedEcho((prev) => ({
                        friendId: vid,
                        count: prev && prev.friendId === vid ? prev.count + 1 : 0,
                      }));
                      onGreetVisitor(vid);
                    }}
                    style={({ pressed }) => [styles.greetBtn, pressedStyle(pressed)]}
                    accessibilityRole="button"
                    accessibilityLabel={t('phase1.a11y.sayHello', {
                      name: friendName,
                      action: t('phase1.growth.helloBtn'),
                    })}
                    testID={`phase1-friend-greet-${friend.id}`}
                  >
                    <KText style={styles.greetBtnText}>{t('phase1.growth.helloBtn')}</KText>
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </View>
  );
}

function createGrowthStyles(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.surface.paper.hex,
    },
    topHeaderWrap: {
      paddingHorizontal: 14,
      paddingBottom: 4,
      backgroundColor: colors.surface.paper.hex,
    },
    headerOuter: {
      backgroundColor: colors.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.border.rule.hex,
      paddingVertical: 2,
    },
    headerInner: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.hairline.hex,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 4,
      paddingRight: 8,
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
    backText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.ink.primary.hex,
    },
    headerTitleCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    headerTitle: {
      fontFamily: SERIF,
      fontSize: 15,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    headerSub: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 20,
      paddingTop: 8,
      gap: 16,
    },
    friezeFrame: {
      backgroundColor: 'transparent',
      paddingTop: 4,
      paddingBottom: 6,
      alignItems: 'center',
      gap: 6,
    },
    friezeImg: {
      width: '100%',
      height: 104,
      borderRadius: MIDS_RADIUS.chip,
      overflow: 'hidden',
    },
    invariantLine: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.secondary.hex,
      letterSpacing: track.serif(13),
    },
    sectionBlock: {
      paddingVertical: 6,
      gap: 8,
    },
    sectionHeadRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'baseline',
      gap: 8,
    },
    sectionHeading: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '600',
      color: colors.ink.muted.hex,
    },
    switchHint: {
      fontFamily: SANS,
      fontSize: 11,
      color: colors.ink.secondary.hex,
    },
    branchGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    branchGridCell: {
      width: '47%',
      gap: 4,
      paddingVertical: 4,
    },
    branchGridCellStacked: {
      width: '100%',
    },
    branchDotTitleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
    },
    pigmentDot: {
      width: 6,
      height: 6,
      borderRadius: MIDS_RADIUS.pill,
    },
    stageHintText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.muted.hex,
    },
    currentSealInline: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.accent.vermilion.hex,
    },
    ledgerDivider: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border.hairline.hex,
    },
    branchName: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
      flexShrink: 1,
    },
    branchDecos: {
      fontFamily: SANS,
      fontSize: 11,
      lineHeight: 16,
      color: colors.ink.secondary.hex,
    },
    switchBtn: {
      alignSelf: 'flex-start',
      minWidth: 48,
      minHeight: 44,
      justifyContent: 'center',
      alignItems: 'flex-start',
    },
    switchBtnText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent.vermilion.hex,
    },
    friendRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingLeft: 4,
      gap: 10,
    },
    stageProgressCard: {
      width: '100%',
      borderRadius: MIDS_RADIUS.card,
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      backgroundColor: colors.surface.hanjiCard.hex,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 6,
    },
    stageProgressTitle: {
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    stageBarTrack: {
      width: '100%',
      height: 8,
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.surface.inkwell.hex,
      overflow: 'hidden',
    },
    stageBarFill: {
      height: '100%',
      borderRadius: MIDS_RADIUS.pill,
      backgroundColor: colors.accent.apricot.hex,
    },
    stageProgressSub: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    galleryThumbWrapSelected: {
      borderWidth: 2,
      borderColor: colors.accent.vermilion.hex,
    },
    friendDetailSheet: {
      width: '100%',
      borderRadius: MIDS_RADIUS.card,
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      backgroundColor: colors.surface.hanjiCard.hex,
      paddingHorizontal: 14,
      paddingVertical: 12,
      gap: 6,
    },
    friendDetailHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    knotMiniThumbWrap: {
      width: 30,
      height: 30,
      borderRadius: MIDS_RADIUS.seal,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'visible',
      flexShrink: 0,
    },
    friendPortraitWrap: {
      width: 52,
      height: 52,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      borderWidth: 1,
      borderColor: colors.border.rim.hex,
      overflow: 'hidden',
      elevation: 0,
      flexShrink: 0,
    },
    galleryStrip: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 6,
      paddingTop: 4,
    },
    galleryCell: {
      flex: 1,
      minWidth: 0,
      alignItems: 'center',
      gap: 5,
    },
    galleryThumbWrap: {
      width: '100%',
      aspectRatio: 1,
      borderRadius: MIDS_RADIUS.squircle,
      borderCurve: 'continuous',
      borderWidth: 0.5,
      borderColor: colors.border.rim.hex,
      overflow: 'hidden',
      elevation: 0,
    },
    galleryName: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.primary.hex,
      textAlign: 'center',
    },
    portraitImg: {
      width: '100%',
      height: '100%',
    },
    friendRowActive: {
      backgroundColor: colors.surface.hanjiCard.hex,
      borderRadius: MIDS_RADIUS.chip,
    },
    friendTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 2,
    },
    friendTopLine: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: 7,
    },
    friendName: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    friendRole: {
      fontFamily: SANS,
      fontSize: 11,
      color: colors.ink.secondary.hex,
      flexShrink: 1,
    },
    friendMetaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
    },
    intimacyDotRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
    },
    intimacyDot: {
      width: 7,
      height: 7,
      borderRadius: 1,
      borderWidth: 1.2,
      transform: [{ rotate: '45deg' }],
    },
    intimacyDotFilled: {
      backgroundColor: colors.accent.vermilion.hex,
      borderColor: colors.accent.vermilion.hex,
    },
    intimacyDotEmpty: {
      backgroundColor: 'transparent',
      borderColor: colors.border.default.hex,
    },
    friendEchoRibbon: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surface.hanjiCard.hex,
      borderRadius: MIDS_RADIUS.card,
      paddingVertical: 16,
      paddingHorizontal: 16,
      marginTop: 2,
      marginBottom: 8,
      gap: 12,
    },
    friendEchoSeal: {
      width: 40,
      height: 40,
      borderRadius: MIDS_RADIUS.seal,
      borderWidth: 1,
      backgroundColor: colors.surface.paper.hex,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    friendEchoSealGlyph: {
      fontFamily: SERIF,
      fontSize: 13,
      letterSpacing: 0.8,
    },
    friendEchoBody: {
      flex: 1,
      minWidth: 0,
      gap: 3,
    },
    friendEchoMeta: {
      fontFamily: SANS,
      fontSize: 10,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
    },
    friendEchoText: {
      fontFamily: SERIF,
      fontSize: 13,
      lineHeight: 19,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    friendEchoEssay: {
      fontFamily: SANS,
      fontSize: 11,
      lineHeight: 17,
      color: colors.ink.secondary.hex,
    },
    giftCountText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.accent.vermilion.hex,
    },
    meetCountText: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.accent.pine.hex,
    },
    greetBtn: {
      minWidth: 48,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 10,
    },
    greetBtnText: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent.vermilion.hex,
    },
  });
}

const GROWTH_STYLES_BY_THEME: Readonly<Record<MidsThemeMode, ReturnType<typeof createGrowthStyles>>> = {
  light: createGrowthStyles('light'),
  dark: createGrowthStyles('dark'),
};
