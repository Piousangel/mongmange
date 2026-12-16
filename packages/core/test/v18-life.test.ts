// V18 관문 (c)(d): 28밤 생애 자동 시나리오 + 시드 100 요약값(그림 렌더 없이 — 몸 불변·체형 번호 불변·카드 28장·예외 0).
// 하루 쓰기 → 재우기 → 아침 카드 → 이레(7·14·21·28) → 28번째 아침 → 곁에 남음까지 시간 이동으로 끝까지 간다. 쉰 날(72h 이상)을 끼운다.
// 기존 v3-state의 '1일차 → 28밤'은 쉼 없는 한 줄기·카드 없음 — 여기서는 쉼·카드·저장 갈아 끼우기·시드 100을 더한다.
import { describe, expect, it } from 'vitest';
import { traitsOf, v3 } from '../src/index';
import { kst } from './sim-helpers';
import { PLAIN_WORDS, extraDay, freshLife, rng, runLife, wordOfText, type Morning, type S } from './v18-helpers';

const wordsAt = (i: number) => wordOfText(PLAIN_WORDS[i % PLAIN_WORDS.length]!);
const types = (m: Morning) => m.effects.map((e) => e.type);
const IRE_NIGHTS = [7, 14, 21, 28];

describe('28밤 생애 자동 시나리오(쉰 날 끼움)', () => {
  const RESTS = { 9: 72, 18: 96 }; // 9번째 하루 뒤 72h, 18번째 뒤 96h(72h 넘어 잘리는 경로)
  const run = runLife({ wordAt: wordsAt, rests: RESTS });

  it('아침마다: 말 1 · 밤 세기 1 · 깸 · 카드 한 장 펼침 — 쉰 동안의 밤은 세지 않는다', () => {
    expect(run.mornings).toHaveLength(28);
    for (const m of run.mornings) {
      const n = m.written;
      const ev = m.effects;
      expect(ev.filter((e) => e.type === 'wordAccepted'), `하루 ${n}`).toEqual([expect.objectContaining({ type: 'wordAccepted', night: n })]);
      expect(ev.filter((e) => e.type === 'nightCounted'), `하루 ${n}`).toEqual([{ type: 'nightCounted', night: n }]);
      expect(types(m)).toEqual(expect.arrayContaining(['slept', 'woke', 'cardReady', 'cardDeveloped']));
      expect(m.state.v3.words, `하루 ${n}`).toHaveLength(n);
      expect(m.state.v3.life.slept).toBe(n);
      expect(m.state.sim.cards, `하루 ${n}`).toHaveLength(n); // 쉰 날의 밀린 카드는 한 장으로 펼친다
      expect(v3.nightOf(m.state)).toBe(Math.min(n + 1, 28));
      expect(m.state.sim.strokes).toHaveLength(n);
      expect(m.state.sim.strokes.every((x) => x.raw.length === 0)).toBe(true); // 건네기: 획 점열 0
    }
  });

  it('이레: 7·14·21·28번째 밤에만 ireReached(1→4), 스냅숏 4칸, 완성은 28번째 아침 한 번', () => {
    const ires = run.mornings.flatMap((m) => m.effects.filter((e): e is Extract<v3.V3Effect, { type: 'ireReached' }> => e.type === 'ireReached').map((e) => [m.written, e.ire]));
    expect(ires).toEqual([[7, 1], [14, 2], [21, 3], [28, 4]]); // prettier-ignore
    for (const m of run.mornings) {
      const done = m.written === 28;
      expect(types(m).includes('lifeComplete'), `하루 ${m.written}`).toBe(done);
      expect(v3.isComplete(m.state), `하루 ${m.written}`).toBe(done);
      expect(m.state.v3.life.snapshots.filter(Boolean).map((x) => x!.night)).toEqual(IRE_NIGHTS.filter((n) => n <= m.written));
    }
    expect(run.allEffects.filter((e) => e.type === 'lifeComplete')).toHaveLength(1);
    expect(run.state.v3.life.final).toEqual({ night: 28, at: expect.any(Number) });
  });

  it('쉰 날: 세어진 밤 28 < 지난 잠(재운 효과) — 쉰 밤은 생애를 줄이지도 늘리지도 않는다', () => {
    expect(run.allEffects.filter((e) => e.type === 'nightCounted')).toHaveLength(28);
    expect(run.allEffects.filter((e) => e.type === 'slept').length).toBeGreaterThan(28);
    // 쉼 없는 같은 생애와 말·밤·이레가 같다(달력만 늘어난다)
    const plain = runLife({ wordAt: wordsAt });
    expect(run.state.v3.words.map((w) => [w.night, w.sense])).toEqual(plain.state.v3.words.map((w) => [w.night, w.sense]));
    expect(run.state.v3.life.slept).toBe(plain.state.v3.life.slept);
    expect(run.state.sim.dayIndex).toBeGreaterThan(plain.state.sim.dayIndex);
    expect(run.allEffects.filter((e) => e.type === 'slept')).toHaveLength(run.state.sim.dayIndex);
  });

  it('72h 정확히는 그대로 정산, 그보다 오래 비우면 잘림 표시(jump) — 생애 줄기는 같다', () => {
    const jumps = (rests: Record<number, number>) => runLife({ wordAt: wordsAt, rests, days: 12 }).allEffects.filter((e) => e.type === 'clockSuspect');
    expect(jumps({ 9: 72 })).toHaveLength(0);
    expect(jumps({ 9: 96 }).map((e) => (e as { kind: string }).kind)).toEqual(['jump']);
  });

  it('곁에 남음: 28번째 아침 뒤 말은 멈추고(done), 재우기·밥·간식은 계속, 밤·말·완성 표지는 그대로', () => {
    let s: S = run.state;
    const before = { words: s.v3.words, life: s.v3.life, slept: s.v3.life.slept, heart: v3.heartOf(s) };
    for (let d = 0; d < 4; d++) {
      const day = extraDay(s);
      s = day.state;
      expect(day.effects.map((e) => e.type)).toEqual(expect.arrayContaining(['slept', 'woke']));
      expect(day.effects.some((e) => e.type === 'nightCounted' || e.type === 'ireReached' || e.type === 'lifeComplete')).toBe(false);
      const w = v3.reduceV3(s, { type: 'write', at: s.sim.clock.lastSimAt + 1000, word: wordOfText('행복해'), chars: 3, raw: [] });
      expect(w.effects).toContainEqual({ type: 'writeRejected', reason: 'done' });
      expect(w.state.v3.words).toHaveLength(28);
      const fed = v3.reduceV3(s, { type: 'offer', at: s.sim.clock.lastSimAt + 2000, kind: 'treat', item: 'pattern' });
      expect(fed.effects.some((e) => e.type === 'received')).toBe(true);
      expect(v3.isComplete(s)).toBe(true);
      expect(v3.nightOf(s)).toBe(28);
    }
    expect(s.v3.words).toBe(before.words);
    expect(s.v3.life).toEqual(before.life);
    expect(s.v3.life.slept).toBe(28);
    expect(v3.heartOf(s)).toEqual(before.heart);
    // 곁에 남은 몽망이도 저장·읽기 왕복이 같다
    // (읽을 때 '앱 꺼진 시각'이 채워지는 콜드 스타트 규칙 때문에 한 번 읽은 뒤부터 바이트가 고정된다)
    const at = s.sim.clock.lastSimAt;
    const once = v3.serializeV3(v3.parseV3(v3.serializeV3(s, at)), at);
    expect(v3.serializeV3(v3.parseV3(once), at)).toBe(once);
    expect(v3.parseV3(once).v3).toEqual(s.v3);
  });

  it('28번째 아침 직전·직후에 쉬어도 같은 자리에서 완성하고 그 뒤로 변하지 않는다', () => {
    const before = runLife({ wordAt: wordsAt, rests: { 27: 72 } });
    expect(before.mornings.filter((m) => types(m).includes('lifeComplete')).map((m) => m.written)).toEqual([28]);
    expect(before.state.v3.life.slept).toBe(28);
    const after = runLife({ wordAt: wordsAt, rests: { 28: 100 } });
    expect(v3.isComplete(after.state)).toBe(true);
    expect(after.state.v3.life.final).toEqual(after.mornings[27]!.state.v3.life.final);
    expect(after.state.v3.words).toEqual(after.mornings[27]!.state.v3.words);
    expect(after.allEffects.filter((e) => e.type === 'lifeComplete')).toHaveLength(1);
  });

  it('결정성: 같은 이벤트 열 = 같은 세이브 바이트', () => {
    const again = runLife({ wordAt: wordsAt, rests: RESTS });
    const at = run.state.sim.clock.lastSimAt;
    expect(v3.serializeV3(again.state, at)).toBe(v3.serializeV3(run.state, at));
    expect(JSON.stringify(again.allEffects)).toBe(JSON.stringify(run.allEffects));
  });

  it('앱을 닫을 때마다 저장했다 읽어 이어 가도(닫았다 열기) 끊지 않은 생애와 같은 세이브', () => {
    const reloaded = runLife({ wordAt: wordsAt, rests: RESTS, reload: true });
    const at = run.state.sim.clock.lastSimAt;
    expect(v3.serializeV3(reloaded.state, at)).toBe(v3.serializeV3(run.state, at));
    expect(reloaded.state.v3.life.final).toEqual(run.state.v3.life.final);
  });

  it('올리는 본문(맡겨 두기)도 28밤 내내 검사를 통과한다', () => {
    const checks = runLife({ wordAt: wordsAt, rests: RESTS, onMorning: (m) => { expect(v3.checkUploadBodyV3(v3.uploadBodyV3(m.state, m.state.sim.clock.lastSimAt)), `하루 ${m.written}`).toEqual({ kind: 'ok' }); } });
    expect(checks.state.v3.words).toHaveLength(28);
  });
});

describe('28말 시드 100 — 그림 없이 결정적 요약값', () => {
  const SEEDS = Array.from({ length: 100 }, (_, i) => i);
  interface Summary {
    i: number;
    seed: number;
    body: number;
    comb: number;
    bodyEnd: number;
    combEnd: number;
    seedEnd: number;
    cards: number;
    words: number;
    complete: boolean;
    snapshots: number;
  }
  const summarize = (i: number): Summary => {
    const r0 = rng(i + 1);
    const start = freshLife(i, kst(11, 25, 9));
    const t0 = traitsOf(start.sim.birth.seed, start.sim.birth.traitVersion);
    const startBirth = start.sim.birth;
    const picks = Array.from({ length: 28 }, () => PLAIN_WORDS[Math.floor(r0() * PLAIN_WORDS.length)]!);
    const run = runLife({ start, wordAt: (d) => wordOfText(picks[d]!) });
    const s = run.state;
    // 몸은 타고남에서 평생 고정: birth 전체가 같고 체형·빗 번호가 같다
    expect(s.sim.birth).toEqual(startBirth);
    const t1 = traitsOf(s.sim.birth.seed, s.sim.birth.traitVersion);
    return { i, seed: s.sim.birth.seed, body: t0.body, comb: t0.comb, bodyEnd: t1.body, combEnd: t1.comb, seedEnd: s.sim.birth.seed, cards: s.sim.cards.length, words: s.v3.words.length, complete: v3.isComplete(s), snapshots: s.v3.life.snapshots.filter(Boolean).length };
  };
  let memo: Summary[] | null = null;
  const allSummaries = (): Summary[] => (memo ??= SEEDS.map(summarize));

  it('100명 모두 예외 없이 28밤을 마치고, 몸·체형 번호·씨앗이 처음과 같고, 카드 28장·말 28·이레 4칸', () => {
    const all = allSummaries();
    expect(all).toHaveLength(100);
    for (const x of all) {
      expect(x.body, `시드 ${x.i}`).toBe(x.bodyEnd);
      expect(x.comb, `시드 ${x.i}`).toBe(x.combEnd);
      expect(x.seed, `시드 ${x.i}`).toBe(x.seedEnd);
      expect(x.cards, `시드 ${x.i}`).toBe(28);
      expect(x.words, `시드 ${x.i}`).toBe(28);
      expect(x.complete, `시드 ${x.i}`).toBe(true);
      expect(x.snapshots, `시드 ${x.i}`).toBe(4);
    }
  });

  it('요약값은 결정적이다(같은 시드 = 같은 요약, 다시 돌려도) + 타고남이 시드마다 갈린다', () => {
    const all = allSummaries();
    const digest = (xs: Summary[]) => v3.sha256Hex(JSON.stringify(xs));
    const again = [0, 17, 41, 99].map(summarize);
    expect(digest(again)).toBe(digest([all[0]!, all[17]!, all[41]!, all[99]!]));
    expect(new Set(all.map((x) => x.seed)).size).toBe(100);
    expect(new Set(all.map((x) => x.body))).toEqual(new Set([0, 1, 2]));
    expect(new Set(all.map((x) => x.comb))).toEqual(new Set([0, 1, 2, 3]));
    expect(new Set(all.map((x) => `${x.body}.${x.comb}`)).size).toBeGreaterThanOrEqual(9);
  });

  it('쉰 날(72h)을 끼운 시드 열도 같은 요약(체형 불변·카드 28·완성) — 쉼 자리는 시드로 정한다', () => {
    for (const i of [3, 29, 58, 87]) {
      const r = rng(i + 7);
      const rests: Record<number, number> = { [1 + Math.floor(r() * 26)]: 72 };
      const start = freshLife(i, kst(11, 25, 9));
      const run = runLife({ start, wordAt: (d) => wordOfText(PLAIN_WORDS[(d + i) % PLAIN_WORDS.length]!), rests });
      expect(run.state.sim.birth).toEqual(start.sim.birth);
      expect(run.state.sim.cards).toHaveLength(28);
      expect(v3.isComplete(run.state)).toBe(true);
    }
  });
});

// 그림 렌더(Skia)는 하지 않는다 — 썸네일 판정(V12c)은 따로.
