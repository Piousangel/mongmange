// 캐릭터 정본 v2(2026-12-03 오너 최종 확정, docs/design/character/README.md 1절 실측표)를 core 수치로 고정한다.
// A 몸 비율 · B 눈 · C 두 가닥 · D 감 · E 붓 꼬리 · F 고임. 꺼짐(v2 운영)은 옛 값 그대로인지도 본다.
import { describe, expect, it } from 'vitest';
import {
  BASE_SHAPE,
  BASE_TRAITS,
  CHAR2,
  CHAR2_BODY_ASPECTS,
  CHAR2_SHAPE,
  COMB_REST,
  EYE,
  KAKI,
  TAIL,
  TAIL_T3,
  angleOf,
  char2ShapeOf,
  clampTailPose,
  combStrands,
  coreOutline,
  coreRadius1,
  coreScale,
  crownRadius,
  eyeCenters,
  eyeShape,
  eyeSizeK,
  hexRgb,
  isForbidden,
  kakiAnchor,
  kakiShape,
  kakiTone,
  lookOf,
  mongExtentW,
  tailPoseAt,
  tailSpine,
  type TailPose,
} from '../src/index';

const DEG = Math.PI / 180;

function bbox(flat: readonly number[]) {
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < flat.length; i += 2) {
    x0 = Math.min(x0, flat[i]!);
    x1 = Math.max(x1, flat[i]!);
    y0 = Math.min(y0, flat[i + 1]!);
    y1 = Math.max(y1, flat[i + 1]!);
  }
  return { x0, x1, y0, y1, w: x1 - x0, h: y1 - y0 };
}

function spineLen(pts: readonly { x: number; y: number }[]) {
  let L = 0;
  for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i]!.x - pts[i - 1]!.x, pts[i]!.y - pts[i - 1]!.y);
  return L;
}

describe('A 몸 비율(정본 폭:높이 1.56)', () => {
  it('기본형 윤곽 폭:높이 1.56 ±0.02, 폭 1W, 정수리 곡률 ≥ 0.35W', () => {
    const b = bbox(coreOutline(1, 720, CHAR2_SHAPE.core));
    expect(Math.abs(b.w - 1)).toBeLessThan(0.03);
    expect(b.w / b.h).toBeCloseTo(CHAR2.body.aspect, 1);
    expect(Math.abs(b.w / b.h - 1.56)).toBeLessThan(0.02);
    expect(crownRadius(CHAR2_SHAPE.core)).toBeGreaterThanOrEqual(CHAR2.body.crownRadiusMin);
  });

  it('체형 3단은 정본을 가운데로, 모두 정수리 곡률 하한 이상 · 타고남 인덱스(세이브) 그대로', () => {
    expect(CHAR2_BODY_ASPECTS[BASE_TRAITS.body]).toBe(1.56);
    for (let b = 0; b < 3; b++) {
      const sh = char2ShapeOf({ body: b as 0 | 1 | 2, comb: 0, ring: 1 });
      expect(sh.body).toBe(b);
      expect(sh.aspect).toBe(CHAR2_BODY_ASPECTS[b]);
      expect(crownRadius(sh.core)).toBeGreaterThanOrEqual(CHAR2.body.crownRadiusMin);
    }
  });

  it('R8: 몸 크기·모양은 획 수(날)와 무관 — v3 몸은 같은 객체, lookOf 기본형 = 정본', () => {
    const lk = lookOf({ seed: 7, traitVersion: 1 }, null, { traits: false, ink: false, char2: true });
    expect(lk.shape).toBe(CHAR2_SHAPE);
    // 꺼짐 = 지금 몸 그대로(렌더 바이트 동일의 core 쪽 전제)
    expect(lookOf({ seed: 7, traitVersion: 1 }, null, { traits: false, ink: false }).shape).toBe(BASE_SHAPE);
    expect(BASE_SHAPE.char2).toBeUndefined();
  });
});

describe('B 눈(지름 0.11 · 간격 0.38 · 몸 높이의 0.44)', () => {
  it('눈 중심 간격 0.38W, 바닥에서 몸 높이의 0.44', () => {
    const p = CHAR2_SHAPE.core;
    const e = eyeCenters(p, CHAR2_SHAPE.char2);
    expect(e.rx - e.lx).toBeCloseTo(0.38, 6);
    expect((p.h / 2 - e.y) / p.h).toBeCloseTo(0.44, 6);
  });

  it('둥근 점 지름 0.11W(뜬 눈 다각형 × 배율), 기쁨·감은 눈도 같은 배율', () => {
    const k = eyeSizeK(CHAR2_SHAPE.char2);
    const open = eyeShape('open').map((v) => v * k);
    expect(bbox(open).w).toBeCloseTo(0.11, 3);
    expect(bbox(open).h).toBeCloseTo(0.11, 2); // 32점 다각형 근사
    expect(k).toBeCloseTo(0.11 / EYE.diameter, 9);
    expect(eyeSizeK(undefined)).toBe(1);
  });

  it('꺼짐: 옛 간격 0.42 · 0.38 그대로', () => {
    const e = eyeCenters(BASE_SHAPE.core);
    expect(e.rx - e.lx).toBeCloseTo(EYE.spacing, 9);
  });
});

describe('C 두 가닥(오른쪽 · 0.125W · 위 45° 아래 15° · 끝 둥금 · 돌출 0.25W)', () => {
  const st = (n: number) => combStrands(n, 1, COMB_REST, CHAR2_SHAPE);

  it('정확히 두 가닥, 몸 오른쪽 위에서 나온다', () => {
    const s = st(0);
    expect(s).toHaveLength(2);
    for (const g of s) {
      const th = angleOf(g.pts[1]!.x, g.pts[1]!.y);
      expect(th).toBeGreaterThan(30 * DEG); // 1~2시
      expect(th).toBeLessThan(75 * DEG);
    }
    // 위 가닥 뿌리가 아래 가닥보다 위
    expect(s[0]!.pts[1]!.y).toBeLessThan(s[1]!.pts[1]!.y);
  });

  it('굵기 0.125W 고정 · 끝 폭 비 1.0 — 획 수(0 · 7 · 30)로 자라지 않음', () => {
    for (const n of [0, 7, 30]) {
      for (const g of st(n)) {
        const body = g.widths.slice(1);
        for (const w of body) expect(w).toBeCloseTo(CHAR2.comb.thick, 9);
      }
    }
    expect(st(0)).toEqual(st(30));
  });

  it('방향: 위 45° · 아래 15°(±3°, 살짝 휨 포함 뿌리→끝)', () => {
    const s = st(0);
    const dir = (g: (typeof s)[number]) => {
      const a = g.pts[1]!;
      const b = g.pts[g.pts.length - 1]!;
      return Math.atan2(a.y - b.y, b.x - a.x) / DEG;
    };
    expect(Math.abs(dir(s[0]!) - 45)).toBeLessThan(3);
    expect(Math.abs(dir(s[1]!) - 15)).toBeLessThan(3);
  });

  it('돌출: 표면 출구에서 둥근 끝 바깥까지 0.25W(±0.01), 두 가닥 같은 길이(기본형)', () => {
    for (const g of st(0)) {
      const e = g.pts[1]!;
      const t = g.pts[g.pts.length - 1]!;
      const reach = Math.hypot(t.x - e.x, t.y - e.y) + g.widths[g.widths.length - 1]! / 2;
      expect(Math.abs(reach - CHAR2.comb.protrude)).toBeLessThan(0.01);
    }
  });

  it('금지 자리 ①이 두 가닥 뿌리를 덮는다(획이 가닥 위에 붙지 않음)', () => {
    for (const th of CHAR2.comb.rootThetas) expect(isForbidden(th * DEG, CHAR2_SHAPE.forbidden)).toBe(true);
  });

  it('꺼짐: 옛 세 가닥 그대로', () => {
    expect(combStrands(0, 1, COMB_REST)).toHaveLength(3);
    expect(combStrands(0, 1, COMB_REST, BASE_SHAPE)).toHaveLength(3);
  });
});

describe('D 감(정수리 가운데 · 0.32W · 크기·자리 고정 · 애도 먹색)', () => {
  it('감 폭 0.32W · 높이 0.2W(꼭지 포함)', () => {
    const k = kakiShape();
    const all = [...k.fruit, ...k.leaves.flat(), ...k.stem];
    const b = bbox(all);
    expect(b.w).toBeCloseTo(KAKI.width, 3);
    expect(b.h).toBeCloseTo(KAKI.height, 2);
    expect(b.y1).toBeCloseTo(0, 6); // 바닥 = 원점
  });

  it('자리: 정수리 꼭대기 가운데(몸 위에 얹힘 — 바닥이 정수리보다 0.012W만 내려앉음)', () => {
    const a = kakiAnchor(1, CHAR2_SHAPE);
    const p = CHAR2_SHAPE.core;
    expect(Math.abs(a.x)).toBeLessThan(0.06); // 정수리 가운데(앞 기울기 보정만큼)
    const crownY = -coreRadius1(0, p);
    expect(a.y - crownY).toBeGreaterThan(0);
    expect(a.y - crownY).toBeLessThan(0.03);
  });

  it('크기는 입력과 무관하게 고정(R8) — 같은 핵 크기면 같은 값, 정수리보다 위가 감', () => {
    expect(kakiAnchor(1, CHAR2_SHAPE)).toEqual(kakiAnchor(1, CHAR2_SHAPE));
    const e = mongExtentW(1, 0, CHAR2_SHAPE);
    const a = kakiAnchor(1, CHAR2_SHAPE);
    expect(e.top).toBeCloseTo(a.y - a.h, 9);
  });

  it('애도 날 = 먹색으로 엷게(주홍 0 — 채도 거의 없음, 알파 < 1), 낮은 주홍, 밤은 낮보다 채도 낮음', () => {
    const chroma = (h: string) => {
      const [r, g, b] = hexRgb(h);
      return Math.max(r, g, b) - Math.min(r, g, b);
    };
    const g = kakiTone('grief');
    expect(chroma(g.fruit)).toBeLessThan(16);
    expect(g.alpha).toBeLessThan(1);
    expect(chroma(kakiTone('day').fruit)).toBeGreaterThan(100);
    expect(chroma(kakiTone('night').fruit)).toBeLessThan(chroma(kakiTone('day').fruit) / 2);
  });
});

describe('E 붓 꼬리(길이 0.5W 고정 · 처진 자세 없음 · T1 · T2 · 애도 T3 정지)', () => {
  const poses: TailPose[] = [];
  for (const lift of [0, 0.3, 0.6, 1]) for (const phase of [0, 0.25, 0.5, 0.75]) for (const hook of [0, 1]) poses.push({ lift, curl: 0, hook, phase, sway: TAIL.swayDeg });

  it('모든 자세에서 스파인 길이 0.5W(±2% — 꺾은선 근사) · 뿌리 굵기 0.1W', () => {
    for (const p of [...poses, TAIL_T3, { lift: 0.5, curl: 0.5, hook: 0, phase: 0.3, sway: 3 }]) {
      const t = tailSpine(1, p, CHAR2_SHAPE);
      expect(Math.abs(spineLen(t.pts) - TAIL.length)).toBeLessThan(TAIL.length * 0.02);
      expect(t.widths[0]).toBeCloseTo(TAIL.rootWidth, 9);
    }
  });

  it('처짐 금지(P1): 감지 않은 자세(curl 0)는 어떤 점도 뿌리보다 아래로 가지 않는다', () => {
    for (const p of poses) {
      const t = tailSpine(1, p, CHAR2_SHAPE);
      for (const q of t.pts) expect(q.y).toBeLessThanOrEqual(t.pts[0]!.y + 1e-9);
    }
  });

  it('lift < 0(처진 자세 값)은 만들 수 없다 — 0으로 잘린다', () => {
    expect(clampTailPose({ lift: -1, curl: 0, hook: 0, phase: 0, sway: 0 }).lift).toBe(0);
    expect(tailSpine(1, { lift: -1, curl: 0, hook: 0, phase: 0, sway: 0 }, CHAR2_SHAPE)).toEqual(tailSpine(1, { lift: 0, curl: 0, hook: 0, phase: 0, sway: 0 }, CHAR2_SHAPE));
  });

  it('T1 세움: 0.4초에 세우고 1.5초 유지, 끝이 하늘로(쉬는 T2보다 끝이 높다)', () => {
    const tip = (p: TailPose) => tailSpine(1, p, CHAR2_SHAPE).pts[TAIL.points - 1]!;
    const t1 = tailPoseAt(0, 900, 0, 'normal', false);
    expect(t1.lift).toBe(1);
    expect(tailPoseAt(0, 400 + 1499, 0, 'normal', false).lift).toBe(1);
    expect(tailPoseAt(0, 200, 0, 'normal', false).lift).toBeLessThan(1);
    const rest = tailPoseAt(0, -1, 0, 'normal', false);
    expect(tip(t1).y).toBeLessThan(tip(rest).y);
    // 세운 끝은 거의 수직(끝 두 점 방향이 수직에서 30° 안)
    const sp = tailSpine(1, t1, CHAR2_SHAPE).pts;
    const a = sp[sp.length - 2]!;
    const b = sp[sp.length - 1]!;
    expect(Math.abs(Math.atan2(b.x - a.x, a.y - b.y)) / DEG).toBeLessThan(30);
    // 2.3초 뒤 T2로 돌아옴
    expect(tailPoseAt(0, 2400, 0, 'normal', false).lift).toBeCloseTo(TAIL.restLift, 9);
  });

  it('T2 천천히 흔듦: 주기 2.4초, 위기 날은 4초 이상 · T1 없음', () => {
    for (const t of [0, 300, 1234]) {
      expect(tailPoseAt(t + 2400, -1, 0, 'normal', false).phase).toBeCloseTo(tailPoseAt(t, -1, 0, 'normal', false).phase, 9);
      expect(tailPoseAt(t, -1, 0, 'normal', false).sway).toBe(TAIL.swayDeg);
    }
    expect(TAIL.crisisPeriodMs).toBeGreaterThanOrEqual(4000);
    expect(tailPoseAt(1200, -1, 0, 'crisis', false).phase).toBeCloseTo(1200 / TAIL.crisisPeriodMs, 9);
    expect(tailPoseAt(0, 500, 0, 'crisis', false).lift).toBeCloseTo(TAIL.restLift, 9);
  });

  it('애도 날: T3 · 움직임 0(시각과 계기에 상관없이 같은 자세)', () => {
    for (const t of [0, 777, 5000]) for (const t1 of [-1, 100, 900]) expect(tailPoseAt(t, t1, 0, 'grief', false)).toBe(TAIL_T3);
  });

  it('모션 줄이기: 흔들림 0 · 위상 고정(자세만)', () => {
    const p = tailPoseAt(1000, -1, 0, 'normal', true);
    expect(p.sway).toBe(0);
    expect(p.phase).toBe(0);
    expect(tailPoseAt(0, 100, 0, 'normal', true).lift).toBe(1);
  });
});

describe('F 얇은 회색 고임(1.15W 고정 · α 0.18)', () => {
  it('고임 폭 1.15W, 알파 = 접지 그림자 0.18, 애도 날 한 단계 엷게', () => {
    expect(CHAR2_SHAPE.ringWidth).toBe(1.15);
    for (let b = 0; b < 3; b++) for (let c = 0; c < 4; c++) expect(char2ShapeOf({ body: b as 0, comb: c as 0, ring: 0 }).ringWidth).toBe(1.15);
    expect(CHAR2.ring.alpha).toBe(0.18);
    expect(CHAR2.ring.alphaGrief).toBeLessThan(CHAR2.ring.alpha);
    expect(BASE_SHAPE.ringWidth).toBe(1.3);
  });

  it('v3 몸 핵 크기 고정과 함께: 획 수가 늘어도 감·가닥·고임 값이 같다', () => {
    void coreScale;
    expect(combStrands(0, 1, COMB_REST, CHAR2_SHAPE)).toEqual(combStrands(28, 1, COMB_REST, CHAR2_SHAPE));
  });
});
