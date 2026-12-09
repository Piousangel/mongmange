// 애도 판정(12-02 팀 결정 '애도 날 꿈 카드 15%', c2-revise/grief-design.md 2절): 그날 쓴 말이 '사람·관계'(사전 범주 kin)인가.
// 저장된 말결만 본다(쓴 글자는 판정 직후 버림 — R8). 애매하면 애도 쪽(griefLean). 판정은 세이브·업로드·핑에 남지 않는다.
import { describe, expect, it } from 'vitest';
import { DREAM_BG_IDS, griefBgSpec, sim, v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

type S = v3.V3State;
type E = v3.V3Event;

const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string, lang: v3.LexLang = 'ko'): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, lang)), lexVer: v3.LEX_VER, source: 'keyboard' });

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

/** d일째 저녁: 벼루 → (한 마디) → 연적 → 다음 날 아침 깸 → 꿈 꺼내기. 그 아침 카드를 돌려준다 */
function morning(s: S, d: number, text: string | null, raw = true): { state: S; card: sim.DreamCard } {
  const base = kst(11, 25 + d, 20);
  const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
  if (text !== null) ev.push({ type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: raw ? handStroke(d + 1) : [] });
  ev.push({ type: 'putToSleep', at: base + 2 * H }, { type: 'appBackground', at: base + 2 * H + 60_000 }, { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST });
  ev.push({ type: 'developCard', at: base + 12 * H + 5000 });
  const r = play(s, ev);
  const fx = r.effects.find((e) => e.type === 'cardDeveloped') as Extract<v3.V3Effect, { type: 'cardDeveloped' }> | undefined;
  expect(fx, '그 아침에 꿈 카드가 나온다').toBeDefined();
  return { state: r.state, card: fx!.card };
}

describe('말결 → 애도 판정', () => {
  it('사람·관계(kin.in 셋)·반려(kin.out.furry)·아기(kin.out.baby) = 애도, 야생 동물(kin.out.wing) = 아님(리뷰 H1)', () => {
    for (const s of ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby']) expect(v3.griefJudge(s), s).toBe('yes');
    expect(v3.griefJudge('kin.out.wing')).toBe('no');
  });
  it('사전 낱말: 할머니·친구·강아지·아기·grandma = 애도, 비·행복해·밥 = 아님', () => {
    for (const w of ['할머니', '친구', '강아지', '엄마', '아기']) expect(v3.griefJudge(v3.storedWordOf(v3.interpretWord(w, 'ko')).sense), w).toBe('yes');
    expect(v3.griefJudge(v3.storedWordOf(v3.interpretWord('grandma', 'en')).sense)).toBe('yes');
    for (const w of ['비', '행복해', '밥']) expect(v3.griefJudge(v3.storedWordOf(v3.interpretWord(w, 'ko')).sense), w).toBe('no');
  });
  it('고래·나비·펭귄·whale을 쓴 날은 애도가 아니다(사물 그대로)', () => {
    for (const w of ['고래', '나비', '펭귄']) expect(v3.griefJudge(v3.storedWordOf(v3.interpretWord(w, 'ko')).sense), w).toBe('no');
    expect(v3.griefJudge(v3.storedWordOf(v3.interpretWord('whale', 'en')).sense)).toBe('no');
  });
  it('말 없음·부르기 = 아님. 모르는 말은 아님(사람 이름 꼴은 글자가 없어 판정 불가 — grief-design 남은 질문 1)', () => {
    expect(v3.griefJudge(null)).toBe('no');
    expect(v3.griefJudge('x.call')).toBe('no');
    expect(v3.griefJudge('x.unknown')).toBe('no');
  });
  it('위기 날(저장값 = 고요)은 애도가 아니다 — 위기 규칙이 먼저(사물 0·빛 0), 애도 빛을 얹지 않는다', () => {
    const a = v3.interpretWord('죽고싶어', 'ko');
    expect(a.kind).toBe('stay');
    expect(v3.griefJudge(v3.storedWordOf(a).sense)).toBe('no');
  });
  it('이 빌드가 모르는 말결(새 사전 판의 결) = 애매 → 애도 쪽으로 기울임', () => {
    expect(v3.griefJudge('kin.out.newthing')).toBe('unsure');
    expect(v3.isGriefSense('kin.out.newthing')).toBe(true);
    expect(v3.griefJudge('nature.out.newthing')).toBe('no');
    expect(v3.griefJudge('zzz.in.newfamily')).toBe('unsure');
    expect(v3.isGriefSense('zzz.in.newfamily')).toBe(true);
    expect(v3.isGriefSense('nature.in.rain')).toBe(false);
  });
});

describe('아침 카드 → 그 카드의 말(전날 밤) → 애도', () => {
  it('할머니를 쓴 밤 뒤 아침 카드 = 애도, 다음 날 비를 쓴 아침 = 아님', () => {
    const a = morning(fresh(), 0, '할머니');
    expect(v3.cardWordOf(a.state, a.card)?.sense).toBe('kin.in.family');
    expect(v3.isGriefCard(a.state, a.card)).toBe(true);
    const b = morning(a.state, 1, '비');
    expect(v3.isGriefCard(b.state, b.card)).toBe(false);
    // 지난 카드는 지난 밤의 말로 판정(카드 생성 뒤 판정이 바뀌지 않는다 — 다시 그리지 않음)
    expect(v3.isGriefCard(b.state, a.card)).toBe(true);
  });
  it('고래를 쓴 밤 뒤 아침 카드는 애도 아님 → 평소 꿈 카드(사물 그대로)', () => {
    const a = morning(fresh(), 0, '고래');
    expect(v3.isGriefCard(a.state, a.card)).toBe(false);
  });
  it('건네기(점열 0개 획)로 쓴 말도 같다', () => {
    const a = morning(fresh(), 0, '친구', false);
    expect(v3.isGriefCard(a.state, a.card)).toBe(true);
  });
  it('말 없이 잔 밤의 아침은 아님(며칠 전 말을 끌어오지 않는다)', () => {
    const a = morning(fresh(), 0, '할머니');
    const b = morning(a.state, 1, null);
    expect(v3.cardWordOf(b.state, b.card)).toBeNull();
    expect(v3.isGriefCard(b.state, b.card)).toBe(false);
  });
});

describe('판정은 남지 않는다', () => {
  it('세이브·업로드에 애도 칸 없음(같은 말을 쓴 두 세이브의 차이는 말결뿐)', () => {
    const a = morning(fresh(), 0, '할머니');
    const b = morning(fresh(), 0, '비');
    const ja = v3.serializeV3(a.state, 1);
    expect(ja).not.toMatch(/grief|mourn|애도/i);
    expect(JSON.stringify(v3.uploadV3(a.state))).not.toMatch(/grief|mourn|애도/i);
    // C7: 기기 세이브의 cardObjects(고정된 사물 — 애도 카드는 id null)는 기기 전용 칸이라 빼고 센다. 업로드는 이 칸이 없어 그대로 같다(아래 둘째 줄)
    const noPins = (j: string) => j.replace(/,"cardObjects":\[[^\]]*\]/, '').replace(/"sense":"[^"]+"/g, '');
    expect(noPins(ja).length).toBe(noPins(v3.serializeV3(b.state, 1)).length);
    expect(JSON.stringify(v3.uploadV3(a.state)).replace(/"sense":"[^"]+"/g, '').length).toBe(JSON.stringify(v3.uploadV3(b.state)).replace(/"sense":"[^"]+"/g, '').length);
  });
});

// 12-02 팀 결정 '애도 바탕 = 1장 + 앱 담채 3변주': 잇따른 애도 날에는 같은 변주를 쓰지 않는다(카드 시드 + 전날 변주 제외).
// 변주는 저장된 카드·말결에서 다시 계산한다 — 세이브·업로드·핑에 새 칸 0.
describe('애도 담채 변주 고르기', () => {
  it('고르기 규칙: 결정론적(같은 시드 = 같은 변주), 피할 변주는 절대 나오지 않는다, 시드에 따라 셋 다 나온다', () => {
    const seen = new Set<number>();
    for (let seed = 0; seed < 200; seed++) {
      const w = v3.griefWashPick(seed, null);
      expect(v3.griefWashPick(seed, null)).toBe(w);
      seen.add(w);
      for (const avoid of [0, 1, 2] as const) expect(v3.griefWashPick(seed, avoid)).not.toBe(avoid);
    }
    expect([...seen].sort()).toEqual([0, 1, 2]);
  });
  it('애도 날이 잇따르면(앞 카드도 애도) 같은 변주가 이어지지 않는다 — 7일 내리 애도', () => {
    let s = fresh();
    const cards: sim.DreamCard[] = [];
    for (let d = 0; d < 7; d++) {
      const r = morning(s, d, ['할머니', '엄마', '친구', '강아지', '아기', '할머니', '엄마'][d]!);
      s = r.state;
      cards.push(r.card);
    }
    const washes = cards.map((c) => v3.cardGriefOf(s, c));
    for (const w of washes) expect(w.grief).toBe(true);
    for (let i = 1; i < washes.length; i++) expect(washes[i]!.wash, `${i}번째 아침`).not.toBe(washes[i - 1]!.wash);
    const all = v3.cardGriefNights(s);
    for (const c of cards) expect(all.get(c.night)).toEqual(v3.cardGriefOf(s, c));
    // 다시 계산해도 같다(지난 카드는 뒤 카드가 생겨도 바뀌지 않음 — 다시 그리지 않음)
    for (let i = 0; i < cards.length; i++) {
      const partial = { ...s, sim: { ...s.sim, cards: s.sim.cards.filter((c) => c.night <= cards[i]!.night) } };
      expect(v3.cardGriefOf(partial, cards[i]!)).toEqual(washes[i]);
    }
  });
  it('평소 날 = { grief: false, wash: null }, 사이에 평소 날이 끼면 앞 애도 변주를 피하지 않아도 된다(잇따름 아님)', () => {
    const a = morning(fresh(), 0, '비');
    expect(v3.cardGriefOf(a.state, a.card)).toEqual({ grief: false, wash: null });
    const b = morning(a.state, 1, '할머니');
    const g = v3.cardGriefOf(b.state, b.card);
    expect(g.grief).toBe(true);
    expect(g.wash).toBe(v3.griefWashPick(v3.griefWashSeed(b.card), null));
  });
  it('세이브·업로드에 변주 칸 없음(새 필드 0)', () => {
    const a = morning(fresh(), 0, '할머니');
    const b = morning(a.state, 1, '엄마');
    const j = v3.serializeV3(b.state, 1);
    expect(j).not.toMatch(/"(wash|variant)"|grief|담채/i);
    expect(JSON.stringify(v3.uploadV3(b.state))).not.toMatch(/"(wash|variant)"|grief|담채/i);
  });
});

// 12-02 2차 (가)·3차 (가): 꿈 바탕 3장 고르기 — 같은 바탕 이틀 잇따름 금지(반전 쌍 = 같은 바탕), 애도 다음 이틀 물가 제외, 애도 날 = 애도 바탕(변주).
describe('카드 바탕 고르기(cardScenes)', () => {
  const words = ['비', '고래', '밥', '할머니', '비', '나무', '바람', '엄마', '친구', '비', '밥', '고래', '나무', '바람', '비', '강아지', '밥', '비', '나무', '고래'];
  const play20 = () => {
    let s = fresh();
    const cards: sim.DreamCard[] = [];
    for (let d = 0; d < words.length; d++) {
      const r = morning(s, d, words[d]!);
      s = r.state;
      cards.push(r.card);
    }
    return { s, cards };
  };
  it('애도 카드 = 애도 바탕(그 변주), 평소 카드 = 꿈 바탕 셋 중 하나', () => {
    const { s, cards } = play20();
    const m = v3.cardScenes(s);
    for (const c of cards) {
      const sc = m.get(c.night)!;
      expect(sc.grief).toBe(v3.isGriefCard(s, c));
      if (sc.grief) expect(sc.bg).toBe(griefBgSpec(sc.wash!));
      else expect(DREAM_BG_IDS).toContain(sc.bg.id);
    }
    expect(new Set(cards.map((c) => m.get(c.night)!.bg.id)).size).toBeGreaterThanOrEqual(3);
  });
  it('같은 꿈 바탕이 이틀 잇따르지 않는다(반전 쌍도 같은 바탕으로 센다). 애도 바탕은 한 장이라 잇따르면 변주가 갈린다', () => {
    const { s, cards } = play20();
    const m = v3.cardScenes(s);
    for (let i = 1; i < cards.length; i++) {
      const a = m.get(cards[i - 1]!.night)!;
      const b = m.get(cards[i]!.night)!;
      if (a.grief && b.grief) expect(b.wash, `${i}`).not.toBe(a.wash);
      else expect(b.bg.id, `${i}`).not.toBe(a.bg.id);
    }
  });
  it('애도 카드 다음 아침부터 이틀은 물가·마당 흙이 없다', () => {
    const { s, cards } = play20();
    const m = v3.cardScenes(s);
    const griefNights = cards.filter((c) => m.get(c.night)!.grief).map((c) => c.night);
    expect(griefNights.length).toBeGreaterThanOrEqual(3);
    for (const c of cards) if (griefNights.some((g) => c.night - g >= 1 && c.night - g <= v3.SHORE_REST_AFTER_GRIEF)) expect(v3.REST_BG_AFTER_GRIEF).not.toContain(m.get(c.night)!.bg.id);
  });
  it('결정론: 다시 세도 같고, 지난 카드는 뒤 카드가 생겨도 바뀌지 않는다. cardSceneOf = cardScenes', () => {
    const { s, cards } = play20();
    const all = v3.cardScenes(s);
    expect(v3.cardScenes(s)).toEqual(all);
    for (let i = 0; i < cards.length; i++) {
      const partial = { ...s, sim: { ...s.sim, cards: s.sim.cards.filter((c) => c.night < cards[i]!.night) } };
      expect(v3.cardSceneOf(partial, cards[i]!)).toEqual(all.get(cards[i]!.night));
      expect(v3.cardSceneOf(s, cards[i]!)).toEqual(all.get(cards[i]!.night));
    }
  });
  it('세이브·업로드에 바탕 칸 없음(새 필드 0)', () => {
    const { s } = play20();
    const j = v3.serializeV3(s, 1);
    expect(j).not.toMatch(/"(bg|wash|variant|flip|cropDx)"|field|shore|grief|담채/i);
    expect(JSON.stringify(v3.uploadV3(s))).not.toMatch(/"(bg|wash|variant|flip|cropDx)"|field|shore|grief|담채/i);
  });
});

// QA-1 리뷰 M3: 규칙이 없으면 물가·마당 흙이 뽑힐 시드를 일부러 만들어 '애도 다음 이틀 제외'가 실제로 걸리는지 본다(제외를 끄는 변이가 잡혀야 함).
describe.each(['shore', 'yard'] as const)('애도 다음 이틀 %s 제외 — 강제 사례', (rid) => {
  /** 애도 카드 직후(앞 바탕 = 애도라 꿈 바탕 모두 후보)에 시드만으로는 그 바탕을 고르는 flowSeed들 */
  const seedsFor = (night: number) => {
    const out: number[] = [];
    for (let fs = 1; out.length < 20 && fs < 5000; fs++) if (DREAM_BG_IDS[v3.cardBgSeed({ night, flowSeed: fs }) % DREAM_BG_IDS.length] === rid) out.push(fs);
    return out;
  };
  it('제외 목록에 있다', () => {
    expect(v3.REST_BG_AFTER_GRIEF).toContain(rid);
  });
  it(`애도 다음 아침(1밤 뒤): 규칙이 없으면 ${rid}였을 시드 20개 모두 ${rid}가 아니다`, () => {
    const seeds = seedsFor(2);
    expect(seeds).toHaveLength(20);
    for (const fs of seeds) {
      const m = v3.cardScenesFrom([{ night: 1, flowSeed: 9 }, { night: 2, flowSeed: fs }], (c) => c.night === 1);
      expect(m.get(1)!.bg.id).toBe('grief');
      expect(m.get(2)!.bg.id, `flowSeed ${fs}`).not.toBe(rid);
    }
  });
  it(`2밤 뒤도 제외, 3밤 뒤에는 다시 ${rid}가 나올 수 있다`, () => {
    let two = 0;
    let three = 0;
    for (let fs = 1; fs < 400; fs++) {
      if (v3.cardScenesFrom([{ night: 1, flowSeed: 9 }, { night: 3, flowSeed: fs }], (c) => c.night === 1).get(3)!.bg.id === rid) two++;
      if (v3.cardScenesFrom([{ night: 1, flowSeed: 9 }, { night: 4, flowSeed: fs }], (c) => c.night === 1).get(4)!.bg.id === rid) three++;
    }
    expect(two).toBe(0);
    expect(three).toBeGreaterThan(30);
  });
});
