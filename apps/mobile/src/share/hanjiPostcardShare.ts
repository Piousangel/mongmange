// 9:16 한지 엽서 오프라인 이미지 생성 + OS 공유 시트 + 텍스트 엽서 폴백 + 임시 캐시 정리.
// 이미 설치된 @shopify/react-native-skia(renderDreamCardImage), expo-file-system, expo-sharing, RN Share만 사용한다.
import type { sim } from '@mong/core';
import { Platform, Share } from 'react-native';
import { getLocale, tIn, type Locale } from '../i18n';
import { optionalModule } from '../lib/optionalModule';
import type { DreamCardInput } from '../render/dreamCard/DreamCard';
import { renderDreamCardImage } from '../render/dreamCard/renderImage';
import {
  POSTCARD_ASPECT,
  POSTCARD_WIDTH,
  buildHanjiPostcard,
  formatHanjiPostcardText,
  hasForbiddenTrace,
  postcardFileName,
  type HanjiPostcardModel,
} from './hanjiPostcard';
import { shareInput } from './shareName';

export const POSTCARD_CACHE_DIR = 'mong-postcard';

export type PostcardShareStatus = 'shared' | 'saved' | 'dismissed' | 'failed';
export type PostcardShareMode = 'image' | 'text' | 'none';

export interface PostcardShareOutcome {
  status: PostcardShareStatus;
  mode: PostcardShareMode;
  postcard: HanjiPostcardModel;
}

export interface PostcardShareOptions {
  nowMs?: number;
  tzOffsetMin?: number;
  cardsCount?: number;
  locale?: Locale;
  motifTitle?: string;
  poeticLine?: string;
  /** 호출부가 제한 세션을 중립 불리언으로 전달 */
  restricted?: boolean;
}

export interface PostcardFileHandle {
  uri: string;
  cleanup: () => Promise<void> | void;
}

export interface PostcardSharerDeps {
  platform: () => string;
  renderImage: (input: DreamCardInput, footer: string) => Promise<{ base64: string }>;
  writeTempPng: (base64: string, fileName: string) => Promise<PostcardFileHandle | null>;
  shareImageFile: (uri: string, dialogTitle: string) => Promise<'shared' | 'saved' | 'unavailable' | 'failed'>;
  shareText: (message: string, title: string) => Promise<'shared' | 'dismissed' | 'unavailable' | 'failed'>;
}

export function createPostcardSharer(deps: PostcardSharerDeps) {
  return async function sharePostcard(
    input: DreamCardInput,
    owner: Pick<sim.State, 'name'> | null,
    opts: PostcardShareOptions = {},
  ): Promise<PostcardShareOutcome> {
    const locale = opts.locale ?? getLocale();
    const baseInput = shareInput(input, owner);
    const postcard = buildHanjiPostcard({
      card: input.card,
      motifTitle: opts.motifTitle ?? baseInput.labels?.sub ?? '',
      poeticLine: opts.poeticLine ?? baseInput.labels?.line ?? '',
      nowMs: opts.nowMs ?? Date.now(),
      tzOffsetMin: opts.tzOffsetMin ?? -new Date().getTimezoneOffset(),
      cardsCount: opts.cardsCount ?? input.card.night,
      locale,
      restricted: opts.restricted,
    });
    const dialogTitle = tIn(locale, 'postcard.dialog');
    const rawName = baseInput.labels?.name ?? '';
    const safeName = postcard.restricted || hasForbiddenTrace(rawName) ? '' : rawName;
    const sanitizedInput: DreamCardInput = {
      ...baseInput,
      labels: {
        name: safeName,
        line: postcard.poeticLine,
        sub: `${postcard.motifTitle} · ${postcard.softDateLabel}`,
      },
    };

    // 1단계: 네이티브 오프라인 9:16 PNG 이미지 생성 + OS 파일 공유 시트 (웹은 불필요 렌더 없이 텍스트 폴백으로 직행)
    if (deps.platform() !== 'web') {
      let file: PostcardFileHandle | null = null;
      let keepFile = false;
      try {
        const img = await deps.renderImage(sanitizedInput, postcard.sealText);
        if (img?.base64) {
          file = await deps.writeTempPng(img.base64, postcardFileName(input.card.night));
          if (file) {
            const res = await deps.shareImageFile(file.uri, dialogTitle);
            if (res === 'shared' || res === 'saved') {
              keepFile = true;
              return { status: res, mode: 'image', postcard };
            }
          }
        }
      } catch {
        // Skia 오프스크린 렌더 또는 파일 공유 실패 → 안전한 텍스트 엽서 폴백
      } finally {
        // 성공 파일은 받는 앱이 비동기로 읽을 수 있게 캐시에 1건 유지(다음 공유 시작 시 dir.delete()로 정리 — native.ts 계약 일치).
        // 실패·예외·unavailable로 공유를 마치지 못한 경우에만 즉시 정리한다.
        if (!keepFile && file) {
          try {
            await file.cleanup();
          } catch {
            // 임시 캐시 정리 예외 격리
          }
        }
      }
    }

    // 2단계: 실패·웹·미지원 환경 시 안전한 텍스트 엽서 공유 폴백
    try {
      const text = formatHanjiPostcardText(postcard);
      const textRes = await deps.shareText(text, dialogTitle);
      if (textRes === 'shared' || textRes === 'dismissed') {
        return { status: textRes, mode: 'text', postcard };
      }
    } catch {
      // 텍스트 폴백 예외도 던지지 않고 failed로 반환
    }
    return { status: 'failed', mode: 'none', postcard };
  };
}

type FS = typeof import('expo-file-system');
type Sharing = typeof import('expo-sharing');
const FileSystem = optionalModule<FS>(() => require('expo-file-system'));
const ExpoSharing = optionalModule<Sharing>(() => require('expo-sharing'));

async function defaultWriteTempPng(base64: string, fileName: string): Promise<PostcardFileHandle | null> {
  if (!FileSystem || Platform.OS === 'web') return null;
  try {
    const dir = new FileSystem.Directory(FileSystem.Paths.cache, POSTCARD_CACHE_DIR);
    if (dir.exists) dir.delete();
    dir.create();
    const file = new FileSystem.File(dir, fileName);
    file.create();
    await file.write(base64, { encoding: 'base64' });
    return {
      uri: file.uri,
      cleanup: () => {
        try {
          if (file.exists) file.delete();
        } catch {
          // 파일이 이미 정리됐거나 OS가 점유 중이어도 무시(다음 공유 전 디렉터리 비움으로 이중 정리)
        }
      },
    };
  } catch {
    return null;
  }
}

async function defaultShareImageFile(uri: string, dialogTitle: string): Promise<'shared' | 'saved' | 'unavailable' | 'failed'> {
  if (!ExpoSharing || Platform.OS === 'web') return 'unavailable';
  try {
    if (!(await ExpoSharing.isAvailableAsync())) return 'unavailable';
    await ExpoSharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle });
    return 'shared';
  } catch {
    return 'failed';
  }
}

async function defaultShareText(message: string, title: string): Promise<'shared' | 'dismissed' | 'unavailable' | 'failed'> {
  if (Platform.OS === 'web') {
    const nav = typeof navigator !== 'undefined' ? (navigator as Navigator & { share?: (d: ShareData) => Promise<void> }) : null;
    if (nav?.share) {
      try {
        await nav.share({ text: message, title });
        return 'shared';
      } catch (e) {
        if ((e as Error)?.name === 'AbortError') return 'dismissed';
        return 'failed';
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(message);
        return 'shared';
      } catch {
        return 'failed';
      }
    }
    return 'unavailable';
  }
  try {
    const res = await Share.share({ message, title });
    if (res.action === Share.dismissedAction) return 'dismissed';
    return 'shared';
  } catch {
    return 'failed';
  }
}

export const shareHanjiPostcard = createPostcardSharer({
  platform: () => Platform.OS,
  renderImage: (input, footer) => renderDreamCardImage(input, { aspect: POSTCARD_ASPECT, width: POSTCARD_WIDTH, footer }),
  writeTempPng: defaultWriteTempPng,
  shareImageFile: defaultShareImageFile,
  shareText: defaultShareText,
});
