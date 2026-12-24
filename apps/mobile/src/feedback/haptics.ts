// 저자극 촉각 햅틱 팔레트(한지·먹 톤): 이미 설치된 expo-haptics를 안전하게 감싸고,
// 네이티브에서 expo-haptics가 없을 때만 RN Vibration 폴백을 사용한다.
// OS Reduce Motion·사용자 진동 설정·고요 모드(quiet)·웹·에뮬레이터 예외를 모두 조용히 격리한다.
import { Platform, Vibration } from 'react-native';
import { androidHapticOf } from '../audio/haptics';
import type { Haptic } from '../audio/soundMap';
import { optionalModule } from '../lib/optionalModule';
import { isReduceMotion } from '../render/reduceMotion';

export type HapticPatternId = 'pet' | 'meal' | 'sleepSettle' | 'morningWake' | 'postcardShare';

export interface HapticPatternSpec {
  readonly id: HapticPatternId;
  readonly haptic: Haptic;
  /** expo-haptics 부재 시 네이티브 Vibration 폴백 길이(ms, 저자극) */
  readonly fallbackMs: number;
  /** 같은 패턴 연속 재생 최소 간격(ms) */
  readonly cooldownMs: number;
}

/** 앱 전체 햅틱 팔레트 최소 간격(ms): 과도한 진동 남발 차단 */
export const HAPTIC_PALETTE_MIN_INTERVAL_MS = 140;

export const HAPTIC_PALETTE: Readonly<Record<HapticPatternId, HapticPatternSpec>> = {
  pet: {
    id: 'pet',
    haptic: { kind: 'impact', style: 'light' },
    fallbackMs: 12,
    cooldownMs: 250,
  },
  meal: {
    id: 'meal',
    haptic: { kind: 'impact', style: 'soft' },
    fallbackMs: 16,
    cooldownMs: 400,
  },
  sleepSettle: {
    id: 'sleepSettle',
    haptic: { kind: 'impact', style: 'soft' },
    fallbackMs: 22,
    cooldownMs: 1200,
  },
  morningWake: {
    id: 'morningWake',
    haptic: { kind: 'impact', style: 'soft' },
    fallbackMs: 18,
    cooldownMs: 1200,
  },
  postcardShare: {
    id: 'postcardShare',
    haptic: { kind: 'notification', type: 'success' },
    fallbackMs: 20,
    cooldownMs: 600,
  },
};

export interface ExpoHapticsLike {
  impactAsync(style: string): Promise<void>;
  notificationAsync(type: string): Promise<void>;
  selectionAsync(): Promise<void>;
  performAndroidHapticsAsync(type: string): Promise<void>;
}

export interface HapticPaletteDeps {
  platform: () => string;
  isReduceMotion: () => boolean;
  now: () => number;
  loadExpoHaptics: () => ExpoHapticsLike | null;
  vibrate?: (ms: number) => void;
}

export interface HapticPalette {
  trigger(pattern: HapticPatternId): boolean;
  setEnabled(on: boolean): void;
  setQuiet(on: boolean): void;
  isEnabled(): boolean;
  isQuiet(): boolean;
}

function swallowPromise(p: unknown): void {
  if (p && typeof (p as PromiseLike<unknown>).then === 'function') {
    void Promise.resolve(p).catch(() => {
      // 에뮬레이터·저전력 모드·OS 거부 등은 조용히 무시
    });
  }
}

export function createHapticPalette(deps: HapticPaletteDeps): HapticPalette {
  let enabled = true;
  let quiet = false;
  let lastGlobalAt = -Infinity;
  const lastByPattern = new Map<HapticPatternId, number>();

  const fire = (spec: HapticPatternSpec, os: string): boolean => {
    const expo = deps.loadExpoHaptics();
    if (expo) {
      try {
        const h = spec.haptic;
        if (os === 'android') {
          swallowPromise(expo.performAndroidHapticsAsync(androidHapticOf(h)));
        } else if (h.kind === 'impact') {
          swallowPromise(expo.impactAsync(h.style));
        } else if (h.kind === 'notification') {
          swallowPromise(expo.notificationAsync(h.type));
        } else {
          swallowPromise(expo.selectionAsync());
        }
        return true;
      } catch {
        // expo-haptics 동기 예외 시 Vibration 폴백으로 안전하게 내려간다
      }
    }
    if (deps.vibrate) {
      try {
        deps.vibrate(spec.fallbackMs);
        return true;
      } catch {
        return false;
      }
    }
    return false;
  };

  return {
    setEnabled(on: boolean) {
      enabled = on;
    },
    setQuiet(on: boolean) {
      quiet = on;
    },
    isEnabled: () => enabled,
    isQuiet: () => quiet,
    trigger(pattern: HapticPatternId): boolean {
      try {
        if (!enabled || quiet) return false;
        if (deps.isReduceMotion()) return false;
        const os = deps.platform();
        if (os === 'web') return false;
        const spec = HAPTIC_PALETTE[pattern];
        if (!spec) return false;
        const t = deps.now();
        if (t - lastGlobalAt < HAPTIC_PALETTE_MIN_INTERVAL_MS) return false;
        const prev = lastByPattern.get(pattern);
        if (prev !== undefined && t - prev < spec.cooldownMs) return false;
        const fired = fire(spec, os);
        if (fired) {
          lastGlobalAt = t;
          lastByPattern.set(pattern, t);
        }
        return fired;
      } catch {
        return false;
      }
    },
  };
}

let cachedExpo: ExpoHapticsLike | null | undefined;
function loadDefaultExpoHaptics(): ExpoHapticsLike | null {
  if (cachedExpo === undefined) {
    cachedExpo = optionalModule<ExpoHapticsLike>(() => require('expo-haptics'));
  }
  return cachedExpo;
}

export const haptics: HapticPalette = createHapticPalette({
  platform: () => Platform.OS,
  isReduceMotion,
  now: () => Date.now(),
  loadExpoHaptics: loadDefaultExpoHaptics,
  vibrate: (ms) => {
    if (typeof Vibration?.vibrate === 'function') Vibration.vibrate(ms);
  },
});

/** 핵심 교감 지점에서 쓰는 저자극 햅틱 단일 진입점(예외 0, Reduce Motion·설정·웹 자동 격리) */
export function triggerHaptic(pattern: HapticPatternId): boolean {
  return haptics.trigger(pattern);
}
