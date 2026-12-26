// 볼록한 한지 말풍선(WarmBubble) + 다층 한지 카드(HanjiCard).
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
      <View pointerEvents="none" style={[styles.specular, night && styles.specularNight]} />
      <KText
        style={[styles.bubbleText, night && styles.bubbleTextNight]}
        serif="title"
        maxFontSizeMultiplier={1.45}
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
      <View pointerEvents="none" style={[styles.specular, tone === 'night' && styles.specularNight]} />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    borderRadius: 16,
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 3,
    position: 'relative',
  },
  bubbleDay: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderColor: '#D7C6AF',
    borderBottomColor: '#C4B094',
  },
  bubbleNight: {
    backgroundColor: MONG_COLORS.nightCard,
    borderColor: MONG_COLORS.nightCardBorder,
    borderBottomColor: MONG_COLORS.nightCardLip,
  },
  bubbleText: {
    fontFamily: SERIF,
    fontSize: 13.5,
    lineHeight: 20,
    color: MONG_COLORS.inkPrimary,
    letterSpacing: track.serif(13.5),
  },
  bubbleTextNight: { color: MONG_COLORS.nightText },
  tail: {
    position: 'absolute',
    bottom: -7,
    width: 12,
    height: 12,
    transform: [{ rotate: '45deg' }],
    borderRightWidth: 1.5,
    borderBottomWidth: 2.5,
    borderBottomRightRadius: 3,
  },
  tailLeft: { left: 48 },
  tailCenter: { alignSelf: 'center' },
  tailRight: { right: 44 },
  tailDay: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRightColor: '#D7C6AF',
    borderBottomColor: '#C4B094',
  },
  tailNight: {
    backgroundColor: MONG_COLORS.nightCard,
    borderRightColor: MONG_COLORS.nightCardBorder,
    borderBottomColor: MONG_COLORS.nightCardLip,
  },
  card: {
    backgroundColor: MONG_COLORS.hanjiElevated,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: MONG_COLORS.hanjiCardBorder,
    borderBottomWidth: 4,
    borderBottomColor: MONG_COLORS.hanjiCardLip,
    padding: 13,
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 3,
    overflow: 'hidden',
  },
  cardWood: {
    backgroundColor: '#EFE4D1',
    borderColor: '#9F7450',
    borderTopWidth: 2.5,
    borderTopColor: MONG_COLORS.woodRim,
    borderBottomWidth: 5,
    borderBottomColor: MONG_COLORS.woodDeep,
  },
  cardNight: {
    backgroundColor: MONG_COLORS.nightCard,
    borderColor: MONG_COLORS.nightCardBorder,
    borderBottomWidth: 4.5,
    borderBottomColor: MONG_COLORS.nightCardLip,
  },
  cardPromise: {
    backgroundColor: MONG_COLORS.promiseBg,
    borderColor: MONG_COLORS.promiseBorder,
    borderBottomWidth: 3.5,
    borderBottomColor: MONG_COLORS.promiseLip,
  },
  specular: {
    position: 'absolute',
    top: 0,
    left: 12,
    right: 12,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
  },
  specularNight: { backgroundColor: 'rgba(255, 255, 255, 0.14)' },
});
