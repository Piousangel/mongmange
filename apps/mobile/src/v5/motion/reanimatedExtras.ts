// v5.0 Deepcraft Reanimated Extra Primitives & Safe Tactile Haptics
// - Keeps apps/mobile/src/ui/motion/reanimatedSafe.ts untouched so all existing test mocks stay 100% compatible.
// - Falls back cleanly in headless Node Vitest suites without crashing module load.
import { androidHapticOf } from '../../audio/haptics';
import { getMixerState, type V5FoleyHapticStyle } from '../../audio/v5FoleyRegistry';
import { optionalModule } from '../../lib/optionalModule';
import { safeWithTiming } from '../../ui/motion/reanimatedSafe';

interface ReanimatedExtrasModuleLike {
  readonly withSequence?: <T>(...animations: T[]) => T;
  readonly withDelay?: <T>(delayMs: number, animation: T) => T;
  readonly withTiming?: <T>(toValue: T, config?: { readonly duration?: number; readonly easing?: unknown }) => T;
  readonly Easing?: {
    readonly linear?: unknown;
    readonly inOut?: (fn: unknown) => unknown;
    readonly out?: (fn: unknown) => unknown;
    readonly in?: (fn: unknown) => unknown;
    readonly sin?: unknown;
    readonly cubic?: unknown;
    readonly quad?: unknown;
  };
}

interface ExpoHapticsLike {
  readonly selectionAsync?: () => Promise<void>;
  readonly impactAsync?: (style: string) => Promise<void>;
  readonly performAndroidHapticsAsync?: (type: string) => Promise<void>;
}

const rawReanimated = optionalModule<ReanimatedExtrasModuleLike>(() => require('react-native-reanimated'));

export const safeEasingLinear: unknown = rawReanimated?.Easing?.linear;

export const safeEasingInOutSine: unknown =
  rawReanimated?.Easing?.inOut && rawReanimated?.Easing?.sin
    ? rawReanimated.Easing.inOut(rawReanimated.Easing.sin)
    : undefined;

export const safeEasingOutCubic: unknown =
  rawReanimated?.Easing?.out && rawReanimated?.Easing?.cubic
    ? rawReanimated.Easing.out(rawReanimated.Easing.cubic)
    : undefined;

export const safeEasingOutQuad: unknown =
  rawReanimated?.Easing?.out && rawReanimated?.Easing?.quad
    ? rawReanimated.Easing.out(rawReanimated.Easing.quad)
    : undefined;

export const safeEasingInQuad: unknown =
  rawReanimated?.Easing?.in && rawReanimated?.Easing?.quad
    ? rawReanimated.Easing.in(rawReanimated.Easing.quad)
    : undefined;

export function safeWithSequence<T>(...animations: T[]): T {
  if (rawReanimated?.withSequence && animations.length > 0) {
    return rawReanimated.withSequence(...animations);
  }
  return animations[animations.length - 1] as T;
}

export function safeWithDelay<T>(delayMs: number, animation: T): T {
  if (rawReanimated?.withDelay) {
    return rawReanimated.withDelay(delayMs, animation);
  }
  return animation;
}

export function safeWithTimingEased<T>(
  toValue: T,
  config?: { readonly duration?: number; readonly easing?: unknown },
): T {
  if (rawReanimated?.withTiming) {
    return rawReanimated.withTiming(toValue, config);
  }
  return safeWithTiming(toValue, { duration: config?.duration });
}

function detectPlatformOs(): string {
  const rn = optionalModule<{ Platform?: { OS?: string } }>(() => require('react-native'));
  return typeof rn?.Platform?.OS === 'string' ? rn.Platform.OS : 'ios';
}

/**
 * Triggers a gentle tactile haptic synchronized with touch/drag/door/chime/pond interactions.
 * Strictly honors the v5 AudioMixer haptics mute/volume channel and never throws in headless tests.
 */
export async function triggerTactileHaptic(style: V5FoleyHapticStyle): Promise<void> {
  const mixer = getMixerState();
  if (mixer.haptics.muted || mixer.haptics.volume <= 0) return;

  const hapticsMod = optionalModule<ExpoHapticsLike>(() => require('expo-haptics'));
  if (!hapticsMod) return;

  const os = detectPlatformOs();
  if (os === 'android' && hapticsMod.performAndroidHapticsAsync) {
    const mapped =
      style === 'selection'
        ? ({ kind: 'selection' } as const)
        : ({ kind: 'impact', style } as const);
    try {
      await hapticsMod.performAndroidHapticsAsync(androidHapticOf(mapped));
    } catch {
      // Ignore OS haptic restriction
    }
    return;
  }

  try {
    if (style === 'selection' && hapticsMod.selectionAsync) {
      await hapticsMod.selectionAsync();
    } else if (hapticsMod.impactAsync) {
      await hapticsMod.impactAsync(style);
    }
  } catch {
    // Ignore OS quiet/low-power mode restriction
  }
}
