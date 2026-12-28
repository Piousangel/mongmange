// Phase 1 뭉실단 4친구 낮 방문 엔진(폭솜 · 졸구 · 뽀귄 · 도톨령).
// - 밤 21:00~05:59 및 K3/애도 quiet 모드에서는 조용히 빈 방문 배열을 반환한다.
// - 폭솜 allowHorizontalFlip: false Art Lock 강제, 친밀도 감소 0%, 대사 <= 20자 · 감탄부호 0건.
import rawContent from './raisingContent.data.json';
import {
  MUNGSIL_CAST,
  MUNGSIL_VISITOR_IDS,
  isMungsilVisitorId,
  resolveSafeHorizontalScale,
  type MungsilVisitorId,
  type RaisingDaySlot,
  type RefreshmentId,
} from './mungsilCast';
import { isValidEpochMs, localEpochDay } from './refreshments';

const DEFAULT_KST_OFFSET_MIN = 540;

export type FriendGiftKind = 'tea_leaf' | 'keepsake_prop' | 'secret_letter_piece';

export interface FriendVisitGift {
  readonly id: string;
  readonly kind: FriendGiftKind;
  readonly name: string;
  readonly note: string;
}

export interface FriendVisitContent {
  readonly refreshmentReactions: Readonly<Record<RefreshmentId, string>>;
  readonly gifts: readonly FriendVisitGift[];
}

const VISIT_CONTENT = rawContent.friendVisits as Readonly<Record<MungsilVisitorId, FriendVisitContent>>;

export function getFriendVisitContent(friendId: MungsilVisitorId): FriendVisitContent {
  return VISIT_CONTENT[friendId];
}

export type RaisingVisitSlot = RaisingDaySlot | 'night';

export function resolveRaisingVisitSlot(nowMs: number, tzOffsetMin = DEFAULT_KST_OFFSET_MIN): RaisingVisitSlot {
  if (!isValidEpochMs(nowMs)) return 'night';
  const tz =
    typeof tzOffsetMin === 'number' && Number.isFinite(tzOffsetMin) && Math.abs(tzOffsetMin) <= 14 * 60
      ? Math.round(tzOffsetMin)
      : DEFAULT_KST_OFFSET_MIN;
  const hour = new Date(nowMs + tz * 60_000).getUTCHours();
  if (hour >= 6 && hour < 11) return 'morning';
  if (hour >= 11 && hour < 17) return 'day';
  if (hour >= 17 && hour < 21) return 'dusk';
  return 'night';
}

export interface FriendVisitLedger {
  /** 친구별 누적 친밀도(방치 시 절대 감소하지 않음) */
  readonly intimacyByFriend: Readonly<Record<MungsilVisitorId, number>>;
  /** 수집한 친구 선물 ID 도감(중복 없음) */
  readonly collectedGiftIds: readonly string[];
  /** 당일 중복 수령 방지를 위한 마지막 교감 일차(연속 스트릭 아님) */
  readonly lastGreetedDayByFriend: Readonly<Partial<Record<MungsilVisitorId, number>>>;
}

export function createInitialFriendVisitLedger(): FriendVisitLedger {
  return {
    intimacyByFriend: {
      poksom: 0,
      jolgu: 0,
      ppogwin: 0,
      dotolryeong: 0,
    },
    collectedGiftIds: [],
    lastGreetedDayByFriend: {},
  };
}

export interface ScheduledFriendVisit {
  readonly friendId: MungsilVisitorId;
  readonly name: string;
  readonly allowHorizontalFlip: boolean;
  readonly safeScaleX: number;
  readonly greetingLine: string;
  readonly refreshmentReactionLine: string;
  readonly gift: FriendVisitGift;
  readonly intimacy: number;
}

export interface DayVisitSchedule {
  readonly slot: RaisingVisitSlot;
  readonly dayKey: number;
  readonly visitors: readonly ScheduledFriendVisit[];
}

/**
 * 시간대(morning|day|dusk) · 최근 다과 · 보자기 외출 동행 이력에 따라 뭉실단 4친구 중 1~2명을 결정적으로 배정한다.
 * - 밤(21:00~05:59) 또는 quiet(K3/애도) 상태에서는 방문객 0명을 반환한다.
 */
export function scheduleDayFriendVisits(input: {
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
  readonly recentRefreshmentId: RefreshmentId | null;
  readonly companionMeetCounts: Readonly<Record<MungsilVisitorId, number>>;
  readonly ledger: FriendVisitLedger;
  readonly quiet?: boolean;
  readonly requestedScaleX?: number;
}): DayVisitSchedule {
  const tz = input.tzOffsetMin ?? DEFAULT_KST_OFFSET_MIN;
  if (input.quiet || !isValidEpochMs(input.nowMs)) {
    return { slot: 'night', dayKey: 0, visitors: [] };
  }
  const dayKey = localEpochDay(input.nowMs, tz);
  const slot = resolveRaisingVisitSlot(input.nowMs, tz);

  if (slot === 'night') {
    return { slot, dayKey, visitors: [] };
  }

  const slotIndex = slot === 'morning' ? 0 : slot === 'day' ? 1 : 2;
  const scored = MUNGSIL_VISITOR_IDS.map((friendId, idx) => {
    const spec = MUNGSIL_CAST[friendId];
    let score = 0;
    if (spec.visitSlots.includes(slot)) score += 3;
    if (input.recentRefreshmentId && spec.favoriteRefreshment === input.recentRefreshmentId) score += 3;
    if ((input.companionMeetCounts[friendId] ?? 0) > 0) score += 1;
    // 일차·시간대 기반 결정적 순환 가중치(4친구 모두 골고루 마루에 방문)
    const rotationMatch = Math.abs(dayKey + slotIndex) % MUNGSIL_VISITOR_IDS.length === idx;
    if (rotationMatch) score += 2;
    return { friendId, score, order: (idx + Math.abs(dayKey)) % MUNGSIL_VISITOR_IDS.length };
  }).sort((a, b) => b.score - a.score || a.order - b.order);

  // 최근 다과나 외출 동행 이력이 있으면 2명, 아니면 시간대에 따라 1~2명 방문
  const hasWarmTrigger =
    input.recentRefreshmentId !== null ||
    MUNGSIL_VISITOR_IDS.some((id) => (input.companionMeetCounts[id] ?? 0) > 0);
  const visitorTotal = hasWarmTrigger || Math.abs(dayKey + slotIndex) % 2 === 1 ? 2 : 1;
  const selected = scored.slice(0, visitorTotal);

  const activeRefreshment: RefreshmentId = input.recentRefreshmentId ?? 'yuja_tea';
  const visitors: ScheduledFriendVisit[] = selected.map(({ friendId }) => {
    const spec = MUNGSIL_CAST[friendId];
    const content = VISIT_CONTENT[friendId];
    const lineIdx = Math.abs(dayKey + slotIndex) % spec.signatureLines.length;
    const giftIdx = Math.abs(dayKey) % content.gifts.length;
    return {
      friendId,
      name: spec.name,
      allowHorizontalFlip: spec.artLock.allowHorizontalFlip,
      safeScaleX: resolveSafeHorizontalScale(friendId, input.requestedScaleX ?? 1),
      greetingLine: spec.signatureLines[lineIdx]!,
      refreshmentReactionLine: content.refreshmentReactions[activeRefreshment],
      gift: content.gifts[giftIdx]!,
      intimacy: input.ledger.intimacyByFriend[friendId] ?? 0,
    };
  });

  return { slot, dayKey, visitors };
}

export interface FriendGreetResult {
  readonly ledger: FriendVisitLedger;
  readonly friendId: MungsilVisitorId;
  readonly gift: FriendVisitGift | null;
  readonly giftAdded: boolean;
  readonly intimacyIncreased: boolean;
}

/**
 * 방문 친구와 인사·선물 주고받기(친밀도 누적 100% 비감소 · 당일 및 시계 역행 중복 교감 차단).
 * - 비정상 nowMs(NaN/Infinity/<=0) 또는 비유효 friendId 시 fail-closed 무변경으로 반환한다.
 */
export function recordFriendGreeting(input: {
  readonly ledger: FriendVisitLedger;
  readonly friendId: MungsilVisitorId;
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
}): FriendGreetResult {
  if (!isValidEpochMs(input.nowMs) || !isMungsilVisitorId(input.friendId)) {
    return {
      ledger: input.ledger,
      friendId: input.friendId,
      gift: null,
      giftAdded: false,
      intimacyIncreased: false,
    };
  }

  const dayKey = localEpochDay(input.nowMs, input.tzOffsetMin ?? DEFAULT_KST_OFFSET_MIN);
  const content = VISIT_CONTENT[input.friendId];
  const gift = content.gifts[Math.abs(dayKey) % content.gifts.length]!;
  const lastGreeted = input.ledger.lastGreetedDayByFriend[input.friendId];

  // 같은 날 중복 및 시계 역행(dayKey <= lastGreeted) 친밀도 중복 증가 차단
  if (lastGreeted !== undefined && dayKey <= lastGreeted) {
    return {
      ledger: input.ledger,
      friendId: input.friendId,
      gift,
      giftAdded: false,
      intimacyIncreased: false,
    };
  }

  const giftAdded = !input.ledger.collectedGiftIds.includes(gift.id);
  const nextLedger: FriendVisitLedger = {
    intimacyByFriend: {
      ...input.ledger.intimacyByFriend,
      [input.friendId]: (input.ledger.intimacyByFriend[input.friendId] ?? 0) + 1,
    },
    collectedGiftIds: giftAdded ? [...input.ledger.collectedGiftIds, gift.id] : input.ledger.collectedGiftIds,
    lastGreetedDayByFriend: {
      ...input.ledger.lastGreetedDayByFriend,
      [input.friendId]: dayKey,
    },
  };

  return {
    ledger: nextLedger,
    friendId: input.friendId,
    gift,
    giftAdded,
    intimacyIncreased: true,
  };
}
