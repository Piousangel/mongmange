// v3 꿈 카드 바탕 래스터(12-02 팀 결정 2차·3차·4차, docs/design/v3-card-art/README.md 6-3·6-10, license-ledger 1-1 '출시 사용: 앱').
// `assets/cardbg/`: 꿈 바탕 `<id>.webp`(900×1125, 검정 + 알파 — 먹 색은 그릴 때 입힘) + `<id>.front.webp`(앞 풀 층),
// 애도 `grief.webp`(972×1125 컬러 — 색 구워짐, 가운데 900 창이 기본). 땅 선 JSON 값은 core `CARD_BG`(시험이 파일과 대조).
// 애도 바탕은 교체될 수 있어(정식 생성 뒤) 이름·경로만 고정한다. 불러오기 전·실패하면 카드는 종이 위에 몸만 그린다(다시 그리기 신호로 채움).
import type { CardBgId, CardMongSpec } from '@mong/core';
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export interface CardBgRaster {
  ink: SkImage;
  /** 앞 풀 층(애도 = null — 바탕의 풀이 발치를 덮는다) */
  front: SkImage | null;
}

export const CARD_BG_RASTER_IDS: readonly CardBgId[] = ['field', 'shore', 'path', 'yard', 'grief'];

/** 번들 에셋(불러올 때만 require) */
const sources = (): Readonly<Record<CardBgId, readonly [number | string, number | string | null]>> => ({
  field: [require('../../../assets/cardbg/field.webp'), require('../../../assets/cardbg/field.front.webp')],
  shore: [require('../../../assets/cardbg/shore.webp'), require('../../../assets/cardbg/shore.front.webp')],
  path: [require('../../../assets/cardbg/path.webp'), require('../../../assets/cardbg/path.front.webp')],
  yard: [require('../../../assets/cardbg/yard.webp'), require('../../../assets/cardbg/yard.front.webp')],
  grief: [require('../../../assets/cardbg/grief.webp'), null],
});

const cache = new Map<CardBgId, CardBgRaster>();
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();

/** 시험·오프스크린에서 직접 넣는다(헤드리스는 파일 바이트로 디코드) */
export function setCardBgRaster(id: CardBgId, r: CardBgRaster | null): void {
  if (r) cache.set(id, r);
  else cache.delete(id);
  subs.forEach((f) => f());
}
export function cardBgRaster(id: CardBgId): CardBgRaster | null {
  return cache.get(id) ?? null;
}

function uriOf(src: number | string | { uri?: string; default?: string }): string | null {
  if (typeof src === 'string') return src;
  if (typeof src === 'object' && src) return src.uri ?? src.default ?? null;
  return Image.resolveAssetSource?.(src)?.uri ?? null;
}
async function decode(src: number | string): Promise<SkImage | null> {
  const uri = uriOf(src as never);
  return uri ? Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri)) : null;
}

type Loader = (id: CardBgId) => Promise<CardBgRaster | null>;
const bundleLoader: Loader = async (id) => {
  const [ink, front] = sources()[id];
  const img = await decode(ink);
  return img ? { ink: img, front: front === null ? null : await decode(front).catch(() => null) } : null;
};
let loader: Loader = bundleLoader;
let loadCalls = 0;
/** 시험용: 디코드를 가짜로 바꾼다(null = 번들 로더). 바꾸면 불러온 기록·횟수를 비운다 */
export function setCardBgLoader(f: Loader | null): void {
  loader = f ?? bundleLoader;
  loading = null;
  loadCalls = 0;
  cache.clear();
}
/** 시험용: loadCardBgRasters가 불린 횟수(v2 운영 = 0이어야 한다) */
export function cardBgLoadCalls(): number {
  return loadCalls;
}

/**
 * 모든 바탕을 디코드해 둔다. first = 먼저 불러올 바탕(그날 카드 — 애도 날 아침이 꿈 바탕 6장을 기다리지 않게).
 * 빠진 장이 있으면 약속을 비워 다음 부름에서 다시 시도한다(motifRasters와 같은 규칙)
 */
export function loadCardBgRasters(first?: CardBgId): Promise<void> {
  loadCalls++;
  if (!loading) {
    loading = (async () => {
      let missing = false;
      const ids = first ? [first, ...CARD_BG_RASTER_IDS.filter((x) => x !== first)] : CARD_BG_RASTER_IDS;
      for (const id of ids) {
        if (cache.has(id)) continue;
        try {
          const r = await loader(id);
          if (r) {
            cache.set(id, r);
            subs.forEach((f) => f()); // 한 장 들어올 때마다 — 그날 바탕이 먼저 보이게
          } else missing = true;
        } catch (e) {
          missing = true;
          console.warn('[dreamCard] card bg load failed', id, e);
        }
      }
      if (missing) loading = null;
      subs.forEach((f) => f());
    })();
  }
  return loading;
}

/**
 * 이 카드에 v3 바탕이 필요한가(v2 카드·공유 = null — 불러오기·구독 0, QA-1 리뷰 M1). 밤 테마도 null — 바탕은 낮 판에만 그린다
 * (makeDreamArt `bgSpec`, 리뷰 남은 낮음 L-b)
 */
export function cardBgWant(mong: CardMongSpec | undefined, theme: 'day' | 'night' = 'day'): CardBgId | null {
  return theme === 'night' ? null : (mong?.bg?.id ?? null);
}

/**
 * 화면 카드: 그날 바탕이 들어오면 한 번 다시 그린다(값 = 그날 바탕 도착 0/1 — 다른 장이 들어와도 값이 같아 다시 계산 0, 리뷰 남은 낮음 L-a).
 * want = null(v2 운영·바탕 없는 카드·밤 테마)이면 불러오지도 구독하지도 않고 0 — 플래그가 꺼진 운영에서 webp 디코드·카드 다시 계산이 없다
 */
export function useCardBgRasters(want: CardBgId | null): number {
  const [n, setN] = useState(want && cache.has(want) ? 1 : 0);
  useEffect(() => {
    if (!want) return;
    const f = () => setN(cache.has(want) ? 1 : 0);
    subs.add(f);
    void loadCardBgRasters(want).then(f);
    return () => {
      subs.delete(f);
    };
  }, [want]);
  return want ? n : 0;
}
