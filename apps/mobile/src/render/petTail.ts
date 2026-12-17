// C8(기획실 31-M 3번 줄): 쓰다듬기 꼬리 떨림 — 꼬리 T2 sway ×1.6(≤14°), 1.4초 감쇠. char2(k0-tail) 몸은 빗이 없어 petResponse의 combWobble이 안 보이므로 꼬리가 대신 받는다.
// 순수 worklet(core·RN 없음). 쉬는 흔들림과는 env로 섞는다(busyTailSwing과 같은 방식): env 0 = 쉬는 흔들림 그대로, 1 = 이 떨림 각.

/** 떨림 길이(ms) · 최대 각(도) = T2 sway 7° × 1.6 올림(11.2 → 14 상한) */
export const PET_TAIL_MS = 1400;
export const PET_TAIL_MAX_DEG = 14;
/** 떨림 주기(ms) — 쉬는 흔들림(2400)보다 빠르게 파르르 */
const PERIOD_MS = 620;

function smooth01(x: number): number {
  'worklet';
  const t = x < 0 ? 0 : x > 1 ? 1 : x;
  return t * t * (3 - 2 * t);
}

/** pd = 쓰다듬은 뒤 ms. 범위 밖이면 { env: 0, angle: 0 }. angle = 떨림 각(도, 부호 있음, |angle| ≤ 14) */
export function petTailSwing(pd: number): { env: number; angle: number } {
  'worklet';
  if (!(pd >= 0 && pd < PET_TAIL_MS)) return { env: 0, angle: 0 };
  const u = pd / PET_TAIL_MS;
  const env = smooth01(pd / 120) * smooth01((PET_TAIL_MS - pd) / 700);
  const decay = Math.pow(1 - u, 1.5);
  return { env, angle: PET_TAIL_MAX_DEG * decay * Math.sin((2 * Math.PI * pd) / PERIOD_MS) };
}
