// I-265 돌아온 날은 가벼운 하루: 72h 이상 비운 뒤 첫 열림에는 밀린 것도 권함도 0.
// 판정은 순수 함수(returnDay.ts) — 앱이 greeted 효과 하나로 '돌아온 날'을 알고, 그날의 권함·합친 밤 줄·이름 묻기를 거둔다.
import { describe, expect, it } from 'vitest';
import { v3 } from '../src/index';
import { H, KST, handStroke, kst } from './sim-helpers';

type E = v3.V3Event;
const FIRST_TAP = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (t: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(t, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });

function play(events: E[]) {
  let state = fresh();
  const out: v3.V3Effect[][] = [];
  for (const e of events) {
    const r = v3.reduceV3(state, e);
    state = r.state;
    out.push(r.effects);
  }
  return { state, out };
}
const base = kst(11, 25, 20);
const lead: E[] = [
  { type: 'grind', at: base, durationMs: 9000 },
  { type: 'write', at: base + 60_000, word: word('비'), chars: 1, raw: handStroke(1) },
  { type: 'appBackground', at: base + 120_000 },
];
const back = (hours: number): E => ({ type: 'appForeground', at: base + hours * H, tzOffsetMin: KST });

describe('I-265 돌아온 날 판정', () => {
  it('경계: 72h 미만은 평소, 72h 이상이면 돌아온 날', () => {
    expect(v3.isLightReturn(72 * H - 1)).toBe(false);
    expect(v3.isLightReturn(72 * H)).toBe(true);
    expect(v3.isLightReturn(0)).toBe(false);
    expect(v3.isLightReturn(Number.NaN)).toBe(false);
  });

  it('5일 만에 연 열림의 효과에서 돌아온 날이 되고, 정 신호(글)는 0', () => {
    const r = play([...lead, back(5 * 24)]);
    const last = r.out[r.out.length - 1]!;
    expect(v3.lightReturnOf(last)).toBe(true);
    expect(last.filter((e) => e.type === 'jeongSignal')).toEqual([]);
  });

  it('보통 날(12h·30h·48h 뒤)은 돌아온 날이 아니다', () => {
    for (const h of [12, 30, 48]) {
      const r = play([...lead, back(h)]);
      expect(v3.lightReturnOf(r.out[r.out.length - 1]!)).toBe(false);
    }
  });

  it('돌아온 날 표시는 정·꿈·먹 양을 바꾸지 않는다(판정은 읽기만)', () => {
    const r = play([...lead, back(5 * 24)]);
    const last = r.out[r.out.length - 1]!;
    const before = JSON.stringify(r.state);
    const frozen = Object.freeze([...last]);
    v3.lightReturnOf(frozen);
    expect(JSON.stringify(r.state)).toBe(before);
    expect(v3.jeongOf(r.state)).toBe(v3.jeongOf(play([...lead, back(5 * 24)]).state));
  });
});

describe('I-265 돌아온 날 상태기계', () => {
  const ret = [{ type: 'greeted', tier: 'long', lean: 'mid', stage: 0, recognize: false, waiting: false }] as unknown as v3.V3Effect[];
  const normal = [{ type: 'greeted', tier: 'joy', lean: 'mid', stage: 0, recognize: false, waiting: false }] as unknown as v3.V3Effect[];

  it('돌아온 열림에서 켜지고, 그 열림 동안 유지된다', () => {
    let on = v3.returnDayStep(false, ret, null);
    expect(on).toBe(true);
    on = v3.returnDayStep(on, [], { type: 'tap' });
    expect(on).toBe(true);
  });

  it('앱이 뒤로 가면 꺼진다 — 그다음 열림부터는 평소 규칙', () => {
    expect(v3.returnDayStep(true, [], { type: 'appBackground' })).toBe(false);
  });

  it('다음 열림이 보통 반김이면 꺼진 채 유지', () => {
    expect(v3.returnDayStep(true, normal, null)).toBe(false);
    expect(v3.returnDayStep(false, normal, null)).toBe(false);
  });
});
