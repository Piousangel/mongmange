// Phase 6 Hanji Memory Archive — Unified Retrospective Timeline Engine.
// - 100% offline, deterministic, guilt-free (0 streaks, 0 consecutive-day counters, 0 missed-day warnings).
// - Integrates Phase1RaisingState (24 solar terms, manual weather moods, Mungsil veranda visits,
//   bojagi outing postcards, 12 ink seals) and NightRitualEntry[] (night inkstone reflections).
// - Adversarial input defense: null/undefined/NaN/Infinity/1e16 future timestamps, ANSI/BiDi control chars,
//   5,000+ char grapheme-safe truncation, 0ms sync K3 109 fail-closed guard, broad-spectrum PII scrubbing.
import { isCoreAnyCrisisText } from '../game/crisisFlow';
import { evaluateWorryCrisis, normalizeCrisisProbeVariants } from '../game/worryCrisisGuard';
import { tIn, type Locale } from '../i18n';
import {
  ALL_OUTING_POSTCARDS,
  OUTING_DESTINATIONS,
  isOutingDestinationId,
  type OutingDestinationId,
  type OutingPostcardId,
} from './bojagiOuting';
import {
  INK_SEALS_LIST,
  STAMP_VERMILION_HEX,
  getInkSealNote,
  getInkSealTitle,
  isInkSealId,
  resolveAppliedPostcardSeal,
  type InkSealId,
} from './inkSeals';
import { MUNGSIL_CAST, isMungsilVisitorId, type MungsilVisitorId } from './mungsilCast';
import {
  INK_STONE_CATALOG,
  isInkStoneId,
  isNightAmbientId,
  toLocalDateKey,
  type InkStoneId,
  type NightRitualEntry,
} from './nightRitualBridge';
import rawPhase3 from './phase3Content.data.json';
import {
  createInitialPhase1RaisingState,
  sanitizePhase1RaisingState,
  type Phase1RaisingState,
} from './raisingStore';
import { isValidEpochMs } from './refreshments';
import {
  isManualWeatherMood,
  resolveSolarTerm,
  type ManualWeatherMood,
} from './seasonalMoments';

export const HANJI_ARCHIVE_CATEGORIES = ['all', 'dream', 'season', 'postcard', 'seal'] as const;
export type HanjiArchiveCategory = (typeof HANJI_ARCHIVE_CATEGORIES)[number];
export type HanjiArchiveItemCategory = Exclude<HanjiArchiveCategory, 'all'>;

export const HANJI_ARCHIVE_MAX_ENTRIES = 200;
export const HANJI_ARCHIVE_DEFAULT_PAGE_SIZE = 20;
export const HANJI_ARCHIVE_BODY_MAX_GRAPHEMES = 140;
/** Upper safe timestamp bound (2100-01-01 UTC) to reject 1e16 and absurd future poisoned epochs */
export const MAX_SAFE_ARCHIVE_EPOCH_MS = Date.UTC(2100, 0, 1, 0, 0, 0);
export const MAX_SAFE_DAY_KEY = 47_482; // 2099-12-31 UTC epoch day
const FALLBACK_ARCHIVE_EPOCH_MS = Date.UTC(2026, 11, 22, 3, 0, 0);
const DEFAULT_KST_OFFSET_MIN = 540;
const DATE_KEY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_DATE_KEY_DRIFT_MS = 38 * 3_600_000; // 24h day span + +/-14h timezone offset

export function isSafeArchiveEpochMs(ms: unknown): ms is number {
  return isValidEpochMs(ms) && ms <= MAX_SAFE_ARCHIVE_EPOCH_MS;
}

export function isSafeDayKey(dayKey: unknown): dayKey is number {
  return (
    typeof dayKey === 'number' &&
    Number.isInteger(dayKey) &&
    dayKey >= 0 &&
    dayKey <= MAX_SAFE_DAY_KEY
  );
}

/** Validates real Gregorian YYYY-MM-DD (1970..2099, rejects 2026-02-31 / 9999-12-31) and optional createdAtMs coherence. */
export function isValidArchiveDateKey(dateKey: unknown, createdAtMs?: number): dateKey is string {
  if (typeof dateKey !== 'string') return false;
  const match = DATE_KEY_RE.exec(dateKey);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1970 || year > 2099 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const utc = new Date(Date.UTC(year, month - 1, day, 0, 0, 0));
  if (utc.toISOString().slice(0, 10) !== dateKey) {
    return false;
  }
  if (createdAtMs !== undefined) {
    if (!isSafeArchiveEpochMs(createdAtMs)) return false;
    if (Math.abs(utc.getTime() - createdAtMs) > MAX_DATE_KEY_DRIFT_MS) return false;
  }
  return true;
}

export interface HanjiArchiveItem {
  readonly id: string;
  readonly category: HanjiArchiveItemCategory;
  readonly subKind: 'night_ritual' | 'solar_term' | 'weather_mood' | 'mungsil_visit' | 'outing_postcard' | 'ink_seal';
  readonly timestampMs: number;
  readonly dateLabel: string;
  readonly title: string;
  readonly body: string;
  readonly accentHex: string;
  readonly glyph: string | null;
  readonly piiRedacted: boolean;
}

export interface HanjiArchiveSummary {
  readonly totalRecords: number;
  readonly unlockedSealCount: number;
  readonly totalSealCount: 12;
  readonly collectedPostcardCount: number;
  readonly totalPostcardCount: number;
  readonly nightRecordCount: number;
  readonly visitedFriendCount: number;
  readonly activeSeasonCount: number;
  readonly countsByCategory: Readonly<Record<HanjiArchiveCategory, number>>;
  readonly crisisFilteredCount: number;
  readonly piiRedactedCount: number;
}

export interface HanjiArchiveEmptyState {
  readonly title: string;
  readonly body: string;
}

export interface HanjiMemoryArchiveResult {
  readonly category: HanjiArchiveCategory;
  readonly locale: Locale;
  readonly quietApplied: boolean;
  readonly summary: HanjiArchiveSummary;
  readonly summaryText: string;
  readonly items: readonly HanjiArchiveItem[];
  readonly totalMatching: number;
  readonly offset: number;
  readonly pageSize: number;
  readonly hasMore: boolean;
  readonly nextOffset: number | null;
  readonly capped: boolean;
  readonly emptyState: HanjiArchiveEmptyState;
}

export interface BuildHanjiMemoryArchiveInput {
  readonly raisingState: Phase1RaisingState | null | undefined;
  readonly nightEntries?: readonly NightRitualEntry[] | null;
  readonly nowMs?: number;
  readonly tzOffsetMin?: number;
  readonly locale?: Locale;
  readonly category?: HanjiArchiveCategory;
  readonly offset?: number;
  readonly pageSize?: number;
  readonly quietMode?: boolean;
}

// Shared PII & control patterns synchronized with postcardShareCard.ts + Round 2 adversarial hardening
const NON_ZWJ_ZERO_WIDTH_RE = /[\u200B\u200C\uFEFF]/g;
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const CARD_RE = /(?<!\d)(?:\d{4}(?:\s*[-.\s]\s*)?){3}\d{4}(?!\d)/g;
const RRN_RE = /(?<!\d)\d{6}\s*[-\s]?\s*\d{7}(?!\d)/g;
const BANK_ACCOUNT_RE = /(?<!\d)\d{3,6}\s*[-\s]\s*\d{2,4}\s*[-\s]\s*\d{4,7}(?:\s*[-\s]\s*\d{1,4})?(?!\d)/g;
const KR_INTL_PHONE_RE =
  /(?<!\d)(?:\+?82(?:\s*[-.\s]\s*)?)(?:\(0\)|0)?(?:1[016789]|[2-6]\d?)(?:\s*[-.\s]\s*)?\d{3,4}(?:\s*[-.\s]\s*)?\d{4}(?!\d)/g;
const PHONE_RE =
  /(?<!\d)(?:\+?\d{1,3}\s*[-.\s]\s*)?(?:01[016789]|0[2-6]\d?|\(\d{2,3}\))(?:\s*[-.\s]\s*)?\d{3,4}(?:\s*[-.\s]\s*)?\d{4}(?!\d)/g;
const INTL_PHONE_RE = /\b\d{3}\s*[-.\s]\s*\d{3,4}\s*[-.\s]\s*\d{4}\b/g;
const PROTOCOL_URL_RE = /https?:\/\/[^\s]+/gi;
const BARE_URL_RE =
  /(?:www\.[^\s]+|\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|kr|co\.kr|co|be|ai|site|page|to|sh|uk|jp|us|so|me|io|ly|gg|link|app|dev|xyz|info|biz|tv|cc|gl|ink)(?:\/[^\s]*)?)/gi;
const OFFICIAL_IMPRINT_URL_RE = /^(?:https?:\/\/)?(?:www\.)?mongmang\.ink(?:\/[^\s]*)?$/i;
const EXCLAMATION_RE = /[!\uFF01]/g;

function isControlOrBidiCode(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069)
  );
}

export function stripArchiveControlAndBidi(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (code === 0x1b && input.charCodeAt(i + 1) === 0x5b) {
      i += 2;
      while (i < input.length) {
        const c = input.charCodeAt(i);
        if (c >= 0x40 && c <= 0x7e) break;
        i++;
      }
      continue;
    }
    if (isControlOrBidiCode(code)) continue;
    out += input[i]!;
  }
  return out;
}

export function truncateArchiveGraphemes(text: string, maxGraphemes: number): string {
  if (!text || maxGraphemes <= 0) return '';
  const SegmenterCtor = (
    Intl as unknown as {
      Segmenter?: new (
        locales?: string | string[],
        options?: { granularity: 'grapheme' },
      ) => { segment(input: string): Iterable<{ segment: string }> };
    }
  ).Segmenter;

  if (typeof SegmenterCtor === 'function') {
    const segmenter = new SegmenterCtor(undefined, { granularity: 'grapheme' });
    const out: string[] = [];
    for (const seg of segmenter.segment(text)) {
      if (out.length >= maxGraphemes) break;
      out.push(seg.segment);
    }
    return out.join('').trimEnd();
  }

  const chars = [...text];
  if (chars.length <= maxGraphemes) return text;
  let sliced = chars.slice(0, maxGraphemes).join('');
  while (sliced.endsWith('\u200D') || sliced.endsWith('\uFE0F')) {
    sliced = sliced.slice(0, -1);
  }
  return sliced.trimEnd();
}

function isOfficialImprintToken(token: string): boolean {
  if (!OFFICIAL_IMPRINT_URL_RE.test(token)) return false;
  return !token.includes('@');
}

/**
 * 0ms synchronous K3 109 fail-closed crisis evaluator over entire original text (before any truncation).
 * Synchronized with postcardShareCard.ts + worryCrisisGuard.ts + @mong/core v3.crisisMatch.
 */
export function checkArchiveCrisis(rawText: unknown): boolean {
  if (typeof rawText !== 'string') return true;
  if (rawText.trim().length === 0) return false;
  try {
    const stripped = stripArchiveControlAndBidi(rawText);
    const crisis = evaluateWorryCrisis(stripped);
    if (crisis.triggered) return true;
    const variants = normalizeCrisisProbeVariants(stripped);
    if (
      isCoreAnyCrisisText(variants.normalized) ||
      isCoreAnyCrisisText(variants.spaced) ||
      isCoreAnyCrisisText(variants.compact)
    ) {
      return true;
    }
    return false;
  } catch {
    return true;
  }
}

export interface ScrubbedArchiveText {
  readonly text: string;
  readonly piiRedacted: boolean;
}

/**
 * Strips ANSI/C0/C1/BiDi control characters, redacts emails, protocol/bare URLs (except mongmang.ink),
 * credit cards, RRNs, bank accounts, and domestic/international phone numbers, replaces exclamation marks,
 * and truncates grapheme-safely.
 */
export function scrubArchiveTextPii(
  rawText: unknown,
  maxGraphemes = HANJI_ARCHIVE_BODY_MAX_GRAPHEMES,
): ScrubbedArchiveText {
  if (typeof rawText !== 'string') return { text: '', piiRedacted: false };
  // Guard against multi-megabyte adversarial strings while keeping generous headroom for scrubbing
  const bounded = rawText.length > 20_000 ? rawText.slice(0, 20_000) : rawText;
  let piiRedacted = false;

  let cleaned = stripArchiveControlAndBidi(
    bounded.replace(NON_ZWJ_ZERO_WIDTH_RE, '').replace(/[\r\n\t]+/g, ' '),
  ).trim();

  cleaned = cleaned.replace(EMAIL_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(PROTOCOL_URL_RE, (match) => {
    if (isOfficialImprintToken(match)) return match;
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(BARE_URL_RE, (match) => {
    if (isOfficialImprintToken(match)) return match;
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(CARD_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(RRN_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(KR_INTL_PHONE_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(PHONE_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(INTL_PHONE_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(BANK_ACCOUNT_RE, () => {
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(EXCLAMATION_RE, '.').replace(/\s{2,}/g, ' ').trim();
  cleaned = truncateArchiveGraphemes(cleaned, maxGraphemes);
  return { text: cleaned, piiRedacted };
}

function normalizeTzOffsetMin(tzOffsetMin?: number): number {
  if (typeof tzOffsetMin === 'number' && Number.isFinite(tzOffsetMin) && Math.abs(tzOffsetMin) <= 14 * 60) {
    return Math.round(tzOffsetMin);
  }
  return DEFAULT_KST_OFFSET_MIN;
}

function formatDateLabel(epochMs: number, tzOffsetMin: number): string {
  return toLocalDateKey(epochMs, tzOffsetMin).replace(/-/g, '.');
}

function epochDayToLocalNoonMs(dayKey: number, tzOffsetMin: number): number | null {
  if (!Number.isFinite(dayKey) || dayKey < 0 || dayKey > 47_482) return null; // <= year 2099
  const utcMidnight = Math.floor(dayKey) * 86_400_000;
  const localNoon = utcMidnight + 12 * 3_600_000 - tzOffsetMin * 60_000;
  return isSafeArchiveEpochMs(localNoon) ? localNoon : null;
}

const STONE_LABEL_KEY: Readonly<Record<InkStoneId, `phase2.stone.${InkStoneId}`>> = {
  ochre: 'phase2.stone.ochre',
  celadon: 'phase2.stone.celadon',
  vermilion: 'phase2.stone.vermilion',
  indigo: 'phase2.stone.indigo',
  silver: 'phase2.stone.silver',
};

const WEATHER_LABEL_KEY: Readonly<Record<ManualWeatherMood, `phase3.weather.${ManualWeatherMood}`>> = {
  clear: 'phase3.weather.clear',
  rain: 'phase3.weather.rain',
  snow: 'phase3.weather.snow',
  mist: 'phase3.weather.mist',
  breeze: 'phase3.weather.breeze',
};

const EN_CAST_NAMES: Readonly<Record<MungsilVisitorId, string>> = {
  poksom: 'Poksom',
  jolgu: 'Jolgu',
  ppogwin: 'Ppogwin',
  dotolryeong: 'Dotolryeong',
};

const EN_DEST_NAMES: Readonly<Record<OutingDestinationId, string>> = {
  gyeongju: 'Cheomseongdae Starlight Path',
  andong: 'Hahoe Mist River Path',
  jeju: 'Camellia Stone Wall Path',
};

const EN_POSTCARD_COPY: Readonly<
  Record<OutingPostcardId, { readonly title: string; readonly lines: readonly [string, string] }>
> = {
  gyeongju_pc_1: {
    title: 'First Star over Cheomseongdae',
    lines: [
      'Stars settle above the stone tower past the wall,',
      'And evening dew lingers on the bojagi knot.',
    ],
  },
  gyeongju_pc_2: {
    title: 'Ink Scent in Banwolseong Pines',
    lines: [
      'On a day when old pine shadows stretch long,',
      'Quiet Gyeongju wind curls around each step.',
    ],
  },
  andong_pc_1: {
    title: 'Nakdong River Mist Pier',
    lines: [
      'Soft river mist rises beyond the Hahoe sandbar,',
      'And river murmurs soak into the hanji edge.',
    ],
  },
  andong_pc_2: {
    title: 'Rest Beneath Buyongdae Eaves',
    lines: [
      'Gazing down over the winding silver river,',
      'We folded a pinch of pine breeze in cloth.',
    ],
  },
  jeju_pc_1: {
    title: 'Crimson Camellia by the Wall',
    lines: [
      'Camellia blossoms bow beside dark basalt stone,',
      'Leaving crimson glow at the end of sea wind.',
    ],
  },
  jeju_pc_2: {
    title: 'Citrus Afternoon by the Oreum',
    lines: [
      'Following the low stone path at an easy pace,',
      'Jeju sunlight lingered softly in the pocket.',
    ],
  },
};

const CATEGORY_TIE_ORDER: Readonly<Record<HanjiArchiveItemCategory, number>> = {
  dream: 0,
  postcard: 1,
  seal: 2,
  season: 3,
};

function extractOutingCompletedTimestamp(
  completedOutingIds: readonly string[],
  destinationId: OutingDestinationId,
): number | null {
  let latest: number | null = null;
  const prefix = `outing_${destinationId}_`;
  for (const id of completedOutingIds) {
    if (!id.startsWith(prefix)) continue;
    const parts = id.split('_');
    const departedMs = Number(parts[2]);
    if (isSafeArchiveEpochMs(departedMs)) {
      const candidate = departedMs + 10_800_000;
      if (isSafeArchiveEpochMs(candidate) && (latest === null || candidate > latest)) {
        latest = candidate;
      }
    }
  }
  return latest;
}

export function isHanjiArchiveCategory(value: unknown): value is HanjiArchiveCategory {
  return typeof value === 'string' && (HANJI_ARCHIVE_CATEGORIES as readonly string[]).includes(value);
}

/**
 * Builds the unified, guilt-free Hanji Memory Archive timeline from existing local app states.
 */
export function buildHanjiMemoryArchive(input: BuildHanjiMemoryArchiveInput): HanjiMemoryArchiveResult {
  const locale: Locale = input?.locale === 'en' ? 'en' : 'ko';
  const category: HanjiArchiveCategory = isHanjiArchiveCategory(input?.category) ? input.category : 'all';
  const tzOffsetMin = normalizeTzOffsetMin(input?.tzOffsetMin);
  const quietApplied = input?.quietMode === true;
  const safeNowMs = isSafeArchiveEpochMs(input?.nowMs) ? Math.floor(input.nowMs) : FALLBACK_ARCHIVE_EPOCH_MS;

  const state: Phase1RaisingState = input?.raisingState
    ? sanitizePhase1RaisingState(input.raisingState)
    : createInitialPhase1RaisingState();

  const rawNightList: readonly unknown[] = Array.isArray(input?.nightEntries) ? input.nightEntries : [];
  const allItems: HanjiArchiveItem[] = [];
  let crisisFilteredCount = 0;
  let piiRedactedCount = 0;

  // 1) Dream / Night Inkstone entries
  const seenNightIds = new Set<string>();
  for (let i = 0; i < rawNightList.length; i++) {
    const raw = rawNightList[i];
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const e = raw as Record<string, unknown>;
    if (!isInkStoneId(e.stoneId) || !isNightAmbientId(e.ambientId)) continue;
    if (!isSafeArchiveEpochMs(e.createdAtMs)) continue;
    if (!isValidArchiveDateKey(e.dateKey, e.createdAtMs)) continue;

    const rawWhisper = typeof e.whisperText === 'string' ? e.whisperText : '';
    if (rawWhisper.length > 0 && checkArchiveCrisis(rawWhisper)) {
      crisisFilteredCount += 1;
      continue;
    }

    const scrubbed = scrubArchiveTextPii(rawWhisper, HANJI_ARCHIVE_BODY_MAX_GRAPHEMES);
    if (scrubbed.piiRedacted) {
      piiRedactedCount += 1;
    }

    const ts = Math.floor(e.createdAtMs);
    const id = `dream_${e.dateKey}_${ts}`;
    if (seenNightIds.has(id)) continue;
    seenNightIds.add(id);

    const stoneSpec = INK_STONE_CATALOG[e.stoneId];
    const stoneName = tIn(locale, STONE_LABEL_KEY[e.stoneId]);
    const body = quietApplied
      ? tIn(locale, 'phase6.archive.quietNotice')
      : scrubbed.text.length > 0
        ? scrubbed.text
        : tIn(locale, 'phase6.archive.dreamEmptyWhisper');

    allItems.push({
      id,
      category: 'dream',
      subKind: 'night_ritual',
      timestampMs: ts,
      dateLabel: e.dateKey.replace(/-/g, '.'),
      title: tIn(locale, 'phase6.archive.dreamTitle', { stone: stoneName }),
      body,
      accentHex: stoneSpec.inkHex,
      glyph: null,
      piiRedacted: scrubbed.piiRedacted,
    });
  }

  // 2) Season / Weather / Mungsil Veranda visits
  const seenSolarTermKeys = new Set<string>();
  const activeSeasonIds = new Set<string>();
  for (const dayKey of state.care.activeDayKeys) {
    const noonMs = epochDayToLocalNoonMs(dayKey, tzOffsetMin);
    if (noonMs === null) continue;
    const term = resolveSolarTerm(noonMs, tzOffsetMin);
    const year = toLocalDateKey(noonMs, tzOffsetMin).slice(0, 4);
    const dedupeKey = `${year}_${term.id}`;
    activeSeasonIds.add(term.id);
    if (seenSolarTermKeys.has(dedupeKey)) continue;
    seenSolarTermKeys.add(dedupeKey);

    const termName = locale === 'en' ? term.enName : term.koName;
    const termLine = quietApplied
      ? tIn(locale, 'phase6.archive.quietNotice')
      : locale === 'en'
        ? term.enLine
        : term.koLine;

    allItems.push({
      id: `season_term_${dedupeKey}`,
      category: 'season',
      subKind: 'solar_term',
      timestampMs: noonMs,
      dateLabel: formatDateLabel(noonMs, tzOffsetMin),
      title: tIn(locale, 'phase6.archive.seasonTermTitle', { term: termName }),
      body: termLine,
      accentHex: '#4E6E64',
      glyph: null,
      piiRedacted: false,
    });
  }

  // Non-clear experienced manual weather moments
  const fallbackWeatherTs = isSafeArchiveEpochMs(state.lastInteractionAtMs)
    ? state.lastInteractionAtMs
    : safeNowMs;
  for (let wIdx = 0; wIdx < state.inkSeals.experiencedWeathers.length; wIdx++) {
    const weather = state.inkSeals.experiencedWeathers[wIdx];
    if (!isManualWeatherMood(weather) || weather === 'clear') continue;
    const weatherCopy = rawPhase3.seasonal.weatherMoods[weather];
    const weatherLabel = tIn(locale, WEATHER_LABEL_KEY[weather]);
    const weatherTs = Math.max(1, fallbackWeatherTs - (wIdx + 1) * 1000);
    allItems.push({
      id: `season_weather_${weather}`,
      category: 'season',
      subKind: 'weather_mood',
      timestampMs: weatherTs,
      dateLabel: formatDateLabel(weatherTs, tzOffsetMin),
      title: tIn(locale, 'phase6.archive.seasonWeatherTitle', { weather: weatherLabel }),
      body: quietApplied
        ? tIn(locale, 'phase6.archive.quietNotice')
        : locale === 'en'
          ? weatherCopy.enLine
          : weatherCopy.koLine,
      accentHex: '#3E4F69',
      glyph: null,
      piiRedacted: false,
    });
  }

  // Mungsil veranda visitor encounters
  let visitedFriendCount = 0;
  for (const [fid, dayKey] of Object.entries(state.friendVisits.lastGreetedDayByFriend)) {
    if (!isMungsilVisitorId(fid) || typeof dayKey !== 'number') continue;
    visitedFriendCount += 1;
    const noonMs = epochDayToLocalNoonMs(dayKey, tzOffsetMin);
    if (noonMs === null) continue;
    const friendName = locale === 'en' ? EN_CAST_NAMES[fid] : MUNGSIL_CAST[fid].name;
    allItems.push({
      id: `season_visit_${fid}_${dayKey}`,
      category: 'season',
      subKind: 'mungsil_visit',
      timestampMs: noonMs + 1000,
      dateLabel: formatDateLabel(noonMs, tzOffsetMin),
      title: tIn(locale, 'phase6.archive.seasonVisitTitle', { friend: friendName }),
      body: quietApplied
        ? tIn(locale, 'phase6.archive.quietNotice')
        : tIn(locale, 'phase6.archive.seasonVisitBody', { friend: friendName }),
      accentHex: '#7A4E18',
      glyph: null,
      piiRedacted: false,
    });
  }

  // 3) Bojagi Outing Postcards
  for (let pIdx = 0; pIdx < state.outingArchive.postcardIds.length; pIdx++) {
    const postcardId = state.outingArchive.postcardIds[pIdx]!;
    const spec = ALL_OUTING_POSTCARDS.find((pc) => pc.id === postcardId);
    if (!spec || !isOutingDestinationId(spec.destinationId)) continue;

    const stamp = state.inkSeals.postcardStamps[postcardId];
    const resolvedSeal = resolveAppliedPostcardSeal(state.inkSeals, postcardId, locale);
    const completedTs = extractOutingCompletedTimestamp(
      state.outingArchive.completedOutingIds,
      spec.destinationId,
    );
    const postcardTs =
      stamp && isSafeArchiveEpochMs(stamp.stampedAtMs)
        ? stamp.stampedAtMs
        : completedTs !== null
          ? completedTs
          : isSafeArchiveEpochMs(state.lastInteractionAtMs)
            ? state.lastInteractionAtMs
            : Math.max(1, safeNowMs - (pIdx + 1) * 1000);

    const destName =
      locale === 'en' ? EN_DEST_NAMES[spec.destinationId] : OUTING_DESTINATIONS[spec.destinationId].name;
    const localized = locale === 'en' ? EN_POSTCARD_COPY[postcardId] : { title: spec.title, lines: spec.lines };

    allItems.push({
      id: `postcard_${postcardId}`,
      category: 'postcard',
      subKind: 'outing_postcard',
      timestampMs: postcardTs,
      dateLabel: formatDateLabel(postcardTs, tzOffsetMin),
      title: tIn(locale, 'phase6.archive.postcardTitle', { dest: destName, title: localized.title }),
      body: quietApplied
        ? tIn(locale, 'phase6.archive.quietNotice')
        : `${localized.lines[0]} ${localized.lines[1]}`,
      accentHex: spec.paletteHex[0],
      glyph: resolvedSeal?.appliedSeal.glyph ?? null,
      piiRedacted: false,
    });
  }

  // 4) Hanji Ink Seals (12-seal collection)
  for (const spec of INK_SEALS_LIST) {
    const unlockedAt = state.inkSeals.unlockedAtById[spec.id];
    if (!isSafeArchiveEpochMs(unlockedAt)) continue;
    const sealTitle = getInkSealTitle(spec, locale);
    const sealNote = quietApplied
      ? tIn(locale, 'phase6.archive.quietNotice')
      : getInkSealNote(spec, locale);

    allItems.push({
      id: `seal_${spec.id}`,
      category: 'seal',
      subKind: 'ink_seal',
      timestampMs: Math.floor(unlockedAt),
      dateLabel: formatDateLabel(unlockedAt, tzOffsetMin),
      title: tIn(locale, 'phase6.archive.sealTitle', { glyph: spec.glyph, title: sealTitle }),
      body: sealNote,
      accentHex: STAMP_VERMILION_HEX,
      glyph: spec.glyph,
      piiRedacted: false,
    });
  }

  // Deterministic newest-first sort
  allItems.sort((a, b) => {
    if (b.timestampMs !== a.timestampMs) return b.timestampMs - a.timestampMs;
    const catDiff = CATEGORY_TIE_ORDER[a.category] - CATEGORY_TIE_ORDER[b.category];
    if (catDiff !== 0) return catDiff;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });

  // [M-4] Compute category totals and filter by category BEFORE applying the 200-entry cap
  // so older seals and postcards remain visible alongside high-volume night entries.
  const counts = {
    all: allItems.length,
    dream: 0,
    season: 0,
    postcard: 0,
    seal: 0,
  };
  for (const item of allItems) {
    counts[item.category] += 1;
  }

  const unlockedSealCount = (Object.keys(state.inkSeals.unlockedAtById) as InkSealId[]).filter(
    (id) => isInkSealId(id) && isSafeArchiveEpochMs(state.inkSeals.unlockedAtById[id]),
  ).length;

  const summary: HanjiArchiveSummary = {
    totalRecords: allItems.length,
    unlockedSealCount,
    totalSealCount: 12,
    collectedPostcardCount: state.outingArchive.postcardIds.length,
    totalPostcardCount: ALL_OUTING_POSTCARDS.length,
    nightRecordCount: counts.dream,
    visitedFriendCount,
    activeSeasonCount: activeSeasonIds.size,
    countsByCategory: counts,
    crisisFilteredCount,
    piiRedactedCount,
  };

  const filteredByCat = category === 'all' ? allItems : allItems.filter((it) => it.category === category);
  const capped = filteredByCat.length > HANJI_ARCHIVE_MAX_ENTRIES;
  const matching = capped ? filteredByCat.slice(0, HANJI_ARCHIVE_MAX_ENTRIES) : filteredByCat;
  const rawPageSize =
    typeof input?.pageSize === 'number' && Number.isFinite(input.pageSize)
      ? Math.floor(input.pageSize)
      : HANJI_ARCHIVE_DEFAULT_PAGE_SIZE;
  const pageSize = Math.max(1, Math.min(HANJI_ARCHIVE_MAX_ENTRIES, rawPageSize));
  const rawOffset =
    typeof input?.offset === 'number' && Number.isFinite(input.offset) ? Math.floor(input.offset) : 0;
  const offset = Math.max(0, Math.min(matching.length, rawOffset));
  const pageItems = matching.slice(offset, offset + pageSize);
  const hasMore = offset + pageItems.length < matching.length;
  const nextOffset = hasMore ? offset + pageItems.length : null;

  const summaryText = tIn(locale, 'phase6.archive.summaryLine', {
    records: summary.totalRecords,
    seals: summary.unlockedSealCount,
    totalSeals: summary.totalSealCount,
  });

  const emptyState: HanjiArchiveEmptyState = {
    title: tIn(locale, 'phase6.archive.emptyTitle'),
    body:
      category === 'all'
        ? tIn(locale, 'phase6.archive.emptyBody')
        : tIn(locale, 'phase6.archive.emptyFilterBody'),
  };

  return {
    category,
    locale,
    quietApplied,
    summary,
    summaryText,
    items: pageItems,
    totalMatching: matching.length,
    offset,
    pageSize,
    hasMore,
    nextOffset,
    capped,
    emptyState,
  };
}
