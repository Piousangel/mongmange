// 12-02 팀 결정 5: 애도 날에도 보내기 버튼은 같은 자리·같은 모양, 권유·반짝임·강조 모션 0, share_* 핑에 애도 여부를 싣지 않는다.
// 지금 코드에 애도 분기가 없다 — 이 시험이 그 상태를 고정한다(애도 판정이 생겨도 핑·공유 쪽으로 새지 않게).
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { pingSchema } from '@mong/contract';
import { cardMongSpec } from '@mong/core';
import { describe, expect, it } from 'vitest';
import type { PingContext } from '../src/net/ping';

const okPing = {
  cohortDay: '2026-12-22',
  dayN: 3,
  platform: 'android',
  appVer: '1.0',
  lang: 'ko',
  dims: { nt: 'A', wg: '-', moon: '0' },
  events: [{ e: 'share_image', dayN: 3 }],
};
const GRIEF = /grief|mourn|bereave|애도/i;

describe('share_* 핑에 애도 여부 없음', () => {
  it('핑 스키마는 애도 칸을 어디에도 받지 않는다(최상위·차원·이벤트)', () => {
    expect(pingSchema.safeParse(okPing).success).toBe(true);
    for (const bad of [
      { ...okPing, grief: '1' },
      { ...okPing, dims: { ...okPing.dims, grief: '1' } },
      { ...okPing, events: [{ e: 'share_image', dayN: 3, grief: true }] },
    ])
      expect(pingSchema.safeParse(bad).success).toBe(false);
  });
  it('핑 문맥(PingContext) 칸은 정해진 여섯뿐', () => {
    const ctx: Required<PingContext> = { cohortDay: '2026-12-22', dayN: 3, tzOffsetMin: 540, platform: 'ios', appVer: '1.0', lang: 'ko' };
    type Extra = Exclude<keyof PingContext, 'cohortDay' | 'dayN' | 'tzOffsetMin' | 'platform' | 'appVer' | 'lang'>;
    const none: [Extra] extends [never] ? true : false = true;
    expect(none).toBe(true);
    expect(Object.keys(ctx)).toHaveLength(6);
  });
});

describe('공유 쪽 코드에 애도 분기 없음(같은 버튼·같은 미리보기)', () => {
  it('공유·핑 모듈 소스에 애도 식별자가 없다', () => {
    const dir = path.join(__dirname, '../src/share');
    const files = [...readdirSync(dir).map((f) => path.join(dir, f)), path.join(__dirname, '../src/net/ping.ts')];
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(GRIEF);
  });
  it('공유 카드 몽망이 값은 애도 날에도 같다(G4)', () => {
    expect(cardMongSpec('share', { grief: true })).toEqual(cardMongSpec('share', { grief: false }));
  });
});

describe('애도 판정 모듈(core v3/grief)은 순수 판정', () => {
  it('상태 변경·핑·공유·네트워크를 import하지 않는다', () => {
    const src = readFileSync(path.join(__dirname, '../../../packages/core/src/v3/grief.ts'), 'utf8');
    const imports = [...src.matchAll(/from '([^']+)'/g)].map((m) => m[1]);
    expect(imports.length).toBeGreaterThan(0);
    for (const p of imports) expect(['./lexicon', './state', '../sim/types', '../visual/cardMong'], p).toContain(p);
  });
});
