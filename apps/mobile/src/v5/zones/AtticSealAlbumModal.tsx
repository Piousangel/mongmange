// v5.0 Phase 5 Session 1 — Attic 18-Seal Tactile Red Wax Stamp Modal & Outing Postcard Viewer
// - Displays all 18 canon memory seals (#1~#12 Phase 1 + #13~#18 Phase 2 real WebP wax seals).
// - Selecting a seal & pressing '밀랍 꾹 찍기' plays Reanimated press-down squish + elastic stamp bounce
//   + glossy wax sheen highlight sweep + tactile haptic + `ceramic_clink` CC0 foley.
// - Includes '나들이 엽서함' tab showing all 6 outing postcard slots (4 delivered 9:16 WebP + 2 graceful fallbacks).
// - C1 Bridgeless Worklet Guard: every useSafeAnimatedStyle callback starts with `'worklet';`.
import React, { useCallback, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';
import { playFoley } from '../../audio/v5FoleyRegistry';
import { V5_PHASE1_SEALS_COPY_KO } from '../../i18n/v5Copy';
import { V5_ATTIC_SEAL_COPY, V5_SHARE_POSTCARD_COPY, formatAtticProgressLabel } from '../../i18n/v5Phase5Copy';
import {
  ReanimatedView,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../../ui/motion/reanimatedSafe';
import { useSafeInsetsSafe } from '../components/safeAreaSafe';
import { HANOK_LEXICON } from '../lexicon';
import {
  safeEasingInOutSine,
  safeEasingOutCubic,
  safeWithSequence,
  safeWithTimingEased,
  triggerTactileHaptic,
} from '../motion/reanimatedExtras';
import { triggerHanokHaptic } from '../motion-pod/hapticEngine';
import { V5_ZONE_BACKDROPS } from '../v5HanokAssets';
import {
  V5_OUTING_POSTCARD_SLOTS,
  V5_PHASE2_MEMORY_SEALS,
  getPhase2SealById,
} from '../v5Phase2Assets';

export interface AtticMemorySealItem {
  readonly slot: number;
  readonly id: string;
  readonly day: number;
  readonly titleKo: string;
  readonly motifKo: string;
  readonly source: ImageSourcePropType | null;
}

const PHASE1_SEAL_ITEMS: readonly AtticMemorySealItem[] = Object.entries(V5_PHASE1_SEALS_COPY_KO)
  .map(([id, spec]) => ({
    slot: spec.slot,
    id,
    day: spec.day,
    titleKo: spec.titleKo,
    motifKo: V5_ATTIC_SEAL_COPY.phase1MotifFallback,
    source: null,
  }))
  .sort((a, b) => a.slot - b.slot);

const PHASE2_SEAL_ITEMS: readonly AtticMemorySealItem[] = V5_PHASE2_MEMORY_SEALS.map((spec) => ({
  slot: spec.slot,
  id: spec.id,
  day: spec.day,
  titleKo: spec.titleKo,
  motifKo: spec.motifKo,
  source: spec.source,
}));

export const V5_ALL_18_MEMORY_SEALS: readonly AtticMemorySealItem[] = [
  ...PHASE1_SEAL_ITEMS,
  ...PHASE2_SEAL_ITEMS,
];

export type AtticModalTab = 'seals' | 'postcards';

export function recordStampedSealId(
  currentStamps: readonly string[],
  sealId: string,
): readonly string[] {
  if (!sealId || currentStamps.includes(sealId)) return currentStamps;
  return [...currentStamps, sealId];
}

export interface AtticSealAlbumModalProps {
  readonly stampedSealIds: readonly string[];
  readonly initialTab?: AtticModalTab;
  readonly initialSelectedSealId?: string;
  readonly onStampSeal: (sealId: string) => void;
  readonly onOpenTodayPostcardShare?: () => void;
  readonly onClose: () => void;
}

export function AtticSealAlbumModal({
  stampedSealIds,
  initialTab = 'seals',
  initialSelectedSealId,
  onStampSeal,
  onOpenTodayPostcardShare,
  onClose,
}: AtticSealAlbumModalProps) {
  const insets = useSafeInsetsSafe();
  const [activeTab, setActiveTab] = useState<AtticModalTab>(initialTab);
  const [selectedSealId, setSelectedSealId] = useState<string>(
    initialSelectedSealId ?? V5_PHASE2_MEMORY_SEALS[0]!.id,
  );
  const [justStampedId, setJustStampedId] = useState<string | null>(null);

  const stampScale = useSafeSharedValue(1);
  const sheenTranslateX = useSafeSharedValue(-84);
  const sheenOpacity = useSafeSharedValue(0);

  const selectedSeal =
    V5_ALL_18_MEMORY_SEALS.find((s) => s.id === selectedSealId) ?? V5_ALL_18_MEMORY_SEALS[0]!;
  const isSelectedStamped = stampedSealIds.includes(selectedSeal.id);
  const stampedCount = V5_ALL_18_MEMORY_SEALS.filter((s) => stampedSealIds.includes(s.id)).length;

  const handlePressInStamp = useCallback(() => {
    void triggerTactileHaptic('selection');
    void triggerHanokHaptic('warm_tap');
    stampScale.value = safeWithTimingEased(0.84, { duration: 110, easing: safeEasingOutCubic });
  }, [stampScale]);

  const handlePressOutStamp = useCallback(() => {
    stampScale.value = safeWithSpring(1, { damping: 10, stiffness: 220 });
  }, [stampScale]);

  const handleStampSeal = useCallback(() => {
    void triggerTactileHaptic('medium');
    void triggerHanokHaptic('wax_stamp');
    void playFoley('ceramic_clink', { loop: false });

    stampScale.value = safeWithSequence(
      safeWithTimingEased(0.82, { duration: 95, easing: safeEasingOutCubic }),
      safeWithSpring(1.12, { damping: 9, stiffness: 250 }),
      safeWithSpring(1, { damping: 12, stiffness: 210 }),
    );
    sheenTranslateX.value = -84;
    sheenOpacity.value = 0.85;
    sheenTranslateX.value = safeWithTimingEased(84, {
      duration: 520,
      easing: safeEasingInOutSine,
    });
    sheenOpacity.value = safeWithSequence(
      safeWithTimingEased(0.85, { duration: 140, easing: safeEasingOutCubic }),
      safeWithTimingEased(0, { duration: 380, easing: safeEasingInOutSine }),
    );

    setJustStampedId(selectedSeal.id);
    onStampSeal(selectedSeal.id);
  }, [onStampSeal, selectedSeal.id, sheenOpacity, sheenTranslateX, stampScale]);

  const waxSealAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      transform: [{ scale: stampScale.value }],
    };
  });

  const waxSheenAnimStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: sheenOpacity.value,
      transform: [{ translateX: sheenTranslateX.value }, { rotate: '24deg' }],
    };
  });

  return (
    <View
      testID="hanok-attic-modal"
      style={[
        styles.backdrop,
        {
          paddingTop: Math.max(insets.top, 12) + 8,
          paddingBottom: Math.max(insets.bottom, 16) + 8,
          paddingLeft: Math.max(insets.left, 14),
          paddingRight: Math.max(insets.right, 14),
        },
      ]}
    >
      <View testID="hanok-attic-card" style={styles.modalCard}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextWrap}>
            <Text style={styles.title} maxFontSizeMultiplier={1.3}>
              {V5_ATTIC_SEAL_COPY.modalTitle}
            </Text>
            <Text style={styles.subtitle} maxFontSizeMultiplier={1.2}>
              {formatAtticProgressLabel(stampedCount, V5_ALL_18_MEMORY_SEALS.length)}
            </Text>
          </View>
          <Pressable
            testID="hanok-attic-close-btn"
            accessibilityRole="button"
            accessibilityLabel={HANOK_LEXICON.sheetCloseA11y}
            hitSlop={6}
            onPress={onClose}
            style={styles.closeBtn}
          >
            <Text style={styles.closeBtnText} maxFontSizeMultiplier={1.3}>
              {HANOK_LEXICON.sheetCloseLabel}
            </Text>
          </Pressable>
        </View>

        {/* Tabs: 18 Memory Seals / Outing Postcards */}
        <View style={styles.tabRow}>
          <Pressable
            testID="attic-tab-seals"
            accessibilityRole="button"
            accessibilityLabel={V5_ATTIC_SEAL_COPY.tabSeals}
            accessibilityState={{ selected: activeTab === 'seals' }}
            hitSlop={4}
            onPress={() => setActiveTab('seals')}
            style={[styles.tabBtn, activeTab === 'seals' && styles.tabBtnActive]}
          >
            <Text
              style={[styles.tabBtnText, activeTab === 'seals' && styles.tabBtnTextActive]}
              maxFontSizeMultiplier={1.25}
            >
              {V5_ATTIC_SEAL_COPY.tabSeals}
            </Text>
          </Pressable>
          <Pressable
            testID="attic-tab-postcards"
            accessibilityRole="button"
            accessibilityLabel={V5_ATTIC_SEAL_COPY.tabPostcards}
            accessibilityState={{ selected: activeTab === 'postcards' }}
            hitSlop={4}
            onPress={() => setActiveTab('postcards')}
            style={[styles.tabBtn, activeTab === 'postcards' && styles.tabBtnActive]}
          >
            <Text
              style={[styles.tabBtnText, activeTab === 'postcards' && styles.tabBtnTextActive]}
              maxFontSizeMultiplier={1.25}
            >
              {V5_ATTIC_SEAL_COPY.tabPostcards}
            </Text>
          </Pressable>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>
          {activeTab === 'seals' ? (
            <>
              {/* Active Red Wax Stamp Stage with Glossy Sheen & Press-Bounce */}
              <View testID="attic-wax-stamp-stage" style={styles.waxStageCard}>
                <ReanimatedView testID="attic-wax-medallion" style={[styles.waxMedallion, waxSealAnimStyle]}>
                  {selectedSeal.source ? (
                    <Image
                      testID="attic-selected-seal-image"
                      source={selectedSeal.source}
                      resizeMode="contain"
                      style={styles.waxSealImage}
                    />
                  ) : (
                    <View style={styles.waxCrestFallback}>
                      <Text style={styles.waxCrestNumber} maxFontSizeMultiplier={1.2}>
                        {`#${selectedSeal.slot}`}
                      </Text>
                    </View>
                  )}
                  <ReanimatedView
                    testID="attic-wax-sheen"
                    pointerEvents="none"
                    style={[styles.waxSheenBar, waxSheenAnimStyle]}
                  />
                </ReanimatedView>

                <Text style={styles.selectedTitle} maxFontSizeMultiplier={1.3}>
                  {`${selectedSeal.slot}. ${selectedSeal.titleKo}`}
                </Text>
                <Text
                  style={styles.selectedMotif}
                  maxFontSizeMultiplier={1.2}
                  textBreakStrategy="balanced"
                  lineBreakStrategyIOS="hangul-word"
                >
                  {justStampedId === selectedSeal.id
                    ? V5_ATTIC_SEAL_COPY.stampedWhisper
                    : selectedSeal.motifKo}
                </Text>

                <Pressable
                  testID="attic-wax-stamp-btn"
                  accessibilityRole="button"
                  accessibilityLabel={V5_ATTIC_SEAL_COPY.stampButtonA11y}
                  hitSlop={6}
                  onPressIn={handlePressInStamp}
                  onPressOut={handlePressOutStamp}
                  onPress={handleStampSeal}
                  style={styles.stampBtn}
                >
                  <Text style={styles.stampBtnText} maxFontSizeMultiplier={1.3}>
                    {isSelectedStamped
                      ? V5_ATTIC_SEAL_COPY.stampButtonStamped
                      : V5_ATTIC_SEAL_COPY.stampButtonIdle}
                  </Text>
                </Pressable>
              </View>

              {/* 18-Seal Selector Grid */}
              <View testID="attic-18-seals-grid" style={styles.sealGrid}>
                {V5_ALL_18_MEMORY_SEALS.map((seal) => {
                  const selected = seal.id === selectedSeal.id;
                  const stamped = stampedSealIds.includes(seal.id);
                  return (
                    <Pressable
                      key={seal.id}
                      testID={`attic-seal-slot-${seal.slot}`}
                      accessibilityRole="button"
                      accessibilityLabel={seal.titleKo}
                      accessibilityState={{ selected }}
                      hitSlop={3}
                      onPress={() => {
                        void triggerTactileHaptic('selection');
                        void triggerHanokHaptic('warm_tap');
                        setSelectedSealId(seal.id);
                      }}
                      style={[
                        styles.sealTile,
                        selected && styles.sealTileSelected,
                        stamped && styles.sealTileStamped,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        style={[styles.sealTileNum, selected && styles.sealTileTextSelected]}
                        maxFontSizeMultiplier={1.15}
                      >
                        {`#${seal.slot}`}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[styles.sealTileTitle, selected && styles.sealTileTextSelected]}
                        maxFontSizeMultiplier={1.2}
                      >
                        {seal.titleKo}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </>
          ) : (
            <View testID="attic-postcards-list" style={styles.postcardList}>
              {V5_OUTING_POSTCARD_SLOTS.map((card) => {
                const companionSeal = getPhase2SealById(card.companionSealId);
                return (
                  <View
                    key={card.id}
                    testID={`attic-postcard-${card.id}`}
                    style={styles.postcardItem}
                  >
                    {card.status === 'delivered' ? (
                      <View style={styles.postcardThumbFrame}>
                        <Image
                          source={card.source}
                          resizeMode="contain"
                          style={styles.postcardThumbImage}
                        />
                      </View>
                    ) : (
                      <View style={styles.postcardFallbackThumb}>
                        <Image
                          source={V5_ZONE_BACKDROPS[card.fallbackZoneId].master}
                          resizeMode="cover"
                          style={styles.postcardFallbackBg}
                        />
                        <Image
                          source={companionSeal.source}
                          resizeMode="contain"
                          style={styles.postcardFallbackSeal}
                        />
                      </View>
                    )}

                    <View style={styles.postcardMeta}>
                      <Text style={styles.postcardBadge} maxFontSizeMultiplier={1.15}>
                        {card.status === 'delivered'
                          ? V5_ATTIC_SEAL_COPY.postcardArrivedBadge
                          : V5_ATTIC_SEAL_COPY.postcardPendingBadge}
                      </Text>
                      <Text style={styles.postcardTitle} maxFontSizeMultiplier={1.25}>
                        {card.titleKo}
                      </Text>
                      <Text
                        style={styles.postcardCaption}
                        maxFontSizeMultiplier={1.2}
                        textBreakStrategy="balanced"
                        lineBreakStrategyIOS="hangul-word"
                      >
                        {card.status === 'delivered' ? card.captionKo : card.fallbackCaptionKo}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </ScrollView>

        {onOpenTodayPostcardShare ? (
          <Pressable
            testID="attic-share-today-postcard-btn"
            accessibilityRole="button"
            accessibilityLabel={V5_SHARE_POSTCARD_COPY.openShareA11y}
            hitSlop={4}
            onPress={() => {
              void triggerHanokHaptic('warm_tap');
              onOpenTodayPostcardShare();
            }}
            style={styles.shareTodayBtn}
          >
            <Text style={styles.shareTodayBtnText} maxFontSizeMultiplier={1.3}>
              {V5_SHARE_POSTCARD_COPY.openShareCta}
            </Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(26, 20, 15, 0.58)',
    justifyContent: 'center',
    zIndex: 40,
  },
  modalCard: {
    maxHeight: '92%',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 20,
    backgroundColor: '#FBF6EC',
    borderWidth: 1,
    borderColor: '#9A744F',
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  headerTextWrap: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#7A3E1D',
  },
  closeBtn: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: '#9A744F',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tabBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  tabBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  tabBtnTextActive: {
    color: '#FBF6EC',
  },
  scrollContent: {
    gap: 10,
    paddingBottom: 6,
  },
  waxStageCard: {
    alignItems: 'center',
    padding: 12,
    borderRadius: 16,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: '#D4C2A8',
    gap: 8,
  },
  waxMedallion: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#9E3124',
    borderWidth: 3,
    borderColor: '#C95443',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  waxSealImage: {
    width: 72,
    height: 72,
  },
  waxCrestFallback: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderWidth: 2,
    borderColor: 'rgba(251, 240, 224, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waxCrestNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FBF0E0',
  },
  waxSheenBar: {
    position: 'absolute',
    top: -12,
    bottom: -12,
    width: 24,
    backgroundColor: 'rgba(255, 246, 228, 0.56)',
  },
  selectedTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  selectedMotif: {
    fontSize: 12,
    lineHeight: 17,
    color: '#5C4430',
    textAlign: 'center',
  },
  stampBtn: {
    minHeight: 44,
    width: '100%',
    borderRadius: 12,
    backgroundColor: '#8E2B20',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  stampBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FBF6EC',
  },
  sealGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 6,
  },
  sealTile: {
    width: '31.8%',
    minHeight: 50,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F5EDE0',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  sealTileStamped: {
    borderColor: '#9E3124',
    backgroundColor: '#F6E6DF',
  },
  sealTileSelected: {
    backgroundColor: '#5B4028',
    borderColor: '#5B4028',
  },
  sealTileNum: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  sealTileTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3B2B1B',
  },
  sealTileTextSelected: {
    color: '#FBF6EC',
  },
  postcardList: {
    gap: 8,
  },
  postcardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 8,
    borderRadius: 14,
    backgroundColor: '#F3EAD9',
    borderWidth: 1,
    borderColor: '#D4C2A8',
  },
  postcardThumbFrame: {
    width: 63,
    height: 112,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#EFE4D0',
    borderWidth: 1,
    borderColor: 'rgba(139, 104, 71, 0.35)',
  },
  postcardThumbImage: {
    width: 63,
    height: 112,
  },
  postcardFallbackThumb: {
    width: 63,
    height: 112,
    borderRadius: 8,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  postcardFallbackBg: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  postcardFallbackSeal: {
    width: 44,
    height: 44,
  },
  postcardMeta: {
    flex: 1,
    gap: 3,
  },
  postcardBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7A3E1D',
  },
  postcardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#3B2B1B',
  },
  postcardCaption: {
    fontSize: 11.5,
    lineHeight: 16,
    color: '#5C4430',
  },
  shareTodayBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: '#5B4028',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  shareTodayBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FBF6EC',
  },
});
