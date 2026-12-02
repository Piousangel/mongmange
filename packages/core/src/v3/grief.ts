// 애도 판정(12-02 팀 결정 '애도 날 꿈 카드 몽망이 15%·비킴·한 단계 엷은 먹', docs/design/deliberation/2026-12-core3/c2-revise/grief-design.md 2절).
// '애도 날' = 그날 쓴 말이 사람·관계 말인 날. 규칙은 사전 범주 하나(kin)로 결정적으로 대조한다 — 감정 낱말은 넣지 않는다(G1: 앱은 슬픔을
// 알 수 없고 알려고 하지 않는다. 기쁜 날이든 슬픈 날이든 같은 말이면 같게).
// - 입력은 **저장된 말결**뿐이다(쓴 글자는 판정 직후 버림, R8). 그래서 '모르는 말 중 사람 이름 꼴'은 여기서 판정하지 않는다(grief-design 남은 질문 1, 콘텐츠·QA-3).
// - 위기 날은 저장값이 고요(warm.in.still)라 애도가 아니다 — 위기 규칙(사물 0·빛 0)이 먼저다(grief-design 3절).
// - 애매하면(이 빌드가 모르는 말결 — 새 사전 판의 결) 애도 쪽으로 기울인다(griefLean).
// - 판정은 저장·업로드·핑·공유물에 싣지 않는다. 카드를 그릴 때 그 카드의 말(전날 밤)로 한 번 계산한다 — 말결이 바뀌지 않으므로 다시 그려도 같다.
import type { DreamCard } from '../sim/types';
import { griefLean } from '../visual/cardMong';
import { STORED_SENSES, familyOf } from './lexicon';
import type { V3State, Word } from './state';

export type GriefJudge = 'yes' | 'no' | 'unsure';

/** 저장된 말결 하나 → 사람·관계 말인가. null(말 없음) = 아님 */
export function griefJudge(sense: string | null): GriefJudge {
  if (sense === null) return 'no';
  if (familyOf(sense) === 'kin') return 'yes';
  // 이 빌드가 아는 말결(48칸 + 부르기·모르는 말)인데 kin이 아니면 아님. 모르는 말결은 애매
  return STORED_SENSES.includes(sense) || familyOf(sense) !== null ? 'no' : 'unsure';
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
