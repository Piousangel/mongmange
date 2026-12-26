// 살아있는 낮 서실 창가 히어로(DayStudyHero):
// - 4시간대(아침/낮/노을/밤) 창가 배경 + 원목 창틀 + 벽 선반 3D 소품 + 볼록한 한지 말풍선
// - 3D 부클 플러시 몽망이(8포즈 전환 + 쓰다듬기/간식 바운스) + 낮 시간대 뭉실단 친구 동반 착석(폭솜 좌우반전 0%)
// - 하단 쓰다듬기 + 간식 3종(곶감·약과·유자차) 촉각 바
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import {
  MUNGSIL_FRIENDS,
  getStudyPropSource,
  type MungsilFriendId,
  type PlushPoseId,
  type StudyPropId,
} from '../../assets/plushRegistry';
import type { MongSnackOrPetAction, StudyTimeSlot } from '../../content/daytimeContent';
import { t } from '../../i18n';
import { NightCrescentMoon, NightRadialGlow } from '../../render/NightAmbientSkia';
import { MungsilFriendPlush, PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS } from '../../ui/type';
import { MONG_COLORS, WarmBubble, triggerTactileHaptic } from '../../ui/v2';

const SKY_BG: Record<StudyTimeSlot, string> = {
  morning: '#F7DFC2',
  day: '#E2F0F4',
  sunset: '#F2C099',
  night: '#1A233A',
};

const SKY_GLOW: Record<StudyTimeSlot, string> = {
  morning: 'rgba(255, 246, 224, 0.72)',
  day: 'rgba(255, 251, 236, 0.62)',
  sunset: 'rgba(255, 214, 170, 0.45)',
  night: 'rgba(201, 164, 92, 0.14)',
};

const SNACKS: readonly { action: MongSnackOrPetAction; propId: StudyPropId; labelKey: 'dayStudio.snack.gotgam' | 'dayStudio.snack.yakgwa' | 'dayStudio.snack.yuja' }[] = [
  { action: 'snack_gotgam', propId: 'snack-gotgam', labelKey: 'dayStudio.snack.gotgam' },
  { action: 'snack_yakgwa', propId: 'snack-yakgwa', labelKey: 'dayStudio.snack.yakgwa' },
  { action: 'snack_yujacha', propId: 'snack-yuja-tea', labelKey: 'dayStudio.snack.yuja' },
];

export interface DayStudyHeroProps {
  timeSlot: StudyTimeSlot;
  pose: PlushPoseId;
  speechText: string;
  speaker?: 'mong' | 'visitor';
  bounceKey: number;
  mourn?: boolean;
  shelfProps: readonly StudyPropId[];
  visitorFriendId: MungsilFriendId | null;
  visitorBounceKey?: number;
  onPet: () => void;
  onSnack: (action: MongSnackOrPetAction) => void;
  onVisitorPress?: () => void;
}

export function DayStudyHero({
  timeSlot,
  pose,
  speechText,
  speaker = 'mong',
  bounceKey,
  mourn = false,
  shelfProps,
  visitorFriendId,
  visitorBounceKey = 0,
  onPet,
  onSnack,
  onVisitorPress,
}: DayStudyHeroProps) {
  const isNight = timeSlot === 'night';
  const showVisitor = Boolean(visitorFriendId && !isNight);
  const bubbleOnRight = speaker === 'visitor' && showVisitor;
  const skyLabelKey =
    timeSlot === 'morning'
      ? 'dayStudio.sky.morning'
      : timeSlot === 'sunset'
        ? 'dayStudio.sky.sunset'
        : timeSlot === 'night'
          ? 'dayStudio.sky.night'
          : 'dayStudio.sky.day';

  const visibleShelf = shelfProps.slice(0, 3);
  const friendMeta = visitorFriendId ? MUNGSIL_FRIENDS[visitorFriendId] : null;
  const reducedMotion = useReduceMotion();
  const [flyingSnack, setFlyingSnack] = useState<{ propId: StudyPropId; key: number } | null>(null);
  const flyProgress = useSharedValue(0);

  useEffect(() => {
    if (!flyingSnack || reducedMotion) return;
    flyProgress.value = 0;
    flyProgress.value = withSequence(
      withTiming(1, { duration: 280, easing: Easing.out(Easing.cubic) }),
      withTiming(1.15, { duration: 120 }),
    );
    const id = setTimeout(() => setFlyingSnack(null), 420);
    return () => clearTimeout(id);
  }, [flyingSnack, reducedMotion, flyProgress]);

  const flyingStyle = useAnimatedStyle(() => {
    const p = Math.min(1, flyProgress.value);
    const tx = (1 - p) * 96;
    const ty = -Math.sin(Math.PI * p) * 44 - p * 48;
    const sc = p < 0.7 ? 0.75 + p * 0.45 : Math.max(0.2, 1.06 - (p - 0.7) * 2.8);
    const op = flyProgress.value > 1 ? Math.max(0, 1 - (flyProgress.value - 1) * 6.5) : 1;
    return {
      opacity: op,
      transform: [{ translateX: tx }, { translateY: ty }, { scale: sc }],
    };
  });

  const triggerSnack = (action: MongSnackOrPetAction, propId: StudyPropId) => {
    if (!reducedMotion) {
      setFlyingSnack((prev) => ({ propId, key: (prev?.key ?? 0) + 1 }));
    }
    onSnack(action);
  };

  return (
    <View
      style={[
        styles.window,
        { backgroundColor: SKY_BG[timeSlot] },
        isNight && styles.windowNight,
      ]}
      testID="day-study-hero"
    >
      {/* 한옥 창살 배경 & 햇살/달빛 무늬 */}
      <View pointerEvents="none" style={[styles.sunbeam, { backgroundColor: SKY_GLOW[timeSlot] }]} />
      {isNight ? (
        <>
          <NightCrescentMoon size={28} color="#F3D899" style={styles.nightMoonWrap} />
          <View pointerEvents="none" style={[styles.starDot, styles.star1]} />
          <View pointerEvents="none" style={[styles.starDot, styles.star2]} />
          <View pointerEvents="none" style={[styles.starDot, styles.star3]} />
        </>
      ) : null}
      <View pointerEvents="none" style={styles.latticeV1} />
      <View pointerEvents="none" style={styles.latticeV2} />
      <View pointerEvents="none" style={styles.latticeH} />

      {/* 상태 칩 */}
      <View style={[styles.skyPill, isNight && styles.skyPillNight]}>
        <View style={[styles.skyDot, isNight && styles.skyDotNight]} />
        <KText style={[styles.skyPillText, isNight && styles.skyPillTextNight]} maxFontSizeMultiplier={1.3}>
          {t(skyLabelKey)}
        </KText>
      </View>

      {/* 우측 상단 원목 선반 + 3D 소품 */}
      <View style={styles.shelfWrap} pointerEvents="none">
        {isNight ? <NightRadialGlow size={96} variant="lantern" style={styles.lanternHaloPos} /> : null}
        <View style={styles.shelfPropsRow}>
          {visibleShelf.map((propId) => (
            <Image
              key={propId}
              source={getStudyPropSource(propId)}
              style={styles.shelfPropImg}
              resizeMode="contain"
              accessibilityIgnoresInvertColors
            />
          ))}
        </View>
        <View style={styles.wallShelf} />
      </View>

      {/* 볼록한 한지 말풍선 (화자 방향 일치 · 귀 겹침 0) */}
      <WarmBubble
        text={speechText}
        night={isNight}
        tailAlign={bubbleOnRight ? 'right' : 'left'}
        style={bubbleOnRight ? styles.bubbleRight : styles.bubbleLeft}
        testID="day-study-bubble"
      />

      {/* 원목 마루 바닥 */}
      <View pointerEvents="none" style={[styles.floor, isNight && styles.floorNight]} />
      <View pointerEvents="none" style={[styles.cushionMain, isNight && styles.cushionNight]} />
      {showVisitor ? <View pointerEvents="none" style={styles.cushionGuest} /> : null}

      {/* 3D 부클 플러시 몽망이 (터치 = 쓰다듬기) */}
      <Pressable
        onPress={onPet}
        accessibilityRole="button"
        accessibilityLabel={t('dayStudio.petBtn')}
        testID="hero-mong-plush"
        style={styles.mongSpot}
      >
        <PlushMongmangi
          pose={pose}
          size={146}
          bounceKey={bounceKey}
          nightGlow={isNight}
          mourn={mourn}
          testID="hero-mong-image"
        />
      </Pressable>

      {/* 간식 포물선 비행 오버레이 (280ms · Reduce Motion 생략) */}
      {flyingSnack && !reducedMotion ? (
        <Animated.View pointerEvents="none" style={[styles.flyingSnackWrap, flyingStyle]}>
          <Image
            source={getStudyPropSource(flyingSnack.propId)}
            style={styles.flyingSnackImg}
            resizeMode="contain"
            accessibilityIgnoresInvertColors
          />
        </Animated.View>
      ) : null}

      {/* 낮 서실 뭉실단 방문 친구 (밤 21:00~05:59 및 K3/애도 시 완전 언마운트, 폭솜 scaleX >= 0 고정) */}
      {showVisitor && visitorFriendId && friendMeta ? (
        <Pressable
          onPress={() => {
            triggerTactileHaptic('tonal');
            onVisitorPress?.();
          }}
          accessibilityRole="button"
          accessibilityLabel={t('dayStudio.visitorBanner', { name: t(friendMeta.nameKey) })}
          testID={`hero-visitor-${visitorFriendId}`}
          style={styles.guestSpot}
        >
          <MungsilFriendPlush
            friendId={visitorFriendId}
            variant="welcome"
            size={104}
            bounceKey={visitorBounceKey}
            scaleX={1}
          />
        </Pressable>
      ) : null}

      {/* 하단 빠른 쓰다듬기 + 3D 간식 바 (낮 시간대 전용) */}
      {!isNight && !mourn ? (
        <View style={styles.quickBar}>
          <Pressable
            onPress={onPet}
            hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
            accessibilityRole="button"
            accessibilityLabel={t('dayStudio.petBtn')}
            testID="quick-pet-btn"
            style={({ pressed }) => [styles.petPill, pressed && styles.pressed]}
          >
            <KText style={styles.petPillText} maxFontSizeMultiplier={1.3}>
              {t('dayStudio.petBtn')}
            </KText>
          </Pressable>

          <View style={styles.snackRow}>
            {SNACKS.map((sn) => (
              <Pressable
                key={sn.action}
                onPress={() => triggerSnack(sn.action, sn.propId)}
                hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
                accessibilityRole="button"
                accessibilityLabel={t(sn.labelKey)}
                testID={`quick-${sn.action}`}
                style={({ pressed }) => [styles.snackBtn, pressed && styles.pressed]}
              >
                <Image
                  source={getStudyPropSource(sn.propId)}
                  style={styles.snackIcon}
                  resizeMode="contain"
                  accessibilityIgnoresInvertColors
                />
                <KText style={styles.snackText} maxFontSizeMultiplier={1.25}>
                  {t(sn.labelKey)}
                </KText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  window: {
    height: 336,
    borderRadius: 24,
    borderWidth: 3,
    borderColor: MONG_COLORS.woodFrame,
    borderBottomWidth: 6,
    borderBottomColor: MONG_COLORS.woodDeep,
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  windowNight: {
    borderColor: '#334166',
    borderBottomColor: '#0B0F1A',
  },
  sunbeam: {
    position: 'absolute',
    top: -12,
    left: 18,
    width: 185,
    height: 240,
    borderRadius: 48,
    transform: [{ skewX: '-14deg' }],
  },
  latticeV1: {
    position: 'absolute',
    top: 0,
    bottom: 84,
    left: '33%',
    width: 2,
    backgroundColor: 'rgba(140, 98, 66, 0.16)',
  },
  latticeV2: {
    position: 'absolute',
    top: 0,
    bottom: 84,
    left: '67%',
    width: 2,
    backgroundColor: 'rgba(140, 98, 66, 0.16)',
  },
  latticeH: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 112,
    height: 2,
    backgroundColor: 'rgba(140, 98, 66, 0.14)',
  },
  skyPill: {
    position: 'absolute',
    top: 11,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 253, 248, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(140, 98, 66, 0.24)',
    borderBottomWidth: 2.5,
    borderBottomColor: '#D5C3AA',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    zIndex: 5,
  },
  skyPillNight: {
    backgroundColor: 'rgba(29, 38, 62, 0.92)',
    borderColor: '#3D4D76',
    borderBottomColor: '#0B0F1A',
  },
  skyDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#E89B4F' },
  skyDotNight: { backgroundColor: MONG_COLORS.nightGold },
  skyPillText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.woodDeep },
  skyPillTextNight: { color: MONG_COLORS.nightText },
  shelfWrap: {
    position: 'absolute',
    top: 12,
    right: 12,
    alignItems: 'center',
    zIndex: 4,
  },
  shelfPropsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    marginBottom: -4,
    paddingHorizontal: 6,
  },
  shelfPropImg: { width: 32, height: 32 },
  wallShelf: {
    width: 114,
    height: 10,
    borderRadius: 5,
    backgroundColor: MONG_COLORS.woodFrame,
    borderTopWidth: 1.5,
    borderTopColor: MONG_COLORS.woodRim,
    borderBottomWidth: 3,
    borderBottomColor: MONG_COLORS.woodDeep,
  },
  bubbleLeft: {
    position: 'absolute',
    top: 42,
    left: 12,
    maxWidth: 216,
    zIndex: 6,
  },
  bubbleRight: {
    position: 'absolute',
    top: 56,
    right: 12,
    maxWidth: 218,
    zIndex: 6,
  },
  nightMoonWrap: {
    position: 'absolute',
    top: 48,
    left: 28,
  },
  starDot: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#F6E7C1',
    opacity: 0.72,
  },
  star1: { top: 34, left: 118 },
  star2: { top: 68, left: 162, width: 3, height: 3 },
  star3: { top: 44, left: 196, opacity: 0.52 },
  lanternHaloPos: {
    top: -28,
    left: -16,
  },
  flyingSnackWrap: {
    position: 'absolute',
    bottom: 62,
    left: 96,
    zIndex: 8,
  },
  flyingSnackImg: {
    width: 26,
    height: 26,
  },
  floor: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 86,
    backgroundColor: MONG_COLORS.woodFloorMid,
    borderTopWidth: 3,
    borderTopColor: '#E9D5B7',
  },
  floorNight: {
    backgroundColor: '#13192B',
    borderTopColor: '#2A3658',
  },
  cushionMain: {
    position: 'absolute',
    bottom: 50,
    left: 34,
    width: 152,
    height: 26,
    borderRadius: 18,
    backgroundColor: '#D6BE9B',
    borderWidth: 1.5,
    borderColor: 'rgba(92, 61, 40, 0.24)',
  },
  cushionNight: {
    backgroundColor: '#25304F',
    borderColor: 'rgba(201, 164, 92, 0.25)',
  },
  cushionGuest: {
    position: 'absolute',
    bottom: 54,
    right: 18,
    width: 106,
    height: 22,
    borderRadius: 15,
    backgroundColor: '#EBD3C5',
    borderWidth: 1.5,
    borderColor: 'rgba(143, 45, 26, 0.18)',
  },
  mongSpot: {
    position: 'absolute',
    bottom: 52,
    left: 34,
    zIndex: 4,
  },
  guestSpot: {
    position: 'absolute',
    bottom: 54,
    right: 18,
    zIndex: 4,
  },
  quickBar: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    zIndex: 7,
  },
  petPill: {
    minHeight: 40,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: MONG_COLORS.sealRed,
    borderBottomWidth: 3,
    borderBottomColor: MONG_COLORS.sealRedLip,
    justifyContent: 'center',
    alignItems: 'center',
  },
  petPillText: { fontFamily: SANS, fontSize: 11.5, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  snackRow: { flexDirection: 'row', gap: 5 },
  snackBtn: {
    minHeight: 40,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderWidth: 1.5,
    borderColor: '#D3C0A5',
    borderBottomWidth: 3,
    borderBottomColor: '#B59F82',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  snackIcon: { width: 18, height: 18 },
  snackText: { fontFamily: SANS, fontSize: 10.5, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
