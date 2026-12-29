// Stage A 모듈 ⑤ 홈 화면 한지 위젯 (2×2 · 4×2) 프리뷰 카드 + D7 폭솜 밀랍 봉투 비밀 편지.
// - WORLD-STORY-BIBLE.md 직연동: 절기 한 줄(<=20자), 오늘의 먹빛, 아침 06:30 엽서 도착 표식.
// - 폭솜 정면 왼쪽 귀 접힘 불변(scaleX >= 0), UFO 원반 0%, R11 무추적(스트릭·수면시간 0%).
import { useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import {
  BIBLE_PALETTE,
  SECRET_LETTER_D07,
  SECRET_LETTER_D14,
  getPostcardArtSource,
  type InkMoodId,
  type PostcardId,
} from '../data/worldBible';
import { triggerHaptic } from '../feedback/haptics';
import { t } from '../i18n';
import { MungsilFriendPlush, PlushMongmangi } from '../render/PlushMongmangi';
import { KText, SANS, SERIF, track } from '../ui/type';
import { buildStageAWidgetSnapshot } from './stageAWidget';

export interface HomeWidgetPreviewCardProps {
  readonly nowMs: number;
  readonly activeMood: InkMoodId;
  readonly latestCardId?: PostcardId;
  readonly initialLetterOpen?: 'd07' | 'd14' | null;
}

export function HomeWidgetPreviewCard({
  nowMs,
  activeMood,
  latestCardId = 'card_07',
  initialLetterOpen = null,
}: HomeWidgetPreviewCardProps) {
  const [nightPreview, setNightPreview] = useState(false);
  const [openLetter, setOpenLetter] = useState<'d07' | 'd14' | null>(initialLetterOpen);

  const snap2x2 = buildStageAWidgetSnapshot({
    size: '2x2',
    nowMs,
    inkMoodId: activeMood,
    forceNight: nightPreview,
    forcePostcardReady: true,
  });

  const snap4x2 = buildStageAWidgetSnapshot({
    size: '4x2',
    nowMs,
    inkMoodId: activeMood,
    forceNight: nightPreview,
    forcePostcardReady: true,
  });

  const d07Branch = SECRET_LETTER_D07.moodBranches[activeMood];

  return (
    <View style={styles.root} testID="stage-a-widget-and-letter">
      {/* 상단 위젯 헤더 + 낮/밤 한지 전환 */}
      <View style={styles.sectionHeader}>
        <View style={styles.sectionTitleWrap}>
          <KText style={styles.sectionTitle}>{t('stageA.album.widgetSectionTitle')}</KText>
          <KText style={styles.sectionSub}>{t('stageA.album.widgetSectionSub')}</KText>
        </View>
        <Pressable
          onPress={() => {
            triggerHaptic('pet');
            setNightPreview((v) => !v);
          }}
          style={styles.modeToggleBtn}
          accessibilityRole="button"
          accessibilityLabel={nightPreview ? t('stageA.widget.modeDay') : t('stageA.widget.modeNight')}
          testID="widget-mode-toggle"
        >
          <KText style={styles.modeToggleText}>
            {nightPreview ? t('stageA.widget.modeDay') : t('stageA.widget.modeNight')}
          </KText>
        </Pressable>
      </View>

      {/* 2×2 & 4×2 실구동 위젯 프리뷰 */}
      <View style={styles.widgetRow}>
        {/* 2×2 위젯 */}
        <View
          style={[
            styles.widget2x2,
            {
              backgroundColor: snap2x2.bgHex,
              borderColor: snap2x2.isNight ? 'rgba(246,241,231,0.16)' : 'rgba(110,75,46,0.20)',
            },
          ]}
          testID="home-widget-2x2"
        >
          <View style={styles.widgetTopMeta}>
            <View style={[styles.inkDot, { backgroundColor: snap2x2.inkMoodHex }]} />
            <KText style={[styles.widgetMicro, { color: snap2x2.subTextHex }]}>
              {snap2x2.solarTermName}
            </KText>
            {snap2x2.morningPostcardReady && <View style={styles.arrivalSealDot} />}
          </View>
          <View style={styles.widgetMongCenter}>
            <PlushMongmangi
              pose={snap2x2.isNight ? '08-night-sleep' : '01-idle-welcome'}
              size={72}
              breathing={false}
              nightGlow={snap2x2.isNight}
              groundShadow={false}
            />
          </View>
          <KText style={[styles.widgetLabel, { color: snap2x2.textHex }]} numberOfLines={1}>
            {snap2x2.inkMoodName}
          </KText>
          <KText style={[styles.widgetSizeCaption, { color: snap2x2.subTextHex }]}>
            {t('stageA.widget.size2x2')}
          </KText>
        </View>

        {/* 4×2 위젯 */}
        <View
          style={[
            styles.widget4x2,
            {
              backgroundColor: snap4x2.bgHex,
              borderColor: snap4x2.isNight ? 'rgba(246,241,231,0.16)' : 'rgba(110,75,46,0.20)',
            },
          ]}
          testID="home-widget-4x2"
        >
          <View style={styles.widget4x2Left}>
            <View style={styles.widgetTopMeta}>
              <View style={[styles.inkDot, { backgroundColor: snap4x2.inkMoodHex }]} />
              <KText style={[styles.widgetMicro, { color: snap4x2.subTextHex }]}>
                {`${snap4x2.solarTermName} · ${snap4x2.inkMoodName}`}
              </KText>
            </View>
            <KText style={[styles.widget4x2Line, { color: snap4x2.textHex }]} numberOfLines={2}>
              {snap4x2.solarTermLine}
            </KText>
            {snap4x2.morningPostcardReady && (
              <View style={styles.arrivalTag}>
                <View style={styles.arrivalSealDot} />
                <KText style={styles.arrivalTagText}>{t('stageA.widget.postcardReady')}</KText>
              </View>
            )}
          </View>
          <Image
            source={getPostcardArtSource(latestCardId)}
            style={styles.widget4x2Thumb}
            resizeMode="cover"
          />
        </View>
      </View>

      {/* D7 폭솜 밀랍 봉투 비밀 편지 카드 */}
      <View style={styles.envelopeCard} testID="poksom-wax-envelope-card">
        <View style={styles.envelopeTopRow}>
          <MungsilFriendPlush friendId="poksom" size={62} groundShadow={false} />
          <View style={styles.envelopeMeta}>
            <KText style={styles.envelopeTitle}>{t('stageA.album.letterBannerTitle')}</KText>
            <KText style={styles.envelopeSub}>{t('stageA.album.letterBannerSub')}</KText>
          </View>
          <View style={styles.waxSeal}>
            <KText style={styles.waxSealText}>{t('stageA.album.sealText')}</KText>
          </View>
        </View>

        <View style={styles.envelopeBtnRow}>
          <Pressable
            onPress={() => {
              triggerHaptic('postcardShare');
              setOpenLetter((cur) => (cur === 'd07' ? null : 'd07'));
            }}
            style={styles.openLetterPrimary}
            accessibilityRole="button"
            accessibilityLabel={t('stageA.album.letterOpenBtn')}
            testID="open-d07-letter-btn"
          >
            <KText style={styles.openLetterPrimaryText}>{t('stageA.album.letterOpenBtn')}</KText>
          </Pressable>
          <Pressable
            onPress={() => {
              triggerHaptic('meal');
              setOpenLetter((cur) => (cur === 'd14' ? null : 'd14'));
            }}
            style={styles.openLetterSecondary}
            accessibilityRole="button"
            accessibilityLabel={t('stageA.album.letterD14Btn')}
            testID="open-d14-letter-btn"
          >
            <KText style={styles.openLetterSecondaryText}>{t('stageA.album.letterD14Btn')}</KText>
          </Pressable>
        </View>

        {openLetter === 'd07' && (
          <View style={styles.letterPaper} testID="secret-letter-d07-body">
            <KText style={styles.letterHeading}>{SECRET_LETTER_D07.envelopeTitle}</KText>
            <KText style={styles.letterParagraph}>{SECRET_LETTER_D07.opening}</KText>
            <View style={styles.letterBranchBox}>
              <KText style={styles.letterBranchText}>{d07Branch}</KText>
            </View>
            <KText style={styles.letterClosing}>{SECRET_LETTER_D07.closing}</KText>
          </View>
        )}

        {openLetter === 'd14' && (
          <View style={styles.letterPaper} testID="secret-letter-d14-body">
            <KText style={styles.letterHeading}>{SECRET_LETTER_D14.envelopeTitle}</KText>
            <KText style={styles.letterParagraph}>{SECRET_LETTER_D14.body}</KText>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  sectionTitleWrap: {
    flex: 1,
    gap: 3,
  },
  sectionTitle: {
    fontFamily: SERIF,
    fontSize: 17,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(17),
  },
  sectionSub: {
    fontFamily: SANS,
    fontSize: 12,
    lineHeight: 18,
    color: '#5E554B',
  },
  modeToggleBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
  },
  modeToggleText: {
    fontFamily: SANS,
    fontSize: 12,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  widgetRow: {
    flexDirection: 'row',
    gap: 10,
  },
  widget2x2: {
    width: 132,
    minHeight: 148,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    justifyContent: 'space-between',
  },
  widget4x2: {
    flex: 1,
    minHeight: 148,
    borderRadius: 20,
    padding: 12,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  widgetTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  inkDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  widgetMicro: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  arrivalSealDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: BIBLE_PALETTE.seal,
  },
  widgetMongCenter: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  widgetLabel: {
    fontFamily: SERIF,
    fontSize: 13,
    textAlign: 'center',
  },
  widgetSizeCaption: {
    fontFamily: SANS,
    fontSize: 10,
    textAlign: 'center',
  },
  widget4x2Left: {
    flex: 1,
    gap: 8,
    justifyContent: 'space-between',
  },
  widget4x2Line: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 19,
  },
  arrivalTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  arrivalTagText: {
    fontFamily: SANS,
    fontSize: 11,
    fontWeight: '600',
    color: BIBLE_PALETTE.seal,
  },
  widget4x2Thumb: {
    width: 58,
    height: 98,
    borderRadius: 10,
  },
  envelopeCard: {
    backgroundColor: '#FCF9F2',
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.18)',
    gap: 12,
  },
  envelopeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  envelopeMeta: {
    flex: 1,
    gap: 3,
  },
  envelopeTitle: {
    fontFamily: SERIF,
    fontSize: 15,
    color: BIBLE_PALETTE.ink,
    letterSpacing: track.serif(15),
  },
  envelopeSub: {
    fontFamily: SANS,
    fontSize: 12,
    color: '#5E554B',
  },
  waxSeal: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: BIBLE_PALETTE.seal,
    alignItems: 'center',
    justifyContent: 'center',
  },
  waxSealText: {
    fontFamily: SERIF,
    fontSize: 10,
    color: '#F6F1E7',
  },
  envelopeBtnRow: {
    flexDirection: 'row',
    gap: 8,
  },
  openLetterPrimary: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    backgroundColor: BIBLE_PALETTE.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  openLetterPrimaryText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.hanji,
  },
  openLetterSecondary: {
    flex: 1,
    minHeight: 44,
    borderRadius: 11,
    backgroundColor: 'rgba(110, 75, 46, 0.10)',
    borderWidth: 1,
    borderColor: 'rgba(110, 75, 46, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  openLetterSecondaryText: {
    fontFamily: SANS,
    fontSize: 13,
    fontWeight: '600',
    color: BIBLE_PALETTE.ink,
  },
  letterPaper: {
    backgroundColor: '#F6F1E7',
    borderRadius: 14,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(194, 73, 43, 0.24)',
    gap: 10,
  },
  letterHeading: {
    fontFamily: SERIF,
    fontSize: 14,
    color: BIBLE_PALETTE.seal,
    letterSpacing: track.serif(14),
  },
  letterParagraph: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 22,
    color: BIBLE_PALETTE.ink,
  },
  letterBranchBox: {
    paddingLeft: 10,
    borderLeftWidth: 2,
    borderLeftColor: BIBLE_PALETTE.walnut,
  },
  letterBranchText: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 21,
    color: '#3B342D',
  },
  letterClosing: {
    fontFamily: SERIF,
    fontSize: 12,
    lineHeight: 20,
    color: '#5E554B',
  },
});
