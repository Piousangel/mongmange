// V45 접어 두기(grief-design G3·G5, 접어 둔 날은 공유물에서 빠진다 G4). 모든 날 카드에 늘 같은 자리의 기능이다(애도 전용 아님).
// 상태 = v3.folded(밤 → 값, 기기 전용·앞으로 호환: 모르는 키·값 보존, 길이 고정 배열 아님). 쓴 글자·말결·위기 여부와 무관하다.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

type S = v3.V3State;
type E = v3.V3Event;
const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
function play(s: S, events: E[]): { state: S; effects: v3.V3Effect[] } {
  let state = s;
  const effects: v3.V3Effect[] = [];
  for (const e of events) {
    const r = v3.reduceV3(state, e);
    state = r.state;
    effects.push(...r.effects);
  }
  return { state, effects };
}
function morning(s: S, d: number, text: string): { state: S; card: sim.DreamCard } {
  const base = kst(11, 25 + d, 20);
  const ev: E[] = [
    { type: 'appForeground', at: base, tzOffsetMin: KST },
    { type: 'grind', at: base + 60_000, durationMs: 9000 },
    { type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(d + 1) },
    { type: 'putToSleep', at: base + 2 * H },
    { type: 'appBackground', at: base + 2 * H + 60_000 },
    { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST },
    { type: 'developCard', at: base + 12 * H + 5000 },
  ];
  const r = play(s, ev);
  const fx = r.effects.find((e) => e.type === 'cardDeveloped') as Extract<v3.V3Effect, { type: 'cardDeveloped' }> | undefined;
  expect(fx).toBeDefined();
  return { state: r.state, card: fx!.card };
}
const fold = (s: S, night: number, on: boolean, at = kst(12, 1, 9)): S => v3.reduceV3(s, { type: 'fold', at, night, on }).state;
const ser = (s: S) => v3.serializeV3(s, kst(12, 2, 9));

describe('접어 두기 — 상태', () => {
  it('카드가 있는 밤만 접을 수 있고, 다시 펼 수 있다. 없는 밤·잘못된 값은 무시', () => {
    const a = morning(fresh(), 0, '할머니');
    const n = a.card.night;
    expect(v3.foldedNights(a.state).size).toBe(0);
    const f = fold(a.state, n, true);
    expect([...v3.foldedNights(f)]).toEqual([n]);
    expect([...v3.foldedNights(fold(f, n, false))]).toEqual([]);
    expect(fold(a.state, n + 5, true).v3.folded).toBeUndefined();
    expect(fold(a.state, 0, true).v3.folded).toBeUndefined();
    expect(fold(a.state, 1.5, true).v3.folded).toBeUndefined();
  });
  it('모든 날이 같다: 애도 말이든 보통 말이든 같은 모양으로 접힌다(애도 전용 기능 아님)', () => {
    const g = morning(fresh(), 0, '할머니');
    const p = morning(fresh(), 0, '비');
    expect(JSON.stringify(fold(g.state, g.card.night, true).v3.folded)).toBe(JSON.stringify(fold(p.state, p.card.night, true).v3.folded));
  });
  it('접어도 앱 안 보기(차림·카드)는 그대로 — 접기는 공유 제외 표시일 뿐', () => {
    const a = morning(fresh(), 0, '할머니');
    const f = fold(a.state, a.card.night, true);
    expect(f.sim.cards).toEqual(a.state.sim.cards);
    expect([...v3.cardScenes(f)]).toEqual([...v3.cardScenes(a.state)]);
  });
});

describe('접어 두기 — 세이브(앞으로 호환·기기 전용)', () => {
  it('왕복 + 칸이 없는 옛 세이브는 없는 채로(바이트 그대로)', () => {
    const a = morning(fresh(), 0, '비');
    expect(JSON.parse(ser(a.state)).v3.folded).toBeUndefined();
    const f = fold(a.state, a.card.night, true);
    const back = v3.parseV3(ser(f));
    expect(back.v3.folded).toEqual(f.v3.folded);
    expect(ser(v3.parseV3(ser(back)))).toBe(ser(back));
  });
  it('모르는 키·모르는 값은 통과하고 보존된다(길이·개수 고정 아님)', () => {
    const o = JSON.parse(ser(fresh())) as { v3: Record<string, unknown> };
    o.v3.folded = { '3': 1, '99': 7, '12': 0, '40000': 2 };
    const back = v3.parseV3(JSON.stringify(o));
    expect(back.v3.folded).toEqual({ '3': 1, '99': 7, '12': 0, '40000': 2 });
    expect(v3.foldedNights(back).has(99)).toBe(true); // 0이 아니면 접힘(미래 값도 접힘으로 본다)
    expect(v3.foldedNights(back).has(12)).toBe(false);
  });
  it('모양이 틀리면 손상', () => {
    for (const bad of [[1, 0], null, 'x', { a: 1 }, { '0': 1 }, { '-1': 1 }, { '1.5': 1 }, { '3': -1 }, { '3': 0.5 }, { '3': '1' }, { '3': 1000 }]) {
      const o = JSON.parse(ser(fresh())) as { v3: Record<string, unknown> };
      o.v3.folded = bad;
      expect(() => v3.parseV3(JSON.stringify(o)), JSON.stringify(bad)).toThrow(/folded/);
    }
  });
  it('기기 전용: 맡겨 두기 업로드에 없다. 같은 몽망이를 모을 때는 합집합', () => {
    const a = morning(fresh(), 0, '비');
    const f = fold(a.state, a.card.night, true);
    expect(v3.V3_DEVICE_ONLY_FIELDS).toContain('folded');
    expect(JSON.stringify(v3.uploadV3(f))).toBe(JSON.stringify(v3.uploadV3(a.state)));
    expect(Object.keys(v3.uploadV3(f))).not.toContain('folded');
    const m = v3.stackV3(a.state, f);
    expect(v3.foldedNights(m).has(a.card.night)).toBe(true);
  });
});

describe('접어 두기 — 이레 그림 빛 점 제외(G5)', () => {
  const weekRun = (texts: readonly string[]): S => texts.reduce((st, tx, d) => morning(st, d, tx).state, fresh());

  it('애도 날을 접지 않으면 이레 그림에 빛 한 점이 있고, 접어 두면 빛 점도 빠진다(G5)', () => {
    const s = weekRun(['비', '행복해', '밥', '할머니', '고마워', '별', '산책']);
    const before = v3.ireWeekObjects(s, 1);
    expect(before).toHaveLength(7);
    expect(before[3]).toBeNull();
    expect(v3.ireSketchLayout(1, before).grief).not.toBeNull();

    const f = fold(s, 4, true);
    const after = v3.ireWeekObjects(f, 1);
    expect(after).toHaveLength(6);
    expect(after).not.toContain(null);
    const sk = v3.ireSketchLayout(1, after);
    expect(sk.grief).toBeNull();
    expect(sk.items).toHaveLength(6);

    // 다시 펼치면 원래 빛 점이 그대로 돌아온다(결정적, 세이브 칸 추가 0)
    expect(v3.ireWeekObjects(fold(f, 4, false), 1)).toEqual(before);
  });

  it('애도 날이 둘인 주에서 하나만 접으면 빛 한 점이 남고, 둘 다 접으면 빛 0', () => {
    const s = weekRun(['비', '할머니', '밥', '엄마', '고마워', '별', '산책']);
    const one = fold(s, 2, true);
    expect(v3.ireSketchLayout(1, v3.ireWeekObjects(one, 1)).grief).not.toBeNull();
    const both = fold(one, 4, true);
    expect(v3.ireSketchLayout(1, v3.ireWeekObjects(both, 1)).grief).toBeNull();
  });

  it('모든 날 같은 기능(G3): 일반 날을 접어도 이레 그림에서 그날 사물이 빠지고, 카드·차림은 그대로 남는다', () => {
    const s = weekRun(['비', '행복해', '밥', '고마워', '별', '산책', '눈']);
    const before = v3.ireWeekObjects(s, 1);
    const f = fold(s, 1, true);
    const after = v3.ireWeekObjects(f, 1);
    expect(after).toHaveLength(before.length - 1);
    expect(after).toEqual(before.slice(1));
    expect(f.sim.cards).toEqual(s.sim.cards);
    expect([...v3.cardScenes(f)]).toEqual([...v3.cardScenes(s)]);
  });
});
