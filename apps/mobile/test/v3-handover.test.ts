// 12-02 팀 결정 1: 밤 쓰기 '붓으로 한 획' 폐기 → 버튼 '몽망이에게 건네기' 한 번. 획 자국 0·획 점열 저장 0, 세이브 모양 그대로.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { setFeature } from '../src/features';
import { __configureForTest, boot, dispatch, getSnapshot, getV3, install } from '../src/game/store';
import { A11Y_GRIND_MS, handoverEvent } from '../src/game/v3Flow';
import { messages } from '../src/i18n';

const KST_NOON = Date.UTC(2026, 10, 25, 3, 0);
function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}
let t = KST_NOON;
let kv = memKV();
beforeEach(() => {
  t = KST_NOON;
  kv = memKV();
  setFeature('conceptV3', true);
  __configureForTest({ kv, now: () => t });
});
afterEach(() => setFeature('conceptV3', null));

describe('건네기 이벤트', () => {
  const pick = { interpretation: v3.interpretWord('행복해', 'ko'), chars: 3 };
  it('획 필드는 비어 있고 말결·글자 수만 싣는다(jeong은 켜졌을 때만)', () => {
    const e = handoverEvent(pick, { birthShape: false, jeong: false });
    expect(e.raw).toEqual([]);
    expect(e.chars).toBe(3);
    expect(e.word).toEqual({ ...v3.storedWordOf(pick.interpretation), lexVer: v3.LEX_VER, source: 'keyboard' });
    expect('jeong' in e).toBe(false);
    expect(handoverEvent(pick, { birthShape: true, jeong: true }).jeong).toBe(true);
  });
  it('store로 보내면 한 마디가 붙고, 세이브에 획 점열이 없다', () => {
    boot();
    install({ x: 0, y: 0 });
    t += 1000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 1000;
    const eff = dispatch(handoverEvent(pick, { birthShape: false, jeong: false }));
    expect(eff.some((e) => e.type === 'wordAccepted')).toBe(true);
    expect(getV3()!.v3.words).toHaveLength(1);
    expect(getSnapshot().state!.strokes[0]!.raw).toEqual([]);
  });
});

describe('화면: 긋기 단계 없음', () => {
  const app = readFileSync(path.join(__dirname, '../src/game/GameApp.tsx'), 'utf8');
  it('한 마디를 고른 뒤 긋기 화면으로 가지 않고 바로 건넨다', () => {
    expect(app).not.toContain("t('v3.word.strokePrompt')");
    expect(app).toMatch(/onPick=\{\(p\) => \{[\s\S]*?dispatch\(handoverEvent\(p,/);
  });
  it('v3에서는 획 붙는 소리를 내지 않는다(건네기 = 화면에 획 0, 리뷰 L1)', () => {
    const v3Branch = app.slice(app.indexOf("case 'strokeAccepted':"), app.indexOf("case 'strokeRejected':"));
    const inV3 = v3Branch.slice(v3Branch.indexOf('if (isV3Mode())'), v3Branch.indexOf('break;'));
    expect(inV3).not.toContain("sound.play('strokeAttach')");
  });
  it('문구: 버튼 = 몽망이에게 건네기, 안내 교체, strokePrompt 삭제(ko·en)', () => {
    const ko = messages('ko') as Record<string, string>;
    const en = messages('en') as Record<string, string>;
    expect(ko['v3.word.next']).toBe('몽망이에게 건네기');
    expect(ko['v3.word.hint']).toBe('낱말 하나를 적어 몽망이에게 건네요');
    for (const m of [ko, en]) expect(m['v3.word.strokePrompt']).toBeUndefined();
    expect(en['v3.word.next']).not.toMatch(/stroke/i);
    expect(en['v3.word.hint']).not.toMatch(/stroke/i);
  });
});
