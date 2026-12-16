// V29 밥 알림 예약 계산(순수 함수). D-27 · care-rituals 2-3.
// 입력은 아래 필드뿐이다(QA-3 R2 ①-a): 쓴 말·말결·위기 판정·사전은 이 모듈에 들어오지 않는다. 판단은 '그 깸에 한 마디가 있었는가' 하나.
// 저장하지 않는다. 예약·발송·건너뜀 기록 0.
import { v3 } from '@mong/core';

/** 알림 id는 고정 문자열(QA-3 R1-a). 날짜·깸 번호·말결을 넣지 않는다 */
export const MEAL_NUDGE_ID = 'meal-nudge';

const MIN = 60_000;
const HOUR = 3_600_000;
/** 깰 수 있는 시각이 지난 날의 최소 간격(sim TIME.minWakeGapMs와 같은 값 — 앱 모듈은 sim을 읽지 않는다) */
const MIN_WAKE_GAP_MS = 12 * HOUR;
/** M4 손 기억(relation.hour 최빈)이 아직 없다 — 대체값: 아침 시각 + 6h */
const FALLBACK_AFTER_MORNING_MIN = 6 * 60;
/** 꿈 알림(깰 수 있는 시각)과 떨어뜨릴 최소 간격 */
const DREAM_GAP_MS = 4 * HOUR;
/** 조용한 시간 = 잠 시각 ~ 아침 시각 + 1h */
const QUIET_AFTER_MORNING_MIN = 60;

export interface MealNudgePlanInput {
  /** 이번 깸에 한 마디(word)가 있는가 — 무엇을 썼든 같다 (v3.mealNudgeInput) */
  hasWord: boolean;
  /** 밥 알림 받기(기본 꺼짐) */
  nudgeOptIn: boolean;
  /** OS 알림 권한 */
  osPermission: boolean;
  /** 앱이 재우는(자는) 이번 밤의 깰 수 있는 시각 = 꿈 알림 시각 = '다음 깸' 기준 */
  firstWakeAt: number;
  bedtimeLocalMin: number;
  morningLocalMin: number;
  tzOffsetMin: number;
  now: number;
}

/** t 이후(초과) 처음 오는 현지 hh:mm (sim/time.ts nextLocalAfter와 같은 식) */
function nextLocalAfter(t: number, localMin: number, tzOffsetMin: number): number {
  const off = tzOffsetMin * MIN;
  const lt = t + off;
  let cand = Math.floor(lt / 86_400_000) * 86_400_000 + localMin * MIN;
  if (cand <= lt) cand += 86_400_000;
  return cand - off;
}

/** 현지 시각이 [startMin, endMin) 안인가(자정 넘김 허용) */
function inLocalWindow(t: number, startMin: number, endMin: number, tzOffsetMin: number): boolean {
  const off = tzOffsetMin * MIN;
  const m = Math.floor((((t + off) / MIN) % 1440 + 1440) % 1440);
  return startMin <= endMin ? m >= startMin && m < endMin : m >= startMin || m < endMin;
}

/**
 * 밥 알림을 울릴 시각(실제 시계, ms). 꺼짐·권한 없음·이미 지난 시각이면 null(= 예약 0).
 * 쓴 깸 → 다음다음 깸, 안 쓴 깸 → 다음 깸. 앱이 닫혀 있으면 깸이 시작되지 않으므로 깸은 '깰 수 있는 시각이 지난 날'로 센다.
 */
export function mealNudgeAt(i: MealNudgePlanInput): number | null {
  const ahead = v3.nudgeWakesAhead({ hasWord: i.hasWord, nudgeOptIn: i.nudgeOptIn });
  if (ahead === null || !i.osPermission) return null;
  let wake = i.firstWakeAt;
  for (let k = 1; k < ahead; k++) wake = Math.max(nextLocalAfter(wake, i.morningLocalMin, i.tzOffsetMin), wake + MIN_WAKE_GAP_MS);
  // 그 깰 수 있는 시각 뒤 첫 익숙한 시각
  const familiar = (i.morningLocalMin + FALLBACK_AFTER_MORNING_MIN) % 1440;
  let at = nextLocalAfter(wake - 1, familiar, i.tzOffsetMin);
  // 같은 날 아침 꿈 알림(첫 깸)과 4h 이상
  if (ahead === 1 && at - i.firstWakeAt < DREAM_GAP_MS) at = i.firstWakeAt + DREAM_GAP_MS;
  // 조용한 시간이면 끝난 뒤로
  const quietEnd = (i.morningLocalMin + QUIET_AFTER_MORNING_MIN) % 1440;
  if (inLocalWindow(at, i.bedtimeLocalMin, quietEnd, i.tzOffsetMin)) at = nextLocalAfter(at, quietEnd, i.tzOffsetMin);
  return at > i.now + 1000 ? at : null;
}

/** 문구 고르기: 입력은 깸 번호·기기 난수뿐(QA-3 R1-b). 지금은 승인 후보 3번(기본) 하나로 고정 — 최종 선택은 V30 */
const BODY_KEYS = ['notif.meal.body'] as const;
export function mealNudgeBodyKey(pick: number): (typeof BODY_KEYS)[number] {
  return BODY_KEYS[Math.abs(Math.trunc(pick)) % BODY_KEYS.length]!;
}
