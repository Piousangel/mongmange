// 애도 판정(12-02 팀 결정 '애도 날 꿈 카드 몽망이 15%·비킴·한 단계 엷은 먹', docs/design/deliberation/2026-12-core3/c2-revise/grief-design.md 2절).
// '애도 날' = 그날 쓴 말이 사람·관계 말인 날. 사전의 kin 범주는 '사람·동물'이라 그대로 쓰지 않고 **명시 목록**으로 대조한다(리뷰 H1):
//   사람 호칭·관계(kin.in.family·friend·beloved) + 반려동물 일반어(kin.out.furry, grief-design 2절 ②) + 아기·조카(kin.out.baby — 사람이 섞여
//   '애매하면 애도 쪽'으로 병아리까지 감수). 야생 동물(kin.out.wing: 새·나비·고래·펭귄)은 범위 밖 = 아님. 감정 낱말은 넣지 않는다(G1).
// - 입력은 **저장된 말결**뿐이다(쓴 글자는 판정 직후 버림, R8). 그래서 '모르는 말 중 사람 이름 꼴'은 여기서 판정하지 않는다(grief-design 남은 질문 1).
// - 위기 날은 저장값이 고요(warm.in.still)라 이 판정은 '아님' — 위기 날에 **애도 볕을 얹지 않는다(빛 0)**까지만 보장한다.
//   위기 날 '사물 0'은 이 모듈 밖이다: 지금 카드 모티프는 말과 무관하고, 말-사물 연결(1.0 사물 48종)이 들어올 때 따로 막는다(grief-design 5절 2, 리뷰 L1).
// - 애매하면(이 빌드가 모르는 말결 — 새 사전 판의 kin 하위 결 등) 애도 쪽으로 기울인다(griefLean).
// - 판정은 저장·업로드·핑·공유물에 싣지 않는다. 카드를 그릴 때 그 카드의 말(전날 밤)로 계산한다 — 말결이 바뀌지 않으므로 다시 그려도 같다.
import type { DreamCard } from '../sim/types';
import { griefLean, type GriefWashId } from '../visual/cardMong';
import { STORED_SENSES, familyOf } from './lexicon';
import type { V3State, Word } from './state';

export type GriefJudge = 'yes' | 'no' | 'unsure';

/** 애도로 보는 말결(명시 목록 — 리뷰 H1). kin.out.wing(야생 동물)은 없다 */
export const GRIEF_SENSES: readonly string[] = ['kin.in.family', 'kin.in.friend', 'kin.in.beloved', 'kin.out.furry', 'kin.out.baby'];

/** 저장된 말결 하나 → 사람·관계 말인가. null(말 없음) = 아님 */
export function griefJudge(sense: string | null): GriefJudge {
  if (sense === null) return 'no';
  if (GRIEF_SENSES.includes(sense)) return 'yes';
  // 이 빌드가 아는 말결(48칸 + 부르기·모르는 말)인데 목록 밖이면 아님. 모르는 말결은 애매(새 kin 하위 결 포함)
  if (STORED_SENSES.includes(sense)) return 'no';
  return familyOf(sense) !== null && familyOf(sense) !== 'kin' ? 'no' : 'unsure';
}

/** 애도 쪽으로 기울인 판정(애매 = 애도) */
export function isGriefSense(sense: string | null): boolean {
  return griefLean(griefJudge(sense));
}

/**
 * 아침 카드의 말 = 그 아침 바로 전 깸(dayIndex = card.night − 1)에 쓴 한 마디. 없으면 null(며칠 전 말을 끌어오지 않는다).
 * sim은 깰 때 dayIndex를 1 올리고 카드 night = 새 dayIndex로 둔다(sim reduce wake)
 */
export function cardWordOf(s: V3State, card: Pick<DreamCard, 'night'>): Word | null {
  const day = card.night - 1;
  const ids = new Set(s.sim.strokes.filter((x) => x.day === day).map((x) => x.id));
  return s.v3.words.find((w) => ids.has(w.strokeId)) ?? null;
}

/** 이 아침 카드가 애도 날 카드인가(꿈 카드 몽망이 값 `cardMongSpec('dream', { grief })`에만 쓴다 — 공유 카드는 받지 않음, G4) */
export function isGriefCard(s: V3State, card: Pick<DreamCard, 'night'>): boolean {
  return isGriefSense(cardWordOf(s, card)?.sense ?? null);
}

/**
 * 애도 담채 변주 고르기(12-02 팀 결정 '잇따른 애도 날에는 같은 변주를 쓰지 않는다 — 카드 시드 + 전날 변주 제외').
 * 결정론적: 시드 하나로 셋 중 하나, 피할 변주가 있으면 남은 둘 중 하나.
 */
export function griefWashPick(seed: number, avoid: GriefWashId | null): GriefWashId {
  const h = seed >>> 0;
  if (avoid === null) return (h % 3) as GriefWashId;
  const rest = ([0, 1, 2] as const).filter((w) => w !== avoid);
  return rest[h % 2]!;
}

/** 카드 시드 = 카드가 나올 때 정해져 세이브에 이미 있는 값(night·flowSeed) — 새 칸 0 */
export function griefWashSeed(card: Pick<DreamCard, 'night' | 'flowSeed'>): number {
  // 32비트 섞기(murmur3 마무리) — 판정 모듈은 순수 대조만 import한다(v3-grief-share 시험)
  let h = (Math.imul(card.night | 0, 0x9e3779b1) ^ (card.flowSeed >>> 0) ^ 0x67726566) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35) >>> 0;
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * 이 아침 카드의 애도 여부 + 담채 변주. '잇따른 애도 날' = 꿈 공책에서 바로 앞 카드(night가 더 작은 카드 중 마지막)도 애도 카드인 날 —
 * 그 카드의 변주를 피한다. 사이에 평소 카드가 끼면 잇따름이 아니다. 변주는 세이브에 두지 않고 저장된 카드·말결로 처음 카드부터 다시 센다
 * (앞 카드의 변주가 그 앞 카드에 기대므로). 지난 카드는 뒤에 카드가 생겨도 바뀌지 않는다(다시 그리지 않음).
 * 판정·변주는 세이브·업로드·핑·공유물에 싣지 않는다
 */
export function cardGriefOf(s: V3State, card: Pick<DreamCard, 'night' | 'flowSeed'>): { grief: boolean; wash: GriefWashId | null } {
  const before = s.sim.cards.filter((c) => c.night < card.night).sort((a, b) => a.night - b.night);
  let prev: GriefWashId | null = null; // 바로 앞 카드의 변주(평소 카드면 null)
  for (const c of before) prev = isGriefCard(s, c) ? griefWashPick(griefWashSeed(c), prev) : null;
  if (!isGriefCard(s, card)) return { grief: false, wash: null };
  return { grief: true, wash: griefWashPick(griefWashSeed(card), prev) };
}

/** 꿈 공책 전체를 한 번에(카드 night → cardGriefOf 결과). 앨범처럼 카드가 많을 때 카드마다 처음부터 다시 세지 않게 */
export function cardGriefNights(s: V3State): Map<number, { grief: boolean; wash: GriefWashId | null }> {
  const out = new Map<number, { grief: boolean; wash: GriefWashId | null }>();
  let prev: GriefWashId | null = null;
  for (const c of [...s.sim.cards].sort((a, b) => a.night - b.night)) {
    const grief = isGriefCard(s, c);
    const wash: GriefWashId | null = grief ? griefWashPick(griefWashSeed(c), prev) : null;
    out.set(c.night, { grief, wash });
    prev = wash;
  }
  return out;
}
