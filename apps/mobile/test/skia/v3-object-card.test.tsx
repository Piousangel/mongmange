// 사물 48종 — v3 아침 꿈 카드에서 오늘 사물이 몽망이 곁에 '젖은 먹'으로 앉고, 애도 날은 사물 0(기존 판정 그대로).
// 실제 카드 렌더(DreamCardArt)를 헤드리스 CanvasKit(CPU)에 그려 수치로 본다. OBJ48_DUMP=<폴더>면 obj48-dream.png · obj48-grief.png를 남긴다.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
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
let OR: typeof import('../../src/render/dreamCard/objectRasters');
let Sk: typeof import('@shopify/react-native-skia');
const BG = path.join(__dirname, '../../assets/cardbg');
const OBJ = path.join(__dirname, '../../assets/motifs/r2');
const dec = (dir: string, f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(dir, f)))));

beforeAll(async () => {
  core = await import('@mong/core');
  DC = await import('../../src/render/dreamCard/DreamCard');
  BR = await import('../../src/render/dreamCard/cardBgRasters');
  OR = await import('../../src/render/dreamCard/objectRasters');
  Sk = await import('@shopify/react-native-skia');
  for (const id of ['field', 'shore', 'path', 'yard'] as const) BR.setCardBgRaster(id, { ink: dec(BG, `${id}.webp`)!, front: dec(BG, `${id}.front.webp`) });
  BR.setCardBgRaster('grief', { ink: dec(BG, 'grief.webp')!, front: null });
}, 120000);

const W = Number(process.env.V3CARD_W ?? 360);
const card = (night = 5): import('@mong/core').sim.DreamCard => ({ night, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: 4242, strokeRef: null, nightsMerged: 1, artRev: 1 });

async function shoot(mong: import('@mong/core').CardMongSpec, name?: string) {
  const h = Sk as unknown as {
    makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface;
    drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage>;
  };
  const { createElement } = await import('react');
  const art = DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
  const Hp = Math.round(art.H);
  const img = await h.drawOffscreen(h.makeOffscreenSurface(W, Hp), createElement(DC.DreamCardArt, { art }));
  if (process.env.OBJ48_DUMP && name) writeFileSync(path.join(process.env.OBJ48_DUMP, `${name}.png`), img.encodeToBytes());
  return { art, img };
}

/** 그날 말결 → 카드 차림(실제 경로: cardScenesFrom → cardMongSpec) */
const loadRed = (id: string) => (['persimmon', 'kite', 'letter-plain'].includes(id) ? dec(OBJ, `${id}.red.webp`) : null);
const specFor = (sense: string, grief: boolean) => {
  const c = card();
  const sc = core.v3.cardScenesFrom([c], () => grief, () => sense).get(c.night)!;
  return { sc, mong: core.cardMongSpec('dream', sc) };
};

describe('사물 48종 에셋(r2) 픽셀 규격', () => {
  it('먹 알파 최대 0.72(≤ 184/255), 긴 변 448px — 48종 전부', async () => {
    const files = readdirSync(OBJ).filter((f) => f.endsWith('.webp') && !f.endsWith('.mask.webp') && !f.endsWith('.red.webp'));
    expect(files).toHaveLength(48);
    for (const f of files) {
      const img = dec(OBJ, f)!;
      expect(Math.max(img.width(), img.height()), f).toBe(448);
      const px = img.readPixels(0, 0, { width: img.width(), height: img.height(), colorType: 4, alphaType: 3 }) as Uint8Array;
      let a = 0;
      for (let i = 3; i < px.length; i += 4) a = Math.max(a, px[i]!);
      expect(a, f).toBeLessThanOrEqual(184);
      expect(a, `${f} 빈 그림`).toBeGreaterThan(40);
    }
  }, 120000);
});

describe('v3 아침 꿈 카드의 오늘 사물(젖은 먹)', () => {
  it('평소 카드: 비 말결 → 사물이 몽망이 곁(몸 폭 밖)에 몸 바닥에 맞춰 앉고, 몸보다 작다', async () => {
    const { sc, mong } = specFor('nature.in.rain', false);
    expect(sc.object).not.toBeNull();
    expect(mong.object).toBe(sc.object);
    OR.setObjectRaster(sc.object!, { ink: dec(OBJ, `${sc.object}.webp`)!, mask: dec(OBJ, `${sc.object}.mask.webp`), red: loadRed(sc.object!) });
    const { art } = await shoot(mong, 'obj48-dream');
    const o = art.objectInk!;
    expect(o).not.toBeNull();
    expect(o.id).toBe(sc.object);
    const body = art.mong!;
    // 몸과 가로로 겹치지 않는다(곁)
    const bodyL = art.c0.x - body.bodyW / 2;
    const bodyR = art.c0.x + body.bodyW / 2;
    expect(o.rect.x >= bodyR - 1e-6 || o.rect.x + o.rect.width <= bodyL + 1e-6).toBe(true);
    // 바닥이 몸 바닥 근처, 카드 안에 완전히 든다
    expect(Math.abs(o.rect.y + o.rect.height - body.bottom)).toBeLessThan(0.02 * art.H);
    expect(o.rect.x).toBeGreaterThanOrEqual(0);
    expect(o.rect.x + o.rect.width).toBeLessThanOrEqual(W);
    expect(o.rect.height).toBeLessThan((body.bottom - (art.c0.y - 0)) * 4);
  }, 180000);

  it('사물 자리 확정(12-03 안 B): OBJECT_SEAT height 1.05·maxW 0.42, 몸 바닥에 접지, 카드 밖으로 나가지 않는다 — 사물 48종 전부', async () => {
    expect(DC.OBJECT_SEAT.height).toBe(1.05);
    expect(DC.OBJECT_SEAT.maxW).toBe(0.42);
    const files = readdirSync(OBJ).filter((f) => f.endsWith('.webp') && !f.endsWith('.mask.webp') && !f.endsWith('.red.webp'));
    for (const f of files) {
      const id = f.replace('.webp', '');
      OR.setObjectRaster(id, { ink: dec(OBJ, f)!, mask: dec(OBJ, `${id}.mask.webp`), red: loadRed(id) });
      for (const bgId of ['field', 'yard'] as const) {
        const mong = core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec(bgId, 0x1234567), object: id });
        const art = DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
        const o = art.objectInk!;
        expect(o.rect.width, id).toBeLessThanOrEqual(W * 0.42 + 1e-6);
        expect(Math.abs(o.rect.y + o.rect.height - art.mong!.bottom), id).toBeLessThan(0.03 * art.H);
        expect(o.rect.x, id).toBeGreaterThanOrEqual(0);
        expect(o.rect.x + o.rect.width, id).toBeLessThanOrEqual(W);
        expect(o.rect.y, id).toBeGreaterThan(0.3 * art.H); // 하늘로 뜨지 않는다(바탕 위쪽 여백은 아트 손질)
      }
    }
  }, 280000);

  it('사물 래스터를 아직 못 불렀으면 사물 없이 그린다(불러온 뒤 다시 그림)', async () => {
    const { mong } = specFor('nature.in.rain', false);
    OR.setObjectLoader(null);
    const { art } = await shoot(mong);
    expect(art.objectInk).toBeNull();
  }, 60000);

  it('애도 날: 사물 0 — 사람·관계 말결도, 평소 차림에 사물이 실려 있어도 애도 카드는 objectInk null', async () => {
    const { sc, mong } = specFor('kin.in.family', true);
    expect(sc.object).toBeNull();
    expect(mong.object).toBeNull();
    const { art } = await shoot(mong, 'obj48-grief');
    expect(art.objectInk).toBeNull();
    // 억지로 사물을 실어도(애도 차림에 object를 넘겨도) 값이 걸러진다
    const forced = core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0), object: 'persimmon' });
    expect(forced.object).toBeNull();
  }, 120000);

  it('v3 바탕 카드는 옛 꿈 모티프(그릇·창가 손·곁 방울·붓 모티프)를 그리지 않고 사물 하나만(QA-1 M-3) — 모티프 9종 모두', async () => {
    const { sc, mong } = specFor('nature.in.rain', false);
    OR.setObjectRaster(sc.object!, { ink: dec(OBJ, `${sc.object}.webp`)!, mask: dec(OBJ, `${sc.object}.mask.webp`), red: loadRed(sc.object!) });
    for (const id of ['near-with.window-hand', 'near-alone.teacup', 'near-with.teacup-two', 'near-with.umbrella', 'near-alone.quilt', 'far-alone.kite', 'near-with.letter', 'center.rain', 'near-alone.inkstone']) {
      const art = DC.makeDreamArt({ card: { ...card(), motifId: id }, strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong });
      expect(art.vessels, id).toEqual([]);
      expect(art.motifInk, id).toBeNull();
      expect(art.friend, id).toBeNull();
      expect(art.objectInk, id).not.toBeNull();
    }
    // 바탕 없는 옛 v2 카드는 모티프를 그대로 그린다(옛 경로 불변)
    const old = DC.makeDreamArt({ card: { ...card(), motifId: 'near-with.teacup-two' }, strokes: [] }, '4:5', W, 1, { devicePerUnit: 1 });
    expect(old.vessels.length + (old.motifInk ? 1 : 0) + (old.friend ? 1 : 0)).toBeGreaterThan(0);
  }, 120000);

  it('makeDreamArt 자체의 애도 거름(안쪽 방어 겹): 앞 겹을 지나지 않은 가짜 spec {grief:true, bg, object}도 objectInk null — 거름을 지우면 실패', () => {
    const { sc, mong } = specFor('nature.in.rain', false);
    OR.setObjectRaster(sc.object!, { ink: dec(OBJ, `${sc.object}.webp`)!, mask: dec(OBJ, `${sc.object}.mask.webp`), red: loadRed(sc.object!) });
    const fake = { ...mong, grief: true };
    expect(fake.object).toBe(sc.object);
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: fake }).objectInk).toBeNull();
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong }).objectInk).not.toBeNull();
  });

  it('주홍 자리(결정 F1 담채): 감·연·편지(letter-plain) 3점만 사물 칸에 주홍이 돌고, 나머지 사물 칸에는 주홍 0', async () => {
    const shootObj = async (id: string) => {
      OR.setObjectRaster(id, { ink: dec(OBJ, `${id}.webp`)!, mask: dec(OBJ, `${id}.mask.webp`), red: loadRed(id) });
      const mong = core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec('field', 0x1234567), object: id });
      const { art, img } = await shoot(mong);
      const r = art.objectInk!.rect;
      const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y)), w = Math.ceil(r.width), h = Math.ceil(r.height);
      const px = img.readPixels(x0, y0, { width: w, height: h, colorType: 4, alphaType: 3 }) as Uint8Array;
      let red = 0;
      for (let i = 0; i < px.length; i += 4) if (px[i]! - px[i + 2]! > 38 && px[i]! - px[i + 1]! > 22) red++;
      return { red, area: w * h, art };
    };
    for (const id of ['persimmon', 'kite', 'letter-plain']) {
      const { red, art } = await shootObj(id);
      expect(art.objectInk!.red, id).not.toBeNull();
      expect(red, `${id} 주홍 화소`).toBeGreaterThan(5);
    }
    for (const id of ['umbrella', 'teacup', 'bell', 'paper-crane']) {
      const { red, art } = await shootObj(id);
      expect(art.objectInk!.red, id).toBeNull();
      expect(red, `${id} 주홍 화소`).toBe(0);
    }
  }, 280000);

  it('주홍 0 경로: 애도 카드·공유 카드·사물 없는 카드에는 주홍 층이 없다(objectInk null — 애도는 가짜 spec으로 안쪽 겹도 시험)', () => {
    OR.setObjectRaster('persimmon', { ink: dec(OBJ, 'persimmon.webp')!, mask: dec(OBJ, 'persimmon.mask.webp'), red: loadRed('persimmon') });
    const bg = core.dreamBgSpec('field', 1);
    const fakeGrief = { ...core.cardMongSpec('dream', { grief: false, bg, object: 'persimmon' }), grief: true };
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: fakeGrief }).objectInk).toBeNull();
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0), object: 'persimmon' }) }).objectInk).toBeNull();
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: core.cardMongSpec('share', { grief: false, object: 'persimmon' }) }).objectInk).toBeNull();
    expect(DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: core.cardMongSpec('dream', { grief: false, bg }) }).objectInk).toBeNull();
  });

  it('주홍은 기존 색 토큰만: 담채 색 = PALETTE.day.accent(새 색 상수 0)', () => {
    const src = readFileSync(path.join(__dirname, '../../src/render/dreamCard/DreamCard.tsx'), 'utf8');
    expect(src).toContain('tinted(PALETTE.day.accent, o.red)');
  });

  it('공유 카드·옛 v2 카드(바탕 없음)는 사물을 그리지 않는다(G4)', () => {
    const share = DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1, mong: core.cardMongSpec('share', { grief: false, object: 'persimmon' }) });
    expect(share.objectInk).toBeNull();
    const old = DC.makeDreamArt({ card: card(), strokes: [] }, '4:5', W, 1, { devicePerUnit: 1 });
    expect(old.objectInk).toBeNull();
  });
});
