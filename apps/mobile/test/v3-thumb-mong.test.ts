// 꿈 공책 앨범 썸네일 = 아침·크게 보기와 같은 차림(확인 리뷰 2026-12-02 중간 1·낮음 1).
// ① thumbImage가 카드 몽망이 값(mong)을 그림 옵션으로 넘기고, 캐시 키가 차림(없음·평소·애도)을 가른다.
// ② NoteSheet: 앨범 썸네일·크게 보기 둘 다 cardMongOf 값을 받는다(정적 검사 — 앱 시험에 RN 렌더러가 없다).
// ③ 이레 영상(공유물)의 카드 줄은 mong을 넘기지 않는다(G4).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cardMongSpec, type sim } from '@mong/core';

const drawn: { mong?: unknown; seal?: unknown }[] = [];
vi.mock('@shopify/react-native-skia', () => ({ Canvas: () => null, Image: () => null, drawAsImage: vi.fn(async () => ({ fake: true })) }));
vi.mock('react-native', () => ({ PixelRatio: { get: () => 2 }, View: () => null }));
vi.mock('../src/render/dreamCard/DreamCard', () => ({
  DreamCardArt: () => null,
  makeDreamArt: (_input: unknown, _aspect: unknown, _w: unknown, _aa: unknown, opts: { mong?: unknown; seal?: unknown }) => {
    drawn.push(opts);
    return { H: 100 };
  },
}));

const card = (night: number): sim.DreamCard => ({ night, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: night, strokeRef: null, nightsMerged: 1 });

beforeEach(() => {
  drawn.length = 0;
});

describe('앨범 썸네일 차림(thumbImage)', () => {
  it('mong을 그림 옵션으로 넘긴다 — 애도 날 썸네일도 볕 카드', async () => {
    const { thumbImage } = await import('../src/render/dreamCard/DreamCardThumb');
    const grief = cardMongSpec('dream', { grief: true });
    await thumbImage(card(11), [], 120, undefined, 1, false, true, undefined, grief);
    expect(drawn).toHaveLength(1);
    expect(drawn[0]!.mong).toBe(grief);
  });
  it('캐시 키가 차림을 가른다: 없음·평소·애도는 따로, 같은 차림은 한 번만 찍는다', async () => {
    const { thumbImage } = await import('../src/render/dreamCard/DreamCardThumb');
    const c = card(12);
    await thumbImage(c, [], 120);
    await thumbImage(c, [], 120, undefined, 1, false, true, undefined, cardMongSpec('dream', { grief: false }));
    await thumbImage(c, [], 120, undefined, 1, false, true, undefined, cardMongSpec('dream', { grief: true }));
    await thumbImage(c, [], 120, undefined, 1, false, true, undefined, cardMongSpec('dream', { grief: true }));
    expect(drawn.map((o) => (o.mong as { grief?: boolean } | undefined)?.grief ?? 'none')).toEqual(['none', false, true]);
  });
  it('애도 담채 변주도 캐시 키를 가른다(변주 0·1·2 썸네일이 서로 섞이지 않음 — G5 64px 구분)', async () => {
    const { thumbImage } = await import('../src/render/dreamCard/DreamCardThumb');
    const c = card(13);
    for (const wash of [0, 1, 2, 1] as const) await thumbImage(c, [], 120, undefined, 1, false, true, undefined, cardMongSpec('dream', { grief: true, wash }));
    expect(drawn.map((o) => (o.mong as { wash?: number }).wash)).toEqual([0, 1, 2]);
  });
  it('v3 바탕 차림·바탕 래스터 불러옴 여부·몸 먹 질감 판이 캐시 키를 가른다', async () => {
    const { thumbKeyOf, INK_EDGE_REV } = await import('../src/render/dreamCard/DreamCardThumb');
    const { dreamBgSpec, griefBgSpec } = await import('@mong/core');
    const k = (m: ReturnType<typeof cardMongSpec>) => thumbKeyOf(card(15), [], 120, undefined, 1, false, true, undefined, m);
    const a = k(cardMongSpec('dream', { grief: false, bg: dreamBgSpec('field', 1) }));
    expect(a).toContain(INK_EDGE_REV);
    expect(a).toContain('|off|'); // 시험에선 바탕 래스터를 넣지 않았다 → 불러온 뒤 키가 바뀐다
    expect(k(cardMongSpec('dream', { grief: false, bg: dreamBgSpec('shore', 1) }))).not.toBe(a);
    expect(k(cardMongSpec('dream', { grief: true, wash: 1, bg: griefBgSpec(1) }))).not.toBe(k(cardMongSpec('dream', { grief: true, wash: 2, bg: griefBgSpec(2) })));
    expect(k(cardMongSpec('dream', { grief: false }))).not.toContain(INK_EDGE_REV);
  });
});

const src = (p: string) => readFileSync(path.join(__dirname, '../src', p), 'utf8');

describe('꿈 공책: 썸네일·크게 보기가 같은 차림(정적 검사)', () => {
  const note = src('screens/NoteSheet.tsx');
  it('앨범 썸네일(DreamCardThumb)에 mong을 넘긴다', () => {
    expect(note).toMatch(/<DreamCardThumb\b[^>]*\bmong=\{/);
    expect(note).toMatch(/<Album\b[^>]*\bcardMongOf=\{cardMongOf\}/);
  });
  it('크게 보기(CardViewer)에 cardMongOf 값을 넘기고, CardViewer는 그 값을 DreamCard에 넘긴다', () => {
    expect(note).toMatch(/<CardViewer\b[^>]*\bmong=\{cardMongOf\?\.\(/);
    const viewer = note.slice(note.indexOf('function CardViewer('));
    expect(viewer).toMatch(/<DreamCard\b[^>]*\bmong=\{mong\}/);
  });
});

describe('크게 보기: v3 바탕 카드는 카드 위 문장을 그리지 않으므로 카드 아래에 문장을 단다(정적 검사)', () => {
  const viewer = src('screens/NoteSheet.tsx').slice(src('screens/NoteSheet.tsx').indexOf('function CardViewer('));
  it('mong.bg가 있을 때만 문장 줄(viewer-line), 스크린리더에서는 숨김(카드 설명이 읽음)', () => {
    expect(viewer).toMatch(/\{mong\?\.bg && \(\s*<KText\b[^>]*importantForAccessibility="no-hide-descendants"[^>]*accessibilityElementsHidden[^>]*testID="viewer-line"[^>]*>\s*\{line\}/);
  });
});

describe('이레 영상 카드 줄은 공유물이라 mong을 넘기지 않는다(G4)', () => {
  it('prepare.ts의 thumbImage 호출에 mong 인자가 없다', () => {
    const prep = src('render/ireVideo/prepare.ts');
    const calls = prep.match(/thumbImage\([^;]*\);/g) ?? [];
    expect(calls).toHaveLength(1);
    expect(calls[0]).not.toMatch(/mong|cardMong/i);
    // 위치 인자 7개(seal false까지) — 9번째 mong 자리를 채우지 않는다
    expect(calls[0]!.replace(/\([^()]*\)/g, '()').split(',').length).toBeLessThanOrEqual(7);
  });
});

describe('GameApp: 아침 카드·꿈 공책이 같은 차림 규칙(core cardSceneOf·cardScenes — 변주·바탕)을 쓴다(정적 검사)', () => {
  const app = src('game/GameApp.tsx');
  it('아침 카드는 cardSceneOf, 앨범·크게 보기는 cardScenes 결과로 cardMongSpec을 만든다', () => {
    expect(app).toMatch(/cardMongSpec\('dream', v3\.cardSceneOf\(/);
    expect(app).toMatch(/v3\.cardScenes\(/);
    expect(app).not.toMatch(/isGriefCard\(/);
  });
});
