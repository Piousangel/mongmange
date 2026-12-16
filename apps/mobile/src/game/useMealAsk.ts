// V28 부탁 몸짓 타이머(D-27): 밥 때인 깸에, 방문당 1번, 반김이 끝나고 30초 뒤. 규칙은 v3Flow mealAskDue(순수)가 판정한다.
// 이 훅은 메모리 ref만 쓴다 — 시각·횟수는 저장하지 않고(처리방침 '생활 리듬' 0), 상태도 바꾸지 않는다(몸짓 큐 하나를 내보낼 뿐).
import { useEffect, useMemo, useRef } from 'react';
import { mealAskAt, mealAskDue } from './v3Flow';

export interface MealAskInputs {
  spoons: number;
  hasWord: boolean;
  mourn: boolean;
  asleep: boolean;
}

export function useMealAsk(opts: { inputs: () => MealAskInputs | null; ask: () => void }) {
  const o = useRef(opts);
  o.current = opts;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const asked = useRef(false);
  const greetEndAt = useRef(0);
  const api = useMemo(() => {
    const clear = () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
    return {
      /** 방문(앞으로 옴)이 시작되었거나 반김 길이가 정해졌을 때. 반김 끝 + 30초에 한 번 판정한다 */
      arm(greetMs: number) {
        clear();
        const at = Date.now();
        greetEndAt.current = at + greetMs;
        timer.current = setTimeout(() => {
          timer.current = null;
          const i = o.current.inputs();
          if (!i || !mealAskDue({ ...i, asked: asked.current, now: Date.now(), greetEndAt: greetEndAt.current })) return;
          asked.current = true;
          o.current.ask();
        }, mealAskAt(at, greetMs) - at);
      },
      /** 방문이 끝났다(백그라운드) — 다음 방문은 다시 1번 */
      reset() {
        clear();
        asked.current = false;
      },
    };
  }, []);
  useEffect(() => () => api.reset(), [api]);
  return api;
}
