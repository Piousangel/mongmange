// QA-1 리뷰 M1: 플래그가 꺼진 v2 운영(바탕 없는 카드)에서는 v3 바탕을 불러오지도 구독하지도 않는다. 필요한 카드는 그날 바탕을 먼저 불러온다(L2).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { cardMongSpec, dreamBgSpec, griefBgSpec, type CardBgId } from '@mong/core';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// 훅을 렌더러 없이 돌린다: useState = 초깃값, useEffect = 바로 실행
vi.mock('react', () => ({ useState: <T,>(v: T) => [v, () => undefined], useEffect: (f: () => void) => void f() }));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));
vi.mock('@shopify/react-native-skia', () => ({ Skia: {} }));

let BR: typeof import('../src/render/dreamCard/cardBgRasters');
const order: CardBgId[] = [];
beforeEach(async () => {
  BR = await import('../src/render/dreamCard/cardBgRasters');
  order.length = 0;
  BR.setCardBgLoader(async (id) => {
    order.push(id);
    return { ink: {} as never, front: null };
  });
});

describe('v3 바탕 불러오기', () => {
  it('바탕 없는 카드(v2·평소 mong 없음·공유)는 불러오기 0·구독 0, 값 0', async () => {
    expect(BR.cardBgWant(undefined)).toBeNull();
    expect(BR.cardBgWant(cardMongSpec('dream', { grief: false }))).toBeNull();
    expect(BR.cardBgWant(cardMongSpec('share', { grief: true, wash: 0, bg: griefBgSpec(0) }))).toBeNull();
    expect(BR.useCardBgRasters(null)).toBe(0);
    await Promise.resolve();
    expect(BR.cardBgLoadCalls()).toBe(0);
    expect(order).toEqual([]);
  });
  it('v3 바탕 카드는 그날 바탕을 먼저 불러온다(애도 날 = 애도 바탕부터)', async () => {
    const want = BR.cardBgWant(cardMongSpec('dream', { grief: true, wash: 1, bg: griefBgSpec(1) }));
    expect(want).toBe('grief');
    BR.useCardBgRasters(want);
    await BR.loadCardBgRasters();
    expect(BR.cardBgLoadCalls()).toBeGreaterThanOrEqual(1);
    expect(order[0]).toBe('grief');
    expect(BR.cardBgWant(cardMongSpec('dream', { grief: false, bg: dreamBgSpec('path', 3) }))).toBe('path');
  });
  it('DreamCard·DreamCardThumb은 cardBgWant(mong)로만 훅을 부른다(정적 검사)', () => {
    for (const f of ['DreamCard.tsx', 'DreamCardThumb.tsx']) {
      const src = readFileSync(path.join(__dirname, '../src/render/dreamCard', f), 'utf8');
      const calls = src.match(/useCardBgRasters\([^)]*\)\)?/g) ?? [];
      expect(calls, f).toEqual(['useCardBgRasters(cardBgWant(mong))']);
    }
  });
});
