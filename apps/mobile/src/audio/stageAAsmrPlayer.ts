// Stage A 6트랙 Foley ASMR 백그라운드 멀티트랙 플레이어(expo-audio 네이티브 + Web HTMLAudioElement 폴백).
// - 네이티브 expo-audio: shouldPlayInBackground: true, allowsRecording: false, volume + playbackRate(야간 감속 0.95~0.97).
// - 웹 HTML5 Audio: 실제 정적 번들 .m4a URL을 HTMLAudioElement(loop=true, volume, playbackRate)로 재생한다.
// - 취침 타이머 마지막 5분(remainingSec <= 300) 동안 음량과 재생 속도를 서서히 가라앉힌다.
import { ASMR_TRACKS_6, getAsmrTrackSource, type AsmrTrackId } from '../data/worldBible';

type ExpoAudioMod = typeof import('expo-audio');
interface TrackHandle {
  setVolume: (v: number) => void;
  setRate: (r: number) => void;
  stop: () => void;
}

function isWebRuntime(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function loadExpoAudio(): ExpoAudioMod | null {
  if (isWebRuntime()) return null;
  try {
    return require('expo-audio') as ExpoAudioMod;
  } catch {
    return null;
  }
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

import { disposeExpoAudioPlayer, type ReleasableExpoAudioPlayer } from './expoAudioCleanup';

export interface AsmrPlaybackOptions {
  /** 야간 취침 타이머 마지막 5분 진입 시 true → 트랙별 nightPlaybackRate(0.95~0.97) 적용 */
  readonly nightSlowdown: boolean;
  /** 마스터 감쇠 계수(0..1, 타이머 종료 직전 페이드아웃) */
  readonly masterGain: number;
}

export class StageAAsmrMixerEngine {
  private handles = new Map<AsmrTrackId, TrackHandle>();
  private modeReady = false;

  private ensureAudioMode(mod: ExpoAudioMod): void {
    if (this.modeReady) return;
    this.modeReady = true;
    mod
      .setAudioModeAsync({
        playsInSilentMode: true,
        interruptionMode: 'mixWithOthers',
        shouldPlayInBackground: true,
        allowsRecording: false,
      })
      .catch(() => {
        /* 백그라운드 세션 설정 실패 시 기본 재생 유지 */
      });
  }

  private createWebHandle(trackId: AsmrTrackId): TrackHandle | null {
    if (!isWebRuntime() || typeof Audio === 'undefined') return null;
    try {
      const uri = resolveWebAssetUri(getAsmrTrackSource(trackId));
      if (!uri) return null;
      const el = new Audio(uri);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      let closed = false;
      const tryPlay = () => {
        if (closed) return;
        void Promise.resolve(el.play()).catch(() => {
          // Ignore browser autoplay policy rejection until next user gesture.
        });
      };
      tryPlay();
      return {
        setVolume: (v) => {
          if (closed) return;
          const clamped = Math.max(0, Math.min(1, v));
          el.volume = clamped;
          if (clamped > 0.005 && el.paused) tryPlay();
        },
        setRate: (r) => {
          if (closed) return;
          el.playbackRate = Math.max(0.8, Math.min(1.2, r));
        },
        stop: () => {
          if (closed) return;
          closed = true;
          try {
            el.volume = 0;
            el.pause();
            el.currentTime = 0;
            el.src = '';
          } catch {
            /* 이미 해제 */
          }
        },
      };
    } catch {
      return null;
    }
  }

  private createNativeHandle(trackId: AsmrTrackId): TrackHandle | null {
    const mod = loadExpoAudio();
    if (!mod) return null;
    this.ensureAudioMode(mod);
    try {
      const player = mod.createAudioPlayer(getAsmrTrackSource(trackId));
      player.loop = true;
      player.volume = 0;
      player.play();
      let closed = false;
      return {
        setVolume: (v) => {
          if (!closed) player.volume = Math.max(0, Math.min(1, v));
        },
        setRate: (r) => {
          if (!closed) {
            const clamped = Math.max(0.8, Math.min(1.2, r));
            player.setPlaybackRate(clamped);
          }
        },
        stop: () => {
          if (closed) return;
          closed = true;
          disposeExpoAudioPlayer(player as unknown as ReleasableExpoAudioPlayer);
        },
      };
    } catch {
      return null;
    }
  }

  private createHandle(trackId: AsmrTrackId): TrackHandle | null {
    return isWebRuntime() ? this.createWebHandle(trackId) : this.createNativeHandle(trackId);
  }

  /** 현재 6트랙 믹스 볼륨과 야간 감속 옵션을 실시간 반영한다 */
  syncMix(volumes: Readonly<Record<AsmrTrackId, number>>, options: AsmrPlaybackOptions): void {
    const master = Math.max(0, Math.min(1, Number.isFinite(options.masterGain) ? options.masterGain : 1));
    for (const spec of ASMR_TRACKS_6) {
      const rawVol = volumes[spec.trackId] ?? 0;
      const effVol = Math.max(0, Math.min(1, rawVol * master));
      const existing = this.handles.get(spec.trackId);
      if (effVol <= 0.005) {
        if (existing) {
          existing.stop();
          this.handles.delete(spec.trackId);
        }
        continue;
      }
      const handle = existing ?? this.createHandle(spec.trackId);
      if (!handle) continue;
      if (!existing) this.handles.set(spec.trackId, handle);
      handle.setVolume(effVol);
      handle.setRate(options.nightSlowdown ? spec.nightPlaybackRate : 1.0);
    }
  }

  stopAll(): void {
    for (const h of this.handles.values()) h.stop();
    this.handles.clear();
  }
}

/** 취침 타이머 남은 초 기준 마스터 감쇠·야간 감속 계산 순수 함수 */
export function computeSleepTimerFade(remainingSec: number | null): AsmrPlaybackOptions {
  if (remainingSec === null || !Number.isFinite(remainingSec)) {
    return { nightSlowdown: false, masterGain: 1 };
  }
  if (remainingSec <= 0) {
    return { nightSlowdown: true, masterGain: 0 };
  }
  const FINAL_FIVE_MIN = 300;
  if (remainingSec <= FINAL_FIVE_MIN) {
    const ratio = remainingSec / FINAL_FIVE_MIN;
    return {
      nightSlowdown: true,
      masterGain: Math.max(0.08, Math.min(1, ratio)),
    };
  }
  return { nightSlowdown: false, masterGain: 1 };
}
