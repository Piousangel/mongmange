// Stage A 6트랙 Foley ASMR 백그라운드 멀티트랙 플레이어(expo-audio + Web 폴백).
// - expo-audio: shouldPlayInBackground: true, allowsRecording: false, volume + playbackRate(야간 감속 0.95~0.97).
// - 취침 타이머 마지막 5분 동안 음량과 재생 속도를 완만히 침잠시킨다.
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
          try {
            player.volume = 0;
            player.pause();
            player.remove();
          } catch {
            /* 이미 해제 */
          }
        },
      };
    } catch {
      return null;
    }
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
      const handle = existing ?? this.createNativeHandle(spec.trackId);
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
