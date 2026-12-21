// 오프라인 부팅·강제 종료 재시작·손상/잘린 스냅숏 복구·미래 판 보호·R11 흔적 0 회귀 시험(packages/core).
import { describe, expect, it } from 'vitest';
import {
  FutureSaveError,
  SAVE_KEYS,
  SCHEMA_VERSION,
  clearSave,
  decodeRaw,
  isFutureSaveError,
  parseSave,
  readSave,
  sim,
  v3,
  writeSave,
  type KV,
} from '../src/index';
import { H, KST, handStroke, kst, play } from './sim-helpers';

function memKV(init: Record<string, string> = {}): KV & { data: Record<string, string> } {
  const data = { ...init };
  return {
    data,
    getString: (k) => data[k],
    set: (k, v) => void (data[k] = v),
    remove: (k) => void delete data[k],
  };
}

const FIRST_TAP: sim.BirthInput = { x: 0.1, y: -0.2, ms: kst(11, 25, 9), installAt: kst(11, 25, 9), entropy: 0x1234 };
const freshV3 = () => v3.createV3(kst(11, 25, 9), KST, 7, { birth: FIRST_TAP });
const word = (text: string, lang: v3.LexLang = 'ko'): v3.WordInput => ({
  ...v3.storedWordOf(v3.interpretWord(text, lang)),
  lexVer: v3.LEX_VER,
  source: 'keyboard',
});

function grownV2(): sim.State {
  const s0 = sim.createInitial(kst(11, 20, 19), KST, 77);
  return play(s0, [
    { type: 'grind', at: kst(11, 20, 19, 1), durationMs: 9000 },
    { type: 'stroke', at: kst(11, 20, 19, 2), raw: handStroke(2) },
    { type: 'appBackground', at: kst(11, 20, 19, 10) },
    { type: 'appForeground', at: kst(11, 21, 9), tzOffsetMin: KST },
    { type: 'developCard', at: kst(11, 21, 9, 1) },
  ]).state;
}

function grownV3(text = '행복해'): v3.V3State {
  const base = kst(11, 25, 20);
  const events: v3.V3Event[] = [
    { type: 'appForeground', at: base, tzOffsetMin: KST },
    { type: 'grind', at: base + 60_000, durationMs: 9000 },
    { type: 'write', at: base + 120_000, word: word(text), chars: v3.wordChars(text), raw: handStroke(1) },
    { type: 'putToSleep', at: base + 2 * H },
    { type: 'appBackground', at: base + 2 * H + 60_000 },
    { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST },
    { type: 'developCard', at: base + 12 * H + 5000 },
  ];
  return events.reduce((st, ev) => v3.reduceV3(st, ev).state, freshV3());
}

describe('손상·잘린(truncated)·스키마 오염 스냅숏 거부', () => {
  it('잘린 JSON·루트 비객체·깨진 base64·잘린 점열 바이트는 모두 거부한다', () => {
    const valid = sim.serializeState(grownV2(), kst(11, 21, 9, 2));
    expect(() => sim.parseState(valid.slice(0, Math.floor(valid.length / 2)))).toThrow();
    expect(() => sim.parseState(valid.slice(0, -3))).toThrow();
    for (const badRoot of ['null', '123', '[]', '"hello"', '']) {
      expect(() => parseSave(badRoot)).toThrow();
      expect(() => sim.parseState(badRoot)).toThrow();
      expect(() => v3.parseV3(badRoot)).toThrow();
    }

    // 잘못된 base64 문자·패딩 오류·점열 stride 배수 불일치(잘린 스냅숏)
    expect(() => decodeRaw('!!!CORRUPT!!!', false)).toThrow(/base64/);
    expect(() => decodeRaw('ABC', false)).toThrow(/base64/);
    expect(() => decodeRaw('AAAA', false)).toThrow(/점열 길이/); // 3바이트 != 6바이트 배수
    expect(() => decodeRaw('AAAAAAAA', true)).toThrow(/점열 길이/); // 6바이트 != 8바이트 배수
    // 건네기(점열 0개 = 빈 문자열)는 정상 허용
    expect(decodeRaw('', false)).toEqual([]);
  });

  it('봉투 stroke·attach·drawnAtCoreScale·meshVersion 타입 오염을 거부한다', () => {
    const obj = JSON.parse(sim.serializeState(grownV2(), kst(11, 21, 9, 2)));
    const cases: unknown[] = [
      { ...obj, strokes: 'not-array' },
      { ...obj, strokes: [null] },
      { ...obj, strokes: [{ ...obj.strokes[0], raw: '!!!BAD!!!' }] },
      { ...obj, strokes: [{ ...obj.strokes[0], hasP: 'false' }] },
      { ...obj, strokes: [{ ...obj.strokes[0], attach: null }] },
      { ...obj, strokes: [{ ...obj.strokes[0], attach: { ...obj.strokes[0].attach, level: 9 } }] },
      { ...obj, strokes: [{ ...obj.strokes[0], attach: { ...obj.strokes[0].attach, ax: 'bad' } }] },
      { ...obj, strokes: [{ ...obj.strokes[0], drawnAtCoreScale: 0 }] },
      { ...obj, strokes: [{ ...obj.strokes[0], meshVersion: 0 }] },
    ];
    for (const c of cases) expect(() => sim.parseState(JSON.stringify(c))).toThrow();
  });

  it('sim strokeMeta·ledger·cards·pendingCard·pendingLine·무한대(1e400) 오염을 거부한다', () => {
    const raw = sim.serializeState(grownV2(), kst(11, 21, 9, 2));

    const mutate = (patch: (o: any) => void) => {
      const clone = JSON.parse(raw);
      patch(clone);
      return JSON.stringify(clone);
    };

    expect(() => sim.parseState(mutate((o) => { o.sim.strokeMeta[0] = null; }))).toThrow(/strokeMeta/);
    expect(() => sim.parseState(mutate((o) => { o.sim.strokeMeta[0].id = ''; }))).toThrow(/strokeMeta/);
    expect(() => sim.parseState(mutate((o) => { o.sim.strokeMeta[0].style = null; }))).toThrow(/strokeMeta/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.ledger.grindMs = 'bad'; }))).toThrow(/ledger/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.ledger.taps = [null]; }))).toThrow(/ledger/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.ledger.strokeUsed = 'yes'; }))).toThrow(/ledger/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.cards[0] = null; }))).toThrow(/cards/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.cards[0].composition = 9; }))).toThrow(/cards/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.pendingCard = { bad: true }; }))).toThrow(/pendingCard/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.pendingLine = { kind: 'unknown', axis: null, keys: [] }; }))).toThrow(/pendingLine/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.focusHistory = ['not-an-axis']; }))).toThrow(/focusHistory/);
    expect(() => sim.parseState(mutate((o) => { o.sim.state.recentChannels = [123]; }))).toThrow(/recentChannels/);

    // JSON.parse('1e400') === Infinity
    const infClock = raw.replace(/"hwm":\d+/, '"hwm":1e400');
    expect(infClock).not.toBe(raw);
    expect(() => sim.parseState(infClock)).toThrow(/clock/);
  });

  it('v3 life.final 누락·오염 및 life.snapshots 오염은 거부한다(완성 오판·업로드 크래시 방지)', () => {
    const raw = v3.serializeV3(grownV3(), kst(11, 26, 9, 2));

    const noFinal = JSON.parse(raw);
    delete noFinal.v3.life.final;
    expect(() => v3.parseV3(JSON.stringify(noFinal))).toThrow(/life/);

    const badFinal = JSON.parse(raw);
    badFinal.v3.life.final = { night: 99, at: 'oops' };
    expect(() => v3.parseV3(JSON.stringify(badFinal))).toThrow(/life/);

    const badSnap = JSON.parse(raw);
    badSnap.v3.life.snapshots[0] = { night: 0, at: 1 };
    expect(() => v3.parseV3(JSON.stringify(badSnap))).toThrow(/life/);

    const infFinal = raw.replace('"final":null', '"final":{"night":28,"at":1e400}');
    expect(() => v3.parseV3(infFinal)).toThrow(/life/);
  });
});

describe('미래 버전 보호(본 손상 + 백업 미래 판 포함)', () => {
  it('v3 미래 버전은 sim 구조가 달라도 FutureSaveError를 던진다', () => {
    const futureObj = {
      schemaVersion: SCHEMA_VERSION,
      strokes: [],
      sim: { version: sim.SIM_SCHEMA_VERSION, savedAt: 1, state: {}, strokeMeta: [] },
      v3: { version: v3.V3_VERSION + 1 },
    };
    let caught: unknown;
    try {
      v3.parseV3(JSON.stringify(futureObj));
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(FutureSaveError);
    expect(isFutureSaveError(caught)).toBe(true);
  });

  it('v2: 본이 손상됐고 백업이 미래 버전이면 futureVersion=true로 보호하고 덮어쓰기를 거부한다', () => {
    const kv = memKV();
    const s = grownV2();
    const futureBackup = sim.serializeState(s, kst(11, 21, 9)).replace(`"version":${sim.SIM_SCHEMA_VERSION}`, `"version":${sim.SIM_SCHEMA_VERSION + 1}`);
    kv.set(SAVE_KEYS.main, '{"truncated":');
    kv.set(SAVE_KEYS.backup, futureBackup);

    const r = readSave(kv);
    expect(r.futureVersion).toBe(true);
    expect(r.state).toBeNull();
    expect(r.hadSave).toBe(true);

    const w = writeSave(kv, s, kst(11, 21, 10));
    expect(w.ok).toBe(false);
    expect(kv.data[SAVE_KEYS.backup]).toBe(futureBackup);
  });

  it('v3: 본이 손상됐고 백업이 미래 버전이면 futureVersion=true로 보호하고 덮어쓰기를 거부한다', () => {
    const kv = memKV();
    const s = grownV3();
    const futureBackup = v3.serializeV3(s, kst(11, 26, 9)).replace(`"version":${v3.V3_VERSION}`, `"version":${v3.V3_VERSION + 1}`);
    kv.set(v3.V3_KEYS.main, '{"truncated":');
    kv.set(v3.V3_KEYS.backup, futureBackup);

    const r = v3.readSaveV3(kv);
    expect(r.futureVersion).toBe(true);
    expect(r.state).toBeNull();
    expect(r.hadSave).toBe(true);

    const w = v3.writeSaveV3(kv, s, kst(11, 26, 10));
    expect(w.ok).toBe(false);
    expect(kv.data[v3.V3_KEYS.backup]).toBe(futureBackup);
  });
});

describe('강제 종료 재시작·백업 복구·저장소 예외·R11 흔적 0', () => {
  it('v3 강제 종료(appBackground 없음) → 재시작 → 본 손상 복구 시 백업 보존·본 치유 일관성', () => {
    const kv = memKV();
    const t0 = kst(11, 25, 20);
    // 1일차: 앞 상태 그대로 쓰기 후 강제 종료(backgroundSince === null)
    const s0 = v3.reduceV3(
      v3.reduceV3(freshV3(), { type: 'grind', at: t0, durationMs: 9000 }).state,
      { type: 'write', at: t0 + 60_000, word: word('행복해'), chars: 3, raw: [] },
    ).state;
    expect(s0.sim.backgroundSince).toBeNull();
    expect(v3.writeSaveV3(kv, s0, t0 + 120_000).ok).toBe(true);

    // 2일차 아침 강제 종료 재시작 → 콜드 스타트 규칙으로 잠·깸 정산 + 백업 회전
    const loaded = v3.readSaveV3(kv);
    expect(loaded.source).toBe('main');
    expect(loaded.state!.sim.backgroundSince).toBe(t0 + 120_000);
    const woke = v3.reduceV3(loaded.state!, { type: 'appForeground', at: kst(11, 26, 9), tzOffsetMin: KST });
    expect(woke.effects.some((e) => e.type === 'woke')).toBe(true);
    expect(woke.state.v3.life.slept).toBe(1);
    const w = v3.writeSaveV3(kv, woke.state, kst(11, 26, 9, 1), { rotateBackup: true });
    expect(w.ok && w.rotated).toBe(true);
    const savedBackup = kv.data[v3.V3_KEYS.backup]!;

    // 본 스냅숏이 부분 기록으로 잘림 → 백업에서 복구 + corrupt 보존
    kv.data[v3.V3_KEYS.main] = kv.data[v3.V3_KEYS.main]!.slice(0, 120);
    const rec = v3.readSaveV3(kv);
    expect(rec.source).toBe('backup');
    expect(rec.state).not.toBeNull();
    expect(kv.data[v3.V3_KEYS.corrupt]).toBe(kv.data[v3.V3_KEYS.main]);

    // 복구된 상태를 다시 저장하면 본이 치유되고, 손상된 본이 백업을 덮어쓰지 않는다
    const healed = v3.writeSaveV3(kv, rec.state!, kst(11, 26, 9, 2), { rotateBackup: true });
    expect(healed.ok).toBe(true);
    expect(healed.ok && healed.rotated).toBe(false);
    expect(kv.data[v3.V3_KEYS.backup]).toBe(savedBackup);
    expect(v3.readSaveV3(kv).source).toBe('main');
  });

  it('저장소 읽기·쓰기·삭제 모두 던져도 core 슬롯 함수는 예외를 밖으로 던지지 않는다', () => {
    const boomKV: KV = {
      getString: () => {
        throw new Error('EIO');
      },
      set: () => {
        throw new Error('ENOSPC');
      },
      remove: () => {
        throw new Error('EACCES');
      },
    };
    expect(() => readSave(boomKV)).not.toThrow();
    expect(readSave(boomKV)).toEqual({ state: null, source: 'none', error: undefined, hadSave: false });
    expect(writeSave(boomKV, grownV2(), kst(11, 21, 10)).ok).toBe(false);
    expect(() => clearSave(boomKV)).not.toThrow();

    expect(() => v3.readSaveV3(boomKV)).not.toThrow();
    expect(v3.readSaveV3(boomKV)).toEqual({ state: null, source: 'none', error: undefined, hadSave: false, hasV2: false });
    expect(v3.writeSaveV3(boomKV, grownV3(), kst(11, 26, 10)).ok).toBe(false);
    expect(() => v3.clearSaveV3(boomKV)).not.toThrow();
  });

  it('R11 흔적 0: 위기 말 → 강제 종료 재시작 → 백업 회전 → 손상 복구 → 클라우드 본문 전체가 고요 실행과 바이트 동일', () => {
    const runScenario = (inputText: string) => {
      const kv = memKV();
      const t0 = kst(11, 25, 20);
      const interp = v3.interpretWord(inputText, 'ko');
      const s0 = v3.reduceV3(
        v3.reduceV3(freshV3(), { type: 'grind', at: t0, durationMs: 9000 }).state,
        {
          type: 'write',
          at: t0 + 60_000,
          word: { ...v3.storedWordOf(interp), lexVer: v3.LEX_VER, source: 'keyboard' },
          chars: 1,
          raw: [],
        },
      ).state;
      expect(v3.writeSaveV3(kv, s0, t0 + 120_000).ok).toBe(true);
      const booted = v3.readSaveV3(kv).state!;
      const morning = v3.reduceV3(booted, { type: 'appForeground', at: kst(11, 26, 9), tzOffsetMin: KST }).state;
      expect(v3.writeSaveV3(kv, morning, kst(11, 26, 9, 1), { rotateBackup: true }).ok).toBe(true);
      // 본 손상 → 백업 복구까지 거쳐도 흔적 0
      kv.data[v3.V3_KEYS.main] = '{"broken';
      const recovered = v3.readSaveV3(kv).state!;
      const upload = v3.uploadBodyV3(recovered, kst(11, 26, 9, 2));
      return { kv: kv.data, upload };
    };

    const crisis = runScenario('죽고싶어');
    const calm = runScenario('고요');

    expect(crisis.kv[v3.V3_KEYS.backup]).toBe(calm.kv[v3.V3_KEYS.backup]);
    expect(crisis.upload).toBe(calm.upload);
    const joined = [...Object.values(crisis.kv), crisis.upload].join('\n');
    expect(joined).not.toMatch(/죽고|x\.stay|crisis|strong|\b109\b|\b988\b/);
  });
});
