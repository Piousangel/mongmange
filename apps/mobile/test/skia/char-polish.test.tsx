// 캐릭터 손질 3건(애도 감 명암 · 고임 중성 회색 + 수채 가장자리 · M1 번짐)을 실제 Mongmangi 렌더 픽셀로 잰다.
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => (await import('./mocks')).skiaMock());
vi.mock('react-native', async () => (await import('./mocks')).reactNativeMock());

let R: typeof import('./render');
let core: typeof import('@mong/core');
let CR: typeof import('../../src/render/charRasters');
beforeAll(async () => {
  R = await import('./render');
  core = await import('@mong/core');
  CR = await import('../../src/render/charRasters');
  const Sk = await import('@shopify/react-native-skia');
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const dir = path.join(__dirname, '../../assets/character');
  const dec = (f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(dir, f)))));
  CR.setCharRasters({ body: dec('body.webp')!, tex: dec('body.tex.webp'), kaki: dec('kaki.webp'), tails: { front: dec('tail-front.webp')!, t1: dec('tail-t1.webp')!, t2: dec('tail-t2.webp')!, t3: dec('tail-t3.webp')! } });
}, 120000);

type Shot = import('./render').Shot;
const rgbAt = (s: Shot, x: number, y: number) => {
  const i = (Math.round(y) * s.width + Math.round(x)) * 4;
  return [s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!] as const;
};
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;
const DUMP = process.env.CHAR2_DUMP;
async function shot(o: Partial<import('./render').MongShot>, name?: string) {
  const s = await R.shootMong({ wpx: 160, dpr: 2, records: [], look: core.CHAR2_BASE_LOOK, volume: true, light: 'flag', ...o });
  if (DUMP && name) (await import('node:fs')).writeFileSync(`${DUMP}/${name}.png`, s.png());
  return s;
}

describe('캐릭터 손질', () => {
  it('(a) 애도 날 감: 형태가 남는다 — 무채색, 명암 폭 ≥ 40, 평균 밝기 ≤ 190(너무 밝지 않음) · 바탕보다 어두움', async () => {
    const s = await shot({ night: 0, eyeB: 'open', mourn: true }, 'polish-mourn');
    const a = core.kakiAnchor(1, core.CHAR2_SHAPE);
    const K = core.CHAR2_RASTER.kaki;
    const bg = lum(core.hexRgb(core.PALETTE.day.bg));
    const vals: number[] = [];
    let maxChroma = 0;
    const cx = s.cx + a.x * s.w;
    const crownY = s.cy + (core.CHAR2_SHAPE.core.c - core.CHAR2_SHAPE.core.b) * s.w;
    for (let y = crownY - (K.hOfBody + 0.03) * s.w; y < crownY - 0.004 * s.w; y++)
      for (let x = cx - K.wOfBody * s.w * 0.4; x < cx + K.wOfBody * s.w * 0.4; x++) {
        const c = rgbAt(s, x, y);
        if (bg - lum(c) < 80) continue; // 종이 · 가장자리 섞임
        vals.push(lum(c));
        maxChroma = Math.max(maxChroma, Math.max(...c) - Math.min(...c));
      }
    vals.sort((p, q) => p - q);
    const spread = vals[Math.floor(vals.length * 0.95)]! - vals[Math.floor(vals.length * 0.05)]!;
    const mean = vals.reduce((p, q) => p + q, 0) / vals.length;
    console.log('mourn kaki', { n: vals.length, spread, mean, maxChroma, bg });
    expect(vals.length).toBeGreaterThan(200);
    expect(maxChroma).toBeLessThanOrEqual(6);
    expect(spread).toBeGreaterThanOrEqual(40);
    expect(mean).toBeLessThanOrEqual(190);
  }, 180000);

  it('(b) 고임: 중성 회색(채널별 어두워진 양이 같다) + 가장자리가 매끈하지 않다', async () => {
    const s = await shot({ night: 0, eyeB: 'open', light: 0 }, 'polish-ring');
    const bg = core.hexRgb(core.PALETTE.day.bg);
    const gy = s.cy + (core.CHAR2_SHAPE.core.h / 2 + core.CHAR2.ring.dy) * s.w;
    const c = rgbAt(s, s.cx + 0.58 * s.w, gy);
    const d = [bg[0]! - c[0], bg[1]! - c[1], bg[2]! - c[2]];
    console.log('ring delta', d);
    expect(Math.min(...d)).toBeGreaterThan(8);
    expect(Math.max(...d) - Math.min(...d)).toBeLessThanOrEqual(4);
    // 왼쪽 가장자리: 바닥선 근처 행들에서 바깥 끝(어두움 > 0.03)의 x. 몸 폭 밖(u>0.52)만. 이차 추세를 빼고 남는 흔들림(W)
    const bgL = lum(bg);
    const ys: number[] = [];
    const xs: number[] = [];
    for (let y = gy - 0.1 * s.w; y <= gy + 0.1 * s.w; y++) {
      for (let x = 0; x < s.cx - 0.52 * s.w; x++) {
        if (bgL - lum(rgbAt(s, x, y)) > 5) {
          ys.push(y);
          xs.push(x);
          break;
        }
      }
    }
    // 이차 최소제곱
    const n = ys.length;
    const m = ys.reduce((p, q) => p + q, 0) / n;
    const X = ys.map((y) => [1, y - m, (y - m) ** 2]);
    const A = [0, 0, 0].map((_, i) => [0, 0, 0].map((_, j) => X.reduce((t, r) => t + r[i]! * r[j]!, 0)));
    const B = [0, 1, 2].map((i) => X.reduce((t, r, k) => t + r[i]! * xs[k]!, 0));
    // 가우스 소거
    for (let i = 0; i < 3; i++) {
      for (let k = i + 1; k < 3; k++) {
        const f = A[k]![i]! / A[i]![i]!;
        for (let j = i; j < 3; j++) A[k]![j]! -= f * A[i]![j]!;
        B[k]! -= f * B[i]!;
      }
    }
    const beta = [0, 0, 0];
    for (let i = 2; i >= 0; i--) beta[i] = (B[i]! - [0, 1, 2].reduce((t, j) => (j > i ? t + A[i]![j]! * beta[j]! : t), 0)) / A[i]![i]!;
    const res = X.map((r, k) => xs[k]! - (beta[0]! + beta[1]! * r[1]! + beta[2]! * r[2]!));
    const sd = Math.sqrt(res.reduce((t, v) => t + v * v, 0) / n) / s.w;
    console.log('ring edge roughness (W)', sd, n);
    expect(sd).toBeGreaterThanOrEqual(0.004);
  }, 180000);

  it('(c) M1: 두 획 둘레에 엷은 붓 번짐(획 가장자리 바깥 0.02W에서 바탕보다 어둡고 획보다는 훨씬 밝다)', async () => {
    const s = await shot({ night: 0, eyeB: 'joy', tail: core.TAIL_T1, mark: 1 }, 'polish-m1');
    const bgL = lum(core.hexRgb(core.PALETTE.day.bg));
    const ks = core.m1Strokes(core.CHAR2_SHAPE);
    const k = ks[0]!;
    const mx = (k.x0 + k.x1) / 2;
    const my = (k.y0 + k.y1) / 2;
    const ang = Math.atan2(k.y1 - k.y0, k.x1 - k.x0) + Math.PI / 2;
    const r = k.w / 2 + 0.018;
    // 획 양옆 두 점 중 몸·꼬리와 먼 쪽(왼쪽 위 바깥 = x가 더 작은 쪽)
    const pts = [1, -1].map((sg) => [mx + Math.cos(ang) * r * sg, my + Math.sin(ang) * r * sg] as const);
    const p = pts[0]![0] < pts[1]![0] ? pts[0]! : pts[1]!;
    const c = rgbAt(s, s.cx + p[0] * s.w, s.cy + p[1] * s.w);
    console.log('m1 halo', lum(c), bgL);
    expect(bgL - lum(c)).toBeGreaterThanOrEqual(4);
    expect(bgL - lum(c)).toBeLessThanOrEqual(90);
  }, 180000);

  it('(d) 애도 날 붓 꼬리: 갈색 붓대가 무채에 가깝다(평소 T3는 갈색 그대로)', async () => {
    const chroma = async (mourn: boolean) => {
      const s = await shot({ night: 0, eyeB: 'open', mourn, tail: core.TAIL_T3 });
      const bot = core.CHAR2_SHAPE.core.h / 2;
      let mx = 0;
      let n = 0;
      for (let y = s.cy + (bot + 0.03) * s.w; y < s.cy + (bot + 0.2) * s.w; y++)
        for (let x = s.cx - 0.6 * s.w; x < s.cx + 0.5 * s.w; x++) {
          const c = rgbAt(s, x, y);
          if (lum(c) > 110) continue;
          n++;
          mx = Math.max(mx, Math.max(...c) - Math.min(...c));
        }
      return { mx, n };
    };
    const day = await chroma(false);
    const grief = await chroma(true);
    console.log('tail chroma', { day, grief });
    expect(day.n).toBeGreaterThan(100);
    expect(grief.mx).toBeLessThanOrEqual(day.mx * 0.5);
  }, 240000);
});
