// 그날 아침 카드 차림(12-02 팀 결정 2차·3차·4차): 애도 여부·애도 변주·v3 꿈 바탕을 저장된 카드·말결로 다시 센다(세이브 칸 0).
// 판정(grief.ts)과 나눠 둔다 — 애도 판정 모듈은 순수 대조만 import한다(v3-grief-share 시험).
import type { DreamCard } from '../sim/types';
import { DREAM_BG_IDS, dreamBgSpec, griefBgSpec, type CardBgId, type CardBgSpec, type GriefWashId } from '../visual/dreamBg';
import { cardWordOf, griefWashPick, griefWashSeed, isGriefCard } from './grief';
import { objectStepper } from './objects';
import type { V3State } from './state';

/** 바탕 고르기 시드(애도 변주 시드와 다른 소금) */
export function cardBgSeed(card: Pick<DreamCard, 'night' | 'flowSeed'>): number {
  return griefWashSeed({ night: card.night, flowSeed: (card.flowSeed ^ 0x62670000) >>> 0 });
}

/** 그날 카드 차림: 애도 여부·담채 변주·바탕(세이브에 없다 — 저장된 카드·말결로 첫 카드부터 다시 센다) */
export interface CardScene {
  grief: boolean;
  wash: GriefWashId | null;
  bg: CardBgSpec;
  /** 오늘의 사물 id(그날 말결 → 사물 이음 표, 배치 규칙 적용). 애도 날만 null(고요·말 없음·규칙이 막은 밤은 중립 풀 사물) */
  object: string | null;
}

/** 사물 고르기 시드(바탕·애도 변주 시드와 다른 소금) */
export function cardObjectSeed(card: Pick<DreamCard, 'night' | 'flowSeed'>): number {
  return griefWashSeed({ night: card.night, flowSeed: (card.flowSeed ^ 0x6f626a00) >>> 0 });
}

/**
 * 애도 카드 뒤 이틀 동안 뽑지 않는 바탕: 물가(QA-3 '물 건너편 = 저승')와 마당 흙(판정단 6인 중 2인이 아래 가로 결을 물·'모래 공터·물가'로 읽음, 12-03 팀 결정).
 * 같은 규칙 하나로 센다 — 바탕을 더 들일 때 물로 읽히면 여기에 더한다
 */
export const REST_BG_AFTER_GRIEF: readonly CardBgId[] = ['shore', 'yard'];

/** 애도 카드 뒤 물가·마당 흙을 뽑지 않는 날 수(애도 날 다음 아침부터 이틀 — 2차 (가), QA-3 '물 건너편 = 저승') */
export const SHORE_REST_AFTER_GRIEF = 2;

/**
 * 카드를 night 순으로 지나며 차림을 정한다(결정론).
 * 사슬이다(QA-1 리뷰 L1): 직전 카드의 실제 바탕·변주를 피하므로, 다음 빌드에서 판정 규칙(GRIEF_SENSES·사전 판)이 바뀌어 지난 카드 하나의
 * 애도 여부가 뒤집히면 그 뒤 카드 몇 장의 바탕이 이어서 바뀔 수 있다(시드 흉내 27장 중 1장). '시드만으로 고른 값'을 피하면 사슬은 끊기지만
 * 실제로 같은 바탕이 이틀 잇따를 수 있어 규칙을 어긴다 — 사슬을 두고 판정 규칙을 바꿀 때 꿈 공책 그림이 바뀔 수 있음을 DECISIONS 위험에 적는다.
 * - 애도: 바로 앞 카드도 애도면 그 변주를 피한다(잇따른 애도 날 같은 변주 금지, 사이에 평소 카드가 끼면 잇따름 아님)
 * - 꿈 바탕: 바로 앞 카드의 바탕을 피한다(같은 바탕 이틀 잇따름 금지 — 반전 쌍은 같은 바탕으로 센다).
 *   마지막 애도 카드 뒤 1~2밤(night 차) 안이면 물가를 뺀다
 */
function walk(cards: readonly Pick<DreamCard, 'night' | 'flowSeed'>[], griefOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => boolean, senseOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => string | null, out: (c: Pick<DreamCard, 'night'>, sc: CardScene, pool: boolean) => void): void {
  let prevWash: GriefWashId | null = null;
  let prevBg: CardBgId | null = null;
  let lastGrief: number | null = null;
  const nextObject = objectStepper();
  for (const c of [...cards].sort((a, b) => a.night - b.night)) {
    let sc: CardScene;
    let pool = false;
    if (griefOf(c)) {
      const wash = griefWashPick(griefWashSeed(c), prevWash);
      sc = { grief: true, wash, bg: griefBgSpec(wash), object: null };
      nextObject({ night: c.night, sense: null, seed: 0, grief: true });
      lastGrief = c.night;
    } else {
      const rest = lastGrief !== null && c.night - lastGrief >= 1 && c.night - lastGrief <= SHORE_REST_AFTER_GRIEF;
      const can = DREAM_BG_IDS.filter((id) => id !== prevBg && !(rest && REST_BG_AFTER_GRIEF.includes(id)));
      const h = cardBgSeed(c);
      const pick = nextObject({ night: c.night, sense: senseOf(c), seed: cardObjectSeed(c) });
      pool = pick.pool;
      sc = { grief: false, wash: null, bg: dreamBgSpec(can[h % can.length]!, h), object: pick.id };
    }
    prevWash = sc.wash;
    prevBg = sc.bg.id;
    out(c, sc, pool);
  }
}

/** 카드 목록 + 애도 판정 → 차림(순수 — 시험이 판정을 직접 넣어 규칙을 본다) */
export function cardScenesFrom(
  cards: readonly Pick<DreamCard, 'night' | 'flowSeed'>[],
  griefOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => boolean,
  /** 카드 → 그날 말결(없으면 사물 0 — 옛 호출) */
  senseOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => string | null = () => null,
): Map<number, CardScene> {
  const m = new Map<number, CardScene>();
  walk(cards, griefOf, senseOf, (c, sc) => m.set(c.night, sc));
  return m;
}

/** 꿈 공책 전체(카드 night → 차림). 앨범처럼 카드가 많을 때 한 번에 센다 */
export function cardScenes(s: V3State): Map<number, CardScene> {
  return cardScenesFrom(s.sim.cards, (c) => isGriefCard(s, c), (c) => cardWordOf(s, c)?.sense ?? null);
}

/** 이 아침 카드의 차림(아직 꿈 공책에 없는 카드도 — 앞 카드들 뒤에 놓고 센다) */
export function cardSceneOf(s: V3State, card: Pick<DreamCard, 'night' | 'flowSeed'>): CardScene {
  let r: CardScene | null = null;
  const before = s.sim.cards.filter((c) => c.night < card.night);
  walk([...before, card], (c) => isGriefCard(s, c), (c) => cardWordOf(s, c)?.sense ?? null, (c, sc) => {
    if (c === card) r = sc;
  });
  return r!;
}

/** 이 아침 카드의 애도 여부 + 담채 변주(cardSceneOf의 앞 두 칸) */
export function cardGriefOf(s: V3State, card: Pick<DreamCard, 'night' | 'flowSeed'>): { grief: boolean; wash: GriefWashId | null } {
  const sc = cardSceneOf(s, card);
  return { grief: sc.grief, wash: sc.wash };
}

/** 꿈 공책 전체의 애도 여부 + 담채 변주 */
export function cardGriefNights(s: V3State): Map<number, { grief: boolean; wash: GriefWashId | null }> {
  const m = new Map<number, { grief: boolean; wash: GriefWashId | null }>();
  for (const [n, sc] of cardScenes(s)) m.set(n, { grief: sc.grief, wash: sc.wash });
  return m;
}

/**
 * V58 처음 만난 사물 알아봄: 말에서 나온 사물(중립 풀 아님·애도 날 아님)이 이 아이의 밤에서 **처음** 놓이는 밤 → 그 사물 id.
 * '이미 본 것'은 앞선 카드에 놓인 모든 사물(중립 풀 포함)이다. 저장 칸 없이 카드·말결로 다시 센다(cardScenes와 같은 방식 —
 * 규칙 판이 바뀌어도 한 빌드 안에서는 늘 같은 값. 지난 카드 사물 고정은 DECISIONS 12-08 '사물 규칙 판과 지난 카드' 켜기 조건이 맡는다)
 */
export function firstObjectNightsFrom(
  cards: readonly Pick<DreamCard, 'night' | 'flowSeed'>[],
  griefOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => boolean,
  senseOf: (c: Pick<DreamCard, 'night' | 'flowSeed'>) => string | null,
): Map<number, string> {
  const seen = new Set<string>();
  const m = new Map<number, string>();
  walk(cards, griefOf, senseOf, (c, sc, pool) => {
    const id = sc.object;
    if (!id) return;
    if (!pool && !seen.has(id)) m.set(c.night, id);
    seen.add(id);
  });
  return m;
}

/** 이 아침 카드가 처음 만난 말 사물을 놓았으면 그 id(아직 꿈 공책에 없는 카드도 — 앞 카드들 뒤에 놓고 센다), 아니면 null */
export function firstObjectOf(s: V3State, card: Pick<DreamCard, 'night' | 'flowSeed'>): string | null {
  const before = s.sim.cards.filter((c) => c.night < card.night);
  return firstObjectNightsFrom([...before, card], (c) => isGriefCard(s, c), (c) => cardWordOf(s, c)?.sense ?? null).get(card.night) ?? null;
}
