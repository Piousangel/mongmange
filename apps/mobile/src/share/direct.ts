// 공유 채널 직접 보내기 JS 면(A2·V53). 플래그 `shareDirect`가 꺼져 있으면 모든 함수가 네이티브 모듈을 **불러오지도 않고** 값만 돌려준다(no-op).
// 켜진 뒤에도 모듈이 없는 옛 빌드·웹이면 'unavailable'. 받은 파일은 사용자가 고른 앱에 넘길 뿐 서버로 가지 않는다.
// 화면(버튼 줄)은 V54 몫(01-26 OTA)이라 여기엔 없다.
import type { ShareTargetId, ShareTargetNative, ShareTargetStatus } from '../../modules/share-target';
import { isOn } from '../features';
import { optionalModule } from '../lib/optionalModule';

export type { ShareTargetId } from '../../modules/share-target';
/** off = 플래그 꺼짐(아무 일도 안 함) · unavailable = 모듈 없음(옛 빌드·웹) */
export type ShareDirectResult = ShareTargetStatus | 'off' | 'unavailable';

export interface ShareDirectDeps {
  enabled: () => boolean;
  load: () => ShareTargetNative | null;
}

export function createShareDirect(deps: ShareDirectDeps) {
  let cached: ShareTargetNative | null | undefined;
  const native = () => (cached === undefined ? (cached = deps.load()) : cached);
  return {
    /** 버튼을 보일지: 플래그 켜짐 + 모듈 있음 + 상대 앱이 깔림 */
    async isAvailable(target: ShareTargetId): Promise<boolean> {
      if (!deps.enabled()) return false;
      const n = native();
      if (!n) return false;
      try {
        return await n.isInstalled(target);
      } catch {
        return false;
      }
    },
    async send(target: ShareTargetId, fileUri: string, mimeType: string, appId: string): Promise<ShareDirectResult> {
      if (!deps.enabled()) return 'off';
      const n = native();
      if (!n) return 'unavailable';
      try {
        return await n.send(target, fileUri, mimeType, appId);
      } catch (e) {
        console.warn('[share] 직접 보내기 실패:', e);
        return 'failed';
      }
    },
  };
}

const direct = createShareDirect({
  enabled: () => isOn('shareDirect'),
  // 지연 로드: 플래그가 꺼져 있으면 이 require가 실행되지 않는다
  load: () => optionalModule(() => (require('../../modules/share-target') as typeof import('../../modules/share-target')).loadShareTargetNative()),
});

export const shareDirectAvailable = direct.isAvailable;
export const shareDirect = direct.send;
