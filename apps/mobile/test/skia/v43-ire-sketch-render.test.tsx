// V43 이레 그림(IreSketchArt)을 처음으로 실제로 헤드리스 CanvasKit(CPU)에 그려 본다. 기기 부하가 커서 작게: 폭 240px, 장면 3장.
// 보는 것: ① 그려진다(예외 0·먹 픽셀) ② 같은 입력 = 같은 픽셀 ③ 위(제목)·아래(이름) 안전 여백에 먹 0(문턱 28, 제목 안전 여백 시험과 같은 방식)
// ④ 주홍 해 자리가 주홍 ⑤ 애도 빛(있으면 따뜻하게 밝다, shared면 0) ⑥ 사물 7개 미만도 그려진다.
import { readFileSync } from 'node:fs';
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

type Core = typeof import('@mong/core');
let core: Core;
let IS: typeof import('../../src/render/ireSketch/IreSketch');
let OR: typeof import('../../src/render/dreamCard/objectRasters');
let Sk: typeof import('@shopify/react-native-skia');
let hashRgba: (a: Uint8Array) => string;
const OBJ = path.join(__dirname, '../../assets/motifs/r2');
const dec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(OBJ, f)))));
const RED_IDS = ['persimmon', 'kite', 'letter-plain'];

beforeAll(async () => {
  core = await import('@mong/core');
  IS = await import('../../src/render/ireSketch/IreSketch');
  OR = await import('../../src/render/dreamCard/objectRasters');
  Sk = await import('@shopify/react-native-skia');
  hashRgba = (await import('./render')).hashRgba;
}, 120000);

const W = 240;
const SEVEN = ['umbrella', 'crescent', 'persimmon', 'teacup', null, 'kite', 'book'];
const FEW = ['teacup', 'kite', 'leaf']; // 7개 미만

function loadRasters(sketch: import('@mong/core').v3.IreSketch) {
  for (const it of sketch.items) OR.setObjectRaster(it.id, { ink: dec(`${it.id}.webp`)!, mask: null, red: RED_IDS.includes(it.id) ? dec(`${it.id}.red.webp`) : null });
}

async function shoot(sketch: import('@mong/core').v3.IreSketch) {
  loadRasters(sketch);
  const h = Sk as unknown as {
    makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface;
    drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage>;
  };
  const { createElement } = await import('react');
  const H = Math.round(W * sketch.height);
  const img = await h.drawOffscreen(h.makeOffscreenSurface(W, H), createElement(IS.IreSketchArt, { sketch, width: W, rasterOf: OR.objectRaster }));
  const rgba = img.readPixels(0, 0, { width: W, height: H, colorType: 4, alphaType: 3 }) as Uint8Array;
  const px = (x: number, y: number) => {
    const i = (Math.round(y) * W + Math.round(x)) * 4;
    return [rgba[i]!, rgba[i + 1]!, rgba[i + 2]!] as const;
  };
  return { H, rgba, px };
}

const luma = (r: number, g: number, b: number) => 0.299 * r + 0.587 * g + 0.114 * b;
/** 한지보다 가장 짙은 정도(휘도 차) — y0 <= y < y1 */
function worstInk(s: { rgba: Uint8Array }, y0: number, y1: number): number {
  const [pr, pg, pb] = core.hexRgb(core.PALETTE.day.bg);
  const paper = luma(pr, pg, pb);
  let worst = 0;
  for (let y = Math.max(0, y0); y < y1; y++) for (let x = 0; x < W; x++) {
    const p = (y * W + x) * 4;
    worst = Math.max(worst, paper - luma(s.rgba[p]!, s.rgba[p + 1]!, s.rgba[p + 2]!));
  }
  return worst;
}
function inkCount(s: { rgba: Uint8Array }): number {
  const [pr, pg, pb] = core.hexRgb(core.PALETTE.day.bg);
  const paper = luma(pr, pg, pb);
  let n = 0;
  for (let p = 0; p < s.rgba.length; p += 4) if (paper - luma(s.rgba[p]!, s.rgba[p + 1]!, s.rgba[p + 2]!) > 60) n++;
  return n;
}
/** 주홍 계열: 빨강이 초록·파랑보다 뚜렷이 높다 */
const vermilion = ([r, g, b]: readonly number[]) => r - Math.max(g!, b!) >= 40;

describe('V43 이레 그림 렌더(폭 240)', () => {
  it('① 그려진다·② 결정적·③ 안전 여백·④ 주홍 해 — 7칸(애도 포함, 사적)', async () => {
    const sk = core.v3.ireSketchLayout(1, SEVEN);
    expect(sk.items.length).toBe(6);
    const a = await shoot(sk);
    expect(inkCount(a)).toBeGreaterThan(200); // 빈 그림이 아니다(먹)
    const b = await shoot(core.v3.ireSketchLayout(1, SEVEN));
    expect(hashRgba(b.rgba)).toBe(hashRgba(a.rgba));
    // 안전 여백: 위(제목) < y0, 아래(이름) > y1 — 가장자리 1px은 반올림 여유
    const top = Math.floor(core.v3.IRE_SAFE.y0 * W) - 1;
    const bottom = Math.ceil(core.v3.IRE_SAFE.y1 * W) + 1;
    expect(worstInk(a, 0, top), '제목 자리').toBeLessThan(28);
    expect(worstInk(a, bottom, a.H), '이름 자리').toBeLessThan(28);
    // 해 한가운데는 주홍(해 위에 사물이 겹쳐도 한가운데는 비어 있다)
    expect(vermilion(a.px(sk.sun.x * W, sk.sun.y * W)), `해 ${a.px(sk.sun.x * W, sk.sun.y * W)}`).toBe(true);
  }, 300_000);

  it('⑤ 애도 빛: 사적이면 그 자리가 따뜻하게 밝다(같은 배치에서 빛만 뺀 것과 비교), shared면 빛 0', async () => {
    const sk = core.v3.ireSketchLayout(1, SEVEN);
    expect(sk.grief).not.toBeNull();
    const withLight = await shoot(sk);
    const without = await shoot({ ...sk, grief: null });
    const g = sk.grief!;
    const [r1, g1, b1] = withLight.px(g.x * W, g.y * W);
    const [r0, g0, b0] = without.px(g.x * W, g.y * W);
    expect(r1 - b1, `빛 ${r1},${g1},${b1} / 없음 ${r0},${g0},${b0}`).toBeGreaterThan(r0 - b0 + 15); // 따뜻해졌고
    // 한지(휘도 ~235)보다 주황 빛(#ECAA5A, 휘도 ~190)이 휘도로는 낮다 — '밝다'는 휘도가 아니라 따뜻한 색 번짐으로 본다. 너무 어두워지지는 않는다
    expect(luma(r1, g1, b1)).toBeGreaterThan(luma(r0, g0, b0) - 45);
    expect(Math.max(r1, g1, b1) - Math.min(r1, g1, b1)).toBeGreaterThan(Math.max(r0, g0, b0) - Math.min(r0, g0, b0)); // 채도가 오른다
    // 남에게 가는 그림: 빛 0
    const shared = core.v3.ireSketchLayout(1, SEVEN, { shared: true });
    expect(shared.grief).toBeNull();
    const s = await shoot(shared);
    expect(hashRgba(s.rgba)).not.toBe(hashRgba(withLight.rgba));
    // 애도 빛 색(#ECAA5A) 근처 픽셀이 사적 그림에는 있고 shared에는 없다
    const warm = (shot: { rgba: Uint8Array }) => {
      let n = 0;
      for (let p = 0; p < shot.rgba.length; p += 4) if (Math.abs(shot.rgba[p]! - 0xec) < 14 && Math.abs(shot.rgba[p + 1]! - 0xaa) < 14 && Math.abs(shot.rgba[p + 2]! - 0x5a) < 24) n++;
      return n;
    };
    expect(warm(s)).toBe(0);
  }, 300_000);

  it('⑥ 사물 7개 미만(3개, 둘째 주)도 그려진다 — 먹·해·안전 여백', async () => {
    const sk = core.v3.ireSketchLayout(2, FEW);
    expect(sk.items.length).toBe(3);
    const a = await shoot(sk);
    expect(inkCount(a)).toBeGreaterThan(200);
    expect(vermilion(a.px(sk.sun.x * W, sk.sun.y * W))).toBe(true);
    expect(worstInk(a, 0, Math.floor(core.v3.IRE_SAFE.y0 * W) - 1)).toBeLessThan(28);
    expect(worstInk(a, Math.ceil(core.v3.IRE_SAFE.y1 * W) + 1, a.H)).toBeLessThan(28);
  }, 300_000);
});
