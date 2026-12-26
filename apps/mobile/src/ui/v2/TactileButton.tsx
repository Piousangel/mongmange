// 4티어 3D 촉각 버튼(01-UI-COMPONENT-CRAFT-BIBLE.md 규격):
// - 하단 3D 베젤 립(3~4dp) + 상단 1px 내부 하이라이트(specular) + react-native-reanimated 스프링 눌림
// - expo-haptics 140ms 쿨다운 저자극 촉각 피드백 + useReduceMotion() 존중
// - 최소 터치 높이 48dp+ 보장, 플랫 1px 외곽선 전용 버튼 0%
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { optionalModule } from '../../lib/optionalModule';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, SERIF, track } from '../type';
import { MONG_COLORS } from './mongTokens';

export type TactileTier = 'primary' | 'secondary' | 'tonal' | 'seal';
export type TactileTone = 'seal' | 'ink' | 'drop' | 'hanji' | 'night';

interface ExpoHapticsLike {
  impactAsync?: (style: unknown) => Promise<void>;
  ImpactFeedbackStyle?: { Light?: unknown; Medium?: unknown };
}

const expoHaptics = optionalModule<ExpoHapticsLike>(() => require('expo-haptics'));
let lastHapticAt = 0;

export function triggerTactileHaptic(tier: TactileTier): void {
  if (Platform.OS === 'web') return;
  const now = Date.now();
  if (now - lastHapticAt < 140) return;
  lastHapticAt = now;
  const style =
    tier === 'primary' || tier === 'seal'
      ? expoHaptics?.ImpactFeedbackStyle?.Medium
      : expoHaptics?.ImpactFeedbackStyle?.Light;
  if (expoHaptics?.impactAsync && style !== undefined) {
    void expoHaptics.impactAsync(style).catch(() => undefined);
  }
}

export interface TactilePalette {
  surface: string;
  lip: string;
  text: string;
  border?: string;
}

export function tactilePaletteOf(tier: TactileTier, tone?: TactileTone): TactilePalette {
  if (tone === 'night') {
    return {
      surface: '#263252',
      lip: '#0B0F1A',
      text: MONG_COLORS.nightText,
      border: '#3C4D77',
    };
  }
  if (tone === 'ink') {
    return {
      surface: MONG_COLORS.boucleCharcoal,
      lip: MONG_COLORS.boucleLip,
      text: MONG_COLORS.hanjiElevated,
    };
  }
  if (tone === 'drop') {
    return {
      surface: MONG_COLORS.inkDropBlue,
      lip: MONG_COLORS.inkDropLip,
      text: MONG_COLORS.hanjiElevated,
    };
  }
  if (tier === 'primary' || tier === 'seal' || tone === 'seal') {
    return {
      surface: MONG_COLORS.sealRed,
      lip: MONG_COLORS.sealRedLip,
      text: MONG_COLORS.hanjiElevated,
    };
  }
  if (tier === 'tonal') {
    return {
      surface: MONG_COLORS.inkDropSoft,
      lip: '#93B2CC',
      text: MONG_COLORS.inkDropLip,
      border: MONG_COLORS.inkDropBorder,
    };
  }
  return {
    surface: MONG_COLORS.hanjiElevated,
    lip: MONG_COLORS.hanjiCardLip,
    text: MONG_COLORS.inkPrimary,
    border: MONG_COLORS.hanjiCardBorder,
  };
}

export interface TactileButtonProps {
  label: string;
  tier?: TactileTier;
  tone?: TactileTone;
  serif?: boolean;
  icon?: ReactNode;
  onPress: () => void;
  disabled?: boolean;
  selected?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  style?: ViewStyle;
}

export function TactileButton({
  label,
  tier = 'primary',
  tone,
  serif = false,
  icon,
  onPress,
  disabled = false,
  selected,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
}: TactileButtonProps) {
  const reducedMotion = useReduceMotion();
  const pressed = useSharedValue(0);
  const pal = tactilePaletteOf(tier, tone);
  const lipHeight = tier === 'secondary' ? 3 : 4;
  const pressDepth = tier === 'secondary' ? 2 : 3;
  const minHeight = tier === 'seal' ? 52 : tier === 'tonal' ? 48 : 52;
  const radius = tier === 'secondary' ? 999 : tier === 'seal' ? 14 : 16;

  const faceStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        opacity: pressed.value > 0.5 ? 0.88 : 1,
        transform: [{ translateY: 0 }, { scale: 1 }],
      };
    }
    return {
      opacity: 1,
      transform: [
        { translateY: pressed.value * pressDepth },
        { scale: 1 - pressed.value * 0.025 },
      ],
    };
  });

  return (
    <Pressable
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, ...(selected !== undefined ? { selected } : {}) }}
      testID={testID}
      onPressIn={() => {
        pressed.value = reducedMotion ? 1 : withSpring(1, { damping: 18, stiffness: 360 });
      }}
      onPressOut={() => {
        pressed.value = reducedMotion ? 0 : withSpring(0, { damping: 16, stiffness: 320 });
      }}
      onPress={() => {
        if (disabled) return;
        triggerTactileHaptic(tier);
        onPress();
      }}
      style={[styles.wrap, { paddingBottom: lipHeight, opacity: disabled ? 0.45 : 1 }, style]}
    >
      <View
        pointerEvents="none"
        style={[styles.lipBase, { top: lipHeight, borderRadius: radius, backgroundColor: pal.lip }]}
      />
      <Animated.View
        style={[
          styles.face,
          faceStyle,
          {
            minHeight,
            borderRadius: radius,
            backgroundColor: pal.surface,
            borderColor: pal.border ?? 'transparent',
            borderWidth: pal.border ? 1.5 : 0,
          },
        ]}
      >
        <View
          pointerEvents="none"
          style={[styles.specular, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
        />
        <View style={styles.row}>
          {icon ? <View style={styles.iconSlot}>{icon}</View> : null}
          <KText
            style={[
              styles.label,
              serif ? styles.labelSerif : styles.labelSans,
              { color: pal.text },
            ]}
            serif={serif ? 'title' : undefined}
            maxFontSizeMultiplier={1.45}
          >
            {label}
          </KText>
        </View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'relative' },
  lipBase: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  face: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 6,
    elevation: 4,
    overflow: 'hidden',
  },
  specular: {
    position: 'absolute',
    top: 0,
    left: 10,
    right: 10,
    height: 1.5,
    backgroundColor: 'rgba(255, 255, 255, 0.42)',
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  iconSlot: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  labelSans: { fontFamily: SANS, letterSpacing: track.sans },
  labelSerif: { fontFamily: SERIF, letterSpacing: track.serif(15) },
});
