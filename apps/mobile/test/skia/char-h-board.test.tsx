// H 전 화면 재검수 보드(캐릭터 정본 v2, conceptV3 켜짐): 캐릭터가 나오는 모든 화면 · 상태를 헤드리스 렌더해
// CHAR_H_DUMP=<폴더>에 칸마다 PNG + metrics.json(점검표 수치)을 남긴다. 한 칸씩 순차(Skia 렌더 한 번에 하나). 보드 조립은 tools/character/compose_board.py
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
vi.mock('../../src/render/dreamCard/marble', async (importOriginal) => ({ ...(await importOriginal<object>()), getMarbleFx: () => null }));

type Core = typeof import('@mong/core');
let core: Core;
let R: typeof import('./render');
let DC: typeof import('../../src/render/dreamCard/DreamCard');
let Sk: typeof import('@shopify/react-native-skia');
const OUT = process.env.CHAR_H_DUMP;
const METRICS: Record<string, Record<string, number | string | boolean>> = {};

beforeAll(async () => {
  core = await import('@mong/core');
  R = await import('./render');
  DC = await import('../../src/render/dreamCard/DreamCard');
  Sk = await import('@shopify/react-native-skia');
  const BR = await import('../../src/render/dreamCard/cardBgRasters');
  const CR = await import('../../src/render/charRasters');
  const { readFileSync } = await import('node:fs');
  const path = await import('node:path');
  const dec = (d: string, f: string) => Sk.Skia.Image.MakeImageFromEncoded(Sk.Skia.Data.fromBytes(new Uint8Array(readFileSync(path.join(__dirname, '../../assets', d, f)))));
  for (const id of ['field', 'shore', 'path', 'yard'] as const) BR.setCardBgRaster(id, { ink: dec('cardbg', `${id}.webp`)!, front: dec('cardbg', `${id}.front.webp`) });
  BR.setCardBgRaster('grief', { ink: dec('cardbg', 'grief.webp')!, front: null });
  CR.setCharRasters({ body: dec('character', 'body.webp')!, tex: dec('character', 'body.tex.webp'), earInner: dec('character', 'ear-inner.webp'), tails: { front: dec('character', 'tail-front.webp')!, t1: dec('character', 'tail-t1.webp')!, t2: dec('character', 'tail-t2.webp')!, t3: dec('character', 'tail-t3.webp')! } });
}, 120000);

type Shot = import('./render').Shot;
const lum = (r: number, g: number, b: number) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const orange = (r: number, g: number, b: number) => r > 150 && r - b > 90 && r - g > 40;
async function save(name: string, png: Uint8Array) {
  if (!OUT) return;
  (await import('node:fs')).writeFileSync(`${OUT}/${name}.png`, png);
}
async function flush() {
  if (!OUT) return;
  const fs = await import('node:fs');
  const f = `${OUT}/metrics.json`;
  const prev = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
  fs.writeFileSync(f, JSON.stringify({ ...prev, ...METRICS }, null, 1));
}

/** 몸만 찍은 칸의 수치: 바탕과 다른 픽셀 상자(잘림), 주홍 수, 몸 한 줄 폭/W(R8), 가닥·꼬리 먹, 꼬리가 바닥선 아래로 내려간 양 */
function measure(s: Shot, bg: readonly [number, number, number], night: boolean) {
  const diff = (i: number) => Math.abs(s.rgba[i]! - bg[0]) + Math.abs(s.rgba[i + 1]! - bg[1]) + Math.abs(s.rgba[i + 2]! - bg[2]);
  let x0 = s.width, x1 = -1, y0 = s.height, y1 = -1, orangeN = 0;
  for (let y = 0; y < s.height; y++)
    for (let x = 0; x < s.width; x++) {
      const i = (y * s.width + x) * 4;
      if (orange(s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!)) orangeN++;
      if (diff(i) > 60) {
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
    }
  const h = core.CHAR2_SHAPE.core.h;
  // 몸 폭(R8): 핵 중심 위 0.02W 줄에서 눈 구멍(0.12W 이하 틈)을 이어 붙인 가장 긴 구간 — 꼬리 · 가닥은 이 줄 밖이거나 몸에 붙은 폭만큼만 더한다
  const row = Math.round(s.cy - 0.02 * s.w);
  const gap = Math.round(0.12 * s.w);
  let best = 0, start = -1, last = -1;
  for (let x = 0; x < s.width; x++) {
    const i = (row * s.width + x) * 4;
    const dark = night ? diff(i) > 45 && lum(s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!) < 90 : lum(s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!) < 110;
    if (dark) {
      if (start < 0 || x - last > gap) start = x;
      last = x;
      best = Math.max(best, last - start + 1);
    }
  }
  // 두 가닥 먹(오른쪽 위 상자)
  const top = -h / 2;
  const box = (xa: number, xb: number, ya: number, yb: number) => {
    let n = 0;
    for (let y = Math.max(0, Math.round(s.cy + ya * s.w)); y < Math.min(s.height, Math.round(s.cy + yb * s.w)); y++)
      for (let x = Math.max(0, Math.round(s.cx + xa * s.w)); x < Math.min(s.width, Math.round(s.cx + xb * s.w)); x++) {
        const i = (y * s.width + x) * 4;
        if (diff(i) > 90 && (night ? true : lum(s.rgba[i]!, s.rgba[i + 1]!, s.rgba[i + 2]!) < 110)) n++;
      }
    return n / (s.w * s.w);
  };
  const strand = box(0.5, 0.78, top - 0.22, top + 0.1);
  // 꼬리가 바닥선 아래로: 바닥선 아래 0.3W 안 바탕과 다른 픽셀의 맨 아래 y (고임 연회색은 diff<60이라 안 잡힘)
  let lowY = -1;
  for (let y = Math.round(s.cy + (h / 2) * s.w); y < s.height; y++)
    for (let x = 0; x < s.width; x++) if (diff((y * s.width + x) * 4) > 90) { lowY = y; break; }
  const tailDrop = lowY < 0 ? 0 : (lowY - (s.cy + (h / 2) * s.w)) / s.w;
  return {
    clipped: x0 <= 1 || y0 <= 1 || x1 >= s.width - 2 || y1 >= s.height - 2,
    orange: orangeN,
    bodyWidthW: +(best / s.w).toFixed(3),
    strandInk: +strand.toFixed(4),
    tailDropW: +tailDrop.toFixed(3),
  };
}
const DAY_BG = (): [number, number, number] => core.hexRgb(core.PALETTE.day.bg) as [number, number, number];
const NIGHT_BG = (): [number, number, number] => core.hexRgb(core.PALETTE.night.bg) as [number, number, number];

async function mongCell(name: string, o: Partial<import('./render').MongShot>) {
  const night = (o.night ?? 0) > 0.5;
  const s = await R.shootMong({ wpx: 120, dpr: 2, records: [], look: core.CHAR2_BASE_LOOK, volume: true, light: 'flag', eyeB: 'open', ...o });
  await save(name, s.png());
  METRICS[name] = measure(s, night ? NIGHT_BG() : DAY_BG(), night);
  await flush();
  return s;
}

describe('H 재검수 보드 — 몽망이 몸 화면', () => {
  it('인트로 낙하: 낙하 전(ink 0) · 낙하 중 · 착지 · 눈 뜸', async () => {
    await mongCell('h-intro-0-air', { ink: 0, ringAlpha: 0, dy: -0.9 });
    await mongCell('h-intro-1-drop', { ink: 0.55, ringAlpha: 0.3, dy: -0.4, tilt: 0.06, eyeB: 'closed' });
    await mongCell('h-intro-2-land', { ink: 1, eyeB: 'closed' });
    await mongCell('h-intro-3-open', { ink: 1, eyeB: 'open' });
    expect(Object.keys(METRICS).length).toBeGreaterThan(3);
  }, 300000);

  it('홈: 낮(T2) · 낮 반김(T1 + M1) · 밤 · 애도', async () => {
    await mongCell('h-home-day', { tail: core.tailPoseAt(1.7, -1, 0, 'normal', false) });
    await mongCell('h-home-greet', { tail: core.TAIL_T1, mark: 1, eyeB: 'joy' });
    await mongCell('h-home-night', { night: 1, tail: core.tailPoseAt(1.7, -1, 1, 'normal', false) });
    await mongCell('h-home-mourn', { mourn: true, tail: core.TAIL_T3 });
    expect(METRICS['h-home-mourn']!.orange).toBe(0);
  }, 300000);

  it('모션 줄이기(정지 자세) · 썸네일 64px', async () => {
    await mongCell('h-rm-greet', { tail: core.tailPoseAt(9, 300, 0, 'normal', true), mark: 1, eyeB: 'joy' });
    await mongCell('h-rm-day', { tail: core.tailPoseAt(9, -1, 0, 'normal', true) });
    const s = await R.shootMong({ wpx: 32, dpr: 2, records: [], look: core.CHAR2_BASE_LOOK, volume: true, light: 'flag', eyeB: 'open', lod: true, span: 3 });
    await save('h-thumb-64', s.png());
    METRICS['h-thumb-64'] = measure(s, DAY_BG(), false);
    await flush();
  }, 300000);
});

describe('H 재검수 보드 — 카드 · 이레 · 공유', () => {
  async function card(name: string, mong: import('@mong/core').CardMongSpec | undefined, theme: 'day' | 'night' = 'day', W = 400) {
    const h = Sk as unknown as { makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface; drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage> };
    const { createElement } = await import('react');
    const dc: import('@mong/core').sim.DreamCard = { night: 5, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: 4242, strokeRef: null, nightsMerged: 1, artRev: 1 };
    const art = DC.makeDreamArt({ card: dc, strokes: [], look: core.CHAR2_BASE_LOOK }, '4:5', W, 1, { devicePerUnit: 1, theme, ...(mong ? { mong } : {}) });
    const H = Math.round(art.H);
    const img = await h.drawOffscreen(h.makeOffscreenSurface(W, H), createElement(DC.DreamCardArt, { art }));
    const rgba = img.readPixels(0, 0, { width: W, height: H, colorType: 4, alphaType: 3 }) as Uint8Array;
    await save(name, img.encodeToBytes());
    const bw = art.scene.body.w * art.scene.body.s * W;
    const ext = core.mongExtentW(art.scene.body.s, 0, core.CHAR2_SHAPE);
    let orangeN = 0;
    for (let y = Math.max(0, Math.round(art.c0.y - 0.9 * bw)); y < Math.min(H, Math.round(art.c0.y + 0.6 * bw)); y++)
      for (let x = Math.max(0, Math.round(art.c0.x - 0.9 * bw)); x < Math.min(W, Math.round(art.c0.x + 0.9 * bw)); x++) {
        const i = (y * W + x) * 4;
        if (orange(rgba[i]!, rgba[i + 1]!, rgba[i + 2]!)) orangeN++;
      }
    const topPx = art.c0.y + ext.top * bw;
    const botPx = art.c0.y + ext.bottom * bw;
    // 몸 아래 꼬리 포함 여유: 몸 폭 반 + 꼬리 반폭 0.6W(꼬리 뿌리 −0.5W)
    METRICS[name] = {
      orange: orangeN,
      bodyWpctOfCard: +((bw / W) * 100).toFixed(1),
      heightPctOfCard: +(((botPx - topPx) / H) * 100).toFixed(1),
      earTopPx: Math.round(topPx),
      leftEdgePx: Math.round(art.c0.x - 0.62 * bw),
      rightEdgePx: Math.round(art.c0.x + 0.78 * bw),
      bottomPx: Math.round(botPx),
      cardH: H,
      clipped: topPx < 0 || art.c0.x - 0.62 * bw < 0 || art.c0.x + 0.78 * bw > W || botPx + 0.1 * bw > H,
      rbGroup: !!art.body.rb,
    };
    await flush();
  }
  for (const [i, id] of (['field', 'shore', 'path', 'yard'] as const).entries()) {
    it(`아침 꿈 카드 — ${id}`, async () => {
      await card(`h-card-${id}`, core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec(id, 77 + i) }));
    }, 300000);
  }
  it('아침 꿈 카드 — 애도', async () => {
    await card('h-card-grief', core.cardMongSpec('dream', { grief: true, wash: 0, bg: core.griefBgSpec(0) }));
    expect(METRICS['h-card-grief']!.orange).toBe(0);
  }, 300000);
  it('아침 꿈 카드 — 밤 판', async () => {
    await card('h-card-night', core.cardMongSpec('dream', { grief: false }), 'night');
  }, 300000);
  it('공유 이미지 G4(mong 값 없음) · 썸네일 카드 128px', async () => {
    await card('h-share-g4', undefined);
    await card('h-card-thumb128', core.cardMongSpec('dream', { grief: false, bg: core.dreamBgSpec('field', 77) }), 'day', 128);
  }, 300000);

  it('이레 그림(공유 9:16 포스터 · 중간 프레임) — 몸 위치와 크기', async () => {
    const Art = await import('../../src/render/ireVideo/IreFrameArt');
    const h = Sk as unknown as { makeOffscreenSurface(w: number, h: number): import('@shopify/react-native-skia').SkSurface; drawOffscreen(s: import('@shopify/react-native-skia').SkSurface, el: React.ReactElement): Promise<import('@shopify/react-native-skia').SkImage> };
    const { createElement } = await import('react');
    const src = { slots: Array.from({ length: 7 }, (_, k) => ({ index: k, strokeIndex: k, strokeId: `s${k}`, day: k, cardIndex: null, longSleep: false, moon: false })), ink: null, label: null };
    for (const [name, i] of [['h-ire-mid', 120], ['h-ire-end', core.irePosterFrame('share')]] as const) {
      // v3 건네기(12-02 결정 1)는 획 점열을 비워 보낸다 — 앱의 이레 영상 기록도 raw [] 일곱 개다. v2 손 획(day7Records)을 그대로 쓰면 몸 둘레에 회색 갈고리 유령이 그려진다(12-17 C6 H 재검수)
      const records = core.day7Records(2).slice(0, 7).map((r) => ({ ...r, raw: [] }));
      const input = { kind: 'share' as const, width: 360, records, cardImages: [], look: core.CHAR2_BASE_LOOK };
      const { width: w, height: hh } = Art.ireSize('share', 360);
      const img = await h.drawOffscreen(h.makeOffscreenSurface(w, hh), createElement(Art.IreFrameArt, { frame: core.ireFrameAt(src, 'share', i), input }));
      await save(name, img.encodeToBytes());
      const f = Art.bodyFrameOf(core.ireFrameAt(src, 'share', i), input);
      METRICS[name] = { wpx: Math.round(f.wpx), bodyWpctOfWidth: +((f.wpx / w) * 100).toFixed(1), cx: Math.round(f.ox), oy: Math.round(f.oy), canvas: `${w}x${hh}` };
    }
    await flush();
  }, 300000);
});
