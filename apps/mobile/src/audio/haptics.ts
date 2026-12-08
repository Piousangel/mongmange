// Android 햅틱 매핑: expo-haptics 문서(impactAsync 설명)가 Vibrator 대신 권하는 performAndroidHapticsAsync 값.
// 약함 → 강함 순서(selection < soft < light < medium < rigid < heavy)를 지키고, 시스템 '터치 피드백' 설정을 따른다.
import type { Haptic } from './soundMap';

export type AndroidHapticName = 'segment-frequent-tick' | 'clock-tick' | 'context-click' | 'long-press' | 'confirm' | 'reject' | 'virtual-key';

export function androidHapticOf(h: Haptic): AndroidHapticName {
  if (h.kind === 'selection') return 'segment-frequent-tick';
  if (h.kind === 'notification') return h.type === 'success' ? 'confirm' : 'reject';
  switch (h.style) {
    case 'soft':
      return 'clock-tick';
    case 'light':
      return 'context-click';
    case 'medium':
      return 'virtual-key';
    case 'rigid':
      return 'confirm';
    case 'heavy':
      return 'long-press';
  }
}
