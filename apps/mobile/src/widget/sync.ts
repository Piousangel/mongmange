// 앱 → 위젯 값 동기화(하위 호환 + 시간대·계절 한지 위젯 상태 확장).
// - widgetValueOf(state): 1.0 계약 그대로 이름 한 줄만 반환(기존 테스트·단순 호출 100% 보존).
// - createWidgetSync(write): ctx가 없으면 이름 한 줄, ctx가 있으면 R11 zero-trace & K3 중립 가드를 거친 v2 한지 JSON을 쓴다.
// - 쓴 말·수면 시각·수면 길이·연속 기록 숫자·재촉 문구·PII는 절대 싣지 않는다.
import type { sim } from '@mong/core';
import { t } from '../i18n';
import { buildWidgetState, encodeWidgetPayload, type WidgetSyncContext } from './state';
import { writeWidgetValue } from './value';

export type { WidgetSyncContext } from './state';

type SyncableState =
  | (Pick<sim.State, 'name'> &
      Partial<Pick<sim.State, 'phase' | 'cards' | 'dayIndex'>> & {
        clock?: Pick<sim.ClockState, 'tzOffsetMin'>;
        mourning?: boolean;
      })
  | null
  | undefined;

/** 위젯에 보일 이름 한 줄(1.0 계약). 이름이 없으면 기본 이름 */
export function widgetValueOf(state: Pick<sim.State, 'name'> | null | undefined): string {
  return state?.name?.text || t('name.default');
}

/** 마지막으로 쓴 값을 메모리에만 기억해 같은 값은 다시 쓰지 않는다. 실패(false·예외)는 기억하지 않는다 */
export function createWidgetSync(write: (value: string) => boolean) {
  let last: string | null = null;
  return (state: SyncableState, ctx?: WidgetSyncContext): void => {
    const value = ctx ? encodeWidgetPayload(buildWidgetState(state, ctx)) : widgetValueOf(state);
    if (value === last) return;
    try {
      if (write(value)) last = value;
    } catch {
      // 위젯은 부가 기능 — 앱을 죽이지 않는다
    }
  };
}

export const syncWidgetValue = createWidgetSync(writeWidgetValue);
