// Safe Reanimated 4.7.1 runtime adapter:
// - Uses real react-native-reanimated UI-thread hooks & worklets on iOS/Android/Web and mocked Vitest suites.
// - Falls back cleanly to deterministic pure-React hooks in non-Reanimated Node Vitest suites
//   without breaking React Rules of Hooks (deterministic module-load selection).
import { useRef, type ComponentType } from 'react';
import { View, type ViewProps, type ViewStyle } from 'react-native';
import { optionalModule } from '../../lib/optionalModule';

export interface SafeSharedValue<T> {
  value: T;
}

export interface SafeSpringConfig {
  readonly damping?: number;
  readonly stiffness?: number;
  readonly mass?: number;
  readonly overshootClamping?: boolean;
}

export interface SafeTimingConfig {
  readonly duration?: number;
}

interface ReanimatedModuleLike {
  readonly default?: {
    readonly View?: ComponentType<ViewProps>;
  };
  readonly View?: ComponentType<ViewProps>;
  readonly useSharedValue?: <T>(initial: T) => SafeSharedValue<T>;
  readonly useAnimatedStyle?: (updater: () => ViewStyle) => ViewStyle;
  readonly withSpring?: <T>(toValue: T, config?: SafeSpringConfig) => T;
  readonly withTiming?: <T>(toValue: T, config?: SafeTimingConfig) => T;
  readonly withRepeat?: <T>(animation: T, numberOfReps?: number, reverse?: boolean) => T;
  readonly cancelAnimation?: (sharedValue: SafeSharedValue<unknown>) => void;
}

const rawReanimated = optionalModule<ReanimatedModuleLike>(() => require('react-native-reanimated'));

const hasFullReanimated = Boolean(
  rawReanimated &&
    typeof rawReanimated.useSharedValue === 'function' &&
    typeof rawReanimated.useAnimatedStyle === 'function' &&
    typeof rawReanimated.withSpring === 'function',
);

export const REANIMATED_RUNTIME_AVAILABLE: boolean = hasFullReanimated;

export const ReanimatedView: ComponentType<ViewProps> =
  (hasFullReanimated ? rawReanimated?.default?.View ?? rawReanimated?.View : undefined) ?? View;

function useFallbackSharedValue<T>(initial: T): SafeSharedValue<T> {
  const ref = useRef<SafeSharedValue<T> | null>(null);
  if (ref.current === null) {
    ref.current = { value: initial };
  }
  return ref.current;
}

function useFallbackAnimatedStyle(updater: () => ViewStyle): ViewStyle {
  return updater();
}

export const useSafeSharedValue: <T>(initial: T) => SafeSharedValue<T> =
  hasFullReanimated && rawReanimated?.useSharedValue
    ? rawReanimated.useSharedValue
    : useFallbackSharedValue;

export const useSafeAnimatedStyle: (updater: () => ViewStyle) => ViewStyle =
  hasFullReanimated && rawReanimated?.useAnimatedStyle
    ? rawReanimated.useAnimatedStyle
    : useFallbackAnimatedStyle;

export function safeWithSpring<T>(toValue: T, config?: SafeSpringConfig): T {
  if (hasFullReanimated && rawReanimated?.withSpring) {
    return rawReanimated.withSpring(toValue, config);
  }
  return toValue;
}

export function safeWithTiming<T>(toValue: T, config?: SafeTimingConfig): T {
  if (hasFullReanimated && rawReanimated?.withTiming) {
    return rawReanimated.withTiming(toValue, config);
  }
  return toValue;
}

export function safeWithRepeat<T>(animation: T, numberOfReps = -1, reverse = true): T {
  if (hasFullReanimated && rawReanimated?.withRepeat) {
    return rawReanimated.withRepeat(animation, numberOfReps, reverse);
  }
  return animation;
}

export function safeCancelAnimation(sharedValue: SafeSharedValue<unknown>): void {
  if (hasFullReanimated && rawReanimated?.cancelAnimation) {
    rawReanimated.cancelAnimation(sharedValue);
  }
}
