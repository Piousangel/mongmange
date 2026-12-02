// v2 운영 밤 몸 골든(리뷰 M2): volume 꺼짐 = 옛 렌더와 픽셀 동일. 해시는 main(a87b864) Mongmangi로 같은 사례를 그려 뽑았다.
// '밤 테 알파'·몸 빛·그림자 상한처럼 꺼짐 경로를 건드리는 회귀를 잡는다. 렌더를 일부러 바꾸면 이유를 적고 갱신한다
import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('react-native-reanimated', async () => (await import('./mocks')).reanimatedMock());
vi.mock('@shopify/react-native-skia', async () => (await import('./mocks')).skiaMock());
vi.mock('react-native', async () => (await import('./mocks')).reactNativeMock());

let R: typeof import('./render');
let core: typeof import('@mong/core');
beforeAll(async () => {
  R = await import('./render');
  core = await import('@mong/core');
}, 120000);

const GOLDEN: Record<string, string> = {
  'night1-light0': '87cb5992',
  'night1-light1': 'cb9c0681',
  'night1-light1-strokes': 'e058091f',
};

describe('v2 밤 몸 골든(volume 꺼짐)', () => {
  it('밤 1 × 몸 빛 0·1 × 획 0·2 — main과 픽셀 동일', async () => {
    const got: Record<string, string> = {};
    got['night1-light0'] = R.hashRgba((await R.shootMong({ wpx: 96, dpr: 2, records: [], night: 1, light: 0 })).rgba);
    got['night1-light1'] = R.hashRgba((await R.shootMong({ wpx: 96, dpr: 2, records: [], night: 1, light: 1 })).rgba);
    got['night1-light1-strokes'] = R.hashRgba((await R.shootMong({ wpx: 96, dpr: 2, records: core.day7Records(2), night: 1, light: 1 })).rgba);
    if (process.env.PRINT_GOLDEN) console.log('GOLDEN', JSON.stringify(got));
    expect(got).toEqual(GOLDEN);
  }, 120000);
});
