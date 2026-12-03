// 붓 꼬리 래스터 자세 · 홈 애도(리뷰 3 · 4 · 6): 가중 · 회전 범위(처짐 0), 64pt 아래 움직임 끔, 애도 날 홈 = T3 정지,
// 홈 애도 판정 = 아침 카드와 같은 소스(그날 카드 차림 cardScenes의 grief).
import { describe, expect, it } from 'vitest';
import { TAIL, TAIL_T1, TAIL_T3, type TailPose } from '@mong/core';
import { homeBrushField, homeMarkAlpha, rasterTailState, RASTER_TAIL_MAX_DEG } from '../src/render/brushMotion';
import { CUE, NO_CUE } from '../src/render/answer';
import { homeMournOf } from '../src/game/v3Flow';

const poses: TailPose[] = [];
for (const lift of [0, 0.25, 0.5, 1]) for (const curl of [0, 0.3, 1]) for (const phase of [0, 0.25, 0.5, 0.75]) poses.push({ lift, curl, hook: 0, phase, sway: TAIL.swayDeg });

describe('래스터 꼬리 자세(rasterTailState)', () => {
  it('가중은 0..1 · 합 1, 회전은 ±RASTER_TAIL_MAX_DEG 안(뿌리 축으로 아래로 처지지 않음)', () => {
    for (const p of poses)
      for (const small of [false, true]) {
        const r = rasterTailState(p, false, small);
        const sum = r.w.reduce((a, b) => a + b, 0);
        expect(sum).toBeCloseTo(1, 9);
        for (const w of r.w) {
          expect(w).toBeGreaterThanOrEqual(0);
          expect(w).toBeLessThanOrEqual(1);
        }
        expect(Math.abs(r.a1)).toBeLessThanOrEqual(RASTER_TAIL_MAX_DEG);
        expect(Math.abs(r.a2)).toBeLessThanOrEqual(RASTER_TAIL_MAX_DEG);
      }
    expect(RASTER_TAIL_MAX_DEG).toBeLessThanOrEqual(30);
  });

  it('자세 값 없음 = 정면 붓끝, 애도 = T3만, T1 = 세움 판 · 0°', () => {
    expect(rasterTailState(undefined, false, false).w).toEqual([1, 0, 0, 0]);
    expect(rasterTailState(TAIL_T1, true, false).w).toEqual([0, 0, 0, 1]);
    const t1 = rasterTailState(TAIL_T1, false, false);
    expect(t1.w[1]).toBe(1);
    expect(t1.a1).toBe(0);
    expect(rasterTailState(TAIL_T3, false, false).w[3]).toBe(1);
  });

  it('64pt 아래(small): 흔들림 회전 0 — 위상이 달라도 같은 각', () => {
    const a = rasterTailState({ lift: 0, curl: 0, hook: 0, phase: 0.25, sway: 7 }, false, true);
    const b = rasterTailState({ lift: 0, curl: 0, hook: 0, phase: 0.75, sway: 7 }, false, true);
    expect(a.a2).toBe(b.a2);
  });
});

describe('홈 애도(리뷰 3)', () => {
  it('애도 날 홈 꼬리 = T3 · 움직임 0(시각 · 계기와 무관)', () => {
    for (const t of [0, 1200, 5000]) expect(homeBrushField(true, t, 0, -1e9, NO_CUE, 0, false, true).tail).toBe(TAIL_T3);
    expect(homeBrushField(true, 300, 0, -1e9, NO_CUE, 0, false, false).tail!.lift).toBeGreaterThan(0.5);
  });

  it('홈 애도 판정 = 마지막 꿈 카드의 차림(cardScenes)이 애도', () => {
    const scenes = new Map<number, { grief: boolean }>([[1, { grief: false }], [2, { grief: true }]]);
    expect(homeMournOf([{ night: 1 }, { night: 2 }], scenes)).toBe(true);
    expect(homeMournOf([{ night: 1 }], scenes)).toBe(false);
    expect(homeMournOf([], scenes)).toBe(false);
    expect(homeMournOf([{ night: 3 }], scenes)).toBe(false);
  });
});

describe('홈 M1 반가움 두 획(G)', () => {
  it('꼬리 T1 계기와 짝: 홈 들어옴 뒤 0.6초 보임 · 2초 뒤 0, 애도 날 0, 모션 줄이기 0.6초 정지', () => {
    expect(homeMarkAlpha(true, 600, 0, -1e9, NO_CUE, false, false)).toBe(1);
    expect(homeMarkAlpha(true, 2000, 0, -1e9, NO_CUE, false, false)).toBe(0);
    expect(homeMarkAlpha(true, 600, 0, -1e9, NO_CUE, false, true)).toBe(0);
    expect(homeMarkAlpha(true, 300, 0, -1e9, NO_CUE, true, false)).toBe(1);
    expect(homeMarkAlpha(true, 700, 0, -1e9, NO_CUE, true, false)).toBe(0);
    // 꼬리 없는 몸(v2) = 0
    expect(homeMarkAlpha(false, 600, 0, -1e9, NO_CUE, false, false)).toBe(0);
  });

  it('반가운 반김 계기도 짝이지만 앞선 표시에서 10초 안이면 다시 띄우지 않음', () => {
    const greet = { ...NO_CUE, kind: CUE.greetJoy, at: 4000 };
    expect(homeMarkAlpha(true, 4500, 0, -1e9, greet, false, false)).toBe(0);
    const late = { ...NO_CUE, kind: CUE.greetJoy, at: 12000 };
    expect(homeMarkAlpha(true, 12500, 0, -1e9, late, false, false)).toBe(1);
  });
});
