// V6a 마음 벡터 heart[8] → 빗 자세(정지 기울기) · 먹 기미(고임 먹의 엷은 색 기운) · 버릇(이미 있는 몸짓 하나).
// 근거: heart-grain-48 5-2 · rollout V6a · 03-design-7-9 28밤 표(첫 이레 7 = 빗, 둘째 이레 14 = 버릇, 셋째 이레 21 = 먹 기미).
// 12-02 결정: 몸 윤곽·크기는 날마다 불변 → 빗 기울기 ±LEAN_MAX_DEG, 먹 기미는 OKLab 거리 TINT_MAX_C 이하. 애도 날은 기미·버릇 끔.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';

const { FAMILIES, heartLookOf, heartAtIre, HEART_LOOK_NEUTRAL, LEAN_MAX_DEG, TINT_MAX_C, TINT_BASE, HABIT_FROM_IRE, TINT_FROM_IRE } = v3;
type H = Record<v3.FamilyId, number>;
const heart = (o: Partial<H>): H => ({ ...(Object.fromEntries(FAMILIES.map((f) => [f, 0])) as H), ...o });

function oklab(hex: string): [number, number, number] {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((u) => (u <= 0.04045 ? u / 12.92 : ((u + 0.055) / 1.055) ** 2.4));
  const [r, g, b] = c as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
const dist = (a: string, b: string) => Math.hypot(...(oklab(a).map((x, i) => x - oklab(b)[i]!) as [number, number, number]));

describe('heartLookOf — 마음 벡터 → 보이는 값', () => {
  it('결정적: 같은 입력 = 같은 출력', () => {
    const h = heart({ bright: 5, low: 2, kin: 1 });
    expect(heartLookOf(h, { ire: 3 })).toEqual(heartLookOf({ ...h }, { ire: 3 }));
  });

  it('말이 없으면(또는 첫 이레 전) 기본 자세 · 기미 없음 · 버릇 없음', () => {
    expect(heartLookOf(heart({}), { ire: 4 })).toEqual(HEART_LOOK_NEUTRAL);
    expect(heartLookOf(heart({ bright: 7 }), { ire: 0 })).toEqual(HEART_LOOK_NEUTRAL);
  });

  it('빗 기울기: 들뜸은 위로(+) · 가라앉음은 아래로(−), 모두 ±LEAN_MAX_DEG 안', () => {
    const up = heartLookOf(heart({ bright: 14 }), { ire: 2 }).lean;
    const down = heartLookOf(heart({ low: 14 }), { ire: 2 }).lean;
    expect(up).toBeGreaterThan(0);
    expect(down).toBeLessThan(0);
    for (const f of FAMILIES) for (const n of [1, 3, 7, 28, 500]) expect(Math.abs(heartLookOf(heart({ [f]: n }), { ire: 4 }).lean)).toBeLessThanOrEqual(LEAN_MAX_DEG);
    expect(LEAN_MAX_DEG).toBeLessThanOrEqual(5);
  });

  it('같은 비율이면 많이 쌓일수록 기울기가 커지지만 상한에서 멈춘다(감쇠 없음 — 단조)', () => {
    const a = Math.abs(heartLookOf(heart({ bright: 1 }), { ire: 1 }).lean);
    const b = Math.abs(heartLookOf(heart({ bright: 7 }), { ire: 1 }).lean);
    expect(b).toBeGreaterThanOrEqual(a);
  });

  it('버릇: 둘째 이레부터, 가장 많이 쌓인 가족의 몸짓(동수는 가족 순서)', () => {
    expect(heartLookOf(heart({ kin: 4, low: 2 }), { ire: HABIT_FROM_IRE - 1 }).habit).toBeNull();
    expect(heartLookOf(heart({ kin: 4, low: 2 }), { ire: HABIT_FROM_IRE }).habit).toBe('kin');
    expect(heartLookOf(heart({ days: 3, bright: 3 }), { ire: 4 }).habit).toBe('bright');
    // PM 리뷰 12-10: 가라앉음은 버릇으로 되풀이하지 않는다(heart-grain M4 '슬픔이 깊어졌다' 읽힘) — 다음 가족, 없으면 없음
    expect(heartLookOf(heart({ low: 6, kin: 2 }), { ire: 4 }).habit).toBe('kin');
    expect(heartLookOf(heart({ low: 6 }), { ire: 4 }).habit).toBeNull();
  });

  it('먹 기미: 셋째 이레부터, 정해진 먹(TINT_BASE)에서 OKLab 거리 TINT_MAX_C 이하, 명도는 그대로', () => {
    expect(heartLookOf(heart({ nature: 9 }), { ire: TINT_FROM_IRE - 1 }).tint).toBeNull();
    for (const f of FAMILIES) {
      const t = heartLookOf(heart({ [f]: 20 }), { ire: 4 }).tint;
      expect(t).toMatch(/^#[0-9A-F]{6}$/);
      expect(dist(t!, TINT_BASE)).toBeLessThanOrEqual(TINT_MAX_C + 0.002);
      expect(Math.abs(oklab(t!)[0] - oklab(TINT_BASE)[0])).toBeLessThan(0.01);
    }
    // 가족마다 기운이 서로 다르다(같은 아이에 다른 말 → 다른 몸)
    const set = new Set(FAMILIES.map((f) => heartLookOf(heart({ [f]: 20 }), { ire: 4 }).tint));
    expect(set.size).toBe(FAMILIES.length);
  });

  it('애도 날: 기미·버릇 끔(기울기는 그대로 정지 자세)', () => {
    const h = heart({ bright: 9, kin: 4 });
    const g = heartLookOf(h, { ire: 4, mourn: true });
    expect(g.tint).toBeNull();
    expect(g.habit).toBeNull();
    expect(g.lean).toBe(heartLookOf(h, { ire: 4 }).lean);
  });

  it('숫자 노출 0: 결과 값에 문자열 라벨(접근성·문구용)이 없다', () => {
    const r = heartLookOf(heart({ bright: 3 }), { ire: 4 });
    expect(Object.keys(r).sort()).toEqual(['habit', 'lean', 'tint']);
  });
});

describe('heartAtIre — 이레 스냅숏 시점의 마음 벡터', () => {
  const w = (night: number, sense: string): v3.Word => ({ night, sense, intensity: 2, lexVer: 'x', source: 'keyboard', strokeId: `s${night}` });
  it('마지막 이레 경계(밤 수) 이하의 말만 센다 — 중간 날 말은 다음 이레에', () => {
    const words = [w(1, 'bright.in.pride'), w(7, 'bright.out.glee'), w(8, 'low.in.weary')];
    expect(heartAtIre(words, 0)).toEqual(heart({}));
    expect(heartAtIre(words, 1)).toEqual(heart({ bright: 2 }));
    expect(heartAtIre(words, 2)).toEqual(heart({ bright: 2, low: 1 }));
  });
});

describe('heartLookOfState — 세이브에서', () => {
  it('새 세이브(말 0)는 기본 자세, 말을 쌓아도 첫 이레 전에는 기본 자세', () => {
    const s = v3.createV3(1_700_000_000_000, 9 * 3_600_000, 7);
    expect(v3.heartLookOfState(s)).toEqual(HEART_LOOK_NEUTRAL);
    const s2 = { ...s, v3: { ...s.v3, words: [{ night: 1, sense: 'bright.in.pride', intensity: 2 as const, lexVer: 'x', source: 'keyboard' as const, strokeId: 'a' }] } };
    expect(v3.heartLookOfState(s2)).toEqual(HEART_LOOK_NEUTRAL);
    const s3 = { ...s2, v3: { ...s2.v3, life: { ...s2.v3.life, slept: 7 } } };
    expect(v3.heartLookOfState(s3).lean).toBeGreaterThan(0);
  });
});
