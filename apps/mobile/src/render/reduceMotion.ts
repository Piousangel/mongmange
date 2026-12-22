// 앱 전역 '동작 줄이기'(Reduce Motion) 브릿지(D-08 · Apple HIG · Android 접근성).
// 웹 캡처 쿼리(`PARAMS.rm`, ?rm=1)와 iOS/Android OS 설정(`AccessibilityInfo.isReduceMotionEnabled` + `reduceMotionChanged`)을
// 하나의 저장소(reduceMotionStore)로 묶어 JS 훅(`useReduceMotion`), 동기 조회(`isReduceMotion`), Reanimated UI 스레드(`reduceMotion` SharedValue)에 동시에 전파한다.
// 앱 실행 중 OS 설정을 바꿔도 즉시 반영된다(Reanimated `useReducedMotion`은 부팅 시 1회만 읽는 한계가 있어 직접 구독).
import { useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo } from 'react-native';
import { makeMutable } from 'react-native-reanimated';
import { PARAMS } from './clock';
import { createReduceMotionStore } from './reduceMotionStore';

/** UI 스레드 worklet(`useDerivedValue`·`useAnimatedStyle`·`usePanGesture`)에서 읽는 실시간 동작 줄이기 공유값 */
export const reduceMotion = makeMutable<boolean>(PARAMS.rm);

const store = createReduceMotionStore({
  paramRm: PARAMS.rm,
  isEnabled: () =>
    typeof AccessibilityInfo?.isReduceMotionEnabled === 'function'
      ? AccessibilityInfo.isReduceMotionEnabled().catch(() => false)
      : Promise.resolve(false),
  subscribeSystem: (cb) =>
    typeof AccessibilityInfo?.addEventListener === 'function'
      ? AccessibilityInfo.addEventListener('reduceMotionChanged', cb)
      : undefined,
  onValueChange: (on) => {
    reduceMotion.value = on;
  },
});

/** 이벤트 핸들러·타이머 등에서 현재 '동작 줄이기' 값을 동기 조회 */
export function isReduceMotion(): boolean {
  return store.getSnapshot();
}

/** React 컴포넌트용: 값이 바뀌면 다시 그린다(OS 구독 자동 시작·정리) */
export function useReduceMotion(): boolean {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}

/** OS 동작 줄이기 구독을 시작하고 해제 함수를 돌려준다(참조 카운트 공유) */
export function startReduceMotionSync(): () => void {
  return store.start();
}

/** 앱 루트(App.tsx)·게임 루트(GameApp.tsx)에서 OS 구독을 부팅 즉시 시작한다(재렌더 없음) */
export function useSyncReduceMotion(): void {
  useEffect(() => startReduceMotionSync(), []);
}
