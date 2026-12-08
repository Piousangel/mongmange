// C4 보완(PM): 이레 7장이 모두 빠져도 두루마리는 카드 줄 없이 만들어 보낸다 — 애도 중인 유저에게 '실패'를 보이지 않는다.
import { beforeEach, describe, expect, it, vi } from 'vitest';
(globalThis as unknown as { __DEV__: boolean }).__DEV__ = false;
import type { sim } from '@mong/core';

const { render, sharePng } = vi.hoisted(() => ({ render: vi.fn(async () => ({ base64: 'x' })), sharePng: vi.fn(async () => 'shared') }));
vi.mock('../src/render/dreamCard/renderImage', () => ({ renderDreamCardImage: vi.fn(), renderIreScrollImage: render }));
vi.mock('../src/render/dreamCard/DreamCardThumb', () => ({ strokesForCard: () => [] }));
vi.mock('../src/render/clock', () => ({ PARAMS: { shareFail: false } }));
vi.mock('../src/share/native', () => ({ SHARE_DIR: 'd', shareFile: vi.fn(), sharePng, shareSupported: () => true }));

import { shareIreScroll } from '../src/share/shareCard';

const card = (night: number): sim.DreamCard => ({ night, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: night, strokeRef: `s${night}`, nightsMerged: 1 });
const st = { strokes: [], cards: Array.from({ length: 7 }, (_, i) => card(i + 1)) } as never as sim.State;

beforeEach(() => {
  render.mockClear();
  sharePng.mockClear();
});

describe('두루마리: 남은 카드 0', () => {
  it('전부 빠져도 실패가 아니라 카드 없는 두루마리를 그려 보낸다', async () => {
    const r = await shareIreScroll(st, undefined, new Set([1, 2, 3, 4, 5, 6, 7]));
    expect(r).toBe('shared');
    expect(render).toHaveBeenCalledTimes(1);
    expect((render.mock.calls[0] as unknown as [{ cards: unknown[] }])[0].cards).toHaveLength(0);
    expect(sharePng).toHaveBeenCalledTimes(1);
  });
  it('카드가 처음부터 없는 상태는 옛대로 실패', async () => {
    expect(await shareIreScroll({ strokes: [], cards: [] } as never, undefined)).toBe('failed');
  });
});
