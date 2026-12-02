// Q1 확정 '몸 크기·모양은 바뀌지 않음'(섭식 안전) — preflag 리뷰 L4 확인 → 고침: conceptV3에서는 몸 핵 크기가 획(말) 수와 무관하게 고정.
// v2(꺼짐)는 coreScale(n) 그대로(시스템 4.1 정본).
import { describe, expect, it } from 'vitest';
import { V3_CORE_SCALE, bodyScaleOf, coreScale, ireFrameAt, ireFrameCount, ireLoopSourceOf, sim } from '../src/index';
import { KST, kst } from './sim-helpers';

describe('v3 몸 크기 고정', () => {
  it('bodyScaleOf: v3 = 늘 V3_CORE_SCALE(첫날 크기 1), v2 = coreScale(n)', () => {
    expect(V3_CORE_SCALE).toBe(coreScale(0));
    for (const n of [0, 1, 7, 14, 28, 40]) {
      expect(bodyScaleOf(n, true)).toBe(V3_CORE_SCALE);
      expect(bodyScaleOf(n, false)).toBe(coreScale(n));
    }
    expect(coreScale(28)).toBeGreaterThan(1.4); // v2는 자란다(바뀌지 않음)
  });
  it('이레 영상 프레임: fixedScale을 주면 획이 붙는 동안에도 핵 크기 그대로, 안 주면 옛 보간', () => {
    let s = sim.createInitial(kst(11, 20, 9), KST, 3);
    s = { ...s, strokes: Array.from({ length: 7 }, (_, i) => ({ ...({} as sim.Stroke), id: `s${i}`, day: i, raw: [], attach: { u: 0.5, v: 0.5, rot: 0 } }) as unknown as sim.Stroke) };
    const src = ireLoopSourceOf(s);
    const n = ireFrameCount('webLoop');
    const free = new Set<number>();
    for (let i = 0; i < n; i += 7) {
      expect(ireFrameAt(src, 'webLoop', i, { fixedScale: V3_CORE_SCALE }).scale).toBe(V3_CORE_SCALE);
      free.add(Math.round(ireFrameAt(src, 'webLoop', i).scale * 1000));
    }
    expect(free.size).toBeGreaterThan(1);
  });
});
