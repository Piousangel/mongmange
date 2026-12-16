// R5 출시 관문 Q5 오프라인·느린 서버 — 앱 net 층을 순수 함수·가짜 fetch·가짜 시계로만 본다(서버 요청 0).
// 통과선(plan-v2 10-2): 서버 차단 7일 + 느린 서버(300ms~5s, 반쯤 성공한 업로드) 자동 시나리오 통과, **아침 지연 0**, 세이브가 깨지지 않는다.
// 기존: c13-scenarios(오프라인 7일·10~30초 지연)·net-ping(재시도 규칙)·cloud(커밋 뒤 끊김). 여기서 더하는 것:
//   ① 아침 지연 0 — 집계 핑 보내기가 매달려 있어도(300ms·1s·4.9s·5.1s·영영 안 옴) 아침 한 걸음(깸·카드 현상·저장)은 같은 틱에 끝난다
//   ② 서버 차단 7일 — 매일 아침이 그대로 서고, 아웃박스는 상한 안, 세이브는 매일 왕복 가능, 다시 붙으면 7일 창만 한 번씩 나간다
//   ③ 맡겨 두기 느린 서버 300ms~5.1s(제한 5초) — 5초 안은 맡김, 넘으면 시간 초과·기기 본 그대로, 반쯤 성공은 다시 시도에서 rev 한 번만
//   ④ 정적 — 게임 경로(game/)는 net·cloud를 기다리지 않는다(GameApp은 서버를 부르는 것을 가져오지 않고, NetBridge는 보내기·받기 모두 void)
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { EVENT_MAX_AGE_DAYS, pingSchema } from '@mong/contract';
import { v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createCloudApi } from '../src/cloud/api';
import { createFakeServer } from '../src/cloud/fakeServer';
import { createLocalV3 } from '../src/cloud/localSave';
import { readRecord } from '../src/cloud/record';
import { runTask, type TaskDeps } from '../src/cloud/tasks';
import type { FetchLike } from '../src/net/http';
import { createPingClient, NET_KEYS, OUTBOX_MAX, PING_TIMEOUT_MS, RETRY_MAX_MS, type PingContext } from '../src/net/ping';

const ROOT = path.resolve(__dirname, '../../..');
const sha = async (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const KST = 540;
const H = 3_600_000;
const T0 = Date.UTC(2026, 10, 25, 0, 0);
const kst = (d: number, h: number) => T0 + d * 24 * H + (h - 9) * H;

function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
const stroke = (n = 60) => Array.from({ length: n }, (_, i) => ({ x: Math.sin(1.4 + i / n) * 0.6, y: -Math.cos(1.4 + i / n) * 0.6, t: i * 10 }));
const fresh = () => v3.createV3(kst(0, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(0, 9), installAt: kst(0, 9), entropy: 0x1234 } });
/** d일 저녁: 연적 → 쓰기 → 재우기 */
const evening = (s: v3.V3State, d: number) =>
  [{ type: 'appForeground', at: kst(d, 20), tzOffsetMin: KST }, { type: 'grind', at: kst(d, 20) + 60_000, durationMs: 9000 }, { type: 'write', at: kst(d, 20) + 120_000, word: word(['행복해', '비', '고마워'][d % 3]!), chars: 1, raw: stroke() }, { type: 'putToSleep', at: kst(d, 22) }, { type: 'appBackground', at: kst(d, 22) + 60_000 }].reduce(
    (st, e) => v3.reduceV3(st, e as v3.V3Event).state,
    s,
  );
/** 아침 한 걸음: 깸 + 카드 현상 + 저장 왕복(앱이 서버를 기다리지 않고 끝내야 하는 전부) */
function morning(s: v3.V3State, d: number): v3.V3State {
  let st = v3.reduceV3(s, { type: 'appForeground', at: kst(d + 1, 9), tzOffsetMin: KST }).state;
  st = v3.reduceV3(st, { type: 'developCard', at: kst(d + 1, 9) + 5_000 }).state;
  return v3.parseV3(v3.serializeV3(st, kst(d + 1, 9) + 6_000));
}

// ── 집계 핑 ──
const ctx = (dayN: number): PingContext => ({ cohortDay: '2026-11-25', dayN, tzOffsetMin: KST, platform: 'android', appVer: '1.0', lang: 'ko' });
type Plan = { delay: number; mode: 'ok' | 'network' };
function slowFetch(plan: () => Plan) {
  const sent: { body: unknown }[] = [];
  const f: FetchLike = (url, init) =>
    new Promise((resolve, reject) => {
      const p = plan();
      if (p.mode === 'network') return reject(new TypeError('Network request failed'));
      sent.push({ body: JSON.parse(init!.body!) });
      if (p.delay === 0) return resolve({ ok: true, status: 204, text: async () => '' });
      const id = setTimeout(() => resolve({ ok: true, status: 204, text: async () => '' }), p.delay);
      init!.signal?.addEventListener('abort', () => {
        clearTimeout(id);
        reject(new Error('aborted'));
      });
      void url;
    });
  return { f, sent };
}

beforeEach(() => {
  vi.useFakeTimers({ now: kst(1, 9) });
});
afterEach(() => {
  vi.useRealTimers();
});

describe('Q5 ① 집계 보내기가 매달려도 아침 지연 0', () => {
  it.each([300, 1000, 4900, 5100, 60_000])('핑 응답 %ims 뒤 — 아침 한 걸음은 시계가 한 칸도 가기 전에 끝난다', async (delay) => {
    const kv = memKV();
    const { f, sent } = slowFetch(() => ({ delay, mode: 'ok' }));
    const c = createPingClient({ kv, fetch: f, apiBase: 'http://api.test', consent: () => true, nameTiming: () => 'A', now: () => Date.now() });
    let s = evening(fresh(), 0);
    const cardsBefore = s.sim.cards.length;
    const t0 = Date.now();
    // NetBridge와 같은 순서: 평생 한 번 사건·열기 기록은 동기, 보내기는 기다리지 않는다(void flush)
    const added = c.syncOnce({ ...s.sim, v3: s.v3 } as never, ctx(1));
    expect(typeof added).toBe('number');
    expect(c.recordOpen(ctx(1))).toBe(true);
    let done = false;
    const flushing = c.flush(ctx(1)).then(() => (done = true));
    s = morning(s, 0);
    expect(s.sim.cards.length, '아침 카드가 섰다').toBeGreaterThan(cardsBefore);
    expect(Date.now() - t0, '아침 한 걸음에 쓴 시간(가짜 시계)').toBe(0);
    expect(done, '보내기는 아직 매달려 있어도 아침은 이미 끝났다').toBe(false);
    // 세이브는 깨지지 않았다
    expect(v3.parseV3(v3.serializeV3(s, Date.now())).sim.cards.length).toBe(s.sim.cards.length);
    await vi.advanceTimersByTimeAsync(PING_TIMEOUT_MS + 1000);
    await flushing; // 던지지 않고 끝난다
    expect(done).toBe(true);
    expect(sent.length).toBeGreaterThan(0);
    for (const m of sent) expect(pingSchema.safeParse(m.body).success).toBe(true);
  });
});

describe('Q5 ② 서버 차단 7일', () => {
  it('매일 아침이 그대로 서고, 아웃박스는 상한 안, 세이브는 매일 왕복되며, 다시 붙으면 7일 창만 한 번씩 나간다', async () => {
    const kv = memKV();
    let online = false;
    const { f, sent } = slowFetch(() => ({ delay: 0, mode: online ? 'ok' : 'network' }));
    const c = createPingClient({ kv, fetch: f, apiBase: 'http://api.test', consent: () => true, nameTiming: () => 'A', now: () => Date.now() });
    let s = fresh();
    let prevCards = 0;
    for (let d = 0; d < 7; d++) {
      vi.setSystemTime(kst(d, 20));
      s = evening(s, d);
      vi.setSystemTime(kst(d + 1, 9));
      s = morning(s, d);
      expect(s.sim.cards.length, `${d + 1}번째 아침 카드`).toBeGreaterThan(prevCards);
      prevCards = s.sim.cards.length;
      const dayN = d + 1;
      c.recordOpen(ctx(dayN));
      c.track('share_link', ctx(dayN));
      await c.flush(ctx(dayN)); // 안 닿는다 — 던지지 않는다
      const box = JSON.parse(kv.getString(NET_KEYS.outbox) ?? '[]') as unknown[];
      expect(box.length).toBeLessThanOrEqual(OUTBOX_MAX);
      expect(kv.getString(NET_KEYS.retry), '재시도 대기 기록').toBeDefined();
      // 대기 상한(1시간)이 지나도 다음 날 아침에는 다시 시도 — 차단이 이어지는 동안 아침 흐름은 끊기지 않는다
      vi.setSystemTime(Date.now() + RETRY_MAX_MS + 1);
    }
    expect(sent).toHaveLength(0); // 차단 중에는 서버에 닿은 것 0
    // 다시 붙음: 모아 둔 것은 한 번씩만, 7일 창 안만
    online = true;
    vi.setSystemTime(kst(8, 10));
    await c.flush(ctx(8));
    expect(sent.length).toBeGreaterThan(0);
    for (const m of sent) {
      expect(pingSchema.safeParse(m.body).success).toBe(true);
      const dayNs = JSON.stringify(m.body).match(/"dayN":(\d+)/g) ?? [];
      for (const x of dayNs) expect(8 - Number(x.replace(/\D/g, ''))).toBeLessThanOrEqual(EVENT_MAX_AGE_DAYS);
    }
    expect(JSON.parse(kv.getString(NET_KEYS.outbox) ?? '[]')).toEqual([]); // 보낸 것은 비웠다
    await c.flush(ctx(8));
    const again = sent.length;
    await c.flush(ctx(8));
    expect(sent.length, '두 번 보내지 않는다').toBe(again);
  });

  it('반쯤 성공(서버는 받았는데 응답이 안 옴 → 시간 초과)이면 같은 사건을 다시 보내지 않고, 세이브는 그대로다', async () => {
    const kv = memKV();
    let mode: Plan = { delay: 10 * 60_000, mode: 'ok' };
    const { f, sent } = slowFetch(() => mode);
    const c = createPingClient({ kv, fetch: f, apiBase: 'http://api.test', consent: () => true, nameTiming: () => 'A', now: () => Date.now() });
    let s = evening(fresh(), 0);
    c.recordOpen(ctx(1));
    const p = c.flush(ctx(1));
    s = morning(s, 0);
    await vi.advanceTimersByTimeAsync(PING_TIMEOUT_MS + 100);
    await p;
    expect(sent).toHaveLength(1); // 서버는 받았다
    mode = { delay: 0, mode: 'ok' };
    await c.flush(ctx(1));
    expect(sent, '시간 초과로 끝난 사건은 서버가 셌을 수 있어 다시 보내지 않는다').toHaveLength(1);
    expect(v3.parseV3(v3.serializeV3(s, Date.now())).sim.cards.length).toBe(s.sim.cards.length);
  });
});

describe('Q5 ③ 맡겨 두기 느린 서버(제한 5초) — 300ms~5.1s', () => {
  const TIMEOUT = 5000;
  function setup() {
    const srv = createFakeServer(sha, 3);
    const kv = memKV();
    const day = evening(evening(fresh(), 0), 1);
    kv.set(v3.V3_KEYS.main, v3.serializeV3(day, kst(2, 9)));
    const current = () => v3.parseV3(kv.getString(v3.V3_KEYS.main)!);
    const local = createLocalV3({ kv, current, write: (st) => (kv.set(v3.V3_KEYS.main, v3.serializeV3(st, Date.now())), true) });
    const auth = srv.authFor('A');
    const deps: TaskDeps = { api: createCloudApi({ fetch: srv.fetch, base: 'https://api.test', auth, timeoutMs: TIMEOUT }), auth, kv, sha256: sha, now: () => Date.now(), local };
    return { srv, kv, deps, current };
  }
  const settle = async <T>(p: Promise<T>, ms = TIMEOUT + 1000): Promise<T> => {
    await vi.advanceTimersByTimeAsync(ms);
    return p;
  };

  it.each([300, 1000, 4900])('요청마다 %ims 지연: 맡기기는 끝까지 기다려 성공하고 기기 본은 그대로', async (delay) => {
    const { srv, kv, deps } = setup();
    expect(await settle(runTask({ t: 'enable' }, deps), 30_000)).toMatchObject({ r: 'enabled' });
    const raw = kv.getString(v3.V3_KEYS.main)!;
    srv.faults.delayMs = delay;
    const next = evening(v3.parseV3(raw), 2);
    kv.set(v3.V3_KEYS.main, v3.serializeV3(next, Date.now()));
    const rev0 = srv.peek('A')!.save!.rev;
    const rawBefore = kv.getString(v3.V3_KEYS.main);
    const res = await settle(runTask({ t: 'sync' }, deps), 30_000);
    expect(res).toEqual({ r: 'synced' });
    expect(srv.peek('A')!.save!.rev).toBe(rev0 + 1);
    expect(kv.getString(v3.V3_KEYS.main)).toBe(rawBefore); // 기기 본은 맡기기가 바꾸지 않는다
    expect(v3.parseV3(kv.getString(v3.V3_KEYS.main)!).sim.cards.length).toBe(next.sim.cards.length);
  });

  it('5.1초 지연: 시간 초과(기기 본·기록 그대로) → 지연이 풀린 뒤 다시 시도하면 성공', async () => {
    const { srv, kv, deps } = setup();
    expect(await settle(runTask({ t: 'enable' }, deps), 30_000)).toMatchObject({ r: 'enabled' });
    kv.set(v3.V3_KEYS.main, v3.serializeV3(evening(v3.parseV3(kv.getString(v3.V3_KEYS.main)!), 2), Date.now()));
    const before = kv.getString(v3.V3_KEYS.main)!;
    const rec0 = readRecord(kv)!;
    srv.faults.delayMs = 5100;
    const res = await settle(runTask({ t: 'sync' }, deps));
    expect(res).toEqual({ r: 'failed', failure: 'timeout' });
    expect(kv.getString(v3.V3_KEYS.main), '기기 본은 그대로').toBe(before);
    expect(readRecord(kv)).toMatchObject({ rev: rec0.rev, conflict: false });
    srv.faults.delayMs = 0;
    expect(await settle(runTask({ t: 'sync' }, deps), 1000)).toEqual({ r: 'synced' });
  });

  it.each([300, 4900, 5100, 20_000])('반쯤 성공(커밋 뒤 응답이 %ims 늦음): 다시 시도는 같은 본으로 수렴하고 서버 rev는 한 번만 오른다', async (late) => {
    const { srv, kv, deps } = setup();
    expect(await settle(runTask({ t: 'enable' }, deps), 30_000)).toMatchObject({ r: 'enabled' });
    kv.set(v3.V3_KEYS.main, v3.serializeV3(evening(v3.parseV3(kv.getString(v3.V3_KEYS.main)!), 2), Date.now()));
    const before = kv.getString(v3.V3_KEYS.main)!;
    const rev0 = srv.peek('A')!.save!.rev;
    srv.faults.delayAfterMs = late;
    const first = await settle(runTask({ t: 'sync' }, deps), late + TIMEOUT + 1000);
    expect(['synced', 'failed']).toContain(first.r);
    if (first.r === 'failed') expect(first).toEqual({ r: 'failed', failure: 'timeout' });
    expect(srv.peek('A')!.save!.rev, '서버는 한 번 커밋했다').toBe(rev0 + 1);
    srv.faults.delayAfterMs = 0;
    expect(await settle(runTask({ t: 'sync' }, deps), 1000)).toEqual({ r: 'synced' });
    expect(srv.peek('A')!.save!.rev, '다시 시도해도 rev는 한 번만').toBe(rev0 + 1);
    expect(kv.getString(v3.V3_KEYS.main)).toBe(before);
    expect(readRecord(kv)).toMatchObject({ rev: rev0 + 1, conflict: false });
  });
});

describe('Q5 ④ 정적 — 게임 경로는 서버를 기다리지 않는다', () => {
  const files = (p: string): string[] => (statSync(p).isFile() ? (/\.(ts|tsx)$/.test(p) ? [p] : []) : readdirSync(p).flatMap((e) => files(path.join(p, e))));
  const code = (src: string) => src.split('\n').filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join('\n');
  const rel = (p: string) => path.relative(ROOT, p);

  it('game/ 안에서 net·cloud 모듈을 부르는 파일은 GameApp.tsx 하나뿐이고 서버를 부르는 것은 가져오지 않는다', () => {
    const game = files(path.join(ROOT, 'apps/mobile/src/game'));
    const users = game.filter((f) => /from '\.\.\/(net|cloud)(\/|')/.test(code(readFileSync(f, 'utf8'))));
    expect(users.map(rel)).toEqual(['apps/mobile/src/game/GameApp.tsx']);
    const g = code(readFileSync(users[0]!, 'utf8'));
    const imported = [...g.matchAll(/import \{([^}]*)\} from '\.\.\/(?:net|cloud)[^']*'/g)].flatMap((m) => m[1]!.split(',').map((x) => x.trim()));
    expect(imported).toEqual(expect.arrayContaining(['recordNotifOk', 'useCloudDeps']));
    // 서버를 부르는 것(핑·원격 설정·콘텐츠 팩·맡겨 두기 작업·API)은 가져오지 않는다 — 읽기 전용 기록(readRecord 등)과 순수 판정뿐
    expect(imported.filter((n) => /^(pingClient|remoteConfig|contentPacks|runTask|createCloudApi|cloudDeps|createPingClient|request|fetch)/.test(n))).toEqual([]);
    expect(g).not.toMatch(/await\s+[^;\n]*(pingClient|remoteConfig|contentPacks|runTask|cloudDeps)/);
  });

  it('NetBridge는 보내기·받기를 모두 기다리지 않는다(void·then·catch만)', () => {
    const src = code(readFileSync(path.join(ROOT, 'apps/mobile/src/net/NetBridge.tsx'), 'utf8'));
    expect(src).not.toMatch(/\bawait\b/);
    for (const m of src.matchAll(/(.{0,8})pingClient\.flush\(/g)) expect(m[1], 'flush 앞').toMatch(/void\s*$/);
    expect(src).toMatch(/void remoteConfig/);
    expect(src).toMatch(/\.catch\(\(\) => \{\}\)/);
  });

  it('핑 보내기는 동시에 하나(inflight), 요청 제한 시간이 있다 — 연결 실패 뒤 재시도 대기는 1시간 상한', () => {
    expect(PING_TIMEOUT_MS).toBeLessThanOrEqual(10_000);
    expect(RETRY_MAX_MS).toBe(3_600_000);
  });
});
