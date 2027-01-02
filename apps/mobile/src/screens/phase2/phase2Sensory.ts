// Phase 2 딥 크래프트 감각 엔진(유기적 마이크로 햅틱 & 부드러운 밤 사운드스케이프 리듬).
// - package.json 무변경: 이미 설치된 expo-haptics · expo-audio 및 번들 Foley(.m4a/.wav)를 지연·안전 래퍼로 사용한다.
// - quiet === true(K3 위기/애도 모드)에서는 모든 햅틱과 효과음·환경음을 즉시 음소거해 과자극을 차단한다.
// - [H-1] 네이티브 expo-audio 원샷 플레이어는 playbackStatusUpdate(didJustFinish) + 안전 타임아웃(1500ms) + 동시 상한(4)으로 1회 멱등 dispose(remove)를 보장한다.
// - [M-2] 웹 HTML5 Audio 거부 시 synthFallback으로 마지막 fadeTo 램프를 인계하고, 종료 시 모든 Web Audio 노드를 disconnect한다.
// - [L-1] Android에서는 performAndroidHapticsAsync를 우선 사용하고 미지원 시 selectionAsync/impactAsync로 폴백한다.
import { Platform } from 'react-native';
import { disposeExpoAudioPlayer } from '../../audio/expoAudioCleanup';
import {
  toNightAmbientId,
  toRitualAmbienceMode,
  type NightAmbientId,
  type RitualChoreographer,
} from '../../raising';
import { isReduceMotion } from '../../render/reduceMotion';

export type Phase2HapticCue =
  | 'stone_select'
  | 'ink_grind_light'
  | 'ink_grind_medium'
  | 'gentle_touch'
  | 'seal_stamp';

export interface Phase2SensoryOptions {
  readonly quiet?: boolean;
  readonly audioEnabled?: boolean;
  readonly hapticsEnabled?: boolean;
}

export type NightSoundscapeOptions = Phase2SensoryOptions;

export interface Phase2SensoryResult {
  readonly hapticFired: boolean;
  readonly soundFired: boolean;
}

export interface ExpoHapticsModuleLike {
  readonly ImpactFeedbackStyle?: {
    readonly Light?: string;
    readonly Medium?: string;
    readonly Soft?: string;
  };
  selectionAsync?: () => Promise<void>;
  impactAsync?: (style?: string) => Promise<void>;
  performAndroidHapticsAsync?: (type: string) => Promise<void>;
}

export interface ExpoAudioPlaybackStatus {
  readonly didJustFinish?: boolean;
}

export interface ExpoAudioPlayerLike {
  loop: boolean;
  volume: number;
  play: () => void;
  pause?: () => void;
  remove?: () => void;
  release?: () => void;
  seekTo?: (seconds: number) => Promise<void> | void;
  addListener?: (
    event: 'playbackStatusUpdate',
    cb: (status: ExpoAudioPlaybackStatus) => void,
  ) => { remove?: () => void } | void;
}

export interface ExpoAudioModuleLike {
  createAudioPlayer?: (source: unknown) => ExpoAudioPlayerLike;
  setAudioModeAsync?: (mode: Record<string, unknown>) => Promise<void>;
}

export interface Phase2SensoryDeps {
  readonly platform: () => string;
  readonly isReduceMotion: () => boolean;
  readonly now: () => number;
  readonly loadExpoHaptics: () => ExpoHapticsModuleLike | null;
  readonly loadExpoAudio: () => ExpoAudioModuleLike | null;
  readonly loadToneSource?: (cue: Phase2HapticCue) => unknown;
  readonly oneshotTimeoutMs?: number;
  readonly playToneFeedback?: (cue: Phase2HapticCue) => boolean;
}

const MIN_HAPTIC_GAP_MS = 65;
export const MAX_ACTIVE_ONESHOTS = 2;
export const ONESHOT_CLEANUP_TIMEOUT_MS = 1500;

/** Android 시스템 터치 피드백 설정을 따르는 performAndroidHapticsAsync 매핑 */
const ANDROID_HAPTIC_BY_CUE: Readonly<Record<Phase2HapticCue, string>> = {
  stone_select: 'segment-frequent-tick',
  ink_grind_light: 'context-click',
  ink_grind_medium: 'virtual-key',
  gentle_touch: 'context-click',
  seal_stamp: 'virtual-key',
};

function swallowAsync(maybePromise: unknown): void {
  if (maybePromise && typeof (maybePromise as PromiseLike<unknown>).then === 'function') {
    void Promise.resolve(maybePromise).catch(() => undefined);
  }
}

function isWebBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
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

let cachedHapticsMod: ExpoHapticsModuleLike | null | undefined;
function loadDefaultExpoHaptics(): ExpoHapticsModuleLike | null {
  if (cachedHapticsMod !== undefined) return cachedHapticsMod;
  if (Platform.OS === 'web') {
    cachedHapticsMod = null;
    return null;
  }
  try {
    cachedHapticsMod = require('expo-haptics') as ExpoHapticsModuleLike;
  } catch {
    cachedHapticsMod = null;
  }
  return cachedHapticsMod;
}

let cachedAudioMod: ExpoAudioModuleLike | null | undefined;
function loadDefaultExpoAudio(): ExpoAudioModuleLike | null {
  if (cachedAudioMod !== undefined) return cachedAudioMod;
  if (Platform.OS === 'web') {
    cachedAudioMod = null;
    return null;
  }
  try {
    cachedAudioMod = require('expo-audio') as ExpoAudioModuleLike;
  } catch {
    cachedAudioMod = null;
  }
  return cachedAudioMod;
}

function loadAmbientFoleySource(ambientId: Exclude<NightAmbientId, 'quiet'>): unknown {
  try {
    if (ambientId === 'eaves_rain') {
      return require('../../../assets/sounds/asmr/asmr_eaves_rain.m4a');
    }
    return require('../../../assets/sounds/asmr/asmr_bamboo_wind.m4a');
  } catch {
    return null;
  }
}

function loadGestureToneSource(cue: Phase2HapticCue): unknown {
  try {
    if (cue === 'seal_stamp') {
      // v5.0: CC0 real ceramic/onggi lid lift foley (AAC-LC .m4a)
      return require('../../../assets/sounds/v5/jar_lid_pop.m4a');
    }
    if (cue === 'ink_grind_light' || cue === 'ink_grind_medium' || cue === 'stone_select') {
      return require('../../../assets/sounds/ink_drop.wav');
    }
    return null;
  } catch {
    return null;
  }
}

export interface WebAudioContextLike {
  readonly state?: string;
  readonly currentTime: number;
  readonly sampleRate: number;
  readonly destination: unknown;
  resume?: () => Promise<void>;
  createOscillator: () => {
    type: string;
    frequency: { setValueAtTime: (v: number, t: number) => void; exponentialRampToValueAtTime: (v: number, t: number) => void };
    connect: (dest: unknown) => void;
    disconnect?: () => void;
    start: (t?: number) => void;
    stop: (t?: number) => void;
    onended?: (() => void) | null;
  };
  createGain: () => {
    gain: {
      value: number;
      setValueAtTime: (v: number, t: number) => void;
      linearRampToValueAtTime: (v: number, t: number) => void;
      exponentialRampToValueAtTime: (v: number, t: number) => void;
    };
    connect: (dest: unknown) => void;
    disconnect?: () => void;
  };
  createBiquadFilter: () => {
    type: string;
    frequency: { setValueAtTime: (v: number, t: number) => void };
    Q: { setValueAtTime: (v: number, t: number) => void };
    connect: (dest: unknown) => void;
    disconnect?: () => void;
  };
  createBuffer: (channels: number, length: number, sampleRate: number) => {
    getChannelData: (ch: number) => Float32Array;
  };
  createBufferSource: () => {
    buffer: unknown;
    loop: boolean;
    connect: (dest: unknown) => void;
    disconnect?: () => void;
    start: (t?: number) => void;
    stop: (t?: number) => void;
  };
}

let sharedWebAudioCtx: WebAudioContextLike | null = null;
function getWebAudioContext(): WebAudioContextLike | null {
  if (!isWebBrowser()) return null;
  try {
    if (!sharedWebAudioCtx) {
      const g = window as unknown as {
        AudioContext?: new () => WebAudioContextLike;
        webkitAudioContext?: new () => WebAudioContextLike;
      };
      const Ctor = g.AudioContext ?? g.webkitAudioContext;
      if (!Ctor) return null;
      sharedWebAudioCtx = new Ctor();
    }
    if (sharedWebAudioCtx.state === 'suspended' && sharedWebAudioCtx.resume) {
      swallowAsync(sharedWebAudioCtx.resume());
    }
    return sharedWebAudioCtx;
  } catch {
    return null;
  }
}

/** 웹 사용자 제스처 시 아주 여린 먹물·목탁 톤 피드백(무음/헤드리스 0-crash + 종료 후 노드 disconnect) */
function playWebGestureTone(cue: Phase2HapticCue): boolean {
  const ctx = getWebAudioContext();
  if (!ctx) return false;
  try {
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    filter.type = 'lowpass';
    if (cue === 'seal_stamp') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(196, t0);
      osc.frequency.exponentialRampToValueAtTime(118, t0 + 0.14);
      filter.frequency.setValueAtTime(480, t0);
      filter.Q.setValueAtTime(1.1, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.042, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.16);
    } else if (cue === 'ink_grind_medium') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(310, t0);
      osc.frequency.exponentialRampToValueAtTime(215, t0 + 0.18);
      filter.frequency.setValueAtTime(620, t0);
      filter.Q.setValueAtTime(0.9, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.036, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.2);
    } else if (cue === 'ink_grind_light') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(385, t0);
      osc.frequency.exponentialRampToValueAtTime(280, t0 + 0.14);
      filter.frequency.setValueAtTime(720, t0);
      filter.Q.setValueAtTime(0.8, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.028, t0 + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.15);
    } else if (cue === 'stone_select') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(470, t0);
      osc.frequency.exponentialRampToValueAtTime(360, t0 + 0.1);
      filter.frequency.setValueAtTime(840, t0);
      filter.Q.setValueAtTime(0.7, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.022, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.11);
    } else {
      return false;
    }

    osc.onended = () => {
      try {
        osc.disconnect?.();
        filter.disconnect?.();
        gain.disconnect?.();
      } catch {
        // 이미 해제됨
      }
    };
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + 0.22);
    return true;
  } catch {
    return false;
  }
}

export interface Phase2SensoryController {
  triggerHapticCue: (cue: Phase2HapticCue, options?: Phase2SensoryOptions) => boolean;
  triggerSensory: (cue: Phase2HapticCue, options?: Phase2SensoryOptions) => Phase2SensoryResult;
  disposeAllOneshots: () => void;
}

export function createPhase2SensoryController(deps: Phase2SensoryDeps): Phase2SensoryController {
  let lastHapticAt = -Infinity;
  const activeOneshots: Array<() => void> = [];
  const timeoutMs = deps.oneshotTimeoutMs ?? ONESHOT_CLEANUP_TIMEOUT_MS;
  const resolveToneSource = deps.loadToneSource ?? loadGestureToneSource;

  const disposeAllOneshots = () => {
    while (activeOneshots.length > 0) {
      const dispose = activeOneshots.shift();
      dispose?.();
    }
  };

  const triggerHapticCue = (cue: Phase2HapticCue, options?: Phase2SensoryOptions): boolean => {
    try {
      if (options?.quiet || options?.hapticsEnabled === false) return false;
      if (deps.isReduceMotion()) return false;
      const os = deps.platform();
      if (os === 'web') return false;
      const nowMs = deps.now();
      if (nowMs - lastHapticAt < MIN_HAPTIC_GAP_MS) return false;

      const mod = deps.loadExpoHaptics();
      if (!mod) return false;

      // [L-1] Android: performAndroidHapticsAsync 우선 사용(시스템 터치 피드백 존중), 미지원 시 기존 분기 폴백
      if (os === 'android' && typeof mod.performAndroidHapticsAsync === 'function') {
        swallowAsync(mod.performAndroidHapticsAsync(ANDROID_HAPTIC_BY_CUE[cue]));
        lastHapticAt = nowMs;
        return true;
      }

      if (cue === 'stone_select' && typeof mod.selectionAsync === 'function') {
        swallowAsync(mod.selectionAsync());
        lastHapticAt = nowMs;
        return true;
      }

      if (typeof mod.impactAsync === 'function') {
        const isMedium = cue === 'ink_grind_medium' || cue === 'seal_stamp';
        const style = isMedium
          ? (mod.ImpactFeedbackStyle?.Medium ?? 'medium')
          : (mod.ImpactFeedbackStyle?.Light ?? 'light');
        swallowAsync(mod.impactAsync(style));
        lastHapticAt = nowMs;
        return true;
      }

      return false;
    } catch {
      return false;
    }
  };

  const triggerSoundCue = (cue: Phase2HapticCue, options?: Phase2SensoryOptions): boolean => {
    if (options?.quiet || options?.audioEnabled === false) return false;
    if (cue === 'gentle_touch') return false;
    if (deps.playToneFeedback) {
      try {
        return deps.playToneFeedback(cue);
      } catch {
        return false;
      }
    }
    try {
      if (deps.platform() === 'web') {
        return playWebGestureTone(cue);
      }
      const audioMod = deps.loadExpoAudio();
      const source = resolveToneSource(cue);
      if (!audioMod?.createAudioPlayer || !source) return false;

      // [H-1] 동시 활성 원샷 플레이어 상한 초과 시 가장 오래된 핸들부터 즉시 해제
      while (activeOneshots.length >= MAX_ACTIVE_ONESHOTS) {
        const oldest = activeOneshots.shift();
        oldest?.();
      }

      const player = audioMod.createAudioPlayer(source);
      let disposed = false;
      let sub: { remove?: () => void } | void;
      let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

      const dispose = () => {
        if (disposed) return;
        disposed = true;
        if (fallbackTimer !== null) {
          clearTimeout(fallbackTimer);
          fallbackTimer = null;
        }
        const idx = activeOneshots.indexOf(dispose);
        if (idx >= 0) activeOneshots.splice(idx, 1);
        try {
          sub?.remove?.();
        } catch {
          // 리스너 해제 오류 무시
        }
        disposeExpoAudioPlayer(player);
      };

      activeOneshots.push(dispose);
      try {
        sub = player.addListener?.('playbackStatusUpdate', (status) => {
          if (status?.didJustFinish) {
            dispose();
          }
        });
        fallbackTimer = setTimeout(dispose, Math.max(20, timeoutMs));
        player.loop = false;
        player.volume = cue === 'seal_stamp' ? 0.24 : 0.18;
        player.play();
        return true;
      } catch {
        dispose();
        return false;
      }
    } catch {
      return false;
    }
  };

  return {
    triggerHapticCue,
    triggerSensory(cue, options) {
      if (options?.quiet) {
        return { hapticFired: false, soundFired: false };
      }
      const hapticFired = triggerHapticCue(cue, options);
      const soundFired = triggerSoundCue(cue, options);
      return { hapticFired, soundFired };
    },
    disposeAllOneshots,
  };
}

export const phase2Sensory: Phase2SensoryController = createPhase2SensoryController({
  platform: () => Platform.OS,
  isReduceMotion,
  now: () => Date.now(),
  loadExpoHaptics: loadDefaultExpoHaptics,
  loadExpoAudio: loadDefaultExpoAudio,
});

export interface AmbientStreamHandle {
  fadeTo: (targetVolume: number, durationMs: number, onDone?: () => void) => void;
  stopImmediate: () => void;
}

export interface HtmlAudioElementLike {
  loop: boolean;
  preload: string;
  volume: number;
  currentTime: number;
  src: string;
  play: () => Promise<void> | void;
  pause: () => void;
}

export interface WebHtmlAmbientDeps {
  readonly createHtmlAudio?: (uri: string) => HtmlAudioElementLike;
  readonly resolveUri?: (ambientId: Exclude<NightAmbientId, 'quiet'>) => string | null;
  readonly createSynthFallback?: (ambientId: Exclude<NightAmbientId, 'quiet'>) => AmbientStreamHandle | null;
}

export interface NightSoundscapeDeps {
  readonly platform: () => string;
  readonly createHandle?: (ambientId: Exclude<NightAmbientId, 'quiet'>) => AmbientStreamHandle | null;
}

export interface NightSoundscapeController {
  setAmbient: (ambientId: NightAmbientId, options?: NightSoundscapeOptions) => NightAmbientId;
  stop: () => void;
  getActiveAmbient: () => NightAmbientId;
  handleAudioFocusLoss: () => void;
  setMasterVolume: (volume: number) => void;
}

export function createWebSynthAmbientHandle(
  ambientId: Exclude<NightAmbientId, 'quiet'>,
  ctxOverride?: WebAudioContextLike | null,
): AmbientStreamHandle | null {
  const ctx = ctxOverride !== undefined ? ctxOverride : getWebAudioContext();
  if (!ctx) return null;
  try {
    const sampleRate = ctx.sampleRate || 44100;
    const length = sampleRate * 2;
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    // 부드러운 브라운/핑크 노이즈(저자극 처마 빗소리·대숲 바람결)
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.04 * white) / 1.04;
      data[i] = Math.max(-1, Math.min(1, lastOut * 2.8));
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = ambientId === 'eaves_rain' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(ambientId === 'eaves_rain' ? 760 : 340, ctx.currentTime);
    filter.Q.setValueAtTime(ambientId === 'eaves_rain' ? 0.65 : 1.35, ctx.currentTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start();

    let closed = false;
    let fadeTimer: ReturnType<typeof setTimeout> | null = null;
    const clearFade = () => {
      if (fadeTimer !== null) {
        clearTimeout(fadeTimer);
        fadeTimer = null;
      }
    };

    return {
      fadeTo: (targetVolume, durationMs, onDone) => {
        if (closed) return;
        clearFade();
        try {
          const safeTarget = Math.max(0.0001, Math.min(0.18, targetVolume * 0.55));
          const nowT = ctx.currentTime;
          gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), nowT);
          gain.gain.linearRampToValueAtTime(safeTarget, nowT + Math.max(0.05, durationMs / 1000));
        } catch {
          // 오디오 노드 해제 시 조용히 종료
        }
        if (onDone) {
          fadeTimer = setTimeout(() => {
            fadeTimer = null;
            onDone();
          }, Math.max(20, durationMs));
        }
      },
      stopImmediate: () => {
        if (closed) return;
        closed = true;
        clearFade();
        try {
          src.stop();
        } catch {
          // 이미 중지됨
        }
        // [M-2] Web Audio 그래프 누수 방지를 위해 모든 노드를 안전하게 disconnect
        try {
          src.disconnect?.();
        } catch {
          // 연결 해제 오류 무시
        }
        try {
          filter.disconnect?.();
        } catch {
          // 연결 해제 오류 무시
        }
        try {
          gain.disconnect?.();
        } catch {
          // 연결 해제 오류 무시
        }
      },
    };
  } catch {
    return null;
  }
}

export function createWebHtmlAmbientHandle(
  ambientId: Exclude<NightAmbientId, 'quiet'>,
  deps?: WebHtmlAmbientDeps,
): AmbientStreamHandle | null {
  const createSynth = deps?.createSynthFallback ?? ((id) => createWebSynthAmbientHandle(id));
  const hasCustomAudio = Boolean(deps?.createHtmlAudio);
  if (!hasCustomAudio && !isWebBrowser()) return null;

  if (hasCustomAudio || typeof Audio !== 'undefined') {
    const uri = deps?.resolveUri
      ? deps.resolveUri(ambientId)
      : resolveWebAssetUri(loadAmbientFoleySource(ambientId));
    if (uri) {
      try {
        const el: HtmlAudioElementLike = deps?.createHtmlAudio
          ? deps.createHtmlAudio(uri)
          : new Audio(uri);
        el.loop = true;
        el.preload = 'auto';
        el.volume = 0;
        let stopped = false;
        let rampTimer: ReturnType<typeof setInterval> | null = null;
        let synthFallback: AmbientStreamHandle | null = null;
        let hasPendingFade = false;
        let lastTargetVol = 0;
        let lastDurationMs = 0;
        let lastOnDone: (() => void) | undefined;

        const clearRamp = () => {
          if (rampTimer !== null) {
            clearInterval(rampTimer);
            rampTimer = null;
          }
        };

        // [M-2] el.play() 거부 시 진행 중 rampTimer 정리 후 synthFallback으로 마지막 볼륨 램프 인계
        void Promise.resolve(el.play()).catch(() => {
          clearRamp();
          if (stopped || synthFallback) return;
          synthFallback = createSynth(ambientId);
          if (synthFallback && hasPendingFade) {
            synthFallback.fadeTo(lastTargetVol, lastDurationMs, lastOnDone);
          }
        });

        return {
          fadeTo: (targetVolume, durationMs, onDone) => {
            if (stopped) return;
            hasPendingFade = true;
            lastTargetVol = targetVolume;
            lastDurationMs = durationMs;
            lastOnDone = onDone;

            if (synthFallback) {
              synthFallback.fadeTo(targetVolume, durationMs, onDone);
              return;
            }
            clearRamp();
            const startVol = el.volume;
            const endVol = Math.max(0, Math.min(1, targetVolume));
            const steps = Math.max(1, Math.round(durationMs / 40));
            let step = 0;
            rampTimer = setInterval(() => {
              if (stopped) {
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
          stopImmediate: () => {
            if (stopped) return;
            stopped = true;
            hasPendingFade = false;
            lastOnDone = undefined;
            clearRamp();
            synthFallback?.stopImmediate();
            synthFallback = null;
            try {
              el.volume = 0;
              el.pause();
              el.currentTime = 0;
              el.src = '';
            } catch {
              // 해제 중 오류 무시
            }
          },
        };
      } catch {
        // HTMLAudioElement 실패 시 Web Audio 신스 폴백으로 내려감
      }
    }
  }
  return createSynth(ambientId);
}

function createNativeAmbientHandle(ambientId: Exclude<NightAmbientId, 'quiet'>): AmbientStreamHandle | null {
  const mod = loadDefaultExpoAudio();
  const source = loadAmbientFoleySource(ambientId);
  if (!mod?.createAudioPlayer || !source) return null;
  try {
    if (typeof mod.setAudioModeAsync === 'function') {
      swallowAsync(
        mod.setAudioModeAsync({
          playsInSilentMode: true,
          interruptionMode: 'doNotMix',
          shouldPlayInBackground: false,
          allowsRecording: false,
        }),
      );
    }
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

export function createNightSoundscapeController(deps: NightSoundscapeDeps): NightSoundscapeController {
  let activeId: NightAmbientId = 'quiet';
  let activeHandle: AmbientStreamHandle | null = null;
  let masterVolume = 1;

  const stop = () => {
    const prev = activeHandle;
    activeHandle = null;
    activeId = 'quiet';
    if (prev) {
      prev.stopImmediate();
    }
  };

  /** M-E08: Immediate pause & clean handle release on incoming phone call / AudioFocus loss / headphone unplug. */
  const handleAudioFocusLoss = () => {
    stop();
  };

  const setMasterVolume = (vol: number) => {
    const safe = Number.isFinite(vol) ? Math.max(0, Math.min(1, vol)) : 1;
    masterVolume = safe;
    if (activeHandle && activeId !== 'quiet') {
      activeHandle.fadeTo(Number((0.24 * masterVolume).toFixed(3)), 140);
    }
  };

  const setAmbient = (ambientId: NightAmbientId, options?: NightSoundscapeOptions): NightAmbientId => {
    if (options?.quiet || options?.audioEnabled === false || ambientId === 'quiet') {
      const prev = activeHandle;
      activeHandle = null;
      activeId = 'quiet';
      if (prev) {
        prev.fadeTo(0, 320, () => prev.stopImmediate());
      }
      return 'quiet';
    }

    if (activeId === ambientId && activeHandle) {
      return activeId;
    }

    const prev = activeHandle;
    activeHandle = null;
    if (prev) {
      prev.fadeTo(0, 260, () => prev.stopImmediate());
    }

    const handle = deps.createHandle
      ? deps.createHandle(ambientId)
      : deps.platform() === 'web'
        ? createWebHtmlAmbientHandle(ambientId)
        : createNativeAmbientHandle(ambientId);

    activeId = ambientId;
    activeHandle = handle;
    if (handle) {
      handle.fadeTo(Number((0.24 * masterVolume).toFixed(3)), 620);
    }
    return activeId;
  };

  return {
    setAmbient,
    stop,
    getActiveAmbient: () => activeId,
    handleAudioFocusLoss,
    setMasterVolume,
  };
}

const fallbackNightSoundscape: NightSoundscapeController = createNightSoundscapeController({
  platform: () => Platform.OS,
});

let attachedNightChoreographer: RitualChoreographer | null = null;

/** Phase 5 코레오그래퍼를 nightSoundscape 싱글턴에 연결해 이중 재생 없이 크로스페이드 단일 경로로 통합한다 */
export function attachNightSoundscapeChoreographer(
  choreographer: RitualChoreographer | null,
): void {
  if (choreographer && attachedNightChoreographer !== choreographer) {
    fallbackNightSoundscape.stop();
  }
  attachedNightChoreographer = choreographer;
}

export const nightSoundscape: NightSoundscapeController = {
  setAmbient(ambientId, options) {
    if (attachedNightChoreographer) {
      const res = attachedNightChoreographer.setNightAmbience(toRitualAmbienceMode(ambientId), {
        quietMode: Boolean(options?.quiet),
        audioEnabled: options?.audioEnabled,
      });
      return toNightAmbientId(res.activeMode);
    }
    return fallbackNightSoundscape.setAmbient(ambientId, options);
  },
  stop() {
    if (attachedNightChoreographer) {
      attachedNightChoreographer.setNightAmbience('silence', { immediate: true });
      return;
    }
    fallbackNightSoundscape.stop();
  },
  getActiveAmbient() {
    if (attachedNightChoreographer) {
      return toNightAmbientId(attachedNightChoreographer.getState().activeAmbience);
    }
    return fallbackNightSoundscape.getActiveAmbient();
  },
  handleAudioFocusLoss() {
    if (attachedNightChoreographer) {
      attachedNightChoreographer.handleAudioFocusLoss();
    }
    fallbackNightSoundscape.handleAudioFocusLoss();
  },
  setMasterVolume(volume) {
    if (attachedNightChoreographer) {
      attachedNightChoreographer.setMasterVolume(volume);
    }
    fallbackNightSoundscape.setMasterVolume(volume);
  },
};
