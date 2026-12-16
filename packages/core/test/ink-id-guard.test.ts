// 모르는 먹 id(옛 앱·잘못된 호출)를 골라도 상태를 바꾸지 않는다 — 바꾸면 세이브 검증(pillars 340행)이 세이브를 거부해
// 다음 실행에 세이브를 잃는다(V18 관문 시험 관찰, 12-16 밤).
import { describe, expect, it } from 'vitest';
import { sim } from '../src/index';
import { KST, kst, play } from './sim-helpers';

describe('chooseInk — 모르는 먹 id는 무시', () => {
  it('첫날: 모르는 id는 몸의 먹을 정하지 않고, 세이브 왕복이 통과한다', () => {
    const s0 = sim.createInitial(kst(11, 20, 19), KST, 3);
    const r = play(s0, [{ type: 'chooseInk', at: kst(11, 20, 19, 5), ink: 'gold' as unknown as sim.InkId }]).state;
    expect(r.ink).toEqual(s0.ink);
    expect(sim.parseState(sim.serializeState(r, kst(11, 20, 19, 6))).ink).toEqual(s0.ink);
  });
  it('첫 밤 뒤: 모르는 id는 바꾸기 기록에 쌓이지 않는다', () => {
    const s0 = sim.createInitial(kst(11, 20, 19), KST, 3);
    const slept = play(s0, [{ type: 'putToSleep', at: kst(11, 20, 23) }]).state;
    const r = play(slept, [
      { type: 'appForeground', at: kst(11, 21, 9), tzOffsetMin: KST },
      { type: 'chooseInk', at: kst(11, 21, 9, 1), ink: '' as unknown as sim.InkId },
    ]).state;
    expect(r.ink).toEqual(slept.ink);
    expect(sim.parseState(sim.serializeState(r, kst(11, 21, 10))).ink).toEqual(slept.ink);
  });
});
