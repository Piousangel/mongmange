// k0-tail(오너 12-17 기본 판)을 실제 Mongmangi(헤드리스 CanvasKit CPU)로 그려 픽셀로 본다.
// 감 0 · 두 가닥 0 · 귀 둘이 정수리 위로 솟음 · 귀 안쪽 엷은 분홍(애도 날은 먹색) · 꼬리·눈 자리 그대로.
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => (await import('./mocks')).skiaMock());
vi.mock('react-native', async () => (await import('./mocks')).reactNativeMock());

type R = typeof import('./render');
let R: R;
let core: typeof import('@mong/core');
let CR: typeof import('../../src/render/charRasters');
async function loadRasters() {
  const Sk = await import('@shopify/react-native-skia');
  const { readFileSync, existsSync } = await import('node:fs');
  const path = await import('node:path');
  const dir = path.join(__dirname, '../../assets/character');
  const dec = (f: string) => (existsSync(path.join(dir, f)) ? Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(dir, f))))) : null);
  CR.setCharRasters({ body: dec('body.webp')!, tex: dec('body.tex.webp'), earInner: dec('ear-inner.webp'), tails: { front: dec('tail-front.webp')!, t1: dec('tail-t1.webp')!, t2: dec('tail-t2.webp')!, t3: dec('tail-t3.webp')! } } as never);
}
beforeAll(async () => {
  R = await import('./render');
  core = await import('@mong/core');
  CR = await import('../../src/render/charRasters');
  await loadRasters();
}, 120000);

type Shot = import('./render').Shot;
const rgbAt = (s: Shot, x: number, y: number) => {
  const i = (Math.round(y) * s.width + Math.round(x)) * 4;
  return [s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!] as const;
};
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const orange = (c: readonly number[]) => c[0]! > 150 && c[0]! - c[2]! > 90 && c[0]! - c[1]! > 40;
/** 먹 위 분홍 담채: 어두운데(먹 + 0.5 분홍) 빨강이 초록보다 확연히 큼 */
const pinkOnInk = (c: readonly number[]) => lum(c) < 150 && c[0]! - c[1]! > 25 && c[0]! > c[2]!;

const DUMP = process.env.CHAR2_DUMP;
let seq = 0;
async function shot(o: Partial<import('./render').MongShot>) {
  const s = await R.shootMong({ wpx: 96, dpr: 2, records: [], look: core.CHAR2_BASE_LOOK, volume: true, light: 'flag', night: 0, eyeB: 'open', ...o });
  if (DUMP) (await import('node:fs')).writeFileSync(`${DUMP}/char-k0-${seq++}.png`, s.png());
  return s;
}
/** 정수리(−h/2) 기준 상자(W 단위)의 픽셀 수 */
function count(s: Shot, x0: number, x1: number, y0: number, y1: number, f: (c: readonly number[]) => boolean) {
  const top = -core.CHAR2_SHAPE.core.h / 2;
  let n = 0;
  for (let y = Math.round(s.cy + (top + y0) * s.w); y < s.cy + (top + y1) * s.w; y++) for (let x = Math.round(s.cx + x0 * s.w); x < s.cx + x1 * s.w; x++) if (f(rgbAt(s, x, y))) n++;
  return n;
}
const ink = (c: readonly number[]) => lum(c) < 110;
// 귀 자리: 가로 ±0.12~0.30W, 정수리 위 0.04~0.14W(정수리보다 위 = 몸이 아닌 귀만, 귀는 정수리 위 0.16W까지 솟음)
const EAR_L: [number, number, number, number] = [-0.3, -0.12, -0.14, -0.04];
const EAR_R: [number, number, number, number] = [0.12, 0.3, -0.14, -0.04];

describe('k0-tail 렌더', () => {
  it('감 0: 낮 · 밤 · 애도 전체 화면에 주홍 픽셀이 없다, 정수리 가운데 위는 종이', async () => {
    for (const o of [{}, { night: 1 }, { mourn: true }]) {
      const s = await shot(o);
      let n = 0;
      for (let i = 0; i < s.rgba.length; i += 4) if (orange([s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!])) n++;
      expect(n).toBe(0);
    }
    const s = await shot({});
    expect(count(s, -0.04, 0.04, -0.2, -0.03, ink)).toBe(0); // 두 귀 사이 정수리 위는 비어 있다(감 자리)
  }, 240000);

  it('두 가닥 0: 몸 오른쪽 위(예전 가닥 상자)에 먹이 없다', async () => {
    const s = await shot({});
    expect(count(s, 0.5, 0.78, -0.2, 0.1, ink)).toBe(0);
  }, 240000);

  it('귀 둘이 몸 위로 솟는다: 정수리 위 좌우에 먹, 가운데는 비어 있다', async () => {
    const s = await shot({});
    expect(count(s, ...EAR_L, ink)).toBeGreaterThan(0.003 * s.w * s.w);
    expect(count(s, ...EAR_R, ink)).toBeGreaterThan(0.003 * s.w * s.w);
  }, 240000);

  it('귀 안쪽 엷은 분홍: 낮에 좌우 귀 안에 있고, 애도 날에는 0(먹색)', async () => {
    const day = await shot({});
    expect(count(day, ...EAR_L, pinkOnInk)).toBeGreaterThan(0.0008 * day.w * day.w);
    expect(count(day, ...EAR_R, pinkOnInk)).toBeGreaterThan(0.0008 * day.w * day.w);
    const grief = await shot({ mourn: true });
    expect(count(grief, ...EAR_L, pinkOnInk)).toBe(0);
    expect(count(grief, ...EAR_R, pinkOnInk)).toBe(0);
    // 애도 날에도 귀 자체는 먹으로 선다
    expect(count(grief, ...EAR_L, ink)).toBeGreaterThan(0.003 * grief.w * grief.w);
  }, 240000);

  it('분홍은 몸 안으로 번지지 않는다(몸 위쪽 몸통에는 분홍 0 — 몸 근처 붉은 점 0)', async () => {
    const s = await shot({ light: 0 });
    expect(count(s, -0.25, 0.25, 0.12, 0.5, pinkOnInk)).toBe(0);
  }, 240000);

  it('꼬리·눈 자리 그대로: 쉬는 정면 붓끝이 왼쪽 위에, 눈 구멍 두 개', async () => {
    const s = await shot({ light: 0 });
    expect(count(s, -0.85, -0.5, -0.55, 0, ink)).toBeGreaterThan(0.004 * s.w * s.w);
    const e = core.eyeCenters(core.CHAR2_SHAPE.core, core.CHAR2_SHAPE.char2);
    for (const ex of [e.lx, e.rx]) expect(lum(rgbAt(s, s.cx + ex * s.w, s.cy + e.y * s.w))).toBeGreaterThan(180);
  }, 240000);
});
