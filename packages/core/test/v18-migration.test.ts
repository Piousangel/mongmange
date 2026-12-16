// V18 관문 (e): v2 → v3 이행. 이 제품의 이행 규칙 = v2 세이브는 v3로 이어 쓰지 않고(새 컨셉은 1일차부터) 원문을 한 번 보관만 하며,
// v2 키는 어떤 v3 동작(쓰기·28밤·처음부터 다시)에도 바이트가 그대로여야 한다. v2 표본은 이 시험 안에서 sim으로 만든다(옛 빌드 원문은 save-v2의 v1 픽스처).
import { describe, expect, it } from 'vitest';
import { SAVE_KEYS, clearSave, readSave, sim, v3, writeSave, type KV } from '../src/index';
import { H, KST, handStroke, kst, play } from './sim-helpers';
import { PLAIN_WORDS, birthOf, freshLife, runLife, wordOfText } from './v18-helpers';

const memKV = (init: Record<string, string> = {}): KV & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getString: (k) => data[k], set: (k, v) => void (data[k] = v), remove: (k) => void delete data[k] };
};

/** v2 표본: n일 플레이(손 획·탭·재우기·아침 카드) + 이름·먹 고르기. 시드 번호마다 다른 몽망이 */
function v2Sample(i: number, days: number): sim.State {
  const t0 = kst(11, 20, 19);
  let s = sim.createInitial(t0, KST, i, { birth: birthOf(i, t0) });
  for (let d = 0; d < days; d++) {
    const base = kst(11, 20 + d, 19);
    s = play(s, [
      { type: 'grind', at: base + 60_000, durationMs: 5000 },
      { type: 'stroke', at: base + 120_000, raw: handStroke(d + i + 1) },
      { type: 'tap', at: base + 180_000, target: 'body', holdMs: 800, x: 0.2, y: -0.5, moveSpeed: 0.05 },
      { type: 'appBackground', at: base + 600_000 },
      { type: 'appForeground', at: base + 13 * H, tzOffsetMin: KST },
      { type: 'developCard', at: base + 13 * H + 60_000 },
    ]).state;
  }
  if (days >= 3) s = sim.reduce(s, { type: 'setName', at: kst(11, 20 + days, 8), text: '콩이' }).state;
  return s;
}

const v2Raw = (s: sim.State, at: number): { kv: ReturnType<typeof memKV>; raw: string } => {
  const kv = memKV();
  expect(writeSave(kv, s, at).ok).toBe(true);
  return { kv, raw: kv.data[SAVE_KEYS.main]! };
};

describe('옛 v2 세이브 표본 → v3', () => {
  const SAMPLES: [number, number][] = [[1, 0], [2, 1], [3, 3], [4, 7], [5, 12]]; // [시드, 플레이한 날]

  it('v3 읽기는 v2를 이어 읽지 않고(1일차부터) 원문을 그대로 한 번 보관한다 — 표본 5종', () => {
    for (const [i, days] of SAMPLES) {
      const s = v2Sample(i, days);
      const { kv, raw } = v2Raw(s, kst(11, 20 + days, 9));
      expect(v3.saveFormOf(raw), `표본 ${i}`).toBe('v2');
      const r = v3.readSaveV3(kv);
      expect(r.state, `표본 ${i}`).toBeNull();
      expect(r.hasV2).toBe(true);
      expect(kv.data[v3.V3_KEYS.archiveV2], `표본 ${i}`).toBe(raw);
      expect(kv.data[SAVE_KEYS.main]).toBe(raw);
    }
  });

  it('v2 본문은 v3 읽기 어느 문으로도 들어오지 않는다(parseV3·readAnyV3·parseUploadV3 던짐, 검사는 대상 아님)', () => {
    const { raw } = v2Raw(v2Sample(2, 2), kst(11, 22, 9));
    expect(() => v3.parseV3(raw)).toThrow();
    expect(() => v3.readAnyV3(raw)).toThrow();
    expect(() => v3.parseUploadV3(raw)).toThrow();
    expect(v3.checkUploadBodyV3(raw)).toEqual({ kind: 'ok' });
  });

  it('v3 생애 28밤을 저장·읽기·처음부터 다시까지 해도 v2 본·백업·보관본이 바이트 그대로, v2로 다시 읽으면 처음 상태와 같다', () => {
    for (const [i, days] of SAMPLES) {
      const s2 = v2Sample(i, days);
      const at2 = kst(11, 20 + days, 9);
      const { kv, raw } = v2Raw(s2, at2);
      // 하루 더 살아 백업 칸까지 채운 v2
      const s2b = play(s2, [{ type: 'appForeground', at: at2 + 1000, tzOffsetMin: KST }]).state;
      writeSave(kv, s2b, at2 + 2000, { rotateBackup: true });
      const v2Before = { ...kv.data };
      expect(v3.readSaveV3(kv).hasV2).toBe(true);

      // v3: 1일차부터 28밤, 아침마다 쓰기
      const life = runLife({ start: v3.createV3(kst(11, 25, 9), KST, i, { birth: birthOf(i + 50) }), wordAt: (d) => wordOfText(PLAIN_WORDS[(d + i) % PLAIN_WORDS.length]!) });
      for (let k = 0; k < 3; k++) expect(v3.writeSaveV3(kv, life.state, life.state.sim.clock.lastSimAt + k, { rotateBackup: k === 2 }).ok).toBe(true);
      const back = v3.readSaveV3(kv);
      expect(back.state?.v3.words).toEqual(life.state.v3.words);
      expect(v3.isComplete(back.state!)).toBe(true);
      v3.clearSaveV3(kv);
      expect(v3.readSaveV3(kv).state).toBeNull();

      // v2 쪽 키는 하나도 달라지지 않았다 + 보관본이 생겼다
      for (const k of [SAVE_KEYS.main, SAVE_KEYS.backup]) expect(kv.data[k], `표본 ${i}: ${k}`).toBe(v2Before[k]);
      // 보관본 = v3가 처음 읽은 순간의 v2 본 원문(그 뒤 바뀐 v2 본은 덮지 않는다)
      expect(kv.data[v3.V3_KEYS.archiveV2]).toBe(v2Before[SAVE_KEYS.main]);
      expect(kv.data[SAVE_KEYS.backup]).toBe(raw);
      const again = readSave(kv);
      expect(again.state, `표본 ${i}`).not.toBeNull();
      expect(again.state!.birth).toEqual(s2.birth);
      expect(again.state!.strokes.map((x) => x.id)).toEqual(s2b.strokes.map((x) => x.id));
      expect(again.state!.cards).toEqual(s2b.cards);
      expect(again.state!.temperament).toEqual(s2b.temperament);
      expect(again.state!.name).toEqual(s2b.name);
    }
  });

  it('왕복: v2 원문 → 읽기 → 다시 쓰기 = 같은 상태(두 번째 왕복부터 바이트까지 같다)', () => {
    for (const [i, days] of SAMPLES) {
      const { raw } = v2Raw(v2Sample(i, days), kst(11, 20 + days, 9));
      const once = sim.serializeState(sim.parseState(raw), kst(11, 20 + days, 9));
      const twice = sim.serializeState(sim.parseState(once), kst(11, 20 + days, 9));
      expect(twice, `표본 ${i}`).toBe(once);
      expect(sim.parseState(once)).toEqual(sim.parseState(raw));
    }
  });

  it('v2 세이브를 지워도(clearSave) 보관본·v3 세이브는 남는다', () => {
    const { kv, raw } = v2Raw(v2Sample(3, 3), kst(11, 23, 9));
    v3.readSaveV3(kv);
    const life = freshLife(9);
    v3.writeSaveV3(kv, life, kst(11, 25, 10));
    clearSave(kv);
    expect(kv.data[SAVE_KEYS.main]).toBeUndefined();
    expect(kv.data[v3.V3_KEYS.archiveV2]).toBe(raw);
    expect(v3.readSaveV3(kv).state?.sim.birth).toEqual(life.sim.birth);
  });

  it('v3 세이브는 판 3(건네기 전 빌드)에서 4로 이행하고 28밤 어느 시점에서도 읽힌다', () => {
    const life = runLife({ wordAt: (d) => wordOfText(PLAIN_WORDS[d % 8]!), days: 14 });
    const at = life.state.sim.clock.lastSimAt;
    const o = JSON.parse(v3.serializeV3(life.state, at)) as { v3: { version: number } };
    o.v3.version = v3.V3_MIN_READ_VERSION;
    const old = v3.parseV3(JSON.stringify(o));
    expect(old.v3.version).toBe(v3.V3_VERSION);
    expect(old.v3.words).toEqual(life.state.v3.words);
    expect(old.sim.birth).toEqual(life.state.sim.birth);
    expect(v3.serializeV3(old, at)).toBe(v3.serializeV3(v3.parseV3(v3.serializeV3(old, at)), at));
  });
});
