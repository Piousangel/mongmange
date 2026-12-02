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
  it('같은 입력 = 같은 객체(화면 메모 의존값 — 꿈 공책·썸네일이 다시 그리지 않게, 확인 리뷰 낮음 2)', () => {
    for (const kind of ['dream', 'share'] as const)
      for (const grief of [false, true]) {
        const a = cardMongSpec(kind, { grief });
        expect(cardMongSpec(kind, { grief })).toBe(a);
        expect(Object.isFrozen(a)).toBe(true);
      }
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

describe('애도 날 볕 한 자리(나뭇잎 사이로 드는 볕 — 땅에 흩어진 둥근 조각, 앱이 그림)', () => {
  const g = cardMongSpec('dream', { grief: true });
  const sun = () => griefSunSpots(g).filter((p) => p.color === GRIEF_SUN.color);
  it('볕 조각 여러 개(≥ 6)가 발밑에서 향한 쪽으로 땅 위에 흩어진다(떠 있지 않음), 둥글되 원근으로 살짝 납작', () => {
    const spots = sun();
    expect(spots.length).toBeGreaterThanOrEqual(6);
    expect(spots.some((p) => Math.abs(p.x) < 0.3)).toBe(true); // 발밑
    for (const p of spots) {
      expect(Math.sign(p.x)).toBe(g.facing);
      expect(p.y).toBeGreaterThanOrEqual(-0.06);
      expect(p.y).toBeLessThanOrEqual(0.15);
      expect(p.ry / p.rx).toBeGreaterThan(0.4); // 가는 가로줄이 아니라 둥근 조각
      expect(p.ry / p.rx).toBeLessThan(0.75);
      expect(p.rx).toBeLessThanOrEqual(0.26); // 한 점 큰 원(불씨·향불) 금지 — 조각 하나가 장면을 차지하지 않는다
    }
    // 크기·간격이 고르지 않다(일정 격자 금지)
    expect(new Set(spots.map((p) => p.rx)).size).toBeGreaterThanOrEqual(4);
  });
  it('엷다(α ≤ 0.5)·흰 코어 없음·연한 송화 노랑(주황·쪽빛·무채 아님), 아래에 엷은 회록 그늘 한 겹', () => {
    for (const p of griefSunSpots(g)) expect(p.alpha).toBeLessThanOrEqual(0.5);
    const [r, gg, b] = hexRgb(GRIEF_SUN.color);
    expect(r).toBeGreaterThan(b + 60);
    expect(r - gg).toBeLessThan(40); // 노랑(주황이면 R−G가 크다 — 불씨 읽힘)
    expect(Math.min(r, gg, b)).toBeLessThan(200);
    expect(GRIEF_SUN.core).toBe(false);
    const shade = griefSunSpots(g)[0]!;
    expect(shade.color).toBe(GRIEF_SUN.shade.color);
    expect(shade.alpha).toBeLessThanOrEqual(0.2);
    // 조각들이 한 자리로 모인다(가로 띠 ≤ 몸 폭 2배)
    const xs = sun().map((p) => p.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThanOrEqual(2);
  });
  it('평소 카드에는 볕이 없다', () => {
    expect(griefSunSpots(cardMongSpec('dream', { grief: false }))).toEqual([]);
    expect(griefSunSpots(cardMongSpec('share', { grief: true }))).toEqual([]);
  });
});

describe('애도 날 비킴 뒤 고리(리뷰 L3)', () => {
  it('고리 중심은 인화 가운데 — 몸 기준으로 장면째 밀려 인화 가장자리에서 잘리지 않는다(구도 0·1·2)', () => {
    const m = cardMongScene(cardMongSpec('dream', { grief: true }), '4:5', 0, BASE_LOOK.shape);
    const lay = dreamCardLayout('4:5');
    for (const composition of [0, 1, 2] as const) {
      const sc = buildDreamScene({ card: { ...baseCard('far-alone.mountain'), composition }, strokes: [], mong: m });
      expect(lay.print.x + sc.anchor.x + sc.ringC.x).toBeCloseTo(lay.print.x, 9);
      expect(Math.abs(sc.ringC.x)).toBeGreaterThan(0.1); // 몸은 고리 한가운데가 아니다
    }
  });
});
