// M-S4 Story Pod: 14 Gate Outing Postcards (Gyeongju -> Hanok Onchae Return)
// Zero Hangul in executable code (all Korean copy resides in outingPostcards.data.json for D-17 i18n-static).
import rawPostcards from './outingPostcards.data.json';
import {
  FRIEND_DISPLAY_NAMES_KO,
  type HanokFriendId,
  type HanokHapticPreset,
  type HanokWeatherId,
} from './podBusTypes';
import { withKoreanParticle } from './thirtyDayChronicle';

export interface OutingPostcardEntry {
  readonly id: string;
  readonly dayHint: number;
  readonly region: string;
  readonly senderFriendId: HanokFriendId;
  readonly title: string;
  readonly handwrittenNote: string;
  readonly keepsakeTag: string;
  readonly assetFallbackKey: string;
  readonly weather: HanokWeatherId;
  readonly hapticPreset: HanokHapticPreset;
}

export const OUTING_POSTCARDS: readonly OutingPostcardEntry[] =
  rawPostcards.postcards as unknown as readonly OutingPostcardEntry[];

const POSTCARD_BY_ID = new Map<string, OutingPostcardEntry>(
  OUTING_POSTCARDS.map((card) => [card.id, card]),
);

const POSTCARD_BY_DAY_HINT = new Map<number, OutingPostcardEntry>(
  OUTING_POSTCARDS.map((card) => [card.dayHint, card]),
);

export function getOutingPostcardById(id: string): OutingPostcardEntry | null {
  return POSTCARD_BY_ID.get(id) ?? null;
}

export function getOutingPostcardForDay(day: number): OutingPostcardEntry | null {
  return POSTCARD_BY_DAY_HINT.get(Math.floor(day)) ?? null;
}

export function getOutingPostcardsByFriend(
  friendId: HanokFriendId,
): readonly OutingPostcardEntry[] {
  return OUTING_POSTCARDS.filter((card) => card.senderFriendId === friendId);
}

export function getUnlockedOutingPostcards(currentDay: number): readonly OutingPostcardEntry[] {
  const safeDay = Math.max(0, Math.floor(currentDay));
  return OUTING_POSTCARDS.filter((card) => card.dayHint <= safeDay);
}

export function formatPostcardSenderLabel(card: OutingPostcardEntry): string {
  const nameKo = FRIEND_DISPLAY_NAMES_KO[card.senderFriendId];
  return withKoreanParticle(nameKo, 'i_ga');
}
