// 기둥 B: 3초 5색 기분 먹물 시트(MoodInkSheet) — 한지·먹물 정갈 크래프트(Stoic · Muji · Toss 수준).
// - 3+2 비대칭 그리드 · 플라스틱 3D 버튼 · 원형 한 글자 배지 · 4px 검은 링 · 방어 문구 0%.
// - 5개 모두 완전 동일 폭·높이 1열 5행 한지 먹물 카드 + 97종 정품 데이터팩 moodBridges 25종 직접 연동.
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { sound } from '../../audio/sound';
import {
  MOOD_ORDER,
  pickMoodBridgeById,
  type MongMoodId,
} from '../../content/daytimeContent';
import { selectDayMoodInk, useDayStudio } from '../../dayStudio/dayStudioStore';
import { t } from '../../i18n';
import { useLocale } from '../../i18n/react';
import { PlushMongmangi } from '../../render/PlushMongmangi';
import { BottomSheet } from '../../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../../ui/type';
import { HanjiCard, MONG_COLORS, MoodChip, SealChip, TactileButton } from '../../ui/v2';

export function MoodInkSheet({
  visible,
  nowMs,
  onClose,
}: {
  visible: boolean;
  nowMs: number;
  onClose: () => void;
}) {
  const locale = useLocale();
  const { width } = useWindowDimensions();
  const fs = useFontScale();
  const studio = useDayStudio();
  const [picked, setPicked] = useState<MongMoodId>(studio.moodInk?.moodId ?? 'calm');
  const [bounce, setBounce] = useState(0);

  const bridge = pickMoodBridgeById(picked, nowMs, locale);

  const handleSelect = (moodId: MongMoodId) => {
    setPicked(moodId);
    setBounce((n) => n + 1);
    selectDayMoodInk(moodId, nowMs);
    sound.play('inkDropLand');
  };

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('dayStudio.mood.title')}
      theme="day"
      contentContainerStyle={styles.content}
      testID="mood-ink-sheet"
    >
      {/* 상단 몽망이 3D 플러시 + 안내 */}
      <HanjiCard style={styles.heroCard}>
        <View style={[styles.heroRow, fs >= 1.7 && width < 360 && styles.heroRowStacked]}>
          <View style={styles.avatarBox}>
            <PlushMongmangi pose="07-ink-cheer" size={64} bounceKey={bounce} groundShadow={false} testID="mood-mong-plush" />
          </View>
          <View style={styles.heroCopy}>
            <KText style={styles.heroTitle} serif="title">
              {t('dayStudio.mood.heroTitle')}
            </KText>
            <KText style={styles.heroSub}>{t('dayStudio.mood.heroSub')}</KText>
          </View>
        </View>
      </HanjiCard>

      {/* 5색 한지 먹물 균등 1열 5행 리스트 (동일 폭·동일 높이, 비대칭 0%) */}
      <HanjiCard style={styles.stampsCard} testID="mood-ink-list-card">
        <View style={styles.stampsHead}>
          <KText style={styles.secTitle} serif="title">
            {t('dayStudio.mood.gridTitle')}
          </KText>
          <KText style={styles.secHint}>{t('dayStudio.mood.gridHint')}</KText>
        </View>
        <View style={styles.moodList} accessibilityRole="radiogroup" testID="mood-ink-uniform-list">
          {MOOD_ORDER.map((m) => (
            <MoodChip
              key={m}
              moodId={m}
              selected={picked === m}
              onPress={handleSelect}
            />
          ))}
        </View>
        <View style={styles.ackBox} testID="mood-day-ack">
          <KText style={styles.ackText} serif="title">
            {bridge.dayAck}
          </KText>
        </View>
      </HanjiCard>

      {/* 밤 한 마디 & 내일 아침 한지 두루마리 연결 미리보기 */}
      <HanjiCard tone="night" style={styles.bridgeCard} testID="mood-bridge-preview">
        <View style={styles.bridgeHead}>
          <SealChip label={t('dayStudio.mood.bridgeTag')} tone="night" />
        </View>
        <KText style={styles.bridgeLabel}>{t('dayStudio.mood.nightLabel')}</KText>
        <KText style={styles.bridgeLine} serif="title">
          {bridge.nightWhisper}
        </KText>
        <KText style={styles.bridgeLabel}>{t('dayStudio.mood.chipsLabel')}</KText>
        <View style={styles.wordChipsRow}>
          {bridge.suggestedWordChips.map((chip) => (
            <View key={chip} style={styles.wordChip}>
              <KText style={styles.wordChipText}>{chip}</KText>
            </View>
          ))}
        </View>
        <View style={styles.morningPreview}>
          <KText style={styles.morningLabel}>{t('dayStudio.mood.morningLabel')}</KText>
          <KText style={styles.morningText} serif="title">
            {bridge.morningHanjiScroll}
          </KText>
        </View>
      </HanjiCard>

      <TactileButton
        label={t('dayStudio.mood.applyBtn')}
        tone="seal"
        onPress={() => {
          selectDayMoodInk(picked, nowMs);
          onClose();
        }}
        testID="mood-apply-btn"
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 6, paddingBottom: 28, gap: 12 },
  heroCard: { padding: 12 },
  heroRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  heroRowStacked: { flexDirection: 'column', alignItems: 'flex-start' },
  avatarBox: {
    width: 68,
    height: 68,
    borderRadius: 16,
    backgroundColor: MONG_COLORS.hanjiBase,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCopy: { flex: 1, gap: 4 },
  heroTitle: {
    fontFamily: SERIF,
    fontSize: 16,
    lineHeight: 22,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(16),
  },
  heroSub: { fontFamily: SANS, fontSize: 12, lineHeight: 17.5, color: MONG_COLORS.inkSecondary },
  stampsCard: { gap: 10 },
  stampsHead: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 6 },
  secTitle: { fontFamily: SERIF, fontSize: 15, color: MONG_COLORS.inkPrimary, flexShrink: 1 },
  secHint: { fontFamily: SANS, fontSize: 11.5, color: MONG_COLORS.inkSecondary },
  moodList: { gap: 8 },
  ackBox: {
    marginTop: 2,
    paddingHorizontal: 13,
    paddingVertical: 11,
    borderRadius: 14,
    backgroundColor: MONG_COLORS.hanjiBase,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.28)',
  },
  ackText: { fontFamily: SERIF, fontSize: 13.5, lineHeight: 20, color: MONG_COLORS.inkPrimary },
  bridgeCard: { gap: 8, backgroundColor: '#161F35', borderColor: 'rgba(255, 255, 255, 0.08)' },
  bridgeHead: { flexDirection: 'row', alignItems: 'center' },
  bridgeLabel: { fontFamily: SANS, fontSize: 11, color: MONG_COLORS.nightGold, fontWeight: '700' },
  bridgeLine: { fontFamily: SERIF, fontSize: 14, lineHeight: 21, color: MONG_COLORS.nightText },
  wordChipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  wordChip: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.09)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
  },
  wordChipText: { fontFamily: SANS, fontSize: 12, fontWeight: '700', color: MONG_COLORS.nightText },
  morningPreview: {
    marginTop: 4,
    padding: 11,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    gap: 3,
  },
  morningLabel: { fontFamily: SANS, fontSize: 11, color: MONG_COLORS.nightGold },
  morningText: { fontFamily: SERIF, fontSize: 13, lineHeight: 19, color: MONG_COLORS.nightText },
});
