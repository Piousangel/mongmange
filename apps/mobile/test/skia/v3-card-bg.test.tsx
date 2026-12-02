// v3 꿈 카드 바탕(12-02 팀 결정 2차·3차·4차): 들·물가·언덕 길(먹 + 쪽 띠 + 앞 풀) · 애도(4-grief 손질본, 색 구워짐 — 앱 칠 0) 위에
// 땅 선 규칙대로 앉은 몽망이를 실제 카드 렌더(DreamCardArt)로 헤드리스 CanvasKit(CPU)에 그려 수치로 본다.
// V3CARD_DUMP=<폴더>면 v3bg-{field,shore,path}.png · v3bg-grief-{1,2,3}.png를 남긴다(V3CARD_W 픽셀 폭).
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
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
let BR: typeof import('../../src/render/dreamCard/cardBgRasters');
let Sk: typeof import('@shopify/react-native-skia');
const ASSETS = path.join(__dirname, '../../assets/cardbg');
beforeAll(async () => {
  core = await import('@mong/core');
  DC = await import('../../src/render/dreamCard/DreamCard');
  BR = await import('../../src/render/dreamCard/cardBgRasters');
  Sk = await import('@shopify/react-native-skia');
  const dec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(ASSETS, f)))));
  for (const id of ['field', 'shore', 'path'] as const) BR.setCardBgRaster(id, { ink: dec(`${id}.webp`)!, front: dec(`${id}.front.webp`) });
  BR.setCardBgRaster('grief', { ink: dec('grief.webp')!, front: null });
}, 120000);

const W = Number(process.env.V3CARD_W ?? 240);
const card = (motifId: string): import('@mong/core').sim.DreamCard => ({ night: 5, motifId, composition: 0, inkTone: 0.5, flow: 0, flowSeed: 4242, strokeRef: null, nightsMerged: 1, artRev: 1 });

async function shoot(mong: import('@mong/core').CardMongSpec, motifId = 'center.rain', name?: string) {
  const h = Sk as unknown as {
    makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface;
    drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage>;
  };
  const { createElement } = await import('react');
  const art = DC.makeDreamArt({ card: card(motifId), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
  const Hp = Math.round(art.H);
  const surf = h.makeOffscreenSurface(W, Hp);
  const img = await h.drawOffscreen(surf, createElement(DC.DreamCardArt, { art }));
  const rgba = img.readPixels(0, 0, { width: W, height: Hp, colorType: 4, alphaType: 3 }) as Uint8Array;
  if (process.env.V3CARD_DUMP && name) writeFileSync(path.join(process.env.V3CARD_DUMP, `${name}.png`), img.encodeToBytes());
  const px = (x: number, y: number) => {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!] as const;
  };
  return { art, px, rgba };
}
const lum = ([r, g, b]: readonly number[]) => 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;

describe('v3 꿈 바탕 렌더', () => {
  it('꿈 바탕 3장: 몸이 땅 선 규칙 자리(가로·바닥)에 앉고, 후광 0, 바탕 먹·앞 풀이 실린다', async () => {
    for (const id of core.DREAM_BG_IDS) {
      const bg = core.dreamBgSpec(id, 0x1234567);
      const { art, px } = await shoot(core.cardMongSpec('dream', { grief: false, bg }), 'center.rain', `v3bg-${id}`);
      expect(art.bg?.spec).toBe(bg);
      expect(art.bg?.front).not.toBeNull();
      expect(art.halo).toBe(false);
      expect(art.c0.x / W).toBeCloseTo(bg.body.x, 6);
      expect(art.mong!.bottom / art.H).toBeCloseTo(bg.body.bottom, 6);
      // 먼 하늘(위 20%)보다 땅 무대가 짙다(먹 바탕이 칠해짐) — 몸에서 떨어진 무대 오른쪽
      expect(lum(px(W * 0.75, art.H * 0.9))).toBeLessThan(lum(px(W * 0.5, art.H * 0.12)) + (id === 'path' ? 40 : 0));
    }
  }, 600000); // 720 덤프(V3CARD_W) 때 몇 분

  it('7점 줄은 한지 밖 아래 여백 — 몸 바닥·발치 그림자·앞 풀(한지 안)과 겹치지 않는다(꿈 3장 × 시드 · 애도 3변주, QA-1 리뷰 M2)', () => {
    const specs = [
      ...core.DREAM_BG_IDS.flatMap((id) => [1, 77, 0x1234567, 0xdeadbeef].map((h) => core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec(id, h) }))),
      ...([0, 1, 2] as const).map((w) => core.cardMongSpec('dream', { grief: true, wash: w, bg: core.griefBgSpec(w) })),
    ];
    for (const mong of specs) {
      const art = DC.makeDreamArt({ card: card('center.rain'), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
      const sheetBottom = (art.layout.sheet.y + art.layout.sheet.h) * W;
      expect(art.dotsOnMargin).toBe(true);
      for (const d of art.dots) {
        expect(d.y - d.r).toBeGreaterThan(sheetBottom);
        expect(d.y + d.r).toBeLessThan(art.H);
      }
      const sh = core.BODY_INK_EDGE.shadow;
      const shadowBottom = art.mong!.bottom + (sh.dy + sh.h / 2) * art.mong!.bodyW;
      expect(shadowBottom).toBeLessThan(sheetBottom);
      expect(art.mong!.bottom).toBeLessThan(Math.min(...art.dots.map((d) => d.y - d.r)));
    }
    // 바탕 없는 카드는 점 자리 그대로
    const old = DC.makeDreamArt({ card: card('center.rain'), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1 });
    expect(old.dotsOnMargin).toBe(false);
    expect(old.dots[0]!.y).toBeCloseTo(old.layout.dots.y * W, 9);
  });

  it('몸 먹 질감(가장자리 농담): 몸 안 가장자리 띠가 몸 가운데보다 짙다(젖은 테), 아래가 위보다 살짝 짙다(고인 먹)', async () => {
    const bg = core.dreamBgSpec('field', 99);
    const { art, px } = await shoot(core.cardMongSpec('dream', { grief: false, bg }));
    const bw = art.mong!.bodyW;
    const cy = art.c0.y + 0.05 * art.scene.body.w * W;
    const mid = lum(px(art.c0.x, cy));
    const edge = lum(px(art.c0.x - bw * 0.47, cy));
    expect(edge).toBeLessThan(mid);
  }, 60000);

  it('애도 바탕 3변주: 바탕 = 애도, 몸 16%·가로 0.24·바닥 0.86·후광 0, 앱 칠 0(담채·빛·볕 점 없음), 셋의 그림이 서로 다르다', async () => {
    const shots = [];
    for (const wash of [0, 1, 2] as const) {
      const bg = core.griefBgSpec(wash);
      const r = await shoot(core.cardMongSpec('dream', { grief: true, wash, bg }), 'near-alone.quilt', `v3bg-grief-${wash + 1}`);
      expect(r.art.bg?.spec.id).toBe('grief');
      expect(r.art.bg?.spec.tint).toBeNull();
      expect(r.art.bg?.front).toBeNull();
      expect(r.art.halo).toBe(false);
      expect(r.art.vessels).toEqual([]);
      expect(r.art.motifInk).toBeNull();
      expect(r.art.c0.x / W).toBeCloseTo(0.24, 6);
      expect(r.art.mong!.bottom / r.art.H).toBeCloseTo(0.86, 6);
      const e = core.mongExtentW(r.art.scene.body.s, 0);
      expect(((e.bottom - e.top) * r.art.scene.body.w * W) / (r.art.layout.sheet.h * W)).toBeCloseTo(0.16, 3); // 보이는 한지 기준
      shots.push(r);
    }
    const diff = (a: Uint8Array, b: Uint8Array) => {
      let d = 0;
      for (let i = 0; i < a.length; i++) d += Math.abs(a[i]! - b[i]!);
      return d / a.length;
    };
    for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const) expect(diff(shots[i]!.rgba, shots[j]!.rgba), `${i + 1}↔${j + 1}`).toBeGreaterThan(1);
    // 색이 구워진 바탕: 무채가 아니다(잎·들의 따뜻한 색) — 위 오른쪽 잎 자리 근처에 R > B 화소가 있다
    let warm = 0;
    for (let y = 0.1; y < 0.6; y += 0.05) for (let x = 0.5; x < 0.9; x += 0.05) if (shots[0]!.px(W * x, shots[0]!.art.H * y)[0] > shots[0]!.px(W * x, shots[0]!.art.H * y)[2] + 8) warm++;
    expect(warm).toBeGreaterThan(5);
  }, 600000); // 720 덤프(V3CARD_W) 때 몇 분

  it('바탕 래스터가 아직 없으면 종이 위에 몸만(죽지 않음), 밤 테마는 v3 바탕을 그리지 않는다(애도 카드는 낮 판만)', async () => {
    const bg = core.dreamBgSpec('shore', 5);
    const saved = BR.cardBgRaster('shore');
    BR.setCardBgRaster('shore', null);
    const a = DC.makeDreamArt({ card: card('center.rain'), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: core.cardMongSpec('dream', { grief: false, bg }) });
    expect(a.bg?.image).toBeNull();
    expect(a.bg?.spec).toBe(bg);
    BR.setCardBgRaster('shore', saved);
    const n = DC.makeDreamArt({ card: card('center.rain'), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, theme: 'night', mong: core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0) }) });
    expect(n.bg).toBeNull();
  });

  it('G4: 공유 이미지(renderImage)에 몽망이·바탕 값 전달 0', () => {
    for (const f of ['renderImage.tsx', 'renderImage.web.tsx']) {
      const src = readFileSync(path.join(__dirname, '../../src/render/dreamCard', f), 'utf8');
      expect(src, f).not.toMatch(/\bmong\b\s*[:,}]|\bbg\b\s*[:,}]|cardBg/);
    }
  });
});
