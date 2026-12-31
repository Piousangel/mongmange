// Phase 4 비-폼 한지 먹빛 낙관 도감 뷰(12종 전각 인장 격자 · 4범주 x 3종).
// - 1px 폼박스 적층 0건: 이중 먹선 한지 장부 격자 + 해금 인장 주홍/먹빛 전각 + 미해금 빈 한지 자리.
// - 모든 터치 버튼 minHeight >= 44, WCAG AA/AAA 대비, reduceMotion 및 quiet 모드 존중.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  MIDS_DURATIONS,
  MIDS_RADIUS,
  getMidsStateStyle,
  getMidsTheme,
  resolveMidsEasingFn,
  resolveMidsMotionSpec,
  type MidsThemeBundle,
  type MidsThemeMode,
} from '../../design-system';
import { getLocale, t, tIn, type Locale } from '../../i18n';
import {
  INK_SEALS_CATALOG,
  INK_SEALS_LIST,
  INK_SEAL_CATEGORIES,
  getInkSealCategoryLabel,
  getInkSealHint,
  getInkSealNote,
  getInkSealTitle,
  getUnlockedInkSealList,
  type InkSealId,
  type InkSealPaletteToken,
  type InkSealState,
} from '../../raising';
import {
  HanjiPageUnfoldStage,
  SealStampLivingOverlay,
} from '../../raising/LivingStagingOverlay';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { getHanjiDepthStyles } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';

function resolveSealPigmentHex(token: InkSealPaletteToken, theme: MidsThemeBundle): string {
  switch (token) {
    case 'vermilion':
      return theme.colors.accent.vermilion.hex;
    case 'sumi':
      return theme.colors.ink.primary.hex;
    case 'celadon':
      return theme.stones.celadon.hex;
    case 'indigo':
      return theme.stones.indigo.hex;
    case 'amber':
      return theme.stones.ochre.hex;
  }
}

function makeAnimVal(initial: number): Animated.Value | null {
  if (typeof Animated?.Value !== 'function') return null;
  return new Animated.Value(initial);
}

export interface InkSealAlbumSheetProps {
  readonly inkSeals: InkSealState;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly onBackToMaru: () => void;
}

export function InkSealAlbumSheet({
  inkSeals,
  locale,
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  themeMode = 'light',
  onBackToMaru,
}: InkSealAlbumSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const midsTheme = getMidsTheme(themeMode);
  const styles = SEAL_ALBUM_STYLES_BY_THEME[midsTheme.mode];
  const depthStyles = getHanjiDepthStyles(midsTheme.mode);
  const motionSpec = resolveMidsMotionSpec('sealStamp', { reduceMotion, quietMode: quiet });
  const pressedStyle = getMidsStateStyle('pressed', midsTheme.mode);
  const pressedMotionStyle = (pressed: boolean) =>
    pressed
      ? {
          opacity: pressedStyle.opacity,
          transform: !reduceMotion ? [{ scale: pressedStyle.scale }] : undefined,
        }
      : undefined;
  const effectiveHaptics = hapticsEnabled && motionSpec.hapticsAllowed;
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const unlockedList = getUnlockedInkSealList(inkSeals);
  const unlockedCount = unlockedList.length;
  const totalCount = INK_SEALS_LIST.length;

  const initialSelected: InkSealId =
    inkSeals.lastUnlockedSealId ?? unlockedList[0]?.id ?? INK_SEALS_LIST[0]!.id;
  const [selectedId, setSelectedId] = useState<InkSealId>(initialSelected);
  const [stampPulseKey, setStampPulseKey] = useState<number>(0);
  const detailOpacity = useRef<Animated.Value | null>(makeAnimVal(1));
  const detailLift = useRef<Animated.Value | null>(makeAnimVal(0));
  const prevSelectedRef = useRef<InkSealId>(initialSelected);
  const detailAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    const oVal = detailOpacity.current;
    const lVal = detailLift.current;
    detailAnimRef.current?.stop();
    detailAnimRef.current = null;
    if (quiet || !oVal || !lVal || typeof Animated?.timing !== 'function') {
      prevSelectedRef.current = selectedId;
      oVal?.setValue(1);
      lVal?.setValue(0);
      return () => undefined;
    }
    if (prevSelectedRef.current === selectedId) {
      if (reduceMotion) {
        oVal.setValue(1);
        lVal.setValue(0);
      }
      return () => undefined;
    }
    prevSelectedRef.current = selectedId;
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
      detailAnimRef.current = fade;
      fade.start();
      return () => {
        fade.stop();
        if (detailAnimRef.current === fade) detailAnimRef.current = null;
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
    detailAnimRef.current = anim;
    anim.start();
    return () => {
      anim.stop();
      if (detailAnimRef.current === anim) detailAnimRef.current = null;
    };
  }, [selectedId, quiet, reduceMotion]);

  const AnimView = Animated?.View ?? View;
  const detailAnimStyle =
    detailOpacity.current && detailLift.current
      ? reduceMotion
        ? { opacity: detailOpacity.current }
        : {
            opacity: detailOpacity.current,
            transform: [{ translateY: detailLift.current }],
          }
      : undefined;

  const selectedSpec = INK_SEALS_CATALOG[selectedId];
  const selectedUnlocked = inkSeals.unlockedAtById[selectedId] !== undefined;
  const selectedTitle = getInkSealTitle(selectedSpec, activeLocale);
  const selectedLine = quiet
    ? t('phase4.seals.quietNote')
    : selectedUnlocked
      ? getInkSealNote(selectedSpec, activeLocale)
      : getInkSealHint(selectedSpec, activeLocale);

  return (
    <View style={styles.root} testID="phase4-ink-seal-album">
      {/* 상단 비-폼 이중 먹선 한지 머리글 (top >= 58px) */}
      <View style={[styles.topHeaderWrap, { paddingTop: topOffset }]} testID="phase4-seals-top-hud">
        <View style={[styles.headerOuter, depthStyles.ribbonOuter]}>
          <View style={[styles.headerInner, depthStyles.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet: quiet || reduceMotion,
                  audioEnabled,
                  hapticsEnabled: effectiveHaptics,
                });
                onBackToMaru();
              }}
              style={({ pressed }) => [styles.backBtn, pressedMotionStyle(pressed)]}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.backMaru')}
              testID="phase4-seals-back-btn"
            >
              <KText style={styles.backText}>{t('phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.headerTitleCol}>
              <KText style={styles.headerTitle} serif="title" numberOfLines={1}>
                {t('phase4.seals.title')}
              </KText>
              <KText style={styles.headerCount} numberOfLines={1} testID="phase4-seals-count">
                {t('phase4.seals.count', { count: unlockedCount, total: totalCount })}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* 4범주 x 3종 한지 격자 (1px 폼박스 적층 0건 · Phase 7 한지 페이지 전개 + 인주 번짐 연출) */}
      <HanjiPageUnfoldStage unfoldKey={`seals-${unlockedCount}`} reduceMotion={reduceMotion} quiet={quiet}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
        {INK_SEAL_CATEGORIES.map((category, catIdx) => {
          const categorySeals = INK_SEALS_LIST.filter((s) => s.category === category);
          const categoryUnlockedCount = categorySeals.filter(
            (s) => inkSeals.unlockedAtById[s.id] !== undefined,
          ).length;
          return (
            <View
              key={category}
              style={[styles.categorySection, catIdx === 0 && styles.categorySectionFirst]}
              testID={`phase4-seal-category-${category}`}
            >
              <View style={styles.categoryHeaderRow}>
                <KText style={styles.categoryHeading} serif="title">
                  {getInkSealCategoryLabel(category, activeLocale)}
                </KText>
                <KText
                  style={styles.categoryCount}
                  testID={`phase4-seal-cat-count-${category}`}
                >
                  {tIn(activeLocale, 'phase4.seals.categoryCount', {
                    count: categoryUnlockedCount,
                    total: categorySeals.length,
                  })}
                </KText>
              </View>

              <View style={styles.gridRow}>
                {categorySeals.map((spec, idx) => {
                  const unlocked = inkSeals.unlockedAtById[spec.id] !== undefined;
                  const active = selectedId === spec.id;
                  const sealTitle = getInkSealTitle(spec, activeLocale);
                  const statusLabel = unlocked
                    ? t('phase4.seals.unlockedStatus')
                    : t('phase4.seals.lockedStatus');

                  return (
                    <View key={spec.id} style={styles.cellWrap}>
                      {idx > 0 && <View style={styles.vertRule} />}
                      <Pressable
                        onPress={() => {
                          phase2Sensory.triggerSensory(unlocked ? 'seal_stamp' : 'gentle_touch', {
                            quiet: quiet || reduceMotion,
                            audioEnabled,
                            hapticsEnabled: effectiveHaptics,
                          });
                          setSelectedId(spec.id);
                          if (unlocked) {
                            setStampPulseKey((k) => k + 1);
                          }
                        }}
                        style={({ pressed }) => [
                          styles.sealCell,
                          active && styles.sealCellSelected,
                          pressedMotionStyle(pressed),
                        ]}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        accessibilityLabel={t('phase4.seals.cellA11y', {
                          title: sealTitle,
                          status: statusLabel,
                        })}
                        testID={`phase4-seal-cell-${spec.id}`}
                      >
                        {unlocked ? (
                          active ? (
                            <SealStampLivingOverlay
                              sealId={spec.id}
                              pulseKey={stampPulseKey}
                              quiet={quiet}
                              reduceMotion={reduceMotion}
                              themeMode={midsTheme.mode}
                            >
                              <View
                                style={[
                                  styles.sealStamp,
                                  { backgroundColor: resolveSealPigmentHex(spec.paletteToken, midsTheme) },
                                ]}
                                testID={`phase4-seal-emblem-unlocked-${spec.id}`}
                              >
                                <View style={styles.sealStampInner}>
                                  <KText style={styles.sealGlyph} serif="title">
                                    {spec.glyph}
                                  </KText>
                                </View>
                              </View>
                            </SealStampLivingOverlay>
                          ) : (
                            <View
                              style={[
                                styles.sealStamp,
                                { backgroundColor: resolveSealPigmentHex(spec.paletteToken, midsTheme) },
                              ]}
                              testID={`phase4-seal-emblem-unlocked-${spec.id}`}
                            >
                              <View style={styles.sealStampInner}>
                                <KText style={styles.sealGlyph} serif="title">
                                  {spec.glyph}
                                </KText>
                              </View>
                            </View>
                          )
                        ) : (
                          <View
                            style={[styles.sealEmpty, active && styles.sealEmptySelected]}
                            testID={`phase4-seal-emblem-locked-${spec.id}`}
                          >
                            <View style={styles.sealEmptyInner}>
                              <KText
                                style={[
                                  styles.sealEmptyGlyph,
                                  active && styles.sealEmptyGlyphSelected,
                                ]}
                                serif="title"
                                numberOfLines={1}
                              >
                                {spec.glyph}
                              </KText>
                            </View>
                          </View>
                        )}
                        <KText
                          style={[styles.sealTitle, !unlocked && styles.sealTitleLocked]}
                          numberOfLines={1}
                        >
                          {sealTitle}
                        </KText>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            </View>
          );
        })}
      </ScrollView>
      </HanjiPageUnfoldStage>

      {/* 하단 선택 낙관 여운/힌트 읽기 리본 (bottom >= 38px) */}
      <View
        style={[styles.detailFooter, { paddingBottom: bottomOffset }]}
        testID="phase4-seal-detail-ribbon"
      >
        <View style={[styles.detailOuter, depthStyles.dockOuter]}>
          <AnimView
            style={[styles.detailInner, depthStyles.innerHighlight, detailAnimStyle]}
            testID="phase4-seal-detail-inner"
          >
            <View
              style={[
                styles.detailEmblem,
                selectedUnlocked
                  ? {
                      backgroundColor: resolveSealPigmentHex(selectedSpec.paletteToken, midsTheme),
                      borderColor: resolveSealPigmentHex(selectedSpec.paletteToken, midsTheme),
                    }
                  : styles.detailEmblemLocked,
              ]}
              testID="phase4-seal-detail-emblem"
            >
              <View
                style={[
                  styles.detailEmblemInner,
                  selectedUnlocked
                    ? styles.detailEmblemInnerUnlocked
                    : styles.detailEmblemInnerLocked,
                ]}
              >
                <KText
                  style={[
                    styles.detailEmblemGlyph,
                    selectedUnlocked
                      ? styles.detailEmblemGlyphUnlocked
                      : styles.detailEmblemGlyphLocked,
                  ]}
                  serif="title"
                  numberOfLines={1}
                >
                  {selectedSpec.glyph}
                </KText>
              </View>
            </View>
            <View style={styles.detailTextCol}>
              <View style={styles.detailTopRow}>
                <KText style={styles.detailTitle} serif="title" numberOfLines={1}>
                  {selectedUnlocked ? `${selectedSpec.glyph} · ${selectedTitle}` : selectedTitle}
                </KText>
                <KText
                  style={[
                    styles.detailStatus,
                    selectedUnlocked ? styles.detailStatusUnlocked : styles.detailStatusLocked,
                  ]}
                  numberOfLines={1}
                >
                  {selectedUnlocked
                    ? t('phase4.seals.unlockedStatus')
                    : t('phase4.seals.lockedStatus')}
                </KText>
              </View>
              <KText
                style={[styles.detailLine, selectedUnlocked && styles.detailLineUnlocked]}
                serif={selectedUnlocked ? 'title' : undefined}
                testID="phase4-seal-detail-line"
              >
                {selectedLine}
              </KText>
            </View>
          </AnimView>
        </View>
      </View>
    </View>
  );
}

function createSealAlbumStyles(mode: MidsThemeMode) {
  const { colors } = getMidsTheme(mode);
  return StyleSheet.create({
    root: {
      flex: 1,
      backgroundColor: colors.surface.paper.hex,
    },
    topHeaderWrap: {
      paddingHorizontal: 14,
      paddingBottom: 6,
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
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 8,
    },
    headerTitle: {
      fontFamily: SERIF,
      fontSize: 15,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(15),
    },
    headerCount: {
      fontFamily: SANS,
      fontSize: 12,
      fontWeight: '700',
      color: colors.accent.vermilion.hex,
    },
    scroll: {
      flex: 1,
    },
    scrollContent: {
      paddingHorizontal: 14,
      paddingTop: 4,
      paddingBottom: 14,
      gap: 4,
    },
    categorySection: {
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.rule.hex,
      paddingVertical: 8,
      gap: 6,
    },
    categorySectionFirst: {
      borderTopWidth: 1,
    },
    categoryHeaderRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      paddingHorizontal: 2,
      gap: 8,
    },
    categoryHeading: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(13),
    },
    categoryCount: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.secondary.hex,
    },
    gridRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
    },
    cellWrap: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'stretch',
      minWidth: 0,
    },
    vertRule: {
      width: StyleSheet.hairlineWidth,
      backgroundColor: colors.border.hairline.hex,
      marginVertical: 6,
    },
    sealCell: {
      flex: 1,
      minWidth: 44,
      minHeight: 84,
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 6,
      paddingHorizontal: 4,
      gap: 6,
      borderBottomWidth: 1,
      borderBottomColor: 'transparent',
    },
    sealCellSelected: {
      backgroundColor: colors.surface.hanjiCard.hex,
      borderBottomColor: colors.accent.vermilion.hex,
    },
    sealStamp: {
      width: 44,
      height: 44,
      borderRadius: 3,
      padding: 3,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealStampInner: {
      flex: 1,
      width: '100%',
      borderWidth: 1,
      borderColor: colors.border.sealInner.hex,
      borderRadius: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealGlyph: {
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.onAccent.hex,
      letterSpacing: 1,
    },
    sealEmpty: {
      width: 44,
      height: 44,
      borderRadius: MIDS_RADIUS.action,
      padding: 3,
      borderWidth: 1,
      borderColor: colors.border.hairline.hex,
      backgroundColor: colors.surface.inkwell.hex,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealEmptySelected: {
      borderColor: colors.border.strong.hex,
      backgroundColor: colors.surface.ribbonSolid.hex,
    },
    sealEmptyInner: {
      flex: 1,
      width: '100%',
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.rule.hex,
      borderRadius: MIDS_RADIUS.hair,
      alignItems: 'center',
      justifyContent: 'center',
    },
    sealEmptyGlyph: {
      fontFamily: SERIF,
      fontSize: 13,
      color: colors.ink.muted.hex,
      opacity: 0.24,
      letterSpacing: 1,
    },
    sealEmptyGlyphSelected: {
      opacity: 0.44,
    },
    sealTitle: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '700',
      color: colors.ink.primary.hex,
      textAlign: 'center',
    },
    sealTitleLocked: {
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    detailFooter: {
      paddingHorizontal: 14,
      paddingTop: 6,
      backgroundColor: colors.surface.paper.hex,
    },
    detailOuter: {
      backgroundColor: colors.surface.ribbonSolid.hex,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: colors.border.rule.hex,
      paddingVertical: 2,
    },
    detailInner: {
      flexDirection: 'row',
      alignItems: 'center',
      borderTopWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.hairline.hex,
      paddingHorizontal: 12,
      paddingVertical: 10,
      gap: 10,
    },
    detailEmblem: {
      width: 40,
      height: 40,
      borderRadius: MIDS_RADIUS.action,
      padding: 2,
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    detailEmblemLocked: {
      backgroundColor: colors.surface.inkwell.hex,
      borderColor: colors.border.default.hex,
    },
    detailEmblemInner: {
      flex: 1,
      width: '100%',
      borderRadius: MIDS_RADIUS.hair,
      alignItems: 'center',
      justifyContent: 'center',
    },
    detailEmblemInnerUnlocked: {
      borderWidth: 1,
      borderColor: colors.border.sealInner.hex,
    },
    detailEmblemInnerLocked: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border.rule.hex,
    },
    detailEmblemGlyph: {
      fontFamily: SERIF,
      fontSize: 13,
      letterSpacing: 0.8,
    },
    detailEmblemGlyphUnlocked: {
      color: colors.ink.onAccent.hex,
    },
    detailEmblemGlyphLocked: {
      color: colors.ink.muted.hex,
      opacity: 0.44,
    },
    detailTextCol: {
      flex: 1,
      minWidth: 0,
      gap: 4,
    },
    detailTopRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'space-between',
      gap: 8,
    },
    detailTitle: {
      flex: 1,
      fontFamily: SERIF,
      fontSize: 14,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(14),
    },
    detailStatus: {
      fontFamily: SANS,
      fontSize: 11,
      fontWeight: '600',
      color: colors.ink.secondary.hex,
    },
    detailStatusUnlocked: {
      color: colors.accent.vermilion.hex,
      fontWeight: '700',
    },
    detailStatusLocked: {
      color: colors.accent.ember.hex,
      fontWeight: '700',
    },
    detailLine: {
      fontFamily: SANS,
      fontSize: 12,
      lineHeight: 18,
      color: colors.ink.secondary.hex,
    },
    detailLineUnlocked: {
      fontFamily: SERIF,
      color: colors.ink.primary.hex,
      letterSpacing: track.serif(12),
    },
  });
}

const SEAL_ALBUM_STYLES_BY_THEME: Readonly<
  Record<MidsThemeMode, ReturnType<typeof createSealAlbumStyles>>
> = {
  light: createSealAlbumStyles('light'),
  dark: createSealAlbumStyles('dark'),
};
