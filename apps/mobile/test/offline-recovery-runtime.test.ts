// 오프라인 부팅·강제 종료 재시작·손상 스냅숏 복구·위젯 브릿지 예외·네트워크 단절/손상 캐시 크래시 0·R11 흔적 0 회귀 시험(apps/mobile).
import { SAVE_KEYS, v3, type KV } from '@mong/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CLOUD_KEY,
  CLOUD_V2_ARCHIVE_KEY,
  PARKED_KEY,
  PRE_RESTORE_KEY,
  RECOVERING_KEY,
  UNCONFIRMED_DELETE_KEY,
  readCloudV2Archive,
  readParkedList,
  readPreRestore,
  readRecord,
  readRecovering,
  readUnconfirmedDelete,
} from '../src/cloud/record';
import { setFeature } from '../src/features';
import { CRISIS_SESSION_INITIAL, onCrisisInterpretation } from '../src/game/crisisFlow';
import {
  __configureForTest,
  boot,
  devReset,
  devRestartV3,
  dispatch,
  getSnapshot,
  getV3,
  install,
  now,
  readBusyOpenNow,
  saveBusyOpenNow,
  tzOffsetNow,
} from '../src/game/store';
import { A11Y_GRIND_MS, handoverEvent } from '../src/game/v3Flow';
import { setLanguagePref, t as tr } from '../src/i18n';
import type { FetchLike } from '../src/net/http';
import { createPingClient, NET_KEYS, type PingContext } from '../src/net/ping';
import { CONFIG_KEYS, createRemoteConfig } from '../src/net/remoteConfig';
import { createSupabaseAuth, SESSION_KEY } from '../src/net/supabaseAuth';

const mockPlatform = vi.hoisted(() => ({ OS: 'ios' as 'ios' | 'android' | 'web' }));
vi.mock('react-native', () => ({ Platform: mockPlatform }));

const { createWidgetSync, widgetValueOf } = await import('../src/widget/sync');
const { readAndroidWidgetValue, writeWidgetValue } = await import('../src/widget/value');

const KST_NOON = Date.UTC(2026, 10, 25, 3, 0);
const H = 3_600_000;

function memKV(): KV & { m: Map<string, string>; failRead: boolean; failWrite: boolean; failRemove: boolean } {
  const m = new Map<string, string>();
  const kv = {
    m,
    failRead: false,
    failWrite: false,
    failRemove: false,
    getString: (k: string) => {
      if (kv.failRead) throw new Error('EIO');
      return m.get(k);
    },
    set: (k: string, v: string) => {
      if (kv.failWrite) throw new Error('ENOSPC');
      m.set(k, v);
    },
    remove: (k: string) => {
      if (kv.failRemove) throw new Error('EACCES');
      m.delete(k);
    },
  };
  return kv;
}

const offlineFetch: FetchLike = async () => {
  throw new TypeError('Network request failed');
};

let t = KST_NOON;
let kv = memKV();

beforeEach(() => {
  t = KST_NOON;
  kv = memKV();
  setFeature('conceptV3', true);
  setLanguagePref('ko');
  __configureForTest({ kv, now: () => t });
});

afterEach(() => {
  setFeature('conceptV3', null);
  setLanguagePref('system');
  vi.restoreAllMocks();
});

const reboot = () => {
  __configureForTest({ kv, now: () => t });
  boot();
};

describe('오프라인 부팅·강제 종료 재시작·손상 메타/스냅숏 복구(store.ts)', () => {
  it('완전 오프라인에서 설치 → 말 건네기 → 강제 종료(goBackground 없음) → 다음 아침 재부팅 → 카드 현상 일관성', () => {
    boot();
    install({ x: 0.1, y: -0.1 });
    t += 60_000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 60_000;
    const pick = { interpretation: v3.interpretWord('행복해', 'ko'), chars: 3 };
    dispatch(handoverEvent(pick, { birthShape: false, jeong: false }));
    expect(getV3()!.v3.words).toHaveLength(1);

    // 앱이 앞에 있는 채로 강제 종료 → 다음 날 09시 오프라인 콜드 부팅
    t += 21 * H;
    reboot();

    const snap = getSnapshot();
    expect(snap.restoredFrom).toBe('main');
    expect(snap.lostSave).toBe(false);
    expect(snap.futureSave).toBe(false);
    expect(snap.state!.phase).toBe('awake');
    expect(snap.state!.pendingCard).not.toBeNull();
    expect(getV3()!.v3.life.slept).toBe(1);

    dispatch({ type: 'developCard' });
    expect(getSnapshot().state!.cards).toHaveLength(1);
    expect(kv.m.has(v3.V3_KEYS.backup)).toBe(true);
  });

  it('메타 JSON 타입 오염(devOffsetMs 문자열·배열 루트·sound null)에도 시계·부팅이 크래시하지 않는다', () => {
    boot();
    install({ x: 0, y: 0 });
    const createdAt = getSnapshot().state!.createdAt;

    const corruptMetas = [
      '[]',
      '"corrupt"',
      'null',
      '123',
      JSON.stringify({
        v: 1,
        devOffsetMs: 'oops',
        sound: null,
        notifEnabled: 'no',
        lang: 999,
        nameAsk: { count: -3, lastDay: 'bad' },
        listView: 'yes',
      }),
      '{"v":1,"devOffsetMs":1e400,"sound":{"soundEnabled":"no","hapticsEnabled":1,"masterVolume":99}}',
    ];

    for (const bad of corruptMetas) {
      kv.m.set('mong.meta', bad);
      t += 60_000;
      expect(() => reboot(), bad).not.toThrow();
      expect(getSnapshot().state?.createdAt).toBe(createdAt);
      expect(Number.isFinite(now())).toBe(true);
      expect(Number.isFinite(tzOffsetNow())).toBe(true);
      expect(getSnapshot().meta.devOffsetMs).toBe(0);
      expect(typeof getSnapshot().meta.notifEnabled).toBe('boolean');
      expect(typeof getSnapshot().meta.sound.soundEnabled).toBe('boolean');
      expect(getSnapshot().meta.sound.masterVolume).toBeGreaterThanOrEqual(0);
      expect(getSnapshot().meta.sound.masterVolume).toBeLessThanOrEqual(1);
    }
  });

  it('readBusyOpenNow는 저장소 읽기 예외·손상 JSON에서도 크래시하지 않고 초기 시드로 복구한다', () => {
    saveBusyOpenNow(3, 'tail');
    expect(readBusyOpenNow()).toEqual({ seed: 4, prev: 'tail' });

    kv.m.set('mong.busyOpen', '{broken');
    expect(readBusyOpenNow()).toEqual({ seed: 1, prev: null });

    kv.failRead = true;
    expect(() => readBusyOpenNow()).not.toThrow();
    expect(readBusyOpenNow()).toEqual({ seed: 1, prev: null });
    kv.failRead = false;
  });

  it('v3 본 스냅숏 잘림 → 백업에서 자동 복구 → 본 치유 후 다음 재시작은 main에서 복원', () => {
    boot();
    install({ x: 0, y: 0 });
    t += 60_000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 22 * H;
    reboot(); // 백업 회전 발생
    expect(kv.m.has(v3.V3_KEYS.backup)).toBe(true);

    // 본 스냅숏이 강제 종료 중 잘린 상황 시뮬레이션
    const mainBefore = kv.m.get(v3.V3_KEYS.main)!;
    kv.m.set(v3.V3_KEYS.main, mainBefore.slice(0, 80));

    t += 60_000;
    reboot();
    expect(getSnapshot().restoredFrom).toBe('backup');
    expect(getSnapshot().lostSave).toBe(false);
    expect(getSnapshot().state).not.toBeNull();
    expect(kv.m.get(v3.V3_KEYS.corrupt)).toBe(mainBefore.slice(0, 80));

    // 치유된 본으로 다음 콜드 부팅 성공
    t += 60_000;
    reboot();
    expect(getSnapshot().restoredFrom).toBe('main');
    expect(getSnapshot().state).not.toBeNull();
  });

  it('본 손상 + 백업 미래 판이면 futureSave=true로 멈추고 install()이 미래 데이터를 덮지 않는다', () => {
    boot();
    install({ x: 0, y: 0 });
    const futureV3 = kv.m.get(v3.V3_KEYS.main)!.replace(`"version":${v3.V3_VERSION}`, `"version":${v3.V3_VERSION + 1}`);
    kv.m.set(v3.V3_KEYS.main, '{"partial');
    kv.m.set(v3.V3_KEYS.backup, futureV3);

    reboot();
    expect(getSnapshot().futureSave).toBe(true);
    expect(getSnapshot().state).toBeNull();
    install({ x: 0, y: 0 });
    expect(getSnapshot().state).toBeNull();
    expect(kv.m.get(v3.V3_KEYS.backup)).toBe(futureV3);

    // v2 모드도 동일 보호
    setFeature('conceptV3', false);
    kv = memKV();
    __configureForTest({ kv, now: () => t });
    boot();
    install({ x: 0, y: 0 });
    const futureV2 = kv.m.get(SAVE_KEYS.main)!.replace('"schemaVersion":2', '"schemaVersion":99');
    kv.m.set(SAVE_KEYS.main, '{"partial');
    kv.m.set(SAVE_KEYS.backup, futureV2);
    reboot();
    expect(getSnapshot().futureSave).toBe(true);
    expect(getSnapshot().state).toBeNull();
  });
});

describe('네트워크 단절·손상 캐시/스토리지 크래시 0(ping·auth·remoteConfig·cloud/record)', () => {
  const pingCtx: PingContext = { cohortDay: '2026-11-25', dayN: 8, tzOffsetMin: 540, platform: 'ios', appVer: '1.0', lang: 'ko' };

  it('pingClient: outbox·once·retry 스키마 오염 + KV/widgetCount 예외에도 절대 던지지 않는다', async () => {
    const pkv = memKV();
    pkv.m.set(NET_KEYS.outbox, '{"not":"array"}');
    pkv.m.set(NET_KEYS.once, '123');
    pkv.m.set(NET_KEYS.retry, 'null');

    const client = createPingClient({
      kv: pkv,
      fetch: offlineFetch,
      apiBase: 'https://api.test',
      consent: () => true,
      nameTiming: () => 'A',
      widgetCount: () => {
        throw new Error('native widget error');
      },
      now: () => t,
    });

    expect(() => client.recordOpen(pingCtx)).not.toThrow();
    expect(() => client.recordNotifOk(pingCtx)).not.toThrow();
    expect(() => client.track('share_link', pingCtx)).not.toThrow();
    await expect(client.flush(pingCtx)).resolves.toBeUndefined();

    // 배열 안에 null·손상 원소가 섞여 있어도 flush 크래시 0
    pkv.m.set(NET_KEYS.outbox, JSON.stringify([null, { bad: true }, { e: 'open', dayN: 8, dims: { nt: 'A', wg: '-', moon: '0' } }]));
    pkv.m.set(NET_KEYS.retry, '{"at":1e400,"n":-5}');
    await expect(client.flush(pingCtx)).resolves.toBeUndefined();

    // KV 읽기·쓰기 모두 던져도 크래시 0
    pkv.failRead = true;
    pkv.failWrite = true;
    expect(() => client.recordOpen(pingCtx)).not.toThrow();
    expect(() => client.recordNotifOk(pingCtx)).not.toThrow();
    await expect(client.flush(pingCtx)).resolves.toBeUndefined();
  });

  it('supabaseAuth: 손상 세션·HTTP 200 "null"·오프라인 갱신 실패에서 크래시 0 및 세션 보존', async () => {
    const store = memKV();
    const nullFetch: FetchLike = async () => ({ ok: true, status: 200, text: async () => 'null' });
    const authNull = createSupabaseAuth({ fetch: nullFetch, url: 'https://sb.test', key: 'pk', store, now: () => t });

    // HTTP 200 본문이 "null"이어도 TypeError 없이 server 실패 반환
    await expect(authNull.signIn()).resolves.toEqual({ ok: false, failure: 'server' });

    // 손상된 세션 값들 → 세션 없음으로 안전 처리
    for (const bad of ['null', '[]', '{"accessToken":"","refreshToken":"r","expiresAt":9999999999999}', '{"accessToken":"a","refreshToken":"r","expiresAt":1e400}']) {
      store.m.set(SESSION_KEY, bad);
      await expect(authNull.token()).resolves.toEqual({ kind: 'none' });
    }

    // 만료된 정상 세션이 오프라인으로 갱신 실패 시 세션을 지우지 않고 unavailable(offline)
    const expiredSession = JSON.stringify({ accessToken: 'tok', refreshToken: 'ref', expiresAt: t - 1000 });
    store.m.set(SESSION_KEY, expiredSession);
    const authOff = createSupabaseAuth({ fetch: offlineFetch, url: 'https://sb.test', key: 'pk', store, now: () => t });
    await expect(authOff.token()).resolves.toEqual({ kind: 'unavailable', failure: 'offline' });
    expect(store.m.get(SESSION_KEY)).toBe(expiredSession);
  });

  it('remoteConfig: 손상된 roll·boot·escape·cache + 오프라인 상태에서 크래시 0 및 번들 기본값 유지', async () => {
    const ckv = memKV();
    ckv.m.set(CONFIG_KEYS.cache, '{"raw":"{}","fetchedAt":1e400,"maxAgeSec":-5}');
    ckv.m.set(CONFIG_KEYS.roll, '"not-object"');
    ckv.m.set(CONFIG_KEYS.boot, '{"v":1,"crashes":-9,"healthy":false}');
    ckv.m.set(CONFIG_KEYS.escape, '{"v":1e400,"flags":[]}');

    const rc = createRemoteConfig({
      kv: ckv,
      fetch: offlineFetch,
      staticBase: 'https://static.test',
      keys: [],
      platform: 'ios',
      appBuild: 1,
      bundleSeq: 1,
      bundled: { cloud: false },
      now: () => t,
      random: () => 0.5,
    });

    expect(rc.escaping()).toBe(false);
    expect(rc.remoteFlag('cloud')).toBeUndefined();
    expect(() => rc.markHealthy()).not.toThrow();
    await expect(rc.refresh({ force: true })).resolves.toBe('failed');
  });

  it('cloud/record: 부분 손상 parked 배열에서 정상 칸 보존 및 무한대/null 오염 방어', () => {
    const rkv = memKV();
    rkv.m.set(CLOUD_KEY, '{"v":1,"state":"on","rev":null,"sha":null,"syncedAt":null,"deleteTries":1e400}');
    expect(readRecord(rkv)?.deleteTries).toBe(0);

    rkv.m.set(CLOUD_KEY, '[]');
    expect(readRecord(rkv)).toMatchObject({ state: 'on', conflict: true });

    rkv.m.set(PARKED_KEY, JSON.stringify([null, { at: t - 1000, raw: 'good-save' }, { at: 'bad', raw: 'x' }, []]));
    const list = readParkedList(rkv, t);
    expect(list).toHaveLength(1);
    expect(list[0]!.raw).toBe('good-save');

    rkv.m.set(PRE_RESTORE_KEY, '{"at":1e400,"raw":"x"}');
    expect(readPreRestore(rkv, t)).toBeNull();
    rkv.m.set(CLOUD_V2_ARCHIVE_KEY, '[{"at":1e400,"raw":"x"},null,{"at":1000,"raw":"ok"}]');
    expect(readCloudV2Archive(rkv)).toEqual([{ at: 1000, raw: 'ok' }]);
    rkv.m.set(UNCONFIRMED_DELETE_KEY, 'null');
    expect(readUnconfirmedDelete(rkv)).toBeNull();
    rkv.m.set(RECOVERING_KEY, '{"at":1e400}');
    expect(readRecovering(rkv)).toBeNull();
  });
});

describe('위젯 브릿지 예외 무해화 및 R11 흔적 0(위기·초기화·재부팅 종단)', () => {
  it('writeWidgetValue·readAndroidWidgetValue는 네이티브 모듈 누락·예외·웹 환경에서 절대 던지지 않는다', () => {
    for (const os of ['ios', 'android', 'web'] as const) {
      mockPlatform.OS = os;
      expect(() => writeWidgetValue('몽망이'), os).not.toThrow();
      expect(writeWidgetValue('몽망이'), os).toBe(false);
    }
    mockPlatform.OS = 'android';
    expect(() => readAndroidWidgetValue()).not.toThrow();
    expect(readAndroidWidgetValue()).toBeUndefined();
    mockPlatform.OS = 'ios';
  });

  it('위젯 동기화: 브릿지가 예외를 던져도 앱이 죽지 않고, 초기화 시 기본 이름으로 덮어 잔여 이름을 지운다', () => {
    const written: string[] = [];
    let shouldThrow = true;
    const sync = createWidgetSync((val) => {
      if (shouldThrow) throw new Error('WidgetKit unavailable');
      written.push(val);
      return true;
    });

    boot();
    install({ x: 0, y: 0 });
    dispatch({ type: 'setName', text: '달이' });
    expect(() => sync(getSnapshot().state)).not.toThrow();
    expect(written).toEqual([]);

    shouldThrow = false;
    sync(getSnapshot().state);
    expect(written).toEqual(['달이']);

    // 위기 낱말 입력 후에도 위젯 값은 이름 그대로(위기·글자 노출 0)
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    const rawCrisis = '죽고싶어';
    const interp = v3.interpretWord(rawCrisis, 'ko');
    dispatch(handoverEvent({ interpretation: interp, chars: v3.wordChars(rawCrisis) }, { birthShape: false, jeong: false }));
    sync(getSnapshot().state);
    expect(written).toEqual(['달이']);
    expect(widgetValueOf(getSnapshot().state)).toBe('달이');

    // 초기화 후 state=null → 위젯을 기본 이름으로 덮어 이전 개인 이름 흔적 0
    devReset();
    sync(getSnapshot().state);
    expect(written).toEqual(['달이', tr('name.default')]);
    expect(written[1]).not.toBe('달이');
  });

  it('R11 종단: strong 위기 입력 → 강제 종료 재시작 → 초기화(devReset·devRestartV3) 후 잔여 스토리지·스냅숏·위젯 흔적 0', () => {
    boot();
    install({ x: 0, y: 0 });
    saveBusyOpenNow(2, 'drop');
    t += 1000;
    dispatch({ type: 'grind', durationMs: A11Y_GRIND_MS });
    t += 1000;

    const rawCrisis = '사라지고싶다';
    const interp = v3.interpretWord(rawCrisis, 'ko');
    expect(interp).toEqual({ kind: 'stay', level: 'strong' });
    const crisisMem = onCrisisInterpretation(CRISIS_SESSION_INITIAL, { interpretation: interp, dayIndex: 0 });
    expect(crisisMem.showNote).toBe(true);

    dispatch(handoverEvent({ interpretation: interp, chars: v3.wordChars(rawCrisis) }, { birthShape: false, jeong: false }));

    // 강제 종료 후 재부팅
    t += 18 * H;
    reboot();

    const afterRebootDump = [...kv.m.entries(), ['snapshot', JSON.stringify(getSnapshot())], ['upload', v3.uploadBodyV3(getV3()!, t)]]
      .map(([, v]) => v)
      .join('\n');
    expect(afterRebootDump).not.toContain(rawCrisis);
    expect(afterRebootDump).not.toMatch(/x\.stay|crisis|strong|noteShownDay|\b109\b|\b988\b/);

    // devRestartV3: v3 저장 슬롯 완전 정리
    devRestartV3();
    expect(kv.m.has(v3.V3_KEYS.main)).toBe(false);
    expect(kv.m.has(v3.V3_KEYS.backup)).toBe(false);
    expect(kv.m.has(v3.V3_KEYS.corrupt)).toBe(false);
    expect(getSnapshot().state).toBeNull();

    // devReset: 메타 및 busyOpen까지 완전 정리
    install({ x: 0, y: 0 });
    saveBusyOpenNow(5, 'yawn');
    devReset();
    expect(kv.m.has(v3.V3_KEYS.main)).toBe(false);
    expect(kv.m.has('mong.meta')).toBe(false);
    expect(kv.m.has('mong.busyOpen')).toBe(false);
    expect(getSnapshot().state).toBeNull();
  });
});
