// 정갈한 한지 말풍선(WarmBubble) + 무지/고요 서피스 카드(HanjiCard).
// - 단일 View borderWidth + borderBottomWidth + borderRadius 혼용 0% (모서리 깨짐 원천 차단).
// - 균일 1px 헤어라인 + 부드러운 소프트 섀도우 + 여유로운 상하 패딩(텍스트 클리핑 0%).
import type { ReactNode } from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { KText, SERIF, track } from '../type';
import { MONG_COLORS } from './mongTokens';

export function WarmBubble({
  text,
  night = false,
  tailAlign = 'left',
  tailOffset,
  numberOfLines = 2,
  testID,
  style,
}: {
  text: string;
  night?: boolean;
  tailAlign?: 'left' | 'center' | 'right';
  /** 꼬리 위치 미세 정렬(dp): left 정렬은 말풍선 왼쪽에서, right 정렬은 오른쪽에서 잰 거리. 캐릭터 머리 위를 정확히 가리킨다 */
  tailOffset?: number;
  numberOfLines?: number;
  testID?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.bubble,
        night ? styles.bubbleNight : styles.bubbleDay,
        style,
      ]}
      testID={testID}
    >
      <KText
        style={[styles.bubbleText, night && styles.bubbleTextNight]}
        serif="title"
        numberOfLines={numberOfLines}
        ellipsizeMode="tail"
        maxFontSizeMultiplier={1.35}
      >
        {text}
      </KText>
      <View
        pointerEvents="none"
        style={[
          styles.tail,
          tailAlign === 'center'
            ? styles.tailCenter
            : tailAlign === 'right'
              ? styles.tailRight
              : styles.tailLeft,
          tailOffset !== undefined && Number.isFinite(tailOffset) && tailAlign !== 'center'
            ? tailAlign === 'right'
              ? { right: Math.max(12, tailOffset) }
              : { left: Math.max(12, tailOffset) }
            : null,
          night ? styles.tailNight : styles.tailDay,
        ]}
      />
    </View>
  );
}

export function HanjiCard({
  children,
  tone = 'day',
  testID,
  style,
}: {
  children: ReactNode;
  tone?: 'day' | 'wood' | 'night' | 'promise';
  testID?: string;
  style?: ViewStyle;
}) {
  return (
    <View
      style={[
        styles.card,
        tone === 'wood' && styles.cardWood,
        tone === 'night' && styles.cardNight,
        tone === 'promise' && styles.cardPromise,
        style,
      ]}
      testID={testID}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 2,
    position: 'relative',
  },
  bubbleDay: {
    backgroundColor: 'rgba(252, 249, 242, 0.92)',
    borderColor: MONG_COLORS.hanjiHairline,
  },
  bubbleNight: {
    backgroundColor: 'rgba(24, 19, 16, 0.88)',
    borderColor: MONG_COLORS.nightGlassBorder,
    shadowColor: '#0D0907',
    shadowOpacity: 0.24,
  },
  bubbleText: {
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 19.5,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(13),
  },
  bubbleTextNight: { color: MONG_COLORS.nightText },
  tail: {
    position: 'absolute',
    bottom: -5,
    width: 10,
    height: 10,
    transform: [{ rotate: '45deg' }],
    borderRightWidth: 1,
    borderBottomWidth: 1,
  },
  tailLeft: { left: 46 },
  tailCenter: { alignSelf: 'center' },
  tailRight: { right: 44 },
  tailDay: {
    backgroundColor: 'rgba(252, 249, 242, 0.92)',
    borderRightColor: MONG_COLORS.hanjiHairline,
    borderBottomColor: MONG_COLORS.hanjiHairline,
  },
  tailNight: {
    backgroundColor: 'rgba(24, 19, 16, 0.88)',
    borderRightColor: MONG_COLORS.nightGlassBorder,
    borderBottomColor: MONG_COLORS.nightGlassBorder,
  },
  card: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: MONG_COLORS.hanjiHairline,
    padding: 14,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
    overflow: 'hidden',
  },
  cardWood: {
    backgroundColor: MONG_COLORS.hanjiWarmTint,
    borderColor: 'rgba(36, 31, 27, 0.08)',
  },
  cardNight: {
    backgroundColor: MONG_COLORS.nightGlass,
    borderColor: MONG_COLORS.nightGlassBorder,
    shadowOpacity: 0,
    elevation: 0,
  },
  cardPromise: {
    backgroundColor: MONG_COLORS.hanjiWarmTint,
    borderColor: 'rgba(36, 31, 27, 0.08)',
  },
});
