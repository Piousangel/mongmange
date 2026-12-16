// V43 이레 그림 배치(roadmap V43, d-decision Q1 #4, c2-revise/tools/compose2.html ireShader 규칙): 그 주 일곱 사물을 한 땅 위 한 장면에.
// 순수 함수 시험 — 결정성, 주마다 다른 땅·해, 겹침·안전 여백, 애도 빛, 빈 사물, 금지 소재.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

const { ireSketchLayout, IRE_SAFE, IRE_OVERLAP_CAP, IRE_SKETCH_H, ireBoxOf, ireBoxesOverlap } = v3;
type Sketch = v3.IreSketch;

const mulberry = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** 속성 시험용 일곱 날: 사물 id 또는 null(애도 날), 길이 0~7 */
function randomDays(seed: number): (string | null)[] {
  const r = mulberry(seed * 7919 + 13);
  const n = Math.floor(r() * 8);
  return Array.from({ length: n }, () => (r() < 0.2 ? null : v3.OBJECT_IDS[Math.floor(r() * v3.OBJECT_IDS.length)]!));
}

function boxesOf(sk: Sketch) {
  return [...sk.items.map((i) => ({ k: i.id, b: ireBoxOf(i) })), ...(sk.grief ? [{ k: 'grief', b: ireBoxOf(sk.grief) }] : []), { k: 'sun', b: ireBoxOf(sk.sun) }];
}

function expectSound(sk: Sketch, ctx: string) {
  const bs = boxesOf(sk);
  for (const { k, b } of bs) {
    expect(b.x0, `${ctx} ${k} 왼쪽`).toBeGreaterThanOrEqual(IRE_SAFE.x0 - 1e-9);
    expect(b.x1, `${ctx} ${k} 오른쪽`).toBeLessThanOrEqual(IRE_SAFE.x1 + 1e-9);
    expect(b.y0, `${ctx} ${k} 위(제목 자리)`).toBeGreaterThanOrEqual(IRE_SAFE.y0 - 1e-9);
    expect(b.y1, `${ctx} ${k} 아래(이름 자리)`).toBeLessThanOrEqual(IRE_SAFE.y1 + 1e-9);
  }
  for (let i = 0; i < bs.length; i++) {
    for (let j = i + 1; j < bs.length; j++) {
      expect(ireBoxesOverlap(bs[i]!.b, bs[j]!.b), `${ctx} ${bs[i]!.k}×${bs[j]!.k} 겹침`).toBeLessThanOrEqual(IRE_OVERLAP_CAP + 1e-9);
    }
  }
}

const SEVEN = ['umbrella', 'teacup', 'crescent', 'sprout', 'bell', 'star', 'quilt'];

describe('ireSketchLayout — 결정성·주마다 다름', () => {
  it('같은 입력이면 같은 출력', () => {
    expect(ireSketchLayout(2, SEVEN)).toEqual(ireSketchLayout(2, SEVEN));
    expect(ireSketchLayout(3, SEVEN, { seed: 9 })).toEqual(ireSketchLayout(3, SEVEN, { seed: 9 }));
  });
  it('땅 모양·높이·해(하늘) 자리가 주마다 다르다(1~4주 서로)', () => {
    const sks = [1, 2, 3, 4].map((w) => ireSketchLayout(w, SEVEN));
    for (let i = 0; i < 4; i++) {
      for (let j = i + 1; j < 4; j++) {
        expect(sks[i]!.ground.base, `높이 ${i + 1}×${j + 1}`).not.toBeCloseTo(sks[j]!.ground.base, 3);
        expect(sks[i]!.ground.points, `모양 ${i + 1}×${j + 1}`).not.toEqual(sks[j]!.ground.points);
        expect(sks[i]!.sun.x, `해 ${i + 1}×${j + 1}`).not.toBeCloseTo(sks[j]!.sun.x, 3);
      }
    }
  });
  it('땅 모양은 사물 입력과 무관하다(주 + 시드만 본다)', () => {
    expect(ireSketchLayout(2, SEVEN).ground).toEqual(ireSketchLayout(2, ['broom']).ground);
    expect(ireSketchLayout(2, SEVEN).sun).toEqual(ireSketchLayout(2, []).sun);
  });
  it('같은 주여도 시드가 다르면 땅이 달라진다', () => {
    expect(ireSketchLayout(2, SEVEN, { seed: 1 }).ground.points).not.toEqual(ireSketchLayout(2, SEVEN, { seed: 2 }).ground.points);
  });
  it('땅선은 안전 여백 안에 있다', () => {
    for (let w = 1; w <= 8; w++) for (const p of ireSketchLayout(w, SEVEN).ground.points) {
      expect(p[0]).toBeGreaterThanOrEqual(0);
      expect(p[0]).toBeLessThanOrEqual(1);
      expect(p[1]).toBeGreaterThan(IRE_SAFE.y0 + 0.5);
      expect(p[1]).toBeLessThan(IRE_SAFE.y1);
    }
  });
});

describe('ireSketchLayout — 겹침·여백', () => {
  it('일곱 사물이 모두 놓이고 여백·겹침 상한 안', () => {
    for (let w = 1; w <= 4; w++) {
      const sk = ireSketchLayout(w, SEVEN);
      expect(sk.items.map((i) => i.id).sort()).toEqual([...SEVEN].sort());
      expectSound(sk, `주${w}`);
    }
  });
  it('날 번호(slot)는 입력 순서를 따른다', () => {
    const sk = ireSketchLayout(1, SEVEN);
    for (const it of sk.items) expect(SEVEN[it.slot]).toBe(it.id);
  });
  it('하늘 사물(초승달·별 …)은 땅 위가 아니라 해 반대편 하늘에 둔다', () => {
    const sk = ireSketchLayout(1, ['crescent', 'star', 'umbrella']);
    const sky = sk.items.filter((i) => i.layer === 'sky');
    expect(sky.map((i) => i.id).sort()).toEqual(['crescent', 'star']);
    for (const s of sky) expect(Math.abs(s.x - sk.sun.x)).toBeGreaterThan(0.2);
  });
  it('시드 100 × 4주 속성 시험: 임의 사물·애도·길이 0~7', () => {
    for (let seed = 0; seed < 100; seed++) {
      const days = randomDays(seed);
      for (let w = 1; w <= 4; w++) {
        const sk = ireSketchLayout(w, days, { seed });
        expectSound(sk, `시드${seed} 주${w}`);
        expect(sk.items.length).toBeLessThanOrEqual(days.filter((d) => d !== null).length);
        expect(ireSketchLayout(w, days, { seed })).toEqual(sk);
      }
    }
  });
  it('모든 사물 id 하나씩도(일곱 칸 전부 같은 id 포함) 깨지지 않는다', () => {
    for (const id of v3.OBJECT_IDS) {
      for (const days of [[id], Array(7).fill(id)]) expectSound(ireSketchLayout(2, days), id);
    }
  });
  it('사물이 전부 하늘 사물이어도 일곱이 한 장면에 들어간다', () => {
    expectSound(ireSketchLayout(3, ['crescent', 'star', 'feather', 'raincloud', 'snowflake', 'paper-crane', 'kite']), '하늘만');
  });
  it('캔버스 비율을 내보낸다', () => {
    expect(ireSketchLayout(1, SEVEN).height).toBe(IRE_SKETCH_H);
  });
});

describe('ireSketchLayout — 주홍 해', () => {
  it('해는 늘 한 점, 주홍 토큰, 사물 수와 무관', () => {
    for (const days of [SEVEN, [], ['umbrella'], [null, null]]) {
      const sk = ireSketchLayout(1, days);
      expect(sk.sun.tone).toBe('accent');
      expect(sk.sun.r).toBeGreaterThan(0.05);
    }
  });
});

describe('ireSketchLayout — 애도 빛', () => {
  it('애도 날(null)이 있으면 사적 그림에 빛 한 점, 사물은 아니다', () => {
    const sk = ireSketchLayout(1, ['umbrella', null, 'teacup', 'sprout', 'bell', 'star', 'quilt']);
    expect(sk.grief).not.toBeNull();
    expect(sk.items.map((i) => i.id)).not.toContain(null);
    expect(sk.items.length).toBe(6);
    expect(sk.grief!.slot).toBe(1);
    expectSound(sk, '애도');
  });
  it('애도 날이 여럿이어도 빛은 한 점', () => {
    const sk = ireSketchLayout(2, [null, 'umbrella', null, null, 'teacup', null, 'bell']);
    expect(sk.grief).not.toBeNull();
    expect(sk.items.length).toBe(3);
    expectSound(sk, '애도 여럿');
  });
  it('애도 날이 없으면 빛 0', () => {
    expect(ireSketchLayout(1, SEVEN).grief).toBeNull();
    expect(ireSketchLayout(1, []).grief).toBeNull();
  });
  it('애도 빛은 해(주홍)와 다른 토큰이다', () => {
    const sk = ireSketchLayout(1, [null]);
    expect(sk.grief!.tone).toBe('grief');
    expect(sk.grief!.tone).not.toBe(sk.sun.tone);
  });
  it('shared: true 이면 애도 빛이 빠진다(남에게 가는 그림 G4)', () => {
    expect(ireSketchLayout(1, [null, 'umbrella'], { shared: true }).grief).toBeNull();
  });
});

describe('ireSketchLayout — 사물이 7개 미만(쉰 밤·마지막 주)', () => {
  it('빈 입력도 해·땅은 그린다', () => {
    const sk = ireSketchLayout(1, []);
    expect(sk.items).toEqual([]);
    expect(sk.grief).toBeNull();
    expect(sk.ground.points.length).toBeGreaterThan(3);
    expectSound(sk, '빈');
  });
  it('1~6개', () => {
    for (let n = 1; n < 7; n++) {
      const sk = ireSketchLayout(4, SEVEN.slice(0, n));
      expect(sk.items.length).toBe(n);
      expectSound(sk, `n=${n}`);
    }
  });
  it('이상한 주(0·소수·음수)도 깨지지 않는다', () => {
    for (const w of [0, -3, 2.7, 99, Number.NaN]) expectSound(ireSketchLayout(w, SEVEN), `주${w}`);
  });
});

describe('ireSketchLayout — 금지 소재 0', () => {
  const BANNED_WORDS = [...v3.FORBIDDEN_OBJECT_WORDS, 'lamp', 'wick', 'fire', 'torch'];
  it('금지 id·등·불꽃·심지 id는 배치에 오지 않는다', () => {
    const bad = [...v3.FORBIDDEN_OBJECT_IDS, 'lamp-door', 'lamp', 'paper-lamp', 'wick', 'candle-flame'];
    const sk = ireSketchLayout(1, bad.slice(0, 7));
    expect(sk.items).toEqual([]);
    for (let i = 0; i < bad.length; i += 7) expect(ireSketchLayout(1, bad.slice(i, i + 7)).items).toEqual([]);
  });
  it('금지 id가 섞여도 나머지는 놓인다', () => {
    const sk = ireSketchLayout(1, ['umbrella', 'lantern', 'teacup', 'lamp-door', 'bell']);
    expect(sk.items.map((i) => i.id).sort()).toEqual(['bell', 'teacup', 'umbrella']);
  });
  it('48종 어느 것도 금지 낱말을 담은 채 놓이지 않는다', () => {
    for (const id of v3.OBJECT_IDS) {
      const sk = ireSketchLayout(1, [id]);
      if (sk.items.length === 1) expect(BANNED_WORDS.some((w) => id.includes(w)), id).toBe(false);
    }
    for (let seed = 0; seed < 100; seed++) for (const it of ireSketchLayout(1 + (seed % 4), randomDays(seed), { seed }).items) {
      expect(BANNED_WORDS.some((w) => it.id.includes(w)), it.id).toBe(false);
      expect(v3.FORBIDDEN_OBJECT_IDS).not.toContain(it.id);
    }
  });
  it('불꽃·심지 형상을 만드는 출력 칸이 없다(해는 원, 애도 빛은 번짐 한 점)', () => {
    const sk = ireSketchLayout(1, [null, 'umbrella']);
    expect(Object.keys(sk.sun).sort()).toEqual(['r', 'tone', 'x', 'y']);
    expect(Object.keys(sk.grief!).sort()).toEqual(['r', 'slot', 'tone', 'x', 'y']);
  });
});

// ── 세이브에서 그 주 일곱을 뽑는 도우미 ──
const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
function morning(s: v3.V3State, d: number, text: string | null): v3.V3State {
  const base = kst(11, 25 + d, 20);
  const ev: v3.V3Event[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
  if (text !== null) ev.push({ type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(d + 1) });
  ev.push({ type: 'putToSleep', at: base + 2 * H }, { type: 'appBackground', at: base + 2 * H + 60_000 }, { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST });
  ev.push({ type: 'developCard', at: base + 12 * H + 5000 });
  return ev.reduce((st, e) => v3.reduceV3(st, e).state, s);
}

describe('ireWeekObjects — 세이브에서 그 주 사물', () => {
  const TEXTS: (string | null)[] = ['비', '행복해', '밥', '할머니', null, '고마워', '비'];
  const s = TEXTS.reduce((st, t, d) => morning(st, d, t), v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP }));
  it('카드 사물(애도 날 = null)을 밤 순서로 일곱', () => {
    const days = v3.ireWeekObjects(s, 1);
    expect(days.length).toBe(7);
    expect(days[3]).toBeNull();
    const scenes = v3.cardScenes(s);
    days.forEach((id, i) => expect(id).toBe(scenes.get(i + 1)?.object ?? null));
    expectSound(ireSketchLayout(1, days), '세이브');
  });
  it('아직 오지 않은 주는 빈 배열', () => {
    expect(v3.ireWeekObjects(s, 2)).toEqual([]);
  });
});
