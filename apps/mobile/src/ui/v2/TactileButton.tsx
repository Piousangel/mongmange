// 정갈한 한지 촉각 버튼(TactileButton):
// - 플라스틱 3D 립(borderBottomWidth/이중 플린스) 0% — 균일 1px 헤어라인 또는 무테 표면 + 부드러운 소프트 섀도우.
// - react-native-reanimated 부드러운 scale(0.975) 눌림 + expo-haptics 140ms 쿨다운 + useReduceMotion() 존중.
// - 최소 터치 높이 48dp+ 보장.
import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { optionalModule } from '../../lib/optionalModule';
import { useReduceMotion } from '../../render/reduceMotion';
import { KText, SANS, SERIF, track } from '../type';
import { MONG_COLORS } from './mongTokens';

export type TactileTier = 'primary' | 'secondary' | 'tonal' | 'seal';
export type TactileTone = 'seal' | 'ink' | 'hanji' | 'night';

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
  text: string;
  border?: string;
}

export function tactilePaletteOf(tier: TactileTier, tone?: TactileTone): TactilePalette {
  if (tone === 'night') {
    return {
      surface: MONG_COLORS.nightGlass,
      text: MONG_COLORS.nightText,
      border: MONG_COLORS.nightGlassBorder,
    };
  }
  if (tone === 'ink') {
    return {
      surface: MONG_COLORS.inkPrimary,
      text: MONG_COLORS.hanjiElevated,
    };
  }
  if (tone === 'hanji') {
    return {
      surface: MONG_COLORS.hanjiWarmTint,
      text: MONG_COLORS.inkPrimary,
      border: MONG_COLORS.hanjiHairline,
    };
  }
  if (tier === 'primary' || tier === 'seal' || tone === 'seal') {
    return {
      surface: MONG_COLORS.sealRed,
      text: MONG_COLORS.hanjiElevated,
    };
  }
  if (tier === 'tonal') {
    return {
      surface: MONG_COLORS.hanjiWarmTint,
      text: MONG_COLORS.inkPrimary,
      border: MONG_COLORS.hanjiHairline,
    };
  }
  return {
    surface: MONG_COLORS.hanjiElevated,
    text: MONG_COLORS.inkPrimary,
    border: 'rgba(36, 31, 27, 0.16)',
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
  const minHeight = tier === 'tonal' ? 48 : 50;
  const radius = tier === 'secondary' ? 999 : 15;

  const faceStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return {
        opacity: pressed.value > 0.5 ? 0.88 : 1,
        transform: [{ scale: 1 }],
      };
    }
    return {
      opacity: 1 - pressed.value * 0.06,
      transform: [{ scale: 1 - pressed.value * 0.025 }],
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
        pressed.value = reducedMotion ? 1 : withSpring(1, { damping: 20, stiffness: 380 });
      }}
      onPressOut={() => {
        pressed.value = reducedMotion ? 0 : withSpring(0, { damping: 18, stiffness: 320 });
      }}
      onPress={() => {
        if (disabled) return;
        triggerTactileHaptic(tier);
        onPress();
      }}
      style={[styles.wrap, { opacity: disabled ? 0.45 : 1 }, style]}
    >
      <Animated.View
        style={[
          styles.face,
          faceStyle,
          {
            minHeight,
            borderRadius: radius,
            backgroundColor: pal.surface,
            borderColor: pal.border ?? 'transparent',
            borderWidth: pal.border ? 1 : 0,
          },
          tone === 'night' && styles.faceNightShadow,
        ]}
      >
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
  face: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 11,
    shadowColor: '#2A1D12',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 3,
    overflow: 'hidden',
  },
  faceNightShadow: {
    shadowOpacity: 0,
    elevation: 0,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, flexShrink: 1, maxWidth: '100%' },
  iconSlot: { alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 15, lineHeight: 21, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  labelSans: { fontFamily: SANS, letterSpacing: track.sans },
  labelSerif: { fontFamily: SERIF, letterSpacing: track.serif(15) },
});
