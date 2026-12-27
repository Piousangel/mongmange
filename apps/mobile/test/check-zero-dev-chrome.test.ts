// Zero-Developer-Chrome CI 스캐너(scripts/check-zero-dev-chrome.mjs) 정탐·오탐 단위 테스트.
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ZERO_DEV_CHROME_RULES, scanDirectory, scanSource } from '../../../scripts/check-zero-dev-chrome.mjs';

const MOBILE_SRC = path.resolve(__dirname, '../src');

describe('check-zero-dev-chrome CI 스캐너', () => {
  it('9종 금지 규칙을 모두 정의하고 미인용 JSX >DEV< 포함 정탐한다', () => {
    expect(ZERO_DEV_CHROME_RULES).toHaveLength(9);

    const badSamples: [string, string][] = [
      ['DEV_WAVE', '<Text>Wave 6 프리뷰</Text>'],
      ['DEV_AAA', '<Text>AAA 10.83:1 대비</Text>'],
      ['DEV_SDK', '<Text>결제 SDK 0줄</Text>'],
      ['DEV_STORE', '<Button label="supporterStore 켜기" />'],
      ['DEV_STACK', '<Text>ParentStack 진입</Text>'],
      ['ELDER_NO_PAY', '<Text>광고·결제창 0%</Text>'],
      ['DEV_BADGE', '<Text>DEV</Text>'],
      ['ENV_MISSING', '<Text>[설정 필요]</Text>'],
      ['DEV_META', '<Text>← App</Text>'],
    ];

    for (const [expectedId, code] of badSamples) {
      const hits = scanSource('FakeScreen.tsx', code);
      expect(hits.some((h) => h.id === expectedId), `${expectedId}: ${code}`).toBe(true);
    }
  });

  it('주석·import·타입 선언에는 오탐 0건이다', () => {
    const cleanCode = `
      // Wave 6 supporterStore AAA DEV
      import type { SupporterPlan } from '../monetization';
      /* SDK 0줄 ParentStack */
      export function SafeScreen() {
        return <Text>오늘도 한지 위에 잔잔한 먹빛이 번졌어요.</Text>;
      }
    `;
    expect(scanSource('SafeScreen.tsx', cleanCode)).toEqual([]);
  });

  it('실제 apps/mobile/src 전체에서 Zero-Developer-Chrome 위반 0건(오탐 0건)이다', () => {
    expect(scanDirectory(MOBILE_SRC)).toEqual([]);
  });
});
