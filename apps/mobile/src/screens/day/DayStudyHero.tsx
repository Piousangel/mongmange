// 살아있는 낮 서실 창가 히어로(DayStudyHero):
// - 4시간대(아침/낮/노을/밤) 창가 배경 + 원목 창틀 + 벽 선반 3D 소품 + 볼록한 한지 말풍선
// - 3D 부클 플러시 몽망이(8포즈 전환 + 쓰다듬기/간식 바운스) + 낮 시간대 뭉실단 친구 동반 착석(폭솜 좌우반전 0%)
// - 하단 쓰다듬기 + 간식 3종(곶감·약과·유자차) 촉각 바
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import { NightRadialGlow } from '../../render/NightAmbientSkia';
import { MungsilFriendPlush, PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, useFontScale } from '../../ui/type';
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
  const { width } = useWindowDimensions();
  const fs = useFontScale();
  const compactBar = width < 370 || fs >= 1.35;
  const ultraNarrow = width < 350;
  const isNight = timeSlot === 'night';
  const showVisitor = Boolean(visitorFriendId && !isNight);
  const bubbleOnRight = speaker === 'visitor' && showVisitor;
  const bubbleMaxW = Math.min(216, Math.max(168, width - 116));
  const mongSize = ultraNarrow ? 122 : 146;
  const guestSize = ultraNarrow ? 88 : 104;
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
        compactBar && styles.windowCompact,
        { backgroundColor: SKY_BG[timeSlot] },
        isNight && styles.windowNight,
      ]}
      testID="day-study-hero"
    >
      {/* 한옥 창살 배경 & 절제된 햇살/달빛 호흡광 (평면 초승달·원형 점 별·밤 각진 광선 0%) */}
      {!isNight ? <View pointerEvents="none" style={[styles.sunbeam, { backgroundColor: SKY_GLOW[timeSlot] }]} /> : null}
      {isNight ? <NightRadialGlow size={210} variant="moon" style={styles.nightGlowPos} /> : null}
      {!isNight ? (
        <>
          <View pointerEvents="none" style={styles.latticeV1} />
          <View pointerEvents="none" style={styles.latticeV2} />
          <View pointerEvents="none" style={styles.latticeH} />
        </>
      ) : null}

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
        style={{ ...(bubbleOnRight ? styles.bubbleRight : styles.bubbleLeft), maxWidth: bubbleMaxW }}
        testID="day-study-bubble"
      />

      {/* 원목 마루 바닥 (테두리 있는 UFO 타원 받침 0%, 무테 AO 접촉 그림자만 사용) */}
      <View pointerEvents="none" style={[styles.floor, compactBar && styles.floorCompact, isNight && styles.floorNight]} />

      {/* 3D 부클 플러시 몽망이 (터치 = 쓰다듬기) */}
      <Pressable
        onPress={onPet}
        accessibilityRole="button"
        accessibilityLabel={t('dayStudio.petBtn')}
        testID="hero-mong-plush"
        style={[styles.mongSpot, compactBar && styles.mongSpotCompact, ultraNarrow && styles.mongSpotNarrow]}
      >
        <PlushMongmangi
          pose={pose}
          size={mongSize}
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
          style={[styles.guestSpot, compactBar && styles.guestSpotCompact, ultraNarrow && styles.guestSpotNarrow]}
        >
          <MungsilFriendPlush
            friendId={visitorFriendId}
            variant="welcome"
            size={guestSize}
            bounceKey={visitorBounceKey}
            scaleX={1}
          />
        </Pressable>
      ) : null}

      {/* 하단 빠른 쓰다듬기 + 3D 간식 바 (낮 시간대 전용) */}
      {!isNight && !mourn ? (
        <View style={[styles.quickBar, compactBar && styles.quickBarCompact]}>
          <Pressable
            onPress={onPet}
            hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
            accessibilityRole="button"
            accessibilityLabel={t('dayStudio.petBtn')}
            testID="quick-pet-btn"
            style={({ pressed }) => [styles.petPill, pressed && styles.pressed]}
          >
            <KText style={styles.petPillText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {t('dayStudio.petBtn')}
            </KText>
          </Pressable>

          <View style={[styles.snackRow, compactBar && styles.snackRowCompact]}>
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
                <KText style={styles.snackText} numberOfLines={1} maxFontSizeMultiplier={1.2}>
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
    borderWidth: 1,
    borderColor: 'rgba(136, 102, 70, 0.24)',
    overflow: 'hidden',
    position: 'relative',
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  windowCompact: {
    height: 382,
  },
  windowNight: {
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowOpacity: 0,
    elevation: 0,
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
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 253, 248, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(140, 98, 66, 0.22)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    zIndex: 5,
  },
  skyPillNight: {
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  skyDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#E89B4F' },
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
    marginBottom: -3,
    paddingHorizontal: 6,
  },
  shelfPropImg: { width: 32, height: 32 },
  wallShelf: {
    width: 112,
    height: 7,
    borderRadius: 4,
    backgroundColor: 'rgba(122, 86, 56, 0.85)',
  },
  bubbleLeft: {
    position: 'absolute',
    top: 46,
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
  nightGlowPos: {
    top: -48,
    left: -34,
  },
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
    borderTopWidth: 1,
    borderTopColor: 'rgba(136, 102, 70, 0.2)',
  },
  floorCompact: {
    height: 122,
  },
  floorNight: {
    backgroundColor: '#11182B',
    borderTopColor: 'rgba(255, 255, 255, 0.06)',
  },
  mongSpot: {
    position: 'absolute',
    bottom: 52,
    left: 34,
    zIndex: 4,
  },
  mongSpotCompact: {
    bottom: 94,
  },
  mongSpotNarrow: {
    left: 16,
  },
  guestSpot: {
    position: 'absolute',
    bottom: 54,
    right: 18,
    zIndex: 4,
  },
  guestSpotCompact: {
    bottom: 96,
  },
  guestSpotNarrow: {
    right: 10,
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
  quickBarCompact: {
    flexWrap: 'wrap',
    justifyContent: 'center',
    rowGap: 6,
  },
  petPill: {
    minHeight: 40,
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: MONG_COLORS.sealRed,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 2,
  },
  petPillText: { fontFamily: SANS, fontSize: 11.5, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  snackRow: { flexDirection: 'row', gap: 5, flexShrink: 1 },
  snackRowCompact: { flexWrap: 'wrap', justifyContent: 'center' },
  snackBtn: {
    minHeight: 40,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 253, 248, 0.94)',
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.42)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.07,
    shadowRadius: 6,
    elevation: 1,
  },
  snackIcon: { width: 18, height: 18 },
  snackText: { fontFamily: SANS, fontSize: 10.5, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
