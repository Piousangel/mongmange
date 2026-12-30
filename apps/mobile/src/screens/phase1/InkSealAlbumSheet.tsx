// Phase 4 비-폼 한지 먹빛 낙관 도감 뷰(12종 전각 인장 격자 · 4범주 x 3종).
// - 1px 폼박스 적층 0건: 이중 먹선 한지 장부 격자 + 해금 인장 주홍/먹빛 전각 + 미해금 빈 한지 자리.
// - 모든 터치 버튼 minHeight >= 44, WCAG AA/AAA 대비, reduceMotion 및 quiet 모드 존중.
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLocale, t, type Locale } from '../../i18n';
import {
  INK_SEALS_CATALOG,
  INK_SEALS_LIST,
  INK_SEAL_CATEGORIES,
  STAMP_VERMILION_HEX,
  getInkSealCategoryLabel,
  getInkSealHint,
  getInkSealNote,
  getInkSealTitle,
  getUnlockedInkSealList,
  type InkSealId,
  type InkSealState,
} from '../../raising';
import {
  HanjiPageUnfoldStage,
  SealStampLivingOverlay,
} from '../../raising/LivingStagingOverlay';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { HANJI_DEPTH_STYLES } from '../phase2/AmbientCraftLayers';
import { phase2Sensory } from '../phase2/phase2Sensory';
import { PHASE1_PALETTE } from './phase1Assets';

export interface InkSealAlbumSheetProps {
  readonly inkSeals: InkSealState;
  readonly locale?: Locale;
  readonly reduceMotion?: boolean;
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
  readonly onBackToMaru: () => void;
}

export function InkSealAlbumSheet({
  inkSeals,
  locale,
  reduceMotion = false,
  quiet = false,
  audioEnabled = true,
  hapticsEnabled = true,
  onBackToMaru,
}: InkSealAlbumSheetProps) {
  const insets = useSafeAreaInsets();
  const activeLocale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const unlockedList = getUnlockedInkSealList(inkSeals);
  const unlockedCount = unlockedList.length;
  const totalCount = INK_SEALS_LIST.length;

  const initialSelected: InkSealId =
    inkSeals.lastUnlockedSealId ?? unlockedList[0]?.id ?? INK_SEALS_LIST[0]!.id;
  const [selectedId, setSelectedId] = useState<InkSealId>(initialSelected);
  const [stampPulseKey, setStampPulseKey] = useState<number>(0);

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
        <View style={[styles.headerOuter, HANJI_DEPTH_STYLES.ribbonOuter]}>
          <View style={[styles.headerInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <Pressable
              onPress={() => {
                phase2Sensory.triggerSensory('gentle_touch', {
                  quiet: quiet || reduceMotion,
                  audioEnabled,
                  hapticsEnabled,
                });
                onBackToMaru();
              }}
              style={styles.backBtn}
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
        {INK_SEAL_CATEGORIES.map((category) => {
          const categorySeals = INK_SEALS_LIST.filter((s) => s.category === category);
          return (
            <View
              key={category}
              style={styles.categorySection}
              testID={`phase4-seal-category-${category}`}
            >
              <KText style={styles.categoryHeading} serif="title">
                {getInkSealCategoryLabel(category, activeLocale)}
              </KText>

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
                            hapticsEnabled,
                          });
                          setSelectedId(spec.id);
                          if (unlocked) {
                            setStampPulseKey((k) => k + 1);
                          }
                        }}
                        style={[styles.sealCell, active && styles.sealCellSelected]}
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
                            >
                              <View
                                style={[styles.sealStamp, { backgroundColor: spec.inkHex }]}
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
                              style={[styles.sealStamp, { backgroundColor: spec.inkHex }]}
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
                            style={styles.sealEmpty}
                            testID={`phase4-seal-emblem-locked-${spec.id}`}
                          >
                            <KText style={styles.sealEmptyText} numberOfLines={1}>
                              {t('phase4.seals.emptySlot')}
                            </KText>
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
        <View style={[styles.detailOuter, HANJI_DEPTH_STYLES.dockOuter]}>
          <View style={[styles.detailInner, HANJI_DEPTH_STYLES.innerHighlight]}>
            <View style={styles.detailTopRow}>
              <KText style={styles.detailTitle} serif="title" numberOfLines={1}>
                {selectedUnlocked ? `${selectedSpec.glyph} · ${selectedTitle}` : selectedTitle}
              </KText>
              <KText
                style={[styles.detailStatus, selectedUnlocked && styles.detailStatusUnlocked]}
                numberOfLines={1}
              >
                {selectedUnlocked
                  ? t('phase4.seals.unlockedStatus')
                  : t('phase4.seals.lockedStatus')}
              </KText>
            </View>
            <KText style={styles.detailLine} testID="phase4-seal-detail-line">
              {selectedLine}
            </KText>
          </View>
        </View>
      </View>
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
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  headerCount: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: STAMP_VERMILION_HEX,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 14,
    gap: 10,
  },
  categorySection: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 6,
    gap: 6,
  },
  categoryHeading: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(13),
    paddingHorizontal: 2,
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
    backgroundColor: PHASE1_PALETTE.inkRuleSoft,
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
    borderBottomColor: STAMP_VERMILION_HEX,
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
    borderColor: PHASE1_PALETTE.sealBorder,
    borderRadius: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealGlyph: {
    fontFamily: SERIF,
    fontSize: 14,
    color: PHASE1_PALETTE.sealText,
    letterSpacing: 1,
  },
  sealEmpty: {
    width: 44,
    height: 44,
    borderRadius: 3,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: PHASE1_PALETTE.inkRule,
    backgroundColor: 'rgba(43, 36, 30, 0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  sealEmptyText: {
    fontFamily: SANS,
    fontSize: 10,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  sealTitle: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: PHASE1_PALETTE.ink,
    textAlign: 'center',
  },
  sealTitleLocked: {
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  detailFooter: {
    paddingHorizontal: 14,
    paddingTop: 6,
    backgroundColor: PHASE1_PALETTE.hanji,
  },
  detailOuter: {
    backgroundColor: PHASE1_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE1_PALETTE.inkRule,
    paddingVertical: 2,
  },
  detailInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE1_PALETTE.inkRuleSoft,
    paddingHorizontal: 12,
    paddingVertical: 10,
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
    color: PHASE1_PALETTE.ink,
    letterSpacing: track.serif(14),
  },
  detailStatus: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE1_PALETTE.inkSub,
  },
  detailStatusUnlocked: {
    color: STAMP_VERMILION_HEX,
    fontWeight: '700',
  },
  detailLine: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: PHASE1_PALETTE.ink,
  },
});
