// k0-tail(오너 12-17 기본 판): 감 0 · 두 가닥 0 · 귀 둘. core 수치·정적 검사 — 몸 크기·비율은 그대로(R8).
import { describe, expect, it } from 'vitest';
import * as core from '../src/index';
import { BASE_SHAPE, CHAR2_RASTER, CHAR2_SHAPE, COMB_REST, combStrands, mongExtentW } from '../src/index';

const SRC_FILES = import.meta.glob<string>('../src/**/*.ts', { query: '?raw', import: 'default', eager: true });

describe('k0-tail: 감 0', () => {
  it('core가 감 기하·색을 내보내지 않는다', () => {
    for (const k of ['KAKI', 'kakiAnchor', 'kakiShape', 'kakiTone']) expect(Object.keys(core)).not.toContain(k);
    expect(Object.keys(CHAR2_RASTER)).not.toContain('kaki');
  });
  it('정적 검사: core 소스 어디에도 kaki 코드 경로가 없다(꿈 사물 감 persimmon은 다른 것)', () => {
    expect(Object.keys(SRC_FILES).length).toBeGreaterThan(50);
    expect(Object.entries(SRC_FILES).filter(([, t]) => /kaki/i.test(t)).map(([f]) => f)).toEqual([]);
  });
});

describe('k0-tail: 두 가닥 0', () => {
  it('캐릭터 정본 v2 몸은 가닥이 0 — 획 수와 무관', () => {
    expect(combStrands(0, 1, COMB_REST, CHAR2_SHAPE)).toHaveLength(0);
    expect(combStrands(28, 1, COMB_REST, CHAR2_SHAPE)).toHaveLength(0);
  });
  it('꺼짐(v2 운영) 몸은 옛 세 가닥 그대로', () => {
    expect(combStrands(0, 1, COMB_REST)).toHaveLength(3);
    expect(combStrands(0, 1, COMB_REST, BASE_SHAPE)).toHaveLength(3);
  });
});

describe('k0-tail: 귀 둘', () => {
  it('귀가 정수리 위로 솟는다 — 몽망이 맨 위 = 정수리 − 귀 솟음, 획 수와 무관', () => {
    const E = CHAR2_RASTER.ears;
    expect(E.riseW).toBeGreaterThan(0.1);
    expect(E.riseW).toBeLessThan(0.25);
    const top = -CHAR2_SHAPE.core.h / 2 - E.riseW;
    expect(mongExtentW(1, 0, CHAR2_SHAPE).top).toBeCloseTo(top, 3);
    expect(mongExtentW(1, 28, CHAR2_SHAPE).top).toBeCloseTo(top, 3);
  });
  it('layout.json의 귀 값 = core CHAR2_RASTER.ears, 몸 크기·비율은 그대로(R8: 폭:높이 1.4582 · 눈 간격 0.3766)', () => {
    const raw = Object.values(import.meta.glob<string>('../../../apps/mobile/assets/character/layout.json', { query: '?raw', import: 'default', eager: true }))[0]!;
    const lay = JSON.parse(raw);
    expect(lay.ears.riseW).toBeCloseTo(CHAR2_RASTER.ears.riseW, 6);
    expect(lay.body.size).toEqual([...CHAR2_RASTER.body.size]);
    expect(lay.body.bodyW).toBeCloseTo(984.38, 2);
    expect((lay.body.bottom - lay.body.top) / lay.body.bodyW).toBeCloseTo(1 / 1.4582, 3);
    expect(CHAR2_RASTER.aspect).toBe(1.4582);
    expect(CHAR2_RASTER.eyes.spacing).toBe(0.3766);
    expect(lay.kaki).toBeUndefined();
  });
});
