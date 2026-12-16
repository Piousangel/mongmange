// V43 이레 그림 그리기 수치(순수): core 칸 → 화면 px, 서툰 붓 대신 겹, 땅 면 바닥. Skia 없이 본다.
import { v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { BRUSH_PASSES, groundWashBottom, itemRect } from '../src/render/ireSketch/paint';

describe('itemRect', () => {
  const sk = v3.ireSketchLayout(1, ['umbrella', 'crescent', 'teacup']);
  it('땅 사물은 발이 base에 닿고 칸 안에 비율대로 든다', () => {
    const it = sk.items.find((i) => i.id === 'umbrella')!;
    const r = itemRect(it, 0.5, 400);
    expect(r.y + r.height).toBeCloseTo(it.base! * 400, 6);
    expect(r.width / r.height).toBeCloseTo(0.5, 6);
    expect(Math.max(r.width, r.height)).toBeCloseTo(it.size * 400, 6);
    expect(r.x + r.width / 2).toBeCloseTo(it.x * 400, 6);
  });
  it('하늘 사물은 칸 가운데에', () => {
    const it = sk.items.find((i) => i.id === 'crescent')!;
    const r = itemRect(it, 2, 400);
    expect(r.y + r.height / 2).toBeCloseTo(it.y * 400, 6);
    expect(r.width).toBeCloseTo(it.size * 400, 6);
  });
  it('가로세로비가 이상하면 정사각으로 본다', () => {
    const it = sk.items[0]!;
    for (const a of [0, -1, Number.NaN, Infinity]) {
      const r = itemRect(it, a, 100);
      expect(Number.isFinite(r.width) && Number.isFinite(r.height)).toBe(true);
    }
  });
});

describe('붓 겹·땅 면', () => {
  it('또렷한 겹 하나(알파 1)와 옅은 둘', () => {
    expect(BRUSH_PASSES.filter((b) => b.alpha === 1)).toHaveLength(1);
    expect(BRUSH_PASSES).toHaveLength(3);
  });
  it('땅 면은 이름 자리(안전 여백 아래)를 침범하지 않는다', () => {
    for (let w = 1; w <= 8; w++) for (const [, y] of v3.ireSketchLayout(w, []).ground.points) expect(groundWashBottom(y, v3.IRE_SAFE.y1)).toBeLessThanOrEqual(v3.IRE_SAFE.y1);
  });
});
