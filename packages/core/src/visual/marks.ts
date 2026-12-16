// 먹 획 감정 기호(README 4절) — 1.0 RC1은 M1 반가움 두 획만(정본 그림 왼쪽 위, 오너 채택 12-03).
// 몸과 같은 먹 · 끝이 둥근 짧은 획, 말풍선 · 글자 · 문장부호 없음. 꼬리 T1과 짝일 때만, 한 번에 하나, 1.2초 보이고 마르듯 사라짐,
// 모션 줄이기 = 0.6초 정지 표시, 애도 · 위기 날 0, 공유 카드 0(카드는 기호를 받지 않는다), 같은 기호는 10초 안에 다시 띄우지 않음.
// 순수 TS(worklet 호환). 단위 W, 핵 중심 원점, y 아래.
import type { BodyShape } from '../geometry/types';

export const M1 = {
  count: 2,
  /**
   * 정본 그림(512×438, 몸 폭 344px · 몸 가운데 x 262 · 정수리 y 130) 실측: 획마다 가운데(몸 가운데 · 정수리 기준, W) ·
   * 길이(둥근 끝 포함) · 두께 · 방향(도, 화면에서 오른쪽 0° · 아래 +). 두 획 모두 위 왼쪽 → 아래 오른쪽(몸 쪽으로 기움). k0-tail(12-17): 왼쪽 귀를 비키려고 (−0.10W, +0.04W)만 옮겼다(고른 그림 2d-pick의 STROKE_SHIFT −34 · +14px와 같음)
   */
  strokes: [
    { cx: -0.4866, cy: -0.0841, len: 0.1433, w: 0.0509, dirDeg: 62 },
    { cx: -0.5668, cy: -0.0155, len: 0.1405, w: 0.0517, dirDeg: 35 },
  ],
  /** 나타남 · 보임 끝 · 마름 끝(ms) */
  inMs: 100,
  holdMs: 1200,
  dryMs: 400,
  /** 모션 줄이기 정지 표시(ms) */
  rmMs: 600,
  /** 같은 기호 다시 띄우지 않는 틈(ms) */
  gapMs: 10000,
} as const;

export interface MarkStroke {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** 획 두께(둥근 끝 지름) */
  w: number;
}

/** M1 두 획의 끝점(W, 핵 중심 · 크기 1). 정수리 = −h/2 기준이라 체형이 달라도 머리 왼쪽 위에 붙는다 */
export function m1Strokes(shape: BodyShape): MarkStroke[] {
  'worklet';
  const top = -shape.core.h / 2;
  const out: MarkStroke[] = [];
  for (let i = 0; i < M1.strokes.length; i++) {
    const s = M1.strokes[i]!;
    const a = (s.dirDeg * Math.PI) / 180;
    const half = (s.len - s.w) / 2;
    const cx = s.cx;
    const cy = top + s.cy;
    out.push({ x0: cx - Math.cos(a) * half, y0: cy - Math.sin(a) * half, x1: cx + Math.cos(a) * half, y1: cy + Math.sin(a) * half, w: s.w });
  }
  return out;
}

/**
 * M1 농도(0..1). since = 짝이 되는 T1 계기 뒤 ms(음수 = 없음), rm = 모션 줄이기, mood = 애도 · 위기면 0.
 * 보통: 0.1초에 나타나 1.2초까지 보이고 0.4초 동안 마른다. 모션 줄이기: 0.6초 그대로 보였다가 사라짐
 */
export function m1Alpha(since: number, rm: boolean, mood: 'normal' | 'crisis' | 'grief'): number {
  'worklet';
  if (mood !== 'normal' || since < 0) return 0;
  if (rm) return since < M1.rmMs ? 1 : 0;
  if (since < M1.inMs) return since / M1.inMs;
  if (since <= M1.holdMs) return 1;
  const d = (since - M1.holdMs) / M1.dryMs;
  return d >= 1 ? 0 : 1 - d * d;
}

/**
 * 계기 시각들(T1 계기 — 홈 들어옴 · 이름 부르기 · 반가운 반김) 중 지금 보일 M1의 시작 시각. 앞선 표시에서 10초가 지난 계기만 쓴다.
 * 없으면 −1
 */
export function m1At(triggers: readonly number[], t: number): number {
  'worklet';
  const ts: number[] = [];
  for (let i = 0; i < triggers.length; i++) if (triggers[i]! > -1e8 && triggers[i]! <= t) ts.push(triggers[i]!);
  ts.sort((a, b) => a - b);
  let last = -1;
  for (let i = 0; i < ts.length; i++) if (last < 0 || ts[i]! - last >= M1.gapMs) last = ts[i]!;
  return last;
}
