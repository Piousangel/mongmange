// Phase 3 Watercolor Postcard Share Card export contract, formatter, and fail-closed safety guards.
// - Supports 9:16 story (1080x1920) & 4:5 feed (1080x1350) cards for unlocked Gate 0 postcards (and extensible IDs).
// - Fail-closed spoiler blocking: locked or currently traveling postcards are immediately rejected.
// - K3 109 0ms sync crisis guard + automatic email/phone/external-URL PII scrubbing.
// - Zero watermark overlay on art region (mongmang.ink imprint only in bottom hanji margin).
import { evaluateWorryCrisis } from '../game/worryCrisisGuard';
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
import { MUNGSIL_CAST, type MungsilVisitorId } from './mungsilCast';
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

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi;
const PHONE_RE = /(?:\+?\d{1,3}[\s.-]?)?(?:0\d{1,2}|\(\d{2,3}\))[\s.-]?\d{3,4}[\s.-]?\d{4}\b/g;
const INTL_PHONE_RE = /\b\d{3}[-.\s]\d{3,4}[-.\s]\d{4}\b/g;
const EXTERNAL_URL_RE = /https?:\/\/[^\s]+/gi;
const EXCLAMATION_RE = /[!\uFF01]/g;

export interface ScrubbedNoteResult {
  readonly text: string;
  readonly piiRedacted: boolean;
}

/** Strips emails, phone numbers, external URLs (non-mongmang.ink), and exclamation marks from optional user notes. */
export function scrubShareNotePii(rawNote: string): ScrubbedNoteResult {
  if (typeof rawNote !== 'string') return { text: '', piiRedacted: false };
  let piiRedacted = false;
  let cleaned = rawNote.replace(/[\r\n\t]+/g, ' ').trim();

  cleaned = cleaned.replace(EMAIL_RE, () => {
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
  cleaned = cleaned.replace(EXTERNAL_URL_RE, (match) => {
    if (/^https?:\/\/(?:www\.)?mongmang\.ink(?:\/|$)/i.test(match)) {
      return match;
    }
    piiRedacted = true;
    return '';
  });

  cleaned = cleaned.replace(EXCLAMATION_RE, '.').replace(/\s{2,}/g, ' ').trim();
  const chars = [...cleaned];
  if (chars.length > SHARE_USER_NOTE_MAX_CHARS) {
    cleaned = chars.slice(0, SHARE_USER_NOTE_MAX_CHARS).join('').trimEnd();
  }
  return { text: cleaned, piiRedacted };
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
} | null {
  if (isOutingDestinationId(input.destinationId)) {
    const dest = OUTING_DESTINATIONS[input.destinationId];
    const pickedSpec: OutingPostcardSpec =
      dest.postcards.find((p) => p.id === input.postcardId) ??
      dest.postcards.find((p) => input.archive.postcardIds.includes(p.id)) ??
      dest.postcards[0];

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

  // Fail-closed spoiler check: block currently traveling destination or unvisited/locked destination
  const outingStatus = getOutingStatus(input.activeOuting, input.nowMs);
  const isTravelingTarget =
    outingStatus.phase === 'traveling' && input.activeOuting?.destinationId === resolved.destinationId;
  const isVisited = (input.archive.visitedDestinations as readonly string[]).includes(resolved.destinationId);
  const isPostcardOwned = (input.archive.postcardIds as readonly string[]).includes(resolved.postcardId);

  if (isTravelingTarget || (!isVisited && !isPostcardOwned)) {
    return {
      ok: false,
      reason: 'postcard_not_unlocked',
      crisisTriggered: false,
      bytesStored: 0,
    };
  }

  // 0ms synchronous K3 109 crisis guard BEFORE any formatting or note inclusion
  let finalNote: string | null = null;
  let piiRedacted = false;
  if (typeof input.userNote === 'string' && input.userNote.trim().length > 0) {
    const crisis = evaluateWorryCrisis(input.userNote);
    if (crisis.triggered) {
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

  const companionName = input.companionId
    ? locale === 'en'
      ? EN_CAST_NAMES[input.companionId]
      : MUNGSIL_CAST[input.companionId].name
    : null;

  const altBase = copy.altTemplate
    .replace('{destName}', resolved.destinationName)
    .replace('{title}', resolved.title)
    .replace('{line1}', resolved.poemLines[0])
    .replace('{line2}', resolved.poemLines[1]);
  const altText = companionName
    ? `${altBase} (${copy.withCompanion.replace('{companion}', companionName)})`
    : altBase;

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

/** Validates invariants of a built share card (empty array = 100% pass). */
export function validatePostcardShareCard(card: PostcardShareCardModel): readonly string[] {
  const errors: string[] = [];
  if (card.artRegion.watermarkOverlay !== false) errors.push('art_watermark_forbidden');
  if (card.hanjiFooterRegion.imprintText !== SHARE_IMPRINT_DOMAIN) errors.push('invalid_footer_imprint');
  if (card.hanjiFooterRegion.y !== card.artRegion.height) errors.push('footer_overlaps_art');
  if (card.artRegion.height + card.hanjiFooterRegion.height !== card.height) errors.push('height_mismatch');
  if (!card.altText || card.altText.trim().length < 10) errors.push('alt_text_too_short');
  if (/[!\uFF01]/.test(card.shareSheet.message)) errors.push('exclamation_in_share_message');
  if (EMAIL_RE.test(card.shareSheet.message) || PHONE_RE.test(card.shareSheet.message)) {
    errors.push('pii_leak_in_share_message');
  }
  EMAIL_RE.lastIndex = 0;
  PHONE_RE.lastIndex = 0;
  return errors;
}
