// 12-02 팀 결정 1: 밤 쓰기 '붓으로 한 획' 단계 폐기 → '몽망이에게 건네기' 한 번.
// write 이벤트의 획 필드는 비워(raw: []) 받는다. 화면에 획 자국 0·획 점열 저장 0, 세이브·업로드 모양은 그대로(말 ↔ 붙은 획 1:1).
import { describe, expect, it } from 'vitest';
import { strokeRibbon, v3 } from '../src/index';
import { KST, handStroke, kst } from './sim-helpers';

type S = v3.V3State;

const FIRST_TAP = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const fresh = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });

function ground(s: S, at: number): S {
  return v3.reduceV3(s, { type: 'grind', at, durationMs: 9000 }).state;
}

function handover(s: S, at: number, text = '행복해') {
  return v3.reduceV3(s, { type: 'write', at, word: word(text), chars: v3.wordChars(text), raw: [] });
}

describe('건네기(raw 빈 write)', () => {
  const at = kst(11, 25, 10);
  const r = handover(ground(fresh(), at), at + 1000);

  it('한 마디를 받는다 — 획 점열은 0개로 남는다', () => {
    expect(r.effects.some((e) => e.type === 'wordAccepted')).toBe(true);
    expect(r.effects.some((e) => e.type === 'writeRejected')).toBe(false);
    expect(r.state.v3.words).toHaveLength(1);
    expect(r.state.sim.strokes).toHaveLength(1);
    expect(r.state.sim.strokes[0]!.raw).toEqual([]);
    expect(r.state.v3.words[0]!.strokeId).toBe(r.state.sim.strokes[0]!.id);
  });

  it('하루 한 번 — 같은 깸에 다시 건네면 used', () => {
    expect(v3.writeBlock(r.state)).toBe('used');
    const again = handover(r.state, at + 5000, '비');
    expect(again.effects).toContainEqual({ type: 'writeRejected', reason: 'used' });
    expect(again.state.v3.words).toHaveLength(1);
  });

  it('획 자국 0: 그 획의 리본은 비어 있다', () => {
    const rb = strokeRibbon(r.state.sim.strokes[0]!, 1);
    expect(rb.positions).toHaveLength(0);
  });

  it('세이브·업로드 모양 그대로(되읽기·업로드 검사 통과)', () => {
    const json = v3.serializeV3(r.state, at + 2000);
    const back = v3.parseV3(json);
    expect(back.v3.words).toEqual(r.state.v3.words);
    expect(back.sim.strokes[0]!.raw).toEqual([]);
    expect(v3.checkUploadBodyV3(v3.uploadBodyV3(r.state, at + 2000))).toEqual({ kind: 'ok' });
    expect(Object.keys(v3.uploadWords(r.state)[0]!).sort()).toEqual(['attachStroke', 'sense']);
  });

  it('결정성: 같은 이벤트 열 = 같은 세이브', () => {
    const r2 = handover(ground(fresh(), at), at + 1000);
    expect(v3.serializeV3(r2.state, at)).toBe(v3.serializeV3(r.state, at));
  });

  it('손 획이 있는 옛 세이브 위에도 건넬 수 있다(다음 날)', () => {
    const d1 = v3.reduceV3(ground(fresh(), at), { type: 'write', at: at + 1000, word: word('비'), chars: 1, raw: handStroke(1) }).state;
    expect(d1.sim.strokes[0]!.raw.length).toBeGreaterThan(1);
    expect(v3.writeBlock(d1)).toBe('used');
  });
});
