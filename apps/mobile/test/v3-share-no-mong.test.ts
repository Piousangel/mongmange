// G4 동작 시험(리뷰 L2): 공유 이미지(renderDreamCardImage)는 애도 차림(카드 몽망이 값)을 받지 않는다.
// 호출하는 쪽이 옵션·입력에 mong을 실어 보내도 makeDreamArt에 넘어가는 옵션에는 mong 키가 없다 — 그림 단계 직전에서 멈춰 본다.
import { describe, expect, it, vi } from 'vitest';
import { cardMongSpec, type sim } from '@mong/core';

const seen: object[] = [];
const STOP = new Error('stop-before-draw');
vi.mock('@shopify/react-native-skia', () => ({ Skia: {}, PaintStyle: {}, TextAlign: {}, drawAsImage: vi.fn() }));
vi.mock('react-native', () => ({ Image: { resolveAssetSource: () => null } }));
vi.mock('../src/ui/type', () => ({ FONT_FILES: {} }));
vi.mock('../src/share/layout', () => ({ footerSpot: vi.fn(), ireScrollLayout: vi.fn() }));
vi.mock('../src/render/dreamCard/motifRasters', () => ({ ensureMotifRasters: async () => true }));
vi.mock('../src/render/dreamCard/DreamCard', () => ({
  CARD_FONT: 'a',
  CARD_FONT_EN: 'b',
  CARD_FONT_EN_ITALIC: 'c',
  CARD_TEXT_W: 0.8,
  DreamCardArt: () => null,
  cardFontFor: () => 'a',
  cardTextBoxes: () => [],
  defaultLabels: () => ({}),
  makeDreamArt: (_input: unknown, _aspect: unknown, _w: unknown, _aa: unknown, opts: object) => {
    seen.push(opts ?? {});
    throw STOP;
  },
}));

const card: sim.DreamCard = { night: 3, motifId: 'center.rain', composition: 0, inkTone: 0.5, flow: 0, flowSeed: 1, strokeRef: null, nightsMerged: 1 };

describe('공유 이미지는 애도 차림을 받지 않는다(G4)', () => {
  it('옵션·입력에 mong을 실어도 makeDreamArt 옵션에 mong 키가 없다', async () => {
    const { renderDreamCardImage } = await import('../src/render/dreamCard/renderImage');
    const grief = cardMongSpec('dream', { grief: true });
    const input = { card, strokes: [], mong: grief } as unknown as Parameters<typeof renderDreamCardImage>[0];
    const opts = { aspect: '4:5', width: 200, mong: grief } as unknown as Parameters<typeof renderDreamCardImage>[1];
    await expect(renderDreamCardImage(input, opts)).rejects.toBe(STOP);
    expect(seen).toHaveLength(1);
    expect(Object.keys(seen[0]!)).not.toContain('mong');
  });
});
