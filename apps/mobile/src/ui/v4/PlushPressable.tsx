// Mongmangi v4 Phase A — PlushPressable (Reanimated 60fps 0.97 Spring + Flat Warm Rim + Zero Android Elevation).
// - Enforces elevation: 0 (zero murky Material-2 gray shadow), borderCurve: 'continuous', squircle radius (14~16),
//   and 1px warm rim from MIDS_COLORS[mode].border.rim.
// - Respects reduceMotion, quietRestMode, and disabled 100% (halts spring scale immediately).
import { useEffect, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  type Insets,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  MIDS_RADIUS,
  MIDS_SPACING,
  getMidsStateStyle,
  getMidsTheme,
  type MidsThemeMode,
} from '../../design-system';
import {
  REANIMATED_RUNTIME_AVAILABLE,
  ReanimatedView,
  safeCancelAnimation,
  safeWithSpring,
  useSafeAnimatedStyle,
  useSafeSharedValue,
} from '../motion/reanimatedSafe';

export const PLUSH_PRESS_SCALE = 0.97 as const;

const PLUSH_SPRING_CONFIG = {
  damping: 18,
  stiffness: 360,
  mass: 0.8,
} as const;

export type PlushPressableRadius = 'squircle' | 'seal' | 'chip' | 'pill';

function resolveRadiusPx(radius: PlushPressableRadius): number {
  switch (radius) {
    case 'seal':
      return MIDS_RADIUS.seal;
    case 'chip':
      return MIDS_RADIUS.chip;
    case 'pill':
      return MIDS_RADIUS.pill;
    case 'squircle':
    default:
      return MIDS_RADIUS.squircle;
  }
}

export interface PlushPressableProps {
  readonly children?: ReactNode;
  readonly onPress?: () => void;
  readonly disabled?: boolean;
  readonly selected?: boolean;
  readonly expanded?: boolean;
  readonly themeMode?: MidsThemeMode;
  readonly radius?: PlushPressableRadius;
  readonly withWarmRim?: boolean;
  readonly reduceMotion?: boolean;
  readonly quietRestMode?: boolean;
  readonly hitSlop?: number | Insets;
  readonly accessibilityLabel?: string;
  readonly accessibilityHint?: string;
  readonly testID?: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly contentStyle?: StyleProp<ViewStyle>;
}

export function PlushPressable({
  children,
  onPress,
  disabled = false,
  selected,
  expanded,
  themeMode = 'light',
  radius = 'squircle',
  withWarmRim = false,
  reduceMotion = false,
  quietRestMode = false,
  hitSlop,
  accessibilityLabel,
  accessibilityHint,
  testID,
  style,
  contentStyle,
}: PlushPressableProps) {
  const theme = getMidsTheme(themeMode);
  const disabledSpec = getMidsStateStyle('disabled', theme.mode);
  const motionHalted = Boolean(disabled || reduceMotion || quietRestMode);
  const pressScale = useSafeSharedValue<number>(1);
  const pressOpacity = useSafeSharedValue<number>(1);
  const borderRadius = resolveRadiusPx(radius);

  useEffect(() => {
    if (motionHalted) {
      safeCancelAnimation(pressScale);
      safeCancelAnimation(pressOpacity);
      pressScale.value = 1;
      pressOpacity.value = 1;
    }
    return () => {
      safeCancelAnimation(pressScale);
      safeCancelAnimation(pressOpacity);
    };
  }, [motionHalted, pressOpacity, pressScale]);

  const animatedStyle = useSafeAnimatedStyle(() => {
    'worklet';
    return {
      opacity: pressOpacity.value,
      transform: [{ scale: pressScale.value }],
    };
  });

  const handlePressIn = () => {
    if (disabled) return;
    pressOpacity.value = theme.states.pressed.opacity;
    if (!motionHalted) {
      pressScale.value = safeWithSpring(PLUSH_PRESS_SCALE, PLUSH_SPRING_CONFIG);
    }
  };

  const handlePressOut = () => {
    pressOpacity.value = 1;
    if (!motionHalted) {
      pressScale.value = safeWithSpring(1, PLUSH_SPRING_CONFIG);
    } else {
      pressScale.value = 1;
    }
  };

  const rimStyle: ViewStyle | undefined = withWarmRim
    ? {
        borderWidth: 1,
        borderColor: theme.colors.border.rim.hex,
      }
    : undefined;

  return (
    <Pressable
      disabled={disabled}
      onPress={disabled ? undefined : onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      hitSlop={hitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityState={{
        disabled,
        ...(selected !== undefined ? { selected } : {}),
        ...(expanded !== undefined ? { expanded } : {}),
      }}
      style={({ pressed }) => [
        styles.pressableBase,
        {
          borderRadius,
          borderCurve: 'continuous',
          elevation: 0,
        },
        rimStyle,
        disabled ? { opacity: disabledSpec.opacity } : undefined,
        !REANIMATED_RUNTIME_AVAILABLE && pressed && !disabled
          ? {
              opacity: theme.states.pressed.opacity,
              transform: motionHalted ? undefined : [{ scale: PLUSH_PRESS_SCALE }],
            }
          : undefined,
        style,
      ]}
      testID={testID}
    >
      <ReanimatedView
        style={[
          styles.innerBase,
          {
            borderRadius,
            borderCurve: 'continuous',
            elevation: 0,
          },
          animatedStyle,
          contentStyle,
        ]}
      >
        {children}
      </ReanimatedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressableBase: {
    minWidth: MIDS_SPACING.touchMin,
    minHeight: MIDS_SPACING.touchMin,
    elevation: 0,
  },
  innerBase: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 0,
  },
});
