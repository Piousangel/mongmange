// C4(conceptV3 켜기 조건 1): G4 '애도 날 카드는 이레 공유본(영상 카드 줄·두루마리 이미지)에서 빠진다'.
// 공유 모듈(src/share)에는 애도 식별자가 없어야 하므로(v3-grief-share) 빼는 날은 중립 이름(omitNights)으로만 흘러 들어온다.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { v3, type sim } from '@mong/core';

const thumbCalls: number[] = [];
vi.mock('../src/render/dreamCard/DreamCardThumb', () => ({
  strokesForCard: () => [],
  thumbImage: vi.fn(async (card: { night: number }) => {
    thumbCalls.push(card.night);
    return { img: card.night };
  }),
}));
vi.mock('../src/render/ireVideo/IreFrameArt', () => ({ ireSize: (_k: string, w?: number) => ({ width: w ?? 1080, height: 1920 }) }));

import { pickScrollCards } from '../src/share/layout';
import { ireCardCells } from '../src/render/ireVideo/cardCells';
import { shareOmitNights } from '../src/game/v3Flow';
import { prepareIreShare } from '../src/render/ireVideo/prepare';

const card = (night: number, strokeRef: string | null = `s${night}`): sim.DreamCard => ({ night, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: night, strokeRef, nightsMerged: 1 });
const stroke = (i: number) => ({ id: `s${i + 1}`, day: i, points: [] }) as never;
const state = (n = 7) => ({ strokes: Array.from({ length: n }, (_, i) => stroke(i)), cards: Array.from({ length: n }, (_, i) => card(i + 1)), birth: { sealSeed: 1 }, ink: { id: 'songyeon' }, temperamentLabel: null, name: null }) as never as sim.State;

beforeEach(() => {
  thumbCalls.length = 0;
});

describe('두루마리 이미지 카드 고르기', () => {
  const cards = Array.from({ length: 9 }, (_, i) => card(i + 1));
  it('빼는 날은 한 장도 들어가지 않고, 나머지는 날짜 순서 그대로(빈 자리 없이)', () => {
    const got = pickScrollCards(cards.slice(0, 7), new Set([2, 5]));
    expect(got.map((c) => c.night)).toEqual([1, 3, 4, 6, 7]);
  });
  it('빼는 날이 없으면 옛 동작 그대로', () => {
    expect(pickScrollCards(cards)).toEqual(pickScrollCards(cards, new Set()));
    expect(pickScrollCards(cards).map((c) => c.night)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });
});

describe('영상 카드 줄 칸(빈 칸 없이 앞으로 당겨 가운데로)', () => {
  const cells = Array.from({ length: 7 }, (_, k) => ({ x: 0.1 + k * 0.13, y: 0.6, w: 0.11, h: 0.2 }));
  it('빼는 칸이 없으면 일곱 칸 그대로', () => {
    expect(ireCardCells(cells, undefined)).toEqual(cells.map((rect, slot) => ({ slot, rect })));
    expect(ireCardCells(cells, [false, false, false, false, false, false, false])).toHaveLength(7);
  });
  it('빼면 남은 칸이 날짜 순서로 당겨지고 줄 전체의 가운데가 유지된다', () => {
    const out = ireCardCells(cells, [false, true, false, true, false, false, false]);
    expect(out.map((o) => o.slot)).toEqual([0, 2, 4, 5, 6]);
    const mid = (a: { rect: { x: number; w: number } }[]) => (a[0]!.rect.x + a[a.length - 1]!.rect.x + a[0]!.rect.w) / 2;
    expect(mid(out)).toBeCloseTo(mid(ireCardCells(cells, undefined)), 10);
    expect(out[1]!.rect.x - out[0]!.rect.x).toBeCloseTo(0.13, 10);
  });
  it('전부 빼면 칸 0(윤곽도 없음)', () => {
    expect(ireCardCells(cells, cells.map(() => true))).toEqual([]);
  });
});

describe('이레 영상 재료(prepareIreShare)', () => {
  it('빼는 날 카드는 그림을 찍지도 않고 칸 표시가 켜진다. 나머지는 그대로', async () => {
    const p = await prepareIreShare({ state: state(), nameVisible: false, strings: { app: '' }, omitNights: new Set([3, 6]) });
    expect(thumbCalls.sort()).toEqual([1, 2, 4, 5, 7]);
    expect(p.input.cardImages[2]).toBeNull();
    expect(p.input.cardImages[5]).toBeNull();
    expect(p.input.cardOmit).toEqual([false, false, true, false, false, true, false]);
  });
  it('빼는 날이 없으면 칸 표시가 없다(옛 동작)', async () => {
    const p = await prepareIreShare({ state: state(), nameVisible: false, strings: { app: '' } });
    expect(thumbCalls).toHaveLength(7);
    expect(p.input.cardOmit).toBeUndefined();
  });
});

describe('애도 날 → 빼는 날(앱 안 보기는 건드리지 않음)', () => {
  const scenes = new Map([
    [1, { grief: false }],
    [2, { grief: true }],
    [3, { grief: false }],
    [4, { grief: true }],
  ]);
  it('차림이 애도인 날만 모은다', () => {
    expect([...shareOmitNights(scenes)!].sort()).toEqual([2, 4]);
  });
  it('v3가 없거나(차림 null) 애도 날이 없으면 undefined — 옛 동작', () => {
    expect(shareOmitNights(null)).toBeUndefined();
    expect(shareOmitNights(new Map([[1, { grief: false }]]))).toBeUndefined();
  });
  it('실제 core 판정: 사람 말을 쓴 날(kin.in.family)이 섞인 28밤에서 그 날만 모인다', () => {
    const night = (n: number) => card(n);
    const cards = Array.from({ length: 28 }, (_, i) => night(i + 1));
    const griefNights = new Set([3, 10, 11, 25]);
    const m = v3.cardScenesFrom(cards, (c) => griefNights.has(c.night), () => null);
    expect([...shareOmitNights(m)!].sort((a, b) => a - b)).toEqual([3, 10, 11, 25]);
    // 앱 안 보기(cardScenes 자체)는 그대로 애도 차림을 가진다
    for (const n of griefNights) expect(m.get(n)!.grief).toBe(true);
  });
});

const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');
describe('배선(정적 검사)', () => {
  it('GameApp이 꿈 공책 차림에서 빼는 날을 만들어 MorningScreen → IreMorning → shareIre로 넘긴다', () => {
    // V45(12-16): 접은 날도 같은 중립 이름으로 합쳐 넘긴다 — 애도 날을 넘기는 배선은 그대로
    expect(src('game/GameApp.tsx')).toMatch(/shareOmitNights\(cardScenes(?:, foldedNights)?\)/);
    expect(src('game/GameApp.tsx')).toMatch(/<MorningScreen[^]*?omitNights=\{/);
    // A16: 이레 두루마리 보내기는 카드 ShareBar에서 이레 그림 화면(IreMorning)으로 옮겼다 — 같은 shareIre 호출, 같은 omitNights
    expect(src('screens/MorningScreen.tsx')).toMatch(/<IreMorning[^>]*omitNights=\{omitNights\}/);
    expect(src('screens/IreMorning.tsx')).toMatch(/shareIre\(state, look, \{[^}]*omitNights/);
  });
  it('shareIre가 영상 재료와 이미지판(두루마리) 둘 다에 넘긴다', () => {
    const s = src('share/ireVideo.ts');
    expect(s).toMatch(/prepareIreShare\(\{[^}]*omitNights/);
    expect(s).toMatch(/shareIreScroll\(state, look, [^)]*omitNights/);
  });
});
