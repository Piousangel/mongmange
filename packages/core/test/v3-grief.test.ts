// 애도 판정(12-02 팀 결정 '애도 날 꿈 카드 15%', c2-revise/grief-design.md 2절): 그날 쓴 말이 '사람·관계'(사전 범주 kin)인가.
// 저장된 말결만 본다(쓴 글자는 판정 직후 버림 — R8). 애매하면 애도 쪽(griefLean). 판정은 세이브·업로드·핑에 남지 않는다.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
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
    expect(ja.replace(/"sense":"[^"]+"/g, '').length).toBe(v3.serializeV3(b.state, 1).replace(/"sense":"[^"]+"/g, '').length);
  });
});
