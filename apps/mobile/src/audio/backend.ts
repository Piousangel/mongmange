// 네이티브 재생: expo-audio 플레이어 + expo-haptics. 웹은 backend.web.ts(no-op).
// 네이티브 모듈이 없는 옛 개발 빌드에서도 앱이 죽지 않게 지연 로드한다(없으면 소리·햅틱만 꺼짐).
type ExpoAudio = typeof import('expo-audio');
type ExpoHaptics = typeof import('expo-haptics');
function optional<T>(load: () => T): T | null {
  try {
    return load();
  } catch {
    return null;
  }
}
const Audio = optional<ExpoAudio>(() => require('expo-audio'));
const Haptics = optional<ExpoHaptics>(() => require('expo-haptics'));
import { Platform } from 'react-native';
import { disposeExpoAudioPlayer, type ReleasableExpoAudioPlayer } from './expoAudioCleanup';
import { androidHapticOf } from './haptics';
import type { Backend, Voice } from './engine';
import { SOUND_FILES, type Haptic, type SoundId } from './soundMap';

let modeSet = false;
function ensureMode() {
  if (modeSet || !Audio) return;
  modeSet = true;
  // iOS 무음 스위치에서도 집중 타이머/폴리 재생을 허용하고(playsInSilentMode true) 다른 앱 음악과 섞인다.
  Audio.setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'mixWithOthers', shouldPlayInBackground: true, allowsRecording: false }).catch(() => {
    /* 실패해도 기본 세션으로 재생 */
  });
}

export const backend: Backend = {
  create(id: SoundId, loop: boolean): Voice | null {
    if (!Audio) return null;
    const source = SOUND_FILES[id];
    if (source === null || source === undefined) return null;
    ensureMode();
    try {
      const p = Audio.createAudioPlayer(source);
      p.loop = loop;
      // 페이드인 시작 전 기본 1.0 버스트·클릭을 막기 위해 생성 직후 0으로 초기화한다
      p.volume = 0;
      let ended: (() => void) | null = null;
      let removed = false;
      const sub = p.addListener('playbackStatusUpdate', (s) => {
        if (s.didJustFinish && !loop) ended?.();
      });
      return {
        setVolume: (v) => {
          if (!removed) p.volume = Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 0;
        },
        setRate: (r) => {
          const safe = Number.isFinite(r) ? Math.max(0.5, Math.min(2, r)) : 1;
          if (!removed && safe !== 1) p.setPlaybackRate(safe);
        },
        play: () => {
          if (!removed) p.play();
        },
        stop: () => {
          if (removed) return;
          removed = true;
          sub.remove();
          try {
            p.volume = 0;
            p.pause();
          } catch {
            /* 이미 해제 */
          }
          disposeExpoAudioPlayer(p as unknown as ReleasableExpoAudioPlayer);
        },
        onEnd: (cb) => {
          ended = cb;
        },
      };
    } catch {
      return null;
    }
  },
  haptic(h: Haptic) {
    // 저전력 모드·시스템 '햅틱 끔'은 OS가 막는다(iOS). 막혀도 재시도하지 않는다. 웹·시험 환경은 모듈이 없어 no-op
    if (!Haptics) return;
    const ignore = () => {};
    if (Platform.OS === 'android') {
      // Android는 Vibrator 대신 performAndroidHapticsAsync(시스템 '터치 피드백' 설정을 따름, VIBRATE 권한 불필요)
      Haptics.performAndroidHapticsAsync(androidHapticOf(h) as import('expo-haptics').AndroidHaptics).catch(ignore);
      return;
    }
    if (h.kind === 'impact') Haptics.impactAsync(h.style as import('expo-haptics').ImpactFeedbackStyle).catch(ignore);
    else if (h.kind === 'notification') Haptics.notificationAsync(h.type as import('expo-haptics').NotificationFeedbackType).catch(ignore);
    else Haptics.selectionAsync().catch(ignore);
  },
};
