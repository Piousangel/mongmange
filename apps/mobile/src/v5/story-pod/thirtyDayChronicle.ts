// M-S4 Story Pod: 30-Day Full Chronicle (Act I~IV) + Korean Batchim Particle Utility
// Zero Hangul in executable code (all Korean copy resides in thirtyDayChronicle.data.json for D-17 i18n-static).
import rawChronicle from './thirtyDayChronicle.data.json';
import {
  FRIEND_DISPLAY_NAMES_KO,
  type HanokFriendId,
  type HanokHapticPreset,
  type HanokTimeOfDay,
  type HanokWeatherId,
  type HanokZoneId,
} from './podBusTypes';

export type ChronicleActNumber = 1 | 2 | 3 | 4;

export interface ChronicleSensoryDetails {
  readonly sound: string;
  readonly scent: string;
  readonly warmth: string;
}

export interface ChronicleActSpec {
  readonly act: ChronicleActNumber;
  readonly titleKo: string;
  readonly dayRange: readonly [number, number];
  readonly isFreeAct: boolean;
  readonly summaryKo: string;
}

export interface ChronicleDayEntry {
  readonly id: string;
  readonly day: number;
  readonly act: ChronicleActNumber;
  readonly actTitleKo: string;
  readonly isFreeAct: boolean;
  readonly zoneId: HanokZoneId;
  readonly featuredFriendId: HanokFriendId;
  readonly weather: HanokWeatherId;
  readonly timeOfDay: HanokTimeOfDay;
  readonly hapticPreset: HanokHapticPreset;
  readonly title: string;
  readonly body: string;
  readonly sensory: ChronicleSensoryDetails;
  readonly closingWhisper: string;
  readonly postcardId?: string;
}

const PARTICLES = rawChronicle.particles;

export type KoreanParticlePairKey =
  | 'eun_neun'
  | 'i_ga'
  | 'eul_reul'
  | 'gwa_wa'
  | 'euro_ro'
  | 'a_ya'
  | '\uC740/\uB294'
  | '\uC774/\uAC00'
  | '\uC744/\uB97C'
  | '\uACFC/\uC640'
  | '\uC73C\uB85C/\uB85C'
  | '\uC544/\uC57C';

const HANGUL_SYLLABLE_START = 0xac00;
const HANGUL_SYLLABLE_END = 0xd7a3;
const RIEUL_JONGSEONG = 8;

function lastHangulCode(word: string): number | null {
  const trimmed = word.trim();
  for (let i = trimmed.length - 1; i >= 0; i -= 1) {
    const code = trimmed.charCodeAt(i);
    if (code >= HANGUL_SYLLABLE_START && code <= HANGUL_SYLLABLE_END) {
      return code;
    }
  }
  return null;
}

/** Returns true when the last Hangul syllable of `word` ends with a final consonant (batchim). */
export function hasKoreanBatchim(word: string): boolean {
  const code = lastHangulCode(word);
  if (code === null) return false;
  return (code - HANGUL_SYLLABLE_START) % 28 !== 0;
}

/** Returns true when the last Hangul syllable of `word` ends with a rieul (ㄹ) batchim. */
export function hasKoreanRieulBatchim(word: string): boolean {
  const code = lastHangulCode(word);
  if (code === null) return false;
  return (code - HANGUL_SYLLABLE_START) % 28 === RIEUL_JONGSEONG;
}

/** Appends '으로' or '로' accurately (no batchim or ㄹ batchim takes '로'). */
export function withKoreanEuro(word: string): string {
  const trimmed = word.trim();
  if (!trimmed) return word;
  const useRo = !hasKoreanBatchim(trimmed) || hasKoreanRieulBatchim(trimmed);
  return `${trimmed}${useRo ? PARTICLES.ro : PARTICLES.euro}`;
}

/**
 * Attaches the grammatically accurate Korean particle based on Hangul batchim.
 * Supports both shorthand pair form (`withKoreanParticle(word, '이/가')` or `'i_ga'`)
 * and explicit pair form (`withKoreanParticle(word, '이', '가')`).
 */
export function withKoreanParticle(word: string, particlePair: KoreanParticlePairKey): string;
export function withKoreanParticle(
  word: string,
  withBatchim: string,
  withoutBatchim: string,
): string;
export function withKoreanParticle(
  word: string,
  pairOrWithBatchim: string,
  withoutBatchim?: string,
): string {
  const trimmed = word.trim();
  if (!trimmed) return word;

  if (typeof withoutBatchim === 'string') {
    if (pairOrWithBatchim === PARTICLES.euro && withoutBatchim === PARTICLES.ro) {
      return withKoreanEuro(trimmed);
    }
    return `${trimmed}${hasKoreanBatchim(trimmed) ? pairOrWithBatchim : withoutBatchim}`;
  }

  switch (pairOrWithBatchim) {
    case 'eun_neun':
    case `${PARTICLES.eun}/${PARTICLES.neun}`:
      return `${trimmed}${hasKoreanBatchim(trimmed) ? PARTICLES.eun : PARTICLES.neun}`;
    case 'i_ga':
    case `${PARTICLES.i}/${PARTICLES.ga}`:
      return `${trimmed}${hasKoreanBatchim(trimmed) ? PARTICLES.i : PARTICLES.ga}`;
    case 'eul_reul':
    case `${PARTICLES.eul}/${PARTICLES.reul}`:
      return `${trimmed}${hasKoreanBatchim(trimmed) ? PARTICLES.eul : PARTICLES.reul}`;
    case 'gwa_wa':
    case `${PARTICLES.gwa}/${PARTICLES.wa}`:
      return `${trimmed}${hasKoreanBatchim(trimmed) ? PARTICLES.gwa : PARTICLES.wa}`;
    case 'euro_ro':
    case `${PARTICLES.euro}/${PARTICLES.ro}`:
      return withKoreanEuro(trimmed);
    case 'a_ya':
    case `${PARTICLES.a}/${PARTICLES.ya}`:
      return `${trimmed}${hasKoreanBatchim(trimmed) ? PARTICLES.a : PARTICLES.ya}`;
    default: {
      const parts = pairOrWithBatchim.split('/');
      if (parts.length === 2 && parts[0] && parts[1]) {
        if (parts[0] === PARTICLES.euro && parts[1] === PARTICLES.ro) {
          return withKoreanEuro(trimmed);
        }
        return `${trimmed}${hasKoreanBatchim(trimmed) ? parts[0] : parts[1]}`;
      }
      return `${trimmed}${pairOrWithBatchim}`;
    }
  }
}

export const CHRONICLE_ACTS: readonly ChronicleActSpec[] =
  rawChronicle.acts as unknown as readonly ChronicleActSpec[];

export const THIRTY_DAY_CHRONICLE: readonly ChronicleDayEntry[] =
  rawChronicle.entries as unknown as readonly ChronicleDayEntry[];

const CHRONICLE_BY_DAY = new Map<number, ChronicleDayEntry>(
  THIRTY_DAY_CHRONICLE.map((entry) => [entry.day, entry]),
);

export function getChronicleEntryByDay(day: number): ChronicleDayEntry | null {
  const safeDay = Math.floor(day);
  return CHRONICLE_BY_DAY.get(safeDay) ?? null;
}

export function getChronicleByAct(act: ChronicleActNumber): readonly ChronicleDayEntry[] {
  return THIRTY_DAY_CHRONICLE.filter((entry) => entry.act === act);
}

export function getFreeActEntries(): readonly ChronicleDayEntry[] {
  return THIRTY_DAY_CHRONICLE.filter((entry) => entry.isFreeAct);
}

export function formatFriendSubject(friendId: HanokFriendId): string {
  return withKoreanParticle(FRIEND_DISPLAY_NAMES_KO[friendId], 'i_ga');
}

export function formatFriendCompanion(friendId: HanokFriendId): string {
  return withKoreanParticle(FRIEND_DISPLAY_NAMES_KO[friendId], 'gwa_wa');
}
