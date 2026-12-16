// 캐릭터 정본 v2 꿈 카드(DreamCardArt 헤드리스): k0-tail — 아침 꿈 카드 = 귀 안쪽 담채 · 꼬리 T3(감 · 두 가닥 0), 애도 카드 = 담채 0(귀는 먹),
// 공유 이미지 경로(mong 값 없음, G4) = 같은 몸 · 애도 분기 없음. CHAR2_DUMP=<폴더>면 PNG를 남긴다.
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => ({ ...(await (await import('./mocks')).skiaMock()), vec: (x = 0, y?: number) => ({ x, y: y ?? x }) }));
vi.mock('react-native', async () => ({
  ...(await import('./mocks')).reactNativeMock(),
  StyleSheet: { create: <T,>(x: T) => x },
  Text: () => null,
  View: () => null,
  Image: { resolveAssetSource: () => null },
}));
vi.mock('../../src/ui/type', () => ({ EN_SERIF_SCALE: 1.16 }));
// 마블링 셰이더는 CPU 렌더가 10분을 넘긴다 — 이 시험은 몸만 보므로 셰이더 실패 폴백(담묵 한 층)으로 그린다
vi.mock('../../src/render/dreamCard/marble', async (importOriginal) => ({ ...(await importOriginal<object>()), getMarbleFx: () => null }));

type Core = typeof import('@mong/core');
let core: Core;
let DC: typeof import('../../src/render/dreamCard/DreamCard');
let Sk: typeof import('@shopify/react-native-skia');
beforeAll(async () => {
  core = await import('@mong/core');
  DC = await import('../../src/render/dreamCard/DreamCard');
  Sk = await import('@shopify/react-native-skia');
  // v3 바탕 래스터: 앱은 loadCardBgRasters가 싣는다 — 시험은 v3-card-bg와 같이 파일에서 직접 싣는다(빈 한지로 나오던 원인)
  const BR = await import('../../src/render/dreamCard/cardBgRasters');
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const ASSETS = path.join(__dirname, '../../assets/cardbg');
  const dec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(ASSETS, f)))));
  for (const id of ['field', 'shore', 'path', 'yard'] as const) BR.setCardBgRaster(id, { ink: dec(`${id}.webp`)!, front: dec(`${id}.front.webp`) });
  BR.setCardBgRaster('grief', { ink: dec('grief.webp')!, front: null });
  // 캐릭터 정본 v2 레이어 래스터(앱은 loadCharRasters)
  const CR = await import('../../src/render/charRasters');
  const cdir = path.join(__dirname, '../../assets/character');
  const cdec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(cdir, f)))));
  CR.setCharRasters({ body: cdec('body.webp')!, tex: cdec('body.tex.webp'), earInner: cdec('ear-inner.webp'), tails: { front: cdec('tail-front.webp')!, t1: cdec('tail-t1.webp')!, t2: cdec('tail-t2.webp')!, t3: cdec('tail-t3.webp')! } });
}, 120000);

const W = 400;
const card = (motifId: string): import('@mong/core').sim.DreamCard => ({ night: 5, motifId, composition: 0, inkTone: 0.5, flow: 0, flowSeed: 4242, strokeRef: null, nightsMerged: 1, artRev: 1 });
const orange = (r: number, g: number, b: number) => r > 150 && r - b > 90 && r - g > 40;

async function shoot(name: string, mong?: import('@mong/core').CardMongSpec, theme: 'day' | 'night' = 'day') {
  const h = Sk as unknown as {
    makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface;
    drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage>;
  };
  const { createElement } = await import('react');
  const art = DC.makeDreamArt({ card: card('center.rain'), strokes: [], look: core.CHAR2_BASE_LOOK }, '4:5', W, 1, { devicePerUnit: 1, theme, ...(mong ? { mong } : {}) });
  const surf = h.makeOffscreenSurface(W, Math.round(art.H));
  const img = await h.drawOffscreen(surf, createElement(DC.DreamCardArt, { art }));
  const rgba = img.readPixels(0, 0, { width: W, height: Math.round(art.H), colorType: 4, alphaType: 3 }) as Uint8Array;
  const dump = process.env.CHAR2_DUMP;
  if (dump) (await import('node:fs')).writeFileSync(`${dump}/${name}.png`, img.encodeToBytes());
  // 몸 둘레 상자 안만 센다(카드 귀퉁이 붉은 낙관은 몸 근처가 아니다)
  const bw = art.scene.body.w * art.scene.body.s * W;
  let n = 0;
  for (let y = Math.max(0, Math.round(art.c0.y - 0.9 * bw)); y < Math.min(Math.round(art.H), Math.round(art.c0.y + 0.6 * bw)); y++)
    for (let x = Math.max(0, Math.round(art.c0.x - 0.9 * bw)); x < Math.min(W, Math.round(art.c0.x + 0.9 * bw)); x++) {
      const i = (y * W + x) * 4;
      if (orange(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!)) n++;
    }
  // 몸 먹(검정 · 갈색 붓대 — 남색 밤 바탕은 아님) 픽셀 수: 두 가닥 상자(몸 오른쪽 위) · 꼬리 T3 상자(바닥선 아래 띠)
  const top = -core.CHAR2_SHAPE.core.h / 2;
  const bot = core.CHAR2_SHAPE.core.h / 2;
  const ink = (x0: number, x1: number, y0: number, y1: number) => {
    let k = 0;
    for (let y = Math.max(0, Math.round(art.c0.y + y0 * bw)); y < Math.min(Math.round(art.H), Math.round(art.c0.y + y1 * bw)); y++)
      for (let x = Math.max(0, Math.round(art.c0.x + x0 * bw)); x < Math.min(W, Math.round(art.c0.x + x1 * bw)); x++) {
        const i = (y * W + x) * 4;
        const r = rgba[i]!;
        const g = rgba[i + 1]!;
        const b = rgba[i + 2]!;
        if (0.2126 * r + 0.7152 * g + 0.0722 * b < 90 && b <= r + 6) k++;
      }
    return k;
  };
  const strandInk = ink(0.5, 0.75, top - 0.2, top + 0.1);
  // 귀 안쪽 담채: 먹 위 분홍(어두운데 빨강이 초록보다 확연히 큼) — 좌우 귀 자리(정수리 위 0.03~0.14W)
  const pink = (x0: number, x1: number, y0: number, y1: number) => {
    let k = 0;
    for (let y = Math.max(0, Math.round(art.c0.y + y0 * bw)); y < Math.min(Math.round(art.H), Math.round(art.c0.y + y1 * bw)); y++)
      for (let x = Math.max(0, Math.round(art.c0.x + x0 * bw)); x < Math.min(W, Math.round(art.c0.x + x1 * bw)); x++) {
        const i = (y * W + x) * 4;
        const r = rgba[i]!;
        const g = rgba[i + 1]!;
        const b = rgba[i + 2]!;
        if (0.2126 * r + 0.7152 * g + 0.0722 * b < 150 && r - g > 25 && r > b) k++;
      }
    return k;
  };
  const earPink = pink(-0.38, -0.2, top - 0.14, top - 0.03) + pink(0.2, 0.38, top - 0.14, top - 0.03);
  const tailInk = ink(-0.6, 0.45, bot + 0.005, bot + 0.14);
  return { art, orangeN: n, strandInk, tailInk, earPink, bw };
}

describe('캐릭터 정본 v2 꿈 카드', () => {
  // 리뷰 1 · 5: 래스터 몸이면 벡터 가닥 · 꼬리를 빼므로 모든 카드 경로(낮 · 밤 · 애도 · 공유 G4)가 래스터로 두 가닥 · 꼬리 T3를 그려야 한다
  const cases: [string, () => import('@mong/core').CardMongSpec | undefined, 'day' | 'night'][] = [
    ['dream-day', () => core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec(core.DREAM_BG_IDS[0]!, 77) }), 'day'],
    ['grief-day', () => core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0) }), 'day'],
    ['dream-night', () => core.cardMongSpec('dream', { grief: false }), 'night'],
    ['share-day', () => undefined, 'day'],
    ['share-night', () => undefined, 'night'],
  ];
  for (const [name, spec, theme] of cases) {
    it(`두 가닥 0 · 꼬리 T3가 보인다 · 귀 담채(애도 카드는 0) — ${name}`, async () => {
      const r = await shoot(`char-v2e-card-${name}`, spec(), theme);
      expect(r.strandInk, 'strands').toBe(0);
      expect(r.tailInk, 'tail').toBeGreaterThan(0.004 * r.bw * r.bw);
      if (name === 'grief-day') expect(r.earPink, 'grief ear pink').toBe(0);
      else if (theme === 'day') expect(r.earPink, 'ear pink').toBeGreaterThan(0.0005 * r.bw * r.bw);
    }, 240000);
  }

  it('아침 꿈 카드: 감 주홍 0, 크기 기준(맨 위)은 귀 끝', async () => {
    const spec = core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec(core.DREAM_BG_IDS[0]!, 77) });
    const { art, orangeN } = await shoot('char-v2d-card-morning', spec);
    expect(orangeN).toBe(0);
    expect(art.body.rb).not.toBeNull();
    const e = core.mongExtentW(art.scene.body.s, 0, core.CHAR2_SHAPE);
    expect(e.top).toBeCloseTo((-core.CHAR2_SHAPE.core.h / 2 - core.CHAR2_RASTER.ears.riseW) * art.scene.body.s, 3);
  }, 240000);

  it('애도 카드: 주홍 0(귀 담채 없음)', async () => {
    const spec = core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0) });
    const { orangeN } = await shoot('char-v2d-card-grief', spec);
    expect(orangeN).toBe(0);
  }, 240000);

  it('공유 이미지 경로(mong 없음, G4): 같은 몸(귀 · 꼬리) — 애도 분기 없음', () => {
    // 옛 마블링 카드는 CPU 렌더가 10분을 넘겨 기하만 본다(그림은 아침 카드와 같은 Drop/EarInnerArt — 애도 값이 없으면 낮 담채)
    const art = DC.makeDreamArt({ card: card('center.rain'), strokes: [], look: core.CHAR2_BASE_LOOK }, '4:5', W, 1, { devicePerUnit: 1 });
    expect(art.mong).toBeNull();
    expect(art.body.rb).not.toBeNull();
  });
});
