// 롤백 게이트(QA-1 12-02 리뷰 R1): 건네기 획(점열 0개)이 든 v3 세이브를 건네기 전 빌드(V3_VERSION 3 — main 617e382·6ce7dcc 포함)가
// 읽으면 그 빌드의 novel 계산이 heading([])에서 죽는다. 사람 규칙('롤백하지 않는다') 대신 판으로 막는다:
// 이 판부터 쓰는 v3 세이브·업로드 본문은 판 4 → 옛 빌드는 '새 판'(future)으로 보고 읽지도 덮어쓰지도 않는다(죽지 않음, 업데이트 필요 화면).
// 새 빌드는 판 3(옛 빌드가 쓴 세이브·서버 본)을 그대로 읽고 다음 저장에서 판 4로 올린다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import { KST, kst } from './sim-helpers';

type S = v3.V3State;
/** 건네기를 모르는 빌드들의 v3 판(main 617e382·6ce7dcc의 V3_VERSION) */
const PRE_HANDOVER_V3 = 3;

const FIRST_TAP = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
function handedOver(): S {
  const at = kst(11, 25, 10);
  const g = v3.reduceV3(fresh(), { type: 'grind', at, durationMs: 9000 }).state;
  return v3.reduceV3(g, { type: 'write', at: at + 1000, word: word('행복해'), chars: v3.wordChars('행복해'), raw: [] }).state;
}
const memKV = (init: Record<string, string> = {}) => {
  const data: Record<string, string> = { ...init };
  return { data, getString: (k: string) => data[k], set: (k: string, v: string) => void (data[k] = v), remove: (k: string) => void delete data[k] };
};
/** 옛 빌드의 '새 판' 판정(state.isFutureV3·cloud.checkUploadBodyV3와 같은 식, 판만 PRE_HANDOVER_V3) */
const oldBuildSeesFuture = (json: string) => (JSON.parse(json) as { v3: { version: number } }).v3.version > PRE_HANDOVER_V3;
const SAVED = kst(11, 25, 11);

describe('롤백 게이트 — v3 판 올림', () => {
  const s = handedOver();
  it('건네기 획이 든 세이브는 옛 빌드 판보다 크다(기기 세이브·업로드 본문 둘 다)', () => {
    expect(s.sim.strokes.some((x) => x.raw.length === 0)).toBe(true);
    expect(v3.V3_VERSION).toBeGreaterThan(PRE_HANDOVER_V3);
    expect(oldBuildSeesFuture(v3.serializeV3(s, SAVED))).toBe(true);
    expect(oldBuildSeesFuture(v3.uploadBodyV3(s, SAVED))).toBe(true);
  });

  it('옛 빌드 쪽 경로(판이 앱보다 큰 세이브): 죽지 않고 읽지도 덮어쓰지도 않는다 — 같은 코드를 판 +1로 흉내', () => {
    // 옛 빌드의 readSaveV3·writeSaveV3·checkUploadBodyV3·parseUploadV3는 지금과 같은 코드다(판 상수만 3).
    // 그 빌드가 판 4 본문을 만나는 상황 = 지금 빌드가 판 V3_VERSION + 1 본문을 만나는 상황
    const bump = (json: string) => {
      const o = JSON.parse(json) as { v3: { version: number } };
      o.v3.version = v3.V3_VERSION + 1;
      return JSON.stringify(o);
    };
    const dev = bump(v3.serializeV3(s, SAVED));
    const kv = memKV({ [v3.V3_KEYS.main]: dev });
    const r = v3.readSaveV3(kv);
    expect(r.futureVersion).toBe(true);
    expect(r.state).toBeNull();
    expect(v3.writeSaveV3(kv, fresh(), SAVED + 1).ok).toBe(false);
    expect(kv.data[v3.V3_KEYS.main]).toBe(dev);
    expect(kv.data[v3.V3_KEYS.corrupt]).toBeUndefined();
    const up = bump(v3.uploadBodyV3(s, SAVED));
    expect(v3.checkUploadBodyV3(up)).toEqual({ kind: 'future' });
    expect(v3.saveFormOf(up)).toBe('future');
    expect(() => v3.parseUploadV3(up)).toThrow(v3.FutureV3Error);
    expect(() => v3.readAnyV3(dev)).toThrow();
    expect(v3.isFutureV3Error((() => { try { v3.readAnyV3(dev); } catch (e) { return e; } })())).toBe(true);
  });

  it('새 빌드는 판 3 세이브(옛 빌드가 쓴 기기 세이브)를 읽고, 다시 쓰면 판 4', () => {
    const old = JSON.parse(v3.serializeV3(s, SAVED)) as { v3: { version: number } };
    old.v3.version = PRE_HANDOVER_V3;
    const back = v3.parseV3(JSON.stringify(old));
    expect(back.v3.version).toBe(v3.V3_VERSION);
    expect(back.v3.words).toEqual(s.v3.words);
    expect((JSON.parse(v3.serializeV3(back, SAVED)) as { v3: { version: number } }).v3.version).toBe(v3.V3_VERSION);
    const kv = memKV({ [v3.V3_KEYS.main]: JSON.stringify(old) });
    expect(v3.readSaveV3(kv).state?.v3.version).toBe(v3.V3_VERSION);
  });

  it('판 3 업로드 본문(옛 빌드가 서버에 올린 본)도 검사 통과·되찾기 가능, 판 2·5 이상은 아니다', () => {
    const o = JSON.parse(v3.uploadBodyV3(s, SAVED)) as { v3: { version: number } };
    expect(o.v3.version).toBe(v3.V3_VERSION);
    o.v3.version = PRE_HANDOVER_V3;
    const old = JSON.stringify(o);
    expect(v3.checkUploadBodyV3(old)).toEqual({ kind: 'ok' });
    expect(v3.saveFormOf(old)).toBe('v3');
    const r = v3.parseUploadV3(old);
    expect(r.v3.version).toBe(v3.V3_VERSION);
    expect(r.v3.words.map((w) => w.sense)).toEqual(s.v3.words.map((w) => w.sense));
    o.v3.version = v3.V3_MIN_READ_VERSION - 1;
    expect(v3.checkUploadBodyV3(JSON.stringify(o))).toEqual({ kind: 'invalid', reason: 'v3_version' });
    o.v3.version = v3.V3_VERSION + 1;
    expect(v3.checkUploadBodyV3(JSON.stringify(o))).toEqual({ kind: 'future' });
  });

  it('읽기 하한은 옛 빌드 판(3) — 그보다 옛 판은 없었다', () => {
    expect(v3.V3_MIN_READ_VERSION).toBe(PRE_HANDOVER_V3);
  });
});
