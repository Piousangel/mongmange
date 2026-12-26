// 3D 촉각 낙관·상태·먹방울 칩(SealChip): 헤더 날짜 리본, 먹방울 칩, 주홍 낙관 버튼에 사용.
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

const TONE_MAP: Record<SealChipTone, { bg: string; border: string; lip: string; text: string }> = {
  hanji: {
    bg: MONG_COLORS.hanjiElevated,
    border: MONG_COLORS.hanjiCardBorder,
    lip: MONG_COLORS.hanjiCardLip,
    text: MONG_COLORS.inkPrimary,
  },
  drop: {
    bg: MONG_COLORS.inkDropSoft,
    border: MONG_COLORS.inkDropBorder,
    lip: '#93B2CC',
    text: MONG_COLORS.inkDropLip,
  },
  seal: {
    bg: MONG_COLORS.sealRed,
    border: MONG_COLORS.sealRed,
    lip: MONG_COLORS.sealRedLip,
    text: MONG_COLORS.hanjiElevated,
  },
  night: {
    bg: MONG_COLORS.nightCard,
    border: MONG_COLORS.nightCardBorder,
    lip: MONG_COLORS.nightCardLip,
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
        {
          backgroundColor: pal.bg,
          borderColor: pal.border,
          borderBottomColor: pal.lip,
        },
        style,
      ]}
    >
      <View pointerEvents="none" style={styles.specular} />
      {dotColor ? <View style={[styles.dot, { backgroundColor: dotColor }]} /> : null}
      {icon}
      <KText
        style={[styles.text, serif && styles.serif, { color: pal.text }]}
        serif={serif ? 'title' : undefined}
        numberOfLines={1}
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
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1.5,
    borderBottomWidth: 3.5,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    shadowColor: '#3B2B1E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
    overflow: 'hidden',
  },
  square: {
    width: 38,
    height: 38,
    minHeight: 38,
    paddingHorizontal: 0,
    paddingVertical: 0,
    borderRadius: 11,
  },
  specular: {
    position: 'absolute',
    top: 0,
    left: 6,
    right: 6,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  dot: { width: 9, height: 9, borderRadius: 5 },
  text: { fontFamily: SANS, fontSize: 12.5, fontWeight: '700' },
  serif: { fontFamily: SERIF, fontSize: 15 },
  pressed: { transform: [{ translateY: 2 }], opacity: 0.92 },
});
