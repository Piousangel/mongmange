// V29 밥 알림 앱 쪽 배선: 백그라운드로 갈 때 하나 예약, 열 때 전부 취소. 저장 0(세이브는 읽기만).
// 위기 대조·사전·말결은 가져오지 않는다 — 입력은 v3.mealNudgeInput(hasWord·nudgeOptIn)과 시각 설정뿐.
import { sim, v3 } from '@mong/core';
import { cancelMealNudge, permission, scheduleMealNudge } from './notify';
import { getSnapshot, getV3, now } from './store';
import { mealNudgeAt } from './mealNudge';

/** 앱이 뒤로 갈 때: 오늘 밤 자동 잠을 sim으로 투영해 '다음 깸'을 얻는다(깨어 있고 자동 잠이 없으면 null) */
function asleepProjection(state: sim.State): sim.State | null {
  let s = state;
  if (s.phase === 'awake') {
    const tr = sim.nextTransition(s);
    if (!tr || tr.kind !== 'sleep') return null;
    s = sim.tick(s, tr.at + 1).state;
  }
  return s.phase === 'asleep' ? s : null;
}

/** 늘 하나만: 먼저 남은 밥 알림을 지우고(scheduleMealNudge 안), 켜져 있고 권한이 있을 때만 새로 건다 */
export async function syncMealNudgeOnBackground(): Promise<void> {
  const { state, meta } = getSnapshot();
  const full = getV3();
  const s = state && full ? asleepProjection(state) : null;
  if (!state || !full || !s) {
    await cancelMealNudge();
    return;
  }
  const input = v3.mealNudgeInput(full);
  const granted = input.nudgeOptIn ? (await permission()) === 'granted' : false;
  // 계산은 sim 시계(개발 메뉴 오프셋 포함)로 하고, 거는 시각만 실제 시계로 되돌린다
  const simAt = mealNudgeAt({
    ...input,
    osPermission: granted,
    firstWakeAt: sim.wakeableAt(s),
    bedtimeLocalMin: s.bedtimeLocalMin,
    morningLocalMin: s.morningLocalMin,
    tzOffsetMin: s.clock.tzOffsetMin,
    now: now(),
  });
  if (simAt === null) await cancelMealNudge();
  else await scheduleMealNudge(simAt - meta.devOffsetMs);
}

/** 앱을 열 때: 예약된 것과 알림 센터에 남은 것을 모두 치운다(꿈 알림은 그대로) */
export function cancelMealNudgeOnOpen(): Promise<void> {
  return cancelMealNudge();
}
