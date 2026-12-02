// 아침 건져 올리기(기획실 11회차 급행 질문 2): 문턱(LIFT_PX) 전에 손을 놓으면 한지가 한 프레임에 제자리로 튀었다(`drag.value = 0`).
// → 스프링으로 돌아간다(모션 줄이기면 바로). 문턱을 넘으면 그대로 건져 올림.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { LIFT_PX, SHEET_RETURN, sheetRelease } from '../src/screens/morningLift';

describe('한지 놓기', () => {
  it('문턱을 넘으면 건져 올림, 못 넘으면 스프링 복귀, 모션 줄이기면 바로 제자리', () => {
    expect(sheetRelease(-LIFT_PX - 1, false)).toBe('lift');
    expect(sheetRelease(-LIFT_PX - 1, true)).toBe('lift');
    expect(sheetRelease(-LIFT_PX + 1, false)).toBe('spring');
    expect(sheetRelease(-10, false)).toBe('spring');
    expect(sheetRelease(-60, true)).toBe('snap');
    expect(sheetRelease(0, false)).toBe('snap');
  });
  it('스프링은 넘치지 않게(과감쇠에 가깝게) — 한지가 물 밑으로 튀어 내려가지 않는다', () => {
    const zeta = SHEET_RETURN.damping / (2 * Math.sqrt(SHEET_RETURN.stiffness * (SHEET_RETURN.mass ?? 1)));
    expect(zeta).toBeGreaterThanOrEqual(0.9);
  });
  it('MorningScreen이 놓을 때 sheetRelease를 쓰고 withSpring(0, SHEET_RETURN)으로 되돌린다(한 프레임 대입 0)', () => {
    const src = readFileSync(path.join(__dirname, '../src/screens/MorningScreen.tsx'), 'utf8');
    const fin = src.slice(src.indexOf('onFinalize'), src.indexOf('onFinalize') + 500);
    expect(fin).toMatch(/sheetRelease\(drag\.value, RM\)/);
    expect(fin).toMatch(/withSpring\(0, SHEET_RETURN\)/);
    expect(fin).not.toMatch(/else drag\.value = 0;/);
  });
});
