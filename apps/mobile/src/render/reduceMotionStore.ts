// OS '동작 줄이기'(Reduce Motion) 단일 진실원천 순수 상태 저장소(RN·Reanimated 비의존 — Vitest에서 직접 검증).
// - 웹 캡처·개발 강제 스위치(`paramRm`, ?rm=1)가 참이면 OS 설정과 무관하게 늘 참.
// - 참조 카운트 기반 구독: 앱 루트·화면이 하나 이상 붙어 있는 동안만 OS 변경 이벤트를 구독하고, 모두 내려가면 해제한다.
// - 초기 비동기 조회(isEnabled)가 늦게 돌아와도 그 사이 들어온 실시간 OS 변경(subscribeSystem)이나 해제 이후 결과를 덮어쓰지 않는다.

export interface ReduceMotionSubscription {
  remove(): void;
}

export interface ReduceMotionDeps {
  paramRm: boolean;
  isEnabled: () => Promise<boolean>;
  subscribeSystem: (cb: (on: boolean) => void) => ReduceMotionSubscription | void;
  onValueChange?: (on: boolean) => void;
}

export interface ReduceMotionStore {
  /** 현재 유효 '동작 줄이기' 값(동기 스냅숏) */
  getSnapshot: () => boolean;
  /** OS 구독 참조 +1. 반환 함수를 부르면 해제(중복 호출 안전) */
  start: () => () => void;
  /** useSyncExternalStore 호환 구독. OS 구독도 함께 유지한다 */
  subscribe: (listener: () => void) => () => void;
}

export function createReduceMotionStore(deps: ReduceMotionDeps): ReduceMotionStore {
  let sysOn = false;
  let lastEffective = deps.paramRm;
  let refs = 0;
  let epoch = 0;
  let liveUpdated = false;
  let sub: ReduceMotionSubscription | null = null;
  const listeners = new Set<() => void>();

  const effective = () => deps.paramRm || sysOn;

  const apply = (nextSys: boolean) => {
    sysOn = nextSys;
    const next = effective();
    if (next === lastEffective) return;
    lastEffective = next;
    deps.onValueChange?.(next);
    listeners.forEach((fn) => fn());
  };

  const attach = () => {
    const myEpoch = ++epoch;
    liveUpdated = false;
    try {
      const s = deps.subscribeSystem((on) => {
        if (myEpoch !== epoch) return;
        liveUpdated = true;
        apply(Boolean(on));
      });
      sub = s ?? null;
    } catch {
      sub = null;
    }
    try {
      void Promise.resolve(deps.isEnabled())
        .then((on) => {
          if (myEpoch !== epoch || liveUpdated) return;
          apply(Boolean(on));
        })
        .catch(() => {
          // 네이티브 브릿지 오류·일시 실패: 앱을 죽이지 않고 현재 값을 유지한다
        });
    } catch {
      // 동기 예외도 안전하게 흡수한다
    }
  };

  const detach = () => {
    epoch++;
    const prev = sub;
    sub = null;
    try {
      prev?.remove();
    } catch {
      // 해제 예외 무시
    }
  };

  const start = () => {
    let released = false;
    if (++refs === 1) attach();
    return () => {
      if (released) return;
      released = true;
      refs = Math.max(0, refs - 1);
      if (refs === 0) detach();
    };
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    const release = start();
    return () => {
      listeners.delete(listener);
      release();
    };
  };

  return {
    getSnapshot: effective,
    start,
    subscribe,
  };
}
