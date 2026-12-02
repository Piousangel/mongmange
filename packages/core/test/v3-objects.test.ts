// 사물 48종(DS-1 objects48, 블라인드 3차 통과) — 말결 → 사물 이음 표·덮음률·결정론 선택·배치 규칙·금지 소재.
// 원문: docs/design/objects48/README.md 7·8절, 규칙: d-decision/README.md 100·102행(한 두루마리에 같은 사물 최대 2번).
import { describe, expect, it } from 'vitest';
import { cardMongSpec as cardMongSpecOf, v3 } from '../src/index';

const {
  OBJECT_IDS, OBJECT_SENSES, SENSE_OBJECTS, SENSE_IDS, ROUND_FRUIT_IDS, FORBIDDEN_OBJECT_IDS, FORBIDDEN_OBJECT_WORDS, OBJECT_MAX_SAME, OBJECT_MAX_FRUIT,
  objectCandidates, pickObject, assignObjects, isRoundFruit,
} = { ...v3 };

describe('사물 48종 이음 표', () => {
  it('사물 48종, 중복 없음, 이음 표의 말결은 모두 사전 48칸 안', () => {
    expect(OBJECT_IDS).toHaveLength(48);
    expect(new Set(OBJECT_IDS).size).toBe(48);
    expect(Object.keys(OBJECT_SENSES).sort()).toEqual([...OBJECT_IDS].sort());
    for (const id of OBJECT_IDS) for (const s of OBJECT_SENSES[id]!) expect(SENSE_IDS, `${id} → ${s}`).toContain(s);
  });
  it('덮음률 100%: 말결 48개 전부에 사물이 하나 이상', () => {
    const empty = SENSE_IDS.filter((s) => (SENSE_OBJECTS[s] ?? []).length === 0);
    expect(empty).toEqual([]);
  });
  it('사물이 하나뿐인 말결은 README 7절이 적은 다섯(고마움·답답·외로움·슬픔·털 동물)뿐 — 덮음률(≥2) 가중 90.8% 아래로 내려가지 않는다', () => {
    const one = SENSE_IDS.filter((s) => SENSE_OBJECTS[s]!.length === 1).sort();
    expect(one).toEqual(['kin.out.furry', 'low.in.sad', 'low.out.lonely', 'spiky.in.stuffy', 'warm.out.thanks']);
  });
  it('이음 표는 사물 → 말결과 거꾸로 같다(한쪽만 고치지 못한다)', () => {
    for (const s of SENSE_IDS) for (const o of SENSE_OBJECTS[s]!) expect(OBJECT_SENSES[o]).toContain(s);
    const n = Object.values(OBJECT_SENSES).reduce((a, x) => a + x.length, 0);
    expect(Object.values(SENSE_OBJECTS).reduce((a, x) => a + x.length, 0)).toBe(n);
  });
  it('둥근 과일·견과 계열은 감·귤·군밤·도토리·수박·군고구마·호박이고 모두 48종 안', () => {
    expect([...ROUND_FRUIT_IDS].sort()).toEqual(['acorn', 'persimmon', 'pumpkin', 'roast-chestnuts', 'sweet-potato', 'tangerine', 'watermelon']);
    for (const id of ROUND_FRUIT_IDS) expect(OBJECT_IDS).toContain(id);
    expect(isRoundFruit('persimmon')).toBe(true);
    expect(isRoundFruit('kite')).toBe(false);
  });
});

describe('금지 소재(README 8절)', () => {
  it('이음 표에 금지 사물이 없다(id 대조 + 낱말 대조)', () => {
    for (const id of OBJECT_IDS) {
      expect(FORBIDDEN_OBJECT_IDS, id).not.toContain(id);
      for (const w of FORBIDDEN_OBJECT_WORDS) expect(id.includes(w), `${id} ⊃ ${w}`).toBe(false);
    }
  });
  it('금지 목록은 v2·v3에서 뺀 사물과 8절 소재를 모두 담는다', () => {
    for (const id of ['rope-knot', 'single-shoe', 'gomusin-pair', 'jegi', 'sunflower', 'drum', 'rattle', 'star-mobile', 'teacup-two', 'thread-needle', 'tangled-thread', 'hourglass', 'chrysanthemum', 'pebble', 'candle', 'paper-boat']) expect(FORBIDDEN_OBJECT_IDS).toContain(id);
  });
});

describe('말결 → 사물 후보·결정론 선택', () => {
  it('애도 말결(사람·관계·반려·아기)·고요(위기·곁 대답 저장값)·부르기·모르는 말·말 없음 = 후보 0', () => {
    for (const s of ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby', 'warm.in.still', 'x.call', 'x.unknown', null]) expect(objectCandidates(s), String(s)).toEqual([]);
  });
  it('위기 날은 저장값이 고요라 사물 0이다(말결 단위로 막는다 — grief.ts 5절 2 L1)', () => {
    expect(objectCandidates(v3.STILL_SENSE)).toEqual([]);
  });
  it('후보 = 이음 표 순서 그대로, 그 밖 말결은 표에서 나온다', () => {
    expect(objectCandidates('home.in.sweet')).toEqual(SENSE_OBJECTS['home.in.sweet']);
    expect(objectCandidates('home.in.sweet').length).toBeGreaterThan(3);
  });
  it('같은 말결 여러 사물: 같은 시드 = 같은 사물(결정론), 시드가 다르면 후보 안에서 고루 나뉜다', () => {
    const c = objectCandidates('home.in.sweet');
    expect(pickObject('home.in.sweet', 123)).toBe(pickObject('home.in.sweet', 123));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => pickObject('home.in.sweet', i * 2654435761)));
    expect(seen.size).toBe(c.length);
    for (const o of seen) expect(c).toContain(o);
  });
  it('후보가 막히면(blocked) 다음 후보로 돌고, 모두 막히면 null', () => {
    const c = objectCandidates('bright.in.joy');
    const first = pickObject('bright.in.joy', 7)!;
    const next = pickObject('bright.in.joy', 7, (o) => o === first)!;
    expect(next).not.toBe(first);
    expect(c).toContain(next);
    expect(pickObject('bright.in.joy', 7, () => true)).toBeNull();
  });
});

describe('배치 규칙(assignObjects)', () => {
  const day = (night: number, sense: string | null, seed = night * 7919) => ({ night, sense, seed });

  it('같은 입력 = 같은 결과, 입력 순서와 무관(night 순으로 센다)', () => {
    const days = Array.from({ length: 28 }, (_, i) => day(i + 1, SENSE_IDS[(i * 5) % 48]!));
    const a = assignObjects(days);
    const b = assignObjects([...days].reverse());
    expect([...a]).toEqual([...b]);
  });
  it('한 두루마리(28밤)에 같은 사물은 최대 2번 — 늘 같은 말결(기쁨)만 써도', () => {
    const days = Array.from({ length: 28 }, (_, i) => day(i + 1, 'bright.in.joy'));
    const m = assignObjects(days);
    const cnt = new Map<string, number>();
    for (const o of m.values()) if (o) cnt.set(o, (cnt.get(o) ?? 0) + 1);
    expect(Math.max(...cnt.values())).toBeLessThanOrEqual(OBJECT_MAX_SAME);
    expect(OBJECT_MAX_SAME).toBe(2);
    // 후보가 모자라면 사물을 거른다(null) — 후보 수 × 2(과일은 더 적게)를 넘는 밤은 사물 0
    const placed = [...m.values()].filter(Boolean).length;
    expect(placed).toBeGreaterThan(0);
    expect(placed).toBeLessThanOrEqual(objectCandidates('bright.in.joy').length * 2);
  });
  it('둥근 과일·견과 계열은 감·귤·군밤·도토리·수박·군고구마·호박이고 모두 48종 안', () => {
    expect([...ROUND_FRUIT_IDS].sort()).toEqual(['acorn', 'persimmon', 'pumpkin', 'roast-chestnuts', 'sweet-potato', 'tangerine', 'watermelon']);
    for (const id of ROUND_FRUIT_IDS) expect(OBJECT_IDS).toContain(id);
    expect(isRoundFruit('persimmon')).toBe(true);
    expect(isRoundFruit('kite')).toBe(false);
  });
});

describe('금지 소재(README 8절)', () => {
  it('이음 표에 금지 사물이 없다(id 대조 + 낱말 대조)', () => {
    for (const id of OBJECT_IDS) {
      expect(FORBIDDEN_OBJECT_IDS, id).not.toContain(id);
      for (const w of FORBIDDEN_OBJECT_WORDS) expect(id.includes(w), `${id} ⊃ ${w}`).toBe(false);
    }
  });
  it('금지 목록은 v2·v3에서 뺀 사물과 8절 소재를 모두 담는다', () => {
    for (const id of ['rope-knot', 'single-shoe', 'gomusin-pair', 'jegi', 'sunflower', 'drum', 'rattle', 'star-mobile', 'teacup-two', 'thread-needle', 'tangled-thread', 'hourglass', 'chrysanthemum', 'pebble', 'candle', 'paper-boat']) expect(FORBIDDEN_OBJECT_IDS).toContain(id);
  });
});

describe('말결 → 사물 후보·결정론 선택', () => {
  it('애도 말결(사람·관계·반려·아기)·고요(위기·곁 대답 저장값)·부르기·모르는 말·말 없음 = 후보 0', () => {
    for (const s of ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby', 'warm.in.still', 'x.call', 'x.unknown', null]) expect(objectCandidates(s), String(s)).toEqual([]);
  });
  it('위기 날은 저장값이 고요라 사물 0이다(말결 단위로 막는다 — grief.ts 5절 2 L1)', () => {
    expect(objectCandidates(v3.STILL_SENSE)).toEqual([]);
  });
  it('후보 = 이음 표 순서 그대로, 그 밖 말결은 표에서 나온다', () => {
    expect(objectCandidates('home.in.sweet')).toEqual(SENSE_OBJECTS['home.in.sweet']);
    expect(objectCandidates('home.in.sweet').length).toBeGreaterThan(3);
  });
  it('같은 말결 여러 사물: 같은 시드 = 같은 사물(결정론), 시드가 다르면 후보 안에서 고루 나뉜다', () => {
    const c = objectCandidates('home.in.sweet');
    expect(pickObject('home.in.sweet', 123)).toBe(pickObject('home.in.sweet', 123));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => pickObject('home.in.sweet', i * 2654435761)));
    expect(seen.size).toBe(c.length);
    for (const o of seen) expect(c).toContain(o);
  });
  it('후보가 막히면(blocked) 다음 후보로 돌고, 모두 막히면 null', () => {
    const c = objectCandidates('bright.in.joy');
    const first = pickObject('bright.in.joy', 7)!;
    const next = pickObject('bright.in.joy', 7, (o) => o === first)!;
    expect(next).not.toBe(first);
    expect(c).toContain(next);
    expect(pickObject('bright.in.joy', 7, () => true)).toBeNull();
  });
});

describe('배치 규칙(assignObjects)', () => {
  const day = (night: number, sense: string | null, seed = night * 7919) => ({ night, sense, seed });

  it('같은 입력 = 같은 결과, 입력 순서와 무관(night 순으로 센다)', () => {
    const days = Array.from({ length: 28 }, (_, i) => day(i + 1, SENSE_IDS[(i * 5) % 48]!));
    const a = assignObjects(days);
    const b = assignObjects([...days].reverse());
    expect([...a]).toEqual([...b]);
  });
  it('한 두루마리(28밤)에 같은 사물은 최대 2번 — 늘 같은 말결(기쁨)만 써도', () => {
    const days = Array.from({ length: 28 }, (_, i) => day(i + 1, 'bright.in.joy'));
    const m = assignObjects(days);
    const cnt = new Map<string, number>();
    for (const o of m.values()) if (o) cnt.set(o, (cnt.get(o) ?? 0) + 1);
    expect(Math.max(...cnt.values())).toBeLessThanOrEqual(OBJECT_MAX_SAME);
    expect(OBJECT_MAX_SAME).toBe(2);
    // 후보가 모자라면 사물을 거른다(null) — 후보 수 × 2를 넘는 밤은 사물 0
    const placed = [...m.values()].filter(Boolean).length;
    expect(placed).toBeGreaterThan(0);
    expect(placed).toBeLessThanOrEqual(objectCandidates('bright.in.joy').length * 2);
  });
  it('둥근 과일·견과 계열은 이레 그림(7밤)·두루마리(28밤) 한 화면에 최대 2개 — 단것만 써도', () => {
    const days = Array.from({ length: 28 }, (_, i) => day(i + 1, 'home.in.sweet', (i + 3) * 40503));
    const m = assignObjects(days);
    expect(OBJECT_MAX_FRUIT).toBe(2);
    const fruitAll = [...m.values()].filter((o) => o && isRoundFruit(o));
    expect(fruitAll.length).toBeLessThanOrEqual(2);
    for (let w = 0; w < 4; w++) {
      const f = [...m].filter(([n, o]) => n > w * 7 && n <= w * 7 + 7 && o && isRoundFruit(o));
      expect(f.length).toBeLessThanOrEqual(2);
    }
  });
  it('이레 한 창(7밤)만 보면 과일 2개, 같은 사물 2번이 한계 — 이레 그림 한 장', () => {
    const days = Array.from({ length: 7 }, (_, i) => day(i + 1, 'home.in.sweet', 1000 + i));
    const m = assignObjects(days);
    const f = [...m.values()].filter((o) => o && isRoundFruit(o));
    expect(f.length).toBeLessThanOrEqual(2);
  });
  it('애도·고요·말 없음인 밤은 사물 0이고 그 밤은 횟수를 쓰지 않는다', () => {
    const days = [day(1, 'kin.in.family'), day(2, 'warm.in.still'), day(3, null), day(4, 'nature.in.rain')];
    const m = assignObjects(days);
    expect(m.get(1)).toBeNull();
    expect(m.get(2)).toBeNull();
    expect(m.get(3)).toBeNull();
    expect(m.get(4)).not.toBeNull();
  });
  it('애도 날 표시(grief)가 켜져 있으면 말결과 상관없이 0', () => {
    const m = assignObjects([{ ...day(1, 'nature.in.rain'), grief: true }]);
    expect(m.get(1)).toBeNull();
  });
});

describe('카드 차림·몽망이 값에 오늘 사물이 실린다', () => {
  const card = (night: number) => ({ night, flowSeed: night * 31 + 5 });
  it('cardScenesFrom: 말결을 주면 object가 실리고(결정론), 애도 날은 null, 말결을 안 주면 늘 null(옛 호출)', () => {
    const cards = Array.from({ length: 10 }, (_, i) => card(i + 1));
    const sense = (c: { night: number }) => (c.night === 4 ? 'kin.in.family' : 'nature.in.rain');
    const grief = (c: { night: number }) => c.night === 4;
    const a = v3.cardScenesFrom(cards, grief, sense);
    expect(v3.cardScenesFrom(cards, grief, sense)).toEqual(a);
    expect(a.get(4)!.object).toBeNull();
    expect(a.get(1)!.object).not.toBeNull();
    for (const sc of v3.cardScenesFrom(cards, grief).values()) expect(sc.object).toBeNull();
  });
  it('cardScenesFrom: 두루마리 배치 규칙이 카드 장면에도 지켜진다(같은 사물 ≤ 2, 과일 ≤ 2)', () => {
    const cards = Array.from({ length: 28 }, (_, i) => card(i + 1));
    const m = v3.cardScenesFrom(cards, () => false, () => 'home.in.sweet');
    const objs = [...m.values()].map((s) => s.object).filter((o): o is string => !!o);
    expect(objs.filter(isRoundFruit).length).toBeLessThanOrEqual(2);
    for (const o of new Set(objs)) expect(objs.filter((x) => x === o).length).toBeLessThanOrEqual(2);
  });
  it('cardMongSpec: 평소 카드는 object를 싣고, 애도 날은 object가 있어도 null, 공유 카드는 늘 null(G4)', () => {
    const base = { grief: false, wash: null, bg: null };
    expect(cardMongSpecOf('dream', { ...base, object: 'persimmon' }).object).toBe('persimmon');
    expect(cardMongSpecOf('dream', { ...base }).object).toBeNull();
    expect(cardMongSpecOf('dream', { grief: true, wash: 0, bg: null, object: 'persimmon' }).object).toBeNull();
    expect(cardMongSpecOf('share', { ...base, object: 'persimmon' }).object).toBeNull();
    expect(cardMongSpecOf('dream', { ...base, object: 'kite' })).toBe(cardMongSpecOf('dream', { ...base, object: 'kite' }));
    expect(cardMongSpecOf('dream', { ...base, object: 'kite' })).not.toBe(cardMongSpecOf('dream', { ...base, object: 'bell' }));
  });
});
