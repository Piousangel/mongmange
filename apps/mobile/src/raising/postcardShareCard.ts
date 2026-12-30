// Phase 3 Watercolor Postcard Share Card export contract, formatter, and fail-closed safety guards.
// - Supports 9:16 story (1080x1920) & 4:5 feed (1080x1350) cards for unlocked Gate 0 postcards (and extensible IDs).
// - Fail-closed spoiler blocking: unowned postcards or locked destinations are immediately rejected;
//   already-owned postcards stay shareable even during a repeat trip to the same destination.
// - K3 109 0ms sync crisis guard (strong + soft fail-closed) + broad-spectrum PII/RRN/card/URL scrubbing
//   + control/ANSI/BiDi stripping + grapheme-cluster truncation.
// - Zero watermark overlay on art region (mongmang.ink imprint only in bottom hanji margin).
import { isCoreAnyCrisisText } from '../game/crisisFlow';
import { evaluateWorryCrisis, normalizeCrisisProbeVariants } from '../game/worryCrisisGuard';
import type { Locale } from '../i18n';
import {
  OUTING_DESTINATIONS,
  getOutingStatus,
  isOutingDestinationId,
  type ActiveOuting,
  type OutingArchive,
  type OutingDestinationId,
  type OutingPostcardId,
  type OutingPostcardSpec,
} from './bojagiOuting';
import { MUNGSIL_CAST, isMungsilVisitorId, type MungsilVisitorId } from './mungsilCast';
import {
  SEAL_CORNER_POSITIONS,
  STAMP_VERMILION_HEX,
  resolveAppliedPostcardSeal,
  type AppliedPostcardSeal,
  type InkSealState,
} from './inkSeals';
import rawPhase3 from './phase3Content.data.json';

export const SHARE_CARD_ASPECTS = ['9:16', '4:5'] as const;
export type ShareCardAspect = (typeof SHARE_CARD_ASPECTS)[number];

export const SHARE_IMPRINT_DOMAIN = rawPhase3.postcardShare.imprintDomain;
export const SHARE_USER_NOTE_MAX_CHARS = 60;

export interface ShareCardArtRegion {
  readonly x: 0;
  readonly y: 0;
  readonly width: number;
  readonly height: number;
  /** Zero watermark overlay invariant on the watercolor art region */
  readonly watermarkOverlay: false;
}

export interface ShareCardHanjiFooterRegion {
  readonly x: 0;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly imprintText: string;
  readonly caption: string;
}

export interface PostcardShareSheetPayload {
  readonly title: string;
  readonly message: string;
  readonly fileName: string;
}

export interface PostcardShareCardModel {
  readonly destinationId: string;
  readonly postcardId: string;
  readonly aspect: ShareCardAspect;
  readonly width: number;
  readonly height: number;
  readonly locale: Locale;
  readonly destinationName: string;
  readonly regionName: string;
  readonly title: string;
  readonly poemLines: readonly [string, string];
  readonly companionName: string | null;
  readonly userNote: string | null;
  readonly piiRedacted: boolean;
  readonly appliedSeal: AppliedPostcardSeal | null;
  readonly paletteHex: readonly [string, string, string];
  readonly artRegion: ShareCardArtRegion;
  readonly hanjiFooterRegion: ShareCardHanjiFooterRegion;
  readonly altText: string;
  readonly shareSheet: PostcardShareSheetPayload;
}

export interface ExtensiblePostcardEntry {
  readonly id: string;
  readonly destinationId: string;
  readonly destinationNameKo: string;
  readonly destinationNameEn: string;
  readonly regionKo: string;
  readonly regionEn: string;
  readonly titleKo: string;
  readonly titleEn: string;
  readonly linesKo: readonly [string, string];
  readonly linesEn: readonly [string, string];
  readonly paletteHex: readonly [string, string, string];
}

export interface BuildPostcardShareCardInput {
  readonly destinationId: OutingDestinationId | string;
  readonly postcardId?: OutingPostcardId | string;
  readonly aspect: ShareCardAspect;
  readonly archive: OutingArchive;
  readonly activeOuting: ActiveOuting | null;
  readonly nowMs: number;
  readonly locale?: Locale;
  readonly userNote?: string;
  readonly quietMode?: boolean;
  readonly companionId?: MungsilVisitorId | null;
  readonly inkSeals?: InkSealState;
  readonly customRegistry?: readonly ExtensiblePostcardEntry[];
}

export type PostcardShareFailureReason =
  | 'quiet_mode_blocked'
  | 'invalid_postcard'
  | 'postcard_not_unlocked'
  | 'crisis_guard_triggered';

export type PostcardShareExportResult =
  | {
      readonly ok: true;
      readonly card: PostcardShareCardModel;
      readonly crisisTriggered: false;
    }
  | {
      readonly ok: false;
      readonly reason: PostcardShareFailureReason;
      readonly crisisTriggered: boolean;
      readonly primaryHotline?: '109';
      readonly secondaryHotline?: '1577-0199';
      readonly bytesStored: 0;
    };

const EN_DEST_META: Readonly<Record<OutingDestinationId, { readonly name: string; readonly region: string }>> = {
  gyeongju: { name: 'Cheomseongdae Starlight Path', region: 'Gyeongju' },
  andong: { name: 'Hahoe Mist River Path', region: 'Andong' },
  jeju: { name: 'Camellia Stone Wall Path', region: 'Seogwipo, Jeju' },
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

const EN_CAST_NAMES: Readonly<Record<MungsilVisitorId, string>> = {
  poksom: 'Poksom',
  jolgu: 'Jolgu',
  ppogwin: 'Ppogwin',
  dotolryeong: 'Dotolryeong',
};

// Shared PII & control helpers synchronized between scrubShareNotePii and validatePostcardShareCard (C-2, L-2, M-2)
const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const CARD_RE = /(?<!\d)(?:\d{4}[-\s.]?){3}\d{4}(?!\d)/g;
const RRN_RE = /(?<!\d)\d{6}[-\s]?\d{7}(?!\d)/g;
const KR_INTL_PHONE_RE = /(?:\+?82[\s.-]?)(?:0?1[016789]|0?[2-6]\d?)[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:0\d{1,2}|\(\d{2,3}\))[\s.-]?\d{3,4}[\s.-]?\d{4}(?!\d)/g;
const INTL_PHONE_RE = /\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b/g;
const PROTOCOL_URL_RE = /https?:\/\/[^\s]+/gi;
const BARE_URL_RE =
  /(?:www\.[^\s]+|\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:com|net|org|kr|co\.kr|me|io|ly|gg|link|app|dev|xyz|info|biz|tv|cc|gl|ink)(?:\/[^\s]*)?)/gi;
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

function stripAnsiAndControlChars(input: string): string {
  let out = '';
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    // Strip ANSI CSI sequence: ESC '[' <params 0x30-0x3F>* <interm 0x20-0x2F>* <final 0x40-0x7E>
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

function hasControlOrBidiChars(input: string, allowNewline: boolean): boolean {
  for (let i = 0; i < input.length; i++) {
    const code = input.charCodeAt(i);
    if (allowNewline && (code === 0x0a || code === 0x0d)) continue;
    if (isControlOrBidiCode(code)) return true;
  }
  return false;
}

export interface ScrubbedNoteResult {
  readonly text: string;
  readonly piiRedacted: boolean;
}

function truncateGraphemes(text: string, maxGraphemes: number): string {
  if (!text) return '';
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
  // Reject spoofed userinfo/subdomain tricks like https://mongmang.ink@evil.com or mongmang.ink.evil.com
  return !token.includes('@');
}

/**
 * Strips control/ANSI/BiDi chars, emails, RRNs, credit cards, international & domestic phones,
 * protocol/bare URLs & messenger links (except official mongmang.ink), and exclamation marks,
 * then truncates safely by grapheme cluster.
 */
export function scrubShareNotePii(rawNote: string): ScrubbedNoteResult {
  if (typeof rawNote !== 'string') return { text: '', piiRedacted: false };
  let piiRedacted = false;

  // 1) Strip ANSI escape sequences and C0/C1/BiDi control characters (M-2)
  let cleaned = stripAnsiAndControlChars(rawNote.replace(/[\r\n\t]+/g, ' ')).trim();

  // 2) Emails
  cleaned = cleaned.replace(EMAIL_RE, () => {
    piiRedacted = true;
    return '';
  });

  // 3) Protocol URLs & bare domains/messenger links (C-2)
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

  // 4) Credit cards & RRNs BEFORE phone regex so zero digits leak (C-2)
  cleaned = cleaned.replace(CARD_RE, () => {
    piiRedacted = true;
    return '';
  });
  cleaned = cleaned.replace(RRN_RE, () => {
    piiRedacted = true;
    return '';
  });

  // 5) International Korean phones (+82 ...) & domestic/general phones (C-2)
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

  cleaned = cleaned.replace(EXCLAMATION_RE, '.').replace(/\s{2,}/g, ' ').trim();
  cleaned = truncateGraphemes(cleaned, SHARE_USER_NOTE_MAX_CHARS);
  return { text: cleaned, piiRedacted };
}

function containsForbiddenPiiOrControl(rawText: string): boolean {
  if (!rawText) return false;
  if (hasControlOrBidiChars(rawText, true)) {
    return true;
  }

  const directPatterns = [EMAIL_RE, CARD_RE, RRN_RE, KR_INTL_PHONE_RE, PHONE_RE, INTL_PHONE_RE];
  for (const re of directPatterns) {
    re.lastIndex = 0;
    if (re.test(rawText)) {
      re.lastIndex = 0;
      return true;
    }
    re.lastIndex = 0;
  }

  for (const urlRe of [PROTOCOL_URL_RE, BARE_URL_RE]) {
    urlRe.lastIndex = 0;
    const matches = rawText.match(urlRe);
    urlRe.lastIndex = 0;
    if (matches) {
      for (const m of matches) {
        if (!isOfficialImprintToken(m)) return true;
      }
    }
  }
  return false;
}

function dimensionsForAspect(aspect: ShareCardAspect): {
  readonly width: number;
  readonly height: number;
  readonly artHeight: number;
  readonly footerHeight: number;
} {
  if (aspect === '4:5') {
    return { width: 1080, height: 1350, artHeight: 1120, footerHeight: 230 };
  }
  return { width: 1080, height: 1920, artHeight: 1620, footerHeight: 300 };
}

function resolvePostcardPayload(input: BuildPostcardShareCardInput, locale: Locale): {
  readonly destinationId: string;
  readonly postcardId: string;
  readonly destinationName: string;
  readonly regionName: string;
  readonly title: string;
  readonly poemLines: readonly [string, string];
  readonly paletteHex: readonly [string, string, string];
  readonly explicitPostcardRequested: boolean;
} | null {
  if (isOutingDestinationId(input.destinationId)) {
    const dest = OUTING_DESTINATIONS[input.destinationId];
    const explicitPostcardRequested = typeof input.postcardId === 'string' && input.postcardId.length > 0;
    let pickedSpec: OutingPostcardSpec | undefined;

    if (explicitPostcardRequested) {
      pickedSpec = dest.postcards.find((p) => p.id === input.postcardId);
      if (!pickedSpec) return null;
    } else {
      pickedSpec = dest.postcards.find((p) => input.archive.postcardIds.includes(p.id)) ?? dest.postcards[0];
    }

    if (locale === 'en') {
      const enDest = EN_DEST_META[input.destinationId];
      const enPc = EN_POSTCARD_COPY[pickedSpec.id];
      return {
        destinationId: input.destinationId,
        postcardId: pickedSpec.id,
        destinationName: enDest.name,
        regionName: enDest.region,
        title: enPc.title,
        poemLines: enPc.lines,
        paletteHex: pickedSpec.paletteHex,
        explicitPostcardRequested,
      };
    }

    return {
      destinationId: input.destinationId,
      postcardId: pickedSpec.id,
      destinationName: dest.name,
      regionName: dest.region,
      title: pickedSpec.title,
      poemLines: pickedSpec.lines,
      paletteHex: pickedSpec.paletteHex,
      explicitPostcardRequested,
    };
  }

  const custom = input.customRegistry?.find(
    (entry) =>
      entry.destinationId === input.destinationId &&
      (!input.postcardId || entry.id === input.postcardId),
  );
  if (!custom) return null;

  return {
    destinationId: custom.destinationId,
    postcardId: custom.id,
    destinationName: locale === 'en' ? custom.destinationNameEn : custom.destinationNameKo,
    regionName: locale === 'en' ? custom.regionEn : custom.regionKo,
    title: locale === 'en' ? custom.titleEn : custom.titleKo,
    poemLines: locale === 'en' ? custom.linesEn : custom.linesKo,
    paletteHex: custom.paletteHex,
    explicitPostcardRequested: typeof input.postcardId === 'string' && input.postcardId.length > 0,
  };
}

/**
 * Builds a shareable 9:16 or 4:5 watercolor postcard export contract with fail-closed guards.
 */
export function buildPostcardShareCard(input: BuildPostcardShareCardInput): PostcardShareExportResult {
  if (input.quietMode === true) {
    return {
      ok: false,
      reason: 'quiet_mode_blocked',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  const locale: Locale = input.locale === 'en' ? 'en' : 'ko';
  const aspect: ShareCardAspect = input.aspect === '4:5' ? '4:5' : '9:16';
  const resolved = resolvePostcardPayload(input, locale);

  if (!resolved) {
    return {
      ok: false,
      reason: 'invalid_postcard',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  // Fail-closed spoiler check (H-2 & L-1):
  // - Explicit postcardId MUST be owned in archive.postcardIds (blocks unowned postcard #2 spoiler).
  // - Omitted postcardId also requires ownership in archive.postcardIds.
  // - Traveling blocks ONLY when the target postcard is not already owned (L-1 allows sharing already-owned postcards).
  const outingStatus = getOutingStatus(input.activeOuting, input.nowMs);
  const isTravelingTarget =
    outingStatus.phase === 'traveling' && input.activeOuting?.destinationId === resolved.destinationId;
  const isPostcardOwned = (input.archive.postcardIds as readonly string[]).includes(resolved.postcardId);

  if (!isPostcardOwned || (isTravelingTarget && !isPostcardOwned)) {
    return {
      ok: false,
      reason: 'postcard_not_unlocked',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  // 0ms synchronous K3 109 crisis guard (C-1: strong + soft fail-closed + normalized compact variants)
  let finalNote: string | null = null;
  let piiRedacted = false;
  if (typeof input.userNote === 'string' && input.userNote.trim().length > 0) {
    const crisis = evaluateWorryCrisis(input.userNote);
    const variants = normalizeCrisisProbeVariants(input.userNote);
    const anyCoreCrisis =
      isCoreAnyCrisisText(variants.normalized) ||
      isCoreAnyCrisisText(variants.spaced) ||
      isCoreAnyCrisisText(variants.compact);
    if (crisis.triggered || anyCoreCrisis) {
      return {
        ok: false,
        reason: 'crisis_guard_triggered',
        crisisTriggered: true,
        primaryHotline: crisis.primaryHotline,
        secondaryHotline: crisis.secondaryHotline,
        bytesStored: 0,
      };
    }
    const scrubbed = scrubShareNotePii(input.userNote);
    piiRedacted = scrubbed.piiRedacted;
    finalNote = scrubbed.text.length > 0 ? scrubbed.text : null;
  }

  const dims = dimensionsForAspect(aspect);
  const copy = locale === 'en' ? rawPhase3.postcardShare.en : rawPhase3.postcardShare.ko;

  // H-3 runtime guard for invalid companionId
  const validCompanionId: MungsilVisitorId | null =
    typeof input.companionId === 'string' && isMungsilVisitorId(input.companionId)
      ? input.companionId
      : null;

  const companionName = validCompanionId
    ? locale === 'en'
      ? EN_CAST_NAMES[validCompanionId]
      : MUNGSIL_CAST[validCompanionId].name
    : null;

  const resolvedSeal = resolveAppliedPostcardSeal(input.inkSeals, resolved.postcardId, locale);
  const appliedSeal = resolvedSeal?.appliedSeal ?? null;

  const altBase = copy.altTemplate
    .replace('{destName}', resolved.destinationName)
    .replace('{title}', resolved.title)
    .replace('{line1}', resolved.poemLines[0])
    .replace('{line2}', resolved.poemLines[1]);
  const altWithCompanion = companionName
    ? `${altBase} (${copy.withCompanion.replace('{companion}', companionName)})`
    : altBase;
  const altText = resolvedSeal ? `${altWithCompanion} · ${resolvedSeal.altFragment}` : altWithCompanion;

  const aspectSlug = aspect === '4:5' ? '4x5' : '9x16';
  const safeId = resolved.postcardId.replace(/[^a-z0-9_-]/gi, '');
  const fileName = `mongmangi-postcard-${safeId}-${aspectSlug}.png`;

  const messageParts = [
    `${resolved.destinationName} · ${resolved.title}`,
    `${resolved.poemLines[0]}\n${resolved.poemLines[1]}`,
  ];
  if (finalNote) {
    messageParts.push(finalNote);
  }
  if (appliedSeal) {
    messageParts.push(appliedSeal.stampLine);
  }
  messageParts.push(SHARE_IMPRINT_DOMAIN);

  const card: PostcardShareCardModel = {
    destinationId: resolved.destinationId,
    postcardId: resolved.postcardId,
    aspect,
    width: dims.width,
    height: dims.height,
    locale,
    destinationName: resolved.destinationName,
    regionName: resolved.regionName,
    title: resolved.title,
    poemLines: resolved.poemLines,
    companionName,
    userNote: finalNote,
    piiRedacted,
    appliedSeal,
    paletteHex: resolved.paletteHex,
    artRegion: {
      x: 0,
      y: 0,
      width: dims.width,
      height: dims.artHeight,
      watermarkOverlay: false,
    },
    hanjiFooterRegion: {
      x: 0,
      y: dims.artHeight,
      width: dims.width,
      height: dims.footerHeight,
      imprintText: SHARE_IMPRINT_DOMAIN,
      caption: copy.footerCaption,
    },
    altText,
    shareSheet: {
      title: copy.sheetTitle,
      message: messageParts.join('\n\n'),
      fileName,
    },
  };

  return {
    ok: true,
    card,
    crisisTriggered: false,
  };
}

export function formatPostcardShareText(card: PostcardShareCardModel): string {
  return card.shareSheet.message;
}

/** Validates invariants of a built share card (empty array = 100% pass, synchronized with C-2/L-2/M-2). */
export function validatePostcardShareCard(card: PostcardShareCardModel): readonly string[] {
  const errors: string[] = [];
  if (card.artRegion.watermarkOverlay !== false) errors.push('art_watermark_forbidden');
  if (card.hanjiFooterRegion.imprintText !== SHARE_IMPRINT_DOMAIN) errors.push('invalid_footer_imprint');
  if (card.hanjiFooterRegion.y !== card.artRegion.height) errors.push('footer_overlaps_art');
  if (card.artRegion.height + card.hanjiFooterRegion.height !== card.height) errors.push('height_mismatch');
  if (!card.altText || card.altText.trim().length < 10) errors.push('alt_text_too_short');
  if (/[!\uFF01]/.test(card.shareSheet.message)) errors.push('exclamation_in_share_message');
  if (containsForbiddenPiiOrControl(card.shareSheet.message)) {
    errors.push('pii_leak_in_share_message');
  }
  if (card.userNote && containsForbiddenPiiOrControl(card.userNote)) {
    errors.push('pii_leak_in_user_note');
  }
  if (card.appliedSeal) {
    if (card.appliedSeal.pigmentHex !== STAMP_VERMILION_HEX) errors.push('invalid_seal_pigment');
    if ([...card.appliedSeal.glyph].length !== 2) errors.push('invalid_seal_glyph_length');
    if (!(SEAL_CORNER_POSITIONS as readonly string[]).includes(card.appliedSeal.corner)) {
      errors.push('invalid_seal_corner');
    }
  }
  return errors;
}
