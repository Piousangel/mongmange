// V15: 집계 핑 차원에 말결 id(sense)·글자가 없다. 차원 칸은 nt·wg·moon 셋뿐이고 모르는 키는 통째로 거부된다.
import { describe, expect, it } from 'vitest';
import { METRIC_CELL_KEYS, METRIC_EVENTS, pingDimsSchema, pingSchema } from '../src/index';

const okPing = {
  cohortDay: '2026-12-01',
  dayN: 3,
  platform: 'ios' as const,
  appVer: '1.0',
  lang: 'ko' as const,
  dims: { nt: 'A' as const, wg: '-' as const, moon: '0' as const },
  events: [{ e: 'first_word' as const, dayN: 3 }],
};

describe('핑에 결 id 0', () => {
  it('차원 칸은 nt·wg·moon 셋뿐이다', () => {
    expect(Object.keys(pingDimsSchema.shape).sort()).toEqual(['moon', 'nt', 'wg']);
  });
  it('집계 칸·이벤트 이름에 말결·글자·낱말·사물 칸이 없다', () => {
    const bad = /sense|word|text|raw|stroke|motif|object|heart|grain|mood/i;
    for (const k of METRIC_CELL_KEYS) expect(k, k).not.toMatch(bad);
    // 이벤트 이름은 first_word(말을 건넸다는 사실뿐)만 'word'를 품는다 — 내용은 싣지 않는다
    expect(METRIC_EVENTS.filter((e) => bad.test(e))).toEqual(['first_word']);
  });
  it('차원·핑·이벤트에 sense 계열 키를 얹으면 통째로 거부된다', () => {
    for (const extra of [{ sense: 'warm.in.still' }, { senseId: 'joy' }, { word: 'x' }, { heart: 'a' }]) {
      expect(pingSchema.safeParse({ ...okPing, dims: { ...okPing.dims, ...extra } }).success, JSON.stringify(extra)).toBe(false);
      expect(pingSchema.safeParse({ ...okPing, ...extra }).success, JSON.stringify(extra)).toBe(false);
      expect(pingSchema.safeParse({ ...okPing, events: [{ e: 'first_word', dayN: 3, ...extra }] }).success, JSON.stringify(extra)).toBe(false);
    }
    expect(pingSchema.safeParse(okPing).success).toBe(true);
  });
  it('차원 값은 닫힌 열거라 말결 id 문자열이 들어갈 수 없다', () => {
    expect(pingDimsSchema.safeParse({ nt: 'warm.in.still', wg: '-', moon: '0' }).success).toBe(false);
    expect(pingDimsSchema.safeParse({ nt: 'A', wg: 'spiky.out.angry', moon: '0' }).success).toBe(false);
  });
});
