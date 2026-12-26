// 기둥 C: 낮 산책 편지 20편 + 뭉실단 4친구 방문(unify-mungsil-world 정식 기본 ON) + 서실 도감/선반 꾸미기 시트.
// - 밤 21:00~05:59 및 K3/애도 72h에는 친구 방문·선물을 고요히 분리한다(dayStudioGuard).
// - 폭솜 좌우반전(scaleX(-1))은 MungsilFriendPlush 내부에서 원천 차단한다.
import { useMemo, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import {
  MUNGSIL_FRIENDS,
  MUNGSIL_FRIEND_IDS,
  STUDY_PROP_IDS,
  getStudyPropSource,
  type MungsilFriendId,
} from '../../assets/plushRegistry';
import { sound } from '../../audio/sound';
import {
  MONG_DAYTIME_PACK,
  kstEpochDay,
  localizeMungsilVisit,
  localizeWalkLetter,
  pickTodayMungsilVisit,
  pickTodayWalkLetter,
  resolveTodayMungsilFriend,
} from '../../content/daytimeContent';
import {
  chooseMungsilReply,
  claimMungsilAlbumReward,
  exchangeMungsilGift,
  markWalkLetterSeen,
  toggleStudyShelfProp,
  useDayStudio,
} from '../../dayStudio/dayStudioStore';
import { t } from '../../i18n';
import { useLocale } from '../../i18n/react';
import { MungsilFriendPlush, PlushMongmangi } from '../../render/PlushMongmangi';
import { BottomSheet } from '../../ui/BottomSheet';
import { KText, SANS, SERIF, track, useFontScale } from '../../ui/type';
import { HanjiCard, MONG_COLORS, SealChip, TactileButton, triggerTactileHaptic } from '../../ui/v2';

export function WalkMungsilSheet({
  visible,
  nowMs,
  allowVisitors,
  allowWalkLetters,
  onOpenSupporter,
  onClose,
}: {
  visible: boolean;
  nowMs: number;
  allowVisitors: boolean;
  allowWalkLetters: boolean;
  /** 서포터 가드 허용 시에만 전달(기본 supporterStore: false 시 undefined) */
  onOpenSupporter?: () => void;
  onClose: () => void;
}) {
  const locale = useLocale();
  const { width } = useWindowDimensions();
  const fs = useFontScale();
  const compactGrid = fs >= 1.35 || width < 365;
  const studio = useDayStudio();
  const [letterOffset, setLetterOffset] = useState(0);
  const [selectedFriend, setSelectedFriend] = useState<MungsilFriendId | null>(null);
  const [friendBounce, setFriendBounce] = useState(0);

  const dayKey = kstEpochDay(nowMs);
  const letter = useMemo(() => {
    if (!allowWalkLetters) return null;
    return (
      pickTodayWalkLetter(nowMs, letterOffset, locale) ??
      localizeWalkLetter(
        MONG_DAYTIME_PACK.walkLetters[Math.abs(letterOffset) % MONG_DAYTIME_PACK.walkLetters.length]!,
        locale,
      )
    );
  }, [allowWalkLetters, nowMs, letterOffset, locale]);

  const resolvedFriend = useMemo(
    () => selectedFriend ?? resolveTodayMungsilFriend(nowMs, studio.visitors),
    [selectedFriend, nowMs, studio.visitors],
  );

  const visit = useMemo(() => {
    if (!allowVisitors) return null;
    return (
      pickTodayMungsilVisit(nowMs, resolvedFriend, locale) ??
      localizeMungsilVisit(
        MONG_DAYTIME_PACK.mungsilVisits.find((v) => v.friendId === (resolvedFriend ?? 'poksom')) ??
          MONG_DAYTIME_PACK.mungsilVisits[0]!,
        locale,
      )
    );
  }, [allowVisitors, nowMs, resolvedFriend, locale]);

  const giftDoneToday = studio.visitors.exchangedDayKey === dayKey;
  const chosenChoiceId = visit ? studio.visitors.chosenReplyByVisitId[visit.id] : undefined;
  const chosenChoice = visit?.userTapChoices.find((c) => c.choiceId === chosenChoiceId);
  const stackChoices = compactGrid || Boolean(visit?.userTapChoices.some((c) => c.label.length > 14));
  const albumComplete = studio.visitors.collectedSeals.length >= MUNGSIL_FRIEND_IDS.length;

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title={t('dayStudio.walk.title')}
      theme="day"
      contentContainerStyle={styles.content}
      testID="walk-mungsil-sheet"
    >
      {/* 1) 낮 산책 편지 (20편 순환) */}
      {letter ? (
        <HanjiCard style={styles.letterCard} testID="walk-letter-card">
          <View style={styles.letterTop}>
            <View style={styles.letterImgBox}>
              <PlushMongmangi pose="06-walk-bundle" size={76} groundShadow={false} testID="walk-letter-mong" />
            </View>
            <View style={styles.letterHeadCopy}>
              <SealChip label={t('dayStudio.walk.letterTag')} tone="hanji" style={styles.smallTag} />
              <KText style={styles.letterTitle} serif="title">
                {letter.title}
              </KText>
              <KText style={styles.letterLoc}>{letter.location}</KText>
            </View>
          </View>
          <KText style={styles.letterBody}>{letter.body}</KText>
          <KText style={styles.letterClose} serif="title">
            {letter.closingLine}
          </KText>
          <TactileButton
            label={t('dayStudio.walk.nextLetter')}
            tier="secondary"
            onPress={() => {
              const nextOffset = letterOffset + 1;
              setLetterOffset(nextOffset);
              const nextLetter = pickTodayWalkLetter(nowMs, nextOffset, locale);
              if (nextLetter) markWalkLetterSeen(nextLetter.id);
            }}
            testID="walk-next-letter-btn"
          />
        </HanjiCard>
      ) : (
        <HanjiCard tone="night" style={styles.quietCard} testID="walk-quiet-notice">
          <KText style={styles.quietText} serif="title">
            {t('dayStudio.walk.quietNotice')}
          </KText>
        </HanjiCard>
      )}

      {/* 2) 뭉실단 4친구 낮 방문 & 선물 교환 & 2택 반응 (20종 데이터팩) */}
      {visit ? (
        <HanjiCard style={styles.friendsBox} testID="mungsil-visit-card">
          <View style={styles.secHead}>
            <KText style={styles.secTitle} serif="title">
              {t('dayStudio.walk.friendsTitle')}
            </KText>
            <KText style={styles.secSub}>{t('dayStudio.walk.friendsSub')}</KText>
          </View>

          <View
            style={[
              styles.featuredCard,
              {
                backgroundColor: MUNGSIL_FRIENDS[visit.friendId].surfaceColor,
                borderColor: MUNGSIL_FRIENDS[visit.friendId].lipColor,
              },
            ]}
          >
            <View style={styles.featuredTop}>
              <View style={styles.friendAvatarBox}>
                <MungsilFriendPlush
                  friendId={visit.friendId}
                  variant="welcome"
                  size={68}
                  bounceKey={friendBounce}
                  scaleX={1}
                  groundShadow={false}
                />
              </View>
              <View style={styles.featuredCopy}>
                <View style={styles.nameRow}>
                  <KText style={styles.friendName} serif="title">
                    {visit.friendNameKr}
                  </KText>
                  <View
                    style={[
                      styles.guestBadge,
                      { backgroundColor: MUNGSIL_FRIENDS[visit.friendId].badgeColor },
                    ]}
                  >
                    <KText style={styles.guestBadgeText} maxFontSizeMultiplier={1.25}>
                      {t('dayStudio.walk.todayGuest')}
                    </KText>
                  </View>
                </View>
                <KText style={styles.sceneText}>{visit.arrivalScene}</KText>
              </View>
            </View>

            <KText style={styles.dialogueText} serif="title">
              {visit.friendDialogue}
            </KText>
            <KText style={styles.mongReactText}>{visit.mongmangReaction}</KText>

            <TactileButton
              label={
                giftDoneToday
                  ? t('dayStudio.walk.giftDone', { gift: visit.giftItem.name })
                  : t('dayStudio.walk.giftReceive', { gift: visit.giftItem.name })
              }
              tone={giftDoneToday ? 'drop' : 'seal'}
              onPress={() => {
                exchangeMungsilGift(visit.friendId, nowMs);
                sound.play('mongJoy');
                setFriendBounce((n) => n + 1);
              }}
              testID="mungsil-gift-btn"
            />

            {/* 2택 대화 반응 (긴 라벨 시 세로 스택으로 2글자 고아 줄바꿈 방지) */}
            <View style={[styles.choiceRow, stackChoices && styles.choiceCol]}>
              {visit.userTapChoices.map((ch) => {
                const active = chosenChoiceId === ch.choiceId;
                return (
                  <Pressable
                    key={ch.choiceId}
                    onPress={() => {
                      chooseMungsilReply(visit.id, ch.choiceId, visit.friendId);
                      sound.play('pet');
                      setFriendBounce((n) => n + 1);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={ch.label}
                    accessibilityState={{ selected: active }}
                    testID={`mungsil-choice-${ch.choiceId}`}
                    style={({ pressed }) => [
                      styles.choiceBtn,
                      stackChoices && styles.choiceBtnStacked,
                      active && styles.choiceBtnActive,
                      pressed && styles.pressed,
                    ]}
                  >
                    <KText style={[styles.choiceText, active && styles.choiceTextActive]}>
                      {ch.label}
                    </KText>
                  </Pressable>
                );
              })}
            </View>

            {chosenChoice ? (
              <View style={styles.replyBox} testID="mungsil-reply-box">
                <KText style={styles.replyText} serif="title">
                  {chosenChoice.reply}
                </KText>
              </View>
            ) : null}
          </View>

          {/* 4/4 도감 완성 다과회 기념 보상 카드 (100% 무료 · 1회 한정 +5 먹방울) */}
          {albumComplete ? (
            <View style={styles.albumCompleteCard} testID="mungsil-album-complete">
              <KText style={styles.albumCompleteTitle} serif="title">
                {t('dayStudio.walk.albumCompleteTitle')}
              </KText>
              <KText style={styles.albumCompleteBody}>
                {t('dayStudio.walk.albumCompleteBody')}
              </KText>
              {studio.visitors.albumRewardClaimed ? (
                <KText style={styles.albumClaimedText} testID="mungsil-album-claimed">
                  {t('dayStudio.walk.albumClaimed')}
                </KText>
              ) : (
                <TactileButton
                  label={t('dayStudio.walk.albumClaimBtn')}
                  tone="seal"
                  onPress={() => {
                    claimMungsilAlbumReward();
                    sound.play('mongJoy');
                    setFriendBounce((n) => n + 1);
                  }}
                  testID="mungsil-album-claim-btn"
                />
              )}
            </View>
          ) : null}

          {/* 4친구 서실 도감 그리드 */}
          <KText style={styles.subSecTitle}>
            {t('dayStudio.walk.sealsTitle', { n: studio.visitors.collectedSeals.length })}
          </KText>
          <View style={[styles.fourGrid, compactGrid && styles.fourGridWrap]}>
            {MUNGSIL_FRIEND_IDS.map((fid) => {
              const fm = MUNGSIL_FRIENDS[fid];
              const collected = studio.visitors.collectedSeals.includes(fid);
              const isCurrent = visit.friendId === fid;
              return (
                <Pressable
                  key={fid}
                  onPress={() => {
                    triggerTactileHaptic('tonal');
                    setSelectedFriend(fid);
                    setFriendBounce((n) => n + 1);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t(fm.nameKey)}
                  testID={`album-friend-${fid}`}
                  style={({ pressed }) => [
                    styles.friendTile,
                    compactGrid && styles.friendTileTwoCol,
                    { backgroundColor: fm.surfaceColor, borderColor: fm.lipColor },
                    isCurrent && styles.friendTileCurrent,
                    pressed && styles.pressed,
                  ]}
                >
                  <MungsilFriendPlush friendId={fid} variant="secondary" size={48} scaleX={1} groundShadow={false} />
                  <KText
                    style={styles.tileName}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    maxFontSizeMultiplier={1.3}
                  >
                    {t(fm.nameKey)}
                  </KText>
                  <View
                    style={[
                      styles.sealBadge,
                      { backgroundColor: collected ? fm.sealColor : '#6E6358' },
                    ]}
                  >
                    <KText
                      style={styles.sealBadgeText}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                      maxFontSizeMultiplier={1.25}
                    >
                      {collected ? t('dayStudio.walk.sealGot') : t('dayStudio.walk.sealWait')}
                    </KText>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </HanjiCard>
      ) : null}

      {/* 3) 서실 원목 선반 꾸미기 (소품 6종) */}
      <HanjiCard tone="wood" style={styles.shelfCard} testID="study-shelf-customizer">
        <KText style={styles.secTitle} serif="title">
          {t('dayStudio.walk.shelfTitle')}
        </KText>
        <KText style={styles.secSub}>{t('dayStudio.walk.shelfSub')}</KText>
        <View style={styles.propsGrid}>
          {STUDY_PROP_IDS.map((pid) => {
            const onShelf = studio.shelfPropIds.includes(pid);
            const label = t(`dayStudio.prop.${pid}`);
            return (
              <Pressable
                key={pid}
                onPress={() => {
                  sound.play('handover');
                  toggleStudyShelfProp(pid);
                }}
                accessibilityRole="button"
                accessibilityLabel={label}
                accessibilityState={{ selected: onShelf }}
                testID={`shelf-prop-${pid}`}
                style={({ pressed }) => [
                  styles.propTile,
                  compactGrid && styles.propTileTwoCol,
                  onShelf && styles.propTileOn,
                  pressed && styles.pressed,
                ]}
              >
                <Image
                  source={getStudyPropSource(pid)}
                  style={styles.propImg}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
                <KText style={styles.propLabel} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                  {label}
                </KText>
              </Pressable>
            );
          })}
        </View>
        {onOpenSupporter ? (
          <Pressable
            onPress={onOpenSupporter}
            accessibilityRole="button"
            accessibilityLabel={t('dayStudio.walk.supporterHint')}
            testID="walk-supporter-hint"
            style={styles.supporterHintBtn}
          >
            <KText style={styles.supporterHintText}>{t('dayStudio.walk.supporterHint')}</KText>
          </Pressable>
        ) : null}
      </HanjiCard>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { paddingTop: 8, paddingBottom: 28, gap: 12 },
  letterCard: { gap: 10 },
  letterTop: { flexDirection: 'row', gap: 11, alignItems: 'center' },
  letterImgBox: {
    width: 84,
    height: 84,
    borderRadius: 16,
    backgroundColor: '#F4ECE0',
    borderWidth: 1.5,
    borderColor: '#DFCDBA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letterHeadCopy: { flex: 1, gap: 3, alignItems: 'flex-start' },
  smallTag: { minHeight: 28, paddingVertical: 3 },
  letterTitle: { fontFamily: SERIF, fontSize: 15.5, color: MONG_COLORS.inkPrimary, letterSpacing: track.serif(15.5) },
  letterLoc: { fontFamily: SANS, fontSize: 12, color: MONG_COLORS.inkSecondary },
  letterBody: { fontFamily: SANS, fontSize: 13.5, lineHeight: 21, color: MONG_COLORS.inkPrimary },
  letterClose: { fontFamily: SERIF, fontSize: 13, lineHeight: 19, color: MONG_COLORS.woodDeep },
  quietCard: { padding: 16 },
  quietText: { fontFamily: SERIF, fontSize: 14, lineHeight: 21, color: MONG_COLORS.nightText, textAlign: 'center' },
  friendsBox: { gap: 10 },
  secHead: { gap: 2 },
  secTitle: { fontFamily: SERIF, fontSize: 15, color: MONG_COLORS.inkPrimary },
  secSub: { fontFamily: SANS, fontSize: 11.5, color: MONG_COLORS.inkSecondary },
  featuredCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 8,
  },
  featuredTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  friendAvatarBox: {
    width: 74,
    height: 74,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 61, 40, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredCopy: { flex: 1, gap: 4 },
  nameRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  friendName: { fontFamily: SERIF, fontSize: 16, color: MONG_COLORS.inkPrimary },
  guestBadge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 },
  guestBadgeText: { fontFamily: SANS, fontSize: 10.5, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  sceneText: { fontFamily: SANS, fontSize: 12, lineHeight: 17, color: MONG_COLORS.inkSecondary },
  dialogueText: { fontFamily: SERIF, fontSize: 14, lineHeight: 20, color: MONG_COLORS.inkPrimary },
  mongReactText: { fontFamily: SANS, fontSize: 12.5, lineHeight: 18, color: MONG_COLORS.inkSecondary },
  choiceRow: { flexDirection: 'row', gap: 8 },
  choiceCol: { flexDirection: 'column', gap: 7 },
  choiceBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: 13,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.42)',
    paddingHorizontal: 10,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceBtnStacked: {
    flex: 0,
    width: '100%',
  },
  choiceBtnActive: {
    backgroundColor: MONG_COLORS.inkDropSoft,
    borderColor: MONG_COLORS.inkDropBlue,
  },
  choiceText: { fontFamily: SANS, fontSize: 12, lineHeight: 17, fontWeight: '700', color: MONG_COLORS.inkPrimary, textAlign: 'center' },
  choiceTextActive: { color: MONG_COLORS.inkDropLip },
  albumCompleteCard: {
    borderRadius: 15,
    backgroundColor: MONG_COLORS.promiseBg,
    borderWidth: 1,
    borderColor: 'rgba(122, 166, 136, 0.42)',
    padding: 13,
    gap: 8,
  },
  albumCompleteTitle: { fontFamily: SERIF, fontSize: 14.5, color: MONG_COLORS.promiseInk },
  albumCompleteBody: { fontFamily: SANS, fontSize: 12, lineHeight: 18, color: MONG_COLORS.promiseInk },
  albumClaimedText: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', color: MONG_COLORS.promiseInk },
  supporterHintBtn: {
    marginTop: 6,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  supporterHintText: {
    fontFamily: SANS,
    fontSize: 12.5,
    color: MONG_COLORS.woodDeep,
    textDecorationLine: 'underline',
  },
  replyBox: {
    borderRadius: 12,
    backgroundColor: 'rgba(255, 253, 248, 0.9)',
    borderWidth: 1,
    borderColor: 'rgba(92, 61, 40, 0.16)',
    padding: 10,
  },
  replyText: { fontFamily: SERIF, fontSize: 13, lineHeight: 19, color: MONG_COLORS.inkPrimary },
  subSecTitle: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', color: MONG_COLORS.woodDeep },
  fourGrid: { flexDirection: 'row', gap: 6 },
  fourGridWrap: { flexWrap: 'wrap' },
  friendTile: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: MONG_COLORS.hanjiCardBorder,
    paddingVertical: 8,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
  },
  friendTileTwoCol: {
    flex: 0,
    width: '48%',
    paddingHorizontal: 8,
  },
  friendTileCurrent: { borderColor: MONG_COLORS.sealRed, borderWidth: 1.5 },
  tileName: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  sealBadge: { borderRadius: 999, paddingHorizontal: 6, paddingVertical: 1.5 },
  sealBadgeText: { fontFamily: SANS, fontSize: 9.5, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  shelfCard: { gap: 8 },
  propsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  propTile: {
    width: '31%',
    minHeight: 74,
    borderRadius: 14,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.36)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 3,
  },
  propTileTwoCol: {
    width: '48%',
  },
  propTileOn: {
    backgroundColor: MONG_COLORS.sealRedSoft,
    borderColor: MONG_COLORS.sealRed,
  },
  propImg: { width: 34, height: 34 },
  propLabel: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ scale: 0.975 }], opacity: 0.9 },
});
