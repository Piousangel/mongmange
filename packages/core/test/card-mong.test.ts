// 12-02 팀 결정: 카드 몽망이 크기·자리·먹(피드 결정 + 애도 날 꿈 카드 예외).
// 꿈 카드 18~20%, 공유 카드 14~18%. 애도 날 꿈 카드만 15%(값 하나), 가로 22~28% 자리로 비킴·볕 쪽(안쪽)을 향함, 몸·빗 #35312D, 무광.
import { describe, expect, it } from 'vitest';
import { BASE_LOOK, CARD_MONG, GRIEF_SUN, buildDreamScene, cardMongScene, cardMongSpec, coreScale, dreamCardLayout, griefLean, griefSunSpots, hexRgb, mongExtentW } from '../src/index';
import type { sim as Sim } from '../src/index';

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

// ── 카드 렌더 연결(아침 꿈 카드): 크기 = 카드 높이 대비 빗 끝~바닥(d-volume 기준), 애도 날 = 사물 0·볕 한 자리 ──

const baseCard = (motifId: string): Sim.DreamCard => ({ night: 3, motifId, composition: 0, inkTone: 0.5, flow: 0, flowSeed: 7, strokeRef: null, nightsMerged: 1 });

describe('카드 몽망이 자리 → 장면', () => {
  const H = dreamCardLayout('4:5').height;
  it('몸 높이(빗 끝~바닥) = 크기 × 카드 높이 — 꿈 19%·애도 15%(획 0·7)', () => {
    for (const grief of [false, true])
      for (const n of [0, 7]) {
        const spec = cardMongSpec('dream', { grief });
        const m = cardMongScene(spec, '4:5', n, BASE_LOOK.shape);
        const s = coreScale(n);
        const e = mongExtentW(s, n, BASE_LOOK.shape);
        expect(e.bottom - e.top).toBeGreaterThan(0.7 * s); // 빗이 위로 나온 몸(핵 높이 0.8W 안팎)
        expect((m.w * (e.bottom - e.top)) / H).toBeCloseTo(spec.size, 6);
      }
  });
  it('평소 꿈 카드: 자리·사물은 장면 규칙 그대로(plain 아님), 몸만 커짐', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: false }), '4:5', 0, BASE_LOOK.shape);
    expect(m.plain).toBe(false);
    expect(m.x).toBeNull();
    const old = buildDreamScene({ card: baseCard('near-alone.quilt'), strokes: [] });
    const v3s = buildDreamScene({ card: baseCard('near-alone.quilt'), strokes: [], mong: m });
    expect(v3s.motifId).toBe(old.motifId);
    expect(v3s.anchor).toEqual(old.anchor);
    expect(v3s.vessels.length).toBe(old.vessels.length);
    expect(v3s.body.w).toBeCloseTo(m.w, 9);
    expect(v3s.body.w).toBeGreaterThan(old.body.w);
  });
  it('mong 없음 = 지금 장면 그대로(빌드 1·옛 카드 바이트 동일)', () => {
    const a = buildDreamScene({ card: baseCard('center.rain'), strokes: [] });
    const b = buildDreamScene({ card: baseCard('center.rain'), strokes: [], mong: undefined });
    expect(JSON.stringify(b)).toBe(JSON.stringify(a));
  });
  it('애도 날: 사물 0(형상 없는 카드), 몸 중심이 화면 가로 24%, 바닥선은 평소 자리', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: true }), '4:5', 0, BASE_LOOK.shape);
    expect(m.plain).toBe(true);
    for (const motif of ['near-alone.quilt', 'near-with.teacup-two', 'center.rain', 'far-alone.mountain']) {
      const sc = buildDreamScene({ card: baseCard(motif), strokes: [], mong: m });
      expect(sc.motifId).toBe('plain');
      expect(sc.vessels).toEqual([]);
      expect(sc.friend).toBeNull();
      expect(sc.motifInk).toBeUndefined();
      const lay = dreamCardLayout('4:5');
      expect(lay.print.x + sc.anchor.x).toBeCloseTo(0.24, 9);
    }
  });
});

describe('애도 날 볕 한 자리(송화빛 엷은 둥근 번짐, 앱이 그림)', () => {
  const g = cardMongSpec('dream', { grief: true });
  it('볕은 몽망이가 향한 쪽 땅 위에 고인다(떠 있지 않음), 발밑 한 조각', () => {
    const spots = griefSunSpots(g);
    expect(spots.length).toBeGreaterThanOrEqual(2);
    expect(spots.some((p) => Math.abs(p.x) < 0.3)).toBe(true); // 발밑
    for (const p of spots) {
      expect(Math.sign(p.x) === g.facing || Math.abs(p.x) < 0.3).toBe(true);
      expect(p.y).toBeGreaterThanOrEqual(-0.06); // 바닥선 위로 뜨지 않음(W)
      expect(p.y).toBeLessThanOrEqual(0.12);
      expect(p.ry).toBeLessThan(p.rx * 0.4); // 땅에 납작
    }
  });
  it('엷다(α ≤ 0.45)·흰 코어 없음·따뜻한 송화빛(쪽빛·무채 아님)', () => {
    for (const p of griefSunSpots(g)) expect(p.alpha).toBeLessThanOrEqual(0.45);
    const [r, gg, b] = hexRgb(GRIEF_SUN.color);
    expect(r).toBeGreaterThan(b + 60);
    expect(gg).toBeGreaterThan(b + 30);
    expect(Math.min(r, gg, b)).toBeLessThan(200); // 흰색 아님
    expect(GRIEF_SUN.core).toBe(false);
  });
  it('평소 카드에는 볕이 없다', () => {
    expect(griefSunSpots(cardMongSpec('dream', { grief: false }))).toEqual([]);
    expect(griefSunSpots(cardMongSpec('share', { grief: true }))).toEqual([]);
  });
});
