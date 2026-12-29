// Phase 2 달빛 한옥 휴식 · 한지 기록 화면(NightHanjiSlumberView).
// - 풀블리드 night-hanji-slumber.jpg(19.5:9) 위에 상단 한지 리본(top >= 58px) + 하단 반투명 한지 두루마리 패널(bottom >= 38px).
// - 3종 밤 소리 0-폼 텍스트 토글(고요 · 처마 빗소리 · 대숲 바람, 각 >= 44px, 결제 배너 0건) + 우측 주홍 낙관 '마루'.
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { triggerHaptic } from '../../feedback/haptics';
import { getLocale, t, type Locale } from '../../i18n';
import {
  INK_STONE_CATALOG,
  NIGHT_AMBIENT_IDS,
  buildEveningShortSummaryFromPhase1,
  type InkStoneId,
  type NightAmbientId,
  type NightRitualEntry,
  type Phase1RaisingState,
} from '../../raising';
import { KText, SANS, SERIF, track } from '../../ui/type';
import { PHASE2_PALETTE, getPhase2SceneSource } from './phase2Assets';

export interface NightHanjiSlumberViewProps {
  readonly raisingState: Phase1RaisingState;
  readonly entry: NightRitualEntry;
  readonly quiet?: boolean;
  readonly locale?: Locale;
  readonly onSelectAmbient: (ambientId: NightAmbientId) => void;
  readonly onBackToMaru: () => void;
}

const STONE_MOOD_KEY: Readonly<Record<InkStoneId, `phase2.stoneMood.${InkStoneId}`>> = {
  ochre: 'phase2.stoneMood.ochre',
  celadon: 'phase2.stoneMood.celadon',
  vermilion: 'phase2.stoneMood.vermilion',
  indigo: 'phase2.stoneMood.indigo',
  silver: 'phase2.stoneMood.silver',
};

const AMBIENT_KEY: Readonly<Record<NightAmbientId, `phase2.slumber.ambient.${NightAmbientId}`>> = {
  quiet: 'phase2.slumber.ambient.quiet',
  eaves_rain: 'phase2.slumber.ambient.eaves_rain',
  bamboo_wind: 'phase2.slumber.ambient.bamboo_wind',
};

export function NightHanjiSlumberView({
  raisingState,
  entry,
  quiet = false,
  locale,
  onSelectAmbient,
  onBackToMaru,
}: NightHanjiSlumberViewProps) {
  const insets = useSafeAreaInsets();
  const activeLocale: Locale = locale ?? getLocale();
  const topOffset = Math.max(insets.top + 10, 58);
  const bottomOffset = Math.max(insets.bottom + 14, 38);

  const stoneSpec = INK_STONE_CATALOG[entry.stoneId];
  const daySummary = quiet
    ? t('phase2.slumber.quietSummary')
    : t('phase2.slumber.dayPrefix', {
        summary: buildEveningShortSummaryFromPhase1(raisingState, activeLocale, false),
      });

  const displayWhisper =
    quiet || !entry.whisperText.trim()
      ? t('phase2.slumber.emptyWhisper')
      : entry.whisperText.trim();

  return (
    <View style={styles.root} testID="phase2-night-slumber-view">
      <Image
        source={getPhase2SceneSource('night_slumber')}
        style={styles.sceneBg}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 상단 한지 리본 (top >= 58px) */}
      <View style={[styles.topRibbonWrap, { top: topOffset }]} testID="phase2-slumber-top-hud">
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
              testID="phase2-slumber-back-maru"
            >
              <KText style={styles.backBtnText}>{t('phase1.common.backMaru')}</KText>
            </Pressable>

            <View style={styles.topCenterCol}>
              <KText style={styles.daySummaryText} numberOfLines={1} testID="phase2-slumber-day-summary">
                {daySummary}
              </KText>
            </View>

            <View
              style={[styles.stoneStamp, { borderColor: stoneSpec.inkHex }]}
              testID="phase2-slumber-stone-stamp"
            >
              <KText style={[styles.stoneStampText, { color: stoneSpec.inkHex }]} numberOfLines={1}>
                {t(STONE_MOOD_KEY[entry.stoneId])}
              </KText>
            </View>
          </View>
        </View>
      </View>

      {/* 하단 반투명 한지 두루마리 패널 (bottom >= 38px) */}
      <View style={[styles.bottomWrap, { bottom: bottomOffset }]} testID="phase2-slumber-bottom">
        <View style={styles.scrollOuter}>
          <View style={styles.scrollInner}>
            <View style={styles.whisperRow}>
              <View style={[styles.whisperAccent, { backgroundColor: stoneSpec.inkHex }]} />
              <KText
                style={styles.whisperLine}
                serif="title"
                numberOfLines={2}
                testID="phase2-slumber-whisper-text"
              >
                {displayWhisper}
              </KText>

              <Pressable
                onPress={() => {
                  triggerHaptic('meal');
                  onBackToMaru();
                }}
                style={styles.sealMaruBtn}
                accessibilityRole="button"
                accessibilityLabel={t('phase2.slumber.sealMaruA11y')}
                testID="phase2-slumber-seal-maru"
              >
                <View style={styles.sealInnerBorder}>
                  <KText style={styles.sealText} serif="title">
                    {t('phase1.common.backMaru')}
                  </KText>
                </View>
              </Pressable>
            </View>

            {/* 3종 밤 소리 0-폼 텍스트 토글 (각 >= 44px, 결제 배너 0건) */}
            <View style={styles.ambientRow} testID="phase2-slumber-ambient-row">
              {NIGHT_AMBIENT_IDS.map((ambientId, idx) => {
                const selected = entry.ambientId === ambientId;
                return (
                  <View key={ambientId} style={styles.ambientSlot}>
                    {idx > 0 && <View style={styles.ambientDivider} />}
                    <Pressable
                      onPress={() => {
                        triggerHaptic('pet');
                        onSelectAmbient(ambientId);
                      }}
                      style={styles.ambientBtn}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      accessibilityLabel={t(AMBIENT_KEY[ambientId])}
                      testID={`phase2-ambient-${ambientId}`}
                    >
                      <KText style={[styles.ambientText, selected && styles.ambientTextActive]} numberOfLines={1}>
                        {t(AMBIENT_KEY[ambientId])}
                      </KText>
                      {selected && <View style={styles.ambientUnderline} />}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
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
    gap: 8,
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
  },
  daySummaryText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
  },
  stoneStamp: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 2,
    flexShrink: 0,
  },
  stoneStampText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '700',
  },
  bottomWrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 6,
  },
  scrollOuter: {
    backgroundColor: PHASE2_PALETTE.hanjiSolid,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: PHASE2_PALETTE.inkRule,
    paddingVertical: 3,
  },
  scrollInner: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: PHASE2_PALETTE.inkRuleSoft,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 8,
  },
  whisperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  whisperAccent: {
    width: 3,
    alignSelf: 'stretch',
    borderRadius: 1,
  },
  whisperLine: {
    flex: 1,
    fontFamily: SERIF,
    fontSize: 15,
    lineHeight: 22,
    color: PHASE2_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  sealMaruBtn: {
    width: 48,
    height: 48,
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 4,
    padding: 3,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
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
    fontSize: 13,
    fontWeight: '700',
    color: PHASE2_PALETTE.sealText,
    letterSpacing: track.serif(13),
  },
  ambientRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: PHASE2_PALETTE.inkRuleSoft,
  },
  ambientSlot: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ambientDivider: {
    width: 1,
    height: 18,
    backgroundColor: PHASE2_PALETTE.inkRule,
  },
  ambientBtn: {
    flex: 1,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 3,
  },
  ambientText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: PHASE2_PALETTE.inkSub,
  },
  ambientTextActive: {
    fontWeight: '700',
    color: PHASE2_PALETTE.ink,
  },
  ambientUnderline: {
    width: 24,
    height: 2,
    backgroundColor: PHASE2_PALETTE.seal,
    borderRadius: 1,
  },
});
