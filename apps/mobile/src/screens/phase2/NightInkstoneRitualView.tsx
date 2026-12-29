// Phase 2 밤 비-폼 벼루/한지 리추얼 화면(NightInkstoneRitualView).
// - 0-폼 불변식: 벼루 위 카드 스택 0건 · 선형 진척 바 0건 · 동그라미 라디오 0건 · 검은 풀폭 CTA 0건 · 밤 결제 배너 0건.
// - PIL 실측 좌표 기반 5원석 · 중앙 벼루 1:1 직접 터치(중심 편차 <= 1px, 전 터치 타깃 >= 44×44px).
// - K3 109 위기안전 0ms 동기 fail-closed 가드: 입력/제출 즉시 감지 · 저장 0건 · 차분한 109/1577-0199 한지 카드 노출.
import { useRef, useState } from 'react';
import {
  Image,
  Linking,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerHaptic } from '../../feedback/haptics';
import { getLocale, t, type Locale } from '../../i18n';
import {
  INK_STONE_CATALOG,
  INK_STONE_IDS,
  NIGHT_GRIND_MAX_STROKES,
  NIGHT_WHISPER_MAX_CHARS,
  buildEveningPromptFromPhase1,
  evaluateNightWhisperSafety,
  type InkStoneId,
  type Phase1RaisingState,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import {
  NIGHT_INKWELL_ART_RECT,
  NIGHT_STONE_ART_POINTS,
  PHASE2_PALETTE,
  getPhase2SceneSource,
  mapArtPointToCoverViewport,
} from './phase2Assets';

export interface NightInkstoneRitualViewProps {
  readonly raisingState: Phase1RaisingState;
  readonly selectedStone: InkStoneId;
  readonly initialGrindStrokes?: number;
  readonly initialWhisperText?: string;
  readonly initialShowK3?: boolean;
  readonly quiet?: boolean;
  readonly locale?: Locale;
  readonly onSelectStone: (stoneId: InkStoneId) => void;
  readonly onCompleteRitual: (payload: {
    readonly stoneId: InkStoneId;
    readonly grindStrokes: number;
    readonly whisperText: string;
  }) => void;
  readonly onCrisisTriggered?: () => void;
  readonly onBackToMaru: () => void;
}

const STONE_NAME_KEY: Readonly<Record<InkStoneId, `phase2.stone.${InkStoneId}`>> = {
  ochre: 'phase2.stone.ochre',
  celadon: 'phase2.stone.celadon',
  vermilion: 'phase2.stone.vermilion',
  indigo: 'phase2.stone.indigo',
  silver: 'phase2.stone.silver',
};

const STONE_MOOD_KEY: Readonly<Record<InkStoneId, `phase2.stoneMood.${InkStoneId}`>> = {
  ochre: 'phase2.stoneMood.ochre',
  celadon: 'phase2.stoneMood.celadon',
  vermilion: 'phase2.stoneMood.vermilion',
  indigo: 'phase2.stoneMood.indigo',
  silver: 'phase2.stoneMood.silver',
};

const STONE_HIT_W = 50;
const STONE_HIT_H = 48;

export function NightInkstoneRitualView({
  raisingState,
  selectedStone,
  initialGrindStrokes = 0,
  initialWhisperText = '',
  initialShowK3 = false,
  quiet = false,
  locale,
  onSelectStone,
  onCompleteRitual,
  onCrisisTriggered,
  onBackToMaru,
}: NightInkstoneRitualViewProps) {
  const insets = useSafeAreaInsets();
  const dims = useWindowDimensions();
  const viewportW = dims.width > 0 ? dims.width : 390;
  const viewportH = dims.height > 0 ? dims.height : 844;
  const activeLocale: Locale = locale ?? getLocale();

  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const [grindStrokes, setGrindStrokes] = useState<number>(() =>
    Math.max(0, Math.min(NIGHT_GRIND_MAX_STROKES, Math.floor(initialGrindStrokes))),
  );
  const [whisperDraft, setWhisperDraft] = useState<string>(initialShowK3 ? '' : initialWhisperText);
  const [showK3Overlay, setShowK3Overlay] = useState<boolean>(initialShowK3);
  const lastRubAtRef = useRef<number>(0);

  const eveningPrompt = buildEveningPromptFromPhase1(raisingState, activeLocale, quiet || showK3Overlay);
  const activeStoneSpec = INK_STONE_CATALOG[selectedStone];
  const [washR, washG, washB] = activeStoneSpec.washRgb;

  const inkwellPos = mapArtPointToCoverViewport(NIGHT_INKWELL_ART_RECT, viewportW, viewportH);
  const inkwellW = Math.max(108, Math.round(NIGHT_INKWELL_ART_RECT.widthPx * inkwellPos.scale));
  const inkwellH = Math.max(58, Math.round(NIGHT_INKWELL_ART_RECT.heightPx * inkwellPos.scale));

  const triggerK3Guard = () => {
    setWhisperDraft('');
    setShowK3Overlay(true);
    onCrisisTriggered?.();
  };

  const handleGrindInk = () => {
    if (showK3Overlay) return;
    triggerHaptic('pet');
    setGrindStrokes((prev) => Math.min(NIGHT_GRIND_MAX_STROKES, prev + 1));
  };

  const handleInkwellRub = () => {
    const nowMs = Date.now();
    if (nowMs - lastRubAtRef.current < 320) return;
    lastRubAtRef.current = nowMs;
    handleGrindInk();
  };

  const handleSelectStone = (stoneId: InkStoneId) => {
    if (showK3Overlay) return;
    triggerHaptic('pet');
    onSelectStone(stoneId);
  };

  const handleChangeWhisper = (nextText: string) => {
    // 0ms 동기 K3 위기안전 fail-closed 검사(저장 0건)
    const crisis = evaluateNightWhisperSafety(nextText);
    if (crisis.triggered) {
      triggerK3Guard();
      return;
    }
    setWhisperDraft(nextText.slice(0, NIGHT_WHISPER_MAX_CHARS));
  };

  const handleSubmitSeal = () => {
    const volatileText = whisperDraft.trim();
    const crisis = evaluateNightWhisperSafety(volatileText);
    if (crisis.triggered) {
      triggerK3Guard();
      return;
    }
    triggerHaptic('meal');
    onCompleteRitual({
      stoneId: selectedStone,
      grindStrokes: Math.max(1, grindStrokes),
      whisperText: volatileText,
    });
  };

  const handleK3Return = () => {
    setWhisperDraft('');
    setShowK3Overlay(false);
    onBackToMaru();
  };

  return (
    <View style={styles.root} testID="phase2-night-ritual-view">
      <Image
        source={getPhase2SceneSource('night_ritual')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 상단 최소 이중 먹선 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-ritual-top-hud">
        <View style={styles.topRibbonOuter}>
          <View style={styles.topRibbonInner}>
            <Pressable
              onPress={() => {
                triggerHaptic('pet');
                onBackToMaru();
              }}
              style={styles.backBtn}
              accessibilityRole="button"
              accessibilityLabel={t('phase1.common.backMaru')}
              testID="phase2-ritual-back-maru"
            >
              <KText style={styles.backBtnText}>{t('phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.topCenterCol}>
              <KText style={styles.eveningContextText} numberOfLines={1} testID="phase2-evening-context">
                {eveningPrompt}
              </KText>
              <View style={styles.stoneStatusRow}>
                <KText
                  style={[styles.stoneMoodText, { color: activeStoneSpec.inkHex }]}
                  numberOfLines={1}
                  testID="phase2-selected-stone-label"
                >
                  {t(STONE_MOOD_KEY[selectedStone])}
                </KText>
                {/* 3단계 먹번짐 유기적 먹방울 표식 (선형 진척 바 0건) */}
                <View style={styles.inkDropRow} testID="phase2-grind-drops">
                  {[1, 2, 3].map((step) => {
                    const filled = grindStrokes >= step;
                    return (
                      <View
                        key={step}
                        style={[
                          styles.inkDropGlyph,
                          filled
                            ? { backgroundColor: activeStoneSpec.inkHex, borderColor: activeStoneSpec.inkHex }
                            : styles.inkDropEmpty,
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>

      {/* 중앙 벼루 먹물 직접 탭/문지르기 히트박스 + 3단계 반투명 방사형 수채 먹번짐 */}
      <Pressable
        onPress={handleGrindInk}
        onResponderMove={handleInkwellRub}
        style={[
          styles.inkwellHitbox,
          {
            left: Math.round(inkwellPos.x - inkwellW / 2),
            top: Math.round(inkwellPos.y - inkwellH / 2),
            width: inkwellW,
            height: inkwellH,
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={t('phase2.ritual.inkwellA11y', { count: grindStrokes })}
        testID="phase2-inkwell-hitbox"
      >
        {grindStrokes >= 1 && (
          <View
            pointerEvents="none"
            style={[
              styles.inkWashCore,
              {
                backgroundColor: `rgba(${washR}, ${washG}, ${washB}, 0.34)`,
              },
            ]}
            testID="phase2-inkwell-wash-1"
          />
        )}
        {grindStrokes >= 2 && (
          <View
            pointerEvents="none"
            style={[
              styles.inkWashMid,
              {
                backgroundColor: `rgba(${washR}, ${washG}, ${washB}, 0.24)`,
              },
            ]}
            testID="phase2-inkwell-wash-2"
          />
        )}
        {grindStrokes >= 3 && (
          <View
            pointerEvents="none"
            style={[
              styles.inkWashOuter,
              {
                backgroundColor: `rgba(${washR}, ${washG}, ${washB}, 0.18)`,
              },
            ]}
            testID="phase2-inkwell-wash-3"
          />
        )}
      </Pressable>

      {/* 5개 천연 안료 원석 직접 투명 히트박스(>=44×44px, 실측 중심 1:1 정합) + 하단 1줄 작은 먹글씨 라벨 */}
      {INK_STONE_IDS.map((stoneId) => {
        const pt = mapArtPointToCoverViewport(NIGHT_STONE_ART_POINTS[stoneId], viewportW, viewportH);
        const isSelected = stoneId === selectedStone;
        const stoneName = t(STONE_NAME_KEY[stoneId]);
        return (
          <View key={stoneId} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <Pressable
              onPress={() => handleSelectStone(stoneId)}
              style={[
                styles.stoneHitbox,
                {
                  left: Math.round(pt.x - STONE_HIT_W / 2),
                  top: Math.round(pt.y - STONE_HIT_H / 2),
                  width: STONE_HIT_W,
                  height: STONE_HIT_H,
                },
              ]}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={t('phase2.ritual.stoneA11y', { stone: stoneName })}
              testID={`phase2-stone-${stoneId}`}
            />
            <View
              pointerEvents="none"
              style={[
                styles.stoneLabelAnchor,
                {
                  left: Math.round(pt.x - 27),
                  top: Math.round(pt.y + 24),
                },
              ]}
            >
              <KText
                style={[styles.stoneLabelText, isSelected && styles.stoneLabelTextActive]}
                numberOfLines={1}
              >
                {stoneName}
              </KText>
              {isSelected && <View style={styles.stoneUnderline} testID={`phase2-stone-underline-${stoneId}`} />}
            </View>
          </View>
        );
      })}

      {/* 하단 0-폼 한지 한 줄 기록 띠 + 우측 주홍 낙관 '남기기' (bottom >= 38px · 5원석/벼루/몽망이 0px 가림) */}
      {!showK3Overlay && (
        <View style={[styles.bottomStripWrap, { bottom: bottomOffset }]} testID="phase2-ritual-bottom">
          <View style={styles.bottomStripRow}>
            <View style={styles.inputRibbonOuter}>
              <View style={styles.inputRibbonInner}>
                <TextInput
                  value={whisperDraft}
                  onChangeText={handleChangeWhisper}
                  placeholder={t('phase2.ritual.whisperPlaceholder')}
                  placeholderTextColor={PHASE2_PALETTE.inkPlaceholder}
                  maxLength={NIGHT_WHISPER_MAX_CHARS}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmitSeal}
                  style={styles.whisperInput}
                  accessibilityLabel={t('phase2.ritual.whisperA11y')}
                  testID="phase2-whisper-input"
                />
              </View>
            </View>

            <Pressable
              onPress={handleSubmitSeal}
              style={styles.sealSubmitBtn}
              accessibilityRole="button"
              accessibilityLabel={t('phase2.ritual.sealSubmitA11y')}
              testID="phase2-seal-submit"
            >
              <View style={styles.sealInnerBorder}>
                <KText style={styles.sealText} serif="title">
                  {t('phase2.ritual.sealSubmit')}
                </KText>
              </View>
            </Pressable>
          </View>
        </View>
      )}

      {/* K3 109 위기안전 fail-closed 한지 오버레이 (저장 0건 · 감탄부호/설교/밝은 캐릭터 대사 0건) */}
      {showK3Overlay && (
        <View style={styles.k3Backdrop} testID="phase2-k3-safety-card" accessibilityViewIsModal>
          <View style={styles.k3CardOuter}>
            <View style={styles.k3CardInner}>
              <KText style={styles.k3Title} serif="title">
                {t('phase2.k3.title')}
              </KText>
              <KText style={styles.k3Body}>{t('phase2.k3.body')}</KText>

              <View style={styles.k3Actions}>
                <Pressable
                  onPress={() => void Linking.openURL('tel:109')}
                  style={styles.k3PrimaryBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase2.k3.call109', { num: '109' })}
                  testID="phase2-k3-call-109"
                >
                  <KText style={styles.k3PrimaryText}>{t('phase2.k3.call109', { num: '109' })}</KText>
                </Pressable>

                <Pressable
                  onPress={() => void Linking.openURL('tel:15770199')}
                  style={styles.k3SecondaryBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase2.k3.call1577', { num: '1577-0199' })}
                  testID="phase2-k3-call-1577"
                >
                  <KText style={styles.k3SecondaryText}>{t('phase2.k3.call1577', { num: '1577-0199' })}</KText>
                </Pressable>

                <Pressable
                  onPress={handleK3Return}
                  style={styles.k3ReturnBtn}
                  accessibilityRole="button"
                  accessibilityLabel={t('phase2.k3.returnMaru')}
                  testID="phase2-k3-return-maru"
                >
                  <KText style={styles.k3ReturnText}>{t('phase2.k3.returnMaru')}</KText>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: PHASE2_PALETTE.hanjiBg,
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
  topRibbonWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
  },
  topRibbonOuter: {
    backgroundColor: PHASE2_PALETTE.hanjiRibbon,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 3,
  },
  topRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  backBtn: {
    minWidth: 44,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderRightColor: PHASE2_PALETTE.inkRule,
  },
  backBtnText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  topCenterCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  eveningContextText: {
    fontFamily: SERIF,
    fontSize: 13,
    color: PHASE2_PALETTE.ink,
    letterSpacing: track.serif(13),
  },
  stoneStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stoneMoodText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
  },
  inkDropRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inkDropGlyph: {
    width: 7,
    height: 7,
    borderRadius: 4,
    borderWidth: 1,
  },
  inkDropEmpty: {
    backgroundColor: 'transparent',
    borderColor: PHASE2_PALETTE.inkRule,
  },
  inkwellHitbox: {
    position: 'absolute',
    zIndex: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 28,
  },
  inkWashCore: {
    position: 'absolute',
    width: 44,
    height: 24,
    borderRadius: 22,
  },
  inkWashMid: {
    position: 'absolute',
    width: 74,
    height: 36,
    borderRadius: 36,
  },
  inkWashOuter: {
    position: 'absolute',
    width: 96,
    height: 46,
    borderRadius: 48,
  },
  stoneHitbox: {
    position: 'absolute',
    zIndex: 5,
    backgroundColor: 'transparent',
  },
  stoneLabelAnchor: {
    position: 'absolute',
    width: 54,
    alignItems: 'center',
    zIndex: 5,
    gap: 2,
  },
  stoneLabelText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
    textAlign: 'center',
  },
  stoneLabelTextActive: {
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  stoneUnderline: {
    width: 24,
    height: 2,
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 1,
  },
  bottomStripWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
  },
  bottomStripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  inputRibbonOuter: {
    flex: 1,
    minHeight: 52,
    backgroundColor: PHASE2_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 2,
    justifyContent: 'center',
  },
  inputRibbonInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 12,
    minHeight: 46,
    justifyContent: 'center',
  },
  whisperInput: {
    fontFamily: SERIF,
    fontSize: 14,
    color: PHASE2_PALETTE.ink,
    paddingVertical: 8,
    minHeight: 44,
  },
  sealSubmitBtn: {
    width: 52,
    height: 52,
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 4,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealInnerBorder: {
    width: '100%',
    height: '100%',
    borderRadius: 2,
    borderWidth: 1,
    borderColor: PHASE2_PALETTE.sealBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sealText: {
    fontFamily: SERIF,
    fontSize: 12,
    fontWeight: '700',
    color: PHASE2_PALETTE.sealText,
    letterSpacing: track.serif(12),
  },
  k3Backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: PHASE2_PALETTE.k3Backdrop,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    zIndex: 20,
  },
  k3CardOuter: {
    width: '100%',
    maxWidth: 348,
    backgroundColor: PHASE2_PALETTE.hanjiOverlay,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 4,
  },
  k3CardInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 18,
    paddingVertical: 20,
    gap: 12,
  },
  k3Title: {
    fontFamily: SERIF,
    fontSize: 17,
    color: PHASE2_PALETTE.ink,
    letterSpacing: track.serif(17),
  },
  k3Body: {
    fontFamily: SANS,
    fontSize: 13,
    lineHeight: 20,
    color: PHASE2_PALETTE.inkSub,
  },
  k3Actions: {
    gap: 8,
    marginTop: 4,
  },
  k3PrimaryBtn: {
    minHeight: 46,
    backgroundColor: PHASE2_PALETTE.k3PrimaryBg,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 3,
  },
  k3PrimaryText: {
    fontFamily: SANS,
    fontSize: 14,
    fontWeight: '700',
    color: PHASE2_PALETTE.k3PrimaryText,
  },
  k3SecondaryBtn: {
    minHeight: 46,
    backgroundColor: PHASE2_PALETTE.k3SecondaryBg,
    borderWidth: 1,
    borderColor: PHASE2_PALETTE.k3SecondaryBorder,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 14,
    borderRadius: 3,
  },
  k3SecondaryText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  k3ReturnBtn: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  k3ReturnText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
    textDecorationLine: 'underline',
  },
});
