// Stage A 모듈 ③ 아침 엽서 · 명소 여정 · 30일 장권 화첩 (DreamAlbumStageAScreen).
// - 3개 상시 플랫 언더라인 서브탭: 아침 엽서 | 명소 여정 | 30일 장권.
// - 14종 고유 수묵 엽서(card_01~card_14, MD5 중복 0건) + 4대 전통 화풍 장정(수묵·금박 한지·청화백자·자개).
// - CSS hue-rotate/sepia/invert 0% — 오직 실제 바탕 한지/옻칠·이중 장정 프레임·코너 문양·주홍 낙관으로만 구현.
import { useMemo, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';
import {
  ART_STYLES_4,
  BIBLE_PALETTE,
  EPISODES_14,
  JOURNEY_CHAPTERS_STAGE_A,
  POSTCARDS_14,
  STUDY_PROPS_18,
  getArtStyleSpec,
  getBonusGangneungSource,
  getInkMoodSpec,
  getPostcardArtSource,
  getStageABackgroundSource,
  type ArtStyleId,
  type InkMoodId,
  type PostcardId,
} from '../../data/worldBible';
import { triggerHaptic } from '../../feedback/haptics';
import { t } from '../../i18n';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { HomeWidgetPreviewCard } from '../../widget/HomeWidgetPreviewCard';

export type AlbumSubTab = 'postcards' | 'journey' | 'scroll';

export interface DreamAlbumStageAScreenProps {
  readonly nowMs: number;
  readonly activeMood: InkMoodId;
  readonly nightCount?: number;
  readonly initialSubTab?: AlbumSubTab;
  readonly initialCardId?: PostcardId;
  readonly initialArtStyle?: ArtStyleId;
  readonly initialLetterOpen?: 'd07' | 'd14' | null;
}

export function DreamAlbumStageAScreen({
  nowMs,
  activeMood,
  nightCount = 7,
  initialSubTab = 'postcards',
  initialCardId = 'card_09',
  initialArtStyle = 'gold_leaf',
  initialLetterOpen = null,
}: DreamAlbumStageAScreenProps) {
  const [subTab, setSubTab] = useState<AlbumSubTab>(initialSubTab);
  const [selectedCardId, setSelectedCardId] = useState<PostcardId>(initialCardId);
  const [artStyle, setArtStyle] = useState<ArtStyleId>(initialArtStyle);
  const [letterTarget, setLetterTarget] = useState<'d07' | 'd14' | null>(initialLetterOpen);

  const latestCardId: PostcardId = useMemo(() => {
    const idx = Math.max(0, Math.min(POSTCARDS_14.length - 1, nightCount - 1));
    return POSTCARDS_14[idx]?.cardId ?? 'card_07';
  }, [nightCount]);

  const styleSpec = useMemo(() => getArtStyleSpec(artStyle), [artStyle]);
  const selectedCard = useMemo(
    () => POSTCARDS_14.find((c) => c.cardId === selectedCardId) ?? POSTCARDS_14[0]!,
    [selectedCardId],
  );
  const selectedEpisode = useMemo(
    () => EPISODES_14.find((e) => e.cardId === selectedCard.cardId) ?? EPISODES_14[0]!,
    [selectedCard.cardId],
  );

  const subTabs: readonly { id: AlbumSubTab; labelKey: 'stageA.album.sub.postcards' | 'stageA.album.sub.journey' | 'stageA.album.sub.scroll' }[] = [
    { id: 'postcards', labelKey: 'stageA.album.sub.postcards' },
    { id: 'journey', labelKey: 'stageA.album.sub.journey' },
    { id: 'scroll', labelKey: 'stageA.album.sub.scroll' },
  ];

  return (
    <View style={styles.root} testID="stage-a-dream-album">
      {/* 3개 상시 플랫 언더라인 서브탭 */}
      <View style={styles.subTabBar} testID="album-subtab-bar">
        {subTabs.map((item) => {
          const active = subTab === item.id;
          return (
            <Pressable
              key={item.id}
              onPress={() => {
                triggerHaptic('pet');
                setSubTab(item.id);
              }}
              style={styles.subTabBtn}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={t(item.labelKey)}
              testID={`album-subtab-${item.id}`}
            >
              <KText style={[styles.subTabText, active && styles.subTabTextActive]}>
                {t(item.labelKey)}
              </KText>
              <View style={[styles.subTabUnderline, active && styles.subTabUnderlineActive]} />
            </Pressable>
          );
        })}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {subTab === 'postcards' && (
          <View style={styles.sectionStack}>
            {/* [M5] 화첩 상단 폭솜 비밀 편지 빠른 진입 배지 */}
            <Pressable
              onPress={() => {
                triggerHaptic('meal');
                setLetterTarget('d07');
                setSubTab('scroll');
              }}
              style={styles.letterQuickBanner}
              accessibilityRole="button"
              accessibilityLabel={t('stageA.album.letterBannerTitle')}
              testID="album-secret-letter-banner"
            >
              <View style={styles.letterQuickDot} />
              <KText style={styles.letterQuickText} numberOfLines={1}>
                {t('stageA.album.letterBannerTitle')}
              </KText>
              <KText style={styles.letterQuickAction}>{t('stageA.album.letterOpenBtn')}</KText>
            </Pressable>

            {/* 선택 엽서 4대 화풍 장정 프레임 프리뷰 (CSS 색조 필터 0%) */}
            <View
              style={[
                styles.postcardMountOuter,
                {
                  backgroundColor: styleSpec.paperBgHex,
                  borderColor: styleSpec.outerBorderHex,
                },
              ]}
              testID="album-featured-postcard"
            >
              {/* 자개·금박 한지 미세 질감 레이어 (원화 색조 무왜곡) */}
              {artStyle === 'mother_of_pearl' && Platform.OS === 'web' && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.pearlShimmer,
                    {
                      backgroundImage:
                        'linear-gradient(128deg, rgba(143,168,160,0.14) 0%, rgba(185,158,166,0.10) 48%, rgba(200,181,137,0.14) 100%)',
                    } as ViewStyle,
                  ]}
                />
              )}
              {artStyle === 'gold_leaf' && Platform.OS === 'web' && (
                <View
                  pointerEvents="none"
                  style={[
                    styles.goldFleckOverlay,
                    {
                      backgroundImage:
                        'radial-gradient(circle at 14% 10%, rgba(198,162,89,0.22) 0%, rgba(198,162,89,0) 24%), radial-gradient(circle at 88% 92%, rgba(198,162,89,0.20) 0%, rgba(198,162,89,0) 26%)',
                    } as ViewStyle,
                  ]}
                />
              )}

              <View
                style={[
                  styles.postcardMountInner,
                  { borderColor: styleSpec.innerBorderHex },
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View>
                    <KText style={[styles.cardNightTag, { color: styleSpec.subTextHex }]}>
                      {`${t('stageA.study.nightsBadge', { n: selectedEpisode.nightNumber })} · ${selectedCard.location}`}
                    </KText>
                    <KText style={[styles.cardTitle, { color: styleSpec.textHex }]}>
                      {selectedCard.title}
                    </KText>
                  </View>
                  <View style={[styles.sealStamp, { borderColor: styleSpec.sealHex }]}>
                    <KText style={[styles.sealStampText, { color: styleSpec.sealHex }]}>
                      {t('stageA.album.sealText')}
                    </KText>
                  </View>
                </View>

                <Image
                  source={getPostcardArtSource(selectedCard.cardId)}
                  style={styles.cardHeroImage}
                  resizeMode="cover"
                />

                <View style={styles.cardPoemRow}>
                  <View style={styles.cardPoemLines}>
                    <KText style={[styles.cardPoemLine, { color: styleSpec.textHex }]}>
                      {selectedEpisode.postcardLines[0]}
                    </KText>
                    <KText style={[styles.cardPoemLine, { color: styleSpec.textHex }]}>
                      {selectedEpisode.postcardLines[1]}
                    </KText>
                  </View>
                </View>
              </View>
            </View>

            {/* 4대 화풍 장정 전환 칩 */}
            <View style={styles.styleBlock}>
              <View style={styles.styleHeader}>
                <KText style={styles.styleLabel}>{t('stageA.album.styleLabel')}</KText>
                <KText style={styles.styleNote}>{styleSpec.textureNote}</KText>
              </View>
              <View style={styles.styleRow} testID="album-art-styles">
                {ART_STYLES_4.map((s) => {
                  const active = s.id === artStyle;
                  return (
                    <Pressable
                      key={s.id}
                      onPress={() => {
                        triggerHaptic('meal');
                        setArtStyle(s.id);
                      }}
                      style={[styles.styleChip, active && styles.styleChipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      accessibilityLabel={s.name}
                      testID={`art-style-${s.id}`}
                    >
                      <View
                        style={[
                          styles.styleSwatch,
                          { backgroundColor: s.paperBgHex, borderColor: s.outerBorderHex },
                        ]}
                      />
                      <KText style={[styles.styleChipText, active && styles.styleChipTextActive]}>
                        {s.name}
                      </KText>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 14종 고유 수묵 엽서 아카이브 그리드 */}
            <View style={styles.gridWrap} testID="album-14-postcards-grid">
              {POSTCARDS_14.map((card, index) => {
                const selected = card.cardId === selectedCardId;
                return (
                  <Pressable
                    key={card.cardId}
                    onPress={() => {
                      triggerHaptic('pet');
                      setSelectedCardId(card.cardId);
                    }}
                    style={[styles.gridItem, selected && styles.gridItemSelected]}
                    accessibilityRole="button"
                    accessibilityLabel={card.title}
                    testID={`postcard-thumb-${card.cardId}`}
                  >
                    <Image
                      source={getPostcardArtSource(card.cardId)}
                      style={styles.gridImage}
                      resizeMode="cover"
                    />
                    <View style={styles.gridCaption}>
                      <KText style={styles.gridNightNum}>{`0${index + 1}`.slice(-2)}</KText>
                      <KText style={styles.gridTitle} numberOfLines={1}>
                        {card.title}
                      </KText>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}

        {subTab === 'journey' && (
          <View style={styles.sectionStack} testID="album-journey-list">
            {JOURNEY_CHAPTERS_STAGE_A.map((ch) => {
              const keepsake = STUDY_PROPS_18.find((p) => p.propId === ch.keepsakePropId);
              const imgSource =
                ch.id === 'gangneung' ? getBonusGangneungSource() : getPostcardArtSource(ch.cardId);
              return (
                <View key={ch.id} style={styles.journeyCard}>
                  <Image source={imgSource} style={styles.journeyImage} resizeMode="cover" />
                  <View style={styles.journeyBody}>
                    <View style={styles.journeyTopLine}>
                      <KText style={styles.journeyRegion}>{ch.region}</KText>
                      <KText style={styles.journeyProgress}>
                        {t('stageA.album.journeyProgress', { cur: ch.currentDay, total: ch.daysTotal })}
                      </KText>
                    </View>
                    <KText style={styles.journeyTitle}>{ch.title}</KText>
                    <KText style={styles.journeySummary}>{ch.summary}</KText>
                    {keepsake && (
                      <KText style={styles.journeyKeepsake}>
                        {t('stageA.album.journeyKeepsake', { name: keepsake.name })}
                      </KText>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {subTab === 'scroll' && (
          <View style={styles.sectionStack} testID="album-30day-scroll">
            <View style={styles.scrollCard}>
              <KText style={styles.scrollTitle}>{t('stageA.album.scrollTitle')}</KText>
              <KText style={styles.scrollSub}>{t('stageA.album.scrollSub')}</KText>

              {/* 30일 두루마리 파노라마 프리뷰 */}
              <View style={styles.panoramaFrame}>
                <Image
                  source={getStageABackgroundSource('scroll-header-28nights')}
                  style={styles.panoramaImg}
                  resizeMode="cover"
                />
                <View style={styles.panoramaSeal}>
                  <KText style={styles.panoramaSealText}>{t('stageA.album.sealText')}</KText>
                </View>
              </View>

              {/* 14밤 먹빛 농담 띠 */}
              <View style={styles.ribbonBlock}>
                <KText style={styles.ribbonLabel}>{t('stageA.album.scrollRibbon')}</KText>
                <View style={styles.ribbonRow}>
                  {EPISODES_14.map((ep) => {
                    const spec = getInkMoodSpec(ep.inkAffinity);
                    return (
                      <View
                        key={ep.id}
                        style={[styles.ribbonSegment, { backgroundColor: spec.hex }]}
                      />
                    );
                  })}
                </View>
              </View>
            </View>

            {/* 2×2 · 4×2 홈 위젯 프리뷰 + D7 폭솜 밀랍 봉투 비밀 편지 */}
            <HomeWidgetPreviewCard
              nowMs={nowMs}
              activeMood={activeMood}
              latestCardId={latestCardId}
              initialLetterOpen={letterTarget}
            />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  subTabBar: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingTop: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(110, 75, 46, 0.14)',
    backgroundColor: BIBLE_PALETTE.hanji,
  },
  subTabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  subTabText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '500',
    color: '#6A6056',
  },
  subTabTextActive: {
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
  },
  subTabUnderline: {
    width: 44,
    height: 2,
    borderRadius: 1,
    backgroundColor: 'transparent',
  },
  subTabUnderlineActive: {
    backgroundColor: BIBLE_PALETTE.seal,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  sectionStack: {
    gap: 10,
  },
  letterQuickBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FBF5EA',
    borderWidth: 1,
    borderColor: 'rgba(194, 73, 43, 0.24)',
  },
  letterQuickDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BIBLE_PALETTE.seal,
  },
  letterQuickText: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 12,
    color: BIBLE_PALETTE.ink,
  },
  letterQuickAction: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: BIBLE_PALETTE.seal,
  },
  postcardMountOuter: {
    borderRadius: 16,
    padding: 8,
    borderWidth: 1.5,
    position: 'relative',
    overflow: 'hidden',
  },
  pearlShimmer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  goldFleckOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  postcardMountInner: {
    borderRadius: 11,
    padding: 12,
    borderWidth: 1,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  cardNightTag: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
  },
  cardTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    marginTop: 2,
    letterSpacing: track.serif(18),
  },
  sealStamp: {
    width: 34,
    height: 34,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealStampText: {
    fontFamily: SERIF,
    fontSize: 11,
    fontWeight: '700',
  },
  cardHeroImage: {
    width: '100%',
    height: 178,
    borderRadius: 8,
  },
  cardPoemRow: {
    paddingTop: 2,
  },
  cardPoemLines: {
    gap: 3,
  },
  cardPoemLine: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 20,
    letterSpacing: track.serif(13),
  },
  styleBlock: {
    gap: 8,
  },
  styleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  styleLabel: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: BIBLE_PALETTE.ink,
  },
  styleNote: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#5E554B',
  },
  styleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  styleChip: {
    flex: 1,
    minHeight: 42,
    borderRadius: 10,
    paddingHorizontal: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
  },
  styleChipActive: {
    backgroundColor: BIBLE_PALETTE.ink,
    borderColor: BIBLE_PALETTE.ink,
  },
  styleSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
    borderWidth: 1,
  },
  styleChipText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  styleChipTextActive: {
    color: BIBLE_PALETTE.hanji,
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },
  gridItem: {
    width: '31.5%',
    borderRadius: 11,
    overflow: 'hidden',
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.15)',
  },
  gridItemSelected: {
    borderColor: BIBLE_PALETTE.seal,
  },
  gridImage: {
    width: '100%',
    height: 76,
  },
  gridCaption: {
    paddingHorizontal: 6,
    paddingVertical: 5,
    gap: 1,
  },
  gridNightNum: {
    fontFamily: SANS,
    fontSize: 9,
    fontWeight: '700',
    color: BIBLE_PALETTE.seal,
  },
  gridTitle: {
    fontFamily: SERIF,
    fontSize: 11,
    color: BIBLE_PALETTE.ink,
  },
  journeyCard: {
    flexDirection: 'row',
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#FCF9F2',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
  },
  journeyImage: {
    width: 106,
    height: 136,
  },
  journeyBody: {
    flex: 1,
    padding: 12,
    gap: 5,
    justifyContent: 'center',
  },
  journeyTopLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  journeyRegion: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
    color: BIBLE_PALETTE.seal,
  },
  journeyProgress: {
    fontFamily: SANS,
    fontSize: 11,
    color: '#5E554B',
  },
  journeyTitle: {
    fontFamily: SERIF,
    fontSize: 16,
    color: BIBLE_PALETTE.ink,
  },
  journeySummary: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 17,
    color: '#4B433B',
  },
  journeyKeepsake: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#4E6E64',
    marginTop: 2,
  },
  scrollCard: {
    backgroundColor: '#FCF9F2',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.16)',
    gap: 10,
  },
  scrollTitle: {
    fontFamily: SERIF,
    fontSize: 18,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(18),
  },
  scrollSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: '#5E554B',
  },
  panoramaFrame: {
    height: 124,
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  panoramaImg: {
    width: '100%',
    height: '100%',
  },
  panoramaSeal: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    width: 30,
    height: 30,
    borderRadius: 5,
    backgroundColor: BIBLE_PALETTE.seal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panoramaSealText: {
    fontFamily: SERIF,
    fontSize: 10,
    color: '#F6F1E7',
  },
  ribbonBlock: {
    gap: 6,
  },
  ribbonLabel: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: '#5E554B',
  },
  ribbonRow: {
    flexDirection: 'row',
    height: 12,
    borderRadius: 6,
    overflow: 'hidden',
    gap: 2,
  },
  ribbonSegment: {
    flex: 1,
    borderRadius: 2,
  },
});
