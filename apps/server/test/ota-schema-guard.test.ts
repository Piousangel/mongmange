// 12-02 preflag 리뷰 M1: 세이브 판(v3 포함)을 올린 번들은 서버가 그 판을 알 때만 게시한다(서버 먼저).
import { v3 } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { schemaGap } from '../src/ota/schema-guard';
import { SAVE_SCHEMA, SAVE_V3, SIM_SCHEMA } from '../src/version';

const bundle = { saveSchema: SAVE_SCHEMA, simSchema: SIM_SCHEMA, saveV3: SAVE_V3 };
describe('OTA 형식 판 가드', () => {
  it('서버가 받는 v3 판 = core V3_VERSION', () => expect(SAVE_V3).toBe(v3.V3_VERSION));
  it('같은 판 서버면 게시', () => expect(schemaGap({ ...bundle }, bundle)).toBeNull());
  it('v3 판이 낮은 서버(판 3)·saveV3가 없는 옛 서버면 멈춤', () => {
    expect(schemaGap({ ...bundle, saveV3: SAVE_V3 - 1 }, bundle)).toMatch(/서버를 먼저 배포/);
    expect(schemaGap({ saveSchema: SAVE_SCHEMA, simSchema: SIM_SCHEMA }, bundle)).toMatch(/v3 0/);
  });
  it('봉투·sim 판 규칙은 그대로', () => {
    expect(schemaGap({ ...bundle, simSchema: SIM_SCHEMA - 1 }, bundle)).toMatch(/서버를 먼저/);
    expect(schemaGap({}, bundle)).toMatch(/없다/);
  });
});
