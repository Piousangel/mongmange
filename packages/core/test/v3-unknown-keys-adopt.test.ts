// 앞으로 호환: 새 앱이 쓴 세이브의 모르는 v3 최상위 칸은 기기 전용이라 서버에 올라가지 않는다(uploadV3 허용 목록).
// 그래서 같은 몽망이의 서버 본을 고르면(adoptV3 → stackV3) 그 칸이 사라졌다(R5 Q9 결함 후보, 12-17).
// 규칙: 같은 몽망이일 때만, 받는 쪽에 없는 모르는 칸을 이어 받는다. 아는 칸은 이 규칙과 무관하다. 다른 몽망이에게는 옮기지 않는다.
import { describe, expect, it } from 'vitest';
import { sim, v3 } from '../src/index';
import { KST, kst } from './sim-helpers';

const tap = (e: number): sim.BirthInput => ({ x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: e });
const mk = (e: number) => v3.createV3(kst(11, 25, 9), KST, 7, { birth: tap(e) });
const withKeys = (s: v3.V3State, extra: Record<string, unknown>): v3.V3State => ({ ...s, v3: { ...s.v3, ...extra } as v3.V3Block });
const raw = (s: v3.V3State) => s.v3 as unknown as Record<string, unknown>;

describe('stackV3·adoptV3 — 모르는 최상위 칸', () => {
  it('같은 몽망이: 기기 본의 모르는 칸이 서버 본을 골라도 남는다', () => {
    const device = withKeys(mk(0x1234), { future: { a: 1 } });
    const server = mk(0x1234);
    expect(raw(v3.adoptV3(server, device)).future).toEqual({ a: 1 });
  });
  it('받는 쪽에 같은 이름 칸이 있으면 받는 쪽 값 그대로', () => {
    const device = withKeys(mk(0x1234), { future: { a: 1 } });
    const server = withKeys(mk(0x1234), { future: { a: 2 } });
    expect(raw(v3.adoptV3(server, device)).future).toEqual({ a: 2 });
  });
  it('다른 몽망이에게는 옮기지 않는다', () => {
    const device = withKeys(mk(0x1234), { future: { a: 1 } });
    const other = mk(0x9999);
    expect(raw(v3.adoptV3(other, device)).future).toBeUndefined();
  });
  it('아는 칸(version·업로드 칸·기기 전용 칸)은 이 규칙으로 옮기지 않는다 — 모르는 칸이 없으면 결과가 전과 같다', () => {
    const device = mk(0x1234);
    const server = mk(0x1234);
    expect(v3.adoptV3(server, device)).toEqual(v3.stackV3(server, device));
    expect(Object.keys(raw(v3.adoptV3(server, device))).sort()).toEqual(Object.keys(raw(server)).sort());
  });
  it('이어 받은 칸은 업로드에 들어가지 않는다', () => {
    const device = withKeys(mk(0x1234), { future: { a: 1 } });
    const out = v3.adoptV3(mk(0x1234), device);
    expect(JSON.stringify(v3.uploadV3(out))).not.toContain('future');
  });
});
