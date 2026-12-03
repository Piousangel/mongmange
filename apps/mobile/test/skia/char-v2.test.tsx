// 캐릭터 정본 v2(12-03 오너 확정)를 실제 Mongmangi(헤드리스 CanvasKit CPU)로 그려 픽셀로 본다(v3 홈 = volume + CHAR2 몸).
// 감 주홍이 정수리 가운데 · 애도 날 주홍 0 · 두 가닥 오른쪽 · 붓 꼬리 왼쪽 위 · 눈 구멍 자리 · 얇은 회색 고임 1.15W.
// CHAR2_DUMP=<폴더>면 PNG를 남긴다(정본과 나란히 눈으로 보는 용도).
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => (await import('./mocks')).skiaMock());
vi.mock('react-native', async () => (await import('./mocks')).reactNativeMock());

type R = typeof import('./render');
let R: R;
let core: typeof import('@mong/core');
let CR: typeof import('../../src/render/charRasters');
/** 정본 레이어 래스터를 파일에서 디코드해 넣는다(앱은 loadCharRasters가 번들에서) */
async function loadRasters() {
  const Sk = await import('@shopify/react-native-skia');
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const dir = path.join(__dirname, '../../assets/character');
  const dec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(dir, f)))));
  CR.setCharRasters({ body: dec('body.webp')!, tex: dec('body.tex.webp'), kaki: dec('kaki.webp'), tails: { front: dec('tail-front.webp')!, t1: dec('tail-t1.webp')!, t2: dec('tail-t2.webp')!, t3: dec('tail-t3.webp')! } });
}
beforeAll(async () => {
  R = await import('./render');
  core = await import('@mong/core');
  CR = await import('../../src/render/charRasters');
  await loadRasters();
}, 120000);

const DUMP = process.env.CHAR2_DUMP;
type Shot = import('./render').Shot;
const rgbAt = (s: Shot, x: number, y: number) => {
  const i = (Math.round(y) * s.width + Math.round(x)) * 4;
  return [s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!] as const;
};
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
/** 주홍(감 열매) 픽셀: 빨강이 초록·파랑보다 확연히 큼 */
const orange = (c: readonly number[]) => c[0]! > 150 && c[0]! - c[2]! > 90 && c[0]! - c[1]! > 40;

/** 정수리 왼쪽 위 상자(x −0.85~−0.25W, 정수리 위 0.55W ~ 정수리)의 먹 픽셀 수 — 선 꼬리 · 붓끝 */
function upperLeftInk(s: Shot) {
  const top = -core.CHAR2_SHAPE.core.h / 2;
  let n = 0;
  for (let y = Math.max(0, s.cy + (top - 0.55) * s.w); y < s.cy + top * s.w; y++) for (let x = Math.max(0, s.cx - 0.85 * s.w); x < s.cx - 0.25 * s.w; x++) if (lum(rgbAt(s, x, y)) < 110) n++;
  return n;
}

async function shot(o: Partial<import('./render').MongShot>, name?: string) {
  const s = await R.shootMong({ wpx: 96, dpr: 2, records: [], look: core.CHAR2_BASE_LOOK, volume: true, light: 'flag', ...o });
  if (DUMP && name) (await import('node:fs')).writeFileSync(`${DUMP}/${name}.png`, s.png());
  return s;
}

describe('캐릭터 정본 v2 렌더(Mongmangi)', () => {
  it('래스터가 없으면 벡터 몸으로 그린다(폴백) — 감 주홍 · 눈 구멍', async () => {
    CR.setCharRasters(null);
    try {
      const s = await shot({ night: 0, eyeB: 'open', light: 0 }, 'char-v2e-vector-fallback');
      let n = 0;
      for (let i = 0; i < s.rgba.length; i += 4) if (orange([s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!])) n++;
      expect(n).toBeGreaterThan(200);
    } finally {
      await loadRasters();
    }
  }, 180000);

  it('낮 정면: 감 주홍이 정수리 가운데 위, 몸 안 · 고임 · 가닥 · 꼬리에는 주홍 0', async () => {
    const s = await shot({ night: 0, eyeB: 'open' }, 'char-v2e-front-day');
    const p = core.CHAR2_SHAPE.core;
    const a = core.kakiAnchor(1, core.CHAR2_SHAPE);
    // 감 열매 가운데(바닥에서 열매 높이 절반 위)
    const kc = rgbAt(s, s.cx + a.x * s.w, s.cy + (a.y - core.KAKI.fruitH / 2) * s.w);
    expect(orange(kc)).toBe(true);
    // 주홍 픽셀은 모두 정수리 위 감 상자 안
    const crownY = s.cy + (p.c - p.b) * s.w;
    let out = 0;
    let n = 0;
    for (let y = 0; y < s.height; y++)
      for (let x = 0; x < s.width; x++) {
        if (!orange(rgbAt(s, x, y))) continue;
        n++;
        const inBox = Math.abs(x - (s.cx + a.x * s.w)) <= (core.CHAR2_RASTER.kaki.wOfBody / 2) * s.w + 2 && y <= crownY + (core.CHAR2_RASTER.kaki.sink + 0.02) * s.w && y >= crownY - (core.CHAR2_RASTER.kaki.hOfBody + 0.03) * s.w;
        if (!inBox) out++;
      }
    expect(n).toBeGreaterThan(200);
    expect(out).toBe(0);
  }, 180000);

  it('눈: 두 구멍이 간격 0.38W · 몸 높이 0.44 자리에 종이색, 그 바깥 0.09W는 몸 먹', async () => {
    const s = await shot({ night: 0, eyeB: 'open', light: 0 });
    const e = core.eyeCenters(core.CHAR2_SHAPE.core, core.CHAR2_SHAPE.char2);
    for (const ex of [e.lx, e.rx]) {
      expect(lum(rgbAt(s, s.cx + ex * s.w, s.cy + e.y * s.w))).toBeGreaterThan(180);
      expect(lum(rgbAt(s, s.cx + (ex + 0.09) * s.w * Math.sign(ex), s.cy + e.y * s.w))).toBeLessThan(60);
    }
  }, 180000);

  it('두 가닥 오른쪽 위 · 정면 붓끝 왼쪽 위, 고임은 연회색(정본 폭)', async () => {
    const s = await shot({ night: 0, eyeB: 'open', light: 0 });
    // 두 가닥(래스터): 몸 오른쪽 위 상자(x 0.5~0.72W, 정수리 위 0.2W ~ 정수리 아래 0.1W)에 몸 먹이 충분히 있다
    const top = -core.CHAR2_SHAPE.core.h / 2;
    let dark = 0;
    for (let y = s.cy + (top - 0.2) * s.w; y < s.cy + (top + 0.1) * s.w; y++) for (let x = s.cx + 0.5 * s.w; x < s.cx + 0.72 * s.w; x++) if (lum(rgbAt(s, x, y)) < 70) dark++;
    expect(dark).toBeGreaterThan(0.01 * s.w * s.w);
    // 정면 붓끝(꼬리 자세 값 없음 = 정면 판 래스터): 정수리 왼쪽 위 상자에 붓털 먹이 있다
    expect(upperLeftInk(s)).toBeGreaterThan(0.004 * s.w * s.w);
    // 고임: 바닥 아래 0.03W 줄에서 몸 폭 밖(0.54W)은 회색(바탕보다 어둡고 몸보다 훨씬 밝음), 0.6W 밖은 바탕에 가까움
    const bg = lum(core.hexRgb(core.PALETTE.day.bg));
    const gy = s.cy + (core.CHAR2_SHAPE.core.h / 2 + core.CHAR2.ring.dy) * s.w;
    const g1 = lum(rgbAt(s, s.cx + 0.56 * s.w, gy));
    expect(g1).toBeLessThan(bg - 6);
    expect(g1).toBeGreaterThan(bg - 60);
    expect(lum(rgbAt(s, s.cx + 0.75 * s.w, gy))).toBeGreaterThan(bg - 4);
  }, 180000);

  it('먹 농도 0(인트로 낙하 전): 몸 · 감 · 붓 꼬리 모두 안 보임(리뷰 2)', async () => {
    for (const tail of [undefined, core.TAIL_T1]) {
      const s = await shot({ night: 0, eyeB: 'open', ink: 0, ringAlpha: 0, ...(tail ? { tail } : {}) });
      let n = 0;
      for (let i = 0; i < s.rgba.length; i += 4) if (lum([s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!]) < 150) n++;
      expect(n).toBe(0);
    }
  }, 180000);

  it('M1 반가움 두 획: mark 1이면 머리 왼쪽 위 두 획 자리에 먹, 0 · 애도면 없음(G)', async () => {
    const at = (s: Shot) => {
      let n = 0;
      for (const k of core.m1Strokes(core.CHAR2_SHAPE)) {
        const mx = (k.x0 + k.x1) / 2;
        const my = (k.y0 + k.y1) / 2;
        if (lum(rgbAt(s, s.cx + mx * s.w, s.cy + my * s.w)) < 80) n++;
      }
      return n;
    };
    const on = await shot({ night: 0, eyeB: 'joy', tail: core.TAIL_T1, mark: 1 }, 'char-v2e-t1-m1');
    expect(at(on)).toBe(2);
    expect(at(await shot({ night: 0, eyeB: 'joy', tail: core.TAIL_T1, mark: 0 }))).toBe(0);
    expect(at(await shot({ night: 0, eyeB: 'joy', tail: core.TAIL_T1, mark: 1, mourn: true }))).toBe(0);
  }, 240000);

  it('고임 = 정본 폭 · 농도: 바닥 근처 몸 밖 고임 띠의 폭 ≥ 1.18W, 농도(바탕 대비 어두움 중앙값, 바닥 줄) 0.15~0.2(정본 같은 줄 실측 0.164)', async () => {
    const s = await shot({ night: 0, eyeB: 'open', light: 0 });
    const bg = core.hexRgb(core.PALETTE.day.bg);
    const bgL = lum(bg);
    const ink = lum(core.hexRgb(core.PALETTE.day.body));
    const y = Math.round(s.cy + (core.CHAR2_SHAPE.core.h / 2 - 0.01) * s.w);
    const dk = (x: number) => (bgL - lum(rgbAt(s, x, y))) / (bgL - ink);
    let x0 = s.cx;
    let x1 = s.cx;
    for (let x = 0; x < s.width; x++) if (dk(x) > 0.04) {
      x0 = Math.min(x0, x);
      x1 = Math.max(x1, x);
    }
    expect((x1 - x0) / s.w).toBeGreaterThanOrEqual(1.18);
    // 몸 밖 고임 띠(몸 가장자리 0.03W 바깥 ~ 고임 끝 안쪽 0.03W)의 농도
    const vals: number[] = [];
    for (let x = 0; x < s.width; x++) {
      const u = Math.abs(x - s.cx) / s.w;
      const d = dk(x);
      if (d > 0.02 && d < 0.5 && u > 0.5 && u < (x1 - x0) / s.w / 2 - 0.03) vals.push(d);
    }
    vals.sort((a, b) => a - b);
    const med = vals[Math.floor(vals.length / 2)] ?? 0;
    expect(med).toBeGreaterThanOrEqual(0.15);
    expect(med).toBeLessThanOrEqual(0.2);
  }, 180000);

  it('애도 날: 감 주홍 0(먹색 엷게), 꼬리 T3(위로 선 꼬리 없음)', async () => {
    const s = await shot({ night: 0, eyeB: 'open', mourn: true }, 'char-v2e-mourn');
    let n = 0;
    for (let i = 0; i < s.rgba.length; i += 4) if (orange([s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!])) n++;
    expect(n).toBe(0);
    // 꼬리 T3(감음): 정수리 왼쪽 위에 선 꼬리가 없다
    expect(upperLeftInk(s)).toBe(0);
  }, 180000);

  it('T1 세움: 정수리 왼쪽 위에 선 붓 꼬리 — T2 · 64px · 밤 캡처', async () => {
    const up = await shot({ night: 0, eyeB: 'joy', tail: core.TAIL_T1 }, 'char-v2e-t1');
    expect(upperLeftInk(up)).toBeGreaterThan(0.003 * up.w * up.w);
    // T2(흔듦 한가운데) 캡처
    await shot({ night: 0, eyeB: 'open', tail: { ...core.TAIL_REST, sway: core.TAIL.swayDeg, phase: 0.25 } }, 'char-v2e-t2');
    await shot({ night: 1, tail: core.tailPoseAt(0, -1, 1, 'normal', false) }, 'char-v2e-front-night');
    // 64px 판독: 몸 폭 64 장치 px(32pt × 2) — 감 주홍 · 두 눈이 남는다
    const sm = await shot({ wpx: 32, dpr: 2, night: 0, eyeB: 'open', lod: true }, 'char-v2e-64px');
    let n = 0;
    for (let i = 0; i < sm.rgba.length; i += 4) if (orange([sm.rgba[i]!, sm.rgba[i + 1]!, sm.rgba[i + 2]!])) n++;
    expect(n).toBeGreaterThan(20);
    const e = core.eyeCenters(core.CHAR2_SHAPE.core, core.CHAR2_SHAPE.char2);
    for (const ex of [e.lx, e.rx]) expect(lum(rgbAt(sm, sm.cx + ex * sm.w, sm.cy + e.y * sm.w))).toBeGreaterThan(120);
  }, 240000);
});
