// 12-02 팀 결정: 카드 몽망이 크기·자리·먹(피드 결정 + 애도 날 꿈 카드 예외).
// 꿈 카드 18~20%, 공유 카드 14~18%. 애도 날 꿈 카드만 15%(값 하나), 가로 22~28% 자리로 비킴·볕 쪽(안쪽)을 향함, 몸·빗 #35312D, 무광.
import { describe, expect, it } from 'vitest';
import { BASE_LOOK, CARD_MONG, GRIEF_SUN, GRIEF_WASH, buildDreamScene, cardMongScene, cardMongSpec, coreScale, dreamCardLayout, griefLean, griefSunSpots, hexRgb, mongExtentW } from '../src/index';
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

// 12-02 팀 결정 '애도 볕 = 안2 최종'(DECISIONS 같은 날, 원본 grief-sun/final/final.json): 엷은 먹 그늘 4덩이 + 송화 볕 조각 13.
// 단위 = 몸 실제 폭, 원점 = 몸 바닥 가운데, y 아래, x = 향한 쪽. DV-1 시험 고정 5개 + 땅 영역·주황 금지·앱 담채 3변주.
const FINAL_SHADE = [
  [0.35, 0.14, 0.55, 0.2, 0.11],
  [0.95, 0.06, 0.6, 0.13, 0.11],
  [0.8, 0.25, 0.42, 0.1, 0.09],
  [1.25, 0.17, 0.33, 0.12, 0.08],
];
const FINAL_SPOTS = [
  [-0.04, 0.05, 0.07, 0.035, 0.4],
  [0.1, 0, 0.055, 0.026, 0.38],
  [0.19, 0.08, 0.06, 0.031, 0.36],
  [0.688, 0.149, 0.116, 0.062, 0.49],
  [0.827, -0.031, 0.082, 0.039, 0.48],
  [1.33, 0.26, 0.12, 0.07, 0.48],
  [0.96, 0.005, 0.084, 0.041, 0.47],
  [0.318, 0.224, 0.061, 0.034, 0.46],
  [0.322, 0.123, 0.054, 0.028, 0.45],
  [1.188, -0.031, 0.069, 0.033, 0.44],
  [0.967, 0.089, 0.09, 0.046, 0.44],
  [0.6, 0.29, 0.1, 0.058, 0.43],
  [1.47, 0.14, 0.075, 0.04, 0.42],
];
const row = (p: { x: number; y: number; rx: number; ry: number; alpha: number }) => [p.x, p.y, p.rx, p.ry, p.alpha];
const WASHES = [0, 1, 2] as const;

describe('애도 볕 = 안2 최종(12-02 팀 결정 값 그대로)', () => {
  it('그늘 = 배열 4덩이, 엷은 먹 #8E8A82, α 0.08~0.11 — 결정문 숫자와 같다', () => {
    expect(Array.isArray(GRIEF_SUN.shade)).toBe(true);
    expect(GRIEF_SUN.shadeColor).toBe('#8E8A82');
    expect(GRIEF_SUN.shade.map(row)).toEqual(FINAL_SHADE);
    for (const p of GRIEF_SUN.shade) {
      expect(p.alpha).toBeGreaterThanOrEqual(0.08);
      expect(p.alpha).toBeLessThanOrEqual(0.11);
    }
  });
  it('볕 조각 13개, 송화 #EBD27E — 결정문 숫자와 같다(발밑 세 조각 포함)', () => {
    expect(GRIEF_SUN.color).toBe('#EBD27E');
    expect(GRIEF_SUN.spots.map(row)).toEqual(FINAL_SPOTS);
    expect(GRIEF_SUN.core).toBe(false);
  });
  it('기본 변주(0) 렌더 값 = 결정문 값(그늘 먼저, 그 위 볕), 향한 쪽 +', () => {
    const g = cardMongSpec('dream', { grief: true, wash: 0 });
    const all = griefSunSpots(g);
    expect(all.slice(0, 4).map(row)).toEqual(FINAL_SHADE);
    expect(all.slice(0, 4).every((p) => p.color === '#8E8A82')).toBe(true);
    expect(all.slice(4).map(row)).toEqual(FINAL_SPOTS);
    expect(all.slice(4).every((p) => p.color === '#EBD27E')).toBe(true);
  });
});

describe('DV-1 시험 고정 5개(모든 변주)', () => {
  for (const wash of WASHES) {
    const g = cardMongSpec('dream', { grief: true, wash });
    const all = griefSunSpots(g);
    const sun = all.filter((p) => p.color === GRIEF_SUN.color);
    const shade = all.filter((p) => p.color === GRIEF_SUN.shadeColor);
    it(`변주 ${wash}: ① 조각 ≥ 10`, () => expect(sun.length).toBeGreaterThanOrEqual(10));
    it(`변주 ${wash}: ② 세로 퍼짐 ≥ 0.3(조각 가운데 y 최대 − 최소 — 한 띠로 뭉치지 않게)`, () => {
      const ys = sun.map((p) => p.y);
      expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThanOrEqual(0.3);
    });
    it(`변주 ${wash}: ③ 모든 타원(그늘·조각)이 끝까지 땅 영역 x −0.25~1.6 · y −0.08~0.36 안`, () => {
      const G = GRIEF_SUN.ground;
      expect([G.x0, G.x1, G.y0, G.y1]).toEqual([-0.25, 1.6, -0.08, 0.36]);
      for (const p of all) {
        const x = p.x * g.facing; // 향한 쪽 좌표로 되돌려 본다
        expect(x - p.rx).toBeGreaterThanOrEqual(G.x0 - 1e-9);
        expect(x + p.rx).toBeLessThanOrEqual(G.x1 + 1e-9);
        expect(p.y - p.ry).toBeGreaterThanOrEqual(G.y0 - 1e-9);
        expect(p.y + p.ry).toBeLessThanOrEqual(G.y1 + 1e-9);
      }
    });
    it(`변주 ${wash}: ④ 최대 rx ≤ 0.12(조각)`, () => expect(Math.max(...sun.map((p) => p.rx))).toBeLessThanOrEqual(0.12));
    it(`변주 ${wash}: ⑤ 그늘에 초록 기운 0(G ≤ R, G ≤ (R+B)/2 + 2)`, () => {
      expect(shade.length).toBe(4);
      for (const p of shade) {
        const [r, gg, b] = hexRgb(p.color);
        expect(gg).toBeLessThanOrEqual(r);
        expect(gg).toBeLessThanOrEqual((r + b) / 2 + 2);
      }
    });
    it(`변주 ${wash}: 엷다(α ≤ 0.5)·주황 금지(R−G < 40)·흰빛 아님`, () => {
      for (const p of all) expect(p.alpha).toBeLessThanOrEqual(0.5);
      const [r, gg, b] = hexRgb(GRIEF_SUN.color);
      expect(r).toBeGreaterThan(b + 60);
      expect(r - gg).toBeLessThan(40);
      expect(Math.min(r, gg, b)).toBeLessThan(200);
    });
  }
  it('평소 카드에는 볕이 없다', () => {
    expect(griefSunSpots(cardMongSpec('dream', { grief: false }))).toEqual([]);
    expect(griefSunSpots(cardMongSpec('share', { grief: true }))).toEqual([]);
  });
});

describe('앱 담채 3변주(볕 기울기·그늘 자리·송화 농도)', () => {
  it('토큰 3벌, 기본(0) = 결정문 그대로(기울기 0·그늘 그대로·농도 1)', () => {
    expect(GRIEF_WASH).toHaveLength(3);
    expect(GRIEF_WASH[0]).toMatchObject({ tilt: 0, shade: 'base', songhwa: 1 });
    for (const w of GRIEF_WASH) {
      expect(w.songhwa).toBeGreaterThan(0.5);
      expect(w.songhwa).toBeLessThanOrEqual(1);
    }
  });
  it('셋이 서로 다르다: 하나 이상은 그늘 자리가 눈에 띄게 다르다(PL-1 — 그늘 덩이 평균 이동 ≥ 0.3 몸 폭)', () => {
    const shadeOf = (wash: 0 | 1 | 2) => griefSunSpots(cardMongSpec('dream', { grief: true, wash })).filter((p) => p.color === GRIEF_SUN.shadeColor);
    const moved = (wash: 0 | 1 | 2) => {
      const a = shadeOf(0);
      return shadeOf(wash).reduce((m, p, i) => m + Math.hypot(p.x - a[i]!.x, p.y - a[i]!.y), 0) / a.length;
    };
    expect(Math.max(...WASHES.map(moved))).toBeGreaterThanOrEqual(0.3);
    const sig = (wash: 0 | 1 | 2) => JSON.stringify(griefSunSpots(cardMongSpec('dream', { grief: true, wash })));
    expect(new Set(WASHES.map(sig)).size).toBe(3);
  });
  it('변주는 애도 날 꿈 카드에만 — 같은 입력 = 같은 객체, 평소·공유 카드는 변주를 받아도 같은 값(G4)', () => {
    for (const wash of WASHES) {
      const a = cardMongSpec('dream', { grief: true, wash });
      expect(a.wash).toBe(wash);
      expect(cardMongSpec('dream', { grief: true, wash })).toBe(a);
      expect(Object.isFrozen(a)).toBe(true);
      expect(cardMongSpec('dream', { grief: false, wash })).toBe(cardMongSpec('dream', { grief: false }));
      expect(cardMongSpec('share', { grief: true, wash })).toBe(cardMongSpec('share', { grief: false }));
    }
    expect(cardMongSpec('dream', { grief: true })).toBe(cardMongSpec('dream', { grief: true, wash: 0 }));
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
