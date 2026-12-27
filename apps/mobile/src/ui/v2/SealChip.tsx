// 정갈한 낙관·상태·먹방울 칩(SealChip): 균일 1px 헤어라인 또는 무테 표면 + 부드러운 그림자(borderBottomWidth 0%).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { KText, SANS, SERIF } from '../type';
import { MONG_COLORS } from './mongTokens';
import { triggerTactileHaptic } from './TactileButton';

export type SealChipTone = 'hanji' | 'seal' | 'night' | 'nightSeal';

export interface SealChipProps {
  label: string;
  tone?: SealChipTone;
  dotColor?: string;
  serif?: boolean;
  compactSquare?: boolean;
  icon?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  testID?: string;
  style?: ViewStyle;
}

const TONE_MAP: Record<SealChipTone, { bg: string; border: string; borderWidth: number; text: string }> = {
  hanji: {
    bg: MONG_COLORS.hanjiGlass,
    border: MONG_COLORS.hanjiHairline,
    borderWidth: 1,
    text: MONG_COLORS.inkPrimary,
  },
  seal: {
    bg: 'rgba(252, 249, 242, 0.90)',
    border: MONG_COLORS.sealRed,
    borderWidth: 1.5,
    text: MONG_COLORS.sealRed,
  },
  night: {
    bg: MONG_COLORS.nightGlass,
    border: MONG_COLORS.nightGlassBorder,
    borderWidth: 1,
    text: MONG_COLORS.nightText,
  },
  nightSeal: {
    bg: 'rgba(201, 164, 107, 0.14)',
    border: 'rgba(201, 164, 107, 0.38)',
    borderWidth: 1,
    text: MONG_COLORS.nightText,
  },
};

export function SealChip({
  label,
  tone = 'hanji',
  dotColor,
  serif = false,
  compactSquare = false,
  icon,
  onPress,
  accessibilityLabel,
  testID,
  style,
}: SealChipProps) {
  const pal = TONE_MAP[tone];
  const content = (
    <View
      style={[
        styles.chip,
        compactSquare && styles.square,
        tone === 'night' || tone === 'nightSeal' ? styles.chipNight : null,
        {
          backgroundColor: pal.bg,
          borderColor: pal.border,
          borderWidth: pal.borderWidth,
        },
        style,
      ]}
    >
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      {icon}
      <KText
        style={[styles.text, serif && styles.serif, { color: pal.text }]}
        serif={serif ? 'title' : undefined}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.8}
        maxFontSizeMultiplier={1.35}
      >
        {label}
      </KText>
    </View>
  );

  if (!onPress) {
    return (
      <View testID={testID} accessible accessibilityLabel={accessibilityLabel ?? label}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      onPress={() => {
        triggerTactileHaptic('seal');
        onPress();
      }}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      testID={testID}
      style={({ pressed }) => [pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    minHeight: 36,
    maxWidth: '100%',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#2E2318',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
    overflow: 'hidden',
  },
  chipNight: {
    shadowOpacity: 0,
    elevation: 0,
  },
  square: {
    width: 36,
    height: 36,
    minHeight: 36,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 10,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  text: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
  serif: { fontFamily: SERIF, fontSize: 15 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
