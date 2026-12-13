// 아이들 모션(아트 2-3·8절): 숨, 깜빡임, 빗의 지연 반응. 모두 시계의 순수 함수(worklet).

/** 깜빡임 간격 범위(ms) — R9: 고정 간격 없음. 조사 근거(불규칙성 원칙): 사람은 평균 4초 안팎으로 깜빡이되 규칙적이지 않다 */
export const BLINK_MIN_MS = 2000;
export const BLINK_MAX_MS = 6000;

/** 깜빡임 일정: 간격 2~6초 불규칙, 15% 확률로 2연속(결정적 시드 — 프레임마다 난수를 부르지 않고 앱 시작 때 한 번 만든다) */
export function blinkSchedule(seed = 12345, count = 400): number[] {
  const out: number[] = [];
  let r = seed;
  const rnd = () => {
    r = (r * 1103515245 + 12345) % 2147483648;
    return r / 2147483648;
  };
  let t = 2600;
  for (let i = 0; i < count; i++) {
    out.push(t);
    if (rnd() < 0.15) out.push(t + 330);
    t += BLINK_MIN_MS + rnd() * (BLINK_MAX_MS - BLINK_MIN_MS);
  }
  return out;
}
const BLINKS: number[] = blinkSchedule();

/** 한 번 깜빡임 곡선: 닫힘 80ms(ease-in) → 닫힌 채 40ms → 열림 120ms(ease-out). 0 뜸..1 덮임 */
export function blinkShape(dt: number, openMs = 120): number {
  'worklet';
  if (dt < 0) return 0;
  if (dt < 80) {
    const x = dt / 80;
    return x * x;
  }
  if (dt < 120) return 1;
  if (dt < 120 + openMs) {
    const x = (dt - 120) / openMs;
    return 1 - (1 - (1 - x) * (1 - x) * (1 - x));
  }
  return 0;
}

/** 시계 t(ms)에서 깜빡임 양. since = 깜빡임을 허용하기 시작한 시각 */
export function blinkAt(t: number, since = 0): number {
  'worklet';
  let b = 0;
  for (let i = 0; i < BLINKS.length; i++) {
    const bt = BLINKS[i]! + since;
    if (bt > t) break;
    if (t - bt < 300) b = Math.max(b, blinkShape(t - bt));
  }
  return b;
}

/** 숨 주기 흔들림(R9): 한 숨마다 기준 주기의 ±15%. 진폭(몸 ±2%)은 건드리지 않는다 */
export const BREATH_JITTER = 0.15;
/** 흔든 뒤에도 지켜야 하는 절대 하한·상한(ms): 밤 4.4초(0.23Hz)가 가장 빨라도 3.7초 — 낮 3.2초·따뜻 4.8초 기준 */
export const BREATH_MIN_MS = 2700;
export const BREATH_MAX_MS = 5600;

/** 숨 한 번마다의 주기 배율 일정(결정적 시드, 256번 뒤 되감김). 평균이 1에 가깝도록 ±JITTER 균등 */
export function breathCycles(seed = 4417, count = 256): number[] {
  const out: number[] = [];
  let r = seed;
  for (let i = 0; i < count; i++) {
    r = (r * 1103515245 + 12345) % 2147483648;
    out.push(1 - BREATH_JITTER + (r / 2147483648) * 2 * BREATH_JITTER);
  }
  return out;
}
const BREATH_F: number[] = breathCycles();
/** 누적(기준 주기 단위): BREATH_S[i] = 숨 i가 시작하는 시각, 마지막 = 전체 길이 */
const BREATH_S: number[] = (() => {
  const out = [0];
  for (let i = 0; i < BREATH_F.length; i++) out.push(out[i]! + BREATH_F[i]!);
  return out;
})();

/** 기준 주기에 맞춘 흔들림 세기 0..1 — 흔든 뒤 BREATH_MIN_MS·BREATH_MAX_MS를 넘지 않게 줄인다(첫 등장 2800ms는 약 ±3.6%, PM 리뷰 12-13) */
export function breathJitterScale(periodMs: number): number {
  'worklet';
  const down = (1 - BREATH_MIN_MS / periodMs) / BREATH_JITTER;
  const up = (BREATH_MAX_MS / periodMs - 1) / BREATH_JITTER;
  return Math.max(0, Math.min(1, down, up));
}

/** 숨(기준 2.8~4.8초 주기, 숨마다 최대 ±15% 흔들림, 몸 ±2%). 반환 -1..1. 위상은 숨 안에서 0..1로 이어져 끊김이 없다.
 *  흔들림 세기 k는 배율을 1 + k(F−1)로 줄이므로 누적은 i + k(S[i]−i)로 바로 구한다 */
export function breathAt(t: number, periodMs = 3200): number {
  'worklet';
  const k = breathJitterScale(periodMs);
  const n = BREATH_F.length;
  const at = (i: number) => i + k * (BREATH_S[i]! - i);
  const total = at(n);
  let tau = t / periodMs;
  tau = tau - Math.floor(tau / total) * total;
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (at(mid) <= tau) lo = mid;
    else hi = mid - 1;
  }
  const phase = (tau - at(lo)) / (1 + k * (BREATH_F[lo]! - 1));
  return Math.sin(phase * Math.PI * 2);
}

/** 감쇠 진동(빗 튕김·떨림용): 시작 후 dt ms, 주파수 Hz, 감쇠 /s */
export function wobble(dt: number, hz: number, decay: number): number {
  'worklet';
  if (dt < 0) return 0;
  const t = dt / 1000;
  return Math.sin(t * hz * Math.PI * 2) * Math.exp(-t * decay);
}
