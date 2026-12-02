// 12-02 팀 결정(안건1 양감): '실루엣·크기 고정, 말랑 변형 애니메이션 0'(섭식 안전 — 기획실 11회차 급행 질문 1).
// conceptV3 켜짐: 몸 sx·sy 변형 0(쓰다듬기 눌림 0.9·인트로 기쁨 눌림 0.85 → 1.08·숨·착지 눌림 모두). 대신 모양 불변 통로(고개·번짐·빗)로 반응.
// 꺼짐(v2 운영): 지금 값 그대로.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('react-native', () => ({ Platform: { OS: 'ios', select: (o: Record<string, unknown>) => o.ios ?? o.default } }));
vi.mock('react-native-reanimated', () => ({ makeMutable: <T,>(value: T) => ({ value }), useFrameCallback: () => undefined }));
const { lockShape, petResponse } = await import('../src/render/shapeLock');

describe('몸 모양 고정(v3)', () => {
  it('lockShape: v3면 sx·sy = 1, v2면 그대로', () => {
    expect(lockShape(true, 0.85, 1.08)).toEqual({ sx: 1, sy: 1 });
    expect(lockShape(false, 0.85, 1.08)).toEqual({ sx: 0.85, sy: 1.08 });
  });
  it('쓰다듬기: v2 = 눌림 0.9(100ms)·옆 1.05 그대로, v3 = 모양 변형 0 + 고개·번짐·빗으로 반응', () => {
    const v2 = petResponse(100, false, false);
    expect(v2.sy).toBeCloseTo(0.9, 9);
    expect(v2.sx).toBeCloseTo(1.05, 9);
    expect(v2.tilt).toBe(0);
    expect(v2.bleed).toBe(1);
    expect(v2.combWobble).toBe(0);
    expect(petResponse(100, true, false).sy).toBeCloseTo(0.94, 9);
    let moved = 0;
    for (let pd = -10; pd < 1000; pd += 10) {
      for (const rm of [false, true]) {
        const r = petResponse(pd, rm, true);
        expect(r.sx).toBe(1);
        expect(r.sy).toBe(1);
        if (Math.abs(r.tilt) > 0.01 || r.bleed > 1.02 || Math.abs(r.combWobble) > 1) moved++;
      }
    }
    expect(moved).toBeGreaterThan(10);
    // 끝나면 제자리
    expect(petResponse(950, false, true)).toEqual({ sx: 1, sy: 1, tilt: 0, bleed: 1, combWobble: 0 });
  });
});

describe('화면 연결(정적 검사 — 앱 시험에 RN 렌더러가 없다)', () => {
  const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');
  it.each([
    ['screens/GameHome.tsx', 'v3On'],
    ['screens/IntroScreen.tsx', 'shapeLock'],
    ['screens/MorningScreen.tsx', 'shapeLock'],
  ])('%s: 몸 프레임의 sx·sy가 lockShape(%s, …)를 지나고, 쓰다듬기는 petResponse', (f, flag) => {
    const s = src(f);
    expect(s).toContain(`...lockShape(${flag}, `);
    expect(s).not.toMatch(/^\s*sx,\s*$/m);
    expect(s).not.toMatch(/^\s*sy,\s*$/m);
    expect(s).not.toMatch(/sy \*= 1 - \(RM \? 0\.06 : 0\.1\)/);
    if (f !== 'screens/MorningScreen.tsx') expect(s).toMatch(/petResponse\(/);
  });
  it('인트로는 v3 여부를 받는다(GameApp이 conceptV3를 넘김)', () => {
    expect(src('game/GameApp.tsx')).toMatch(/<IntroScreen\b[^>]*\bshapeLock=\{isOn\('conceptV3'\)\}/);
  });
});
