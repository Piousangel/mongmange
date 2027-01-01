// 살아있는 풀블리드 한옥 서실 디오라마 히어로(DayStudyHero v3):
// - CSS 창호지 격자선·사다리꼴 흰 햇살·갈색 알약 선반·단색 황토 바닥·네모 카드 테두리 100% 영구 삭제.
// - bg-study-day-diorama.jpg / bg-study-night-diorama.jpg 풀블리드 에지-투-에지 실물 아트 배경(상단~중앙 67% 뷰포트).
// - 기존 플로팅 PNG 소품/선반 오버레이 0건(우측 선반·청자 찻잔·붓통·등불은 디오라마 원화에 일체화).
// - 좌·중앙 창호지 영역에 1~2줄 절제 말풍선(우측 선반·캐릭터 귀와 0px 겹침) + 3D 몽망이/방문 친구 원근 착석(폭솜 scaleX >= 0 불변).
import { Canvas, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { useEffect, useState, type ReactNode } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, useWindowDimensions, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { getArtV3Source } from '../../assets/artV3Registry';
import {
  MUNGSIL_FRIENDS,
  getStudyPropSource,
  type MungsilFriendId,
  type PlushPoseId,
  type StudyPropId,
} from '../../assets/plushRegistry';
import type { MongSnackOrPetAction, StudyTimeSlot } from '../../content/daytimeContent';
import { t } from '../../i18n';
import { useLocale } from '../../i18n/react';
import { MungsilFriendPlush, PlushMongmangi } from '../../render/PlushMongmangi';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, useFontScale } from '../../ui/type';
import { MONG_COLORS, WarmBubble, triggerTactileHaptic } from '../../ui/v2';

const SNACKS: readonly {
  action: MongSnackOrPetAction;
  propId: StudyPropId;
  labelKey: 'dayStudio.snack.gotgam' | 'dayStudio.snack.yakgwa' | 'dayStudio.snack.yuja';
}[] = [
  { action: 'snack_gotgam', propId: 'snack-gotgam', labelKey: 'dayStudio.snack.gotgam' },
  { action: 'snack_yakgwa', propId: 'snack-yakgwa', labelKey: 'dayStudio.snack.yakgwa' },
  { action: 'snack_yujacha', propId: 'snack-yuja-tea', labelKey: 'dayStudio.snack.yuja' },
];

const TIME_TINT: Record<StudyTimeSlot, string | null> = {
  morning: 'rgba(255, 241, 212, 0.08)',
  day: null,
  sunset: 'rgba(218, 130, 74, 0.14)',
  night: null,
};

function BottomFeather({
  width,
  height,
  toColor,
}: {
  width: number;
  height: number;
  toColor: string;
}) {
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents="none"
        style={[
          styles.featherWrap,
          {
            height,
            backgroundImage: `linear-gradient(to bottom, rgba(0,0,0,0) 0%, ${toColor} 96%)`,
          } as ViewStyle,
        ]}
      />
    );
  }
  const transparent = toColor === MONG_COLORS.nightSurface ? 'rgba(24, 19, 16, 0)' : 'rgba(251, 244, 234, 0)';
  return (
    <View pointerEvents="none" style={[styles.featherWrap, { height }]}>
      <Canvas style={{ width, height }}>
        <Rect x={0} y={0} width={width} height={height}>
          <LinearGradient start={vec(0, 0)} end={vec(0, height)} colors={[transparent, toColor]} />
        </Rect>
      </Canvas>
    </View>
  );
}

/**
 * M1(3P): 말풍선 2줄(EN 3줄) 말줄임 잘림 방지 — 긴 대사는 문장 경계에서 자연 축약한다(낱말 중간 '…' 0).
 * 첫 문장만으로도 넘치면 원문을 그대로 두고 KText 말줄임에 맡긴다. 전체 대사는 산책·친구 시트에 그대로 남는다.
 */
export function naturalBubbleText(text: string, maxChars: number): string {
  const src = text.trim();
  if (src.length <= maxChars) return src;
  const sentences = src.match(/[^.!?。…]+[.!?。…]+["'”’)]*\s*/g);
  if (!sentences || sentences.length < 2) return src;
  let out = '';
  for (const sentence of sentences) {
    if ((out + sentence).trim().length > maxChars) break;
    out += sentence;
  }
  return out.trim() || src;
}

/** 390dp 기준 말풍선 한 줄 글자 수(13px 세리프) × 허용 줄 수 */
const BUBBLE_MAX_CHARS = { ko: 34, en: 96 } as const;

export interface DayStudyHeroProps {
  timeSlot: StudyTimeSlot;
  pose: PlushPoseId;
  speechText: string;
  speaker?: 'mong' | 'visitor';
  bounceKey: number;
  mourn?: boolean;
  /** 하위 호환용 prop (v3 디오라마 원화에 선반·소품이 일체화되어 플로팅 오버레이 미사용) */
  shelfProps?: readonly StudyPropId[];
  visitorFriendId: MungsilFriendId | null;
  visitorBounceKey?: number;
  topInset?: number;
  headerSlot?: ReactNode;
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
  visitorFriendId,
  visitorBounceKey = 0,
  topInset = 0,
  headerSlot,
  onPet,
  onSnack,
  onVisitorPress,
}: DayStudyHeroProps) {
  const { width, height } = useWindowDimensions();
  const fs = useFontScale();
  const compactBar = width < 365 || fs >= 1.35;
  const ultraNarrow = width < 350;
  const isNight = timeSlot === 'night';
  const showVisitor = Boolean(visitorFriendId && !isNight);
  const bubbleOnRight = speaker === 'visitor' && showVisitor;

  // 상단~중앙 67% 풀블리드 디오라마 높이 (390×844 기준 ~568px)
  const heroHeight = Math.max(460, Math.min(620, Math.round(height * 0.67)));
  // 756×1344(9:16) 디오라마 원화를 폭 100% 기준으로 정밀 축척해 웹·네이티브 모두 동일하게 창문·우측 선반·원목 마루를 온전히 노출
  const dioramaH = Math.round(width * (1344 / 756));
  const dioramaTop = -Math.round(Math.max(0, dioramaH - heroHeight) * 0.62);
  // 좌·중앙 창호지 상단 영역에 절제 배치 (우측 선반·캐릭터 귀와 0px 겹침 · 2줄 말줄임 잘림 방지 여유 폭)
  const bubbleMaxW = Math.min(260, Math.round(width * 0.66));
  const locale = useLocale();
  const bubbleTop = Math.max(topInset + 58, Math.round(heroHeight * 0.14));
  const mongSize = ultraNarrow ? 128 : 148;
  // 말풍선 꼬리가 몽망이 머리 위를 가리키도록(390dp 기준 ~82dp): 몽망이 좌측 11% + 머리 중심(몸 폭 42%) - 말풍선 left(18) - 꼬리 반폭
  const mongTailOffset = Math.round(width * (ultraNarrow ? 0.06 : 0.11) + mongSize * 0.42) - 23;
  const guestSize = ultraNarrow ? 92 : 106;
  const friendMeta = visitorFriendId ? MUNGSIL_FRIENDS[visitorFriendId] : null;
  const tint = TIME_TINT[timeSlot];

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
        styles.hero,
        {
          height: heroHeight,
          backgroundColor: isNight ? MONG_COLORS.nightSurface : MONG_COLORS.hanjiBase,
        },
      ]}
      testID="day-study-hero"
    >
      {/* 풀블리드 실물 한옥 서실 디오라마 (낮/밤 — 명시적 폭·높이로 웹/네이티브 100% 동일 원근 프레임) */}
      <Image
        source={getArtV3Source(isNight ? 'bg-study-night-diorama' : 'bg-study-day-diorama')}
        style={{ position: 'absolute', left: 0, top: dioramaTop, width, height: dioramaH }}
        resizeMode="cover"
        accessibilityIgnoresInvertColors
      />

      {/* 시간대별 초미세 대기 틴트(아침·노을) */}
      {tint ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: tint }]} /> : null}

      {/* 하단 14% 부드러운 한지/밤먹 페이드 (가로 이음선 0px) */}
      <BottomFeather
        width={width}
        height={Math.round(heroHeight * 0.15)}
        toColor={isNight ? MONG_COLORS.nightSurface : MONG_COLORS.hanjiBase}
      />

      {/* 단일 톤 플로팅 헤더 (safe-area 침투) */}
      {headerSlot ? (
        <View style={[styles.headerOverlay, { top: topInset + 10 }]}>{headerSlot}</View>
      ) : null}

      {/* 숨 쉬는 1~2줄 말풍선: 좌·중앙 창호지 영역 고정 (우측 선반·캐릭터 귀 0px 겹침) */}
      <WarmBubble
        text={naturalBubbleText(speechText, Math.round(BUBBLE_MAX_CHARS[locale === 'en' ? 'en' : 'ko'] * Math.min(1, bubbleMaxW / 257)))}
        night={isNight}
        tailAlign={bubbleOnRight ? 'right' : 'left'}
        tailOffset={bubbleOnRight ? 14 : mongTailOffset}
        numberOfLines={locale === 'en' ? 3 : 2}
        style={{
          ...styles.bubblePos,
          top: bubbleTop,
          left: 18,
          maxWidth: bubbleMaxW,
        }}
        testID="day-study-bubble"
      />

      {/* 3D 부클 플러시 몽망이 — 원근 원목 마루 전경 위 착석 (터치 = 쓰다듬기) */}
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

      {/* 낮 서실 뭉실단 방문 친구 (밤 21:00~05:59 및 K3/애도 시 완전 언마운트, 폭솜 scaleX >= 0 불변) */}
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

      {/* 하단 통합 인터랙션 바 (1줄 · 쓰다듬기 + 곶감·약과·유자차 글래스 칩) */}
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
  hero: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  featherWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
  },
  headerOverlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 10,
  },
  bubblePos: {
    position: 'absolute',
    zIndex: 6,
  },
  flyingSnackWrap: {
    position: 'absolute',
    bottom: 84,
    left: 104,
    zIndex: 8,
  },
  flyingSnackImg: {
    width: 26,
    height: 26,
  },
  mongSpot: {
    position: 'absolute',
    bottom: 62,
    left: '11%',
    zIndex: 4,
  },
  mongSpotCompact: {
    bottom: 98,
  },
  mongSpotNarrow: {
    left: '6%',
  },
  guestSpot: {
    position: 'absolute',
    bottom: 74,
    right: '13%',
    zIndex: 4,
  },
  guestSpotCompact: {
    bottom: 112,
  },
  guestSpotNarrow: {
    right: '5%',
  },
  quickBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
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
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: MONG_COLORS.sealRed,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#241F1B',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 8,
    elevation: 2,
  },
  petPillText: { fontFamily: SANS, fontSize: 12, fontWeight: '700', color: MONG_COLORS.hanjiElevated },
  snackRow: { flexDirection: 'row', gap: 5, flexShrink: 1 },
  snackRowCompact: { flexWrap: 'wrap', justifyContent: 'center' },
  snackBtn: {
    minHeight: 40,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(252, 249, 242, 0.88)',
    borderWidth: 1,
    borderColor: MONG_COLORS.hanjiHairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    shadowColor: '#241F1B',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 1,
  },
  snackIcon: { width: 18, height: 18 },
  snackText: { fontFamily: SANS, fontSize: 11, fontWeight: '700', color: MONG_COLORS.inkPrimary },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
