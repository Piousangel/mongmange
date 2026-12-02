// v3 아침 꿈 카드 몽망이(12-02 결정 — 꿈 19%, 애도 날 15%·가로 24%·볕 쪽·#35312D·사물 0·볕 한 자리)를 실제 카드 렌더(DreamCardArt)로
// 헤드리스 CanvasKit(CPU)에 그려 수치로 본다. 바탕은 아직 v3 그림 에셋이 없어 기존 꿈 카드 바탕(마블링)이다.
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

type Core = typeof import('@mong/core');
let core: Core;
let DC: typeof import('../../src/render/dreamCard/DreamCard');
let Sk: typeof import('@shopify/react-native-skia');
beforeAll(async () => {
  core = await import('@mong/core');
  DC = await import('../../src/render/dreamCard/DreamCard');
  Sk = await import('@shopify/react-native-skia');
}, 120000);

const W = Number(process.env.V3CARD_W ?? 320);
const card = (motifId: string, composition: 0 | 1 | 2 = 0): import('@mong/core').sim.DreamCard => ({ night: 5, motifId, composition, inkTone: 0.5, flow: 0, flowSeed: 4242, strokeRef: null, nightsMerged: 1, artRev: 1 });

async function shoot(motifId: string, mong?: import('@mong/core').CardMongSpec, composition: 0 | 1 | 2 = 0) {
  const h = Sk as unknown as {
    makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface;
    drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage>;
  };
  const { createElement } = await import('react');
  const art = DC.makeDreamArt({ card: card(motifId, composition), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
  const surf = h.makeOffscreenSurface(W, Math.round(art.H));
  const img = await h.drawOffscreen(surf, createElement(DC.DreamCardArt, { art }));
  const rgba = img.readPixels(0, 0, { width: W, height: Math.round(art.H), colorType: 4, alphaType: 3 }) as Uint8Array;
  const dump = process.env.V3CARD_DUMP;
  if (dump) {
    const { writeFileSync } = await import('node:fs');
    writeFileSync(`${dump}/${motifId}-${mong?.sunFollows ? 'grief-v2' : mong ? 'dream' : 'old'}-c${composition}.png`, img.encodeToBytes());
  }
  const px = (x: number, y: number) => {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!];
  };
  return { art, px };
}

describe('v3 꿈 카드 몽망이 렌더', () => {
  it('평소 꿈 카드: 몸 높이(빗 끝~바닥) 19%, 몸은 지금 먹(#1B1A18), 볕 없음', async () => {
    const spec = core.cardMongSpec('dream', { grief: false });
    const { art, px } = await shoot('center.rain', spec);
    const e = core.mongExtentW(art.scene.body.s, 0);
    expect(((e.bottom - e.top) * art.scene.body.w * W) / art.H).toBeCloseTo(0.19, 3);
    expect(art.mong!.sun).toEqual([]);
    expect(art.mong!.color).toBe(core.PALETTE.day.body);
    const [r, g, b] = px(art.c0.x, art.c0.y + 0.05 * art.scene.body.w * W);
    expect(Math.max(Math.abs(r - 0x1b), Math.abs(g - 0x1a), Math.abs(b - 0x18))).toBeLessThanOrEqual(6);
  }, 60000);

  it('애도 날: 15%·가로 24% 자리·몸 #35312D·사물 0·몸 곁(향한 쪽) 땅에 송화빛 볕', async () => {
    const spec = core.cardMongSpec('dream', { grief: true });
    const { art, px } = await shoot('near-alone.quilt', spec);
    const e = core.mongExtentW(art.scene.body.s, 0);
    expect(((e.bottom - e.top) * art.scene.body.w * W) / art.H).toBeCloseTo(0.15, 3);
    expect(art.c0.x / W).toBeCloseTo(0.24, 6);
    expect(art.vessels).toEqual([]);
    expect(art.motifInk).toBeNull();
    expect(art.friend).toBeNull();
    // 몸 가운데(눈 아래) = 한 단계 엷은 먹
    const [r, g, b] = px(art.c0.x, art.c0.y + 0.05 * art.scene.body.w * W);
    expect(Math.max(Math.abs(r - 0x35), Math.abs(g - 0x31), Math.abs(b - 0x2d))).toBeLessThanOrEqual(6);
    // 볕: 향한 쪽(오른쪽) 땅에 흩어진 둥근 조각들 — 조각 가운데는 따뜻한 노랑(R > B), 흰빛·주황이 아니다
    const spots = art.mong!.sun.filter((p) => p.color === core.GRIEF_SUN.color);
    expect(spots.length).toBeGreaterThanOrEqual(6);
    let warm = 0;
    for (const p of spots) {
      expect(p.cx).toBeGreaterThan(art.c0.x - 0.3 * art.scene.body.w * W);
      const [sr, sg, sb] = px(p.cx, p.cy);
      if (sr - sb > 15) warm++;
      expect(Math.min(sr, sg, sb)).toBeLessThan(235);
      expect(sr - sg).toBeLessThan(40); // 주황(불씨) 아님
    }
    expect(warm).toBeGreaterThanOrEqual(spots.length - 2);
  }, 60000);

  it('애도 날 구도 0·1·2: 몸은 가장자리에 붙지 않고(몸 왼끝 > 한지 왼끝 + 2%), 볕은 한지 안', async () => {
    const spec = core.cardMongSpec('dream', { grief: true });
    for (const c of [0, 1, 2] as const) {
      const { art } = await shoot('far-alone.mountain', spec, c);
      const half = 0.5 * art.scene.body.w * art.scene.body.s * W;
      expect(art.c0.x - half).toBeGreaterThan((art.layout.sheet.x + 0.02) * W);
      for (const p of art.mong!.sun) expect(p.cx + p.rx).toBeLessThan((art.layout.sheet.x + art.layout.sheet.w) * W);
    }
  }, 120000);

  it('공유 이미지는 몽망이 값을 받지 않는다(G4): renderDreamCardImage 소스에 mong 전달 0', async () => {
    const { readFileSync } = await import('node:fs');
    const path = await import('node:path');
    for (const f of ['renderImage.tsx', 'renderImage.web.tsx']) {
      const src = readFileSync(path.join(__dirname, '../../src/render/dreamCard', f), 'utf8');
      expect(src, f).not.toMatch(/\bmong\b\s*[:,}]/);
    }
    // 값 없음 = 지금 카드 그대로
    const a = DC.makeDreamArt({ card: card('center.rain'), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1 });
    expect(a.mong).toBeNull();
    expect(a.scene.body.w).toBe(0.128);
  });
});
