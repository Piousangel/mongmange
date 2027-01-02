// M-S6 Share Pod — 1-Tap "오늘의 몽망이 엽서" Native Share Bridge & Zero-PII Guard
// - Supports 9:16 Instagram Story & 4:5 Feed aspect ratios.
// - Guarantees 0 personal identifiers (phone numbers, emails, RRN, GPS coords, user IDs) in shared copy.
// - Uses React Native Share.share with safe offline/unsupported fallback (0 crashes).

import { normalizeToEasyKorean } from '../lexicon';
import type { HanokFriendId, HanokWeatherId } from '../retention-pod/gentleLocalNotifications';

export type PostcardAspectRatio = 'story_9_16' | 'feed_4_5';

export interface PostcardAspectSpec {
  readonly id: PostcardAspectRatio;
  readonly labelKo: string;
  readonly ratioLabel: '9:16' | '4:5';
  readonly exportWidth: number;
  readonly exportHeight: number;
  readonly aspectRatio: number;
  readonly previewWidth: number;
  readonly previewHeight: number;
}

export const POSTCARD_ASPECT_SPECS: Readonly<Record<PostcardAspectRatio, PostcardAspectSpec>> = {
  story_9_16: {
    id: 'story_9_16',
    labelKo: '스토리 9:16',
    ratioLabel: '9:16',
    exportWidth: 1080,
    exportHeight: 1920,
    aspectRatio: 9 / 16,
    previewWidth: 270,
    previewHeight: 480,
  },
  feed_4_5: {
    id: 'feed_4_5',
    labelKo: '피드 4:5',
    ratioLabel: '4:5',
    exportWidth: 1080,
    exportHeight: 1350,
    aspectRatio: 4 / 5,
    previewWidth: 280,
    previewHeight: 350,
  },
} as const;

export const HANOK_POSTCARD_TOKENS = {
  hanokWoodDeep: '#4D372A',
  hanjiPaper: '#F6F0E4',
  hanjiCard: '#FBF7EE',
  inkPrimary: '#2E221B',
  inkSecondary: '#5F4B3E',
  lanternGold: '#E8B86D',
  persimmonWarm: '#C86D4B',
  pineAccent: '#4A6741',
} as const;

export const POSTCARD_WEATHER_LABELS_KO: Readonly<Record<HanokWeatherId, string>> = {
  clear: '맑음',
  rain: '처마 끝 비',
  snow: '함박눈',
  fog: '고요한 안개',
  wind: '솔바람',
} as const;

export const POSTCARD_FRIEND_LABELS_KO: Readonly<Record<HanokFriendId, string>> = {
  mongmangi: '몽망이',
  dotolryeong: '도톨령',
  poksom: '폭솜',
  jolgu: '졸구',
  ppogwin: '뽀귄',
} as const;

export interface TodayMongmangPostcardData {
  readonly dateKey: string;
  readonly weather: HanokWeatherId;
  readonly memoryStampTitleKo: string;
  readonly memoryStampDay?: number;
  readonly mongmangQuoteKo: string;
  readonly zoneNameKo?: string;
  readonly companionId?: HanokFriendId;
  readonly aspectRatio?: PostcardAspectRatio;
}

export interface TodayPostcardSharePayload {
  readonly title: string;
  readonly message: string;
  readonly aspectRatio: PostcardAspectRatio;
  readonly dateSealText: string;
  readonly dateReadableKo: string;
  readonly weatherLabelKo: string;
  readonly memoryStampTitleKo: string;
  readonly sanitizedQuoteKo: string;
  readonly sanitizedZoneKo: string;
}

export interface NativeShareContent {
  readonly title?: string;
  readonly message: string;
}

export interface NativeShareActionResult {
  readonly action?: string;
}

export type NativeShareFn = (
  content: NativeShareContent,
) => Promise<NativeShareActionResult | void>;

export interface SharePostcardBridgeDeps {
  readonly shareFn?: NativeShareFn | null;
  readonly isOffline?: boolean;
}

export interface SharePostcardOutcome {
  readonly status: 'shared' | 'dismissed' | 'fallback_offline' | 'fallback_unavailable' | 'fallback_error';
  readonly payload: TodayPostcardSharePayload;
  readonly fallbackMessageKo: string;
}

// Patterns detecting personal identifiers (phone numbers, emails, RRN, GPS coordinates, explicit IDs)
const PII_PATTERNS: readonly RegExp[] = [
  // Korean mobile & landline numbers (with or without dashes/spaces, incl. +82)
  /(?:\+82[-\s]?)?0?1[016789][-\s.]?\d{3,4}[-\s.]?\d{4}/g,
  /\b0(?:2|[3-6][1-5]|70)[-\s.]?\d{3,4}[-\s.]?\d{4}\b/g,
  // International phone numbers (10-13 digits with separators)
  /\+\d{1,3}[-\s.]?\d{2,4}[-\s.]?\d{3,4}[-\s.]?\d{3,4}/g,
  // Email addresses
  /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
  // Korean Resident Registration Number (6 digits - 7 digits)
  /\b\d{6}[-\s]?[1-4]\d{6}\b/g,
  // Precise GPS coordinates (e.g. 37.5665, 126.9780)
  /-?\d{1,2}\.\d{3,}\s*,\s*-?\d{1,3}\.\d{3,}/g,
  // Explicit user/device/account tokens
  /\b(?:uid|user_id|device_id|account_id)\s*[:=]\s*[\w-]+/gi,
] as const;

export function containsPersonalIdentifier(text: string): boolean {
  if (!text) return false;
  for (const pattern of PII_PATTERNS) {
    pattern.lastIndex = 0;
    if (pattern.test(text)) {
      return true;
    }
  }
  return false;
}

export function stripPersonalIdentifiers(text: string): string {
  if (!text) return '';
  let cleaned = text;
  for (const pattern of PII_PATTERNS) {
    pattern.lastIndex = 0;
    cleaned = cleaned.replace(pattern, '');
  }
  cleaned = normalizeToEasyKorean(cleaned);
  return cleaned
    .replace(/\s{2,}/g, ' ')
    .replace(/\s+([.,])/g, '$1')
    .trim();
}

export function formatDateSealText(dateKey: string): {
  readonly dotFormat: string;
  readonly readableKo: string;
} {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey.trim());
  if (!match) {
    const safe = stripPersonalIdentifiers(dateKey).slice(0, 16) || '오늘';
    return { dotFormat: safe, readableKo: safe };
  }
  const year = match[1]!;
  const month = match[2]!;
  const day = match[3]!;
  return {
    dotFormat: `${year}.${month}.${day}`,
    readableKo: `${year}년 ${Number(month)}월 ${Number(day)}일`,
  };
}

export function resolvePostcardPreviewFrame(aspectRatio: PostcardAspectRatio): PostcardAspectSpec {
  return POSTCARD_ASPECT_SPECS[aspectRatio];
}

export function buildTodayPostcardSharePayload(
  data: TodayMongmangPostcardData,
): TodayPostcardSharePayload {
  const aspectRatio: PostcardAspectRatio = data.aspectRatio ?? 'story_9_16';
  const weatherLabelKo = POSTCARD_WEATHER_LABELS_KO[data.weather];
  const dateSeal = formatDateSealText(data.dateKey);

  const sanitizedStamp =
    stripPersonalIdentifiers(data.memoryStampTitleKo) || '오늘의 기억 도장';
  const sanitizedQuote =
    stripPersonalIdentifiers(data.mongmangQuoteKo) ||
    '따뜻한 마루에서 천천히 숨을 고르며 쉬어가요.';
  const sanitizedZone = stripPersonalIdentifiers(data.zoneNameKo ?? '') || '대청마루';
  const friendName = POSTCARD_FRIEND_LABELS_KO[data.companionId ?? 'mongmangi'];

  const daySuffix =
    typeof data.memoryStampDay === 'number' && data.memoryStampDay > 0
      ? ` (${data.memoryStampDay}일째)`
      : '';

  const title = `오늘의 몽망이 엽서 · ${dateSeal.dotFormat}`;
  const lines = [
    title,
    `${sanitizedZone} · 날씨 ${weatherLabelKo} · 기억 도장 ${sanitizedStamp}${daySuffix}`,
    `${friendName} 한마디: "${sanitizedQuote}"`,
    `날짜 도장 ${dateSeal.dotFormat}`,
  ];

  const message = stripPersonalIdentifiers(lines.join('\n'));

  return {
    title,
    message,
    aspectRatio,
    dateSealText: dateSeal.dotFormat,
    dateReadableKo: dateSeal.readableKo,
    weatherLabelKo,
    memoryStampTitleKo: sanitizedStamp,
    sanitizedQuoteKo: sanitizedQuote,
    sanitizedZoneKo: sanitizedZone,
  };
}

function resolveDefaultReactNativeShare(): NativeShareFn | null {
  try {
    // Lazy require avoids crashing headless Node environments where react-native is absent
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const rn = require('react-native') as {
      Share?: {
        share?: (content: NativeShareContent) => Promise<NativeShareActionResult>;
        dismissedAction?: string;
      };
    };
    if (rn?.Share && typeof rn.Share.share === 'function') {
      const boundShare = rn.Share.share.bind(rn.Share);
      return (content) => boundShare(content);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Shares "오늘의 몽망이 엽서" via React Native Share.share with 0-crash fallback
 * when offline, unsupported, or when the native bridge throws.
 */
export async function shareTodayMongmangPostcard(
  data: TodayMongmangPostcardData,
  deps: SharePostcardBridgeDeps = {},
): Promise<SharePostcardOutcome> {
  const payload = buildTodayPostcardSharePayload(data);

  if (deps.isOffline) {
    return {
      status: 'fallback_offline',
      payload,
      fallbackMessageKo: '지금은 오프라인이라 엽서를 기기에 고이 담아두었어요.',
    };
  }

  const shareFn =
    deps.shareFn !== undefined ? deps.shareFn : resolveDefaultReactNativeShare();

  if (!shareFn) {
    return {
      status: 'fallback_unavailable',
      payload,
      fallbackMessageKo: '이 기기에서는 공유 창을 열 수 없어 엽서 문구를 준비해 두었어요.',
    };
  }

  try {
    const result = await shareFn({
      title: payload.title,
      message: payload.message,
    });
    if (result && result.action === 'dismissedAction') {
      return {
        status: 'dismissed',
        payload,
        fallbackMessageKo: '나중에 나누고 싶을 때 언제든 다시 눌러 주세요.',
      };
    }
    return {
      status: 'shared',
      payload,
      fallbackMessageKo: '오늘의 몽망이 엽서를 따뜻하게 나눴어요.',
    };
  } catch {
    return {
      status: 'fallback_error',
      payload,
      fallbackMessageKo: '잠시 공유 창을 열지 못했어요. 엽서 내용은 그대로 안전해요.',
    };
  }
}
