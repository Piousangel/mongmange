// 원격 문서 앞으로 호환: 서명이 맞은 문서의 모르는 칸은 건너뛰고(strip) 아는 칸은 쓴다.
// 서명은 원문 전체에 대해 먼저 하고(모르는 칸 포함), 아는 칸의 형·범위는 그대로 엄격하다. 서버가 만드는 쪽 스키마는 여전히 엄격하다.
import { contentManifestReadSchema, contentManifestSchema, motifFileReadSchema, motifFileSchema, REMOTE_FLAG_KEYS, sha256Hex } from '@mong/contract';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createContentPacks } from '../src/net/contentPacks';
import type { FetchLike } from '../src/net/http';
import { createRemoteConfig } from '../src/net/remoteConfig';
import { isoSec, makeSigner, type Signer } from './support/remoteSign';

function memKV() {
  const m = new Map<string, string>();
  return { getString: (k: string) => m.get(k), set: (k: string, v: string) => void m.set(k, v), remove: (k: string) => void m.delete(k) };
}
const DAY = 86_400_000;
const clock = Date.UTC(2026, 11, 22, 3);
let signer: Signer;
beforeAll(() => {
  signer = makeSigner('app-test');
});

let files: Map<string, string>;
const fetchFn: FetchLike = async (url) => {
  const t = files.get(url.replace('https://static.test', ''));
  if (t === undefined) return { ok: false, status: 404, text: async () => '' };
  return { ok: true, status: 200, text: async () => t };
};
let kv: ReturnType<typeof memKV>;
beforeEach(() => {
  kv = memKV();
  files = new Map();
});

// ── 원격 설정 ──
const configBody = (over: Record<string, unknown> = {}) => ({
  v: 3,
  ttlSec: 3600,
  flags: { ...Object.fromEntries(REMOTE_FLAG_KEYS.map((k) => [k, false])), cloud: true, futureFlag: true },
  rollout: {},
  minBundle: {},
  minAppBuild: { ios: 0, android: 10, futurePlatform: 99 },
  dreamUnlock: { kite: 2 },
  expiresAt: isoSec(clock + 14 * DAY),
  ...over,
});
function makeConfig() {
  return createRemoteConfig({
    kv,
    fetch: fetchFn,
    staticBase: 'https://static.test',
    keys: [signer.key],
    platform: 'android',
    appBuild: 14,
    bundleSeq: 3,
    bundled: { cloud: false },
    now: () => clock,
    random: () => 0.1,
    schedule: () => {},
  });
}

describe('원격 설정 — 모르는 칸', () => {
  it('(a)(b) 서명된 문서의 새 칸(최상위·중첩·모르는 플래그)이 있어도 받고 아는 칸 값을 쓴다', async () => {
    files.set('/config/v1.json', JSON.stringify(signer.sign('config/v1', configBody({ newTop: { a: 1 }, escape: { afterCrashes: 2, withinSec: 30, off: [], futureNested: 1 } }))));
    const rc = makeConfig();
    expect(await rc.refresh()).toBe('updated');
    expect(rc.remoteFlag('cloud')).toBe(true);
    expect(rc.dreamUnlock()).toEqual({ kite: 2 });
    expect(rc.version()).toBe(3);
  });

  it('(c) 아는 칸의 형이 틀리면 전체를 버린다', async () => {
    files.set('/config/v1.json', JSON.stringify(signer.sign('config/v1', configBody({ newTop: 1, ttlSec: 'x' }))));
    const rc = makeConfig();
    expect(await rc.refresh()).toBe('rejected');
    expect(rc.remoteFlag('cloud')).toBeUndefined();
  });

  it('(d) 서명한 뒤 모르는 칸을 더하면(원문이 달라지면) 서명 실패로 전체를 버린다', async () => {
    const doc = { ...signer.sign('config/v1', configBody()), newTop: 1 };
    files.set('/config/v1.json', JSON.stringify(doc));
    const rc = makeConfig();
    expect(await rc.refresh()).toBe('rejected');
    expect(rc.remoteFlag('cloud')).toBeUndefined();
  });
});

// ── 콘텐츠 매니페스트·모티프 파일 ──
const motif = (id: string, extra: Record<string, unknown> = {}) => ({
  schema: 1,
  id,
  zone: 'far-alone',
  family: 'sky',
  paths: [{ d: 'M0 0 L10 10', w: 1, layer: 'ink' }],
  shader: { bleed: 0.2, grain: 0.3, tone: 'night' },
  text: { ko: { title: '연', line: '연 하나가 떠 있어요', scene: '높은 하늘에 연 하나' } },
  ...extra,
});
const h8 = (t: string) => sha256Hex(t).slice(0, 8);
const entry = (text: string, extra: Record<string, unknown> = {}) => ({
  id: 'kite',
  kind: 'weekly',
  from: '2026-12-21',
  schema: 1,
  minAppBuild: 0,
  url: `/content/motifs/kite.${h8(text)}.json`,
  sha256: sha256Hex(text),
  bytes: new TextEncoder().encode(text).length,
  ...extra,
});
const manifest = (motifs: unknown[], over: Record<string, unknown> = {}) => ({ v: 1, seq: 7, motifs, revoked: [], lex: [], expiresAt: isoSec(clock + 14 * DAY), ...over });
function makePacks() {
  return createContentPacks({ kv, fetch: fetchFn, staticBase: 'https://static.test', keys: [signer.key], appBuild: 14, bundledLexVer: { ko: 1, en: 1 }, now: () => clock, escaping: () => false });
}

describe('콘텐츠 팩 — 모르는 칸', () => {
  it('(a)(b) 매니페스트(최상위·항목·escape)와 모티프 파일(최상위·중첩)의 새 칸은 건너뛰고, 아는 칸은 쓴다', async () => {
    const text = JSON.stringify(motif('kite', { newField: 1, shader: { bleed: 0.2, grain: 0.3, tone: 'night', future: 1 } }));
    files.set(entry(text).url, text);
    const m = manifest([entry(text, { futureEntryField: 'x' })], { newTop: [1], escape: { lexVer: {}, futureEsc: 1 } });
    files.set('/content/v1.json', JSON.stringify(signer.sign('content/v1', m)));
    const c = makePacks();
    await c.refresh();
    const got = c.motifs();
    expect(got.map((x) => x.id)).toEqual(['kite']);
    expect(got[0]!.shader).toEqual({ bleed: 0.2, grain: 0.3, tone: 'night' });
    expect('newField' in (got[0] as object)).toBe(false);
  });

  it('(c) 아는 칸의 형이 틀리면 매니페스트 전체를 버린다', async () => {
    const text = JSON.stringify(motif('kite'));
    files.set(entry(text).url, text);
    files.set('/content/v1.json', JSON.stringify(signer.sign('content/v1', manifest([entry(text, { bytes: 'many' })], { newTop: 1 }))));
    const c = makePacks();
    await c.refresh();
    expect(c.motifs()).toEqual([]);
  });

  it('(c) 아는 칸이 틀린 모티프 파일은 새 칸이 있어도 쓰지 않는다', async () => {
    const text = JSON.stringify(motif('kite', { newField: 1, zone: 'nowhere' }));
    files.set(entry(text).url, text);
    files.set('/content/v1.json', JSON.stringify(signer.sign('content/v1', manifest([entry(text)]))));
    const c = makePacks();
    await c.refresh();
    expect(c.motifs()).toEqual([]);
  });

  it('(d) 서명한 뒤 모르는 칸을 더하면 서명 실패로 전체를 버린다', async () => {
    const text = JSON.stringify(motif('kite'));
    files.set(entry(text).url, text);
    files.set('/content/v1.json', JSON.stringify({ ...signer.sign('content/v1', manifest([entry(text)])), newTop: 1 }));
    const c = makePacks();
    await c.refresh();
    expect(c.motifs()).toEqual([]);
  });
});

describe('contract — 읽는 쪽 느슨·만드는 쪽 엄격', () => {
  const text = JSON.stringify(motif('kite'));
  const m = manifest([entry(text, { futureEntryField: 1 })], { newTop: 1, lex: [], escape: { lexVer: {}, f: 1 } });

  it('(e) 서버가 만드는 문서 검사(contentManifestSchema·motifFileSchema)는 모르는 칸을 거부한다', () => {
    expect(contentManifestSchema.safeParse(m).success).toBe(false);
    expect(contentManifestSchema.safeParse(manifest([entry(text)])).success).toBe(true);
    expect(contentManifestSchema.safeParse(manifest([entry(text, { futureEntryField: 1 })])).success).toBe(false);
    expect(motifFileSchema.safeParse(motif('kite', { newField: 1 })).success).toBe(false);
  });

  it('읽기용은 모르는 칸을 지우고 아는 칸은 그대로 두며, 범위·교차 검사는 그대로', () => {
    const r = contentManifestReadSchema.safeParse(m);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(Object.keys(r.data).sort()).toEqual(['escape', 'expiresAt', 'lex', 'motifs', 'revoked', 'seq', 'v']);
      expect('futureEntryField' in r.data.motifs[0]!).toBe(false);
      expect(r.data.escape).toEqual({ lexVer: {} });
    }
    expect(contentManifestReadSchema.safeParse(manifest([entry(text), entry(text)])).success).toBe(false); // 같은 id 두 번
    expect(contentManifestReadSchema.safeParse(manifest([entry(text, { sha256: 'zz' })])).success).toBe(false);
    const f = motifFileReadSchema.safeParse(motif('kite', { newField: 1 }));
    expect(f.success && !('newField' in f.data)).toBe(true);
    expect(motifFileReadSchema.safeParse(motif('kite', { zone: 'nowhere' })).success).toBe(false);
  });
});
