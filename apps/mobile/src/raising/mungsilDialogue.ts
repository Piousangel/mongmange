// Phase 3 Mungsil 5-cast diversified dialogue pool & deterministic non-repeating selector.
// - Canonical 5 cast only (mongmang, poksom, jolgu, ppogwin, dotolryeong), 14 lines each (70 total KO/EN).
// - Strict Anti-AI-Slop & QA-3 guards: 0 exclamation marks, 0 guilt/coaching/eating/medical words,
//   KO <= 28 chars, EN <= 58 chars.
import type { Locale } from '../i18n';
import { MUNGSIL_CAST_IDS, type MungsilCastId } from './mungsilCast';
import rawPhase3 from './phase3Content.data.json';
import type {
  ManualWeatherMood,
  SeasonalSeasonId,
  SeasonalTimeSlot,
} from './seasonalMoments';

export type DialogueIntimacyTier = 'new' | 'warm' | 'deep';
export type DialogueReturnContext = 'return_short' | 'return_long';

export interface MungsilDialogueEntry {
  readonly id: string;
  readonly characterId: MungsilCastId;
  readonly ko: string;
  readonly en: string;
  readonly season?: SeasonalSeasonId;
  readonly timeSlot?: SeasonalTimeSlot;
  readonly weather?: ManualWeatherMood;
  readonly intimacyTier?: DialogueIntimacyTier;
  readonly returnContext?: DialogueReturnContext;
}

export interface SelectMungsilDialogueInput {
  readonly characterId: MungsilCastId;
  readonly season?: SeasonalSeasonId;
  readonly timeSlot?: SeasonalTimeSlot;
  readonly weather?: ManualWeatherMood;
  readonly intimacy?: number;
  readonly absenceDays?: number;
  readonly recentIds?: readonly string[];
  readonly seed?: number;
  readonly locale?: Locale;
  readonly quietMode?: boolean;
}

export interface SelectedMungsilDialogue {
  readonly id: string;
  readonly characterId: MungsilCastId;
  readonly locale: Locale;
  readonly text: string;
  readonly contextMatched: readonly string[];
  readonly quietApplied: boolean;
}

export const DIALOGUE_KO_MAX_CHARS = 28;
export const DIALOGUE_EN_MAX_CHARS = 58;

export const MUNGSIL_DIALOGUE_POOL: readonly MungsilDialogueEntry[] =
  rawPhase3.dialogues as readonly MungsilDialogueEntry[];

// Unicode-escaped patterns to keep source Hangul-free (i18n-static compliance)
const EXCLAMATION_RE = /[!\uFF01]/;
const FORBIDDEN_DIALOGUE_RE = new RegExp(
  [
    '\\uC218\\uACE0\\uD588\\uC5B4\\uC694',
    '\\uC751\\uC6D0\\uD574\\uC694',
    '\\uD798\\uB0B4\\uC138\\uC694',
    '\\uC798\\uD588\\uC5B4\\uC694',
    '\\uAD1C\\uCC2E\\uC544\\uC694',
    '\\uB193\\uCCD0|\\uB193\\uCCE4',
    '\\uC5F0\\uC18D',
    '\\uC548\\s*\\uC654',
    '\\uBC30\\uACE0',
    '\\uBC30\\uBD88',
    '\\uD5C8\\uAE30',
    '\\uAD76',
    '\\uD3EC\\uB9CC\\uAC10',
    '\\uCE58\\uB9E4',
    '\\uCE58\\uB8CC',
    '\\uC9C4\\uB2E8',
    '\\uC2A4\\uD2B8\\uB9AD',
    '\\b(?:str\\x65ak|miss\\x65d|th\\x65rapy|d\\x65mentia|di\\x61gnos\\w*)\\b',
  ].join('|'),
  'i',
);
const HANGUL_RE = /[\uAC00-\uD7A3]/;

function charLen(text: string): number {
  return [...text].length;
}

export function resolveIntimacyTier(intimacy?: number): DialogueIntimacyTier {
  const safe = typeof intimacy === 'number' && Number.isFinite(intimacy) ? Math.max(0, Math.floor(intimacy)) : 0;
  if (safe >= 6) return 'deep';
  if (safe >= 2) return 'warm';
  return 'new';
}

export function resolveReturnContext(absenceDays?: number): DialogueReturnContext | null {
  if (typeof absenceDays !== 'number' || !Number.isFinite(absenceDays) || absenceDays < 1) {
    return null;
  }
  if (absenceDays >= 7) return 'return_long';
  if (absenceDays >= 3) return 'return_short';
  return null;
}

function scoreEntry(
  entry: MungsilDialogueEntry,
  input: SelectMungsilDialogueInput,
  intimacyTier: DialogueIntimacyTier,
  returnContext: DialogueReturnContext | null,
): { readonly score: number; readonly matched: readonly string[] } {
  let score = 0;
  const matched: string[] = [];

  if (returnContext && entry.returnContext) {
    if (entry.returnContext === returnContext) {
      score += 10;
      matched.push('return');
    } else {
      score += 6;
      matched.push('return');
    }
  } else if (!returnContext && entry.returnContext) {
    score -= 2;
  }

  if (input.weather && entry.weather && entry.weather === input.weather) {
    score += 5;
    matched.push(`weather:${input.weather}`);
  }
  if (input.season && entry.season && entry.season === input.season) {
    score += 4;
    matched.push(`season:${input.season}`);
  }
  if (input.timeSlot && entry.timeSlot && entry.timeSlot === input.timeSlot) {
    score += 4;
    matched.push(`time:${input.timeSlot}`);
  }
  if (entry.intimacyTier && entry.intimacyTier === intimacyTier) {
    score += 3;
    matched.push(`intimacy:${intimacyTier}`);
  }

  return { score, matched };
}

function hashSeed(seed: number, id: string): number {
  let h = (Math.abs(Math.floor(seed)) + 2166136261) >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/**
 * Selects a contextual, deterministic, non-repeating dialogue line for one of the 5 canonical Mungsil characters.
 */
export function selectMungsilDialogue(input: SelectMungsilDialogueInput): SelectedMungsilDialogue {
  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const safeCastId: MungsilCastId = (MUNGSIL_CAST_IDS as readonly string[]).includes(input.characterId)
    ? input.characterId
    : 'mongmang';

  if (input.quietMode === true) {
    return {
      id: `quiet_${safeCastId}`,
      characterId: safeCastId,
      locale,
      text: locale === 'en' ? rawPhase3.quietDialogue.en : rawPhase3.quietDialogue.ko,
      contextMatched: ['quiet'],
      quietApplied: true,
    };
  }

  const castEntries = MUNGSIL_DIALOGUE_POOL.filter((e) => e.characterId === safeCastId);
  const recentList = Array.isArray(input.recentIds) ? input.recentIds : [];
  const recentSet = new Set(recentList);

  let eligible = castEntries.filter((e) => !recentSet.has(e.id));
  if (eligible.length === 0) {
    const lastId = recentList[recentList.length - 1];
    eligible = castEntries.filter((e) => e.id !== lastId);
    if (eligible.length === 0) eligible = castEntries;
  }

  const seed = typeof input.seed === 'number' && Number.isFinite(input.seed) ? Math.floor(input.seed) : 0;
  const intimacyTier = resolveIntimacyTier(input.intimacy);
  const returnContext = resolveReturnContext(input.absenceDays);

  const ranked = eligible
    .map((entry) => {
      const { score, matched } = scoreEntry(entry, input, intimacyTier, returnContext);
      const tieBreak = hashSeed(seed, entry.id);
      return { entry, score, matched, tieBreak };
    })
    .sort((a, b) => b.score - a.score || a.tieBreak - b.tieBreak);

  const best = ranked[0]!;
  return {
    id: best.entry.id,
    characterId: safeCastId,
    locale,
    text: locale === 'en' ? best.entry.en : best.entry.ko,
    contextMatched: best.matched,
    quietApplied: false,
  };
}

export function getDialoguePoolForCharacter(characterId: MungsilCastId): readonly MungsilDialogueEntry[] {
  return MUNGSIL_DIALOGUE_POOL.filter((e) => e.characterId === characterId);
}

/** Programmatic invariant verifier for all dialogue pool entries (empty array = 100% pass). */
export function validateMungsilDialoguePool(): readonly string[] {
  const errors: string[] = [];
  const seenIds = new Set<string>();
  const countByCast = new Map<MungsilCastId, number>();

  for (const entry of MUNGSIL_DIALOGUE_POOL) {
    if (seenIds.has(entry.id)) {
      errors.push(`duplicate_id:${entry.id}`);
    }
    seenIds.add(entry.id);

    if (!(MUNGSIL_CAST_IDS as readonly string[]).includes(entry.characterId)) {
      errors.push(`invalid_cast:${entry.id}`);
    } else {
      countByCast.set(entry.characterId, (countByCast.get(entry.characterId) ?? 0) + 1);
    }

    if (charLen(entry.ko) > DIALOGUE_KO_MAX_CHARS) errors.push(`ko_too_long:${entry.id}`);
    if (charLen(entry.en) > DIALOGUE_EN_MAX_CHARS) errors.push(`en_too_long:${entry.id}`);
    if (EXCLAMATION_RE.test(entry.ko) || EXCLAMATION_RE.test(entry.en)) {
      errors.push(`exclamation:${entry.id}`);
    }
    if (FORBIDDEN_DIALOGUE_RE.test(entry.ko) || FORBIDDEN_DIALOGUE_RE.test(entry.en)) {
      errors.push(`forbidden_word:${entry.id}`);
    }
    if (HANGUL_RE.test(entry.en)) {
      errors.push(`en_hangul:${entry.id}`);
    }
  }

  for (const castId of MUNGSIL_CAST_IDS) {
    if ((countByCast.get(castId) ?? 0) < 12) {
      errors.push(`insufficient_lines:${castId}`);
    }
  }

  return errors;
}
