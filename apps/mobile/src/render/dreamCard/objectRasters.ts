// 사물 48종 래스터(DS-1 objects48, 블라인드 3차 통과 — docs/design/objects48/README.md, license-ledger 1-1 '출시 사용: 앱').
// 에셋 `assets/motifs/r2/`: `<id>.webp` = 먹(검정 + 알파, 최대 0.72, 긴 변 448px), `<id>.mask.webp` = 가림 실루엣, 주홍 자리 `<id>.red.webp`(감·연·편지 3점만 —
// 같은 크기 알파 마스크, 결정 F1 담채 주홍: 앱이 기존 색 토큰 PALETTE.day.accent를 엷게 입힌다. 애도·공유 카드는 사물 자체가 없어 주홍 0). 옛 꿈 모티프 판(motifRasters r1)과 따로 센다.
// 오늘의 사물 = 그날 말결 → core `v3.OBJECT_SENSES` 이음 표(애도·고요·말 없음 = 사물 0). 카드는 v3 바탕 카드(conceptV3)에서만 쓴다 — 꺼진 운영에서는 불러오기·구독 0.
// 불러오기 전·실패하면 사물 없이 그린다(몸만) — 불러온 뒤 다시 그리라는 신호를 낸다.
import type { CardMongSpec } from '@mong/core';
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export interface ObjectRaster {
  ink: SkImage;
  mask: SkImage | null;
  /** 주홍 자리(감·연·편지만, 나머지 null) */
  red?: SkImage | null;
}

/** 주홍 자리가 있는 사물(결정 F1 — 사물 2~3점에만) */
export const OBJECT_RED_IDS: readonly string[] = ['persimmon', 'kite', 'letter-plain'];

/** 번들 에셋(불러올 때만 require — 모듈을 불러오는 것만으로 에셋을 읽지 않게, 시험은 파일 바이트로 넣는다) */
const sources = (): Readonly<Record<string, readonly [number | string, number | string]>> => ({
  'persimmon': [require('../../../assets/motifs/r2/persimmon.webp'), require('../../../assets/motifs/r2/persimmon.mask.webp')],
  'kite': [require('../../../assets/motifs/r2/kite.webp'), require('../../../assets/motifs/r2/kite.mask.webp')],
  'umbrella': [require('../../../assets/motifs/r2/umbrella.webp'), require('../../../assets/motifs/r2/umbrella.mask.webp')],
  'lunchbox': [require('../../../assets/motifs/r2/lunchbox.webp'), require('../../../assets/motifs/r2/lunchbox.mask.webp')],
  'raincloud': [require('../../../assets/motifs/r2/raincloud.webp'), require('../../../assets/motifs/r2/raincloud.mask.webp')],
  'quilt': [require('../../../assets/motifs/r2/quilt.webp'), require('../../../assets/motifs/r2/quilt.mask.webp')],
  'leaf': [require('../../../assets/motifs/r2/leaf.webp'), require('../../../assets/motifs/r2/leaf.mask.webp')],
  'kettle': [require('../../../assets/motifs/r2/kettle.webp'), require('../../../assets/motifs/r2/kettle.mask.webp')],
  'lamp-door': [require('../../../assets/motifs/r2/lamp-door.webp'), require('../../../assets/motifs/r2/lamp-door.mask.webp')],
  'paper-crane': [require('../../../assets/motifs/r2/paper-crane.webp'), require('../../../assets/motifs/r2/paper-crane.mask.webp')],
  'scarf': [require('../../../assets/motifs/r2/scarf.webp'), require('../../../assets/motifs/r2/scarf.mask.webp')],
  'hand-fan': [require('../../../assets/motifs/r2/hand-fan.webp'), require('../../../assets/motifs/r2/hand-fan.mask.webp')],
  'yarn-ball': [require('../../../assets/motifs/r2/yarn-ball.webp'), require('../../../assets/motifs/r2/yarn-ball.mask.webp')],
  'pinwheel': [require('../../../assets/motifs/r2/pinwheel.webp'), require('../../../assets/motifs/r2/pinwheel.mask.webp')],
  'sprout': [require('../../../assets/motifs/r2/sprout.webp'), require('../../../assets/motifs/r2/sprout.mask.webp')],
  'pillow': [require('../../../assets/motifs/r2/pillow.webp'), require('../../../assets/motifs/r2/pillow.mask.webp')],
  'teacup': [require('../../../assets/motifs/r2/teacup.webp'), require('../../../assets/motifs/r2/teacup.mask.webp')],
  'mittens': [require('../../../assets/motifs/r2/mittens.webp'), require('../../../assets/motifs/r2/mittens.mask.webp')],
  'crescent': [require('../../../assets/motifs/r2/crescent.webp'), require('../../../assets/motifs/r2/crescent.mask.webp')],
  'hanok-house': [require('../../../assets/motifs/r2/hanok-house.webp'), require('../../../assets/motifs/r2/hanok-house.mask.webp')],
  'signpost': [require('../../../assets/motifs/r2/signpost.webp'), require('../../../assets/motifs/r2/signpost.mask.webp')],
  'bell': [require('../../../assets/motifs/r2/bell.webp'), require('../../../assets/motifs/r2/bell.mask.webp')],
  'shell': [require('../../../assets/motifs/r2/shell.webp'), require('../../../assets/motifs/r2/shell.mask.webp')],
  'wheat': [require('../../../assets/motifs/r2/wheat.webp'), require('../../../assets/motifs/r2/wheat.mask.webp')],
  'tulip': [require('../../../assets/motifs/r2/tulip.webp'), require('../../../assets/motifs/r2/tulip.mask.webp')],
  'feather': [require('../../../assets/motifs/r2/feather.webp'), require('../../../assets/motifs/r2/feather.mask.webp')],
  'top': [require('../../../assets/motifs/r2/top.webp'), require('../../../assets/motifs/r2/top.mask.webp')],
  'comb': [require('../../../assets/motifs/r2/comb.webp'), require('../../../assets/motifs/r2/comb.mask.webp')],
  'watermelon': [require('../../../assets/motifs/r2/watermelon.webp'), require('../../../assets/motifs/r2/watermelon.mask.webp')],
  'sweet-potato': [require('../../../assets/motifs/r2/sweet-potato.webp'), require('../../../assets/motifs/r2/sweet-potato.mask.webp')],
  'straw-hat': [require('../../../assets/motifs/r2/straw-hat.webp'), require('../../../assets/motifs/r2/straw-hat.mask.webp')],
  'flute': [require('../../../assets/motifs/r2/flute.webp'), require('../../../assets/motifs/r2/flute.mask.webp')],
  'star': [require('../../../assets/motifs/r2/star.webp'), require('../../../assets/motifs/r2/star.mask.webp')],
  'book': [require('../../../assets/motifs/r2/book.webp'), require('../../../assets/motifs/r2/book.mask.webp')],
  'broom': [require('../../../assets/motifs/r2/broom.webp'), require('../../../assets/motifs/r2/broom.mask.webp')],
  'watering-can': [require('../../../assets/motifs/r2/watering-can.webp'), require('../../../assets/motifs/r2/watering-can.mask.webp')],
  'basket': [require('../../../assets/motifs/r2/basket.webp'), require('../../../assets/motifs/r2/basket.mask.webp')],
  'snowflake': [require('../../../assets/motifs/r2/snowflake.webp'), require('../../../assets/motifs/r2/snowflake.mask.webp')],
  'pumpkin': [require('../../../assets/motifs/r2/pumpkin.webp'), require('../../../assets/motifs/r2/pumpkin.mask.webp')],
  'stool': [require('../../../assets/motifs/r2/stool.webp'), require('../../../assets/motifs/r2/stool.mask.webp')],
  'tangerine': [require('../../../assets/motifs/r2/tangerine.webp'), require('../../../assets/motifs/r2/tangerine.mask.webp')],
  'roast-chestnuts': [require('../../../assets/motifs/r2/roast-chestnuts.webp'), require('../../../assets/motifs/r2/roast-chestnuts.mask.webp')],
  'pinecone': [require('../../../assets/motifs/r2/pinecone.webp'), require('../../../assets/motifs/r2/pinecone.mask.webp')],
  'acorn': [require('../../../assets/motifs/r2/acorn.webp'), require('../../../assets/motifs/r2/acorn.mask.webp')],
  'steamed-bun': [require('../../../assets/motifs/r2/steamed-bun.webp'), require('../../../assets/motifs/r2/steamed-bun.mask.webp')],
  'beanie': [require('../../../assets/motifs/r2/beanie.webp'), require('../../../assets/motifs/r2/beanie.mask.webp')],
  'ball': [require('../../../assets/motifs/r2/ball.webp'), require('../../../assets/motifs/r2/ball.mask.webp')],
  'letter-plain': [require('../../../assets/motifs/r2/letter-plain.webp'), require('../../../assets/motifs/r2/letter-plain.mask.webp')],
});
/** 주홍 자리 번들(3장) */
const redSources = (): Readonly<Record<string, number | string>> => ({
  persimmon: require('../../../assets/motifs/r2/persimmon.red.webp'),
  kite: require('../../../assets/motifs/r2/kite.red.webp'),
  'letter-plain': require('../../../assets/motifs/r2/letter-plain.red.webp'),
});

const cache = new Map<string, ObjectRaster>();
const loading = new Map<string, Promise<void>>();
const subs = new Set<() => void>();

/** 시험·오프스크린에서 직접 넣는다(헤드리스는 파일 바이트로 디코드) */
export function setObjectRaster(id: string, r: ObjectRaster | null): void {
  if (r) cache.set(id, r);
  else cache.delete(id);
  subs.forEach((f) => f());
}
export function objectRaster(id: string): ObjectRaster | null {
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

type Loader = (id: string) => Promise<ObjectRaster | null>;
const bundleLoader: Loader = async (id) => {
  const pair = sources()[id];
  if (!pair) return null;
  const ink = await decode(pair[0]);
  if (!ink) return null;
  const redSrc = redSources()[id];
  return { ink, mask: await decode(pair[1]).catch(() => null), red: redSrc ? await decode(redSrc).catch(() => null) : null };
};
let loader: Loader = bundleLoader;
let loadCalls = 0;
/** 시험용: 디코드를 가짜로 바꾼다(null = 번들 로더). 바꾸면 불러온 기록·횟수를 비운다 */
export function setObjectLoader(f: Loader | null): void {
  loader = f ?? bundleLoader;
  loading.clear();
  loadCalls = 0;
  cache.clear();
}
/** 시험용: loadObjectRaster가 불린 횟수(v2 운영 = 0이어야 한다) */
export function objectLoadCalls(): number {
  return loadCalls;
}
/** 사물 하나만 디코드한다(48장을 한꺼번에 올리지 않는다 — 그날 사물만). 실패하면 다음 부름에서 다시 시도 */
export function loadObjectRaster(id: string): Promise<void> {
  loadCalls++;
  if (cache.has(id)) return Promise.resolve();
  let p = loading.get(id);
  if (!p) {
    p = (async () => {
      try {
        const r = await loader(id);
        if (r) cache.set(id, r);
        else loading.delete(id);
      } catch (e) {
        loading.delete(id);
        console.warn('[dreamCard] object load failed', id, e);
      }
      subs.forEach((f) => f());
    })();
    loading.set(id, p);
  }
  return p;
}

/** 이 카드에 사물이 필요한가(v2 카드·공유·애도 날 = null — 불러오기·구독 0) */
export function objectWant(mong: CardMongSpec | undefined): string | null {
  return mong && !mong.grief ? (mong.object ?? null) : null;
}

/** 화면 카드: 사물이 들어오면 다시 그린다(값 = 그 사물이 들어왔나 0/1). want = null이면 불러오지도 구독하지도 않고 0 */
export function useObjectRaster(want: string | null): number {
  const [n, setN] = useState(want && cache.has(want) ? 1 : 0);
  useEffect(() => {
    if (!want) return;
    const f = () => setN(cache.has(want) ? 1 : 0);
    subs.add(f);
    void loadObjectRaster(want).then(f);
    return () => {
      subs.delete(f);
    };
  }, [want]);
  return want ? n : 0;
}
