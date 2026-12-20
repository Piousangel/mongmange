// V27 밥·간식 core(D-27, care-rituals v3.2 2·3절): meal{spoons, treats, nudgeOptIn}·공방 pantry·깸 경계 초기화·좋아하는 것 = 씨앗·
// v3 이행(세로 조각 세이브 그대로 이어짐, 멱등)·업로드 허용 목록(walk 제외, 핑 0)·몸 크기 변화 0·금지 표현 0.
import { describe, expect, it } from 'vitest';
import { sim, v3, type KV } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

const CORE = import.meta.glob<string>('../src/**/*.ts', { query: '?raw', import: 'default', eager: true });

type S = v3.V3State;
type E = v3.V3Event;

const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
/** entropy = 첫 탭 보안 난수 — 타고남 씨앗(birth.seed)이 이것으로 갈린다 */
const fresh = (entropy = 0x1234) => v3.createV3(kst(11, 25, 9), KST, 7, { birth: { ...FIRST_TAP, entropy } });

function memKV(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return { data, getString: (k) => data[k], set: (k, v) => void (data[k] = v), remove: (k) => void delete data[k] };
}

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

const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });

/** d일째 하루: 벼루 → (쓰다듬기) → (한 마디) → (밥·간식) → 연적 → 다음 날 아침. offers = 그날 줄 것 */
function day(s: S, d: number, o: { touch?: boolean; write?: boolean; offers?: { kind: 'meal' | 'treat'; item: string }[] } = {}) {
  const base = kst(11, 25 + d, 20);
  const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
  if (o.touch) ev.push({ type: 'tap', at: base + 90_000, target: 'body', holdMs: 100, x: 0, y: 0 });
  if (o.write !== false) ev.push({ type: 'write', at: base + 120_000, word: word(['행복해', '비', '고마워'][d % 3]!), chars: 2, raw: handStroke(d + 1) });
  (o.offers ?? []).forEach((f, i) => ev.push({ type: 'offer', at: base + 180_000 + i * 1000, kind: f.kind, item: f.item } as E));
  ev.push({ type: 'putToSleep', at: base + 2 * H });
  ev.push({ type: 'appBackground', at: base + 2 * H + 60_000 });
  ev.push({ type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST });
  return play(s, ev);
}

function days(s: S, n: number, o: Parameters<typeof day>[2] = {}, from = 0) {
  let st = s;
  const effects: v3.V3Effect[] = [];
  for (let d = from; d < from + n; d++) {
    const r = day(st, d, o);
    st = r.state;
    effects.push(...r.effects);
  }
  return { state: st, effects };
}

const MEAL_EFFECTS = new Set(['received', 'offerRejected', 'pantryOpened']);

describe('밥·간식 받기(D-27 2-2)', () => {
  it('한 숟갈은 먹을 한 칸 이상 갈았을 때, 깸마다 2숟갈 — 두 번째에만 꾸벅(bow), 반응 크기는 같다(R7)', () => {
    const at = kst(11, 25, 10);
    let r = play(fresh(), [{ type: 'offer', at, kind: 'meal', item: 'clear' }]);
    expect(r.effects).toContainEqual({ type: 'offerRejected', reason: 'noInk' });
    r = play(r.state, [
      { type: 'grind', at: at + 1000, durationMs: 800 },
      { type: 'offer', at: at + 2000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: at + 3000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: at + 4000, kind: 'meal', item: 'clear' },
    ]);
    expect(r.effects.filter((e) => e.type === 'received')).toEqual([
      { type: 'received', kind: 'meal', item: 'clear', bow: false, liked: false },
      { type: 'received', kind: 'meal', item: 'clear', bow: true, liked: false },
    ]);
    expect(r.effects).toContainEqual({ type: 'offerRejected', reason: 'cap' });
    expect(v3.inkCells(r.state)).toBe(1); // 밥은 글자 수를 줄이지 않는다
  });
  it('작은 것은 먹 없이도, 깸마다 3. 꾸벅은 없다(간식은 주면 기뻐할 뿐)', () => {
    const at = kst(11, 25, 10);
    const r = play(fresh(), [0, 1, 2, 3].map((i) => ({ type: 'offer', at: at + i * 1000, kind: 'treat', item: 'pattern' }) as E));
    const got = r.effects.filter((e) => e.type === 'received');
    expect(got).toHaveLength(3);
    expect(got.every((e) => e.type === 'received' && !e.bow)).toBe(true);
    expect(r.effects).toContainEqual({ type: 'offerRejected', reason: 'cap' });
  });
  it('자는 동안·열리지 않은 종류·모르는 종류는 받지 않는다', () => {
    const at = kst(11, 25, 10);
    const r = play(fresh(), [
      { type: 'grind', at, durationMs: 800 },
      { type: 'offer', at: at + 1000, kind: 'meal', item: 'pine' },
      { type: 'offer', at: at + 2000, kind: 'treat', item: 'dewdrop' },
      { type: 'offer', at: at + 3000, kind: 'meal', item: 'pattern' } as unknown as E,
      { type: 'putToSleep', at: kst(11, 25, 22) },
      { type: 'offer', at: kst(11, 25, 22) + 1000, kind: 'treat', item: 'pattern' },
    ]);
    expect(r.effects.filter((e) => e.type === 'offerRejected').map((e) => e.type === 'offerRejected' && e.reason)).toEqual(['locked', 'locked', 'locked', 'asleep']);
    expect(r.state.v3.meal).toMatchObject({ spoons: 0, treats: 0 });
  });
});

describe('깸 경계 초기화', () => {
  it('깸이 바뀌면 spoons·treats만 0, nudgeOptIn·pantry는 그대로', () => {
    const at = kst(11, 25, 10);
    let s = play(fresh(), [
      { type: 'mealNudge', at, on: true },
      { type: 'grind', at: at + 500, durationMs: 800 },
      { type: 'offer', at: at + 1000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: at + 2000, kind: 'treat', item: 'pattern' },
    ]).state;
    expect(s.v3.meal).toEqual({ spoons: 1, treats: 1, nudgeOptIn: true });
    const pantry = s.v3.pantry;
    s = day(s, 0).state;
    expect(s.v3.meal).toEqual({ spoons: 0, treats: 0, nudgeOptIn: true });
    expect(s.v3.pantry).toEqual(pantry);
  });
  it('여러 날 비운 뒤 한꺼번에 정산돼도 밀린 밥이 쌓이지 않는다(다음 깸도 2숟갈)', () => {
    const at = kst(11, 25, 10);
    let s = play(fresh(), [
      { type: 'grind', at, durationMs: 800 },
      { type: 'offer', at: at + 1000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: at + 2000, kind: 'meal', item: 'clear' },
      { type: 'appBackground', at: at + 3000 },
      { type: 'appForeground', at: kst(12, 2, 9), tzOffsetMin: KST },
    ]).state;
    expect(s.v3.meal.spoons).toBe(0);
    s = play(s, [
      { type: 'grind', at: kst(12, 2, 10), durationMs: 800 },
      { type: 'offer', at: kst(12, 2, 10) + 1000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: kst(12, 2, 10) + 2000, kind: 'meal', item: 'clear' },
      { type: 'offer', at: kst(12, 2, 10) + 3000, kind: 'meal', item: 'clear' },
    ]).state;
    expect(s.v3.meal.spoons).toBe(2);
  });
});

describe('밥을 안 줘도 나빠지지 않는다 · 몸 크기·비율 변화 0(D-03, QA-3 R7·R8·R9)', () => {
  it('밥·간식을 날마다 다 줘도, 하나도 안 줘도 sim(몸·획·정·꿈·성향) 전체가 같다', () => {
    const all = [
      { kind: 'meal' as const, item: 'clear' },
      { kind: 'meal' as const, item: 'clear' },
      { kind: 'treat' as const, item: 'pattern' },
      { kind: 'treat' as const, item: 'pattern' },
      { kind: 'treat' as const, item: 'pattern' },
    ];
    const fed = days(fresh(), 16, { touch: true, offers: all }).state;
    const none = days(fresh(), 16, { touch: true }).state;
    expect(fed.sim).toEqual(none.sim);
    expect(fed.v3.life).toEqual(none.v3.life);
    expect(fed.v3.words).toEqual(none.v3.words);
    expect(fed.v3.pantry).toEqual(none.v3.pantry);
  });
  it('몸 입력 모듈(geometry·visual·sim·snap)은 v3·meal·pantry를 읽지 않는다(정적 검사, R8 ③)', () => {
    const files = Object.keys(CORE).filter((p) => /^\.\.\/src\/(geometry|visual|sim|snap)\//.test(p));
    expect(files.length).toBeGreaterThan(10);
    const hits = files.filter((p) => {
      const src = CORE[p]!;
      return /from\s+['"][^'"]*\/v3(\/|['"])/.test(src) || /\b(pantry|spoons|treats|nudgeOptIn|liked\w*|boundaryProgress)\b/.test(src);
    });
    expect(hits).toEqual([]);
  });
});

describe('공방 pantry — 열림 = 이레 아침·정(care 3-2), 줄지 않음', () => {
  it('처음엔 맑은 먹·무늬 먹 조각만', () => {
    expect(fresh().v3.pantry).toEqual({ meal: ['clear'], treat: ['pattern'] });
  });
  it('송화 먹 = 10번째 아침(10밤 뒤 깸), 이슬 먹 = 16번째 아침(16밤 뒤 깸, V59 T-3)', () => {
    let r = days(fresh(), 9);
    expect(r.state.v3.life.slept).toBe(9);
    expect(r.state.v3.pantry.meal).toEqual(['clear']);
    r = day(r.state, 9);
    expect(r.state.v3.life.slept).toBe(10);
    expect(r.state.v3.pantry.meal).toEqual(['clear', 'pine']);
    expect(r.effects).toContainEqual({ type: 'pantryOpened', kind: 'meal', item: 'pine' });
    r = days(r.state, 5, {}, 10);
    expect(r.state.v3.life.slept).toBe(15);
    expect(r.state.v3.pantry.meal).toEqual(['clear', 'pine']);
    r = day(r.state, 15);
    expect(r.state.v3.life.slept).toBe(16);
    expect(r.state.v3.pantry.meal).toEqual(['clear', 'pine', 'dew']);
    expect(r.effects).toContainEqual({ type: 'pantryOpened', kind: 'meal', item: 'dew' });
  });
  it('늘인 먹 한 가락 = 정 2 — 그다음 깸 경계에서 열린다. 이슬 한 방울은 정과 무관(V59 T-3: 24번째 아침)', () => {
    let r = day(fresh(), 0, { touch: true });
    expect(r.state.sim.relation.jeongDays).toBe(1);
    expect(r.state.v3.pantry.treat).toEqual(['pattern']);
    r = day(r.state, 1, { touch: true });
    expect(r.state.sim.relation.jeongDays).toBe(2);
    expect(r.state.v3.pantry.treat).toEqual(['pattern', 'ribbon']);
    expect(r.effects).toContainEqual({ type: 'pantryOpened', kind: 'treat', item: 'ribbon' });
    r = days(r.state, 4, { touch: true }, 2);
    expect(r.state.sim.relation.jeongDays).toBeGreaterThanOrEqual(4);
    expect(r.state.v3.pantry.treat).toEqual(['pattern', 'ribbon']);
  });
  it('열린 종류는 바로 줄 수 있다', () => {
    const s = days(fresh(), 2, { touch: true }).state;
    const at = kst(11, 27, 10);
    const r = play(s, [{ type: 'offer', at, kind: 'treat', item: 'ribbon' }]);
    expect(r.effects.some((e) => e.type === 'received' && e.item === 'ribbon')).toBe(true);
  });
  it('쓰지 않고 연적만 · 만지지 않은 날은 열리지 않는다(진행 = 밤·정뿐, 밥과 무관)', () => {
    const r = days(fresh(), 10, { write: false });
    expect(r.state.v3.life.slept).toBe(10);
    expect(r.state.v3.pantry).toEqual({ meal: ['clear', 'pine'], treat: ['pattern'] });
  });
});

describe('좋아하는 것 = 타고남 씨앗만(care 3-3, D-13)', () => {
  it('씨앗 하나 → 여섯 가지 중 하나, 같은 씨앗 = 같은 것', () => {
    const a = v3.likedItemOf(fresh().sim.birth.seed);
    expect(v3.LIKED_ITEMS).toContain(a);
    expect(v3.likedItemOf(fresh().sim.birth.seed)).toBe(a);
  });
  it('씨앗만 본다: 쓴 말결·밥·정이 달라도 같다', () => {
    const s0 = fresh();
    const s1 = days(s0, 9, { touch: true, offers: [{ kind: 'treat', item: 'pattern' }] }).state;
    expect(v3.likedItem(s1)).toBe(v3.likedItem(s0));
    expect(v3.likedItem(s1)).toBe(v3.likedItemOf(s0.sim.birth.seed));
  });
  it('여섯 가지가 고르게 나온다(씨앗 6000개, 각 1/6 ± 20%)', () => {
    const n: Record<string, number> = {};
    for (let i = 0; i < 6000; i++) {
      const k = v3.likedItemOf((Math.imul(i, 2654435761) >>> 0) ^ 0x5bd1e995);
      n[k] = (n[k] ?? 0) + 1;
    }
    expect(Object.keys(n).sort()).toEqual([...v3.LIKED_ITEMS].sort());
    for (const v of Object.values(n)) expect(Math.abs(v - 1000)).toBeLessThan(200);
  });
  it('첫 이레 아침 전에는 모두 같게 기뻐하고(liked false), 그 뒤 좋아하는 것만 liked', () => {
    // 좋아하는 것이 '무늬 먹 조각'인 씨앗을 찾는다(처음부터 열려 있어 바로 줄 수 있다)
    let seed = 1;
    while (v3.likedItemOf(fresh(seed).sim.birth.seed) !== 'pattern') seed++;
    const at = kst(11, 25, 10);
    const before = play(fresh(seed), [{ type: 'offer', at, kind: 'treat', item: 'pattern' }]);
    expect(before.effects).toContainEqual({ type: 'received', kind: 'treat', item: 'pattern', bow: false, liked: false });
    const s4 = days(fresh(seed), 4).state; // 4번째 아침까지는 같게 기뻐함(V59 T-3: 시작 7 → 5)
    expect(s4.v3.life.slept).toBe(4);
    expect(play(s4, [{ type: 'grind', at: kst(11, 29, 10), durationMs: 800 }, { type: 'offer', at: kst(11, 29, 10) + 1000, kind: 'treat', item: 'pattern' }]).effects).toContainEqual({ type: 'received', kind: 'treat', item: 'pattern', bow: false, liked: false });
    expect(v3.likedShown(s4)).toBe(false);
    const s7 = days(fresh(seed), 5).state;
    expect(v3.likedShown(s7)).toBe(true);
    expect(s7.v3.life.slept).toBe(5);
    const after = play(s7, [
      { type: 'grind', at: kst(12, 2, 10), durationMs: 800 },
      { type: 'offer', at: kst(12, 2, 10) + 1000, kind: 'treat', item: 'pattern' },
      { type: 'offer', at: kst(12, 2, 10) + 2000, kind: 'meal', item: 'clear' },
    ]);
    const got = after.effects.filter((e) => e.type === 'received');
    expect(got).toEqual([
      { type: 'received', kind: 'treat', item: 'pattern', bow: false, liked: true },
      { type: 'received', kind: 'meal', item: 'clear', bow: false, liked: false },
    ]);
  });
  it('좋아하는 것은 세이브에 없다(씨앗에서 매번 계산)', () => {
    const json = v3.serializeV3(days(fresh(), 8).state, kst(12, 3, 9));
    expect(json).not.toMatch(/liked|favorite/i);
  });
});

describe('밥 알림 데이터(V29는 알림, 여기는 데이터만)', () => {
  it('nudgeOptIn 기본 꺼짐, mealNudge 이벤트로 켜고 끈다(자는 동안도)', () => {
    let s = fresh();
    expect(s.v3.meal.nudgeOptIn).toBe(false);
    s = play(s, [{ type: 'putToSleep', at: kst(11, 25, 22) }, { type: 'mealNudge', at: kst(11, 25, 22) + 1000, on: true }]).state;
    expect(s.v3.meal.nudgeOptIn).toBe(true);
    s = play(s, [{ type: 'mealNudge', at: kst(11, 25, 23), on: false }]).state;
    expect(s.v3.meal.nudgeOptIn).toBe(false);
  });
  it('알림 후보 = 쓴 깸 → 다음다음 깸, 안 쓴 깸 → 다음 깸(D-27). 입력은 hasWord·nudgeOptIn 두 불값뿐', () => {
    const s0 = play(fresh(), [{ type: 'mealNudge', at: kst(11, 25, 9) + 1, on: true }]).state;
    const input0 = v3.mealNudgeInput(s0);
    expect(input0).toEqual({ hasWord: false, nudgeOptIn: true });
    expect(v3.nudgeWakesAhead(input0)).toBe(1);
    const s1 = play(s0, [
      { type: 'grind', at: kst(11, 25, 10), durationMs: 9000 },
      { type: 'write', at: kst(11, 25, 10) + 1000, word: word('죽고싶어'), chars: 2, raw: handStroke(1) },
    ]).state;
    const s2 = play(s0, [
      { type: 'grind', at: kst(11, 25, 10), durationMs: 9000 },
      { type: 'write', at: kst(11, 25, 10) + 1000, word: word('비'), chars: 1, raw: handStroke(1) },
    ]).state;
    // 위기 말이든 고요 말이든 같은 입력(흔적 0)
    expect(v3.mealNudgeInput(s1)).toEqual({ hasWord: true, nudgeOptIn: true });
    expect(v3.mealNudgeInput(s2)).toEqual(v3.mealNudgeInput(s1));
    expect(v3.nudgeWakesAhead(v3.mealNudgeInput(s1))).toBe(2);
    expect(v3.nudgeWakesAhead({ hasWord: true, nudgeOptIn: false })).toBeNull();
  });
  it('밥 알림 모듈은 사전·위기 대조·말결을 import하지 않는다(QA-3 R2 ①-a 정적 검사)', () => {
    const src = CORE['../src/v3/nudge.ts']!;
    expect(src).toMatch(/nudgeWakesAhead/);
    expect(src).not.toMatch(/^\s*import\b/m);
    expect(src).not.toMatch(/lexicon|crisis|sense|interpret/);
  });
});

describe('세이브 v3 이행 — 세로 조각 세이브가 유실 없이 이어진다(멱등)', () => {
  /** main(세로 조각, 4ada3ca)이 쓰던 블록 모양 그대로: 열린 종류는 늘 ['clear'] / ['pattern'] */
  function sliceJson(s: S, savedAt: number): string {
    const o = JSON.parse(v3.serializeV3(s, savedAt)) as { v3: v3.V3Block };
    o.v3 = { ...o.v3, pantry: { meal: ['clear'], treat: ['pattern'] } };
    return JSON.stringify(o);
  }
  it('세로 조각 세이브(10밤·정 3)를 읽으면 말·밤·밥 칸은 그대로, 이미 지난 이레·정의 열림만 채운다', () => {
    let s = days(fresh(), 3, { touch: true }).state;
    // M4(플래그 jeong 켜짐)에서는 한 마디도 정 한 칸이라, 어느 쪽이든 정 3이 되게 뒤 6일은 말 없이 연적으로만 재운다
    s = days(s, 7, { write: false }, 3).state;
    expect(v3.jeongOf(s)).toBe(3);
    s = { ...s, v3: { ...s.v3, meal: { ...s.v3.meal, nudgeOptIn: true } } };
    const old = sliceJson(s, kst(12, 4, 9));
    const back = v3.parseV3(old);
    expect(back.v3.words).toEqual(s.v3.words);
    expect(back.v3.life).toEqual(s.v3.life);
    expect(back.v3.meal).toEqual(s.v3.meal);
    expect(back.v3.tonightCounted).toBe(s.v3.tonightCounted);
    expect(back.v3.version).toBe(v3.V3_VERSION); // 판 3 → 4(롤백 게이트 — 모양 같음)
    expect(back.v3.pantry).toEqual({ meal: ['clear', 'pine'], treat: ['pattern', 'ribbon'] });
    expect(back.sim).toEqual(v3.parseV3(v3.serializeV3(s, kst(12, 4, 9))).sim);
  });
  it('이행은 멱등: 한 번 읽고 쓴 것을 다시 읽고 써도 같은 바이트', () => {
    const s = days(fresh(), 16, { touch: true }).state;
    const old = sliceJson(s, kst(12, 11, 9));
    const once = v3.serializeV3(v3.parseV3(old), kst(12, 11, 9));
    const twice = v3.serializeV3(v3.parseV3(once), kst(12, 11, 9));
    expect(twice).toBe(once);
    expect(v3.parseV3(once).v3.pantry).toEqual({ meal: ['clear', 'pine', 'dew'], treat: ['pattern', 'ribbon'] }); // 16밤: 이슬 먹까지, 이슬 한 방울은 24번째 아침(V59 T-3)
  });
  it('저장 키·읽기 경로 그대로: 세로 조각 본(판 3)을 readSaveV3가 main에서 읽고, 다시 쓰면 판 4(롤백 게이트 — 옛 빌드는 새 판으로 보고 멈춤)', () => {
    const s = days(fresh(), 3, { touch: true }).state;
    const kv = memKV({ [v3.V3_KEYS.main]: sliceJson(s, kst(11, 29, 9)) });
    const r = v3.readSaveV3(kv);
    expect(r.source).toBe('main');
    expect(r.state!.v3.words).toEqual(s.v3.words);
    expect(v3.writeSaveV3(kv, r.state!, kst(11, 29, 10)).ok).toBe(true);
    const o = JSON.parse(kv.data[v3.V3_KEYS.main]!) as { v3: { version: number; pantry: unknown } };
    expect(o.v3.version).toBe(v3.V3_VERSION);
    expect(o.v3.pantry).toEqual({ meal: ['clear'], treat: ['pattern', 'ribbon'] });
  });
  it('열린 종류는 정해진 순서·중복 없이 저장되고, 모르는 종류는 손상으로 본다', () => {
    const s = fresh();
    const o = JSON.parse(v3.serializeV3(s, kst(11, 25, 9))) as { v3: v3.V3Block };
    o.v3.pantry = { meal: ['clear', 'clear'], treat: ['pattern'] };
    expect(v3.parseV3(JSON.stringify(o)).v3.pantry).toEqual({ meal: ['clear'], treat: ['pattern'] });
    o.v3.pantry = { meal: ['pine', 'clear'], treat: ['pattern'] };
    expect(v3.parseV3(JSON.stringify(o)).v3.pantry.meal).toEqual(['clear', 'pine']);
    o.v3.pantry = { meal: ['clear', 'cake'] as never, treat: ['pattern'] };
    expect(() => v3.parseV3(JSON.stringify(o))).toThrow(/pantry/);
    o.v3.pantry = { meal: [], treat: [] };
    // 처음부터 열린 것이 빠져 있으면 채운다(공방에서 줄지 않음)
    expect(v3.parseV3(JSON.stringify(o)).v3.pantry).toEqual({ meal: ['clear'], treat: ['pattern'] });
  });
  it('밥 칸에 시각·횟수 같은 모르는 칸이 있으면 손상으로 본다(저장 0 고정)', () => {
    const o = JSON.parse(v3.serializeV3(fresh(), kst(11, 25, 9))) as { v3: { meal: Record<string, unknown> } };
    o.v3.meal.lastAt = 1;
    expect(() => v3.parseV3(JSON.stringify(o))).toThrow(/meal/);
  });
});

describe('업로드 허용 목록 — 맡겨 두기·핑(care 2-3·4-1, M6)', () => {
  it('맡겨 두기 = words(획 + 말결)·life·meal·pantry·tonightCounted·cardObjects. walk는 넣지 않는다', () => {
    expect([...v3.V3_UPLOAD_FIELDS].sort()).toEqual(['cardObjects', 'life', 'meal', 'pantry', 'tonightCounted', 'words']);
    expect(v3.V3_DEVICE_ONLY_FIELDS).toContain('walk');
    expect(v3.V3_UPLOAD_FIELDS as readonly string[]).not.toContain('walk');
  });
  it('기기에만 있는 칸(walk)을 블록에 넣어도 업로드에는 없다 — 업로드는 허용 목록으로만 만든다', () => {
    const s = days(fresh(), 2, { touch: true }).state;
    const withWalk = { ...s, v3: { ...s.v3, walk: { day: true } } as v3.V3Block };
    const up = v3.uploadV3(withWalk);
    expect(Object.keys(up).sort()).toEqual([...v3.V3_UPLOAD_FIELDS].sort());
    expect(JSON.stringify(up)).not.toMatch(/walk/);
    expect(up.meal).toEqual(s.v3.meal);
    expect(up.pantry).toEqual(s.v3.pantry);
    for (const w of up.words) expect(Object.keys(w).sort()).toEqual(['attachStroke', 'sense']);
  });
  it('블록의 모든 칸은 업로드 또는 기기 전용 중 하나로 정해져 있다(새 칸이 말없이 올라가지 않게)', () => {
    const known = new Set<string>(['version', ...v3.V3_UPLOAD_FIELDS, ...v3.V3_DEVICE_ONLY_FIELDS]);
    expect(Object.keys(v3.emptyV3Block(7)).filter((k) => !known.has(k))).toEqual([]);
  });
});

describe('섭식 안전 — 데이터·이벤트 이름에도 금지 표현 0(QA-3 R4·R7·R8·R9)', () => {
  const BAN = /full|hungr|starv|skip|miss|streak|lastat|count|enough|overfe|weight|\bfat|slim|diet|belly|portion|crav|empty|배불|그만|충분|다 먹|많이 먹|허기|배고|굶/i;
  it('밥 경로의 효과·세이브 칸·밥 모듈 이름에 포만·배고픔·몸·횟수·연속 낱말이 없다', () => {
    const all = [
      { kind: 'meal' as const, item: 'clear' },
      { kind: 'meal' as const, item: 'clear' },
      { kind: 'meal' as const, item: 'clear' },
      { kind: 'treat' as const, item: 'pattern' },
      { kind: 'treat' as const, item: 'ribbon' },
      { kind: 'treat' as const, item: 'pine' },
    ];
    const r = days(fresh(), 8, { touch: true, offers: all });
    const mealFx = r.effects.filter((e) => MEAL_EFFECTS.has(e.type));
    expect(mealFx.length).toBeGreaterThan(10);
    const names = new Set<string>();
    const collect = (x: unknown): void => {
      if (Array.isArray(x)) x.forEach(collect);
      else if (x && typeof x === 'object')
        for (const [k, v] of Object.entries(x)) {
          names.add(k);
          collect(v);
        }
      else if (typeof x === 'string') names.add(x);
    };
    collect(mealFx);
    collect({ meal: r.state.v3.meal, pantry: r.state.v3.pantry });
    Object.keys(v3).filter((k) => /meal|treat|pantry|nudge|liked|offer|upload/i.test(k)).forEach((k) => names.add(k));
    collect([...v3.MEAL_KINDS, ...v3.TREAT_KINDS]);
    expect([...names].filter((n) => BAN.test(n))).toEqual([]);
  });
});

describe('재시작해도 같은 결과 — 공방은 깸 경계에서만 열린다(V27 리뷰 H1, D-13)', () => {
  const reload = (s: S, at: number): S => v3.parseV3(v3.serializeV3(s, at));
  const MEAL_FX = (fx: v3.V3Effect[]) => fx.filter((e) => MEAL_EFFECTS.has(e.type));

  it('사례 A: 10번째 밤 재운 뒤 자는 중에 다시 켜도 공방은 그대로, 아침에 pantryOpened가 난다', () => {
    let s = days(fresh(), 9).state;
    const base = kst(12, 4, 20);
    s = play(s, [
      { type: 'appForeground', at: base, tzOffsetMin: KST },
      { type: 'grind', at: base + 60_000, durationMs: 9000 },
      { type: 'write', at: base + 120_000, word: word('비'), chars: 1, raw: handStroke(10) },
      { type: 'putToSleep', at: base + 2 * H },
      { type: 'appBackground', at: base + 2 * H + 60_000 },
    ]).state;
    expect(s.v3.life.slept).toBe(10);
    expect(s.sim.phase).toBe('asleep');
    const back = reload(s, base + 3 * H);
    expect(back.v3.pantry.meal).toEqual(['clear']);
    const r = play(back, [{ type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST }]);
    expect(r.effects).toContainEqual({ type: 'pantryOpened', kind: 'meal', item: 'pine' });
  });
  it('사례 B: 정 2가 된 깸에 다시 켜도 늘인 먹은 그 깸에 열리지 않는다(다음 아침)', () => {
    let s = day(fresh(), 0, { touch: true }).state;
    const at = kst(11, 26, 9);
    s = play(s, [{ type: 'tap', at, target: 'body', holdMs: 100, x: 0, y: 0 }]).state;
    expect(s.sim.relation.jeongDays).toBe(2);
    const back = reload(s, at + 1000);
    expect(back.v3.pantry.treat).toEqual(['pattern']);
    expect(play(back, [{ type: 'offer', at: at + 2000, kind: 'treat', item: 'ribbon' }]).effects).toContainEqual({ type: 'offerRejected', reason: 'locked' });
  });
  it('같은 깸에서 깨자마자 만진 정도 다음 아침 몫이다(깸 경계 입력 = 이벤트 하나 안의 순서와 무관)', () => {
    let s = day(fresh(), 0, { touch: true }).state; // 정 1
    // 비운 채로 다음 날 아침 9시에 곧장 몸을 만진다: tap 하나가 깸 정산 + 정 2를 함께 일으킨다
    s = play(s, [{ type: 'appBackground', at: kst(11, 26, 8) + 1000 }]).state;
    const r = play(s, [{ type: 'tap', at: kst(11, 27, 9), target: 'body', holdMs: 100, x: 0, y: 0 }]);
    expect(r.state.sim.relation.jeongDays).toBe(2);
    expect(r.state.v3.pantry.treat).toEqual(['pattern']);
    expect(v3.parseV3(v3.serializeV3(r.state, kst(11, 27, 10))).v3.pantry).toEqual(r.state.v3.pantry);
  });

  /** 결정적 난수(mulberry32) */
  const rng = (seed: number) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const ITEMS: { kind: 'meal' | 'treat'; item: string }[] = [
    ...v3.MEAL_KINDS.map((item) => ({ kind: 'meal' as const, item })),
    ...v3.TREAT_KINDS.map((item) => ({ kind: 'treat' as const, item })),
  ];
  function scenario(seed: number): E[] {
    const r = rng(seed);
    const ev: E[] = [];
    for (let d = 0; d < 30; d++) {
      const morning = kst(11, 26 + d, 8) + Math.floor(r() * 3) * H;
      const evening = kst(11, 25 + d, 20);
      ev.push({ type: 'appForeground', at: evening, tzOffsetMin: KST });
      if (r() < 0.8) ev.push({ type: 'grind', at: evening + 30_000, durationMs: 800 + Math.floor(r() * 9000) });
      if (r() < 0.6) ev.push({ type: 'tap', at: evening + 60_000, target: 'body', holdMs: 100, x: 0, y: 0 });
      if (r() < 0.6) ev.push({ type: 'write', at: evening + 90_000, word: word(['행복해', '비', '고마워'][d % 3]!), chars: 1, raw: handStroke(d + 1) });
      for (let i = 0, n = Math.floor(r() * 5); i < n; i++) ev.push({ type: 'offer', at: evening + 120_000 + i * 1000, ...ITEMS[Math.floor(r() * ITEMS.length)]! } as E);
      if (r() < 0.7) ev.push({ type: 'putToSleep', at: evening + 2 * H });
      ev.push({ type: 'appBackground', at: evening + 2 * H + 60_000 });
      ev.push({ type: 'appForeground', at: morning, tzOffsetMin: KST });
      if (r() < 0.5) ev.push({ type: 'tap', at: morning + 1000, target: 'body', holdMs: 100, x: 0, y: 0 });
      for (let i = 0, n = Math.floor(r() * 3); i < n; i++) ev.push({ type: 'offer', at: morning + 2000 + i * 1000, ...ITEMS[Math.floor(r() * ITEMS.length)]! } as E);
      ev.push({ type: 'appBackground', at: morning + 60_000 });
    }
    return ev;
  }
  it('속성: 임의 사건 경계에서 세이브를 갈아 끼워도 공방·밥 칸·밥 효과가 끊지 않은 경우와 같다(시드 40개 × 30일 — 24번째 아침까지)', () => {
    let reloads = 0;
    let opens = 0;
    for (let seed = 1; seed <= 40; seed++) {
      const ev = scenario(seed);
      const r = rng(seed * 7919);
      let a = fresh(seed);
      let b = fresh(seed);
      for (const e of ev) {
        if (r() < 0.35) {
          b = reload(b, e.at);
          reloads++;
        }
        const ra = v3.reduceV3(a, e);
        const rb = v3.reduceV3(b, e);
        a = ra.state;
        b = rb.state;
        expect(MEAL_FX(rb.effects), `seed ${seed} ${e.type}@${e.at}`).toEqual(MEAL_FX(ra.effects));
        expect({ pantry: b.v3.pantry, meal: b.v3.meal }).toEqual({ pantry: a.v3.pantry, meal: a.v3.meal });
        opens += ra.effects.filter((x) => x.type === 'pantryOpened').length;
      }
    }
    expect(reloads).toBeGreaterThan(500);
    expect(opens).toBeGreaterThan(40);
  }, 120_000); // 부하 속 64초 관측(12-16 밤)
});

describe('공방 손상 정책 하나(V27 리뷰 L2)', () => {
  it('밥 목록에 간식 종류·간식 목록에 밥 종류가 섞이면 모르는 종류와 같게 손상', () => {
    const o = JSON.parse(v3.serializeV3(fresh(), kst(11, 25, 9))) as { v3: { pantry: Record<string, string[]> } };
    o.v3.pantry = { meal: ['clear', 'pattern'], treat: ['pattern'] };
    expect(() => v3.parseV3(JSON.stringify(o))).toThrow(/pantry/);
    o.v3.pantry = { meal: ['clear'], treat: ['pattern', 'pine'] };
    expect(() => v3.parseV3(JSON.stringify(o))).toThrow(/pantry/);
  });
});

describe('V9b T-2 → V59 T-3 열림 자리 옮기기(daily-loop v1.1 5-2·v2, 밤 수 기준) — 좋아하는 것 예외', () => {
  const seedLiking = (item: string, not = false) => {
    let e = 1;
    while ((v3.likedItemOf(fresh(e).sim.birth.seed) === item) === not) e++;
    return e;
  };
  it('표(V59 T-3): 송화 먹 10밤, 이슬 먹 16밤, 이슬 한 방울 24밤(정 문턱 없음), 좋아하는 것 반응 5밤. 늘인 먹 정 2는 그대로', () => {
    const at = (item: string) => v3.PANTRY_OPENS.find((o) => o.item === item)!;
    expect(at('pine')).toMatchObject({ slept: 10 });
    expect(at('dew')).toMatchObject({ slept: 16 });
    expect(at('ribbon')).toMatchObject({ jeong: 2 });
    expect(at('dewdrop')).toMatchObject({ slept: 24 })
    expect(v3.LIKED_FROM_SLEPT).toBe(5);
    expect(at('dewdrop').jeong).toBeUndefined();
  });
  it('이슬 한 방울은 24번째 아침(깸 경계)에 열린다 — 만지지 않아도(정 0), 23번째 아침까지는 잠김', () => {
    const e = seedLiking('dewdrop', true);
    let r = days(fresh(e), 23, { write: false });
    expect(r.state.v3.life.slept).toBe(23);
    expect(r.state.sim.relation.jeongDays).toBe(0);
    expect(r.state.v3.pantry.treat).toEqual(['pattern']);
    expect(r.effects.some((x) => x.type === 'pantryOpened' && x.item === 'dewdrop')).toBe(false);
    r = day(r.state, 23, { write: false });
    expect(r.state.v3.life.slept).toBe(24);
    expect(r.state.v3.pantry.treat).toEqual(['pattern', 'dewdrop']);
    expect(r.effects).toContainEqual({ type: 'pantryOpened', kind: 'treat', item: 'dewdrop' });
  });
  it('좋아하는 것이 이슬 한 방울이면 처음부터 열려 있고, 열림 효과는 나지 않는다(처음 열린 둘과 같은 자리)', () => {
    const e = seedLiking('dewdrop');
    const s = fresh(e);
    expect(s.v3.pantry).toEqual({ meal: ['clear'], treat: ['pattern', 'dewdrop'] });
    expect(v3.emptyV3Block(s.sim.birth.seed)).toEqual(s.v3);
    const at = kst(11, 25, 10);
    expect(play(s, [{ type: 'offer', at, kind: 'treat', item: 'dewdrop' }]).effects).toContainEqual({ type: 'received', kind: 'treat', item: 'dewdrop', bow: false, liked: false });
    const r = days(s, 26, { touch: true });
    expect(r.effects.filter((x) => x.type === 'pantryOpened').map((x) => (x as { item: string }).item)).toEqual(['ribbon', 'pine', 'dew']);
    expect(r.state.v3.pantry.treat).toEqual(['pattern', 'ribbon', 'dewdrop']);
  });
  it('openPantry: 좋아하는 것 예외로 더해진 이슬 한 방울은 열림 효과가 아니다(깸 경계에서 처음 채워져도)', () => {
    const start = { meal: ['clear'] as v3.MealItem[], treat: ['pattern'] as v3.TreatItem[] };
    expect(v3.openPantry(start, { slept: 0, jeong: 0 }, 'dewdrop')).toEqual({ pantry: { meal: ['clear'], treat: ['pattern', 'dewdrop'] }, opened: [] });
    expect(v3.openPantry(start, { slept: 24, jeong: 0 }, 'dewdrop').opened).toEqual([
      { kind: 'meal', item: 'pine' },
      { kind: 'meal', item: 'dew' },
    ]);
    expect(v3.openPantry(start, { slept: 24, jeong: 0 }, 'pine').opened).toContainEqual({ kind: 'treat', item: 'dewdrop' });
  });
  it('다른 것을 좋아하면 예외 없음: 처음엔 맑은 먹·무늬 먹 조각만, 이슬 먹을 좋아해도 16번째 아침', () => {
    for (const item of ['clear', 'pine', 'dew', 'pattern', 'ribbon']) {
      const s = fresh(seedLiking(item));
      expect(s.v3.pantry, item).toEqual({ meal: ['clear'], treat: ['pattern'] });
    }
    const r = days(fresh(seedLiking('dew')), 16);
    expect(r.effects.filter((x) => x.type === 'pantryOpened' && x.item === 'dew')).toHaveLength(1);
    expect(r.state.v3.life.slept).toBe(16);
  });
  it('열림 입력은 씨앗·밤·정뿐 — 같은 씨앗·같은 사건열이면 같은 공방(D-13)', () => {
    const e = seedLiking('dewdrop');
    const a = days(fresh(e), 12, { touch: true }).state;
    const b = days(fresh(e), 12, { touch: true }).state;
    expect(v3.serializeV3(a, kst(12, 7, 9))).toBe(v3.serializeV3(b, kst(12, 7, 9)));
  });

  /** V27 규칙(이슬 먹 14밤·이슬 한 방울 정 4)으로 쓰인 세이브 흉내: 공방만 바꿔 쓴다 */
  const withPantry = (s: S, pantry: v3.V3Block['pantry'], at: number) => {
    const o = JSON.parse(v3.serializeV3(s, at)) as { v3: v3.V3Block };
    o.v3 = { ...o.v3, pantry };
    return JSON.stringify(o);
  };
  it('이행: V27 규칙으로 이미 열린 이슬 한 방울(정 4, 24밤 전)은 닫히지 않는다 — 다시 읽고 써도 같은 바이트(멱등)', () => {
    const s = days(fresh(seedLiking('dewdrop', true)), 6, { touch: true }).state;
    expect(s.v3.life.slept).toBe(6);
    const old = withPantry(s, { meal: ['clear'], treat: ['pattern', 'ribbon', 'dewdrop'] }, kst(12, 1, 9));
    const once = v3.serializeV3(v3.parseV3(old), kst(12, 1, 9));
    expect(v3.parseV3(once).v3.pantry.treat).toEqual(['pattern', 'ribbon', 'dewdrop']);
    expect(v3.serializeV3(v3.parseV3(once), kst(12, 1, 9))).toBe(once);
    // 그 뒤 아침들에도 줄지 않고, 24번째 아침에 다시 열림 효과가 나지 않는다
    const r = days(v3.parseV3(once), 20, { touch: true }, 6);
    expect(r.state.v3.pantry.treat).toEqual(['pattern', 'ribbon', 'dewdrop']);
    expect(r.effects.some((x) => x.type === 'pantryOpened' && x.item === 'dewdrop')).toBe(false);
  });
  it('이행: 좋아하는 것이 이슬 한 방울인데 V27 세이브에 없으면 읽을 때 채운다(문턱 0 — 처음 열린 둘과 같은 이행), 멱등', () => {
    const s = days(fresh(seedLiking('dewdrop')), 3).state;
    const old = withPantry(s, { meal: ['clear'], treat: ['pattern'] }, kst(11, 28, 9));
    const once = v3.serializeV3(v3.parseV3(old), kst(11, 28, 9));
    expect(v3.parseV3(once).v3.pantry.treat).toEqual(['pattern', 'dewdrop']);
    expect(v3.serializeV3(v3.parseV3(once), kst(11, 28, 9))).toBe(once);
  });
  it('이행: 이슬 먹이 아직 없는 세이브(옛 규칙 송화 먹까지)를 16밤에 읽으면 V59 규칙의 마지막 깸 경계 값으로 채워진다, 멱등', () => {
    const s = days(fresh(seedLiking('dewdrop', true)), 16, { write: false }).state;
    expect(s.v3.life.slept).toBe(16);
    const old = withPantry(s, { meal: ['clear', 'pine'], treat: ['pattern'] }, kst(12, 7, 9));
    const back = v3.parseV3(old);
    expect(back.v3.pantry).toEqual(s.v3.pantry);
    expect(back.v3.pantry.meal).toEqual(['clear', 'pine', 'dew']);
    expect(v3.serializeV3(v3.parseV3(v3.serializeV3(back, kst(12, 7, 9))), kst(12, 7, 9))).toBe(v3.serializeV3(back, kst(12, 7, 9)));
  });
});
