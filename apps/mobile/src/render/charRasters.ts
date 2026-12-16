// 캐릭터 정본 v2 레이어 래스터(12-03 PM 결정 — 몸은 날마다 크기·모양 불변(R8)이라 정본 기반 래스터).
// `assets/character/`: body.webp(몸 + 귀 둘, 검정 + 알파 — 색은 그릴 때 입힘. 감 · 두 가닥 없음: 오너 12-17 k0-tail) · body.tex.webp(몸 안 먹 농담, 흰 + 알파) ·
// ear-inner.webp(귀 안쪽 엷은 분홍, 컬러 + 알파, 몸 판과 같은 크기 — 애도 날은 그리지 않음) · tail-{front,t1,t2,t3}.webp(붓 꼬리, 컬러 — 몸 뒤에 그림). 기준 수치는 core CHAR2_RASTER
// (layout.json · tails.json과 시험 대조). 만드는 곳 docs/design/character/k0-app/make_k0_app.py(몸·귀) · tools/character/cut_tails.py(원료 v9 생성 판, 오너 승인 12-03).
// 불러오기 전 · 실패 · 플래그 꺼짐이면 벡터 몸(core 실측 윤곽)으로 그린다 — v2 운영(char2 없음)은 불러오지도 않는다.
import { Skia, type SkImage } from '@shopify/react-native-skia';
import { useEffect, useState } from 'react';
import { Image } from 'react-native';

export interface CharRasters {
  body: SkImage;
  tex: SkImage | null;
  /** 귀 안쪽 담채(몸 판과 같은 자리 상자). 없으면 귀는 먹 한 색 */
  earInner: SkImage | null;
  /** 붓 꼬리: 정면 붓끝(쉼) · T1 세움 · T2 흔듦 · T3 감음. 없으면 벡터 붓 꼬리 */
  tails: { front: SkImage; t1: SkImage; t2: SkImage; t3: SkImage } | null;
}

export const CHAR_TAIL_IDS = ['front', 't1', 't2', 't3'] as const;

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
  earInner: require('../../assets/character/ear-inner.webp') as number,
  front: require('../../assets/character/tail-front.webp') as number,
  t1: require('../../assets/character/tail-t1.webp') as number,
  t2: require('../../assets/character/tail-t2.webp') as number,
  t3: require('../../assets/character/tail-t3.webp') as number,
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
        if (body) {
          const t = await Promise.all([s.front, s.t1, s.t2, s.t3].map((x) => decode(x).catch(() => null)));
          const tails = t.every((x) => x) ? { front: t[0]!, t1: t[1]!, t2: t[2]!, t3: t[3]! } : null;
          cache = { body, tex: await decode(s.tex).catch(() => null), earInner: await decode(s.earInner).catch(() => null), tails };
        }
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
