// M-S3 Motion Pod — 4 Tactile Haptic Presets + Optional Dynamic `expo-haptics` Adapter (0-Crash Fallback)
// Shared Bus Contract (`mongmang-v5-pod-bus.md`):
// - `soft_purr`: 골골송 리듬 펄스
// - `warm_tap`: 포근한 터치
// - `wax_stamp`: 묵직한 밀랍 도장 꾹
// - `chime_gentle`: 처마 풍경 맑은 울림

export type HanokHapticPreset = 'soft_purr' | 'warm_tap' | 'wax_stamp' | 'chime_gentle';

export type HapticImpactStyle = 'soft' | 'light' | 'medium' | 'heavy' | 'rigid';

export type HapticAndroidType =
  | 'clock-tick'
  | 'context-click'
  | 'virtual-key'
  | 'long-press'
  | 'confirm'
  | 'segment-frequent-tick';

export interface HapticPulseStep {
  readonly delayMs: number;
  readonly kind: 'impact' | 'selection' | 'notification';
  readonly impactStyle?: HapticImpactStyle;
  readonly notificationType?: 'success' | 'warning';
  readonly androidType: HapticAndroidType;
}

export interface HapticPresetSpec {
  readonly id: HanokHapticPreset;
  readonly labelKo: string;
  readonly descriptionKo: string;
  readonly pulses: readonly HapticPulseStep[];
  readonly reduceMotionPulses: readonly HapticPulseStep[];
  readonly totalDurationMs: number;
}

export const HANOK_HAPTIC_PRESETS: readonly HanokHapticPreset[] = [
  'soft_purr',
  'warm_tap',
  'wax_stamp',
  'chime_gentle',
] as const;

export const HAPTIC_PRESET_SPECS: Readonly<Record<HanokHapticPreset, HapticPresetSpec>> = {
  soft_purr: {
    id: 'soft_purr',
    labelKo: '골골송 리듬 울림',
    descriptionKo: '쓰다듬을 때 부드럽게 이어지는 세 번의 잔잔한 골골 울림',
    pulses: [
      { delayMs: 0, kind: 'impact', impactStyle: 'soft', androidType: 'clock-tick' },
      { delayMs: 95, kind: 'impact', impactStyle: 'soft', androidType: 'clock-tick' },
      { delayMs: 115, kind: 'impact', impactStyle: 'light', androidType: 'context-click' },
    ],
    reduceMotionPulses: [
      { delayMs: 0, kind: 'impact', impactStyle: 'soft', androidType: 'clock-tick' },
    ],
    totalDurationMs: 210,
  },
  warm_tap: {
    id: 'warm_tap',
    labelKo: '포근한 손길',
    descriptionKo: '마루나 소품을 가볍게 두드릴 때의 포근하고 잔잔한 울림',
    pulses: [
      { delayMs: 0, kind: 'impact', impactStyle: 'light', androidType: 'context-click' },
    ],
    reduceMotionPulses: [
      { delayMs: 0, kind: 'selection', androidType: 'segment-frequent-tick' },
    ],
    totalDurationMs: 0,
  },
  wax_stamp: {
    id: 'wax_stamp',
    labelKo: '밀랍 도장 꾹',
    descriptionKo: '다락방 기억도장을 한지 위에 묵직하게 찍어 누르는 두 박자 울림',
    pulses: [
      { delayMs: 0, kind: 'impact', impactStyle: 'medium', androidType: 'virtual-key' },
      { delayMs: 55, kind: 'impact', impactStyle: 'heavy', androidType: 'long-press' },
    ],
    reduceMotionPulses: [
      { delayMs: 0, kind: 'impact', impactStyle: 'medium', androidType: 'virtual-key' },
    ],
    totalDurationMs: 55,
  },
  chime_gentle: {
    id: 'chime_gentle',
    labelKo: '처마 풍경 울림',
    descriptionKo: '바람에 처마 풍경이 맑게 흔들릴 때 퍼지는 여린 두 번의 울림',
    pulses: [
      { delayMs: 0, kind: 'selection', androidType: 'segment-frequent-tick' },
      { delayMs: 140, kind: 'impact', impactStyle: 'soft', androidType: 'clock-tick' },
    ],
    reduceMotionPulses: [
      { delayMs: 0, kind: 'selection', androidType: 'segment-frequent-tick' },
    ],
    totalDurationMs: 140,
  },
} as const;

export function getHapticPresetSpec(preset: HanokHapticPreset): HapticPresetSpec {
  return HAPTIC_PRESET_SPECS[preset];
}

export interface ExpoHapticsAdapter {
  readonly impactAsync?: (style: string) => Promise<void>;
  readonly selectionAsync?: () => Promise<void>;
  readonly notificationAsync?: (type: string) => Promise<void>;
  readonly performAndroidHapticsAsync?: (type: string) => Promise<void>;
}

export type HapticFallbackReason =
  | null
  | 'muted'
  | 'disabled'
  | 'unsupported_platform'
  | 'adapter_unavailable'
  | 'adapter_error';

export interface HapticTriggerResult {
  readonly preset: HanokHapticPreset;
  readonly played: boolean;
  readonly pulsesExecuted: number;
  readonly reduceMotionApplied: boolean;
  readonly fallbackReason: HapticFallbackReason;
}

export interface HapticEngineOptions {
  /** Optional custom adapter; omitted -> dynamically loads `expo-haptics` with 0-crash fallback. */
  readonly adapter?: ExpoHapticsAdapter | null;
  /** Explicit platform OS; omitted -> safely detects RN Platform.OS or defaults to 'unknown'. */
  readonly platformOs?: 'ios' | 'android' | 'web' | 'unknown';
  /** Dynamic enabled predicate (e.g. tied to mixer mute/volume). */
  readonly isEnabled?: () => boolean;
  /** Dynamic reduce-motion predicate. */
  readonly isReduceMotion?: () => boolean;
  /** Injectable delay function for deterministic 0ms unit tests. */
  readonly scheduleDelay?: (ms: number) => Promise<void>;
}

export interface HanokHapticEngine {
  readonly trigger: (
    preset: HanokHapticPreset,
    override?: { readonly reduceMotion?: boolean },
  ) => Promise<HapticTriggerResult>;
  readonly getPresetSpec: (preset: HanokHapticPreset) => HapticPresetSpec;
  readonly isAdapterAvailable: () => boolean;
}

/**
 * Dynamically attempts to load `expo-haptics` without throwing on web, Node, or devices without native haptics.
 */
export function resolveDefaultExpoHapticsAdapter(): ExpoHapticsAdapter | null {
  try {
    // Dynamic require guarded in try/catch so headless tests & web builds never crash
    const mod = require('expo-haptics') as ExpoHapticsAdapter | undefined;
    if (!mod || typeof mod !== 'object') return null;
    if (
      typeof mod.impactAsync !== 'function' &&
      typeof mod.selectionAsync !== 'function' &&
      typeof mod.performAndroidHapticsAsync !== 'function'
    ) {
      return null;
    }
    return mod;
  } catch {
    return null;
  }
}

function detectPlatformOsSafe(): 'ios' | 'android' | 'web' | 'unknown' {
  try {
    const rn = require('react-native') as { readonly Platform?: { readonly OS?: string } } | undefined;
    const os = rn?.Platform?.OS;
    if (os === 'ios' || os === 'android' || os === 'web') return os;
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

function defaultDelay(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    // eslint-disable-next-line mong/no-floating-timer -- module-level haptic pulse delay outside React component state
    setTimeout(resolve, ms);
  });
}

async function executePulseStep(
  adapter: ExpoHapticsAdapter,
  platformOs: 'ios' | 'android' | 'web' | 'unknown',
  step: HapticPulseStep,
): Promise<boolean> {
  if (platformOs === 'android' && typeof adapter.performAndroidHapticsAsync === 'function') {
    await adapter.performAndroidHapticsAsync(step.androidType);
    return true;
  }

  if (step.kind === 'selection') {
    if (typeof adapter.selectionAsync === 'function') {
      await adapter.selectionAsync();
      return true;
    }
    if (typeof adapter.impactAsync === 'function') {
      await adapter.impactAsync('light');
      return true;
    }
    return false;
  }

  if (step.kind === 'notification') {
    if (typeof adapter.notificationAsync === 'function') {
      await adapter.notificationAsync(step.notificationType ?? 'success');
      return true;
    }
  }

  if (typeof adapter.impactAsync === 'function') {
    await adapter.impactAsync(step.impactStyle ?? 'light');
    return true;
  }

  if (typeof adapter.selectionAsync === 'function') {
    await adapter.selectionAsync();
    return true;
  }

  return false;
}

/**
 * Creates a resilient 4-preset Hanok tactile haptic engine with 0-crash fallback across all platforms.
 */
export function createHapticEngine(options: HapticEngineOptions = {}): HanokHapticEngine {
  const hasExplicitAdapter = 'adapter' in options;
  let cachedAdapter: ExpoHapticsAdapter | null | undefined = hasExplicitAdapter
    ? (options.adapter ?? null)
    : undefined;

  const getAdapter = (): ExpoHapticsAdapter | null => {
    if (cachedAdapter === undefined) {
      cachedAdapter = resolveDefaultExpoHapticsAdapter();
    }
    return cachedAdapter;
  };

  const getPlatform = (): 'ios' | 'android' | 'web' | 'unknown' =>
    options.platformOs ?? detectPlatformOsSafe();

  const wait = options.scheduleDelay ?? defaultDelay;

  const trigger = async (
    preset: HanokHapticPreset,
    override?: { readonly reduceMotion?: boolean },
  ): Promise<HapticTriggerResult> => {
    const reduceMotionApplied =
      typeof override?.reduceMotion === 'boolean'
        ? override.reduceMotion
        : Boolean(options.isReduceMotion?.());

    if (options.isEnabled && !options.isEnabled()) {
      return {
        preset,
        played: false,
        pulsesExecuted: 0,
        reduceMotionApplied,
        fallbackReason: 'muted',
      };
    }

    const platformOs = getPlatform();
    if (platformOs === 'web') {
      return {
        preset,
        played: false,
        pulsesExecuted: 0,
        reduceMotionApplied,
        fallbackReason: 'unsupported_platform',
      };
    }

    const adapter = getAdapter();
    if (!adapter) {
      return {
        preset,
        played: false,
        pulsesExecuted: 0,
        reduceMotionApplied,
        fallbackReason: 'adapter_unavailable',
      };
    }

    const spec = HAPTIC_PRESET_SPECS[preset];
    const sequence = reduceMotionApplied ? spec.reduceMotionPulses : spec.pulses;
    let pulsesExecuted = 0;

    try {
      for (const step of sequence) {
        if (step.delayMs > 0) {
          await wait(step.delayMs);
        }
        const ok = await executePulseStep(adapter, platformOs, step);
        if (ok) pulsesExecuted += 1;
      }
      return {
        preset,
        played: pulsesExecuted > 0,
        pulsesExecuted,
        reduceMotionApplied,
        fallbackReason: pulsesExecuted > 0 ? null : 'adapter_unavailable',
      };
    } catch {
      // Never propagate OS/hardware haptic errors to UI callers
      return {
        preset,
        played: pulsesExecuted > 0,
        pulsesExecuted,
        reduceMotionApplied,
        fallbackReason: 'adapter_error',
      };
    }
  };

  return {
    trigger,
    getPresetSpec: getHapticPresetSpec,
    isAdapterAvailable: () => Boolean(getAdapter()) && getPlatform() !== 'web',
  };
}

const defaultEngine = createHapticEngine();

/** Convenience singleton trigger with automatic 0-crash fallback. */
export function triggerHanokHaptic(
  preset: HanokHapticPreset,
  options?: { readonly reduceMotion?: boolean },
): Promise<HapticTriggerResult> {
  return defaultEngine.trigger(preset, options);
}
