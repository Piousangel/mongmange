// C7(conceptV3 켜기 조건 9): 지난 카드의 사물은 규칙 판(OBJECT_RULES_REV·제외 목록·이음 표)이 바뀌어도 절대 바뀌지 않는다.
// 카드가 sim.cards에 들어갈 때 사물을 v3.cardObjects에 박고(기기 전용 선택 칸 — 세이브 판 그대로), 칸 없는 옛 세이브는 읽을 때 한 번 채운다.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

type S = v3.V3State;
type E = v3.V3Event;

const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
const senseOf = (text: string) => v3.storedWordOf(v3.interpretWord(text, 'ko')).sense;

function play(s: S, events: E[]): S {
  let state = s;
  for (const e of events) state = v3.reduceV3(state, e).state;
  return state;
}
/** d일째 저녁에 한 마디(없으면 말 없음) → 다음 아침 꿈 꺼내기 */
function morning(s: S, d: number, text: string | null): S {
  const base = kst(11, 25 + d, 20);
  const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
  if (text !== null) ev.push({ type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(d + 1) });
  ev.push({ type: 'putToSleep', at: base + 2 * H }, { type: 'appBackground', at: base + 2 * H + 60_000 }, { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST });
  ev.push({ type: 'developCard', at: base + 12 * H + 5000 });
  return play(s, ev);
}

// 비·행복해·밥·할머니(애도)·말 없음·고마워
const TEXTS: (string | null)[] = ['비', '행복해', '밥', '할머니', null, '고마워', '비'];
const build = (n = TEXTS.length): S => TEXTS.slice(0, n).reduce((s, t, d) => morning(s, d, t), fresh());
const objectsOf = (s: S) => [...v3.cardScenes(s)].map(([n, sc]) => [n, sc.object] as const);

/** 규칙 판이 바뀐 것을 흉내: 이음 표(SENSE_OBJECTS)의 말결 후보를 다른 사물로 바꾼다. 끝나면 되돌린다 */
function withChangedRules<T>(senses: string[], fn: () => T): T {
  const table = v3.SENSE_OBJECTS as Record<string, readonly string[]>;
  const saved = senses.map((s) => [s, table[s]] as const);
  try {
    for (const s of senses) {
      const used = new Set(v3.OBJECT_IDS.filter((id) => (table[s] ?? []).includes(id)));
      table[s] = [v3.OBJECT_IDS.find((id) => !used.has(id) && !v3.NEUTRAL_POOL_IDS.includes(id) && !v3.isRoundFruit(id))!];
    }
    return fn();
  } finally {
    for (const [s, v] of saved) table[s] = v!;
  }
}
const SENSES = ['비', '행복해', '밥', '고마워'].map(senseOf);

describe('C7 카드 사물 고정 — 지난 카드 사물 불변', () => {
  it('카드가 sim.cards에 들어간 순간 그 카드의 사물이 박힌다(애도 카드는 null)', () => {
    let s = fresh();
    TEXTS.forEach((t, d) => {
      s = morning(s, d, t);
      expect(s.v3.cardObjects!.length, `${d + 1}번째 아침`).toBe(s.sim.cards.length);
      const last = s.sim.cards[s.sim.cards.length - 1]!;
      const pin = s.v3.cardObjects!.find((p) => p.night === last.night)!;
      expect(pin.id).toBe(v3.cardSceneOf(s, last).object);
    });
    expect(s.v3.cardObjects!.find((p) => p.night === 4)).toEqual({ night: 4, id: null, pool: false }); // 할머니 = 애도
  });

  it('① 규칙(이음 표)을 바꾼 것처럼 흉내 내도 지난 카드 사물은 그대로, 바뀐 규칙은 다음 카드부터', () => {
    const s = build(6);
    const before = objectsOf(s);
    // 흉내가 실제로 사물을 바꾸는지(고정 없이 계산하면 달라진다) — 시험이 헛돌지 않는 근거
    const unpinned = { ...s, v3: { ...s.v3, cardObjects: undefined } };
    const changed = withChangedRules(SENSES, () => objectsOf(unpinned));
    expect(changed).not.toEqual(before);
    withChangedRules(SENSES, () => {
      expect(objectsOf(s)).toEqual(before);
      // 다음 카드는 바뀐 규칙으로 정해진다 — 앞 카드는 그대로
      const next = morning(s, 6, '비');
      expect(objectsOf(next).slice(0, 6)).toEqual(before);
      expect(objectsOf(next)[6]![1]).toBe(v3.SENSE_OBJECTS[senseOf('비')]![0]);
    });
    expect(objectsOf(s)).toEqual(before);
  });

  it('① 제외 목록·풀 흉내: 중립 풀에서 뽑힌 사물도 고정된다', () => {
    const s = build(6);
    const before = objectsOf(s);
    const pool = v3.NEUTRAL_POOL_IDS as string[];
    const saved = [...pool];
    try {
      pool.splice(0, pool.length, ...saved.slice().reverse().slice(0, 3));
      expect(objectsOf(s)).toEqual(before);
    } finally {
      pool.splice(0, pool.length, ...saved);
    }
  });

  it('② 저장값 없는 옛 세이브: 읽을 때 지금 규칙으로 한 번 채우고, 그 뒤 규칙이 바뀌어도 그대로(멱등)', () => {
    const s = build(6);
    const old = JSON.parse(v3.serializeV3(s, 1)) as { v3: Record<string, unknown> };
    delete old.v3.cardObjects;
    const oldJson = JSON.stringify(old);
    expect(oldJson).not.toContain('cardObjects');
    const migrated = v3.parseV3(oldJson);
    expect(objectsOf(migrated)).toEqual(objectsOf(s));
    expect(migrated.v3.cardObjects).toEqual(s.v3.cardObjects);
    // 다시 읽어도 같다
    expect(v3.parseV3(v3.serializeV3(migrated, 1)).v3.cardObjects).toEqual(migrated.v3.cardObjects);
    // 이행 때 규칙이 이미 달랐다면 그 규칙으로 채워지고, 이후엔 고정
    const underNew = withChangedRules(SENSES, () => v3.parseV3(oldJson));
    expect(objectsOf(underNew)).not.toEqual(objectsOf(s));
    expect(objectsOf(underNew)).toEqual(withChangedRules(SENSES, () => objectsOf(underNew)));
    expect(objectsOf(underNew)).toEqual(objectsOf(v3.parseV3(v3.serializeV3(underNew, 1))));
  });

  it('② 일부 카드만 고정된 세이브: 박힌 카드는 그대로, 빠진 카드만 박힌 값으로 이어 계산해 채운다', () => {
    const s = build(6);
    const half = { ...s, v3: { ...s.v3, cardObjects: s.v3.cardObjects!.filter((p) => p.night <= 3) } };
    const filled = v3.pinCardObjects(half);
    expect(filled.v3.cardObjects).toEqual(s.v3.cardObjects);
    expect(v3.pinCardObjects(filled)).toBe(filled); // 멱등·같은 참조
  });

  it('③ V58 처음 만난 사물은 고정된 사물 기준 — 규칙이 바뀌어도 알아봄 밤·id가 그대로', () => {
    const s = build(7);
    const firsts = s.sim.cards.map((c) => [c.night, v3.firstObjectOf(s, c)] as const);
    expect(firsts.some(([, id]) => id !== null)).toBe(true);
    withChangedRules(SENSES, () => {
      expect(s.sim.cards.map((c) => [c.night, v3.firstObjectOf(s, c)] as const)).toEqual(firsts);
      const unpinned = { ...s, v3: { ...s.v3, cardObjects: undefined } };
      expect(unpinned.sim.cards.map((c) => [c.night, v3.firstObjectOf(unpinned, c)] as const)).not.toEqual(firsts);
    });
  });

  it('③ cardScenes·cardSceneOf·애도 여부가 같은 고정 사물을 쓴다(홈 애도·카드 그림·공유 생략 소스)', () => {
    const s = build(6);
    const all = v3.cardScenes(s);
    withChangedRules(SENSES, () => {
      for (const c of s.sim.cards) {
        expect(v3.cardSceneOf(s, c).object).toBe(all.get(c.night)!.object);
        expect(v3.cardScenes(s).get(c.night)!.grief).toBe(all.get(c.night)!.grief);
      }
    });
    expect(all.get(4)!.object).toBeNull();
    expect(all.get(4)!.grief).toBe(true);
  });

  it('④ 왕복 직렬화: 저장 → 읽기가 같고, 다시 쓰면 v3 블록이 같다. 칸 모양이 틀리면 손상', () => {
    const s = build(6);
    const json = v3.serializeV3(s, 5);
    const back = v3.parseV3(json);
    expect(back.v3.cardObjects).toEqual(s.v3.cardObjects);
    expect((JSON.parse(v3.serializeV3(back, 5)) as { v3: unknown }).v3).toEqual((JSON.parse(json) as { v3: unknown }).v3); // v3 블록이 바이트까지 같다(sim의 백그라운드 표식은 읽기가 정리하므로 제외)
    const mut = (f: (b: Record<string, unknown>) => void) => {
      const o = JSON.parse(json) as { v3: Record<string, unknown> };
      f(o.v3);
      return JSON.stringify(o);
    };
    const pins = (b: Record<string, unknown>) => b.cardObjects as Record<string, unknown>[];
    expect(() => v3.parseV3(mut((b) => (b.cardObjects = 'x')))).toThrow();
    expect(() => v3.parseV3(mut((b) => (pins(b)[0]!.pool = 'no')))).toThrow();
    expect(() => v3.parseV3(mut((b) => (pins(b)[1]!.night = pins(b)[0]!.night)))).toThrow();
    expect(() => v3.parseV3(mut((b) => (pins(b)[0]!.id = 7)))).toThrow();
    // 사물 목록에 없는 id(나중에 사물을 뺀 뒤)도 그대로 읽는다 — 지난 카드는 그 사물
    const gone = v3.parseV3(mut((b) => (pins(b)[0] = { night: pins(b)[0]!.night, id: 'removed-object', pool: false })));
    expect(gone.v3.cardObjects![0]!.id).toBe('removed-object');
    expect(v3.cardScenes(gone).get(gone.v3.cardObjects![0]!.night)!.object).toBe('removed-object');
  });

  it('세이브 판은 그대로(판 4), 업로드·서버 본문에 cardObjects가 실려 새 기기 복원에서도 지난 카드 사물이 불변(S1·C7)', () => {
    const s = build(6);
    expect(v3.V3_VERSION).toBe(4);
    expect(v3.V3_UPLOAD_FIELDS).toContain('cardObjects');
    expect(v3.V3_DEVICE_ONLY_FIELDS).not.toContain('cardObjects');
    expect(v3.uploadV3(s).cardObjects).toEqual(s.v3.cardObjects);
    const body = v3.uploadBodyV3(s, 5);
    expect(v3.checkUploadBodyV3(body)).toEqual({ kind: 'ok' });
    // 규칙이 바뀐 새 기기에서 서버 본을 복원해도 지난 카드 사물이 그대로 남는다
    const before = objectsOf(s);
    withChangedRules(SENSES, () => {
      const restored = v3.parseUploadV3(body);
      expect(restored.v3.cardObjects).toEqual(s.v3.cardObjects);
      expect(objectsOf(restored)).toEqual(before);
    });
    // 사물 목록에서 빠진 id도 업로드→복원 왕복에서 그대로 보존된다
    const withGone: S = { ...s, v3: { ...s.v3, cardObjects: s.v3.cardObjects!.map((p, i) => (i === 0 ? { ...p, id: 'removed-object', pool: false } : p)) } };
    const goneBody = v3.uploadBodyV3(withGone, 5);
    expect(v3.checkUploadBodyV3(goneBody)).toEqual({ kind: 'ok' });
    const restoredGone = v3.parseUploadV3(goneBody);
    expect(restoredGone.v3.cardObjects![0]!.id).toBe('removed-object');
    expect(v3.cardScenes(restoredGone).get(restoredGone.v3.cardObjects![0]!.night)!.object).toBe('removed-object');
    // 카드 없는 기기 세이브는 칸을 만들지 않는다(바이트 그대로), 업로드 본문은 빈 배열로 싣고 복원 시 불필요한 빈 칸을 만들지 않는다
    expect(v3.serializeV3(fresh(), 1)).not.toContain('cardObjects');
    const emptyBody = v3.uploadBodyV3(fresh(), 1);
    expect(v3.checkUploadBodyV3(emptyBody)).toEqual({ kind: 'ok' });
    expect((JSON.parse(emptyBody) as { v3: { cardObjects: unknown } }).v3.cardObjects).toEqual([]);
    expect(v3.parseUploadV3(emptyBody).v3.cardObjects).toBeUndefined();
  });
});
