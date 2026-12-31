// Phase 9 Hanji Dream Postcard Share Card — Offline Viral Export Pure Engine.
// - Museum-grade offline share card combining seasonal 24-solar-term hanji palette (light/dark WCAG AAA & SC 1.4.11),
//   owned ink seal (or default hanji colophon mark when 0 seals unlocked; unowned/locked seals blocked fail-closed),
//   and curated Mungsil warm whisper line.
// - Privacy & Safety Invariants:
//   * Structurally excludes raw worry / night diary text (unknown smuggled worry fields are never read into output,
//     yet still scanned for K3 109 crisis phrases so crisis attempts fail-closed in 0ms).
//   * 22-vector broad-spectrum PII & control/BiDi scrubbing + double-validation before return.
//   * 0ms sync K3 109 fail-closed guard (overdose, self-harm, obfuscated variants) with 0 bytes stored.
//   * 0 Hangul tokens in locale='en', 0 QA-3 coaching/guilt/streak/exclamation tokens, 0 tracking query params.
//   * 3-stage envelope unfold physics staging synced with livingMotion.ts (useNativeDriver: true, reduceMotion/quiet safe).
import { isCoreAnyCrisisText } from '../game/crisisFlow';
import { evaluateWorryCrisis, normalizeCrisisProbeVariants } from '../game/worryCrisisGuard';
import type { Locale } from '../i18n';
import rawDreamPostcard from './hanjiDreamPostcard.data.json';
import {
  INK_SEALS_CATALOG,
  STAMP_VERMILION_HEX,
  getInkSealTitle,
  getUnlockedInkSealList,
  isInkSealId,
  sanitizeInkSealState,
  type InkSealId,
  type InkSealState,
} from './inkSeals';
import {
  REDUCED_MOTION_MAX_OPACITY_MS,
  resolveLivingSpringPreset,
} from './livingMotion';
import type { SelectedMungsilDialogue } from './mungsilDialogue';
import {
  resolveSeasonalMicroMoment,
  type ManualWeatherMood,
  type SeasonalSeasonId,
  type SolarTermId,
} from './seasonalMoments';

export const DREAM_POSTCARD_IMPRINT = rawDreamPostcard.imprintDomain;
export const DREAM_POSTCARD_MAX_RAW_CHARS = 5_000;
export const DREAM_POSTCARD_WHISPER_MAX_GRAPHEMES = 72;

export type HanjiPostcardSurfaceMode = 'light' | 'dark';

export interface DreamPostcardWhisperPreset {
  readonly id: string;
  readonly season: SeasonalSeasonId;
  readonly ko: string;
  readonly en: string;
}

export const DREAM_POSTCARD_WHISPERS: readonly DreamPostcardWhisperPreset[] =
  rawDreamPostcard.whispers as readonly DreamPostcardWhisperPreset[];

export interface DreamPostcardPaletteTokens {
  readonly paperBg: string;
  readonly envelopeBg: string;
  readonly envelopeFlapBg: string;
  readonly inkPrimary: string;
  readonly inkSecondary: string;
  readonly accentInk: string;
  readonly borderRule: string;
  readonly sealBg: string;
  readonly sealText: string;
  readonly sealBorder: string;
  readonly sealRingHex: string;
  readonly sealRingAlpha: number;
}

// All 80 text/non-text pairs verified with Python alpha compositing across paperBg/envelopeBg/envelopeFlapBg:
// text >= 7.36:1 (WCAG AAA) and non-text borders/rings >= 4.42:1 (WCAG SC 1.4.11).
// Track v3-A MSDS v1.0 Worldview Convergence:
// - Daylight unifies warm cream wool & paper (#FFFDF9 / #FBF4EA / #2D201A / #5C483F).
// - Moonlit Ink unifies Cozy Attic Night warm charcoal-espresso (#221B17 / #181310 / #2B221D / #F7EFE6 / #D6C6B8)
//   with authentic lacquer vermilion seals (#94281A / #FFFDF9).
export const DREAM_POSTCARD_SEASON_THEMES: Readonly<
  Record<SeasonalSeasonId, Readonly<Record<HanjiPostcardSurfaceMode, DreamPostcardPaletteTokens>>>
> = {
  spring: {
    light: {
      paperBg: '#FFFDF9',
      envelopeBg: '#FBF4EA',
      envelopeFlapBg: '#F6ECDE',
      inkPrimary: '#2D201A',
      inkSecondary: '#5C483F',
      accentInk: '#234D41',
      borderRule: '#746256',
      sealBg: '#852618',
      sealText: '#FFFDF9',
      sealBorder: '#852618',
      sealRingHex: '#852618',
      sealRingAlpha: 0.78,
    },
    dark: {
      paperBg: '#221B17',
      envelopeBg: '#181310',
      envelopeFlapBg: '#2B221D',
      inkPrimary: '#F7EFE6',
      inkSecondary: '#D6C6B8',
      accentInk: '#95DAC2',
      borderRule: '#A49386',
      sealBg: '#94281A',
      sealText: '#FFFDF9',
      sealBorder: '#E6B5A6',
      sealRingHex: '#E69884',
      sealRingAlpha: 0.8,
    },
  },
  summer: {
    light: {
      paperBg: '#FFFDF9',
      envelopeBg: '#FAF3E8',
      envelopeFlapBg: '#F5EBDC',
      inkPrimary: '#2D201A',
      inkSecondary: '#5C483F',
      accentInk: '#214D40',
      borderRule: '#726155',
      sealBg: '#852618',
      sealText: '#FFFDF9',
      sealBorder: '#852618',
      sealRingHex: '#852618',
      sealRingAlpha: 0.78,
    },
    dark: {
      paperBg: '#201B17',
      envelopeBg: '#171310',
      envelopeFlapBg: '#29221D',
      inkPrimary: '#F7EFE6',
      inkSecondary: '#D6C6B8',
      accentInk: '#98DEC6',
      borderRule: '#A29386',
      sealBg: '#94281A',
      sealText: '#FFFDF9',
      sealBorder: '#E6B5A6',
      sealRingHex: '#E69884',
      sealRingAlpha: 0.8,
    },
  },
  autumn: {
    light: {
      paperBg: '#FFFBF4',
      envelopeBg: '#FBF2E5',
      envelopeFlapBg: '#F6ECDE',
      inkPrimary: '#2D201A',
      inkSecondary: '#5C483F',
      accentInk: '#663F0E',
      borderRule: '#736052',
      sealBg: '#852618',
      sealText: '#FFFDF9',
      sealBorder: '#852618',
      sealRingHex: '#852618',
      sealRingAlpha: 0.78,
    },
    dark: {
      paperBg: '#241C17',
      envelopeBg: '#181310',
      envelopeFlapBg: '#2E231D',
      inkPrimary: '#F7EFE6',
      inkSecondary: '#D6C6B8',
      accentInk: '#FFD5A1',
      borderRule: '#A89688',
      sealBg: '#94281A',
      sealText: '#FFFDF9',
      sealBorder: '#E6B5A6',
      sealRingHex: '#E69884',
      sealRingAlpha: 0.8,
    },
  },
  winter: {
    light: {
      paperBg: '#FFFDF9',
      envelopeBg: '#FBF4EA',
      envelopeFlapBg: '#F5EBDC',
      inkPrimary: '#2D201A',
      inkSecondary: '#5C483F',
      accentInk: '#22344F',
      borderRule: '#746256',
      sealBg: '#852618',
      sealText: '#FFFDF9',
      sealBorder: '#852618',
      sealRingHex: '#852618',
      sealRingAlpha: 0.78,
    },
    dark: {
      paperBg: '#221B17',
      envelopeBg: '#181310',
      envelopeFlapBg: '#2B221D',
      inkPrimary: '#F7EFE6',
      inkSecondary: '#D6C6B8',
      accentInk: '#B8D0FA',
      borderRule: '#A49386',
      sealBg: '#94281A',
      sealText: '#FFFDF9',
      sealBorder: '#E6B5A6',
      sealRingHex: '#E69884',
      sealRingAlpha: 0.8,
    },
  },
};

export interface HanjiDreamSeasonTheme {
  readonly season: SeasonalSeasonId;
  readonly solarTermId: SolarTermId;
  readonly solarTermName: string;
  readonly seasonLabel: string;
  readonly badgeText: string;
  readonly poeticSubLine: string;
  readonly surfaceMode: HanjiPostcardSurfaceMode;
  readonly palette: DreamPostcardPaletteTokens;
}

export interface HanjiDreamSealEmblem {
  readonly sealId: InkSealId | null;
  readonly isDefaultMark: boolean;
  readonly glyph: string;
  readonly title: string;
  readonly pigmentHex: typeof STAMP_VERMILION_HEX;
  readonly stampLine: string;
}

export interface HanjiDreamPostcardModel {
  readonly locale: Locale;
  readonly seasonTheme: HanjiDreamSeasonTheme;
  readonly sealEmblem: HanjiDreamSealEmblem;
  readonly whisperLine: string;
  readonly whisperId: string;
  readonly piiRedacted: boolean;
  readonly imprintDomain: string;
  readonly footerCaption: string;
  readonly shareTitle: string;
  readonly sharePayloadText: string;
  readonly altText: string;
}

/**
 * Structurally excludes any raw worry or night diary fields.
 * Only accepts seasonal timing, owned InkSealState, curated whisper preset / Mungsil dialogue,
 * or a heavily scrubbed & validated safeQuoteCandidate.
 */
export interface BuildHanjiDreamPostcardInput {
  readonly nowMs: number;
  readonly tzOffsetMin?: number;
  readonly weatherMood?: ManualWeatherMood;
  readonly inkSeals?: InkSealState | null;
  readonly selectedSealId?: InkSealId | null;
  readonly whisperPresetId?: string | null;
  readonly featuredDialogue?: SelectedMungsilDialogue | null;
  readonly safeQuoteCandidate?: string | null;
  readonly locale?: Locale;
  readonly surfaceMode?: HanjiPostcardSurfaceMode;
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
}

export type HanjiDreamPostcardFailureReason =
  | 'invalid_input'
  | 'quiet_mode_blocked'
  | 'seal_not_unlocked'
  | 'input_too_long'
  | 'crisis_guard_triggered'
  | 'invariant_violation';

export type HanjiDreamPostcardResult =
  | {
      readonly ok: true;
      readonly card: HanjiDreamPostcardModel;
      readonly crisisTriggered: false;
    }
  | {
      readonly ok: false;
      readonly reason: HanjiDreamPostcardFailureReason;
      readonly crisisTriggered: boolean;
      readonly primaryHotline?: '109';
      readonly secondaryHotline?: '1577-0199';
      readonly bytesStored: 0;
    };

export interface PostcardEnvelopeStageFrame {
  readonly durationMs: number;
  readonly flapLiftDeg: number;
  readonly flapTranslateY: number;
  readonly cardTranslateY: number;
  readonly cardScale: number;
  readonly cardOpacity: number;
  readonly sealScale: number;
  readonly sealRingScale: number;
  readonly sealRingOpacity: number;
}

export interface PostcardEnvelopeStagingSpec {
  readonly useNativeDriver: true;
  readonly halted: boolean;
  readonly isReducedMotionFallback: boolean;
  readonly scaleDelta: number;
  readonly translateDelta: number;
  readonly sealDelayMs: number;
  readonly opacityDurationMs: number;
  readonly totalDurationMs: number;
  readonly anticipation: PostcardEnvelopeStageFrame;
  readonly unfold: PostcardEnvelopeStageFrame;
  readonly settle: PostcardEnvelopeStageFrame;
}

export interface ComputeEnvelopeStagingInput {
  readonly reduceMotion?: boolean;
  readonly quietMode?: boolean;
}

export interface ScrubbedDreamPostcardText {
  readonly text: string;
  readonly piiRedacted: boolean;
}

// ---------------------------------------------------------------------------
// Regex guards (unicode escapes only -> 100% i18n-static compliant)
// ---------------------------------------------------------------------------
const HANGUL_RE = /[\u1100-\u11FF\u3130-\u318F\uAC00-\uD7A3]/;
const EXCLAMATION_RE = /[!\uFF01]/g;

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PROTOCOL_URL_RE = /https?:\/\/[^\s]+/gi;
const HOST_PORT_URL_RE = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}:\d{1,5}(?:\/[^\s]*)?(?:\?[^\s]*)?(?:#[^\s]*)?/gi;
const BARE_URL_RE =
  /(?:www\.[^\s]+|\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|kr|co\.kr|co|be|ai|site|page|to|sh|uk|jp|us|so|me|io|ly|gg|link|app|dev|xyz|info|biz|tv|cc|gl|ink|shop|store|online|ee|la|edu|gov|cn|de|fr|top|club|pro|ca|au|in|ru|nl|se|ch|it|es|br|mx|sg|hk|tw|vn|th|id|my|ph|nz|tech|cloud|space|live|life|world|today|email|news|media|blog|wiki|bio|fm|im|ws|cx|vc|ac|is|no|fi|dk|at|pl|cz|hu|ro|gr|pt|ie|il|ae|sa|za)(?::\d{1,5})?(?:\/[^\s]*)?(?:\?[^\s]*)?(?:#[^\s]*)?(?=$|[\s/:?#),;\]"'\u2019\u201D!\uFF01\u3002]|\.(?=$|\s|[.!?\uFF01\u3002),;\]"'\u2019\u201D])))/gi;
const OFFICIAL_BARE_IMPRINT_RE = /^mongmang\.ink$/i;
const SOCIAL_HANDLE_RE = /(?<!\w)@[a-z0-9._-]{2,32}\b/gi;
const IPV4_RE = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
const CARD_16_RE = /(?<!\d)(?:\d{4}(?:\s*[-.\s\u00B7\u2022/]\s*)?){3}\d{4}(?!\d)/g;
const CARD_15_RE = /(?<!\d)\d{4}\s*[-.\s\u00B7\u2022/]?\s*\d{6}\s*[-.\s\u00B7\u2022/]?\s*\d{5}(?!\d)/g;
const RRN_RE = /(?<!\d)\d{6}\s*[-.\s\u00B7\u2022/]?\s*\d{7}(?!\d)/g;
const KR_INTL_PHONE_RE =
  /(?<!\d)(?:\+?82(?:\s*[-.\s\u00B7\u2022/]\s*)?)(?:\(0\)|0)?(?:1[016789]|[2-6]\d?)(?:\s*[-.\s\u00B7\u2022/]\s*)?\d{3,4}(?:\s*[-.\s\u00B7\u2022/]\s*)?\d{4}(?!\d)/g;
const KR_COMPACT_MOBILE_RE = /(?<!\d)01[016789]\d{7,8}(?!\d)/g;
const PHONE_RE =
  /(?<!\d)(?:\+?\d{1,3}\s*[-.\s\u00B7\u2022/]\s*)?(?:01[016789]|0[2-6]\d?|\(\d{2,3}\))(?:\s*[-.\s\u00B7\u2022/]\s*)?\d{3,4}(?:\s*[-.\s\u00B7\u2022/]\s*)?\d{4}(?!\d)/g;
const INTL_PHONE_RE = /\b\d{3}\s*[-.\s\u00B7\u2022/]\s*\d{3,4}\s*[-.\s\u00B7\u2022/]\s*\d{4}\b/g;
const BANK_ACCOUNT_RE =
  /(?<!\d)\d{3,6}\s*[-\s\u00B7\u2022/]\s*\d{2,4}\s*[-\s\u00B7\u2022/]\s*\d{4,7}(?:\s*[-\s\u00B7\u2022/]\s*\d{1,4})?(?!\d)/g;
const SPACED_DIGITS_RE = /(?<!\d)(?:\d[\s.\-\u00B7\u2022/]?){8,}\d(?!\d)/g;
const LONG_CONSECUTIVE_DIGITS_RE = /(?<!\d)\d{9,}(?!\d)/g;
// Korean road-name + apt dong/ho address pattern (unicode escaped)
const KR_STREET_ADDRESS_RE =
  /[\uAC00-\uD7A3]{2,12}(?:\uB85C|\uAE38)\s*\d{1,5}(?:-\d{1,4})?(?:\s*\d{1,4}\uB3D9)?(?:\s*\d{1,5}\uD638)?/g;
const KR_APT_UNIT_RE = /\b\d{1,4}\uB3D9\s*\d{1,5}\uD638|\b\d{1,4}\uB3D9|\b\d{1,5}\uD638/g;

// Extended K3 109 overdose / self-harm variants (unicode escaped for i18n-static compliance)
const EXTENDED_KR_CRISIS_PATTERNS: readonly RegExp[] = [
  /(?:\uC57D|\uC54C\uC57D|\uC218\uBA74\uC81C|\uC2E0\uACBD\uC548\uC815\uC81C|\uC6B0\uC6B8\uC99D\uC57D).{0,12}(?:\uC0BC[\uCF1C\uCF30\uD0A4\uD0A8\uD0AC]|\uBA39\uC5B4\s*\uBC84|\uD138\uC5B4|\uACFC\uB2E4\s*\uBCF5\uC6A9|\uD55C\uBC88\uC5D0\s*\uBA39)/,
];

const ALLOWED_INPUT_KEYS = new Set<string>([
  'nowMs',
  'tzOffsetMin',
  'weatherMood',
  'inkSeals',
  'selectedSealId',
  'whisperPresetId',
  'featuredDialogue',
  'safeQuoteCandidate',
  'locale',
  'surfaceMode',
  'reduceMotion',
  'quietMode',
]);

// QA-3 forbidden coaching / guilt / streak / medical / exclamation patterns
const QA3_COACHING_OR_GUILT_RE = new RegExp(
  [
    '\\uD574\\uBCF4\\uC138\\uC694', // 해보세요
    '\\uD574\\s*\\uBCF4\\uC138\\uC694', // 해 보세요
    '\\uC218\\uACE0\\uD588\\uC5B4\\uC694', // 수고했어요
    '\\uC751\\uC6D0\\uD574\\uC694', // 응원해요
    '\\uD798\\uB0B4\\uC138\\uC694', // 힘내세요
    '\\uC798\\uD588\\uC5B4\\uC694', // 잘했어요
    '\\uAD1C\\uCC2E\\uC544\\uC694', // 괜찮아요
    '\\uB193\\uCCD0|\\uB193\\uCCE4', // 놓쳐/놓쳤
    '\\uC5F0\\uC18D', // 연속
    '\\uC548\\s*\\uC654', // 안 왔
    '\\uC2A4\\uD2B8\\uB9AD', // 스트릭
    '\\uCE58\\uB9E4|\\uCE58\\uB8CC|\\uC9C4\\uB2E8', // 치매/치료/진단
    '\\b(?:try\\s+to|you\\s+should|streak|missed\\s+day|therapy|dementia|diagnos\\w*)\\b',
    '[!\\uFF01]',
  ].join('|'),
  'i',
);

function isUnconditionalInvisibleCode(code: number): boolean {
  return (
    code === 0x00ad ||
    code === 0x034f ||
    code === 0x061c ||
    code === 0x180e ||
    code === 0x200b ||
    code === 0x200c ||
    code === 0x200e ||
    code === 0x200f ||
    code === 0x2060 ||
    code === 0xfeff
  );
}

function stripAllInvisibleAndZwj(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 0x200d || isUnconditionalInvisibleCode(code)) continue;
    out += input[i]!;
  }
  return out;
}

function isEmojiJoinableCodeUnit(code: number): boolean {
  if (code < 0x2600) return false;
  if (code >= 0xac00 && code <= 0xd7a3) return false;
  if (code >= 0xff00 && code <= 0xffef) return false;
  return true;
}

/** Strips invisible format chars and non-emoji ZWJ, and normalizes wide-width ASCII/dashes to ASCII */
function normalizePiiSurface(input: string): string {
  let noUncond = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (isUnconditionalInvisibleCode(code)) continue;
    noUncond += input[i]!;
  }
  let out = '';
  for (let i = 0; i < noUncond.length; i += 1) {
    const ch = noUncond[i]!;
    const code = noUncond.charCodeAt(i);
    if (code === 0x200d) {
      const prev = i > 0 ? noUncond.charCodeAt(i - 1) : 0;
      const next = i + 1 < noUncond.length ? noUncond.charCodeAt(i + 1) : 0;
      if (isEmojiJoinableCodeUnit(prev) && isEmojiJoinableCodeUnit(next)) {
        out += ch;
      }
      continue;
    }
    // Wide-width ASCII (U+FF01..U+FF5E) -> standard ASCII (0x21..0x7E)
    if (code >= 0xff01 && code <= 0xff5e) {
      out += String.fromCharCode(code - 0xfee0);
      continue;
    }
    if (code === 0x3000) {
      out += ' ';
      continue;
    }
    if ((code >= 0x2010 && code <= 0x2015) || code === 0x2212) {
      out += '-';
      continue;
    }
    out += ch;
  }
  return out;
}

function isControlOrBidiCode(code: number): boolean {
  return (
    code <= 0x1f ||
    (code >= 0x7f && code <= 0x9f) ||
    (code >= 0x202a && code <= 0x202e) ||
    (code >= 0x2066 && code <= 0x2069)
  );
}

function stripAnsiAndControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code === 0x1b && input.charCodeAt(i + 1) === 0x5b) {
      i += 2;
      while (i < input.length) {
        const c = input.charCodeAt(i);
        if (c >= 0x40 && c <= 0x7e) break;
        i += 1;
      }
      continue;
    }
    if (isControlOrBidiCode(code)) continue;
    out += input[i]!;
  }
  return out;
}

function hasControlOrBidiChars(input: string, allowNewline: boolean): boolean {
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (allowNewline && (code === 0x0a || code === 0x0d)) continue;
    if (isControlOrBidiCode(code)) return true;
  }
  return false;
}

function hasUnpairedSurrogate(input: string): boolean {
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

function stripUnpairedSurrogates(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = input.charCodeAt(i + 1);
      if (next >= 0xdc00 && next <= 0xdfff) {
        out += input[i]! + input[i + 1]!;
        i += 1;
      }
      continue;
    }
    if (code >= 0xdc00 && code <= 0xdfff) continue;
    out += input[i]!;
  }
  return out;
}

function truncateGraphemesSafe(text: string, maxGraphemes: number): string {
  if (!text || maxGraphemes <= 0) return '';
  const safe = stripUnpairedSurrogates(text);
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
    for (const seg of segmenter.segment(safe)) {
      if (out.length >= maxGraphemes) break;
      out.push(seg.segment);
    }
    return stripUnpairedSurrogates(out.join('')).trimEnd();
  }

  const chars = [...safe];
  if (chars.length <= maxGraphemes) return safe;
  let sliced = chars.slice(0, maxGraphemes).join('');
  while (sliced.endsWith('\u200D') || sliced.endsWith('\uFE0F')) {
    sliced = sliced.slice(0, -1);
  }
  return stripUnpairedSurrogates(sliced).trimEnd();
}

/** 0ms synchronous K3 109 fail-closed evaluator over raw strings (before truncation) */
export function checkDreamPostcardCrisis(rawText: unknown): boolean {
  if (typeof rawText !== 'string') return false;
  if (rawText.trim().length === 0) return false;
  try {
    // Cap scan window to protect against multi-MB ReDoS while checking both start & end
    const probe =
      rawText.length > 20_000
        ? `${rawText.slice(0, 10_000)} ${rawText.slice(-10_000)}`
        : rawText;
    const rawStripped = stripAnsiAndControlChars(stripAllInvisibleAndZwj(probe));
    const nfkcStripped = rawStripped.normalize('NFKC');
    const surfaces = nfkcStripped === rawStripped ? [rawStripped] : [rawStripped, nfkcStripped];
    for (const surface of surfaces) {
      const crisis = evaluateWorryCrisis(surface);
      if (crisis.triggered) return true;
      const variants = normalizeCrisisProbeVariants(surface);
      if (
        isCoreAnyCrisisText(variants.normalized) ||
        isCoreAnyCrisisText(variants.spaced) ||
        isCoreAnyCrisisText(variants.compact)
      ) {
        return true;
      }
      if (
        EXTENDED_KR_CRISIS_PATTERNS.some(
          (re) => re.test(variants.normalized) || re.test(variants.spaced) || re.test(variants.compact),
        )
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return true;
  }
}

function scanUnknownValueForCrisis(
  value: unknown,
  depth: number,
  seen: WeakSet<object>,
  budget: { remaining: number },
): boolean {
  if (budget.remaining <= 0 || depth > 4 || value === null || value === undefined) return false;
  budget.remaining -= 1;
  if (typeof value === 'string') {
    return checkDreamPostcardCrisis(value);
  }
  if (typeof value !== 'object') return false;
  if (seen.has(value)) return false;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) {
      if (scanUnknownValueForCrisis(item, depth + 1, seen, budget)) return true;
    }
    return false;
  }
  for (const key of Object.keys(value as Record<string, unknown>)) {
    if (scanUnknownValueForCrisis((value as Record<string, unknown>)[key], depth + 1, seen, budget)) {
      return true;
    }
  }
  return false;
}

/** Recursively scans ALL non-whitelisted top-level and nested fields (depth <= 4) for smuggled K3 109 crisis strings */
function scanObjectForSmuggledCrisis(rawObj: Record<string, unknown>): boolean {
  const seen = new WeakSet<object>();
  seen.add(rawObj);
  const budget = { remaining: 256 };
  for (const key of Object.keys(rawObj)) {
    if (ALLOWED_INPUT_KEYS.has(key)) continue;
    if (scanUnknownValueForCrisis(rawObj[key], 1, seen, budget)) return true;
  }
  return false;
}

/**
 * Broad-spectrum 22-vector PII & control/BiDi scrubber for dream postcard quotes.
 * Strips non-emoji ZWJ/U+2060/U+00AD/zero-width invisibles, normalizes wide-width ASCII,
 * removes RRN, KR/intl phones (+82, 010, landlines, US, middot/spaced digits), 15/16-digit cards,
 * bank accounts, 9+ consecutive digits, emails, protocol/colon-port/bare URLs (with TLD boundary
 * for zero English false positives), social handles, IPv4, KR street/apt addresses, ANSI/BiDi control chars,
 * and exclamation marks.
 */
export function scrubDreamPostcardPii(
  rawText: unknown,
  maxGraphemes = DREAM_POSTCARD_WHISPER_MAX_GRAPHEMES,
): ScrubbedDreamPostcardText {
  if (typeof rawText !== 'string') return { text: '', piiRedacted: false };
  const bounded = rawText.length > 20_000 ? rawText.slice(0, 20_000) : rawText;
  let piiRedacted = false;

  const normalizedSurface = normalizePiiSurface(bounded);
  let cleaned = stripAnsiAndControlChars(normalizedSurface.replace(/[\r\n\t]+/g, ' ')).trim();
  cleaned = stripUnpairedSurrogates(cleaned);

  const redact = (re: RegExp) => {
    re.lastIndex = 0;
    cleaned = cleaned.replace(re, () => {
      piiRedacted = true;
      return '';
    });
    re.lastIndex = 0;
  };

  redact(EMAIL_RE);
  redact(PROTOCOL_URL_RE);
  redact(HOST_PORT_URL_RE);
  redact(BARE_URL_RE);
  redact(SOCIAL_HANDLE_RE);
  redact(IPV4_RE);
  redact(CARD_16_RE);
  redact(CARD_15_RE);
  redact(RRN_RE);
  redact(KR_INTL_PHONE_RE);
  redact(KR_COMPACT_MOBILE_RE);
  redact(PHONE_RE);
  redact(INTL_PHONE_RE);
  redact(BANK_ACCOUNT_RE);
  redact(SPACED_DIGITS_RE);
  redact(LONG_CONSECUTIVE_DIGITS_RE);
  redact(KR_STREET_ADDRESS_RE);
  redact(KR_APT_UNIT_RE);

  cleaned = cleaned.replace(EXCLAMATION_RE, '.').replace(/\s{2,}/g, ' ').trim();
  cleaned = truncateGraphemesSafe(cleaned, maxGraphemes);
  return { text: cleaned, piiRedacted };
}

function containsForbiddenPiiInPayload(text: string): boolean {
  if (!text) return false;
  if (hasControlOrBidiChars(text, true) || hasUnpairedSurrogate(text)) return true;

  const checkSurface = normalizePiiSurface(text);
  const directPatterns = [
    EMAIL_RE,
    HOST_PORT_URL_RE,
    SOCIAL_HANDLE_RE,
    IPV4_RE,
    CARD_16_RE,
    CARD_15_RE,
    RRN_RE,
    KR_INTL_PHONE_RE,
    KR_COMPACT_MOBILE_RE,
    PHONE_RE,
    INTL_PHONE_RE,
    BANK_ACCOUNT_RE,
    SPACED_DIGITS_RE,
    LONG_CONSECUTIVE_DIGITS_RE,
    KR_STREET_ADDRESS_RE,
    KR_APT_UNIT_RE,
  ];
  for (const re of directPatterns) {
    re.lastIndex = 0;
    const hit = re.test(checkSurface);
    re.lastIndex = 0;
    if (hit) return true;
  }

  for (const urlRe of [PROTOCOL_URL_RE, BARE_URL_RE]) {
    urlRe.lastIndex = 0;
    const matches = checkSurface.match(urlRe);
    urlRe.lastIndex = 0;
    if (matches) {
      for (const m of matches) {
        if (!OFFICIAL_BARE_IMPRINT_RE.test(m)) return true;
      }
    }
  }
  return false;
}

function pickCuratedWhisper(
  season: SeasonalSeasonId,
  whisperPresetId: string | null | undefined,
): DreamPostcardWhisperPreset {
  if (typeof whisperPresetId === 'string' && whisperPresetId.length > 0) {
    const found = DREAM_POSTCARD_WHISPERS.find((w) => w.id === whisperPresetId);
    if (found) return found;
  }
  return (
    DREAM_POSTCARD_WHISPERS.find((w) => w.season === season) ?? DREAM_POSTCARD_WHISPERS[0]!
  );
}

/**
 * Builds an offline museum-grade Hanji Dream Postcard Share Card model with strict fail-closed guards.
 */
export function buildHanjiDreamPostcard(
  input: BuildHanjiDreamPostcardInput,
): HanjiDreamPostcardResult {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {
      ok: false,
      reason: 'invalid_input',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  const rawRecord = input as unknown as Record<string, unknown>;

  // 1) 0ms sync K3 109 crisis scan over any candidate, string field, or smuggled/nested keys BEFORE anything else
  if (
    checkDreamPostcardCrisis(input.safeQuoteCandidate) ||
    checkDreamPostcardCrisis(input.featuredDialogue?.text) ||
    checkDreamPostcardCrisis(input.whisperPresetId) ||
    checkDreamPostcardCrisis(input.selectedSealId) ||
    scanObjectForSmuggledCrisis(rawRecord)
  ) {
    return {
      ok: false,
      reason: 'crisis_guard_triggered',
      crisisTriggered: true,
      primaryHotline: '109',
      secondaryHotline: '1577-0199',
      bytesStored: 0,
    };
  }

  if (input.quietMode === true) {
    return {
      ok: false,
      reason: 'quiet_mode_blocked',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  // 2) > 5,000 char adversarial length fail-closed guard
  if (
    typeof input.safeQuoteCandidate === 'string' &&
    input.safeQuoteCandidate.length > DREAM_POSTCARD_MAX_RAW_CHARS
  ) {
    return {
      ok: false,
      reason: 'input_too_long',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const surfaceMode: HanjiPostcardSurfaceMode = input.surfaceMode === 'dark' ? 'dark' : 'light';
  const cleanSeals = sanitizeInkSealState(input.inkSeals);
  const copy = locale === 'en' ? rawDreamPostcard.shareCopy.en : rawDreamPostcard.shareCopy.ko;

  // 3) Seal verification — block unowned / locked / unknown / __proto__ seal spoiler or injection fail-closed
  let resolvedSealId: InkSealId | null = null;
  const rawSelectedSeal: unknown = input.selectedSealId;
  if (rawSelectedSeal !== undefined && rawSelectedSeal !== null && rawSelectedSeal !== '') {
    if (
      !isInkSealId(rawSelectedSeal) ||
      cleanSeals.unlockedAtById[rawSelectedSeal] === undefined
    ) {
      return {
        ok: false,
        reason: 'seal_not_unlocked',
        crisisTriggered: false,
        bytesStored: 0,
      };
    }
    resolvedSealId = rawSelectedSeal;
  } else {
    const unlocked = getUnlockedInkSealList(cleanSeals);
    if (unlocked.length > 0) {
      // Pick most recently unlocked seal deterministically
      let best = unlocked[0]!;
      let bestTs = cleanSeals.unlockedAtById[best.id] ?? 0;
      for (const spec of unlocked) {
        const ts = cleanSeals.unlockedAtById[spec.id] ?? 0;
        if (ts >= bestTs) {
          best = spec;
          bestTs = ts;
        }
      }
      resolvedSealId = best.id;
    }
  }

  let sealEmblem: HanjiDreamSealEmblem;
  if (resolvedSealId) {
    const spec = INK_SEALS_CATALOG[resolvedSealId];
    const sealTitle = getInkSealTitle(spec, locale);
    sealEmblem = {
      sealId: spec.id,
      isDefaultMark: false,
      glyph: spec.glyph,
      title: sealTitle,
      pigmentHex: STAMP_VERMILION_HEX,
      stampLine: copy.sealLineTemplate
        .replace('{glyph}', spec.glyph)
        .replace('{title}', sealTitle),
    };
  } else {
    const def = rawDreamPostcard.defaultMark;
    const defTitle = locale === 'en' ? def.enTitle : def.koTitle;
    sealEmblem = {
      sealId: null,
      isDefaultMark: true,
      glyph: def.glyph,
      title: defTitle,
      pigmentHex: STAMP_VERMILION_HEX,
      stampLine: copy.defaultMarkLineTemplate
        .replace('{glyph}', def.glyph)
        .replace('{title}', defTitle),
    };
  }

  // 4) Seasonal & 24-solar-term hanji theme
  const moment = resolveSeasonalMicroMoment({
    nowMs: input.nowMs,
    tzOffsetMin: input.tzOffsetMin,
    weather: input.weatherMood,
    locale,
    reduceMotion: input.reduceMotion,
    quietMode: false,
  });
  const seasonLabel = rawDreamPostcard.seasonNames[moment.season][locale];
  const solarTermName = locale === 'en' ? moment.solarTerm.enName : moment.solarTerm.koName;
  const seasonTheme: HanjiDreamSeasonTheme = {
    season: moment.season,
    solarTermId: moment.solarTerm.id,
    solarTermName,
    seasonLabel,
    badgeText: `${solarTermName} · ${seasonLabel}`,
    poeticSubLine: moment.poeticLine,
    surfaceMode,
    palette: DREAM_POSTCARD_SEASON_THEMES[moment.season][surfaceMode],
  };

  // 5) Curated whisper line resolution + double PII & QA-3 scrubbing
  const fallbackPreset = pickCuratedWhisper(moment.season, input.whisperPresetId);
  const fallbackText = locale === 'en' ? fallbackPreset.en : fallbackPreset.ko;

  let whisperLine = fallbackText;
  let whisperId = fallbackPreset.id;
  let piiRedacted = false;

  if (typeof input.safeQuoteCandidate === 'string' && input.safeQuoteCandidate.trim().length > 0) {
    const scrubbed = scrubDreamPostcardPii(
      input.safeQuoteCandidate,
      DREAM_POSTCARD_WHISPER_MAX_GRAPHEMES,
    );
    piiRedacted = scrubbed.piiRedacted;
    const candidateOk =
      scrubbed.text.length >= 2 &&
      !QA3_COACHING_OR_GUILT_RE.test(scrubbed.text) &&
      !(locale === 'en' && HANGUL_RE.test(scrubbed.text));
    if (candidateOk) {
      whisperLine = scrubbed.text;
      whisperId = 'sanitized_quote';
    }
  } else if (
    !input.whisperPresetId &&
    input.featuredDialogue &&
    input.featuredDialogue.locale === locale &&
    !input.featuredDialogue.quietApplied &&
    typeof input.featuredDialogue.text === 'string'
  ) {
    const scrubbed = scrubDreamPostcardPii(
      input.featuredDialogue.text,
      DREAM_POSTCARD_WHISPER_MAX_GRAPHEMES,
    );
    piiRedacted = scrubbed.piiRedacted;
    const dialogueOk =
      scrubbed.text.length >= 2 &&
      !QA3_COACHING_OR_GUILT_RE.test(scrubbed.text) &&
      !(locale === 'en' && HANGUL_RE.test(scrubbed.text));
    if (dialogueOk) {
      whisperLine = scrubbed.text;
      whisperId = input.featuredDialogue.id;
    }
  }

  // 6) Compose offline share payload (zero tracking query params, zero raw worry text)
  const sharePayloadText = [
    seasonTheme.badgeText,
    whisperLine,
    sealEmblem.stampLine,
    DREAM_POSTCARD_IMPRINT,
  ].join('\n\n');

  const altText = copy.altTemplate
    .replace('{seasonBadge}', seasonTheme.badgeText)
    .replace('{whisper}', whisperLine)
    .replace('{sealFragment}', sealEmblem.stampLine);

  const card: HanjiDreamPostcardModel = {
    locale,
    seasonTheme,
    sealEmblem,
    whisperLine,
    whisperId,
    piiRedacted,
    imprintDomain: DREAM_POSTCARD_IMPRINT,
    footerCaption: copy.footerCaption,
    shareTitle: copy.sheetTitle,
    sharePayloadText,
    altText,
  };

  // 7) Post-build double-validation invariant check (fail-closed)
  const violations = validateHanjiDreamPostcard(card);
  if (violations.length > 0) {
    return {
      ok: false,
      reason: 'invariant_violation',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  return {
    ok: true,
    card,
    crisisTriggered: false,
  };
}

/** Validates all privacy, safety, locale, QA-3, and imprint invariants on a built dream postcard. */
export function validateHanjiDreamPostcard(card: HanjiDreamPostcardModel): readonly string[] {
  const errors: string[] = [];
  if (card.imprintDomain !== DREAM_POSTCARD_IMPRINT) errors.push('invalid_imprint_domain');
  if (!card.sharePayloadText.includes(DREAM_POSTCARD_IMPRINT)) errors.push('missing_imprint');
  if (/[?#]/.test(card.sharePayloadText)) errors.push('tracking_params_forbidden');
  if (checkDreamPostcardCrisis(card.whisperLine) || checkDreamPostcardCrisis(card.sharePayloadText)) {
    errors.push('crisis_text_leaked');
  }
  if (containsForbiddenPiiInPayload(card.whisperLine)) errors.push('pii_in_whisper');
  if (containsForbiddenPiiInPayload(card.sharePayloadText)) errors.push('pii_in_share_payload');
  if (QA3_COACHING_OR_GUILT_RE.test(card.whisperLine)) errors.push('qa3_coaching_in_whisper');
  if (QA3_COACHING_OR_GUILT_RE.test(card.footerCaption)) errors.push('qa3_coaching_in_footer');
  if (QA3_COACHING_OR_GUILT_RE.test(card.sharePayloadText)) errors.push('qa3_coaching_in_payload');
  if (card.locale === 'en') {
    if (
      HANGUL_RE.test(card.whisperLine) ||
      HANGUL_RE.test(card.seasonTheme.badgeText) ||
      HANGUL_RE.test(card.sealEmblem.title) ||
      HANGUL_RE.test(card.footerCaption) ||
      HANGUL_RE.test(card.sharePayloadText) ||
      HANGUL_RE.test(card.altText)
    ) {
      errors.push('hangul_leaked_in_en_locale');
    }
  }
  if (card.sealEmblem.pigmentHex !== STAMP_VERMILION_HEX) errors.push('invalid_seal_pigment');
  if ([...card.sealEmblem.glyph].length !== 2) errors.push('invalid_seal_glyph_length');
  return errors;
}

/**
 * Computes the 3-stage Hanji Envelope Unfold staging physics spec integrated with livingMotion.ts.
 * - Anticipation: envelope flap subtle lift
 * - Unfold: hanji postcard glides smoothly upward + vermilion seal landing ring
 * - Settle: warm resting state
 * - reduceMotion: static warmth opacity fade (scaleDelta=0, translateDelta=0, <= 220ms)
 * - quietMode: 0ms immediate halt
 */
export function computePostcardEnvelopeStaging(
  input: ComputeEnvelopeStagingInput = {},
): PostcardEnvelopeStagingSpec {
  const quietMode = input.quietMode === true;
  const reduceMotion = input.reduceMotion === true;

  if (quietMode) {
    const rest: PostcardEnvelopeStageFrame = {
      durationMs: 0,
      flapLiftDeg: 0,
      flapTranslateY: 0,
      cardTranslateY: 0,
      cardScale: 1,
      cardOpacity: 0,
      sealScale: 1,
      sealRingScale: 1,
      sealRingOpacity: 0,
    };
    return {
      useNativeDriver: true,
      halted: true,
      isReducedMotionFallback: true,
      scaleDelta: 0,
      translateDelta: 0,
      sealDelayMs: 0,
      opacityDurationMs: 0,
      totalDurationMs: 0,
      anticipation: rest,
      unfold: rest,
      settle: rest,
    };
  }

  const pagePreset = resolveLivingSpringPreset('hanjiPageUnfold', reduceMotion);
  const sealPreset = resolveLivingSpringPreset('sealStamp', reduceMotion);

  if (reduceMotion || pagePreset.isReducedMotionFallback) {
    const safeOpacityMs = Math.min(REDUCED_MOTION_MAX_OPACITY_MS, pagePreset.opacityDurationMs);
    const stepMs = Math.max(40, Math.floor(safeOpacityMs / 3));
    return {
      useNativeDriver: true,
      halted: false,
      isReducedMotionFallback: true,
      scaleDelta: 0,
      translateDelta: 0,
      sealDelayMs: 0,
      opacityDurationMs: safeOpacityMs,
      totalDurationMs: safeOpacityMs,
      anticipation: {
        durationMs: stepMs,
        flapLiftDeg: 0,
        flapTranslateY: 0,
        cardTranslateY: 0,
        cardScale: 1,
        cardOpacity: 0.65,
        sealScale: 1,
        sealRingScale: 1,
        sealRingOpacity: 0.35,
      },
      unfold: {
        durationMs: stepMs,
        flapLiftDeg: 0,
        flapTranslateY: 0,
        cardTranslateY: 0,
        cardScale: 1,
        cardOpacity: 0.92,
        sealScale: 1,
        sealRingScale: 1,
        sealRingOpacity: 0.62,
      },
      settle: {
        durationMs: safeOpacityMs - stepMs * 2,
        flapLiftDeg: 0,
        flapTranslateY: 0,
        cardTranslateY: 0,
        cardScale: 1,
        cardOpacity: 1,
        sealScale: 1,
        sealRingScale: 1,
        sealRingOpacity: 0.78,
      },
    };
  }

  const antMs = Math.max(80, pagePreset.arc.anticipation.durationMs + 45);
  const unfoldMs = Math.max(260, pagePreset.arc.impact.durationMs + 105);
  const settleMs = Math.max(180, pagePreset.arc.settle.durationMs + 50);
  const sealDelayMs = Math.max(120, Math.min(200, sealPreset.arc.anticipation.durationMs + 65));

  return {
    useNativeDriver: true,
    halted: false,
    isReducedMotionFallback: false,
    scaleDelta: 0.05,
    translateDelta: 24,
    sealDelayMs,
    opacityDurationMs: pagePreset.opacityDurationMs,
    totalDurationMs: antMs + unfoldMs + settleMs,
    anticipation: {
      durationMs: antMs,
      flapLiftDeg: -2,
      flapTranslateY: -2,
      cardTranslateY: 20,
      cardScale: 0.96,
      cardOpacity: 0.58,
      sealScale: 1.08,
      sealRingScale: 0.92,
      sealRingOpacity: 0.2,
    },
    unfold: {
      durationMs: unfoldMs,
      flapLiftDeg: -4,
      flapTranslateY: -5,
      cardTranslateY: -4,
      cardScale: 1.01,
      cardOpacity: 1,
      sealScale: 0.97,
      sealRingScale: 1.14,
      sealRingOpacity: 0.78,
    },
    settle: {
      durationMs: settleMs,
      flapLiftDeg: -2,
      flapTranslateY: -4,
      cardTranslateY: 0,
      cardScale: 1,
      cardOpacity: 1,
      sealScale: 1,
      sealRingScale: 1.02,
      sealRingOpacity: 0.78,
    },
  };
}

export type DreamPostcardShareStatus = 'shared' | 'dismissed' | 'fallback';

export type DreamPostcardShareHandlerReturn =
  | boolean
  | 'dismissed'
  | Promise<boolean | 'dismissed'>
  | void;

export interface ExecuteDreamPostcardShareOutcome {
  readonly status: DreamPostcardShareStatus;
  readonly shared: boolean;
  readonly dismissed: boolean;
  readonly fallbackPayloadText: string | null;
}

export interface ExecuteDreamPostcardShareDeps {
  readonly onSharePostcard?: (result: HanjiDreamPostcardResult) => DreamPostcardShareHandlerReturn;
  readonly nativeShare?: (payload: { readonly title: string; readonly message: string }) => Promise<unknown>;
}

function isDismissedShareResult(res: unknown, dismissedToken?: unknown): boolean {
  if (!res || typeof res !== 'object') return false;
  const action = (res as { readonly action?: unknown }).action;
  if (action === 'dismissedAction') return true;
  if (dismissedToken !== undefined && action === dismissedToken) return true;
  return false;
}

/**
 * Executes 1-tap offline OS sharing for a built Hanji Dream Postcard with honest dismissedAction handling
 * and safe copy-fallback on cancellation or failure.
 * Keeps zero static react-native imports by resolving Share lazily only when needed.
 */
export async function executeDreamPostcardShare(
  result: HanjiDreamPostcardResult,
  deps: ExecuteDreamPostcardShareDeps = {},
): Promise<ExecuteDreamPostcardShareOutcome> {
  if (!result.ok) {
    return { status: 'fallback', shared: false, dismissed: false, fallbackPayloadText: null };
  }

  const payload = {
    title: result.card.shareTitle,
    message: result.card.sharePayloadText,
  };

  if (deps.onSharePostcard) {
    try {
      const outcome = await Promise.resolve(deps.onSharePostcard(result));
      if (outcome === 'dismissed') {
        return {
          status: 'dismissed',
          shared: false,
          dismissed: true,
          fallbackPayloadText: result.card.sharePayloadText,
        };
      }
      if (outcome === false) {
        return {
          status: 'fallback',
          shared: false,
          dismissed: false,
          fallbackPayloadText: result.card.sharePayloadText,
        };
      }
      return { status: 'shared', shared: true, dismissed: false, fallbackPayloadText: null };
    } catch {
      return {
        status: 'fallback',
        shared: false,
        dismissed: false,
        fallbackPayloadText: result.card.sharePayloadText,
      };
    }
  }

  if (deps.nativeShare) {
    try {
      const shareRes = await deps.nativeShare(payload);
      if (isDismissedShareResult(shareRes)) {
        return {
          status: 'dismissed',
          shared: false,
          dismissed: true,
          fallbackPayloadText: result.card.sharePayloadText,
        };
      }
      return { status: 'shared', shared: true, dismissed: false, fallbackPayloadText: null };
    } catch {
      return {
        status: 'fallback',
        shared: false,
        dismissed: false,
        fallbackPayloadText: result.card.sharePayloadText,
      };
    }
  }

  try {
    const rn = (await import('react-native')) as {
      readonly Share?: {
        readonly dismissedAction?: string;
        readonly share?: (content: { readonly title?: string; readonly message: string }) => Promise<unknown>;
      };
    };
    if (typeof rn?.Share?.share === 'function') {
      const shareRes = await rn.Share.share(payload);
      if (isDismissedShareResult(shareRes, rn.Share.dismissedAction)) {
        return {
          status: 'dismissed',
          shared: false,
          dismissed: true,
          fallbackPayloadText: result.card.sharePayloadText,
        };
      }
      return { status: 'shared', shared: true, dismissed: false, fallbackPayloadText: null };
    }
  } catch {
    return {
      status: 'fallback',
      shared: false,
      dismissed: false,
      fallbackPayloadText: result.card.sharePayloadText,
    };
  }

  return {
    status: 'fallback',
    shared: false,
    dismissed: false,
    fallbackPayloadText: result.card.sharePayloadText,
  };
}

export function getDreamPostcardSurfaceLabel(mode: HanjiPostcardSurfaceMode, locale: Locale): string {
  return rawDreamPostcard.surfaceModeLabels[mode][locale];
}

export function getDreamPostcardDefaultMarkLabel(locale: Locale): {
  readonly glyph: string;
  readonly title: string;
} {
  return {
    glyph: rawDreamPostcard.defaultMark.glyph,
    title: locale === 'en' ? rawDreamPostcard.defaultMark.enTitle : rawDreamPostcard.defaultMark.koTitle,
  };
}
