// V18 완료 조건 ②의 실행 쪽: 어떤 사건 열(역행·점프·재우기·이름·먹·밥·저장 왕복·서버 본 합치기)에도 birth(씨앗·인장·타고남 번호)가 그대로다.
// 정적 쪽(코드 어디에도 birth를 쓰는 곳이 없음)은 apps/mobile/test/v18-gate.test.ts.
import { describe, expect, it } from 'vitest';
import { sim, traitsOf, v3 } from '../src/index';
import { H, handStroke, kst } from './sim-helpers';
import { PLAIN_WORDS, birthOf, freshLife, rng, wordOfText, type S } from './v18-helpers';


function randomEvent(r: () => number, t: number): v3.V3Event {
  const pick = Math.floor(r() * 15);
  switch (pick) {
    case 0: return { type: 'grind', at: t, durationMs: Math.floor(r() * 9000) };
    case 1: return { type: 'write', at: t, word: wordOfText(PLAIN_WORDS[Math.floor(r() * 8)]!), chars: 1 + Math.floor(r() * 3), raw: r() < 0.5 ? [] : handStroke(Math.floor(r() * 9)) };
    case 2: return { type: 'putToSleep', at: t };
    case 3: return { type: 'appBackground', at: t };
    case 4: return { type: 'appForeground', at: t, tzOffsetMin: [540, -480, 0, 330][Math.floor(r() * 4)]! };
    case 5: return { type: 'developCard', at: t };
    case 6: return { type: 'tap', at: t, target: r() < 0.7 ? 'body' : 'paper', holdMs: Math.floor(r() * 2000), x: r() - 0.5, y: r() - 0.5 };
    case 7: return { type: 'setName', at: t, text: ['콩이', '', '몽망', '  ', 'a'.repeat(40), '이름'][Math.floor(r() * 6)]! };
    case 8: return { type: 'chooseInk', at: t, ink: sim.INK_IDS[Math.floor(r() * sim.INK_IDS.length)]! };
    case 9: return { type: 'setTimes', at: t, bedtimeLocalMin: Math.floor(r() * 1500) - 30, morningLocalMin: Math.floor(r() * 1500) - 30 };
    case 10: return { type: 'offer', at: t, kind: 'meal', item: 'clear' };
    case 11: return { type: 'offer', at: t, kind: 'treat', item: 'pattern' };
    case 12: return { type: 'mealNudge', at: t, on: r() < 0.5 };
    case 13: return { type: 'call', at: t, melody: r() < 0.5 };
    case 14: return { type: 'jeongCaption', at: t, signal: 'recognize' as never };
    default: return { type: 'tap', at: t, target: 'paper', holdMs: 80, x: 1.2, y: 0.4 };
  }
}

describe('birth.seed는 어떤 사건 열에도 그대로(시드 20 × 사건 120)', () => {
  for (let seed = 1; seed <= 20; seed++) {
    it(`시드 ${seed}`, () => {
      const r = rng(seed * 2654435761);
      let s: S = freshLife(seed);
      const birth0 = s.sim.birth;
      const t0 = traitsOf(birth0.seed, birth0.traitVersion);
      let t = kst(11, 25, 9);
      for (let i = 0; i < 120; i++) {
        // 시간은 대체로 앞으로, 가끔 역행·며칠 점프
        const dice = r();
        t += dice < 0.08 ? -Math.floor(r() * 30) * H : dice < 0.14 ? Math.floor(r() * 120) * H : Math.floor(r() * 6 * H);
        const ev = randomEvent(r, t);
        s = v3.reduceV3(s, ev).state;
        expect(s.sim.birth, `사건 ${i}: ${ev.type}`).toEqual(birth0);
        if (i % 30 === 29) {
          // 저장 왕복·올린 본문 되찾기·서버 본과 합치기도 씨앗을 바꾸지 않는다
          s = v3.parseV3(v3.serializeV3(s, s.sim.clock.lastSimAt));
          expect(s.sim.birth).toEqual(birth0);
          const other = freshLife(seed + 1000);
          expect(v3.stackV3(s, other).sim.birth).toEqual(birth0);
          expect(v3.adoptV3(s, other).sim.birth).toEqual(birth0);
        }
      }
      const t1 = traitsOf(s.sim.birth.seed, s.sim.birth.traitVersion);
      expect(t1).toEqual(t0);
    });
  }

  it('같은 첫 탭 표본 = 같은 씨앗, 표본이 조금만 달라도 씨앗이 다르다(생성은 한 번뿐인 결정적 함수)', () => {
    expect(freshLife(5).sim.birth).toEqual(freshLife(5).sim.birth);
    expect(new Set(Array.from({ length: 50 }, (_, i) => freshLife(i).sim.birth.seed)).size).toBe(50);
    expect(birthOf(1)).not.toEqual(birthOf(2));
  });
});
