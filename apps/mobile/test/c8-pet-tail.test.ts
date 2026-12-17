// C8 3번 줄(기획실 31-M): 쓰다듬기 → 꼬리 T2 sway ×1.6 · 1.4초 감쇠 · 최대 14°. 래스터 꼬리 회전에만 더한다(core·쉬는 각 불변).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { tailPoseAt } from '@mong/core';
import { CUE, NO_CUE } from '../src/render/answer';
import { BUSY_RUN_MS } from '../src/render/busyTurn';
import { RASTER_TAIL_MAX_DEG, homeBrushField, rasterTailState } from '../src/render/brushMotion';
import { PET_TAIL_MAX_DEG, PET_TAIL_MS, petTailSwing } from '../src/render/petTail';

const src = (p: string) => readFileSync(join(__dirname, '..', 'src', p), 'utf8');
const BUSY = { ...NO_CUE, kind: CUE.busyTail, at: 1000 };

describe('petTailSwing 곡선', () => {
  it('상한 14° · 1400ms 뒤와 범위 밖은 0', () => {
    expect(PET_TAIL_MAX_DEG).toBe(14);
    expect(PET_TAIL_MS).toBe(1400);
    let peak = 0;
    for (let pd = 0; pd < 1400; pd += 5) {
      const s = petTailSwing(pd);
      peak = Math.max(peak, Math.abs(s.angle));
      expect(Math.abs(s.angle)).toBeLessThanOrEqual(14 + 1e-9);
      expect(s.env).toBeGreaterThanOrEqual(0);
      expect(s.env).toBeLessThanOrEqual(1);
    }
    expect(peak).toBeGreaterThan(8);
    for (const pd of [1400, 1401, 5000, -1, -1e9]) expect(petTailSwing(pd)).toEqual({ env: 0, angle: 0 });
  });
  it('가장자리 env 0(쉬는 흔들림과 끊김 없음) · 가운데는 뚜렷', () => {
    expect(petTailSwing(0).env).toBe(0);
    expect(petTailSwing(1399.99).env).toBeLessThan(1e-3);
    expect(petTailSwing(200).env).toBeGreaterThan(0.5);
  });
  it('감쇠: 뒤 절반의 진폭이 앞 절반보다 작다', () => {
    const amp = (a: number, b: number) => {
      let m = 0;
      for (let pd = a; pd < b; pd += 4) m = Math.max(m, Math.abs(petTailSwing(pd).angle));
      return m;
    };
    expect(amp(700, 1400)).toBeLessThan(amp(0, 700));
  });
});

describe('homeBrushField 쓰다듬기 꼬리', () => {
  const T = 5000;
  const PET = T - 300;
  const f = (over: Partial<{ night: number; rm: boolean; mourn: boolean; petAt: number; c: typeof NO_CUE }> = {}) =>
    homeBrushField(true, T, -1e9, -1e9, over.c ?? NO_CUE, over.night ?? 0, over.rm ?? false, over.mourn ?? false, 'petAt' in over ? over.petAt! : PET);
  it('쓰다듬은 직후엔 tailExtra가 생기고 합친 sway가 14° 안', () => {
    const r = f();
    expect(r.tailExtra).not.toBeUndefined();
    expect(Math.abs(r.tailExtra!)).toBeGreaterThan(0.5);
    const rest = r.tail!.sway * Math.sin(2 * Math.PI * r.tail!.phase);
    expect(Math.abs(rest + r.tailExtra!)).toBeLessThanOrEqual(14 + 1e-9);
  });
  it('rm · mourn · night>0 · 범위 밖 · 쓴 적 없음은 0(필드 없음)', () => {
    expect(f({ rm: true }).tailExtra).toBeUndefined();
    expect(f({ mourn: true }).tailExtra).toBeUndefined();
    expect(f({ night: 0.2 }).tailExtra).toBeUndefined();
    expect(f({ petAt: T - 1400 }).tailExtra).toBeUndefined();
    expect(f({ petAt: T + 10 }).tailExtra).toBeUndefined();
    expect(f({ petAt: -1e9 }).tailExtra).toBeUndefined();
    expect(homeBrushField(true, T, -1e9, -1e9, NO_CUE, 0, false, false).tailExtra).toBeUndefined();
    expect(homeBrushField(false, T, -1e9, -1e9, NO_CUE, 0, false, false, PET)).toEqual({});
  });
  it('busyTail 훑기 중에는 훑기가 이긴다(떨림 0)', () => {
    const c = { ...BUSY, at: T - 500 };
    expect(500).toBeLessThan(BUSY_RUN_MS);
    expect(f({ c }).tailExtra).toBeUndefined();
    // 훑기가 끝난 뒤(dt > BUSY_RUN_MS)엔 떨림 가능
    expect(f({ c: { ...BUSY, at: T - BUSY_RUN_MS - 10 } }).tailExtra).not.toBeUndefined();
  });
  it('쓰다듬지 않은 프레임의 tail은 core tailPoseAt 그대로(쉬는 자세 각도 불변)', () => {
    for (const t of [0, 700, 1900, 5000, 12345]) {
      expect(homeBrushField(true, t, -1e9, -1e9, NO_CUE, 0, false, false).tail).toEqual(tailPoseAt(t, -1, 0, 'normal', false));
      expect(homeBrushField(true, t, -1e9, -1e9, NO_CUE, 0, false, false, t - 400).tail).toEqual(tailPoseAt(t, -1, 0, 'normal', false));
    }
  });
});

describe('rasterTailState extra', () => {
  const rest = tailPoseAt(600, -1, 0, 'normal', false);
  it('extra 없으면 기존 값과 같다', () => {
    for (const t of [0, 300, 600, 1500]) {
      const p = tailPoseAt(t, -1, 0, 'normal', false);
      expect(rasterTailState(p, false, false, 0)).toEqual(rasterTailState(p, false, false));
    }
  });
  it('14°까지 실제로 돌고 ±26° 안, small·mourn은 0', () => {
    const p = { ...rest, sway: 0, phase: 0 };
    expect(rasterTailState(p, false, false, 14).a2).toBeCloseTo(14, 6);
    expect(rasterTailState(p, false, false, -14).a2).toBeCloseTo(-14, 6);
    const hi = rasterTailState({ ...rest, sway: 7, phase: 0.25 }, false, false, 14).a2;
    expect(Math.abs(hi)).toBeLessThanOrEqual(RASTER_TAIL_MAX_DEG);
    expect(rasterTailState(p, false, true, 14).a2).toBe(0);
    expect(rasterTailState(p, true, false, 14).a2).toBe(0);
    for (const t of [1, 2, 3]) expect(Math.abs(rasterTailState({ ...rest, lift: 1, sway: 7, phase: 0.25 }, false, false, 14 * t).a2)).toBeLessThanOrEqual(RASTER_TAIL_MAX_DEG);
  });
});

describe('정적 배선', () => {
  it('GameHome이 쓰다듬은 시각을 homeBrushField에 넘기고 tailExtra는 프레임으로 간다', () => {
    const g = src('screens/GameHome.tsx');
    expect(g).toMatch(/homeBrushField\([^)]*petAt\.value\)/);
    const m = src('render/Mongmangi.tsx');
    expect(m).toMatch(/rasterTailState\(f\.tail, mournOn, f\.wpx \* f\.s < 64, f\.tailExtra/);
  });
  it('core 소스는 건드리지 않는다(앱에서만 더함)', () => {
    expect(src('render/petTail.ts')).not.toMatch(/from '@mong\/core'/);
  });
});
