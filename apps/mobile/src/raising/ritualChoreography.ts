// Phase 5 낮·밤 한옥 오프라인 오디오 & 촉각 햅틱 리추얼 코레오그래피 엔진.
// - 6대 시그니처 리추얼(낮: tea_pour · brush_pet · bojagi_tie / 밤: ink_grind · hanji_line · night_ambience).
// - 순수 TS 코어(상위 react-native 정적 import 0건) + 네이티브/웹 지연 안전 래퍼.
// - 오프라인 100%(네트워크 0 · 추적 식별자 0) · quietMode(음량 0 · 햅틱 차단 · 고요 고정) · reduceMotion(pulseCount <= 1 · visualRipple: false).
// - 단일 세션 토큰(sessionId) + 멱등 stopAll()/dispose()로 빠른 연타·화면 이탈·K3 109 위기 가드 시 이중 재생/이중 햅틱/리소스 누수 0건 보장.
// - 손상 입력(NaN/Infinity/음수/1e16/미지 ID/__proto__ 프로토타입 오염) 전수 Fail-Closed 처리.
import type { NightAmbientId } from './nightRitualBridge';
import rawChoreography from './ritualChoreography.data.json';

export const RITUAL_CHOREOGRAPHY_IDS = [
  'tea_pour',
  'brush_pet',
  'bojagi_tie',
  'ink_grind',
  'hanji_line',
  'night_ambience',
] as const;
export type RitualChoreographyId = (typeof RITUAL_CHOREOGRAPHY_IDS)[number];

export const NIGHT_AMBIENCE_MODES = ['eaves_rain', 'bamboo_wind', 'silence'] as const;
export type NightAmbienceMode = (typeof NIGHT_AMBIENCE_MODES)[number];

export const SLEEP_TIMER_OPTIONS = ['off', '10m', '20m', '30m'] as const;
export type SleepTimerOption = (typeof SLEEP_TIMER_OPTIONS)[number];

export type RitualDomain = 'day' | 'night';
export type RitualPulseStyle = 'micro' | 'soft' | 'light' | 'medium';
export type RitualAudioAssetKey =
  | 'kettle_tea'
  | 'pet_hum'
  | 'jar_lid_pop'
  | 'ink_drop'
  | 'soft_wool_pat'
  | 'eaves_rain'
  | 'bamboo_wind';

export interface RitualHapticPulse {
  readonly offsetMs: number;
  readonly style: RitualPulseStyle;
  readonly androidType: string;
  readonly intensity: number;
  readonly phase: string;
}

export interface RitualAudioProfile {
  readonly id: string;
  readonly assetKey: RitualAudioAssetKey;
  readonly baseGain: number;
  readonly maxDurationMs: number;
  readonly synthBaseHz: number;
  readonly synthEndHz: number;
  readonly filterHz: number;
}

export interface RitualChoreographySpec {
  readonly id: RitualChoreographyId;
  readonly domain: RitualDomain;
  readonly cooldownMs: number;
  readonly visualRipple: boolean;
  readonly audioProfile: RitualAudioProfile;
  readonly pulses: readonly RitualHapticPulse[];
  readonly reducedPulse: RitualHapticPulse;
  readonly koLabel: string;
  readonly enLabel: string;
  readonly koDescription: string;
  readonly enDescription: string;
}

export interface NightAmbienceSpec {
  readonly id: NightAmbienceMode;
  readonly assetKey: Exclude<RitualAudioAssetKey, 'kettle_tea' | 'pet_hum' | 'jar_lid_pop' | 'ink_drop' | 'soft_wool_pat'> | null;
  readonly targetGain: number;
  readonly koLabel: string;
  readonly enLabel: string;
}

export interface SleepTimerSpec {
  readonly id: SleepTimerOption;
  readonly durationMs: number;
  readonly koLabel: string;
  readonly enLabel: string;
}

export const MIN_RITUAL_COOLDOWN_MS: number = rawChoreography.minCooldownMs;
export const NIGHT_AMBIENCE_FADE_IN_MS: number = rawChoreography.nightAmbience.fadeInMs;
export const NIGHT_AMBIENCE_CROSSFADE_MS: number = rawChoreography.nightAmbience.crossfadeMs;
export const NIGHT_AMBIENCE_FADE_OUT_MS: number = rawChoreography.nightAmbience.fadeOutMs;
export const SLEEP_TIMER_ATTENUATION_WINDOW_MS: number =
  rawChoreography.nightAmbience.sleepTimerFadeWindowMs;
/** JS Date 안전 상한(8.64e15 - 14h): 1e16 이상 오염 타임스탬프 Fail-Closed 차단 */
export const MAX_SAFE_RITUAL_EPOCH_MS = 8_640_000_000_000_000 - 14 * 3_600_000;

export const RITUAL_CHOREOGRAPHY_CATALOG: Readonly<Record<RitualChoreographyId, RitualChoreographySpec>> =
  rawChoreography.rituals as Readonly<Record<RitualChoreographyId, RitualChoreographySpec>>;

export const RITUAL_CHOREOGRAPHY_LIST: readonly RitualChoreographySpec[] = RITUAL_CHOREOGRAPHY_IDS.map(
  (id) => RITUAL_CHOREOGRAPHY_CATALOG[id],
);

export const NIGHT_AMBIENCE_CATALOG: Readonly<Record<NightAmbienceMode, NightAmbienceSpec>> =
  rawChoreography.nightAmbience.modes as Readonly<Record<NightAmbienceMode, NightAmbienceSpec>>;

export const SLEEP_TIMER_CATALOG: Readonly<Record<SleepTimerOption, SleepTimerSpec>> =
  rawChoreography.nightAmbience.sleepTimers as Readonly<Record<SleepTimerOption, SleepTimerSpec>>;

const hasOwn = (obj: object, key: string): boolean => Object.prototype.hasOwnProperty.call(obj, key);

export function isRitualChoreographyId(v: unknown): v is RitualChoreographyId {
  return typeof v === 'string' && hasOwn(RITUAL_CHOREOGRAPHY_CATALOG, v);
}

export function isNightAmbienceMode(v: unknown): v is NightAmbienceMode {
  return typeof v === 'string' && hasOwn(NIGHT_AMBIENCE_CATALOG, v);
}

export function isSleepTimerOption(v: unknown): v is SleepTimerOption {
  return typeof v === 'string' && hasOwn(SLEEP_TIMER_CATALOG, v);
}

export function isSafeRitualEpochMs(ms: unknown): ms is number {
  return typeof ms === 'number' && Number.isFinite(ms) && ms >= 0 && ms <= MAX_SAFE_RITUAL_EPOCH_MS;
}

/** Phase 2 NightAmbientId('quiet' | 'eaves_rain' | 'bamboo_wind') -> Phase 5 NightAmbienceMode('silence' | ...) 안전 변환 */
export function toRitualAmbienceMode(v: unknown): NightAmbienceMode {
  if (v === 'eaves_rain') return 'eaves_rain';
  if (v === 'bamboo_wind') return 'bamboo_wind';
  return 'silence';
}

/** Phase 5 NightAmbienceMode -> Phase 2 NightAmbientId 안전 변환 */
export function toNightAmbientId(v: unknown): NightAmbientId {
  if (v === 'eaves_rain') return 'eaves_rain';
  if (v === 'bamboo_wind') return 'bamboo_wind';
  return 'quiet';
}

export interface RitualPlanContext {
  readonly quietMode?: boolean;
  readonly reduceMotion?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
}

export interface RitualExecutionPlan {
  readonly ritualId: RitualChoreographyId;
  readonly domain: RitualDomain;
  readonly quietMode: boolean;
  readonly reduceMotion: boolean;
  readonly audioEnabled: boolean;
  readonly hapticsEnabled: boolean;
  readonly gain: number;
  readonly pulses: readonly RitualHapticPulse[];
  readonly pulseCount: number;
  readonly visualRipple: boolean;
  readonly cooldownMs: number;
  readonly audioProfile: RitualAudioProfile;
}

/** 순수 코레오그래피 실행 계획 산출(미지 ID/__proto__는 null Fail-Closed) */
export function planRitualChoreography(
  ritualId: unknown,
  context: RitualPlanContext = {},
): RitualExecutionPlan | null {
  if (!isRitualChoreographyId(ritualId)) return null;
  const spec = RITUAL_CHOREOGRAPHY_CATALOG[ritualId];
  const quietMode = Boolean(context.quietMode);
  const reduceMotion = Boolean(context.reduceMotion);

  if (quietMode) {
    return {
      ritualId: spec.id,
      domain: spec.domain,
      quietMode: true,
      reduceMotion,
      audioEnabled: false,
      hapticsEnabled: false,
      gain: 0,
      pulses: [],
      pulseCount: 0,
      visualRipple: false,
      cooldownMs: spec.cooldownMs,
      audioProfile: spec.audioProfile,
    };
  }

  const audioEnabled = context.audioEnabled !== false;
  const hapticsEnabled = context.hapticsEnabled !== false;
  const pulses: readonly RitualHapticPulse[] = !hapticsEnabled
    ? []
    : reduceMotion
      ? [spec.reducedPulse]
      : spec.pulses;

  return {
    ritualId: spec.id,
    domain: spec.domain,
    quietMode: false,
    reduceMotion,
    audioEnabled,
    hapticsEnabled,
    gain: audioEnabled ? spec.audioProfile.baseGain : 0,
    pulses,
    pulseCount: pulses.length,
    visualRipple: reduceMotion ? false : spec.visualRipple,
    cooldownMs: spec.cooldownMs,
    audioProfile: spec.audioProfile,
  };
}

/** 취침 타이머 종료 전 60초 완만 감쇠 커브(C1 연속 코사인 곡선, 비정상 입력 0 Fail-Closed) */
export function computeSleepTimerGainFactor(
  remainingMs: unknown,
  fadeWindowMs = SLEEP_TIMER_ATTENUATION_WINDOW_MS,
): number {
  if (!isSafeRitualEpochMs(remainingMs)) return 0;
  if (typeof fadeWindowMs !== 'number' || !Number.isFinite(fadeWindowMs) || fadeWindowMs <= 0) return 0;
  if (remainingMs <= 0) return 0;
  if (remainingMs >= fadeWindowMs) return 1;
  const ratio = remainingMs / fadeWindowMs;
  const smooth = 0.5 - 0.5 * Math.cos(Math.PI * ratio);
  return Number(Math.max(0, Math.min(1, smooth)).toFixed(4));
}

export interface SleepTimerSnapshot {
  readonly option: SleepTimerOption;
  readonly active: boolean;
  readonly durationMs: number;
  readonly elapsedMs: number;
  readonly remainingMs: number;
  readonly gainFactor: number;
  readonly expired: boolean;
}

export function evaluateSleepTimerState(input: {
  readonly option: unknown;
  readonly startedAtMs: unknown;
  readonly nowMs: unknown;
}): SleepTimerSnapshot {
  if (!isSleepTimerOption(input.option) || input.option === 'off') {
    return {
      option: 'off',
      active: false,
      durationMs: 0,
      elapsedMs: 0,
      remainingMs: 0,
      gainFactor: 1,
      expired: false,
    };
  }
  const spec = SLEEP_TIMER_CATALOG[input.option];
  if (!isSafeRitualEpochMs(input.startedAtMs) || !isSafeRitualEpochMs(input.nowMs)) {
    return {
      option: 'off',
      active: false,
      durationMs: 0,
      elapsedMs: 0,
      remainingMs: 0,
      gainFactor: 0,
      expired: true,
    };
  }
  const elapsedMs = Math.max(0, input.nowMs - input.startedAtMs);
  const remainingMs = Math.max(0, spec.durationMs - elapsedMs);
  const expired = remainingMs <= 0;
  return {
    option: spec.id,
    active: !expired,
    durationMs: spec.durationMs,
    elapsedMs,
    remainingMs,
    gainFactor: computeSleepTimerGainFactor(remainingMs, SLEEP_TIMER_ATTENUATION_WINDOW_MS),
    expired,
  };
}

export interface RitualAudioHandle {
  readonly dispose: () => void;
}

export interface RitualAmbienceHandle {
  readonly fadeTo: (targetVolume: number, durationMs: number, onDone?: () => void) => void;
  readonly setVolume: (volume: number) => void;
  readonly stopImmediate: () => void;
}

export interface RitualVisualRippleEvent {
  readonly ritualId: RitualChoreographyId;
  readonly sessionId: number;
  readonly active: boolean;
}

export interface RitualChoreographerDeps {
  readonly platform: () => string;
  readonly now: () => number;
  readonly isReduceMotion: () => boolean;
  readonly setTimeout: (fn: () => void, ms: number) => ReturnType<typeof setTimeout>;
  readonly clearTimeout: (id: ReturnType<typeof setTimeout>) => void;
  readonly setInterval: (fn: () => void, ms: number) => ReturnType<typeof setInterval>;
  readonly clearInterval: (id: ReturnType<typeof setInterval>) => void;
  readonly dispatchHaptic: (pulse: RitualHapticPulse, os: string) => boolean;
  readonly playOneshotAudio: (profile: RitualAudioProfile, gain: number) => RitualAudioHandle | null;
  readonly createAmbienceStream: (
    mode: Exclude<NightAmbienceMode, 'silence'>,
  ) => RitualAmbienceHandle | null;
  readonly onVisualRipple?: (event: RitualVisualRippleEvent) => void;
  readonly onSleepTimerExpired?: () => void;
}

export type RitualRejectReason =
  | 'disposed'
  | 'unknown_ritual'
  | 'invalid_timestamp'
  | 'quiet_mode'
  | 'cooldown';

export interface RitualTriggerOptions extends RitualPlanContext {
  readonly nowMs?: number;
}

export interface RitualTriggerResult {
  readonly accepted: boolean;
  readonly reason?: RitualRejectReason;
  readonly ritualId: RitualChoreographyId | null;
  readonly sessionId: number;
  readonly audioEnabled: boolean;
  readonly hapticsEnabled: boolean;
  readonly gain: number;
  readonly pulseCount: number;
  readonly visualRipple: boolean;
}

export interface NightAmbienceOptions {
  readonly quietMode?: boolean;
  readonly audioEnabled?: boolean;
  readonly nowMs?: number;
  readonly immediate?: boolean;
}

export interface NightAmbienceTransitionResult {
  readonly activeMode: NightAmbienceMode;
  readonly fadeDurationMs: number;
  readonly changed: boolean;
}

export interface RitualChoreographerState {
  readonly sessionId: number;
  readonly activeAmbience: NightAmbienceMode;
  readonly sleepTimerOption: SleepTimerOption;
  readonly sleepTimerStartedAtMs: number | null;
  readonly quietMode: boolean;
  readonly disposed: boolean;
  readonly activePulseTimerCount: number;
  readonly activeOneshotCount: number;
  readonly activeAmbienceHandleCount: number;
  readonly sleepTimerActive: boolean;
}

export interface RitualChoreographer {
  readonly triggerRitual: (ritualId: unknown, options?: RitualTriggerOptions) => RitualTriggerResult;
  readonly setNightAmbience: (
    mode: unknown,
    options?: NightAmbienceOptions,
  ) => NightAmbienceTransitionResult;
  readonly setMasterVolume: (volume: number) => number;
  readonly handleAudioFocusLoss: () => void;
  readonly setSleepTimer: (
    option: unknown,
    options?: { readonly nowMs?: number; readonly quietMode?: boolean },
  ) => SleepTimerSnapshot;
  readonly setSleepTimerDurationMs: (
    durationMs: number,
    options?: { readonly nowMs?: number; readonly quietMode?: boolean },
  ) => SleepTimerSnapshot;
  readonly tickSleepTimer: (nowMs?: number) => SleepTimerSnapshot;
  readonly setOnSleepTimerExpired: (cb: (() => void) | null) => void;
  readonly setQuietMode: (quiet: boolean) => void;
  readonly onCrisisGuardTriggered: () => void;
  readonly stopAll: () => void;
  readonly dispose: () => void;
  readonly getState: () => RitualChoreographerState;
}

interface ExpoHapticsLike {
  readonly ImpactFeedbackStyle?: {
    readonly Light?: string;
    readonly Medium?: string;
    readonly Soft?: string;
  };
  selectionAsync?: () => Promise<void>;
  impactAsync?: (style?: string) => Promise<void>;
  performAndroidHapticsAsync?: (type: string) => Promise<void>;
}

import { disposeExpoAudioPlayer } from '../audio/expoAudioCleanup';

interface ExpoAudioPlayerLike {
  loop: boolean;
  volume: number;
  play: () => void;
  pause?: () => void;
  remove?: () => void;
  release?: () => void;
  seekTo?: (seconds: number) => Promise<void> | void;
  addListener?: (
    event: 'playbackStatusUpdate',
    cb: (status: { readonly didJustFinish?: boolean }) => void,
  ) => { remove?: () => void } | void;
}

interface ExpoAudioLike {
  createAudioPlayer?: (source: unknown) => ExpoAudioPlayerLike;
  setAudioModeAsync?: (mode: Record<string, unknown>) => Promise<void>;
}

function swallowPromise(maybe: unknown): void {
  if (maybe && typeof (maybe as PromiseLike<unknown>).then === 'function') {
    void Promise.resolve(maybe).catch(() => undefined);
  }
}

function detectRuntimePlatform(): string {
  try {
    const rn = require('react-native') as { Platform?: { OS?: string } };
    if (typeof rn?.Platform?.OS === 'string') return rn.Platform.OS;
  } catch {
    // 순수 Node / 테스트 환경 폴백
  }
  return typeof window !== 'undefined' && typeof document !== 'undefined' ? 'web' : 'ios';
}

function detectRuntimeReduceMotion(): boolean {
  try {
    const mod = require('../render/reduceMotion') as { isReduceMotion?: () => boolean };
    if (typeof mod?.isReduceMotion === 'function') return Boolean(mod.isReduceMotion());
  } catch {
    // 순수 Node / 테스트 환경 폴백
  }
  return false;
}

let cachedHaptics: ExpoHapticsLike | null | undefined;
function loadExpoHaptics(): ExpoHapticsLike | null {
  if (cachedHaptics !== undefined) return cachedHaptics;
  if (detectRuntimePlatform() === 'web') {
    cachedHaptics = null;
    return null;
  }
  try {
    cachedHaptics = require('expo-haptics') as ExpoHapticsLike;
  } catch {
    cachedHaptics = null;
  }
  return cachedHaptics;
}

let cachedAudio: ExpoAudioLike | null | undefined;
function loadExpoAudio(): ExpoAudioLike | null {
  if (cachedAudio !== undefined) return cachedAudio;
  if (detectRuntimePlatform() === 'web') {
    cachedAudio = null;
    return null;
  }
  try {
    cachedAudio = require('expo-audio') as ExpoAudioLike;
  } catch {
    cachedAudio = null;
  }
  return cachedAudio;
}

function loadOfflineAudioAsset(assetKey: RitualAudioAssetKey): unknown {
  try {
    switch (assetKey) {
      case 'kettle_tea':
        return require('../../assets/sounds/asmr/asmr_kettle_tea.m4a');
      case 'pet_hum':
        return require('../../assets/sounds/pet_hum.wav');
      case 'jar_lid_pop':
        return require('../../assets/sounds/v5/jar_lid_pop.m4a');
      case 'ink_drop':
        return require('../../assets/sounds/ink_drop.wav');
      case 'soft_wool_pat':
        return require('../../assets/sounds/v5/soft_wool_pat.m4a');
      case 'eaves_rain':
        return require('../../assets/sounds/asmr/asmr_eaves_rain.m4a');
      case 'bamboo_wind':
        return require('../../assets/sounds/asmr/asmr_bamboo_wind.m4a');
    }
  } catch {
    return null;
  }
}

function defaultDispatchHaptic(pulse: RitualHapticPulse, os: string): boolean {
  if (os === 'web') return false;
  const mod = loadExpoHaptics();
  if (!mod) return false;
  try {
    if (os === 'android' && typeof mod.performAndroidHapticsAsync === 'function') {
      swallowPromise(mod.performAndroidHapticsAsync(pulse.androidType));
      return true;
    }
    if (pulse.style === 'micro' && typeof mod.selectionAsync === 'function') {
      swallowPromise(mod.selectionAsync());
      return true;
    }
    if (typeof mod.impactAsync === 'function') {
      const style =
        pulse.style === 'medium'
          ? (mod.ImpactFeedbackStyle?.Medium ?? 'medium')
          : pulse.style === 'light'
            ? (mod.ImpactFeedbackStyle?.Light ?? 'light')
            : (mod.ImpactFeedbackStyle?.Soft ?? mod.ImpactFeedbackStyle?.Light ?? 'soft');
      swallowPromise(mod.impactAsync(style));
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

let nativeAudioModeReady = false;
function ensureNativeAudioMode(mod: ExpoAudioLike): void {
  if (nativeAudioModeReady || typeof mod.setAudioModeAsync !== 'function') return;
  nativeAudioModeReady = true;
  swallowPromise(
    mod.setAudioModeAsync({
      playsInSilentMode: true,
      interruptionMode: 'doNotMix',
      shouldPlayInBackground: false,
      allowsRecording: false,
    }),
  );
}

function defaultPlayOneshotAudio(
  profile: RitualAudioProfile,
  gain: number,
  os: string = detectRuntimePlatform(),
): RitualAudioHandle | null {
  if (gain <= 0 || profile.maxDurationMs <= 0) return null;
  if (os === 'web') {
    return null;
  }
  const mod = loadExpoAudio();
  const source = loadOfflineAudioAsset(profile.assetKey);
  if (!mod?.createAudioPlayer || !source) return null;

  try {
    ensureNativeAudioMode(mod);
    const player = mod.createAudioPlayer(source);
    let disposed = false;
    const subRef: { current: { remove?: () => void } | void } = { current: undefined };

    const dispose = () => {
      if (disposed) return;
      disposed = true;
      try {
        subRef.current?.remove?.();
      } catch {
        // 리스너 해제 오류 무시
      }
      disposeExpoAudioPlayer(player);
    };

    subRef.current = player.addListener?.('playbackStatusUpdate', (status) => {
      if (status?.didJustFinish) {
        dispose();
      }
    });
    player.loop = false;
    player.volume = Math.max(0, Math.min(1, gain));
    player.play();
    return { dispose };
  } catch {
    return null;
  }
}

interface WebHtmlAudioLike {
  loop: boolean;
  preload: string;
  volume: number;
  currentTime: number;
  src: string;
  play: () => Promise<void> | void;
  pause: () => void;
}

function resolveWebAssetUri(asset: unknown): string | null {
  if (typeof asset === 'string' && asset.length > 0) return asset;
  if (asset && typeof asset === 'object') {
    const obj = asset as { uri?: unknown; default?: unknown };
    if (typeof obj.uri === 'string' && obj.uri.length > 0) return obj.uri;
    if (typeof obj.default === 'string' && obj.default.length > 0) return obj.default;
  }
  return null;
}

function createWebAmbienceStream(
  mode: Exclude<NightAmbienceMode, 'silence'>,
): RitualAmbienceHandle | null {
  if (typeof window === 'undefined' || typeof document === 'undefined') return null;
  const AudioCtor = (globalThis as unknown as { Audio?: new (uri: string) => WebHtmlAudioLike }).Audio;
  if (typeof AudioCtor !== 'function') return null;
  const assetKey = NIGHT_AMBIENCE_CATALOG[mode].assetKey;
  if (!assetKey) return null;
  const uri = resolveWebAssetUri(loadOfflineAudioAsset(assetKey)) ?? `offline://asmr_${assetKey}.m4a`;
  try {
    const el = new AudioCtor(uri);
    el.loop = true;
    el.preload = 'auto';
    el.volume = 0;
    swallowPromise(el.play());

    let closed = false;
    let rampTimer: ReturnType<typeof setInterval> | null = null;
    const clearRamp = () => {
      if (rampTimer !== null) {
        clearInterval(rampTimer);
        rampTimer = null;
      }
    };

    return {
      fadeTo: (targetVolume, durationMs, onDone) => {
        if (closed) return;
        clearRamp();
        const startVol = el.volume;
        const endVol = Math.max(0, Math.min(1, targetVolume));
        const steps = Math.max(1, Math.round(durationMs / 40));
        let step = 0;
        rampTimer = setInterval(() => {
          if (closed) {
            clearRamp();
            return;
          }
          step += 1;
          const ratio = Math.min(1, step / steps);
          try {
            el.volume = Math.max(0, Math.min(1, startVol + (endVol - startVol) * ratio));
          } catch {
            clearRamp();
          }
          if (ratio >= 1) {
            clearRamp();
            onDone?.();
          }
        }, 40);
      },
      setVolume: (volume) => {
        if (closed) return;
        clearRamp();
        try {
          el.volume = Math.max(0, Math.min(1, volume));
        } catch {
          // 해제 중 오류 무시
        }
      },
      stopImmediate: () => {
        if (closed) return;
        closed = true;
        clearRamp();
        try {
          el.volume = 0;
          el.pause();
          el.currentTime = 0;
          el.src = '';
        } catch {
          // 이미 해제됨
        }
      },
    };
  } catch {
    return null;
  }
}

function defaultCreateAmbienceStream(
  mode: Exclude<NightAmbienceMode, 'silence'>,
  os: string = detectRuntimePlatform(),
): RitualAmbienceHandle | null {
  if (os === 'web') {
    return createWebAmbienceStream(mode);
  }
  const mod = loadExpoAudio();
  const assetKey = NIGHT_AMBIENCE_CATALOG[mode].assetKey;
  if (!mod?.createAudioPlayer || !assetKey) return null;
  const source = loadOfflineAudioAsset(assetKey);
  if (!source) return null;

  try {
    ensureNativeAudioMode(mod);
    const player = mod.createAudioPlayer(source);
    player.loop = true;
    player.volume = 0;
    player.play();

    let closed = false;
    let rampTimer: ReturnType<typeof setInterval> | null = null;
    const clearRamp = () => {
      if (rampTimer !== null) {
        clearInterval(rampTimer);
        rampTimer = null;
      }
    };

    return {
      fadeTo: (targetVolume, durationMs, onDone) => {
        if (closed) return;
        clearRamp();
        const startVol = player.volume;
        const endVol = Math.max(0, Math.min(1, targetVolume));
        const steps = Math.max(1, Math.round(durationMs / 40));
        let step = 0;
        rampTimer = setInterval(() => {
          if (closed) {
            clearRamp();
            return;
          }
          step += 1;
          const ratio = Math.min(1, step / steps);
          try {
            player.volume = Math.max(0, Math.min(1, startVol + (endVol - startVol) * ratio));
          } catch {
            clearRamp();
          }
          if (ratio >= 1) {
            clearRamp();
            onDone?.();
          }
        }, 40);
      },
      setVolume: (volume) => {
        if (closed) return;
        clearRamp();
        try {
          player.volume = Math.max(0, Math.min(1, volume));
        } catch {
          // 해제 중 오류 무시
        }
      },
      stopImmediate: () => {
        if (closed) return;
        closed = true;
        clearRamp();
        disposeExpoAudioPlayer(player);
      },
    };
  } catch {
    return null;
  }
}

export function createRitualChoreographer(
  overrides: Partial<RitualChoreographerDeps> = {},
): RitualChoreographer {
  const platformFn = overrides.platform ?? detectRuntimePlatform;
  const deps: RitualChoreographerDeps = {
    platform: platformFn,
    now: overrides.now ?? (() => Date.now()),
    isReduceMotion: overrides.isReduceMotion ?? detectRuntimeReduceMotion,
    setTimeout: overrides.setTimeout ?? ((fn, ms) => setTimeout(fn, ms)),
    clearTimeout: overrides.clearTimeout ?? ((id) => clearTimeout(id)),
    setInterval: overrides.setInterval ?? ((fn, ms) => setInterval(fn, ms)),
    clearInterval: overrides.clearInterval ?? ((id) => clearInterval(id)),
    dispatchHaptic: overrides.dispatchHaptic ?? defaultDispatchHaptic,
    playOneshotAudio:
      overrides.playOneshotAudio ??
      ((profile, gain) => defaultPlayOneshotAudio(profile, gain, platformFn())),
    createAmbienceStream:
      overrides.createAmbienceStream ??
      ((mode) => defaultCreateAmbienceStream(mode, platformFn())),
    onVisualRipple: overrides.onVisualRipple,
    onSleepTimerExpired: overrides.onSleepTimerExpired,
  };

  let sessionId = 0;
  let disposed = false;
  let quietMode = false;
  let sleepTimerExpiredListener: (() => void) | null = null;
  const lastTriggerAtByRitual = new Map<RitualChoreographyId, number>();
  const pulseTimers = new Set<ReturnType<typeof setTimeout>>();
  const activeOneshots = new Set<() => void>();

  let activeAmbience: NightAmbienceMode = 'silence';
  let activeAmbienceHandle: { readonly stopOnce: () => void; readonly handle: RitualAmbienceHandle } | null = null;
  const outgoingAmbienceHandles = new Set<() => void>();

  let sleepTimerOption: SleepTimerOption = 'off';
  let sleepTimerCustomDurationMs: number | null = null;
  let sleepTimerStartedAtMs: number | null = null;
  let sleepTimerInterval: ReturnType<typeof setInterval> | null = null;
  let masterVolume = 1;

  const clearPulseTimers = () => {
    for (const t of pulseTimers) {
      deps.clearTimeout(t);
    }
    pulseTimers.clear();
  };

  const disposeActiveOneshots = () => {
    const fns = [...activeOneshots];
    activeOneshots.clear();
    for (const fn of fns) {
      fn();
    }
  };

  const clearSleepTimer = () => {
    if (sleepTimerInterval !== null) {
      deps.clearInterval(sleepTimerInterval);
      sleepTimerInterval = null;
    }
    sleepTimerOption = 'off';
    sleepTimerCustomDurationMs = null;
    sleepTimerStartedAtMs = null;
  };

  const stopAllAmbienceHandlesImmediate = () => {
    if (activeAmbienceHandle) {
      const current = activeAmbienceHandle;
      activeAmbienceHandle = null;
      current.stopOnce();
    }
    const outgoing = [...outgoingAmbienceHandles];
    outgoingAmbienceHandles.clear();
    for (const stopFn of outgoing) {
      stopFn();
    }
    activeAmbience = 'silence';
  };

  const wrapAmbienceHandle = (handle: RitualAmbienceHandle) => {
    let stopped = false;
    const stopOnce = () => {
      if (stopped) return;
      stopped = true;
      outgoingAmbienceHandles.delete(stopOnce);
      try {
        handle.stopImmediate();
      } catch {
        // 멱등 해제 보호
      }
    };
    return { handle, stopOnce };
  };

  const stopAll = () => {
    sessionId += 1;
    clearPulseTimers();
    disposeActiveOneshots();
    clearSleepTimer();
    stopAllAmbienceHandlesImmediate();
  };

  const dispose = () => {
    if (disposed) return;
    stopAll();
    disposed = true;
    lastTriggerAtByRitual.clear();
  };

  const setQuietMode = (quiet: boolean) => {
    quietMode = Boolean(quiet);
    if (quietMode) {
      stopAll();
    }
  };

  const onCrisisGuardTriggered = () => {
    quietMode = true;
    stopAll();
  };

  const evaluateActiveSleepTimer = (nowMs: number): SleepTimerSnapshot => {
    if (sleepTimerStartedAtMs === null) {
      return evaluateSleepTimerState({ option: 'off', startedAtMs: null, nowMs });
    }
    if (sleepTimerCustomDurationMs !== null && sleepTimerCustomDurationMs > 0) {
      if (!isSafeRitualEpochMs(sleepTimerStartedAtMs) || !isSafeRitualEpochMs(nowMs)) {
        return {
          option: 'off',
          active: false,
          durationMs: 0,
          elapsedMs: 0,
          remainingMs: 0,
          gainFactor: 0,
          expired: true,
        };
      }
      const elapsedMs = Math.max(0, nowMs - sleepTimerStartedAtMs);
      const remainingMs = Math.max(0, sleepTimerCustomDurationMs - elapsedMs);
      const expired = remainingMs <= 0;
      return {
        option: sleepTimerOption,
        active: !expired,
        durationMs: sleepTimerCustomDurationMs,
        elapsedMs,
        remainingMs,
        gainFactor: computeSleepTimerGainFactor(remainingMs, SLEEP_TIMER_ATTENUATION_WINDOW_MS),
        expired,
      };
    }
    return evaluateSleepTimerState({
      option: sleepTimerOption,
      startedAtMs: sleepTimerStartedAtMs,
      nowMs,
    });
  };

  const currentSleepGainFactor = (nowMs: number): number => {
    if (
      (sleepTimerOption === 'off' && sleepTimerCustomDurationMs === null) ||
      sleepTimerStartedAtMs === null
    ) {
      return 1;
    }
    return evaluateActiveSleepTimer(nowMs).gainFactor;
  };

  const setMasterVolume = (volume: number): number => {
    const safe = Number.isFinite(volume) ? Math.max(0, Math.min(1, volume)) : 1;
    masterVolume = safe;
    if (!disposed && !quietMode && activeAmbience !== 'silence' && activeAmbienceHandle) {
      const targetVol = Number(
        (
          NIGHT_AMBIENCE_CATALOG[activeAmbience].targetGain *
          currentSleepGainFactor(deps.now()) *
          masterVolume
        ).toFixed(4),
      );
      activeAmbienceHandle.handle.fadeTo(targetVol, 140);
    }
    return masterVolume;
  };

  const handleAudioFocusLoss = () => {
    if (disposed) return;
    stopAllAmbienceHandlesImmediate();
  };

  const triggerRitual = (
    ritualId: unknown,
    options: RitualTriggerOptions = {},
  ): RitualTriggerResult => {
    if (disposed) {
      return {
        accepted: false,
        reason: 'disposed',
        ritualId: isRitualChoreographyId(ritualId) ? ritualId : null,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    if (!isRitualChoreographyId(ritualId)) {
      return {
        accepted: false,
        reason: 'unknown_ritual',
        ritualId: null,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    const nowMs = options.nowMs !== undefined ? options.nowMs : deps.now();
    if (!isSafeRitualEpochMs(nowMs)) {
      return {
        accepted: false,
        reason: 'invalid_timestamp',
        ritualId,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    const effectiveQuiet = quietMode || Boolean(options.quietMode);
    if (effectiveQuiet) {
      stopAll();
      return {
        accepted: false,
        reason: 'quiet_mode',
        ritualId,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    const spec = RITUAL_CHOREOGRAPHY_CATALOG[ritualId];
    const lastAt = lastTriggerAtByRitual.get(ritualId);
    if (lastAt !== undefined && nowMs >= lastAt && nowMs - lastAt < spec.cooldownMs) {
      return {
        accepted: false,
        reason: 'cooldown',
        ritualId,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    const effectiveReduceMotion =
      options.reduceMotion !== undefined ? Boolean(options.reduceMotion) : deps.isReduceMotion();
    const plan = planRitualChoreography(ritualId, {
      quietMode: false,
      reduceMotion: effectiveReduceMotion,
      audioEnabled: options.audioEnabled,
      hapticsEnabled: options.hapticsEnabled,
    });
    if (!plan) {
      return {
        accepted: false,
        reason: 'unknown_ritual',
        ritualId: null,
        sessionId,
        audioEnabled: false,
        hapticsEnabled: false,
        gain: 0,
        pulseCount: 0,
        visualRipple: false,
      };
    }

    // 단일 세션 토큰 갱신: 이전 리추얼의 잔여 펄스 타이머 및 원샷 오디오를 즉시 취소해 이중 재생 0건 보장
    sessionId += 1;
    const token = sessionId;
    clearPulseTimers();
    disposeActiveOneshots();
    lastTriggerAtByRitual.set(ritualId, nowMs);

    const os = deps.platform();
    for (const pulse of plan.pulses) {
      if (pulse.offsetMs <= 0) {
        if (!disposed && token === sessionId && !quietMode) {
          deps.dispatchHaptic(pulse, os);
        }
      } else {
        const timerId = deps.setTimeout(() => {
          pulseTimers.delete(timerId);
          if (disposed || token !== sessionId || quietMode) return;
          deps.dispatchHaptic(pulse, os);
        }, pulse.offsetMs);
        pulseTimers.add(timerId);
      }
    }

    if (plan.audioEnabled && plan.gain > 0 && plan.audioProfile.maxDurationMs > 0) {
      const handle = deps.playOneshotAudio(plan.audioProfile, plan.gain);
      if (handle) {
        let cleaned = false;
        let autoTimer: ReturnType<typeof setTimeout> | null = null;
        const disposeOnce = () => {
          if (cleaned) return;
          cleaned = true;
          activeOneshots.delete(disposeOnce);
          if (autoTimer !== null) {
            deps.clearTimeout(autoTimer);
            pulseTimers.delete(autoTimer);
            autoTimer = null;
          }
          try {
            handle.dispose();
          } catch {
            // 멱등 해제 보호
          }
        };
        activeOneshots.add(disposeOnce);
        autoTimer = deps.setTimeout(disposeOnce, Math.max(120, plan.audioProfile.maxDurationMs));
        pulseTimers.add(autoTimer);
      }
    }

    if (plan.visualRipple) {
      deps.onVisualRipple?.({ ritualId: plan.ritualId, sessionId: token, active: true });
    }

    return {
      accepted: true,
      ritualId: plan.ritualId,
      sessionId: token,
      audioEnabled: plan.audioEnabled,
      hapticsEnabled: plan.hapticsEnabled,
      gain: plan.gain,
      pulseCount: plan.pulseCount,
      visualRipple: plan.visualRipple,
    };
  };

  const setNightAmbience = (
    mode: unknown,
    options: NightAmbienceOptions = {},
  ): NightAmbienceTransitionResult => {
    if (disposed) {
      return { activeMode: 'silence', fadeDurationMs: 0, changed: false };
    }

    const normalizedMode = toRitualAmbienceMode(mode);
    const effectiveQuiet = quietMode || Boolean(options.quietMode);
    const audioAllowed = options.audioEnabled !== false;

    if (effectiveQuiet || !audioAllowed || normalizedMode === 'silence') {
      // [M-1] 고요/무음 전환 시 잔류 취침 타이머를 무조건 정리해 다음 세션 좀비 강제 종료를 차단
      clearSleepTimer();
      const prev = activeAmbienceHandle;
      const wasMode = activeAmbience;
      activeAmbienceHandle = null;
      activeAmbience = 'silence';

      if (effectiveQuiet || options.immediate) {
        if (prev) prev.stopOnce();
        stopAllAmbienceHandlesImmediate();
        return { activeMode: 'silence', fadeDurationMs: 0, changed: wasMode !== 'silence' };
      }

      if (prev) {
        const staleOutgoing = [...outgoingAmbienceHandles];
        outgoingAmbienceHandles.clear();
        for (const stopFn of staleOutgoing) {
          stopFn();
        }
        outgoingAmbienceHandles.add(prev.stopOnce);
        prev.handle.fadeTo(0, NIGHT_AMBIENCE_FADE_OUT_MS, () => {
          prev.stopOnce();
        });
      }
      return {
        activeMode: 'silence',
        fadeDurationMs: prev ? NIGHT_AMBIENCE_FADE_OUT_MS : 0,
        changed: wasMode !== 'silence',
      };
    }

    if (activeAmbience === normalizedMode && activeAmbienceHandle) {
      return { activeMode: normalizedMode, fadeDurationMs: 0, changed: false };
    }

    const nowMs = options.nowMs !== undefined && isSafeRitualEpochMs(options.nowMs) ? options.nowMs : deps.now();
    const prev = activeAmbienceHandle;
    const isCrossfade = prev !== null && activeAmbience !== 'silence';
    const fadeDurationMs = isCrossfade ? NIGHT_AMBIENCE_CROSSFADE_MS : NIGHT_AMBIENCE_FADE_IN_MS;

    // [M-2] 새 크로스페이드 진입 전 기존 퇴장 중 스트림을 즉시 정리해 동시 스트림 최대 2개 상한 고정
    const staleOutgoing = [...outgoingAmbienceHandles];
    outgoingAmbienceHandles.clear();
    for (const stopFn of staleOutgoing) {
      stopFn();
    }

    activeAmbienceHandle = null;
    if (prev) {
      outgoingAmbienceHandles.add(prev.stopOnce);
      prev.handle.fadeTo(0, fadeDurationMs, () => {
        prev.stopOnce();
      });
    }

    const rawHandle = deps.createAmbienceStream(normalizedMode);
    activeAmbience = normalizedMode;
    if (rawHandle) {
      const wrapped = wrapAmbienceHandle(rawHandle);
      activeAmbienceHandle = wrapped;
      const targetVol = Number(
        (
          NIGHT_AMBIENCE_CATALOG[normalizedMode].targetGain *
          currentSleepGainFactor(nowMs) *
          masterVolume
        ).toFixed(4),
      );
      wrapped.handle.fadeTo(targetVol, fadeDurationMs);
    }

    return { activeMode: normalizedMode, fadeDurationMs, changed: true };
  };

  const tickSleepTimer = (overrideNowMs?: number): SleepTimerSnapshot => {
    const nowMs = overrideNowMs !== undefined ? overrideNowMs : deps.now();
    if (
      disposed ||
      quietMode ||
      (sleepTimerOption === 'off' && sleepTimerCustomDurationMs === null) ||
      sleepTimerStartedAtMs === null
    ) {
      return evaluateSleepTimerState({ option: 'off', startedAtMs: null, nowMs });
    }
    const snap = evaluateActiveSleepTimer(nowMs);

    if (snap.expired) {
      clearSleepTimer();
      stopAllAmbienceHandlesImmediate();
      deps.onSleepTimerExpired?.();
      sleepTimerExpiredListener?.();
      return snap;
    }

    if (activeAmbience !== 'silence' && activeAmbienceHandle && snap.remainingMs <= SLEEP_TIMER_ATTENUATION_WINDOW_MS) {
      const targetGain =
        NIGHT_AMBIENCE_CATALOG[activeAmbience].targetGain * snap.gainFactor * masterVolume;
      activeAmbienceHandle.handle.setVolume(targetGain);
    }
    return snap;
  };

  const setSleepTimer = (
    option: unknown,
    options: { readonly nowMs?: number; readonly quietMode?: boolean } = {},
  ): SleepTimerSnapshot => {
    const nowMs = options.nowMs !== undefined ? options.nowMs : deps.now();
    if (
      disposed ||
      quietMode ||
      Boolean(options.quietMode) ||
      !isSleepTimerOption(option) ||
      option === 'off' ||
      !isSafeRitualEpochMs(nowMs)
    ) {
      clearSleepTimer();
      return evaluateSleepTimerState({ option: 'off', startedAtMs: null, nowMs });
    }

    clearSleepTimer();
    sleepTimerOption = option;
    sleepTimerStartedAtMs = nowMs;
    sleepTimerInterval = deps.setInterval(() => {
      tickSleepTimer();
    }, 1000);

    return evaluateSleepTimerState({
      option: sleepTimerOption,
      startedAtMs: sleepTimerStartedAtMs,
      nowMs,
    });
  };

  const setSleepTimerDurationMs = (
    durationMs: number,
    options: { readonly nowMs?: number; readonly quietMode?: boolean } = {},
  ): SleepTimerSnapshot => {
    const nowMs = options.nowMs !== undefined ? options.nowMs : deps.now();
    if (
      disposed ||
      quietMode ||
      Boolean(options.quietMode) ||
      !Number.isFinite(durationMs) ||
      durationMs <= 0 ||
      !isSafeRitualEpochMs(nowMs)
    ) {
      clearSleepTimer();
      return evaluateSleepTimerState({ option: 'off', startedAtMs: null, nowMs });
    }

    clearSleepTimer();
    const safeMs = Math.floor(durationMs);
    sleepTimerCustomDurationMs = safeMs;
    sleepTimerOption = safeMs <= 10 * 60_000 ? '10m' : safeMs <= 20 * 60_000 ? '20m' : '30m';
    sleepTimerStartedAtMs = nowMs;
    sleepTimerInterval = deps.setInterval(() => {
      tickSleepTimer();
    }, 1000);

    return evaluateActiveSleepTimer(nowMs);
  };

  return {
    triggerRitual,
    setNightAmbience,
    setMasterVolume,
    handleAudioFocusLoss,
    setSleepTimer,
    setSleepTimerDurationMs,
    tickSleepTimer,
    setOnSleepTimerExpired: (cb) => {
      sleepTimerExpiredListener = cb;
    },
    setQuietMode,
    onCrisisGuardTriggered,
    stopAll,
    dispose,
    getState: () => ({
      sessionId,
      activeAmbience,
      sleepTimerOption,
      sleepTimerStartedAtMs,
      quietMode,
      disposed,
      activePulseTimerCount: pulseTimers.size,
      activeOneshotCount: activeOneshots.size,
      activeAmbienceHandleCount:
        (activeAmbienceHandle ? 1 : 0) + outgoingAmbienceHandles.size,
      sleepTimerActive: sleepTimerInterval !== null,
    }),
  };
}

/** 앱 전역 싱글턴 오프라인 리추얼 코레오그래퍼(테스트에서는 createRitualChoreographer로 격리 인스턴스 생성) */
export const ritualChoreographer: RitualChoreographer = createRitualChoreographer();
