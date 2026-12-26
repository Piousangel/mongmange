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
  testID,
  style,
}: {
  text: string;
  night?: boolean;
  tailAlign?: 'left' | 'center' | 'right';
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
        maxFontSizeMultiplier={1.4}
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
    borderRadius: 18,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderWidth: 1,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.08,
    shadowRadius: 14,
    elevation: 3,
    position: 'relative',
  },
  bubbleDay: {
    backgroundColor: 'rgba(255, 253, 248, 0.96)',
    borderColor: 'rgba(182, 165, 142, 0.38)',
  },
  bubbleNight: {
    backgroundColor: 'rgba(22, 30, 50, 0.9)',
    borderColor: 'rgba(255, 255, 255, 0.09)',
    shadowColor: '#050812',
    shadowOpacity: 0.28,
  },
  bubbleText: {
    fontFamily: SERIF,
    fontSize: 13.5,
    lineHeight: 21,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(13.5),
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
    backgroundColor: 'rgba(255, 253, 248, 0.96)',
    borderRightColor: 'rgba(182, 165, 142, 0.38)',
    borderBottomColor: 'rgba(182, 165, 142, 0.38)',
  },
  tailNight: {
    backgroundColor: 'rgba(22, 30, 50, 0.9)',
    borderRightColor: 'rgba(255, 255, 255, 0.09)',
    borderBottomColor: 'rgba(255, 255, 255, 0.09)',
  },
  card: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(182, 165, 142, 0.32)',
    padding: 14,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.06,
    shadowRadius: 14,
    elevation: 2,
    overflow: 'hidden',
  },
  cardWood: {
    backgroundColor: '#F3E9DA',
    borderColor: 'rgba(148, 114, 80, 0.24)',
  },
  cardNight: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderColor: 'rgba(255, 255, 255, 0.08)',
    shadowOpacity: 0,
    elevation: 0,
  },
  cardPromise: {
    backgroundColor: MONG_COLORS.promiseBg,
    borderColor: 'rgba(122, 166, 136, 0.38)',
  },
});
