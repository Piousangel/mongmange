// R5 출시 관문 Q9 몽망이 분실 — 기기 이동·충돌 자동 시나리오(시드 24회 이상 × 4갈래). 기존 cloud 병합·이행 함수(runTask·createLocalV3·
// core adoptV3/stackV3/uploadBodyV3)를 그대로 부르고, 서버는 가짜 서버(createFakeServer — 메모리, 실제 요청 0)만 쓴다.
//  갈래: ① 두 기기 번갈아 쓰기 ② 409 충돌 → 나란히 고르기(고르는 쪽은 시드가 정함) ③ 되찾기 + 되돌리기 ④ 미래 버전 세이브(서버·기기)
// 세 가지를 어느 경로에서도 확인한다:
//   (가) 몽망이(이름·씨앗·카드·말·이레)가 사라지지 않는다 — 한 번이라도 어느 기기가 가졌던 본(머리)은 기기 본·기기 칸·서버 본·서버 conflict 칸 중
//        어딘가에 같은 몽망이로 남는다. 번갈아 쓰는 동안 기기 본의 이름·씨앗은 변하지 않는다.
//   (나) 기기 전용 칸(V3_DEVICE_ONLY_FIELDS)은 서버로 가는 모든 요청(PUT·conflict)에 0, 본문은 checkUploadBodyV3 통과.
//   (다) 모르는 키(앞으로 호환)는 기기 본 읽고 쓰기·단순 맡기기·같은 몽망이 서버 본 고르기에서 보존된다.
// 정본: plan-v2 10-2 Q9(iOS·Android 각 20회 — 이 시험은 플랫폼과 무관한 순수 로직이라 한 판이 두 플랫폼 몫을 같이 센다. 실기기 이동은 사람·기기 몫).
import { createHash } from 'node:crypto';
import { v3, type KV, type RawPoint } from '@mong/core';
import { describe, expect, it } from 'vitest';
import { createCloudApi } from '../src/cloud/api';
import { createFakeServer } from '../src/cloud/fakeServer';
import type { FetchLike } from '../src/net/http';
import { createLocalV3 } from '../src/cloud/localSave';
import { readParkedList, readPreRestore, readRecord } from '../src/cloud/record';
import { runTask, type TaskDeps } from '../src/cloud/tasks';
import type { TaskResult } from '../src/cloud/model';

const sha = async (s: string) => createHash('sha256').update(s, 'utf8').digest('hex');
const KST = 540;
const H = 3_600_000;
const T0 = Date.UTC(2026, 10, 25, 0, 0);
const kst = (d: number, h: number) => T0 + d * 24 * H + (h - 9) * H;
const SEEDS = Array.from({ length: 24 }, (_, i) => i + 1);

type S = v3.V3State;
type E = v3.V3Event;
type Srv = ReturnType<typeof createFakeServer>;

// ── 결정적 난수(시드) ──
function rng(seed: number) {
  let a = (seed * 0x9e3779b1) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 몽망이 만들기(기존 core 함수) ──
function memKV(): KV & { m: Map<string, string> } {
  const m = new Map<string, string>();
  return { m, getString: (k) => m.get(k), set: (k, v) => void m.set(k, v), remove: (k) => void m.delete(k) };
}
function handStroke(seed: number, n = 90): RawPoint[] {
  const out: RawPoint[] = [];
  const a0 = 1.4 + (seed % 5) * 0.5;
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1);
    const th = a0 + u * 1.2;
    const r = 0.56 + u * 0.2 + Math.sin(u * 9 + seed) * 0.004;
    out.push({ x: Math.sin(th) * r, y: -Math.cos(th) * r, t: Math.round(u * 900) });
  }
  return out;
}
const word = (text: string): v3.WordInput => ({ ...v3.storedWordOf(v3.interpretWord(text, 'ko')), lexVer: v3.LEX_VER, source: 'keyboard' });
const TEXTS = ['행복해', '비', '고마워', '슬퍼', '따뜻해', '졸려'];
const fresh = (entropy: number) => v3.createV3(kst(0, 9), KST, 7, { birth: { x: 0.1, y: -0.2, ms: kst(0, 9), installAt: kst(0, 9), entropy } });
const play = (s: S, ev: E[]): S => ev.reduce((st, e) => v3.reduceV3(st, e).state, s);
/** d일째 하루. who는 같은 날을 두 기기가 따로 살 때 말·획이 달라지게 하는 값 */
function day(s: S, d: number, o: { touch?: boolean; text?: string; who?: number } = {}): S {
  const base = kst(d, 20);
  const ev: E[] = [{ type: 'appForeground', at: base, tzOffsetMin: KST }, { type: 'grind', at: base + 60_000, durationMs: 9000 }];
  if (o.touch) ev.push({ type: 'tap', at: base + 90_000, target: 'body', holdMs: 100, x: 0, y: 0 });
  ev.push({ type: 'write', at: base + 120_000, word: word(o.text ?? TEXTS[(d + (o.who ?? 0)) % TEXTS.length]!), chars: 1, raw: handStroke(d + 1 + (o.who ?? 0) * 7) });
  ev.push({ type: 'putToSleep', at: base + 2 * H }, { type: 'appBackground', at: base + 2 * H + 60_000 }, { type: 'appForeground', at: base + 12 * H, tzOffsetMin: KST });
  return play(s, ev);
}
const named = (s: S, text: string): S => play(s, [{ type: 'setName', at: kst(3, 10), text }]);
const lived = (n: number, entropy: number, o: { touch?: boolean; who?: number } = {}): S => {
  let s = fresh(entropy);
  for (let d = 0; d < n; d++) s = day(s, d, o);
  return s;
};
/** 기기 전용 칸을 모두 채운다(올라가면 안 되는 것들) + 앞으로 호환 모르는 키 */
function withDeviceOnly(s: S, unknown = true): S {
  const v: v3.V3Block & Record<string, unknown> = { ...s.v3, captionsShown: [2, 1, 0, 3], obsShown: { 'warm.in.still': 2, ...(unknown ? { 'future.sense.x': 1 } : {}) }, folded: { '2': 1, ...(unknown ? { '777': 3 } : {}) }, walk: { day: true } as never };
  return { sim: s.sim, v3: v };
}

// ── 기기·서버(cloud-v3.test.ts와 같은 묶음 — 실제 어댑터 createLocalV3, 저장은 세이브 v3 키) ──
let clock = kst(60, 12);
const SENT = new WeakMap<Srv, { dev: string; route: string; body: string }[]>();
function fetchOf(srv: Srv, dev: string): FetchLike {
  return async (url, init = {}) => {
    const list = SENT.get(srv) ?? [];
    list.push({ dev, route: `${init.method ?? 'GET'} ${url.replace(/^.*\/api\/v1\//, '')}`, body: init.body ?? '' });
    SENT.set(srv, list);
    return srv.fetch(url, init);
  };
}
function device(srv: Srv, name: string, st: S | null, kvInit?: Map<string, string>) {
  const kv = memKV();
  if (kvInit) for (const [k, v] of kvInit) kv.set(k, v);
  if (st) kv.set(v3.V3_KEYS.main, v3.serializeV3(st, clock));
  const current = () => {
    const r = kv.getString(v3.V3_KEYS.main);
    return r ? v3.parseV3(r) : null;
  };
  const local = createLocalV3({ kv, current, write: (s) => (kv.set(v3.V3_KEYS.main, v3.serializeV3(s, ++clock)), true) });
  const auth = srv.authFor(name);
  const deps: TaskDeps = { api: createCloudApi({ fetch: fetchOf(srv, name), base: 'https://api.test', auth, timeoutMs: 200 }), auth, kv, sha256: sha, now: () => clock, local };
  return { name, kv, deps, current, set: (s: S) => kv.set(v3.V3_KEYS.main, v3.serializeV3(s, ++clock)) };
}
type Dev = ReturnType<typeof device>;
/** OS 백업 복원으로 옮겨 온 두 번째 기기: 세이브·맡겨 두기 기록은 따라오고, 같은 로그인을 쓴다(c13World 'clone'과 같은 길) — 같은 계정 두 작성자 */
function cloneOf(srv: Srv, a: Dev, name: string): Dev {
  srv.copySession(a.name, name);
  return device(srv, name, null, a.kv.m);
}

/** 본문(올리는 꼴)·원문(기기 꼴) → 상태. 못 읽으면 null */
const readBody = (b: string): S | null => {
  try {
    return v3.parseUploadV3(b);
  } catch {
    return null;
  }
};
const readRaw = (b: string): S | null => {
  try {
    return v3.parseV3(b);
  } catch {
    return null;
  }
};

// ── 몽망이 지문과 '머리' 추적 ──
const sameCreature = (a: S, b: S) => v3.sameCreatureV3(a, b);
interface Fp { name: string | null; cards: number; senses: string[]; slept: number; ire: (number | null)[]; final: number | null }
const fp = (s: S): Fp => ({ name: s.sim.name?.text ?? null, cards: s.sim.cards.length, senses: s.v3.words.map((w) => w.sense), slept: s.v3.life.slept, ire: s.v3.life.snapshots.map((x) => x?.night ?? null), final: s.v3.life.final?.night ?? null });
/** p가 h를 담는가: 같은 몽망이, 이름 같음, 카드·이레·말(앞부분 일치)이 줄지 않음 */
function covers(p: S, h: S): boolean {
  if (!sameCreature(p, h)) return false;
  const a = fp(p);
  const b = fp(h);
  if (a.name !== b.name || a.cards < b.cards || a.slept < b.slept) return false;
  if (b.senses.length > a.senses.length || b.senses.some((x, i) => a.senses[i] !== x)) return false;
  if (b.ire.some((n, i) => n !== null && a.ire[i] !== n) || (b.final !== null && a.final !== b.final)) return false;
  return true;
}

/** 지금 어딘가에 남아 있는 모든 상태: 기기 본·preRestore·parked·서버 본·서버 conflict 칸 */
function places(srv: Srv, devs: Dev[], owner: string): { where: string; s: S }[] {
  const out: { where: string; s: S }[] = [];
  for (const d of devs) {
    const m = d.kv.getString(v3.V3_KEYS.main);
    const s = m ? readRaw(m) : null;
    if (s) out.push({ where: `${d.name}.main`, s });
    const pre = readPreRestore(d.kv, clock);
    const ps = pre ? readRaw(pre.raw) : null;
    if (ps) out.push({ where: `${d.name}.preRestore`, s: ps });
    for (const p of readParkedList(d.kv, clock)) {
      const x = readRaw(p.raw);
      if (x) out.push({ where: `${d.name}.parked`, s: x });
    }
  }
  const pk = srv.peek(owner);
  if (pk?.save) {
    const x = readBody(pk.save.body);
    if (x) out.push({ where: 'server.save', s: x });
  }
  for (const c of pk?.conflicts ?? []) {
    const x = readBody(c.body);
    if (x) out.push({ where: 'server.conflict', s: x });
  }
  return out;
}

/** 시나리오 한 판의 장부: 머리를 모으고 매 걸음 뒤 (가)(나)를 본다 */
function ledger(srv: Srv, devs: Dev[], owner: string, origin: S) {
  const heads: { label: string; s: S }[] = [];
  const sentSeen = { n: 0 };
  return {
    head(label: string, s: S) {
      heads.push({ label, s });
    },
    check(step: string) {
      const here = places(srv, devs, owner);
      for (const h of heads) {
        const hit = here.find((p) => covers(p.s, h.s));
        expect(hit, `${step}: 머리 '${h.label}'(말 ${h.s.v3.words.length}·카드 ${h.s.sim.cards.length}·이름 ${h.s.sim.name?.text ?? '-'})가 어디에도 없다. 남은 곳: ${here.map((p) => `${p.where}[말${p.s.v3.words.length}]`).join(' ')}`).toBeDefined();
      }
      // 기기 본(있다면)은 늘 이 몽망이이고 이름·씨앗이 그대로다 — 번갈아 쓰기에서 몽망이가 바뀌거나 이름이 지워지지 않는다
      for (const d of devs) {
        const cur = d.current();
        if (!cur || !sameCreature(cur, origin)) continue;
        expect(cur.sim.name?.text ?? null, `${step}: ${d.name} 이름`).toBe(origin.sim.name?.text ?? null);
        expect(cur.sim.birth.seed, `${step}: ${d.name} 씨앗`).toBe(origin.sim.birth.seed);
      }
      // (나) 이번 걸음에 새로 나간 맡기기 요청: 허용 목록 안, 기기 전용 칸 0
      const sent = SENT.get(srv) ?? [];
      for (const l of sent.slice(sentSeen.n)) {
        if (l.route !== 'PUT saves/main' && l.route !== 'POST saves/main/conflicts') continue;
        const body = (JSON.parse(l.body) as { body: string }).body;
        expect(v3.checkUploadBodyV3(body), `${step}: ${l.dev} ${l.route} 본문 검사`).toEqual({ kind: 'ok' });
        const block = (JSON.parse(body) as { v3: Record<string, unknown> }).v3;
        for (const f of v3.V3_DEVICE_ONLY_FIELDS) expect(Object.keys(block), `${step}: ${l.dev}가 기기 전용 칸 ${f}을 올렸다`).not.toContain(f);
        expect(Object.keys(block).sort()).toEqual([...v3.V3_WIRE_KEYS].sort());
        expect(body).not.toContain('future.sense.x'); // 모르는 키(기기 칸 안)도 서버로 새지 않는다
        expect(body).not.toContain('"777"');
      }
      sentSeen.n = sent.length;
    },
  };
}

async function recoverOnto(srv: Srv, a: Dev, b: Dev, owner: string) {
  const en = (await runTask({ t: 'enable' }, a.deps)) as { r: string; code: string };
  expect(en.r).toBe('enabled');
  const target = readRecord(a.kv)!.creature!;
  expect(await runTask({ t: 'recover', code: en.code, target }, b.deps)).toMatchObject({ r: 'recovered' });
  void owner;
  return target;
}
type Pick = { rev: number; sha: string };
async function pullServer(dev: Dev, why: 'restore' | 'conflict'): Promise<TaskResult> {
  const cmp = await runTask({ t: 'fetch', why }, dev.deps);
  expect(cmp.r).toBe('compare');
  return runTask({ t: 'takeServer', server: (cmp as { pick: Pick }).pick }, dev.deps);
}
/** 서버 본이 이 기기가 마지막으로 맞춘 것보다 앞서 있으면 서버 본으로 이어 간다(넘겨받기 — 앱은 열 때 끌어오지 않고 사용자가 '서버 본 고르기'로 한다) */
async function catchUp(srv: Srv, dev: Dev, owner: string): Promise<void> {
  const rev = srv.peek(owner)?.save?.rev ?? null;
  if (rev === null || readRecord(dev.kv)?.rev === rev) return;
  expect(await pullServer(dev, 'conflict'), `${dev.name} 넘겨받기`).toEqual({ r: 'synced' });
}
async function keepMine(dev: Dev, why: 'restore' | 'conflict'): Promise<TaskResult> {
  const cmp = await runTask({ t: 'fetch', why }, dev.deps);
  expect(cmp.r).toBe('compare');
  return runTask({ t: 'keepLocal', server: (cmp as { pick: Pick }).pick, why, park: why === 'restore' }, dev.deps);
}

// ─────────────────────────────────────────────────────────────────────────────
describe('Q9 ① 두 기기 번갈아 쓰기 — 몽망이 유지·기기 전용 칸 0·모르는 키 보존', () => {
  it.each(SEEDS)('시드 %i', async (seed) => {
    const r = rng(seed);
    const srv = createFakeServer(sha, seed);
    const origin = withDeviceOnly(named(lived(2 + Math.floor(r() * 4), 0x1000 + seed, { touch: r() < 0.5 }), `몽${seed}`));
    expect(origin.sim.name?.text).toBe(`몽${seed}`); // 이름이 실제로 있어야 지키는 시험이 의미가 있다
    const A = device(srv, 'A', origin);
    const L0 = origin;
    expect(await runTask({ t: 'enable' }, A.deps)).toMatchObject({ r: 'enabled' });
    const B = cloneOf(srv, A, 'B');
    const L = ledger(srv, [A, B], 'A', L0);
    L.head('A 시작', origin);
    L.check('복원 직후');
    // 복원한 기기 본: 이름·씨앗·카드·말·이레가 A와 같다
    expect(fp(B.current()!)).toEqual(fp(origin));
    let nextDay = origin.sim.dayIndex + 1;
    const devs = [A, B];
    for (let round = 0; round < 4; round++) {
      const x = devs[round % 2]!;
      await catchUp(srv, x, 'A');
      const lives = 1 + Math.floor(r() * 2);
      let st = x.current()!;
      for (let k = 0; k < lives; k++) st = day(st, nextDay++, { who: round });
      x.set(st);
      L.head(`${x.name} 라운드${round}`, st);
      expect(await runTask({ t: 'sync' }, x.deps), `라운드 ${round}`).toEqual({ r: 'synced' });
      L.check(`라운드 ${round}`);
      // 같은 몽망이로 서버 본을 이어 받은 기기는 앞서 쌓은 기기 전용 칸(모르는 키 포함)을 잃지 않는다
      const cur = x.current()!;
      expect(cur.v3.obsShown, `라운드 ${round} obsShown`).toMatchObject({ 'warm.in.still': 2, 'future.sense.x': 1 });
      expect(cur.v3.folded, `라운드 ${round} folded`).toMatchObject({ '2': 1 });
    }
    // 마지막 상태: 두 기기 모두 같은 말·이레로 만난다(서버 본이 가장 앞선 본)
    const last = devs[3 % 2]!;
    await runTask({ t: 'sync' }, last.deps);
    const server = readBody(srv.peek('A')!.save!.body)!;
    expect(fp(server).senses.length).toBeGreaterThanOrEqual(fp(origin).senses.length);
    expect(fp(server).name).toBe(`몽${seed}`);
  });
});

describe('Q9 ② 409 충돌 → 나란히 고르기(서버 본/이 기기를 시드로 고름)', () => {
  it.each(SEEDS)('시드 %i', async (seed) => {
    const r = rng(seed + 1000);
    const srv = createFakeServer(sha, seed);
    const origin = withDeviceOnly(named(lived(2 + Math.floor(r() * 3), 0x2000 + seed), `이름${seed}`));
    const A = device(srv, 'A', origin);
    expect(await runTask({ t: 'enable' }, A.deps)).toMatchObject({ r: 'enabled' });
    const B = cloneOf(srv, A, 'B');
    const L = ledger(srv, [A, B], 'A', origin);
    L.head('시작', origin);
    L.check('시작');
    let day0 = origin.sim.dayIndex + 1;
    for (let round = 0; round < 3; round++) {
      // 두 기기가 서로 모르고 각자 하루(이상) 더 산다 → 한쪽이 먼저 맡기고, 다른 쪽은 409
      const sa = day(A.current()!, day0, { who: 1, touch: r() < 0.5 });
      const sb = day(B.current()!, day0, { who: 2 });
      day0++;
      A.set(sa);
      B.set(sb);
      L.head(`A r${round}`, sa);
      L.head(`B r${round}`, sb);
      const [first, second] = r() < 0.5 ? [A, B] : [B, A];
      expect(await runTask({ t: 'sync' }, first.deps)).toEqual({ r: 'synced' });
      const res = await runTask({ t: 'sync' }, second.deps);
      expect(res, `라운드 ${round}: 늦은 쪽은 409 → 충돌`).toEqual({ r: 'conflict' });
      L.check(`라운드 ${round} 충돌 직후(고르기 전)`);
      const takeServer = r() < 0.5;
      const done = takeServer ? await pullServer(second, 'conflict') : await keepMine(second, 'conflict');
      expect(done, `라운드 ${round} ${takeServer ? '서버 본' : '이 기기'}`).toEqual({ r: 'synced' });
      L.check(`라운드 ${round} ${takeServer ? '서버 본' : '이 기기'} 고른 뒤`);
      // 이 기기 본이든 서버 본이든 이름·씨앗·카드 장수(이름 칸 포함)는 이어진다
      const cur = second.current()!;
      expect(cur.sim.name?.text).toBe(`이름${seed}`);
      expect(cur.sim.cards.length).toBeGreaterThanOrEqual(origin.sim.cards.length);
      // 쌓이기만: 모은 뒤 공방은 줄지 않는다
      expect(cur.v3.pantry.meal.length).toBeGreaterThanOrEqual(origin.v3.pantry.meal.length);
      // 진 쪽은 서로를 따라잡는다: 다른 기기는 다음 라운드 시작 전에 서버 본을 받는다
      const other = second === A ? B : A;
      await catchUp(srv, other, 'A');
      L.check(`라운드 ${round} 따라잡기`);
    }
  });
});

describe('Q9 ③ 되찾기(새 기기) + 되돌리기', () => {
  it.each(SEEDS)('시드 %i', async (seed) => {
    const r = rng(seed + 2000);
    const srv = createFakeServer(sha, seed);
    const origin = withDeviceOnly(named(lived(3 + Math.floor(r() * 4), 0x3000 + seed, { touch: true }), `먹${seed}`));
    // 되찾는 기기 C는 이미 다른 몽망이를 키우는 중(앞 본이 사라지면 안 된다)
    const mine = r() < 0.7 ? withDeviceOnly(named(lived(1 + Math.floor(r() * 3), 0x7000 + seed, { who: 5 } as never), `다른${seed}`)) : null;
    const A = device(srv, 'A', origin);
    const C = device(srv, 'C', mine);
    const L = ledger(srv, [A, C], 'A', origin);
    L.head('A', origin);
    if (mine) L.head('C 앞 몽망이', mine);
    await recoverOnto(srv, A, C, 'A');
    L.check('되찾기 직후(고르기 전)');
    const cmp = (await runTask({ t: 'fetch', why: 'restore' }, C.deps)) as { r: string; pick: Pick };
    expect(cmp.r).toBe('compare');
    const pickServer = !mine || r() < 0.7;
    const done = pickServer
      ? await runTask({ t: 'takeServer', server: cmp.pick }, C.deps)
      : await runTask({ t: 'keepLocal', server: cmp.pick, why: 'restore', park: true }, C.deps);
    expect(done).toEqual({ r: 'synced' });
    L.check(pickServer ? '서버 본 고름' : '이 기기 고름(되찾은 본은 parked)');
    if (pickServer) {
      expect(fp(C.current()!)).toEqual(fp(origin)); // 이름·카드·말·이레가 A와 같다
      if (mine) {
        // 되돌리기 = 맞바꾸기 — 앞 몽망이가 돌아오고, 되찾은 몽망이는 칸으로 간다(양쪽 모두 유실 0)
        expect(await runTask({ t: 'revert' }, C.deps)).toEqual({ r: 'reverted' });
        L.check('되돌린 뒤');
        expect(C.current()!.sim.name?.text).toBe(`다른${seed}`);
        expect(readRaw(readPreRestore(C.kv, clock)!.raw)!.sim.name?.text).toBe(`먹${seed}`);
        expect(await runTask({ t: 'revert' }, C.deps)).toEqual({ r: 'reverted' }); // 다시 맞바꾸기
        L.check('다시 되돌린 뒤');
        expect(C.current()!.sim.name?.text).toBe(`먹${seed}`);
      }
    }
    // 서버 본은 끝까지 A의 몽망이를 담는다 — 이 기기를 골라 서버 본이 바뀌었으면 A의 본은 서버 conflict 칸 또는 기기 parked 칸에 있다(L.check가 본다)
    if (pickServer) expect(fp(readBody(srv.peek('A')!.save!.body)!).name).toBe(`먹${seed}`);
  });
});

describe('Q9 ④ 미래 버전 세이브 — 읽지도 덮지도 않고, 아무것도 잃지 않는다', () => {
  const bump = (json: string) => {
    const o = JSON.parse(json) as { v3: { version: number } };
    o.v3.version = v3.V3_VERSION + 1;
    return JSON.stringify(o);
  };
  it.each(SEEDS)('시드 %i', async (seed) => {
    const r = rng(seed + 3000);
    const srv = createFakeServer(sha, seed);
    const origin = withDeviceOnly(named(lived(2 + Math.floor(r() * 4), 0x4000 + seed), `새${seed}`));
    const kind = seed % 3;
    if (kind === 0) {
      // 이 기기의 세이브가 새 판(롤백): 읽기·쓰기·맡기기 모두 원문을 건드리지 않는다
      const A = device(srv, 'A', origin);
      expect(await runTask({ t: 'enable' }, A.deps)).toMatchObject({ r: 'enabled' });
      const futureRaw = bump(A.kv.getString(v3.V3_KEYS.main)!);
      A.kv.set(v3.V3_KEYS.main, futureRaw);
      const rd = v3.readSaveV3(A.kv);
      expect(rd).toMatchObject({ state: null, futureVersion: true });
      expect(v3.writeSaveV3(A.kv, origin, clock + 1).ok).toBe(false);
      const putsBefore = (SENT.get(srv) ?? []).filter((l) => l.route.startsWith('PUT')).length;
      const res = await runTask({ t: 'sync' }, A.deps);
      expect(res.r).toBe('synced'); // 보류(조용히 멈춤)로 끝난다 — 실패 화면 없음
      expect(readRecord(A.kv)?.held, '새 판 기기 본은 올리지 않고 보류(shape)').toBe('shape');
      expect(A.kv.getString(v3.V3_KEYS.main), '새 판 기기 원문은 그대로').toBe(futureRaw);
      expect((SENT.get(srv) ?? []).filter((l) => l.route.startsWith('PUT')).length, '새 판 기기 본은 올리지 않는다').toBe(putsBefore);
      // 서버에 있던 이 몽망이는 그대로
      expect(fp(readBody(srv.peek('A')!.save!.body)!).name).toBe(`새${seed}`);
    } else {
      // 서버 본이 새 판(다른 기기의 새 앱이 올림): 옛 앱은 못 읽는다 — 고를 수 없고, 어느 쪽도 사라지지 않는다
      const A = device(srv, 'A', origin);
      const B = device(srv, 'B', kind === 1 ? null : named(lived(2, 0x5000 + seed, { who: 3 }), `기존${seed}`));
      const L = ledger(srv, [A, B], 'A', origin);
      L.head('A', origin);
      if (kind === 2) L.head('B 앞 몽망이', B.current()!);
      await recoverOnto(srv, A, B, 'A');
      const futureBody = bump(srv.peek('A')!.save!.body);
      await srv.putFromElsewhere('A', futureBody);
      const cmp = (await runTask({ t: 'fetch', why: 'restore' }, B.deps)) as { r: string; server: { state: unknown }; pick: Pick };
      expect(cmp.r).toBe('compare');
      expect(cmp.server.state, '새 판 서버 본은 옛 앱이 열어 보지 않는다').toBeNull();
      const bBefore = B.kv.getString(v3.V3_KEYS.main);
      const take = await runTask({ t: 'takeServer', server: cmp.pick }, B.deps);
      expect(take.r, '새 판 본으로는 이어 가지 않는다').not.toBe('synced');
      expect(B.kv.getString(v3.V3_KEYS.main), 'B 기기 본은 그대로').toBe(bBefore);
      L.check('새 판 서버 본을 만난 뒤');
      // 서버의 새 판 본은 아직 서버에 있거나(save) 밀려나도 conflict 칸에 있다
      const sv = srv.peek('A')!;
      expect([sv.save?.body, ...sv.conflicts.map((c) => c.body)]).toContain(futureBody);
      // 이 기기를 골라도(키우던 본을 맡김) 새 판 본은 서버 conflict 칸·parked 칸으로 남는다
      if (bBefore) {
        const kept = await runTask({ t: 'keepLocal', server: cmp.pick, why: 'restore', park: true }, B.deps);
        if (kept.r === 'synced') {
          const sv2 = srv.peek('A')!;
          const inConflicts = sv2.conflicts.some((c) => c.body === futureBody);
          const inParked = readParkedList(B.kv, clock).some((p) => p.raw === futureBody);
          expect(inConflicts || inParked, '밀려난 새 판 본이 어디에도 없다').toBe(true);
        }
        L.check('이 기기 고른 뒤');
      }
    }
  });
});

describe('Q9 모르는 키 보존(앞으로 호환)', () => {
  it.each(SEEDS)('시드 %i: 읽고 쓰기·맡기기 단순 왕복에서 obsShown·folded·블록의 모르는 키가 그대로', async (seed) => {
    const r = rng(seed + 4000);
    const extra = { future: { a: seed, list: [1, 2, 3] } };
    const base = withDeviceOnly(lived(2 + Math.floor(r() * 3), 0x6000 + seed));
    const s: S = { sim: base.sim, v3: { ...base.v3, ...extra } as v3.V3Block };
    // 기기 세이브 왕복
    const raw = v3.serializeV3(s, clock);
    const back = v3.parseV3(raw);
    expect(back.v3.obsShown).toEqual(s.v3.obsShown);
    expect(back.v3.folded).toEqual(s.v3.folded);
    expect((back.v3 as unknown as Record<string, unknown>).future).toEqual(extra.future);
    const again = v3.serializeV3(back, clock);
    expect(v3.serializeV3(v3.parseV3(again), clock)).toBe(again); // 읽고 쓰기를 거듭해도 바이트까지 같다(모르는 키 포함)
    expect(JSON.parse(again).v3.future).toEqual(extra.future);
    // 맡기기: 모르는 키는 서버로 가지 않고, 기기 원문은 그대로
    const srv = createFakeServer(sha, seed);
    const A = device(srv, 'A', s);
    expect(await runTask({ t: 'enable' }, A.deps)).toMatchObject({ r: 'enabled' });
    const before = A.kv.getString(v3.V3_KEYS.main)!;
    expect(await runTask({ t: 'sync' }, A.deps)).toEqual({ r: 'synced' });
    expect(A.kv.getString(v3.V3_KEYS.main)).toBe(before);
    const up = srv.peek('A')!.save!.body;
    expect(up).not.toContain('future');
    expect(up).not.toContain('obsShown');
    expect(up).not.toContain('folded');
    // 같은 몽망이를 서버 본으로 이어 가면(충돌 → 서버 본) 기기 전용 칸의 모르는 키(obsShown·folded)는 합쳐져 남는다
    const ahead = day(v3.parseUploadV3(up), s.sim.dayIndex + 1, { who: 4 });
    await srv.putFromElsewhere('A', v3.uploadBodyV3(ahead, ++clock));
    A.set(day(A.current()!, s.sim.dayIndex + 1, { who: 9 }));
    expect(await runTask({ t: 'sync' }, A.deps)).toEqual({ r: 'conflict' });
    expect(await pullServer(A, 'conflict')).toEqual({ r: 'synced' });
    const cur = A.current()!;
    expect(cur.v3.obsShown).toMatchObject({ 'warm.in.still': 2, 'future.sense.x': 1 });
    expect(cur.v3.folded).toMatchObject({ '2': 1, '777': 3 });
    expect(cur.v3.captionsShown).toEqual([2, 1, 0, 3]);
  });

  /** 새 앱이 쓴 세이브(v3 블록에 이 앱이 모르는 칸 future)를 가진 기기가 같은 몽망이의 서버 본으로 이어 가는 길 */
  async function takeServerWithUnknownKey() {
    const srv = createFakeServer(sha, 99);
    const base = lived(3, 0x6999);
    const s: S = { sim: base.sim, v3: { ...base.v3, future: { a: 1 } } as v3.V3Block };
    const A = device(srv, 'A', s);
    await runTask({ t: 'enable' }, A.deps);
    await srv.putFromElsewhere('A', v3.uploadBodyV3(day(v3.parseUploadV3(srv.peek('A')!.save!.body), 3), ++clock));
    A.set(day(A.current()!, 3, { who: 9 }));
    const raw = A.kv.getString(v3.V3_KEYS.main)!;
    await runTask({ t: 'sync' }, A.deps);
    expect(await pullServer(A, 'conflict')).toEqual({ r: 'synced' });
    return { A, raw };
  }
  it('같은 몽망이를 서버 본으로 이어 가면 이 기기 앞 본 원문(모르는 최상위 키 포함)은 preRestore 칸에 그대로 남는다(유실 0)', async () => {
    const { A, raw } = await takeServerWithUnknownKey();
    expect(readPreRestore(A.kv, clock)!.raw).toBe(raw);
    expect((JSON.parse(raw) as { v3: Record<string, unknown> }).v3.future).toEqual({ a: 1 });
  });
  // 결함 후보(낮음, 12-17 관찰): 서버 본은 허용 목록뿐이라 이 앱이 모르는 v3 최상위 키는 기기 본에서 사라진다 — 원문은 preRestore에 있어 되돌리면 돌아온다.
  // 고치면(adoptV3가 current의 모르는 키를 이어 받으면) 이 시험이 빨개진다 → it.fails를 it으로 바꾼다.
  it('고침(12-17 stackV3): 같은 몽망이를 서버 본으로 이어 가도 기기 본의 모르는 v3 최상위 키(future)가 기기 본에 남는다', async () => {
    const { A } = await takeServerWithUnknownKey();
    expect((A.current()!.v3 as unknown as Record<string, unknown>).future).toEqual({ a: 1 });
  });
});
