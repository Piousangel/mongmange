// 먹 획 감정 기호 M1 반가움 두 획(README 4절, 정본 그림 왼쪽 위 실측): 자리 · 크기 · 각, 꼬리 T1과 짝일 때만 · 1.2초 뒤 마름 ·
// 모션 줄이기 = 0.6초 정지 표시 · 애도 · 위기 · 공유 0 · 같은 기호 10초 안 재사용 금지.
import { describe, expect, it } from 'vitest';
import { CHAR2_SHAPE, M1, m1Alpha, m1At, m1Strokes } from '../src/index';

describe('M1 반가움 두 획 — 모양', () => {
  it('정본 실측: 머리 왼쪽 위 두 획, 길이 약 0.14W · 두께 약 0.05W, 몸 밖', () => {
    const s = m1Strokes(CHAR2_SHAPE);
    expect(s).toHaveLength(2);
    const top = -CHAR2_SHAPE.core.h / 2;
    for (const k of s) {
      const len = Math.hypot(k.x1 - k.x0, k.y1 - k.y0) + k.w; // 둥근 끝 포함
      expect(Math.abs(len - 0.14)).toBeLessThan(0.015);
      expect(Math.abs(k.w - 0.05)).toBeLessThan(0.01);
      // 머리 왼쪽 위(몸 가운데보다 왼쪽, 정수리 근처 위)
      expect((k.x0 + k.x1) / 2).toBeLessThan(-0.3);
      expect((k.y0 + k.y1) / 2).toBeLessThan(top + 0.02);
    }
    // 두 획은 나란히(방향 차이 30° 안쪽) — 같은 쪽으로 기움
    const ang = (k: (typeof s)[number]) => Math.atan2(k.y1 - k.y0, k.x1 - k.x0);
    const d = Math.abs(((ang(s[0]!) - ang(s[1]!) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI);
    expect(Math.min(d, Math.PI - d)).toBeLessThan((35 * Math.PI) / 180);
    expect(M1.count).toBe(2);
  });
});

describe('M1 반가움 두 획 — 때', () => {
  it('T1 계기 뒤에만: 0.1초에 나타나 1.2초까지 · 그 뒤 마르며 1.6초에 0, 계기 없으면 0', () => {
    expect(m1Alpha(-1, false, 'normal')).toBe(0);
    expect(m1Alpha(50, false, 'normal')).toBeGreaterThan(0);
    expect(m1Alpha(50, false, 'normal')).toBeLessThan(1);
    expect(m1Alpha(600, false, 'normal')).toBe(1);
    expect(m1Alpha(1200, false, 'normal')).toBe(1);
    expect(m1Alpha(1400, false, 'normal')).toBeGreaterThan(0);
    expect(m1Alpha(1400, false, 'normal')).toBeLessThan(1);
    expect(m1Alpha(1600, false, 'normal')).toBe(0);
    expect(m1Alpha(5000, false, 'normal')).toBe(0);
  });

  it('모션 줄이기: 0.6초 정지 표시(바로 1, 페이드 없이 0)', () => {
    expect(m1Alpha(0, true, 'normal')).toBe(1);
    expect(m1Alpha(599, true, 'normal')).toBe(1);
    expect(m1Alpha(600, true, 'normal')).toBe(0);
  });

  it('애도 · 위기 날 0', () => {
    for (const t of [0, 300, 900]) {
      expect(m1Alpha(t, false, 'grief')).toBe(0);
      expect(m1Alpha(t, false, 'crisis')).toBe(0);
      expect(m1Alpha(t, true, 'grief')).toBe(0);
    }
  });

  it('같은 기호 10초 안 재사용 금지: 계기 중 앞선 표시에서 10초 지난 것만', () => {
    // 0초 표시 → 4초 계기는 버림 → 12초 계기 표시
    expect(m1At([0, 4000, 12000], 5000)).toBe(0);
    expect(m1At([0, 4000, 12000], 12500)).toBe(12000);
    expect(m1At([0, 9999], 10500)).toBe(0);
    expect(m1At([0, 10000], 10500)).toBe(10000);
    // 아직 오지 않은 계기 · 없는 계기는 무시
    expect(m1At([-1e9, 20000], 5000)).toBe(-1);
    expect(m1At([], 5000)).toBe(-1);
  });
});
