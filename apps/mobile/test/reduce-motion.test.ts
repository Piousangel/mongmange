// OS '동작 줄이기'(Reduce Motion) 단일 진실원천화 회귀 시험.
// - 실기기(iOS/Android)에서 PARAMS.rm이 항상 false인 문제를 막기 위해 모든 화면·시트·게임 흐름이
//   render/reduceMotion(OS AccessibilityInfo + ?rm=1) 단일 저장소를 공유하고 실시간 토글을 따르는지 검증한다.
// - 초기 비동기 조회 ↔ 실시간 변경 경합, 다중 구독 참조 카운트·해제, 예외 내성, 연적 재우기 동기 락까지 확인한다.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createReduceMotionStore } from '../src/render/reduceMotionStore';

const ROOT = path.resolve(__dirname, '../../..');
const MOBILE_SRC = path.join(ROOT, 'apps/mobile/src');
const rel = (p: string) => path.relative(ROOT, p).split(path.sep).join('/');
const walkTs = (p: string): string[] =>
  statSync(p).isFile()
    ? /\.(ts|tsx)$/.test(p)
      ? [p]
      : []
    : readdirSync(p).flatMap((e) => (e === 'node_modules' ? [] : walkTs(path.join(p, e))));
const codeOnly = (src: string) =>
  src
    .split('\n')
    .map((l) => (/^\s*(\/\/|\*|\/\*)/.test(l) ? '' : l))
    .join('\n');

function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('createReduceMotionStore 런타임 동작·경합·내성', () => {
  it('초기 OS 조회가 true면 스냅숏·SharedValue 콜백·구독자를 모두 갱신하고 실시간 토글을 따른다', async () => {
    const initial = deferred<boolean>();
    const system: { emit: ((on: boolean) => void) | null } = { emit: null };
    const removed = vi.fn();
    const sharedChanges: boolean[] = [];
    const listener = vi.fn();

    const store = createReduceMotionStore({
      paramRm: false,
      isEnabled: () => initial.promise,
      subscribeSystem: (cb) => {
        system.emit = cb;
        return { remove: removed };
      },
      onValueChange: (on) => sharedChanges.push(on),
    });

    expect(store.getSnapshot()).toBe(false);
    const unsub = store.subscribe(listener);

    initial.resolve(true);
    await Promise.resolve();
    await Promise.resolve();

    expect(store.getSnapshot()).toBe(true);
    expect(sharedChanges).toEqual([true]);
    expect(listener).toHaveBeenCalledTimes(1);

    // 같은 값 반복 발행은 중복 알림을 내지 않는다
    system.emit?.(true);
    expect(sharedChanges).toEqual([true]);
    expect(listener).toHaveBeenCalledTimes(1);

    // 실행 중 OS에서 동작 줄이기를 끄고 다시 켜면 즉시 반영
    system.emit?.(false);
    expect(store.getSnapshot()).toBe(false);
    expect(sharedChanges).toEqual([true, false]);
    expect(listener).toHaveBeenCalledTimes(2);

    system.emit?.(true);
    expect(store.getSnapshot()).toBe(true);
    expect(sharedChanges).toEqual([true, false, true]);
    expect(listener).toHaveBeenCalledTimes(3);

    unsub();
    expect(removed).toHaveBeenCalledTimes(1);
  });

  it('초기 isEnabled 응답보다 실시간 reduceMotionChanged가 먼저 오면 늦은 초기 응답이 최신 값을 덮어쓰지 않는다', async () => {
    const slowInitial = deferred<boolean>();
    const system: { emit: ((on: boolean) => void) | null } = { emit: null };
    const sharedChanges: boolean[] = [];

    const store = createReduceMotionStore({
      paramRm: false,
      isEnabled: () => slowInitial.promise,
      subscribeSystem: (cb) => {
        system.emit = cb;
        return { remove: () => undefined };
      },
      onValueChange: (on) => sharedChanges.push(on),
    });

    const stop = store.start();
    system.emit?.(true);
    expect(store.getSnapshot()).toBe(true);

    // 늦게 도착한 초기 false 응답은 무시된다
    slowInitial.resolve(false);
    await Promise.resolve();
    await Promise.resolve();

    expect(store.getSnapshot()).toBe(true);
    expect(sharedChanges).toEqual([true]);
    stop();
  });

  it('구독 해제 이후 도착한 초기 조회·OS 이벤트는 무시되고, 다중 구독은 참조 카운트로 하나의 OS 리스너를 공유한다', async () => {
    const d1 = deferred<boolean>();
    const d2 = deferred<boolean>();
    const queries = [d1.promise, d2.promise];
    let queryCount = 0;
    let subCount = 0;
    const removed = vi.fn();
    const system: { lastCb: ((on: boolean) => void) | null } = { lastCb: null };

    const store = createReduceMotionStore({
      paramRm: false,
      isEnabled: () => queries[queryCount++] ?? Promise.resolve(false),
      subscribeSystem: (cb) => {
        subCount++;
        system.lastCb = cb;
        return { remove: removed };
      },
    });

    const stopA = store.start();
    const stopB = store.start();
    expect(subCount).toBe(1);
    expect(queryCount).toBe(1);

    // 중복 해제 호출은 다른 활성 구독의 참조 카운트를 깎지 않는다
    stopA();
    stopA();
    expect(removed).toHaveBeenCalledTimes(0);

    stopB();
    expect(removed).toHaveBeenCalledTimes(1);

    // 해제 뒤 늦게 도착한 d1·유령 콜백은 모두 무시
    const staleCb = system.lastCb;
    d1.resolve(true);
    await Promise.resolve();
    await Promise.resolve();
    staleCb?.(true);
    expect(store.getSnapshot()).toBe(false);

    // 다시 시작하면 OS 리스너를 새로 붙이고 최신 OS 상태를 읽는다
    const stopC = store.start();
    expect(subCount).toBe(2);
    expect(queryCount).toBe(2);
    d2.resolve(true);
    await Promise.resolve();
    await Promise.resolve();
    expect(store.getSnapshot()).toBe(true);
    stopC();
  });

  it('웹 캡처 강제 스위치(paramRm=true)가 켜져 있으면 OS가 false여도 항상 true이고 불필요한 알림이 없다', async () => {
    const system: { emit: ((on: boolean) => void) | null } = { emit: null };
    const onChange = vi.fn();
    const listener = vi.fn();

    const store = createReduceMotionStore({
      paramRm: true,
      isEnabled: () => Promise.resolve(false),
      subscribeSystem: (cb) => {
        system.emit = cb;
        return { remove: () => undefined };
      },
      onValueChange: onChange,
    });

    expect(store.getSnapshot()).toBe(true);
    const unsub = store.subscribe(listener);
    await Promise.resolve();
    await Promise.resolve();
    system.emit?.(false);
    system.emit?.(true);

    expect(store.getSnapshot()).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
    unsub();
  });

  it('OS 조회 거부·동기 예외·구독 해제 예외가 발생해도 죽지 않는다', async () => {
    const store = createReduceMotionStore({
      paramRm: false,
      isEnabled: () => Promise.reject(new Error('bridge unavailable')),
      subscribeSystem: () => {
        throw new Error('listener unsupported');
      },
    });

    const stop = store.start();
    await Promise.resolve();
    await Promise.resolve();
    expect(store.getSnapshot()).toBe(false);
    expect(() => stop()).not.toThrow();
  });
});

describe('render/reduceMotion 브릿지 · 전 화면 단일 진실원천 정적 회귀 가드', () => {
  it('render/reduceMotion은 AccessibilityInfo 초기값·변경 이벤트를 reduceMotion SharedValue와 isReduceMotion에 동기화한다', async () => {
    vi.resetModules();
    const system: { onChanged: ((on: boolean) => void) | null } = { onChanged: null };
    const remove = vi.fn();
    vi.doMock('react-native', () => ({
      Platform: { OS: 'ios' },
      AccessibilityInfo: {
        isReduceMotionEnabled: () => Promise.resolve(true),
        addEventListener: (_event: string, cb: (on: boolean) => void) => {
          system.onChanged = cb;
          return { remove };
        },
      },
    }));
    vi.doMock('react-native-reanimated', () => ({
      makeMutable: <T,>(value: T) => ({ value }),
      useFrameCallback: () => undefined,
    }));

    const mod = await import('../src/render/reduceMotion');
    expect(mod.reduceMotion.value).toBe(false);
    expect(mod.isReduceMotion()).toBe(false);

    const stop = mod.startReduceMotionSync();
    await Promise.resolve();
    await Promise.resolve();

    expect(mod.reduceMotion.value).toBe(true);
    expect(mod.isReduceMotion()).toBe(true);
    expect(system.onChanged).not.toBeNull();

    // 실행 중 OS 동작 줄이기 끔 → SharedValue·동기 조회 즉시 false
    system.onChanged?.(false);
    expect(mod.reduceMotion.value).toBe(false);
    expect(mod.isReduceMotion()).toBe(false);

    // 다시 켬 → 즉시 true
    system.onChanged?.(true);
    expect(mod.reduceMotion.value).toBe(true);
    expect(mod.isReduceMotion()).toBe(true);

    stop();
    expect(remove).toHaveBeenCalledTimes(1);

    vi.doUnmock('react-native');
    vi.doUnmock('react-native-reanimated');
    vi.resetModules();
  });

  it('AccessibilityInfo가 없는 부분 mock 환경에서도 import·동기화 시작이 예외를 던지지 않는다', async () => {
    vi.resetModules();
    vi.doMock('react-native', () => ({ Platform: { OS: 'web' } }));
    vi.doMock('react-native-reanimated', () => ({
      makeMutable: <T,>(value: T) => ({ value }),
      useFrameCallback: () => undefined,
    }));

    const mod = await import('../src/render/reduceMotion');
    const stop = mod.startReduceMotionSync();
    await Promise.resolve();
    expect(mod.reduceMotion.value).toBe(false);
    expect(mod.isReduceMotion()).toBe(false);
    expect(() => stop()).not.toThrow();

    vi.doUnmock('react-native');
    vi.doUnmock('react-native-reanimated');
    vi.resetModules();
  });

  it('PARAMS.rm·AccessibilityInfo.isReduceMotionEnabled·reduceMotionChanged 직접 참조는 render/reduceMotion.ts 한 곳뿐이다', () => {
    const allFiles = [...walkTs(MOBILE_SRC), path.join(ROOT, 'apps/mobile/App.tsx')];
    const directParamRm = allFiles
      .filter((f) => /\bPARAMS\.rm\b/.test(codeOnly(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(directParamRm).toEqual(['apps/mobile/src/render/reduceMotion.ts']);

    const directOsRm = allFiles
      .filter((f) => /\b(isReduceMotionEnabled|reduceMotionChanged)\b/.test(codeOnly(readFileSync(f, 'utf8'))))
      .map(rel);
    expect(directOsRm).toEqual(['apps/mobile/src/render/reduceMotion.ts']);
  });

  it('App.tsx·GameApp.tsx가 부팅 시 OS 동작 줄이기 구독을 시작하고, 모든 애니메이션 화면·시트가 모듈 상수 RM 없이 reduceMotion을 읽는다', () => {
    const app = readFileSync(path.join(ROOT, 'apps/mobile/App.tsx'), 'utf8');
    expect(app).toContain('useSyncReduceMotion()');

    const gameApp = readFileSync(path.join(MOBILE_SRC, 'game/GameApp.tsx'), 'utf8');
    expect(gameApp).toContain('useSyncReduceMotion()');
    expect(gameApp).toContain('reduceMotion: isReduceMotion()');
    expect(gameApp).toContain('rm: isReduceMotion()');
    // 연적 재우기(onSleep)는 비동기 isReduceMotionEnabled().then() 없이 동기 isReduceMotion()으로 바로 releasing.current 락을 잡는다
    const sleepStart = gameApp.indexOf('onSleep: () => {');
    const sleepEnd = gameApp.indexOf('onPet: (', sleepStart);
    expect(sleepStart).toBeGreaterThan(-1);
    expect(sleepEnd).toBeGreaterThan(sleepStart);
    const sleepSection = gameApp.slice(sleepStart, sleepEnd);
    expect(sleepSection).toContain('reduceMotion: isReduceMotion()');
    expect(sleepSection).not.toContain('isReduceMotionEnabled');
    expect(sleepSection).not.toContain('.then(');

    const targets = [
      'screens/IntroScreen.tsx',
      'screens/GameHome.tsx',
      'screens/MorningScreen.tsx',
      'screens/IreMorning.tsx',
      'screens/NameSheet.tsx',
      'screens/NoteSheet.tsx',
      'screens/InkSticks.tsx',
      'screens/StrokeScreen.tsx',
      'screens/HomeScreen.tsx',
      'ui/BottomSheet/BottomSheet.tsx',
    ];
    for (const relPath of targets) {
      const src = codeOnly(readFileSync(path.join(MOBILE_SRC, relPath), 'utf8'));
      expect(src, `${relPath}는 render/reduceMotion을 import해야 한다`).toMatch(/from ['"][./]+render\/reduceMotion['"]/);
      expect(src, `${relPath}에 모듈 로드 시 고정된 const RM이 남아 있으면 안 된다`).not.toMatch(/\bconst\s+RM\s*=/);
    }
  });
});
