// V6b(A10): 꿈 모티프 고르기에 '그날 말' 가중 + 28밤 뒤 꿈은 쓴 말에서. 12-02 결정: 몸 획 폐기 — 먹 자국(R4)은 정본 미정이라 이 시험 밖.
// 규칙: 자연·사물 말결 → 같은 가족 모티프 가중(R1~R5는 그대로, 가중은 후보 안에서만), 애도·고요·모르는 말은 가중 0, 결정적, 글자는 어디에도 없다.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

type S = v3.V3State;
type E = v3.V3Event;
const DREAM: sim.DreamContext = { enabled: true };
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
const senseOf = (text: string) => v3.storedWordOf(v3.interpretWord(text, 'ko')).sense;

const SCENES = (['A', 'B', 'C'] as const).flatMap((_, i) => [
  { motifId: 'x.rain', composition: i as 0 | 1 | 2 },
  { motifId: 'y.sea', composition: i as 0 | 1 | 2 },
  { motifId: 'z.tea', composition: i as 0 | 1 | 2 },
]);
const fam = (id: string) => id.split('.')[1]!;

describe('chooseScene 그날 말 가중', () => {
  it('want 없음 = 지금과 같은 결과(난수 소비·후보 그대로)', () => {
    for (let k = 0; k < 40; k++) {
      const u = (k + 0.5) / 40;
      expect(sim.chooseScene(SCENES, [], u, fam)).toEqual(sim.chooseScene(SCENES, [], u, fam, undefined));
    }
  });
  it('같은 가족 장면이 더 자주 나온다', () => {
    const count = (want?: string) => {
      let n = 0;
      for (let k = 0; k < 600; k++) if (sim.chooseScene(SCENES, [], (k + 0.5) / 600, fam, want)!.scene.motifId === 'x.rain') n++;
      return n;
    };
    expect(count('rain')).toBeGreaterThan(count() * 1.5);
  });
  it('가중은 규칙을 넘지 못한다: 직전 2장 안 같은 모티프(R2)는 가중해도 나오지 않는다', () => {
    const hist = [{ motifId: 'x.rain', composition: 0 }];
    for (let k = 0; k < 200; k++) expect(sim.chooseScene(SCENES, hist, (k + 0.5) / 200, fam, 'rain')!.scene.motifId).not.toBe('x.rain');
  });
});

describe('daySenseOf — 말 → 가중 말결', () => {
  const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 } });
  function day(s: S, d: number, text: string | null): S {
    const base = kst(11, 25 + d, 20);
    const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST, dream: DREAM }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
    if (text !== null) ev.push({ type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(d + 1) });
    ev.push({ type: 'putToSleep', at: base + 2 * H, dream: DREAM }, { type: 'appBackground', at: base + 2 * H + 60_000 });
    return ev.reduce((st, e) => v3.reduceV3(st, e).state, s);
  }
  it('자연 말(비)은 그 말결을, 애도·고요·모르는 말·말 없음은 null', () => {
    let s = day(fresh(), 0, '비');
    expect(v3.daySenseOf(s, 0)).toBe(senseOf('비'));
    s = day(s, 1, '할머니');
    expect(v3.daySenseOf(s, 1)).toBeNull();
    s = day(s, 2, null);
    expect(v3.daySenseOf(s, 2)).toBeNull();
  });
  it('말결 → 모티프 가족 표는 가족 이름만 낸다(글자 없음)', () => {
    expect(sim.motifFamilyOfSense(senseOf('비'))).toBe('rain');
    expect(sim.motifFamilyOfSense('x.unknown')).toBeNull();
    expect(sim.motifFamilyOfSense('kin.in.family')).toBeNull();
  });
  it('완성 뒤(28밤): 쓴 말에서 결정적으로 고른다 — 같은 날 같은 값, 애도 말결은 고르지 않는다', () => {
    let s = fresh();
    const texts = ['비', '바다', '할머니', '하늘', '눈'];
    texts.forEach((t, d) => (s = day(s, d, t)));
    const done: S = { ...s, v3: { ...s.v3, life: { ...s.v3.life, final: { night: 28, at: kst(12, 30, 9) } } } };
    const got = new Set<string>();
    for (let d = 40; d < 80; d++) {
      const a = v3.daySenseOf(done, d);
      expect(v3.daySenseOf(done, d)).toBe(a);
      expect(a).not.toBeNull();
      expect(sim.motifFamilyOfSense(a!)).not.toBeNull();
      got.add(a!);
    }
    expect(got.size).toBeGreaterThan(1);
    expect(got.has(senseOf('할머니'))).toBe(false);
  });
});

describe('깸에 말이 닿는다 + 옛 동작 불변', () => {
  // 같은 손획·다른 말결(가족 표에 없는 말) — 말결만 다른 대조군. 말 없는 밤과 비교하면 획 유무로 성향이 달라 가중과 섞인다
  const CONTROL = '행복해';
  const run = (seed: number, text: string | null, dream: boolean) => {
    const t0 = kst(11, 25, 9);
    let s = v3.createV3(t0, KST, seed, { birth: { x: 0.1, y: -0.2, ms: t0, installAt: t0, entropy: seed } });
    const ctx = dream ? { dream: DREAM } : {};
    const base = kst(11, 25, 20);
    const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST, ...ctx }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
    if (text !== null) ev.push({ type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(2) });
    ev.push({ type: 'putToSleep', at: base + 2 * H, ...ctx }, { type: 'appBackground', at: base + 2 * H + 60_000 }, { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST, ...ctx });
    for (const e of ev) s = v3.reduceV3(s, e).state;
    return s.sim.pendingCard ?? s.sim.cards[s.sim.cards.length - 1]!;
  };
  it('꿈 콘텐츠 꺼짐이면 말결이 달라도 카드는 같다(빌드 1 그대로)', () => {
    for (let seed = 1; seed <= 12; seed++) expect(run(seed, '비', false)).toEqual(run(seed, CONTROL, false));
  });
  it('꿈 켜짐: 비 말이 있는 밤은 대조 말보다 rain 가족 모티프가 더 자주 나온다', () => {
    let withWord = 0;
    let without = 0;
    for (let seed = 1; seed <= 200; seed++) {
      if (sim.familyOf(run(seed, '비', true).motifId) === 'rain') withWord++;
      if (sim.familyOf(run(seed, CONTROL, true).motifId) === 'rain') without++;
    }
    expect(withWord).toBeGreaterThan(without);
  });
  it('애도 말은 가중 0 — 대조 말 밤과 같은 카드', () => {
    for (let seed = 1; seed <= 20; seed++) expect(run(seed, '할머니', true).motifId).toBe(run(seed, CONTROL, true).motifId);
  });
  it('같은 입력은 같은 카드(결정적)', () => {
    for (let seed = 1; seed <= 10; seed++) expect(run(seed, '비', true)).toEqual(run(seed, '비', true));
  });
});
