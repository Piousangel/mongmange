// V6a 버릇: 마음 벡터 가장 큰 가족의 몸짓을 가끔 한 번 쉬는 때에 보인다(heart-grain 5-2 '버릇', 03-design 둘째 이레 14번째 아침).
// 새 몸짓은 없다 — answer.ts의 가족 대답(CUE[family])을 **마시기 없이**(방울 0) 진폭 0.6으로 재생한다. 몸 크기·모양은 answerPose가 건드리지 않는다(12-02).
// RN·reanimated를 부르지 않는 순수 모듈(앱 시험이 직접 부른다). 애도·밤·뜸 판정은 호출한 쪽(GameHome frame)이 한다.
import type { v3 } from '@mong/core';
import { CUE, DRINK_MS, cueLength, type CueValue } from './answer';

/** 버릇을 보이는 주기(ms). 소수라 다른 주기(숨 3.2초·눈 깜박임)와 겹쳐 규칙적으로 보이지 않는다 */
export const HABIT_PERIOD_MS = 47000;
/** 주기 안에서 시작하는 시각(앱을 연 직후 19초 — 열자마자 하지 않는다) */
export const HABIT_AT_MS = 19000;

/** 쉬는 때(진행 중인 대답이 없고)이고 그 시각이 버릇 창이면 마시기를 건너뛴 가족 대답을 돌려준다. 아니면 null */
export function habitCueAt(habit: v3.FamilyId | null, t: number, running?: CueValue): CueValue | null {
  'worklet';
  if (!habit) return null;
  if (running && running.kind !== CUE.none && t - running.at >= 0 && t - running.at <= cueLength(running.kind)) return null;
  const kind = CUE[habit];
  const ph = ((t % HABIT_PERIOD_MS) + HABIT_PERIOD_MS) % HABIT_PERIOD_MS;
  const len = cueLength(kind) - DRINK_MS;
  if (ph < HABIT_AT_MS || ph > HABIT_AT_MS + len) return null;
  // 마시기 구간을 지난 것으로 시작시킨다(dt = DRINK_MS 부터) — 방울·gy 내림 없음
  return { kind, intensity: 1, net: false, fromX: 0, fromY: 0, at: t - (ph - HABIT_AT_MS) - DRINK_MS };
}

/** 쉬는 빗 기울기(도): 밤으로 갈수록 사라진다(밤 빗은 처짐이 이긴다) */
export function restLean(lean: number, nightK: number): number {
  'worklet';
  return lean * (1 - nightK);
}
