// 사물 48종(DS-1 objects48, 블라인드 3차 통과) — 말결 → 사물 이음 표·덮음률·결정론 선택·배치 규칙·금지 소재.
// 원문: docs/design/objects48/README.md 7·8절, 규칙: d-decision/README.md 100·102행(한 두루마리에 같은 사물 최대 2번).
import { describe, expect, it } from 'vitest';
import EN_JSON from '../src/v3/data/en-sample.json';
import KO_JSON from '../src/v3/data/ko-sample.json';
import { cardMongSpec as cardMongSpecOf, v3 } from '../src/index';

const {
  OBJECT_IDS, OBJECT_SENSES, OBJECT_POOL_IDS, OBJECT_POOL_SENSES, EXCLUDED_OBJECT_IDS_1_0, WITHHELD_OBJECT_LINKS, OBJECT_RULES_REV, SENSE_OBJECTS, SENSE_IDS, ROUND_FRUIT_IDS, FORBIDDEN_OBJECT_IDS, FORBIDDEN_OBJECT_WORDS, OBJECT_MAX_SAME, OBJECT_MAX_FRUIT,
  STILL_POOL_IDS, NEUTRAL_POOL_IDS, NEUTRAL_MAX_PER_SCROLL, objectCandidates, pickObject, assignObjects, assignObjectsDetailed, isRoundFruit,
} = { ...v3 };

describe('사물 48종 이음 표', () => {
  it('사물 48종, 중복 없음, 이음 표의 말결은 모두 사전 48칸 안', () => {
    expect(OBJECT_IDS).toHaveLength(48);
    expect(new Set(OBJECT_IDS).size).toBe(48);
    expect(Object.keys(OBJECT_SENSES).sort()).toEqual([...OBJECT_IDS].sort());
    for (const id of OBJECT_IDS) for (const s of OBJECT_SENSES[id]!) expect(SENSE_IDS, `${id} → ${s}`).toContain(s);
  });
  it('덮음률: 이음 표가 빈 말결은 그리움(중립 풀행)뿐, 후보(objectCandidates)로 보면 애도 5말결 밖 43칸 전부 ≥ 1', () => {
    const empty = SENSE_IDS.filter((s) => (SENSE_OBJECTS[s] ?? []).length === 0);
    expect(empty).toEqual(['low.out.longing']);
  });
  it('사물이 하나뿐인 말결: README 7절의 다섯(고마움·답답·외로움·슬픔·털 동물) + 위기 인접 이음을 뺀 셋(걱정·무서움·서운함 — 우산·베개로 남는다) + 연 제외로 짜증(spiky.out.irritated). 그리움은 이음 0(중립 풀행)', () => {
    const one = SENSE_IDS.filter((s) => SENSE_OBJECTS[s]!.length === 1).sort();
    expect(one).toEqual(['kin.out.furry', 'low.in.sad', 'low.out.hurt', 'low.out.lonely', 'spiky.in.scared', 'spiky.in.stuffy', 'spiky.in.worry', 'spiky.out.irritated', 'warm.out.thanks']);
    expect(SENSE_OBJECTS['low.out.longing']).toEqual([]);
  });
  it('이음 표는 사물 → 말결과 거꾸로 같다(한쪽만 고치지 못한다) — 풀 기준(OBJECT_POOL_SENSES)', () => {
    for (const s of SENSE_IDS) for (const o of SENSE_OBJECTS[s]!) expect(OBJECT_POOL_SENSES[o]).toContain(s);
    const n = Object.values(OBJECT_POOL_SENSES).reduce((a, x) => a + x.length, 0);
    expect(Object.values(SENSE_OBJECTS).reduce((a, x) => a + x.length, 0)).toBe(n);
  });
  it('둥근 과일·견과 계열은 감·귤·군밤·도토리·수박·군고구마·호박이고 모두 48종 안', () => {
    expect([...ROUND_FRUIT_IDS].sort()).toEqual(['acorn', 'persimmon', 'pumpkin', 'roast-chestnuts', 'sweet-potato', 'tangerine', 'watermelon']);
    for (const id of ROUND_FRUIT_IDS) expect(OBJECT_IDS).toContain(id);
    expect(isRoundFruit('persimmon')).toBe(true);
    expect(isRoundFruit('kite')).toBe(false);
  });
});

describe('1.0 사물 풀(QA-3 검수 2026-12-08) — 감 제외·팽이 복귀(K4 교체), 위기 인접 이음 제거', () => {
  it('감은 풀·후보·이음에서 0이지만 에셋 목록(OBJECT_IDS 48)에는 남는다', () => {
    expect([...EXCLUDED_OBJECT_IDS_1_0].sort()).toEqual(['kite', 'persimmon']);
    expect(OBJECT_IDS).toHaveLength(48);
    expect(OBJECT_POOL_IDS).toHaveLength(46);
    expect(OBJECT_POOL_IDS).toContain('top');
    for (const id of EXCLUDED_OBJECT_IDS_1_0) {
      expect(OBJECT_POOL_IDS).not.toContain(id);
      expect(OBJECT_POOL_SENSES[id]).toBeUndefined();
      for (const s of SENSE_IDS) expect(SENSE_OBJECTS[s], `${s} ⊅ ${id}`).not.toContain(id);
    }
  });
  it('위기 인접 이음 제거: letter-plain 그리움·서운함, scarf 그리움, lamp-door 걱정·무서움 — 원본 표(README)엔 그대로, 풀에선 빠짐', () => {
    expect(WITHHELD_OBJECT_LINKS).toEqual({ 'letter-plain': ['low.out.longing', 'low.out.hurt'], 'scarf': ['low.out.longing'], 'shell': ['low.out.longing'], 'lamp-door': ['spiky.in.worry', 'spiky.in.scared'] });
    expect(SENSE_OBJECTS['low.out.longing']).toEqual([]); // 그리움 = 중립 풀행(아래 시험)
    expect(SENSE_OBJECTS['low.out.hurt']).toEqual(['umbrella']);
    expect(SENSE_OBJECTS['spiky.in.worry']).toEqual(['umbrella']);
    expect(SENSE_OBJECTS['spiky.in.scared']).toEqual(['pillow']);
    expect(OBJECT_POOL_SENSES['letter-plain']).toEqual(['bright.out.welcome', 'warm.out.thanks', 'home.out.thing']);
    expect(OBJECT_SENSES['letter-plain']).toContain('low.out.hurt');
  });
  it('말결마다 사물 후보가 0이 되는 말결이 없다(애도 말결 제외 — 그 밖 43칸 전부 ≥ 1), low.*·spiky.in.worry/scared 허용 목록 고정', () => {
    for (const s of SENSE_IDS) if (!['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby'].includes(s)) expect(objectCandidates(s).length, s).toBeGreaterThan(0);
    const low = SENSE_IDS.filter((s) => s.startsWith('low.') || s === 'spiky.in.worry' || s === 'spiky.in.scared');
    const allowed = new Set<string>();
    for (const s of low) for (const o of SENSE_OBJECTS[s]!) allowed.add(o);
    expect([...allowed].sort()).toEqual(['acorn', 'bell', 'leaf', 'pillow', 'quilt', 'raincloud', 'shell', 'umbrella', 'yarn-ball']);
    for (const id of ['letter-plain', 'scarf']) for (const s of ['low.out.longing', 'low.out.hurt']) expect(OBJECT_POOL_SENSES[id], `${id} ⊅ ${s}`).not.toContain(s);
  });
  it('그리움(low.out.longing) = 애도 아님·중립 풀: 판정 no, 후보 = 중립 풀 4종, 카드도 애도 아님, 사전의 그리움 말 전체(ko·en) 순회, 28밤 내내 풀 사물·사물 0 밤 0', () => {
    expect(v3.griefJudge('low.out.longing')).toBe('no');
    expect(v3.isGriefSense('low.out.longing')).toBe(false);
    expect(objectCandidates('low.out.longing')).toEqual(NEUTRAL_POOL_IDS);
    for (const lang of ['ko', 'en'] as const) {
      const entries = (lang === 'ko' ? KO_JSON : EN_JSON as unknown as { entries: { lemma: string; forms: string[]; sense: string }[] }).entries.filter((e) => e.sense === 'low.out.longing');
      expect(entries.length, lang).toBe(lang === 'ko' ? 62 : 3); // ko 5 → 13 → 22 → 31 → 40 → 51 → 62: K1 첫 묶음(12-18) 그리움 8개, 둘째 묶음 9개, 셋째 묶음 9개, 넷째 묶음 9개, 다섯째 묶음 11개, 여섯째 묶음 11개 추가
      for (const e of entries) for (const w of [e.lemma, ...e.forms]) {
        const sense = v3.storedWordOf(v3.interpretWord(w, lang)).sense;
        if (sense !== 'low.out.longing') continue; // 다른 결로 읽히는 활용형은 건너뜀
        expect(v3.griefJudge(sense), w).toBe('no');
        expect(NEUTRAL_POOL_IDS, w).toContain(assignObjects([{ night: 1, sense, seed: 5 }]).get(1));
      }
    }
    const m = assignObjectsDetailed(Array.from({ length: 28 }, (_, i) => ({ night: i + 1, sense: 'low.out.longing', seed: (i + 1) * 104729 })));
    expect([...m.values()].every((p) => p.pool && p.id !== null && NEUTRAL_POOL_IDS.includes(p.id))).toBe(true);
    for (const id of ['scarf', 'shell', 'letter-plain']) expect([...m.values()].some((p) => p.id === id)).toBe(false);
  });
  it('규칙 판 번호 2', () => {
    expect(OBJECT_RULES_REV).toBe(2);
  });
  it('어떤 말결·시드로 28밤을 돌려도 감·팽이는 한 번도 안 나온다', () => {
    for (const s of SENSE_IDS) for (let k = 0; k < 20; k++) {
      const m = assignObjects(Array.from({ length: 28 }, (_, i) => ({ night: i + 1, sense: s, seed: (k * 97 + i) * 2654435761 })));
      for (const o of m.values()) expect(EXCLUDED_OBJECT_IDS_1_0, `${s}`).not.toContain(o);
    }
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
  it('애도 말결(사람·관계·반려·아기)·부르기·모르는 말·말 없음 = 말에서 나온 후보 0(배정기가 부르기·모르는 말·말 없음을 중립 풀로 채운다)', () => {
    for (const s of ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby', 'x.call', 'x.unknown', null]) expect(objectCandidates(s), String(s)).toEqual([]);
  });
  it('고요(위기 날 저장값·곁 대답·평범한 고요 날)는 말과 무관한 중립 풀 — 3~4종, 48종 안, 이별·밤·물 계열 없음, 이음 표 후보와 별개', () => {
    const pool = objectCandidates(v3.STILL_SENSE);
    expect(pool).toEqual(['teacup', 'sprout', 'hanok-house', 'beanie']);
    expect(pool).not.toContain('leaf'); // 나뭇잎은 일반 사물로만(QA-3 L-5)
    expect(pool.length).toBeGreaterThanOrEqual(3);
    expect(pool.length).toBeLessThanOrEqual(4);
    for (const id of pool) {
      expect(OBJECT_IDS).toContain(id);
      expect(['quilt', 'leaf', 'crescent', 'star', 'raincloud', 'umbrella', 'shell', 'hand-fan', 'snowflake', 'letter-plain', 'bell', 'kite', 'watering-can']).not.toContain(id);
    }
  });
  it('위기 날과 평범한 고요 날은 같은 경로: 입력이 말결(고요)·시드뿐이라 위기 정보가 사물 고르기에 들어갈 자리가 없다 — 같은 시드 = 같은 사물, 시드만 사물을 가른다', () => {
    // 위기 판정은 저장하지 않는다(Word에 플래그 없음 — grief.ts R2). 두 날 모두 sense = STILL_SENSE로 들어와 같은 함수를 지난다
    expect(pickObject(v3.STILL_SENSE, 4242)).toBe(pickObject(v3.STILL_SENSE, 4242));
    const seen = new Set(Array.from({ length: 200 }, (_, i) => pickObject(v3.STILL_SENSE, i * 2654435761)));
    expect([...seen].sort()).toEqual([...STILL_POOL_IDS].sort());
    const m = assignObjects([{ night: 1, sense: v3.STILL_SENSE, seed: 9 }, { night: 2, sense: v3.STILL_SENSE, seed: 9 }]);
    // 같은 시드여도 직전 고요 날과 다른 풀 사물(순환) — 둘 다 풀 안, 사물 있음
    expect(STILL_POOL_IDS).toContain(m.get(1));
    expect(STILL_POOL_IDS).toContain(m.get(2));
    expect(m.get(2)).not.toBe(m.get(1));
    // 함수 모양: 말결 하나와 시드만 받는다 — 위기 신호를 실을 인자가 없다
    expect(pickObject.length).toBeLessThanOrEqual(3);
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

describe('배치 규칙(assignObjects) — 사물 0 밤은 애도 날뿐', () => {
  const day = (night: number, sense: string | null, seed = night * 7919) => ({ night, sense, seed });
  const mix = (n: number, f: (i: number) => string | null) => Array.from({ length: n }, (_, i) => day(i + 1, f(i), (i + 1) * 104729));
  const detailed = (days: ReturnType<typeof mix>) => assignObjectsDetailed(days);

  it('같은 입력 = 같은 결과, 입력 순서와 무관(night 순으로 센다)', () => {
    const days = mix(28, (i) => SENSE_IDS[(i * 5) % 48]!);
    expect([...assignObjects(days)]).toEqual([...assignObjects([...days].reverse())]);
  });
  it('슬퍼만 28밤(후보 1개 말결) → 사물 0 밤 0, 말에서 나온 슬픔 사물은 두루마리 ≤ 2, 나머지는 중립 풀', () => {
    const m = detailed(mix(28, () => 'low.in.sad'));
    const picks = [...m.values()];
    expect(picks.every((p) => p.id !== null)).toBe(true);
    expect(picks.filter((p) => !p.pool && p.id === 'raincloud').length).toBeLessThanOrEqual(OBJECT_MAX_SAME);
    expect(picks.filter((p) => p.pool).length).toBeGreaterThanOrEqual(26);
    for (const p of picks.filter((x) => x.pool)) expect(NEUTRAL_POOL_IDS).toContain(p.id);
  });
  it('어떤 말결 하나만 28밤 써도(48가지) 사물 0 밤 0', () => {
    for (const s of SENSE_IDS) {
      const m = assignObjects(mix(28, () => s));
      const isGrief = ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby'].includes(s);
      expect([...m.values()].every((o) => (o === null) === isGrief), s).toBe(true);
    }
  });
  it('말에서 나온 사물: 두루마리 같은 사물 ≤ 2, 이레 창 ≤ 2 — 기쁨만 써도', () => {
    const m = detailed(mix(28, () => 'bright.in.joy'));
    const word = [...m].filter(([, p]) => !p.pool);
    const cnt = new Map<string, number>();
    for (const [, p] of word) cnt.set(p.id!, (cnt.get(p.id!) ?? 0) + 1);
    expect(Math.max(...cnt.values())).toBeLessThanOrEqual(OBJECT_MAX_SAME);
    expect(OBJECT_MAX_SAME).toBe(2);
    for (let w = 0; w < 4; w++) {
      const c = new Map<string, number>();
      for (const [n, p] of word) if (n > w * 7 && n <= w * 7 + 7) c.set(p.id!, (c.get(p.id!) ?? 0) + 1);
      for (const v of c.values()) expect(v).toBeLessThanOrEqual(2);
    }
    expect([...m.values()].every((p) => p.id !== null)).toBe(true);
  });
  it('둥근 과일·견과는 말에서 나온 것이 이레 창·두루마리 한 화면에 ≤ 2 — 단것만 써도', () => {
    const m = detailed(mix(28, () => 'home.in.sweet'));
    const fruit = [...m].filter(([, p]) => !p.pool && isRoundFruit(p.id!));
    expect(OBJECT_MAX_FRUIT).toBe(2);
    expect(fruit.length).toBeLessThanOrEqual(2);
    expect([...m.values()].every((p) => p.id !== null)).toBe(true);
  });
  it('이레 한 창(7밤)만: 과일 ≤ 2, 같은 사물(말에서) ≤ 2', () => {
    const m = detailed(Array.from({ length: 7 }, (_, i) => day(i + 1, 'home.in.sweet', 1000 + i)));
    expect([...m.values()].filter((p) => !p.pool && p.id && isRoundFruit(p.id)).length).toBeLessThanOrEqual(2);
  });
  it('고요 날 = 중립 풀: 직전 밤과 같은 사물 금지, 고요만 28밤이면 모두 사물이 있고 풀 각 ≤ 4가 넘치면 가장 덜 쓴 것이 돈다', () => {
    const m = assignObjects(mix(28, () => v3.STILL_SENSE));
    const seq = [...m.values()] as string[];
    expect(NEUTRAL_MAX_PER_SCROLL).toBe(4);
    for (const o of seq) expect(NEUTRAL_POOL_IDS).toContain(o);
    for (let i = 1; i < seq.length; i++) expect(seq[i], `night ${i + 1}`).not.toBe(seq[i - 1]);
    const cnt = new Map<string, number>();
    for (const o of seq) cnt.set(o, (cnt.get(o) ?? 0) + 1);
    expect(Math.max(...cnt.values()) - Math.min(...cnt.values())).toBeLessThanOrEqual(1); // 28 = 7×4, 고루
    expect([...assignObjects(mix(28, () => v3.STILL_SENSE))]).toEqual([...m]);
  });
  it('고요 첫 16밤은 풀 각 정확히 ≤ 4(넘치기 전)', () => {
    const seq = [...assignObjects(mix(16, () => v3.STILL_SENSE)).values()] as string[];
    const cnt = new Map<string, number>();
    for (const o of seq) cnt.set(o, (cnt.get(o) ?? 0) + 1);
    expect(Math.max(...cnt.values())).toBeLessThanOrEqual(4);
  });
  it('고요 시드가 어떻게 와도(200가지 달) 28밤 모두 사물이 있고 직전과 같지 않다', () => {
    for (let k = 0; k < 200; k++) {
      const seq = [...assignObjects(Array.from({ length: 28 }, (_, i) => day(i + 1, v3.STILL_SENSE, (k * 31 + i) * 2654435761))).values()];
      expect(seq.every(Boolean), `달 ${k}`).toBe(true);
      for (let i = 1; i < seq.length; i++) expect(seq[i]).not.toBe(seq[i - 1]);
    }
  });
  it('고요·마실 것 번갈아 28밤 → 말에서 나온 사물은 같은 사물 ≤ 2, 사물 0 밤 0, 직전과 같은 풀 사물 없음', () => {
    const m = detailed(mix(28, (i) => (i % 2 === 0 ? v3.STILL_SENSE : 'home.in.drink')));
    const picks = [...m.values()];
    expect(picks.every((p) => p.id !== null)).toBe(true);
    const cnt = new Map<string, number>();
    for (const p of picks) if (!p.pool) cnt.set(p.id!, (cnt.get(p.id!) ?? 0) + 1);
    for (const v of cnt.values()) expect(v).toBeLessThanOrEqual(OBJECT_MAX_SAME);
    for (let i = 1; i < picks.length; i++) if (picks[i]!.pool) expect(picks[i]!.id).not.toBe(picks[i - 1]!.id);
  });
  it('애도 날만 사물 0: 애도 말결·grief 표시 모두, 그 밤은 횟수를 쓰지 않고 다음 밤은 직전 제약이 없다', () => {
    const m = assignObjects([day(1, 'kin.in.family'), { ...day(2, 'nature.in.rain'), grief: true }, day(3, null), day(4, v3.STILL_SENSE), day(5, 'nature.in.rain')]);
    expect(m.get(1)).toBeNull();
    expect(m.get(2)).toBeNull();
    expect(NEUTRAL_POOL_IDS).toContain(m.get(3));
    expect(NEUTRAL_POOL_IDS).toContain(m.get(4));
    expect(m.get(5)).not.toBeNull();
  });
  it('부르기·모르는 말·말 없음도 중립 풀(사물 0 밤 금지)', () => {
    for (const s of ['x.call', 'x.unknown', null]) expect(NEUTRAL_POOL_IDS, String(s)).toContain(assignObjects([day(1, s)]).get(1));
  });
});

describe('카드 차림·몽망이 값에 오늘 사물이 실린다', () => {
  const card = (night: number) => ({ night, flowSeed: night * 31 + 5 });
  it('cardScenesFrom: 말결을 주면 object가 실리고(결정론), 애도 날만 null, 말결을 안 주면(말 없음) 중립 풀', () => {
    const cards = Array.from({ length: 10 }, (_, i) => card(i + 1));
    const sense = (c: { night: number }) => (c.night === 4 ? 'kin.in.family' : 'nature.in.rain');
    const grief = (c: { night: number }) => c.night === 4;
    const a = v3.cardScenesFrom(cards, grief, sense);
    expect(v3.cardScenesFrom(cards, grief, sense)).toEqual(a);
    expect(a.get(4)!.object).toBeNull();
    for (const [n, sc] of a) if (n !== 4) expect(sc.object, `night ${n}`).not.toBeNull();
    for (const [n, sc] of v3.cardScenesFrom(cards, grief)) expect(sc.object === null, `night ${n}`).toBe(n === 4);
  });
  it('슬퍼만 28밤 카드 → 애도 아닌 밤은 모두 사물이 있다(카드 장면 경로)', () => {
    const m = v3.cardScenesFrom(Array.from({ length: 28 }, (_, i) => card(i + 1)), () => false, () => 'low.in.sad');
    expect([...m.values()].every((s) => s.object !== null)).toBe(true);
  });
  it('고요·마실 것 번갈아 28밤 카드 → 사물 0 밤 0, 말에서 나온 찻잔 등 같은 사물 ≤ 2', () => {
    const m = v3.cardScenesFrom(Array.from({ length: 28 }, (_, i) => card(i + 1)), () => false, (c) => (c.night % 2 === 0 ? v3.STILL_SENSE : 'home.in.drink'));
    expect([...m.values()].every((s) => s.object !== null)).toBe(true);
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
  it('cardMongScene: v3 바탕 카드는 plain(옛 꿈 모티프 끔 — 사물 하나만), 바탕 없는 옛 카드는 그대로', async () => {
    const { cardMongScene, dreamBgSpec } = await import('../src/index');
    const bg = dreamBgSpec('field', 1);
    expect(cardMongScene(cardMongSpecOf('dream', { grief: false, bg, object: 'bell' }), '4:5', 0).plain).toBe(true);
    expect(cardMongScene(cardMongSpecOf('dream', { grief: false }), '4:5', 0).plain).toBe(false);
  });
});

// V58 처음 만난 사물 알아봄: 이 아이의 밤에서 말로 처음 나온 사물이 그날 아침에 놓일 때만 참. 저장 칸 없이 카드·말결로 다시 센다
describe('V58 첫 사물 알아봄(firstObjectNightsFrom)', () => {
  const card = (night: number) => ({ night, flowSeed: night * 31 + 5 });
  const cards = (n: number) => Array.from({ length: n }, (_, i) => card(i + 1));
  const never = () => false;
  // 후보가 하나뿐이고 중립 풀이 아닌 말결(같은 말결 = 늘 같은 사물)
  const oneSense = SENSE_IDS.find((s) => SENSE_OBJECTS[s]!.length === 1 && !v3.isGriefSense(s) && s !== v3.STILL_SENSE && !v3.NEUTRAL_ONLY_SENSES.includes(s) && !NEUTRAL_POOL_IDS.includes(SENSE_OBJECTS[s]![0]!))!;
  const otherSense = SENSE_IDS.find((s) => SENSE_OBJECTS[s]!.length === 1 && s !== oneSense && !v3.isGriefSense(s) && s !== v3.STILL_SENSE && !v3.NEUTRAL_ONLY_SENSES.includes(s) && SENSE_OBJECTS[s]![0] !== SENSE_OBJECTS[oneSense]![0] && !NEUTRAL_POOL_IDS.includes(SENSE_OBJECTS[s]![0]!))!;

  it('처음 나온 말 사물 → 그 밤에 한 번', () => {
    const m = v3.firstObjectNightsFrom(cards(1), never, () => oneSense);
    expect([...m]).toEqual([[1, SENSE_OBJECTS[oneSense]![0]]]);
  });
  it('같은 사물이 두 번째로 나오면 없음(첫 밤만 한 번)', () => {
    const m = v3.firstObjectNightsFrom(cards(3), never, () => oneSense);
    expect([...m.keys()]).toEqual([1]);
  });
  it('다른 사물이 처음 나오는 밤에는 다시 한 번', () => {
    const m = v3.firstObjectNightsFrom(cards(3), never, (c) => (c.night === 3 ? otherSense : oneSense));
    expect([...m.keys()]).toEqual([1, 3]);
  });
  it('중립 풀(고요·그리움·말 없음) 밤은 없음', () => {
    for (const sense of [v3.STILL_SENSE, 'low.out.longing', null]) expect(v3.firstObjectNightsFrom(cards(5), never, () => sense).size, String(sense)).toBe(0);
  });
  it('애도 날은 없음(그 날 말 사물이 있어도 사물 0 — 애도 뒤 같은 사물은 첫 만남으로 센다)', () => {
    const m = v3.firstObjectNightsFrom(cards(3), (c) => c.night === 1, () => oneSense);
    expect([...m.keys()]).toEqual([2]);
  });
  it('중립 풀로 이미 놓였던 사물이 나중에 말로 나오면 이미 본 것 — 없음', () => {
    const poolObj = NEUTRAL_POOL_IDS[0]!;
    const wordSense = SENSE_IDS.find((s) => SENSE_OBJECTS[s]!.includes(poolObj) && SENSE_OBJECTS[s]!.length === 1);
    if (!wordSense) return; // 풀 사물이 하나뿐 이음인 말결이 없으면 해당 없음
    const m = v3.firstObjectNightsFrom(cards(8), never, (c) => (c.night === 8 ? wordSense : v3.STILL_SENSE));
    const seenInPool = [...v3.assignObjects(cards(8).map((c) => ({ night: c.night, sense: c.night === 8 ? wordSense : v3.STILL_SENSE, seed: v3.cardObjectSeed(c) }))).values()].slice(0, 7).includes(poolObj);
    expect(m.has(8)).toBe(!seenInPool);
  });
  it('결정론: 같은 입력이면 같은 결과', () => {
    const f = () => v3.firstObjectNightsFrom(cards(12), (c) => c.night === 6, (c) => (c.night % 3 === 0 ? otherSense : oneSense));
    expect(f()).toEqual(f());
  });
  it('firstObjectOf: 저장된 말(strokes·words)로 이 아침 카드를 센다 — 첫 말 사물은 id, 둘째 같은 사물은 null, 애도 말(사람·관계)은 null', () => {
    const word = (day: number, sense: string) => ({ strokeId: `s${day}`, sense });
    const mk = (words: { strokeId: string; sense: string }[]) =>
      ({ sim: { strokes: words.map((w) => ({ id: w.strokeId, day: Number(w.strokeId.slice(1)) })), cards: [] as unknown[] }, v3: { words } }) as unknown as Parameters<typeof v3.firstObjectOf>[0];
    const s = mk([word(0, oneSense), word(1, oneSense), word(2, 'kin.in.family')]);
    const id = SENSE_OBJECTS[oneSense]![0];
    (s.sim as { cards: unknown[] }).cards = [card(1), card(2), card(3)];
    expect(v3.firstObjectOf(s, card(1))).toBe(id);
    expect(v3.firstObjectOf(s, card(2))).toBeNull();
    expect(v3.firstObjectOf(s, card(3))).toBeNull();
  });
});
