// 몸 모양 고정(12-02 팀 결정 안건1 양감: '실루엣·크기 고정, 말랑 변형 애니메이션 0' — 섭식 안전, 기획실 11회차 급행 질문 1).
// conceptV3 켜짐: 몸 프레임의 sx·sy(눌림·늘어남·숨 부풂)를 늘 1로 둔다. 반응은 모양을 바꾸지 않는 통로 — 고개(tilt)·번짐(bleed)·빗 흔들림·뜀(자리)·눈.
// 꺼짐(v2 운영): 지금 값 그대로(쓰다듬기 눌림 0.9·인트로 기쁨 눌림 0.85 → 1.08 등).
import { springStep } from './clock';
import { wobble } from './idle';

/** v3면 몸 가로·세로 배율 1(모양 변형 0), v2면 그대로 */
export function lockShape(lock: boolean, sx: number, sy: number): { sx: number; sy: number } {
  'worklet';
  return lock ? { sx: 1, sy: 1 } : { sx, sy };
}

export interface PetResponse {
  /** 몸 배율(곱한다) — v3는 늘 1 */
  sx: number;
  sy: number;
  /** 고개 기울임(라디안, 더한다) */
  tilt: number;
  /** 번짐 배율(곱한다) */
  bleed: number;
  /** 빗 흔들림(도, 더한다) */
  combWobble: number;
}

const REST: PetResponse = { sx: 1, sy: 1, tilt: 0, bleed: 1, combWobble: 0 };

/**
 * 쓰다듬기 반응(pd = 쓰다듬은 뒤 ms, 900ms 동안).
 * v2: 눌림 0.9 · 100ms → 스프링 복원(아트 8절, 모션 줄이기 0.94).
 * v3: 몸 모양 그대로 — 손 쪽으로 고개를 살짝 기울였다 돌아오고(0.05 rad 감쇠 흔들림), 번짐이 한 번 퍼지고(+10%), 빗이 흔들린다.
 *     모션 줄이기면 고개·빗 없이 번짐만.
 */
export function petResponse(pd: number, rm: boolean, lock: boolean): PetResponse {
  'worklet';
  if (pd < 0 || pd >= 900) return REST;
  const pk = pd < 100 ? pd / 100 : 1 - springStep(pd - 100);
  if (!lock) return { sx: 1 + (rm ? 0.03 : 0.05) * pk, sy: 1 - (rm ? 0.06 : 0.1) * pk, tilt: 0, bleed: 1, combWobble: 0 };
  const sway = rm ? 0 : wobble(pd, 2.4, 3.2);
  // combWobble은 v2 몸 호환. char2(k0-tail) 몸에서는 빗이 없어 꼬리가 대신 받는다(petTail.ts · brushMotion homeBrushField)
  return { sx: 1, sy: 1, tilt: 0.05 * sway, bleed: 1 + 0.1 * pk, combWobble: rm ? 0 : 6 * sway };
}
