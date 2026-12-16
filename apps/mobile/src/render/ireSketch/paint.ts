// V43 이레 그림 그리기 수치(순수 — Skia·RN을 불러오지 않는다). core `v3.ireSketchLayout`이 낸 자리(폭 1 단위)를 화면 px로 옮긴다.
import type { v3 } from '@mong/core';

export interface PxRect { x: number; y: number; width: number; height: number }

/** 사물 래스터(가로세로비 aspect = w/h)를 core 칸(정사각 size) 안에 비율을 지켜 넣는다. 땅 사물은 서는 자리(base)에 발을, 하늘 사물은 칸 가운데에 */
export function itemRect(it: Pick<v3.IreItem, 'x' | 'y' | 'size' | 'base'>, aspect: number, W: number): PxRect {
  const S = it.size * W;
  const a = aspect > 0 && Number.isFinite(aspect) ? aspect : 1;
  const width = a >= 1 ? S : S * a;
  const height = width / a;
  const x = it.x * W - width / 2;
  const y = it.base !== null ? it.base * W - height : it.y * W - height / 2;
  return { x, y, width, height };
}

/** 서툰 붓 원화(V41)가 오기 전의 대신: 같은 래스터를 어긋난 겹으로 세 번(옅은 둘 + 또렷한 하나). 앱이 W 비례로 민다 */
export const BRUSH_PASSES: readonly { dx: number; dy: number; alpha: number }[] = [
  { dx: -0.006, dy: 0.003, alpha: 0.32 },
  { dx: 0.006, dy: -0.003, alpha: 0.32 },
  { dx: 0, dy: 0, alpha: 1 },
];

/** 땅선 아래 엷은 면: 땅선에서 이만큼 내려가되 이름 자리(안전 여백 아래)를 넘지 않는다 */
export const GROUND_WASH_DEPTH = 0.1;

export function groundWashBottom(y: number, safeBottom: number): number {
  return Math.min(y + GROUND_WASH_DEPTH, safeBottom);
}
