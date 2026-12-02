// 12-02 팀 결정: 카드 몽망이 크기·자리·먹(피드 결정 + 애도 날 꿈 카드 예외).
// 꿈 카드 18~20%, 공유 카드 14~18%. 애도 날 꿈 카드만 15%(값 하나), 가로 22~28% 자리로 비킴·볕 쪽(안쪽)을 향함, 몸·빗 #35312D, 무광.
import { describe, expect, it } from 'vitest';
import { CARD_MONG, cardMongSpec, griefLean } from '../src/index';

describe('카드 몽망이 크기', () => {
  it('꿈 카드 18~20%, 공유 카드 14~18%(평소)', () => {
    const d = cardMongSpec('dream', { grief: false });
    expect(d.size).toBeGreaterThanOrEqual(0.18);
    expect(d.size).toBeLessThanOrEqual(0.2);
    const s = cardMongSpec('share', { grief: false });
    expect(s.size).toBeGreaterThanOrEqual(0.14);
    expect(s.size).toBeLessThanOrEqual(0.18);
    expect(d.diffuse).toBe(1);
    expect(d.ink).toBeNull();
  });
  it('애도 날 꿈 카드: 15% 한 값, 가로 22~28% 자리, 볕 쪽(안쪽)을 향함, #35312D, 무광', () => {
    const g = cardMongSpec('dream', { grief: true });
    expect(g.size).toBe(0.15);
    expect(CARD_MONG.grief.size).toBe(0.15);
    const x = g.x!;
    expect(x).toBeGreaterThanOrEqual(0.22);
    expect(x).toBeLessThanOrEqual(0.28);
    // 가장자리에 붙이지 않는다: 몸 절반 폭보다 안쪽
    expect(x - g.size / 2).toBeGreaterThan(0.05);
    expect(g.facing).toBe(1); // 왼쪽 자리 → 안쪽(오른쪽) 볕을 본다
    expect(g.ink).toBe('#35312D');
    expect(g.diffuse).toBe(0);
    expect(g.sunFollows).toBe(true);
  });
  it('15 미만 금지·더 엷게 가지 않음(토큰 고정)', () => {
    expect(CARD_MONG.grief.size).toBeGreaterThanOrEqual(0.15);
    expect(CARD_MONG.grief.size).toBeLessThanOrEqual(0.16);
  });
  it('G4: 공유 카드는 애도 여부와 무관하게 같은 값(15% 분기가 공유물로 새지 않음)', () => {
    expect(cardMongSpec('share', { grief: true })).toEqual(cardMongSpec('share', { grief: false }));
  });
  it('애도 판정이 애매하면 애도 쪽으로 기울인다', () => {
    expect(griefLean('yes')).toBe(true);
    expect(griefLean('unsure')).toBe(true);
    expect(griefLean('no')).toBe(false);
  });
});
