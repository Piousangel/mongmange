// 정갈한 낙관·상태·먹방울 칩(SealChip): 균일 1px 헤어라인 또는 무테 표면 + 부드러운 그림자(borderBottomWidth 0%).
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { KText, SANS, SERIF } from '../type';
import { MONG_COLORS } from './mongTokens';
import { triggerTactileHaptic } from './TactileButton';

export type SealChipTone = 'hanji' | 'drop' | 'seal' | 'night';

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

const TONE_MAP: Record<SealChipTone, { bg: string; border: string; text: string }> = {
  hanji: {
    bg: MONG_COLORS.hanjiElevated,
    border: 'rgba(182, 165, 142, 0.38)',
    text: MONG_COLORS.inkPrimary,
  },
  drop: {
    bg: MONG_COLORS.inkDropSoft,
    border: 'rgba(58, 90, 120, 0.22)',
    text: MONG_COLORS.inkDropLip,
  },
  seal: {
    bg: MONG_COLORS.sealRed,
    border: 'transparent',
    text: MONG_COLORS.hanjiElevated,
  },
  night: {
    bg: 'rgba(255, 255, 255, 0.06)',
    border: 'rgba(255, 255, 255, 0.1)',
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
        tone === 'night' && styles.chipNight,
        {
          backgroundColor: pal.bg,
          borderColor: pal.border,
          borderWidth: pal.border === 'transparent' ? 0 : 1,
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
    width: 38,
    height: 38,
    minHeight: 38,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 11,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  text: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
  serif: { fontFamily: SERIF, fontSize: 15 },
  pressed: { transform: [{ scale: 0.97 }], opacity: 0.9 },
});
