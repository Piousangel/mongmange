// 양감 v4.1 + 12-03 확정 밤 몸을 실제 Mongmangi(헤드리스 CanvasKit CPU)로 그려 수치로 본다(v3 홈 = volume).
// ① 꺼짐 = 지금 렌더와 픽셀 동일 ② 밤 몸 #211F1D·눈 #C9B999·몸 뒤 남색 밝힘(흰 빛 0) ③ 바닥 그림자 α ≤ 0.18 ④ 빛 쪽 밝힘이 줄어듦 ⑤ 갈필 근사가 실루엣을 바꾸지 않음
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => (await import('./mocks')).skiaMock());
vi.mock('react-native', async () => (await import('./mocks')).reactNativeMock());

type R = typeof import('./render');
let R: R;
let core: typeof import('@mong/core');
beforeAll(async () => {
  R = await import('./render');
  core = await import('@mong/core');
}, 120000);

const DUMP = process.env.V3VOL_DUMP;
const rgbAt = (s: import('./render').Shot, x: number, y: number) => {
  const i = (Math.round(y) * s.width + Math.round(x)) * 4;
  return [s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!] as const;
};
const hex = (h: string) => core.hexRgb(h);
const dist = (a: readonly number[], b: readonly number[]) => Math.max(Math.abs(a[0]! - b[0]!), Math.abs(a[1]! - b[1]!), Math.abs(a[2]! - b[2]!));
const lum = (c: readonly number[]) => 0.2126 * c[0]! + 0.7152 * c[1]! + 0.0722 * c[2]!;

async function shot(o: Partial<import('./render').MongShot> & { volume?: boolean }, name?: string) {
  const s = await R.shootMong({ wpx: 96, dpr: 2, records: [], ...o });
  if (DUMP && name) (await import('node:fs')).writeFileSync(`${DUMP}/${name}.png`, s.png());
  return s;
}

describe('v3 양감(volume) 렌더', () => {
  it('꺼짐(false) = prop 없음과 픽셀 동일(v2 운영 그대로)', async () => {
    for (const night of [0, 1]) {
      const a = await shot({ night, light: 1 });
      const b = await shot({ night, light: 1, volume: false });
      expect(R.hashRgba(b.rgba)).toBe(R.hashRgba(a.rgba));
    }
  }, 120000);

  it('밤: 몸 #211F1D 안팎(확산광 ≤ 8% 안), 몸 뒤 남색 밝힘, 흰 빛 0', async () => {
    const on = await shot({ night: 1, volume: true }, 'night-on');
    const off = await shot({ night: 1 }, 'night-off');
    // 몸 가운데(눈 아래)
    const c = rgbAt(on, on.cx, on.cy + 0.12 * on.w);
    expect(dist(c, hex('#211F1D'))).toBeLessThanOrEqual(14);
    // 몸 옆 바탕(핵 반폭 바깥 0.62W) = 남색 밝힘으로 옛 바탕보다 밝고 푸르다
    const g = rgbAt(on, on.cx + 0.62 * on.w, on.cy);
    const g0 = rgbAt(off, off.cx + 0.62 * off.w, off.cy);
    expect(lum(g)).toBeGreaterThan(lum(g0) + 4);
    expect(g[2]).toBeGreaterThan(g[0]);
    // 흰 빛 0: 그림 어디에도 거의 흰 픽셀(모든 채널 ≥ 235)이 없다
    let white = 0;
    for (let i = 0; i < on.rgba.length; i += 4) if (on.rgba[i]! >= 235 && on.rgba[i + 1]! >= 235 && on.rgba[i + 2]! >= 235) white++;
    expect(white).toBe(0);
  }, 120000);

  it('밤 테·눈: 옛 #E9E2D2보다 따뜻하고 어두운 미색(테 α .75, 눈 #C9B999)', async () => {
    const on = await shot({ night: 1, volume: true });
    const off = await shot({ night: 1 });
    const brightest = (s: import('./render').Shot) => {
      let best = [0, 0, 0] as readonly number[];
      for (let y = 0; y < s.height; y++) for (let x = 0; x < s.width; x++) {
        const p = rgbAt(s, x, y);
        if (lum(p) > lum(best)) best = p;
      }
      return best;
    };
    const bOn = brightest(on);
    const bOff = brightest(off);
    expect(lum(bOn)).toBeLessThan(lum(bOff));
    expect(dist(bOn, hex('#C9B999'))).toBeLessThanOrEqual(12); // 가장 밝은 곳 = 눈
    expect(bOn[0]! - bOn[2]!).toBeGreaterThan(30); // 따뜻한 미색(푸른 흰빛 아님)
  }, 120000);

  it('낮: 바닥 그림자 α ≤ 0.18(빛 방향·접촉 모두) — 번짐 고리를 끈 바닥 줄에서 바탕 대비 어두워진 비율', async () => {
    const measure = async (volume?: boolean) => {
      const s = await shot({ night: 0, light: 1, ringAlpha: 0, ...(volume === undefined ? {} : { volume }) }, `day-${volume ? 'on' : 'off'}`);
      const bg = lum(hex(core.PALETTE.day.bg));
      // 몸 칠의 바깥 번짐(블러 꼬리 2~4pt)·갈필 물듦을 피해 바닥 0.05W 아래부터
      const bottom = s.cy + core.mongExtentW(1, 0).bottom * s.w;
      let worst = 0;
      for (let y = Math.ceil(bottom + 0.05 * s.w); y < Math.min(s.height, bottom + 0.25 * s.w); y++)
        for (let x = 0; x < s.width; x++) worst = Math.max(worst, (bg - lum(rgbAt(s, x, y))) / bg);
      return worst;
    };
    const on = await measure(true);
    const off = await measure();
    expect(on).toBeLessThanOrEqual(0.18 + 0.01);
    expect(off).toBeGreaterThan(on); // V12a 그대로면 더 짙다(시험이 차이를 잡는다)
  }, 120000);

  it('낮: 빛 쪽 밝힘 ×0.35 — 몸 안 가장 밝은 곳이 V12a보다 어둡다(정반사 0)', async () => {
    const inBodyMax = (s: import('./render').Shot) => {
      let m = 0;
      // 몸 위왼쪽 사분면(빛 쪽) 안쪽 — 테·번짐을 피해 핵 반폭의 60% 안
      for (let y = Math.round(s.cy - 0.25 * s.w); y < s.cy; y++)
        for (let x = Math.round(s.cx - 0.3 * s.w); x < s.cx; x++) m = Math.max(m, lum(rgbAt(s, x, y)));
      return m;
    };
    const on = await shot({ night: 0, light: 1, volume: true });
    const off = await shot({ night: 0, light: 1 });
    expect(inBodyMax(on)).toBeLessThan(inBodyMax(off));
  }, 120000);

  it('갈필 근사는 실루엣을 바꾸지 않는다: 몸 덮임(바탕과 다른 픽셀) 수 차이 ≤ 2%', async () => {
    const cover = (s: import('./render').Shot) => {
      const bg = hex(core.PALETTE.day.bg);
      let n = 0;
      for (let i = 0; i < s.rgba.length; i += 4) if (dist([s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!], bg) > 40) n++;
      return n;
    };
    const on = await shot({ night: 0, light: 0, volume: true, ringAlpha: 0 });
    const off = await shot({ night: 0, light: 0, ringAlpha: 0 });
    // volume은 몸 빛을 기본으로 켜지만 light: 0을 넘기면 꺼진다 — 갈필·번짐만 비교
    expect(Math.abs(cover(on) - cover(off)) / cover(off)).toBeLessThanOrEqual(0.02);
  }, 120000);
});
