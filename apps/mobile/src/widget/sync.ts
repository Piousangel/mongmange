// 앱 → 위젯 값 동기화(A4 마무리). 1.0 위젯 값은 몽망이 이름 한 줄뿐 — 쓴 말·카드 글귀·날 수·연속 기록·재촉 문구는 넣지 않는다
// (개인정보 V15, '재촉 없음' D-26). 애도 날에도 이름 그대로. 위젯 화면은 C3 몫이라 값 모양은 여기 한 곳만 바꾸면 된다.
import type { sim } from '@mong/core';
import { t } from '../i18n';
import { writeWidgetValue } from './value';

/** 위젯에 보일 값. 이름이 없으면 기본 이름 */
export function widgetValueOf(state: Pick<sim.State, 'name'> | null | undefined): string {
  return state?.name?.text || t('name.default');
}

/** 마지막으로 쓴 값을 메모리에만 기억해 같은 값은 다시 쓰지 않는다. 실패(false·예외)는 기억하지 않는다 */
export function createWidgetSync(write: (value: string) => boolean) {
  let last: string | null = null;
  return (state: Pick<sim.State, 'name'> | null | undefined): void => {
    const value = widgetValueOf(state);
    if (value === last) return;
    try {
      if (write(value)) last = value;
    } catch {
      // 위젯은 부가 기능 — 앱을 죽이지 않는다
    }
  };
}

export const syncWidgetValue = createWidgetSync(writeWidgetValue);
