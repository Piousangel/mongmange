// 공유 채널 직접 보내기 — 로컬 Expo 모듈(A2·V53, 제3자 SDK 0). iOS = 인스타 스토리 대지 + `instagram-stories://` 열기,
// Android = `ADD_TO_STORY`·패키지 지정 `ACTION_SEND`(expo-sharing FileProvider 재사용). 보내는 쪽만 있다(받는 쪽 없음).
// 파일은 사용자가 고른 앱에 한 번 넘길 뿐이고 몽망이는 아무것도 서버에 보내지 않는다(네트워크 호출 0, 시험으로 고정).
// 이 모듈은 플래그 `shareDirect`가 꺼져 있으면 JS(src/share/direct.ts)가 아예 불러오지 않는다. 모듈이 없는 빌드·웹에서는 null.
import { requireOptionalNativeModule } from 'expo';

export type ShareTargetId = 'instagramStory' | 'threads' | 'kakaotalk';
/** sent = 상대 앱을 열었다(보냈는지는 모른다) · notInstalled · unsupported = 이 OS에서 집어 보낼 길 없음(iOS 스레드·카톡) · failed */
export type ShareTargetStatus = 'sent' | 'notInstalled' | 'unsupported' | 'failed';

export interface ShareTargetNative {
  /** 상대 앱이 깔려 있는지(iOS 인스타만 canOpenURL, Android는 패키지 3개). 모르면 false */
  isInstalled(target: ShareTargetId): Promise<boolean>;
  /**
   * 파일(file:// URI, 앱 캐시 공유 폴더 안)을 상대 앱에 넘긴다. `appId`는 Facebook App ID(인스타 스토리 `source_application`, 공개 값 — JS에서 넘김).
   * 던지지 않고 상태 문자열을 돌려준다.
   */
  send(target: ShareTargetId, fileUri: string, mimeType: string, appId: string): Promise<ShareTargetStatus>;
}

export function loadShareTargetNative(): ShareTargetNative | null {
  return requireOptionalNativeModule<ShareTargetNative>('ShareTarget');
}
