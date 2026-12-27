// 윤리적 서포터 기능 플래그 파사드(기본 OFF 안전 격리).
// 정본 플래그는 apps/mobile/src/features.ts의 FEATURE_DEFAULTS.supporterStore(false) 하나뿐이며,
// 꺼져 있을 때 기존 v1 RC2 동작·화면·렌더링에 0% 영향을 보장한다.
import { FEATURE_DEFAULTS, isOn, setFeature, useFeature } from '../features';

export const SUPPORTER_STORE_FLAG = 'supporterStore' as const;
export const SUPPORTER_STORE_DEFAULT: false = FEATURE_DEFAULTS.supporterStore;

/** 현재 supporterStore 기능 플래그 활성 여부(운영 기본 false) */
export function isSupporterStoreEnabled(): boolean {
  return isOn(SUPPORTER_STORE_FLAG);
}

/** React 컴포넌트용 supporterStore 구독 훅(운영 기본 false) */
export function useSupporterStoreEnabled(): boolean {
  return useFeature(SUPPORTER_STORE_FLAG);
}

/** 개발 메뉴·단위 테스트 전용 오버라이드(null = 기본값 false 복귀) */
export function setSupporterStoreOverride(on: boolean | null): void {
  setFeature(SUPPORTER_STORE_FLAG, on);
}
