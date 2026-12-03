// 캐릭터 정본 v2 레이어 래스터(12-03 PM 결정 — 몸은 날마다 크기·모양 불변(R8)이라 정본 기반 래스터).
// `assets/character/`: body.webp(몸 + 두 가닥, 검정 + 알파 — 색은 그릴 때 입힘) · body.tex.webp(몸 안 먹 농담, 흰 + 알파) ·
// kaki.webp(감, 컬러). 기준 수치는 core CHAR2_RASTER(layout.json과 시험 대조). 만드는 곳 tools/character/cut_layers.py.
// 불러오기 전 · 실패 · 플래그 꺼짐이면 벡터 몸(core 실측 윤곽 · 두 가닥)으로 그린다 — v2 운영(char2 없음)은 불러오지도 않는다.
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export interface CharRasters {
  body: SkImage;
  tex: SkImage | null;
  kaki: SkImage | null;
}

let cache: CharRasters | null = null;
let loading: Promise<void> | null = null;
const subs = new Set<() => void>();

/** 시험 · 오프스크린에서 직접 넣는다(헤드리스는 파일 바이트로 디코드). null = 비움 */
export function setCharRasters(r: CharRasters | null): void {
  cache = r;
  subs.forEach((f) => f());
}
export function charRasters(): CharRasters | null {
  return cache;
}

const sources = () => ({
  body: require('../../assets/character/body.webp') as number,
  tex: require('../../assets/character/body.tex.webp') as number,
  kaki: require('../../assets/character/kaki.webp') as number,
});
function uriOf(src: number | string | { uri?: string; default?: string }): string | null {
  if (typeof src === 'string') return src;
  if (typeof src === 'object' && src) return src.uri ?? src.default ?? null;
  return Image.resolveAssetSource?.(src)?.uri ?? null;
}
async function decode(src: number): Promise<SkImage | null> {
  const uri = uriOf(src as never);
  return uri ? Skia.Image.MakeImageFromEncoded(await Skia.Data.fromURI(uri)) : null;
}

/** 한 번만 디코드(실패하면 다음 부름에서 다시) */
export function loadCharRasters(): Promise<void> {
  if (cache) return Promise.resolve();
  if (!loading) {
    loading = (async () => {
      try {
        const s = sources();
        const body = await decode(s.body);
        if (body) cache = { body, tex: await decode(s.tex).catch(() => null), kaki: await decode(s.kaki).catch(() => null) };
      } catch (e) {
        console.warn('[char] raster load failed', e);
      }
      if (!cache) loading = null;
      subs.forEach((f) => f());
    })();
  }
  return loading;
}

/** on = 이 몸이 캐릭터 정본 v2(char2)일 때만 불러오고 구독한다. 들어오면 한 번 다시 그린다 */
export function useCharRasters(on: boolean): CharRasters | null {
  const [, setN] = useState(0);
  useEffect(() => {
    if (!on) return;
    const f = () => setN((n) => n + 1);
    subs.add(f);
    void loadCharRasters();
    return () => {
      subs.delete(f);
    };
  }, [on]);
  return on ? cache : null;
}
